use serde::Serialize;

use crate::domain::Domain;
use crate::emitter::emit_latex;
use crate::lexer::{segment_line, SegmentKind};
use crate::parser::parse_math_expr;

#[derive(Debug, Clone, Serialize)]
pub struct SpanInfo {
    pub start: usize,
    pub end: usize,
    pub kind: String,
    pub confidence: f32,
    pub raw: String,
    pub rendered: String,
}

const VI_ASCII_WORDS: &[&str] = &[
    "da", "em", "xin", "gop", "cau", "xet", "thi", "va", "hoac", "khi", "do",
    "ta", "co", "suy", "ra", "nen", "ket", "hop", "voi", "nghiem", "duy", "nhat",
    "dung", "danh", "gia", "mot", "ti", "tim", "duoc", "cm", "dc", "dpcm", "cmtt",
    "cmr", "bai", "toan", "loi", "giai", "dinh", "ly", "li", "bo", "de", "he",
    "so", "lien", "tuc", "dong", "bien", "nghich", "tren", "duoi", "trong", "ngoai",
    "gia", "su", "dat", "tuong", "duong", "nhu", "vay", "vo", "mau", "thuan",
    "thoa", "man", "dieu", "kien", "tiep", "tuyen", "dao", "ham", "nguyen", "tich",
    "phan", "tong", "hieu", "chung", "minh", "theo", "thiet", "thay", "mat", "khac",
    "tu", "lai", "goi", "la", "diem", "thang", "phang", "tam", "giac", "hinh",
    "vuong", "chu", "sau", "day", "truong", "khoang", "doan", "nua", "nho", "hon",
    "lon", "bang", "buoc", "muc", "sao", "cho", "hay", "neu", "ma", "roi", "cung",
    "cac", "nhung", "hai", "ba", "bon", "nam", "bay", "chin", "muoi", "khong",
    "rat", "se", "dang", "bi", "boi", "cua", "ve", "tai", "den", "luon", "chi",
    "moi", "tat", "ca", "ai", "nao", "dau", "biet", "chia", "het", "du", "trung",
    "tap", "con", "rong", "hoan", "vi", "chan", "le", "tang", "dan", "giam", "han",
    "huu", "thuc", "luy", "thua", "bac", "hang", "quy", "vien", "goc", "canh",
    "ban", "kinh", "dien", "bat", "chua", "nguoc", "nap", "manh", "tri", "nham",
    "thoi", "viet", "thich", "kho", "bieu", "lap", "thu", "phia", "quan", "trong",
    "ben", "tron", "quen", "thuoc", "phep", "noi", "giao", "cach", "chieu", "ap",
    "link", "xem", "gui", "hom", "nay", "ngay", "lam", "con", "y", "menelaus",
    "ceva", "ptolemy", "fermat", "wilson", "pell", "lte", "cauchy", "schwarz",
    "holder", "jensen", "dirichlet", "turan", "fibonacci", "catalan", "domino",
    "hall", "derangement", "stolz", "cesaro", "lagrange", "taylor", "gauss",
    "am-gm", "cauchy-schwarz", "stolz-cesaro", "nhe", "a", "bdt",
];

fn has_vi_diacritic(s: &str) -> bool {
    s.chars().any(|c| !c.is_ascii() && c.is_alphabetic())
}

fn strip_edge_punct(tok: &str) -> (&str, &str, &str) {
    let mut start = 0usize;
    let mut end = tok.len();

    // Leading punctuation (not math delimiters `(` `[` `{` `|` `\`)
    while start < end {
        let ch = tok[start..].chars().next().unwrap();
        if matches!(ch, '"' | '“' | '”' | '«') {
            start += ch.len_utf8();
        } else {
            break;
        }
    }

    // Trailing sentence punctuation (keep `!` if factorial like `n!`, `(p-1)!`, keep `...`)
    while end > start {
        if tok[start..end].ends_with("...") {
            break;
        }
        let ch = tok[start..end].chars().next_back().unwrap();
        if matches!(ch, '.' | ',' | ';' | ':' | '?' | '"' | '“' | '”' | '»') {
            end -= ch.len_utf8();
        } else {
            break;
        }
    }

    (&tok[..start], &tok[start..end], &tok[end..])
}

