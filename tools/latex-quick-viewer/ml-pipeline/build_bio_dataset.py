"""
SMP LaTeX Quick Viewer — BIO Sequence Dataset Builder (Phase 3)
===============================================================
Converts `corpus/synthetic_train.jsonl` (pairs of dirty Vietnamese math comments
and clean `$...$` LaTeX) into BIO-tagged token sequences (`O`, `B-MATH`, `I-MATH`)
for training both the fast NumPy/WASM tagger and the GPU DeBERTa/ONNX model.
"""

import json
import re
from pathlib import Path

PIPELINE_DIR = Path(__file__).resolve().parent
SYNTH_PATH = PIPELINE_DIR / "corpus" / "synthetic_train.jsonl"
OUT_PATH = PIPELINE_DIR / "corpus" / "bio_dataset.jsonl"

MATH_BLOCK_RE = re.compile(r"\$\$(.*?)\$\$|\$([^\$]+?)\$", re.S)


def extract_bio_from_clean_latex(clean_text: str):
    """
    Tokenize a clean LaTeX document into (tokens, labels) where labels are:
      O      : Vietnamese prose / non-math
      B-MATH : first token of a `$...$` math span
      I-MATH : continuation token inside a `$...$` math span
    """
    tokens = []
    labels = []
    pos = 0
    for m in MATH_BLOCK_RE.finditer(clean_text):
        # Prose before math span
        prose = clean_text[pos:m.start()]
        for tok in prose.split():
            tokens.append(tok)
            labels.append("O")

        # Math span
        expr = (m.group(1) or m.group(2) or "").strip()
        math_toks = expr.split()
        for idx, tok in enumerate(math_toks):
            tokens.append(tok)
            labels.append("B-MATH" if idx == 0 else "I-MATH")
        pos = m.end()

    # Trailing prose
    tail = clean_text[pos:]
    for tok in tail.split():
        tokens.append(tok)
        labels.append("O")

    return tokens, labels


def main():
    if not SYNTH_PATH.exists():
        raise FileNotFoundError(f"Missing {SYNTH_PATH}. Run synth_corruptor.py first.")

    rows = []
    total_toks = 0
    label_counts = {"O": 0, "B-MATH": 0, "I-MATH": 0}

    with SYNTH_PATH.open("r", encoding="utf-8") as f:
        for line in f:
            line = line.strip()
            if not line:
                continue
            item = json.loads(line)
            toks, lbls = extract_bio_from_clean_latex(item["clean_latex"])
            if len(toks) < 3:
                continue
            total_toks += len(toks)
            for l in lbls:
                label_counts[l] += 1
            rows.append({
                "source": item.get("source", ""),
                "tokens": toks,
                "labels": lbls,
            })

    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    with OUT_PATH.open("w", encoding="utf-8") as f:
        for r in rows:
            f.write(json.dumps(r, ensure_ascii=False) + "\n")

    print(f"Built BIO dataset: {len(rows)} sentences, {total_toks} tokens -> {OUT_PATH}")
    print(f"Label distribution: {label_counts}")


if __name__ == "__main__":
    main()
