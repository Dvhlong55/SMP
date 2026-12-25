pub mod ast;
pub mod domain;
pub mod emitter;
pub mod lexer;
pub mod parser;
pub mod tagger;

use serde::Serialize;
use wasm_bindgen::prelude::*;

use crate::domain::{classify_domain, Domain};
use crate::tagger::{normalize_document, SpanInfo};

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct NormalizeResult {
    pub raw: String,
    pub clean_latex: String,
    pub domain: Domain,
    pub math_count: usize,
    pub min_confidence: f32,
    pub spans: Vec<SpanInfo>,
}

/// Core pure-Rust API (used by both WASM export and native `cargo test`).
pub fn normalize_core(raw: &str) -> NormalizeResult {
    let domain = classify_domain(raw);
    let (clean_latex, spans) = normalize_document(raw, domain);
    let math_count = spans.len();
    let min_confidence = spans
        .iter()
        .map(|s| s.confidence)
        .fold(1.0f32, f32::min);

    NormalizeResult {
        raw: raw.to_string(),
        clean_latex,
        domain,
        math_count,
        min_confidence,
        spans,
    }
}

/// WebAssembly export callable directly from JS / Web Worker / Offscreen Document.
#[wasm_bindgen(js_name = normalizeMathText)]
pub fn normalize_math_text_wasm(raw: &str) -> JsValue {
    let res = normalize_core(raw);
    serde_wasm_bindgen::to_value(&res).unwrap_or(JsValue::NULL)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_idempotency_and_url_protection() {
        let raw = "Mình gửi link đề ở https://smp-math.com/posts/math/vmo/test.html nhé, xem câu 3a với x/y = 2/3.";
        let r1 = normalize_core(raw);
        let r2 = normalize_core(&r1.clean_latex);
        assert!(r1.clean_latex.contains("https://smp-math.com/posts/math/vmo/test.html"));
        assert!(r1.clean_latex.contains("\\frac{x}{y}"));
        assert!(r1.clean_latex.contains("\\frac{2}{3}"));
        assert_eq!(r1.clean_latex, r2.clean_latex, "Must be 100% idempotent!");
    }

    #[test]
    fn test_no_double_backslash_on_existing_latex() {
        let raw = "Ta có $\\sqrt{a^2 + b^2} \\ge \\frac{a+b}{\\sqrt{2}}$ với mọi $a, b \\in \\mathbb{R}$.";
        let r1 = normalize_core(raw);
        assert_eq!(r1.clean_latex, raw);
        assert!(!r1.clean_latex.contains("\\\\sqrt"));
    }

    #[test]
    fn test_calculus_integrals_and_limits() {
        let raw = "Tính tích phân I = int_0^1 (x^2 / (x^2 + 1)) dx = 1 - pi/4.";
        let r1 = normalize_core(raw);
        assert!(r1.clean_latex.contains("\\int_{0}^{1}"));
        assert!(r1.clean_latex.contains("\\pi"));
        assert_eq!(r1.clean_latex, normalize_core(&r1.clean_latex).clean_latex);
    }

    #[test]
    fn test_wilson_mod_and_factorial() {
        let raw = "Theo định lý Wilson: (p-1)! == -1 (mod p) khi và chỉ khi p là số nguyên tố.";
        let r1 = normalize_core(raw);
        assert!(r1.clean_latex.contains("p - 1)!") || r1.clean_latex.contains("(p-1)!"));
        assert!(r1.clean_latex.contains("\\equiv"));
        assert!(r1.clean_latex.contains("\\pmod{p}"));
    }
}