fn is_pure_vi_word(core: &str, domain: Domain) -> bool {
    if core.is_empty() {
        return false;
    }
    let lower = core.to_lowercase();

    // Vietnamese radical shorthand `căn`, `can`, `căn2`, `can3(...)` is MATH!
    if lower == "căn" || lower == "can" || lower.starts_with("căn") || lower.starts_with("can") {
        let tail = lower.trim_start_matches("căn").trim_start_matches("can");
        if tail.is_empty() || tail.chars().next().map_or(false, |c| c.is_ascii_digit() || c == '(') {
            return false;
        }
    }

    // Geometry shorthand `tg`, `g` -> NOT pure Vietnamese word
    if domain == Domain::Geometry && (lower == "tg" || lower == "g") {
        return false;
    }

    // Any token containing math operators (`+`, `<`, `>`, `=`, `|`, `/`, `^`, `_`) is NOT a pure Vietnamese word
    if core.contains('+') || core.contains('<') || core.contains('>') || core.contains('=')
        || core.contains('|') || core.contains('/') || core.contains('^') || core.contains('_')
    {
        return false;
    }

    // All-uppercase 2-4 letter tokens (like `BAC`, `ABC`, `MN`, `CD`) are Geometry points, not ASCII Vietnamese words (`bac`, `ca`, `co`)!
    if core.len() >= 2 && core.len() <= 4 && core.chars().all(|c| c.is_ascii_uppercase())
        && !matches!(core, "TH1" | "TH2" | "TH3" | "ĐPCM" | "DPCM" | "VMO" | "IGO" | "LTE")
    {
        return false;
    }

    // Any token containing Vietnamese diacritics (except `căn`) is Vietnamese text
    if has_vi_diacritic(core) {
        return true;
    }

    // Hyphenated theorem names like `AM-GM`, `Cauchy-Schwarz`, `Stolz-Cesaro`, `bàn-cờ`
    if lower.contains('-') && core.chars().all(|c| c.is_alphabetic() || c == '-') && core.len() >= 4 {
        return true;
    }

    // Known ASCII Vietnamese / theorem words (except single-letter `a`, `y` when next to math ops)
    if core.len() >= 2 && VI_ASCII_WORDS.contains(&lower.as_str()) {
        return true;
    }

    false
}

fn has_explicit_math_signal(core: &str, domain: Domain) -> bool {
    if core.is_empty() {
        return false;
    }
    if core.starts_with('\\') {
        return true;
    }
    if core.contains('^')
        || core.contains('_')
        || core.contains('/')
        || core.contains('=')
        || core.contains('<')
        || core.contains('>')
        || core.contains('+')
        || core.contains('*')
        || core.contains('|')
        || core.contains('{')
        || core.contains('}')
        || core.contains('≤')
        || core.contains('≥')
        || core.contains('≠')
        || core.contains('≡')
        || core.contains('⇒')
        || core.contains('⇔')
        || core.contains('∩')
        || core.contains('∪')
        || core.contains('∈')
        || core.contains('∞')
    {
        return true;
    }
    if core.ends_with('!') && core.len() >= 2 {
        return true;
    }
    if core.contains('\'') && core.len() >= 2 && core.chars().next().unwrap().is_ascii_alphabetic() {
        return true;
    }
    let lower = core.to_lowercase();
    if matches!(
        lower.as_str(),
        "sqrt" | "tau" | "phi" | "pi" | "sin" | "cos" | "tan" | "cot"
            | "ln" | "log" | "lim" | "max" | "min" | "gcd" | "lcm"
            | "sum" | "prod" | "int" | "oo" | "căn" | "can"
    ) || lower.starts_with("sqrt(")
        || lower.starts_with("căn")
        || lower.starts_with("can3(")
        || lower.starts_with("gcd(")
        || lower.starts_with("lcm(")
        || lower.starts_with("tau(")
        || lower.starts_with("phi(")
        || lower.starts_with("ln(")
        || lower.starts_with("log(")
        || lower.starts_with("floor(")
        || lower.starts_with("max{")
        || lower.starts_with("min{")
        || lower.starts_with("(mod")
    {
        return true;
    }
    // Function call like `P(x)`, `f(x)`, `C(n,k)`, `N(S)`, `G=(V,E)`
    if let Some(lp) = core.find('(') {
        if lp >= 1 && core[..lp].chars().all(|c| c.is_ascii_alphabetic()) && lp <= 3 {
            return true;
        }
    }
    // Geometry shorthand `tg`
    if domain == Domain::Geometry && lower == "tg" {
        return true;
    }
    // Single ASCII letter variable (except standalone Vietnamese `a` in prose unless adjacent to math)
    if core.len() == 1 && core.chars().next().unwrap().is_ascii_alphabetic() {
        return true;
    }
    // Geometry point pairs/triples: `AB`, `BC`, `ABC`, `ABCD`, `MN`, `PQ`, `EF`, `2R`, `2EF`
    if core.len() >= 2
        && core.len() <= 4
        && core.chars().all(|c| c.is_ascii_uppercase() || c.is_ascii_digit())
        && core.chars().any(|c| c.is_ascii_uppercase())
        && !matches!(core, "TH1" | "TH2" | "TH3" | "ĐPCM" | "DPCM" | "VMO" | "IGO" | "LTE")
    {
        return true;
    }

    // Negative number like `-1`, `-3`
    if core.starts_with('-') && core.len() >= 2 && core[1..].chars().all(|c| c.is_ascii_digit() || c == '.') {
        return true;
    }
    // Coefficient + variable monomial like `2x`, `3y`, `2xyz`, `4y`
    if core.len() >= 2 && core.len() <= 5
        && core.chars().next().unwrap().is_ascii_digit()
        && core.chars().all(|c| c.is_ascii_alphanumeric())
        && core.chars().any(|c| c.is_ascii_alphabetic())
        && !core.ends_with('b') // avoid `5b` in `Câu 5b.`
    {
        return true;
    }
    // Short lowercase math monomials (`xy`, `yz`, `zx`, `ab`, `bc`, `ca`, `dx`) when not in Vietnamese dictionary
    if core.len() >= 2 && core.len() <= 3
        && core.chars().all(|c| c.is_ascii_lowercase())
        && !VI_ASCII_WORDS.contains(&core)
    {
        return true;
    }

    false
}

