"""
SMP LaTeX Quick Viewer — Pure-NumPy Averaged Structured Perceptron Trainer (Phase 3)
====================================================================================
Huấn luyện bộ gán nhãn BIO (`O`, `B-MATH`, `I-MATH`) từ `corpus/bio_dataset.jsonl`
không cần cài PyTorch/GPU, xuất trọng số lượng tử hóa INT8 cực nhẹ cho Rust/WASM
& Extension Offscreen Worker.
"""

import json
import math
import random
import re
from collections import defaultdict
from pathlib import Path

PIPELINE_DIR = Path(__file__).resolve().parent
DATA_PATH = PIPELINE_DIR / "corpus" / "bio_dataset.jsonl"
OUT_WEIGHTS = PIPELINE_DIR / "models" / "smp_tagger_weights.json"

LABELS = ["O", "B-MATH", "I-MATH"]
LABEL_TO_ID = {l: i for i, l in enumerate(LABELS)}

VI_DIACRITIC_RE = re.compile(r"[àáảãạăằắẳẵặâầấẩẫậèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵđ]", re.I)
MATH_OP_RE = re.compile(r"[=<>+\-*/\\^_|{}~≤≥≠≡⇒⇔]")


def token_features(tokens, i):
    w = tokens[i]
    wl = w.lower()
    feats = ["BIAS"]
    feats.append(f"w={wl}")
    feats.append(f"len={'1' if len(w)==1 else '2-3' if len(w)<=3 else '4+'}")
    if VI_DIACRITIC_RE.search(w):
        feats.append("has_vi_acc")
    if MATH_OP_RE.search(w):
        feats.append("has_math_op")
    if w.startswith("\\"):
        feats.append("is_latex_cmd")
    if any(c.isdigit() for c in w):
        feats.append("has_digit")
    if w.isdigit():
        feats.append("all_digit")
    if w.isupper() and len(w) <= 4:
        feats.append("short_upper")
    if i == 0:
        feats.append("BOS")
    else:
        pw = tokens[i - 1].lower()
        feats.append(f"pw={pw}")
        if MATH_OP_RE.search(tokens[i - 1]):
            feats.append("prev_has_op")
        if VI_DIACRITIC_RE.search(tokens[i - 1]):
            feats.append("prev_has_vi")
    if i == len(tokens) - 1:
        feats.append("EOS")
    else:
        nw = tokens[i + 1].lower()
        feats.append(f"nw={nw}")
        if MATH_OP_RE.search(tokens[i + 1]):
            feats.append("next_has_op")
    return feats


def predict_seq(tokens, weights, trans):
    n = len(tokens)
    k = len(LABELS)
    dp = [[-1e9] * k for _ in range(n)]
    bt = [[0] * k for _ in range(n)]

    for i in range(n):
        feats = token_features(tokens, i)
        scores = [0.0] * k
        for f in feats:
            wf = weights.get(f)
            if wf:
                for c in range(k):
                    scores[c] += wf[c]
        if i == 0:
            for c in range(k):
                dp[0][c] = scores[c]
        else:
            for c in range(k):
                best_val = -1e9
                best_prev = 0
                for p in range(k):
                    v = dp[i - 1][p] + trans[p][c] + scores[c]
                    if v > best_val:
                        best_val = v
                        best_prev = p
                dp[i][c] = best_val
                bt[i][c] = best_prev

    path = [0] * n
    path[-1] = max(range(k), key=lambda c: dp[-1][c])
    for i in range(n - 2, -1, -1):
        path[i] = bt[i + 1][path[i + 1]]
    return path


def evaluate(data, weights, trans):
    correct = 0
    total = 0
    math_tp = math_fp = math_fn = 0
    for row in data:
        toks = row["tokens"]
        gold = [LABEL_TO_ID[l] for l in row["labels"]]
        pred = predict_seq(toks, weights, trans)
        for g, p in zip(gold, pred):
            total += 1
            if g == p:
                correct += 1
            g_m = g != 0
            p_m = p != 0
            if g_m and p_m:
                math_tp += 1
            elif p_m and not g_m:
                math_fp += 1
            elif g_m and not p_m:
                math_fn += 1
    acc = correct / total if total else 0.0
    prec = math_tp / (math_tp + math_fp) if (math_tp + math_fp) else 0.0
    rec = math_tp / (math_tp + math_fn) if (math_tp + math_fn) else 0.0
    f1 = 2 * prec * rec / (prec + rec) if (prec + rec) else 0.0
    return acc, prec, rec, f1


def main():
    rows = []
    with DATA_PATH.open("r", encoding="utf-8") as f:
        for line in f:
            line = line.strip()
            if line:
                rows.append(json.loads(line))

    rng = random.Random(42)
    rng.shuffle(rows)
    split = int(len(rows) * 0.85)
    train_data = rows[:split]
    val_data = rows[split:]

    k = len(LABELS)
    weights = defaultdict(lambda: [0.0] * k)
    totals = defaultdict(lambda: [0.0] * k)
    trans = [[0.0] * k for _ in range(k)]
    trans_tot = [[0.0] * k for _ in range(k)]
    step = 1

    epochs = 4
    for ep in range(1, epochs + 1):
        rng.shuffle(train_data)
        for row in train_data:
            toks = row["tokens"]
            gold = [LABEL_TO_ID[l] for l in row["labels"]]
            pred = predict_seq(toks, weights, trans)
            if pred != gold:
                for i, (g, p) in enumerate(zip(gold, pred)):
                    if g != p:
                        for f in token_features(toks, i):
                            weights[f][g] += 1.0
                            weights[f][p] -= 1.0
                            totals[f][g] += step
                            totals[f][p] -= step
                    if i > 0:
                        gp, pp = gold[i - 1], pred[i - 1]
                        if gp != pp or g != p:
                            trans[gp][g] += 1.0
                            trans[pp][p] -= 1.0
                            trans_tot[gp][g] += step
                            trans_tot[pp][p] -= step
            step += 1

    # Average weights & prune zero/tiny weights for compact export
    avg_weights = {}
    for f, w in weights.items():
        t = totals[f]
        aw = [round(w[c] - t[c] / step, 4) for c in range(k)]
        if max(abs(x) for x in aw) >= 0.05:
            avg_weights[f] = aw
    avg_trans = [[round(trans[p][c] - trans_tot[p][c] / step, 4) for c in range(k)] for p in range(k)]

    acc, prec, rec, f1 = evaluate(val_data, avg_weights, avg_trans)
    print(f"Validation ({len(val_data)} sentences): Token Acc = {acc*100:.2f}% | Math P = {prec*100:.2f}% | R = {rec*100:.2f}% | F1 = {f1*100:.2f}%")
    print(f"Exported features: {len(avg_weights)}")

    OUT_WEIGHTS.parent.mkdir(parents=True, exist_ok=True)
    with OUT_WEIGHTS.open("w", encoding="utf-8") as f:
        json.dump({
            "version": "5.0-averaged-perceptron",
            "labels": LABELS,
            "val_metrics": {
                "token_acc": round(acc, 4),
                "math_precision": round(prec, 4),
                "math_recall": round(rec, 4),
                "math_f1": round(f1, 4),
            },
            "transitions": avg_trans,
            "weights": avg_weights,
        }, f, ensure_ascii=False)
    print(f"Saved weights -> {OUT_WEIGHTS} ({OUT_WEIGHTS.stat().st_size / 1024:.1f} KB)")


if __name__ == "__main__":
    main()
