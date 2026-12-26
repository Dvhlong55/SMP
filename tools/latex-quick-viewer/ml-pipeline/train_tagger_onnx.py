"""
SMP LaTeX Quick Viewer — GPU/Colab ONNX INT8 Micro-Model Trainer (Phase 3)
==========================================================================
Chạy script này trên máy có GPU / Google Colab (Python 3.10–3.12):
  pip install torch transformers datasets seqeval onnxruntime optimum[onnxruntime]

Input : corpus/bio_dataset.jsonl (78,225 tokens từ bài viết SMP)
Output: models/smp-math-tagger-int8.onnx (~20-25 MB INT8 cho WebGPU/OPFS)
"""

import json
from pathlib import Path

MODEL_NAME = "microsoft/deberta-v3-xsmall"
DATA_PATH = Path(__file__).resolve().parent / "corpus" / "bio_dataset.jsonl"
OUT_DIR = Path(__file__).resolve().parent / "models" / "onnx_export"
LABELS = ["O", "B-MATH", "I-MATH"]
LABEL2ID = {l: i for i, l in enumerate(LABELS)}
ID2LABEL = {i: l for i, l in enumerate(LABELS)}


def load_rows():
    rows = []
    with DATA_PATH.open("r", encoding="utf-8") as f:
        for line in f:
            line = line.strip()
            if line:
                item = json.loads(line)
                item["ner_tags"] = [LABEL2ID[l] for l in item["labels"]]
                rows.append(item)
    return rows


def main():
    from datasets import Dataset
    from transformers import (
        AutoModelForTokenClassification,
        AutoTokenizer,
        DataCollatorForTokenClassification,
        Trainer,
        TrainingArguments,
    )
    from optimum.onnxruntime import ORTModelForTokenClassification, ORTQuantizer
    from optimum.onnxruntime.configuration import AutoQuantizationConfig

    rows = load_rows()
    split = int(len(rows) * 0.9)
    train_ds = Dataset.from_list(rows[:split])
    val_ds = Dataset.from_list(rows[split:])

    tokenizer = AutoTokenizer.from_pretrained(MODEL_NAME, add_prefix_space=True)

    def tokenize_and_align(examples):
        tokenized = tokenizer(
            examples["tokens"],
            truncation=True,
            max_length=256,
            is_split_into_words=True,
        )
        aligned_labels = []
        for i, tags in enumerate(examples["ner_tags"]):
            word_ids = tokenized.word_ids(batch_index=i)
            prev_word = None
            label_ids = []
            for wid in word_ids:
                if wid is None:
                    label_ids.append(-100)
                elif wid != prev_word:
                    label_ids.append(tags[wid])
                else:
                    label_ids.append(tags[wid])
                prev_word = wid
            aligned_labels.append(label_ids)
        tokenized["labels"] = aligned_labels
        return tokenized

    train_tok = train_ds.map(tokenize_and_align, batched=True)
    val_tok = val_ds.map(tokenize_and_align, batched=True)

    model = AutoModelForTokenClassification.from_pretrained(
        MODEL_NAME,
        num_labels=len(LABELS),
        id2label=ID2LABEL,
        label2id=LABEL2ID,
    )

    ft_dir = OUT_DIR / "hf_ft"
    args = TrainingArguments(
        output_dir=str(ft_dir),
        learning_rate=3e-5,
        per_device_train_batch_size=16,
        per_device_eval_batch_size=16,
        num_train_epochs=4,
        weight_decay=0.01,
        eval_strategy="epoch",
        save_strategy="epoch",
        load_best_model_at_end=True,
        report_to="none",
    )

    trainer = Trainer(
        model=model,
        args=args,
        train_dataset=train_tok,
        eval_dataset=val_tok,
        tokenizer=tokenizer,
        data_collator=DataCollatorForTokenClassification(tokenizer),
    )
    trainer.train()
    trainer.save_model(str(ft_dir))
    tokenizer.save_pretrained(str(ft_dir))

    # Export ONNX + Dynamic INT8 Quantization
    onnx_dir = OUT_DIR / "onnx_fp32"
    int8_dir = OUT_DIR / "onnx_int8"
    ort_model = ORTModelForTokenClassification.from_pretrained(str(ft_dir), export=True)
    ort_model.save_pretrained(str(onnx_dir))
    tokenizer.save_pretrained(str(onnx_dir))

    quantizer = ORTQuantizer.from_pretrained(ort_model)
    qconfig = AutoQuantizationConfig.avx512_vnni(is_static=False, per_channel=False)
    quantizer.quantize(save_dir=str(int8_dir), quantization_config=qconfig)
    print(f"Exported quantized INT8 ONNX model -> {int8_dir}")


if __name__ == "__main__":
    main()