/// Tag tokens in a raw text slice as Math or Text with confidence scores,
/// then compile contiguous Math runs through the Pratt AST Parser & Emitter.
fn process_raw_slice(slice: &str, domain: Domain, base_utf16: usize, spans_out: &mut Vec<SpanInfo>) -> String {
    if slice.trim().is_empty() {
        return slice.to_string();
    }

    // Split preserving whitespace tokens
    let mut parts: Vec<(&str, bool)> = Vec::new(); // (text, is_whitespace)
    let mut idx = 0usize;
    while idx < slice.len() {
        let ch = slice[idx..].chars().next().unwrap();
        let is_ws = ch.is_whitespace();
        let start = idx;
        while idx < slice.len() {
            let c = slice[idx..].chars().next().unwrap();
            if c.is_whitespace() != is_ws {
                break;
            }
            idx += c.len_utf8();
        }
        parts.push((&slice[start..idx], is_ws));
    }

    // Collect non-whitespace token indices for contextual scoring
    let word_indices: Vec<usize> = parts
        .iter()
        .enumerate()
        .filter(|(_, (_, ws))| !ws)
        .map(|(i, _)| i)
        .collect();

    let wn = word_indices.len();
    let mut is_math = vec![false; wn];
    let mut conf = vec![0.95f32; wn];

    // Pass 1: Initial lexical classification
    for (wi, &pi) in word_indices.iter().enumerate() {
        let raw_tok = parts[pi].0;
        let (_, core, _) = strip_edge_punct(raw_tok);
        let lower = core.to_lowercase();

        // Special multi-word: `căn bậc 3(abc)` -> mark `căn`, `bậc` as math
        if (lower == "bậc" || lower == "bac") && wi > 0 {
            let (_, prev_core, _) = strip_edge_punct(parts[word_indices[wi - 1]].0);
            if matches!(prev_core.to_lowercase().as_str(), "căn" | "can") {
                is_math[wi] = true;
                conf[wi] = 0.98;
                continue;
            }
        }

        // Special `(mod p)` -> keep `p)` attached as math
        if lower == "mod" && wi + 1 < wn {
            is_math[wi] = true;
            conf[wi] = 0.96;
            continue;
        }
        if raw_tok.starts_with("(mod") {
            is_math[wi] = true;
            conf[wi] = 0.98;
            continue;
        }

        // Pure Vietnamese words -> locked Text
        if is_pure_vi_word(core, domain) {
            is_math[wi] = false;
            conf[wi] = 0.99;
            continue;
        }

        // Explicit math signal -> Math
        if has_explicit_math_signal(core, domain) {
            // Standalone `g` in Geometry only math if followed by uppercase points like `BHC`, `BAC`
            if domain == Domain::Geometry && core == "g" {
                let next_is_pts = wi + 1 < wn && {
                    let (_, nc, _) = strip_edge_punct(parts[word_indices[wi + 1]].0);
                    nc.len() >= 2 && nc.len() <= 4 && nc.chars().all(|c| c.is_ascii_uppercase())
                };
                is_math[wi] = next_is_pts;
                conf[wi] = if next_is_pts { 0.95 } else { 0.75 };
                continue;
            }
            // Standalone `U` in Combinatorics only math if adjacent to math
            if core == "U" && domain == Domain::Combinatorics {
                is_math[wi] = true;
                conf[wi] = 0.90;
                continue;
            }
            // Standalone `a` or `o` or `e` in prose -> lower confidence if not next to math
            if core.len() == 1 && matches!(core, "a" | "e" | "o") {
                is_math[wi] = true;
                conf[wi] = 0.78;
                continue;
            }
            is_math[wi] = true;
            conf[wi] = 0.96;
            continue;
        }

        // Numbers: math only when adjacent to math operators/variables (not `Câu 5b.`, `3 số dương`, `2 ô`)
        if core.chars().all(|c| c.is_ascii_digit() || c == '.') && !core.is_empty() {
            is_math[wi] = false; // resolved in Pass 2 contextual check
            conf[wi] = 0.85;
            continue;
        }

        // Pure `...` -> math only if between math tokens
        if core == "..." {
            is_math[wi] = false;
            conf[wi] = 0.80;
            continue;
        }

        // Parenthesized expression like `(a,b)`, `(2,`, `3)`, `(x-1)`, `(mod`
        if core.starts_with('(') || core.ends_with(')') {
            let inner = core.trim_matches(|c| c == '(' || c == ')');
            if !inner.is_empty() && !is_pure_vi_word(inner, domain) && !has_vi_diacritic(inner) {
                if inner.len() <= 6 || has_explicit_math_signal(inner, domain) {
                    is_math[wi] = true;
                    conf[wi] = 0.88;
                    continue;
                }
            }
        }
    }

    // Pass 2: Contextual propagation for numbers, `...`, `-`, and `(mod p)` tails
    for wi in 0..wn {
        let raw_tok = parts[word_indices[wi]].0;
        let (_, core, _) = strip_edge_punct(raw_tok);
        let prev_math = wi > 0 && is_math[wi - 1];
        let next_math = wi + 1 < wn && is_math[wi + 1];

        if !is_math[wi] {
            // Standalone `-` between math tokens is minus operator
            if core == "-" && prev_math && next_math {
                is_math[wi] = true;
                conf[wi] = 0.95;
            }
            // `...` between math tokens is `\dots`
            else if core == "..." && (prev_math || next_math) {
                is_math[wi] = true;
                conf[wi] = 0.92;
            }
            // Number directly preceded by math operator (`=`, `>`, `<`, `+`, `-`, `>=`, `<=`, `mod`) or followed by math operator
            else if core.chars().all(|c| c.is_ascii_digit() || c == '.') && !core.is_empty() {
                let prev_is_op = wi > 0 && {
                    let (_, pc, _) = strip_edge_punct(parts[word_indices[wi - 1]].0);
                    matches!(pc, "=" | "<" | ">" | "<=" | ">=" | "!=" | "==" | "+" | "-" | "mod" | "(mod")
                        || pc.ends_with('=')
                        || pc.ends_with('<')
                        || pc.ends_with('>')
                };
                let next_is_op = wi + 1 < wn && {
                    let (_, nc, _) = strip_edge_punct(parts[word_indices[wi + 1]].0);
                    matches!(nc, "=" | "<" | ">" | "<=" | ">=" | "!=" | "==" | "+" | "-" | "*" | "/")
                };
                if prev_is_op || next_is_op {
                    is_math[wi] = true;
                    conf[wi] = 0.94;
                }
            }
        }
    }

    // Pass 3: Merge contiguous math tokens (respecting sentence punctuation boundaries!)
    let mut out = String::new();
    let mut wi = 0usize;
    let mut pi = 0usize;
    let mut cur_u16 = base_utf16;

    while pi < parts.len() {
        if parts[pi].1 {
            out.push_str(parts[pi].0);
            cur_u16 += parts[pi].0.encode_utf16().count();
            pi += 1;
            continue;
        }

        if !is_math[wi] {
            out.push_str(parts[pi].0);
            cur_u16 += parts[pi].0.encode_utf16().count();
            pi += 1;
            wi += 1;
            continue;
        }

        // Start a math span!
        let span_u16_start = cur_u16;
        let mut span_raw = String::new();
        let mut span_min_conf = 1.0f32;
        let mut lead_punct_first = String::new();
        let mut trail_punct_last = String::new();
        let mut first = true;

        while pi < parts.len() {
            if parts[pi].1 {
                // Only include whitespace if the next word is ALSO math
                if wi < wn && is_math[wi] {
                    span_raw.push_str(parts[pi].0);
                    cur_u16 += parts[pi].0.encode_utf16().count();
                    pi += 1;
                    continue;
                } else {
                    break;
                }
            }

            if wi >= wn || !is_math[wi] {
                break;
            }

            let tok = parts[pi].0;
            let (lp, core, tp) = strip_edge_punct(tok);
            if first {
                lead_punct_first = lp.to_string();
                first = false;
            } else {
                span_raw.push_str(lp);
            }
            span_raw.push_str(core);
            if conf[wi] < span_min_conf {
                span_min_conf = conf[wi];
            }
            cur_u16 += tok.encode_utf16().count();
            pi += 1;
            wi += 1;

            // If token ended with sentence punctuation (`.`, `;`, `:`, `?`), terminate math span here!
            // Keep `,` inside math ONLY if next token is also math (e.g., `p, q` or `(x, y)`).
            if !tp.is_empty() {
                if tp == "," && wi < wn && is_math[wi] {
                    span_raw.push(',');
                } else {
                    trail_punct_last = tp.to_string();
                    break;
                }
            }
        }

        let ast = parse_math_expr(span_raw.trim(), domain);
        let latex = emit_latex(&ast);
        let rendered = format!("{}${}${}", lead_punct_first, latex, trail_punct_last);

        spans_out.push(SpanInfo {
            start: span_u16_start,
            end: cur_u16,
            kind: "math".into(),
            confidence: span_min_conf,
            raw: span_raw.trim().to_string(),
            rendered: format!("${}$", latex),
        });

        out.push_str(&rendered);
    }

    out
}

