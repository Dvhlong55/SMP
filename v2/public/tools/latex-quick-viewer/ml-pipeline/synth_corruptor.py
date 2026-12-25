"""
SMP LaTeX Quick Viewer — Synthetic Dirty Vietnamese Math Comment Generator
==========================================================================
Trích xuất các đoạn văn có công thức LaTeX chuẩn từ kho bài viết SMP (posts/)
và áp dụng nhiễu kiểu gõ bình luận Facebook (bỏ dấu, đổi \\frac -> /, \\sqrt -> can/sqrt,
\\le -> <=, \\triangle -> tg, gõ dính dấu câu) để tạo hàng chục nghìn cặp
(raw_dirty_comment -> clean_latex) phục vụ huấn luyện CRF (Rust/WASM) và ONNX WebGPU.
"""

import json
import os
import random
import re
import unicodedata
from pathlib import Path

SMP_ROOT = Path(__file__).resolve().parents[3]
POSTS_DIR = SMP_ROOT / "posts"
OUT_PATH = Path(__file__).resolve().parent / "corpus" / "synthetic_train.jsonl"

VI_STRIP_MAP = str.maketrans(
    "àáảãạăằắẳẵặâầấẩẫậèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵđ"
    "ÀÁẢÃẠĂẰẮẲẴẶÂẦẤẨẪẬÈÉẺẼẸÊỀẾỂỄỆÌÍỈĨỊÒÓỎÕỌÔỒỐỔỖỘƠỜỚỞỠỢÙÚỦŨỤƯỪỨỬỮỰỲÝỶỸỴĐ",
    "aaaaaaaaaaaaaaaaaeeeeeeeeeeeiiiiiooooooooooooooooouuuuuuuuuuuyyyyyd"
    "AAAAAAAAAAAAAAAAAEEEEEEEEEEEIIIIIOOOOOOOOOOOOOOOOOUUUUUUUUUUUYYYYYD",
)


def strip_vi_diacritics(text: str) -> str:
    return unicodedata.normalize("NFC", text).translate(VI_STRIP_MAP)


def corrupt_latex_to_facebook(clean: str, rng: random.Random) -> str:
    s = clean
    # Remove outer $ / $$ delimiters
    s = re.sub(r"\$\$(.*?)\$\$", r"\1", s, flags=re.S)
    s = re.sub(r"\$([^\$]+?)\$", r"\1", s)

    # Convert simple \frac{A}{B} -> A/B or (A)/(B)
    for _ in range(3):
        s = re.sub(
            r"\\frac\{([^{}]+)\}\{([^{}]+)\}",
            lambda m: f"({m.group(1)})/({m.group(2)})"
            if any(op in m.group(1) + m.group(2) for op in "+- ")
            else f"{m.group(1)}/{m.group(2)}",
            s,
        )

    replacements = [
        (r"\\sqrt\{([^{}]+)\}", lambda m: rng.choice([f"sqrt({m.group(1)})", f"căn({m.group(1)})", f"can({m.group(1)})"])),
        (r"\\le\b|\\leq\b", "<="),
        (r"\\ge\b|\\geq\b", ">="),
        (r"\\neq\b|\\ne\b", "!="),
        (r"\\Rightarrow\b|\\implies\b", "=>"),
        (r"\\Leftrightarrow\b|\\iff\b", "<=>"),
        (r"\\triangle\b", lambda _: rng.choice(["tg", "tam giác"])),
        (r"\\widehat\{([^{}]+)\}", r"g \1"),
        (r"\\cdot\b|\\times\b", "*"),
        (r"\\infty\b", "oo"),
        (r"\\pmod\{([^{}]+)\}", r"(mod \1)"),
        (r"\\equiv\b", "=="),
        (r"\\in\b", "thuộc"),
        (r"\\forall\b", "với mọi"),
        (r"\\mathbb\{R\}", "R"),
        (r"\\mathbb\{N\}", "N"),
        (r"\\mathbb\{Z\}", "Z"),
    ]
    for pat, rep in replacements:
        s = re.sub(pat, rep, s)

    # Optionally strip Vietnamese diacritics (25% of samples)
    if rng.random() < 0.25:
        s = strip_vi_diacritics(s)

    return re.sub(r"\s+", " ", s).strip()


def extract_paragraphs_from_posts(max_samples: int = 5000, seed: int = 42):
    rng = random.Random(seed)
    samples = []
    if not POSTS_DIR.exists():
        return samples

    html_files = list(POSTS_DIR.rglob("*.html"))
    rng.shuffle(html_files)

    p_regex = re.compile(r"<p[^>]*>(.*?)</p>", re.S | re.I)
    tag_regex = re.compile(r"<[^>]+>")

    for fp in html_files:
        try:
            html = fp.read_text(encoding="utf-8", errors="ignore")
        except OSError:
            continue
        for m in p_regex.finditer(html):
            text = tag_regex.sub("", m.group(1)).strip()
            text = re.sub(r"\s+", " ", text)
            if "$" not in text or len(text) < 25 or len(text) > 420:
                continue
            dirty = corrupt_latex_to_facebook(text, rng)
            if dirty and dirty != text:
                samples.append({"source": fp.name, "raw": dirty, "clean_latex": text})
                if len(samples) >= max_samples:
                    return samples
    return samples


if __name__ == "__main__":
    data = extract_paragraphs_from_posts(max_samples=2000)
    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    with OUT_PATH.open("w", encoding="utf-8") as f:
        for row in data:
            f.write(json.dumps(row, ensure_ascii=False) + "\n")
    print(f"Generated {len(data)} synthetic training pairs -> {OUT_PATH}")
