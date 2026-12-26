"""
SMP LaTeX Quick Viewer — Phase 4 Ultra Mode: LoRA Fine-Tune & INT4 Export
=========================================================================
Chạy trên máy có GPU / Google Colab (Python 3.10–3.12):
  pip install torch transformers datasets peft trl bitsandbytes optimum[onnxruntime]

Input : corpus/synthetic_train.jsonl (2,000+ cặp raw_dirty -> clean_latex từ bài viết SMP)
Output: models/smp-qwen2.5-0.5b-int4/ (dành cho Ultra Mode WebGPU + OPFS)
"""

import json
from pathlib import Path

BASE_MODEL = "Qwen/Qwen2.5-0.5B-Instruct"
DATA_PATH = Path(__file__).resolve().parent / "corpus" / "synthetic_train.jsonl"
OUT_DIR = Path(__file__).resolve().parent / "models" / "smp-qwen2.5-0.5b-int4"

SYSTEM_PROMPT = (
    "You are an expert Vietnamese Olympiad math LaTeX normalizer. "
    "Convert informal math shorthand into clean KaTeX-compatible LaTeX using $...$ delimiters. "
    "Preserve every Vietnamese word, number, and variable verbatim. Output ONLY the normalized text."
)


def build_prompt(raw: str, clean: str) -> str:
    return (
        f"<|im_start|>system\n{SYSTEM_PROMPT}<|im_end|>\n"
        f"<|im_start|>user\n{raw}<|im_end|>\n"
        f"<|im_start|>assistant\n{clean}<|im_end|>"
    )


def main():
    from datasets import Dataset
    from peft import LoraConfig, get_peft_model
    from transformers import AutoModelForCausalLM, AutoTokenizer, TrainingArguments
    from trl import SFTTrainer

    rows = []
    with DATA_PATH.open("r", encoding="utf-8") as f:
        for line in f:
            line = line.strip()
            if not line:
                continue
            item = json.loads(line)
            rows.append({"text": build_prompt(item["raw"], item["clean_latex"])})

    ds = Dataset.from_list(rows)
    tokenizer = AutoTokenizer.from_pretrained(BASE_MODEL)
    if tokenizer.pad_token is None:
        tokenizer.pad_token = tokenizer.eos_token

    model = AutoModelForCausalLM.from_pretrained(BASE_MODEL, device_map="auto")
    lora_cfg = LoraConfig(
        r=16,
        lora_alpha=32,
        lora_dropout=0.05,
        target_modules=["q_proj", "k_proj", "v_proj", "o_proj"],
        task_type="CAUSAL_LM",
    )
    model = get_peft_model(model, lora_cfg)

    args = TrainingArguments(
        output_dir=str(OUT_DIR / "checkpoints"),
        per_device_train_batch_size=8,
        gradient_accumulation_steps=2,
        learning_rate=2e-4,
        num_train_epochs=3,
        fp16=True,
        logging_steps=20,
        save_strategy="epoch",
        report_to="none",
    )

    trainer = SFTTrainer(
        model=model,
        train_dataset=ds,
        dataset_text_field="text",
        max_seq_length=512,
        tokenizer=tokenizer,
        args=args,
    )
    trainer.train()

    merged_dir = OUT_DIR / "merged_hf"
    merged = model.merge_and_unload()
    merged.save_pretrained(str(merged_dir))
    tokenizer.save_pretrained(str(merged_dir))
    print(f"Saved merged LoRA model -> {merged_dir}")
    print("Next step: export INT4 ONNX via `optimum-cli export onnx --model merged_hf --task text-generation-with-past onnx_int4`")


if __name__ == "__main__":
    main()