/// Convert multi-line `{ ...` pseudo-environments into `$\begin{cases}...\end{cases}$`
/// (idempotently — never touches already-wrapped `$\begin{cases}`!).
fn normalize_line_or_cases(raw_text: &str, domain: Domain, spans_out: &mut Vec<SpanInfo>) -> String {
    let lines: Vec<&str> = raw_text.split('\n').collect();
    let mut out_lines: Vec<String> = Vec::with_capacity(lines.len());
    let mut i = 0usize;
    let mut utf16_offset = 0usize;

    while i < lines.len() {
        let line = lines[i];
        let trimmed = line.trim();

        // Check for multi-line `{ equation` system (only if NOT already inside `$\begin{cases}`)
        if trimmed.starts_with('{') && !trimmed.contains('}') && !trimmed.starts_with("$\\begin{") {
            let mut cases_rows: Vec<String> = Vec::new();
            let start_i = i;
            while i < lines.len() {
                let lt = lines[i].trim();
                if lt.starts_with('{') && !lt.contains('}') {
                    let body = lt.trim_start_matches('{').trim();
                    let ast = parse_math_expr(body, domain);
                    cases_rows.push(emit_latex(&ast));
                    utf16_offset += lines[i].encode_utf16().count() + 1;
                    i += 1;
                } else {
                    break;
                }
            }
            if !cases_rows.is_empty() {
                out_lines.push(format!("$\\begin{{cases}} {} \\end{{cases}}$", cases_rows.join(" \\\\ ")));
                continue;
            } else {
                i = start_i;
            }
        }

        // Segment line into ProtectedMath / ProtectedText / RawText
        let segs = segment_line(line);
        let mut line_out = String::new();
        for seg in segs {
            match seg.kind {
                SegmentKind::ProtectedMath | SegmentKind::ProtectedText => {
                    line_out.push_str(seg.text);
                }
                SegmentKind::RawText => {
                    let processed = process_raw_slice(
                        seg.text,
                        domain,
                        utf16_offset + seg.utf16_start,
                        spans_out,
                    );
                    line_out.push_str(&processed);
                }
            }
        }

        out_lines.push(line_out);
        utf16_offset += line.encode_utf16().count() + 1;
        i += 1;
    }

    out_lines.join("\n")
}

pub fn normalize_document(raw_text: &str, domain: Domain) -> (String, Vec<SpanInfo>) {
    let mut spans = Vec::new();
    let clean = normalize_line_or_cases(raw_text, domain, &mut spans);
    (clean, spans)
}
