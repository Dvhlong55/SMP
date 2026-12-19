#!/usr/bin/env python3
"""
SMP Single-Source-of-Truth Index Generator
Scans Code/SMP/posts/**/*.html and generates core/data/posts-index.json
Usage:
    python tools/build_site.py
"""
import html as html_lib
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
POSTS_DIR = ROOT / "posts"
OUTPUT_FILE = ROOT / "core" / "data" / "posts-index.json"

EXCLUDED_PARTS = {"love", ".vscode", "images"}


def extract_meta(content: str, name: str) -> str:
    pattern = re.compile(
        rf'<meta\s+[^>]*name=["\']{re.escape(name)}["\'][^>]*content=["\']([^"\']*)["\']',
        re.IGNORECASE,
    )
    m = pattern.search(content)
    if m:
        return html_lib.unescape(m.group(1)).strip()
    pattern_rev = re.compile(
        rf'<meta\s+[^>]*content=["\']([^"\']*)["\'][^>]*name=["\']{re.escape(name)}["\']',
        re.IGNORECASE,
    )
    m = pattern_rev.search(content)
    return html_lib.unescape(m.group(1)).strip() if m else ""


def extract_title(content: str, fallback: str) -> str:
    m = re.search(r"<title[^>]*>([\s\S]*?)</title>", content, re.IGNORECASE)
    if m:
        title = re.sub(r"\s+", " ", html_lib.unescape(m.group(1))).strip()
        title = re.sub(r"\s*[—–|-]\s*SMP\s*$", "", title, flags=re.IGNORECASE).strip()
        if title:
            return title
    m_h1 = re.search(r"<h1[^>]*>([\s\S]*?)</h1>", content, re.IGNORECASE)
    if m_h1:
        text = re.sub(r"<[^>]+>", "", m_h1.group(1))
        text = re.sub(r"\s+", " ", html_lib.unescape(text)).strip()
        if text:
            return text
    return fallback


def infer_category(rel_parts: tuple) -> str:
    if len(rel_parts) >= 2:
        if rel_parts[0] == "math":
            if rel_parts[1] in {"vmo", "thcs", "uni", "phieuluu", "dethichuyen"}:
                return rel_parts[1]
            return "math"
        return rel_parts[0]
    return "other"


def build_index() -> list:
    posts = []
    for path in sorted(POSTS_DIR.rglob("*.html")):
        rel = path.relative_to(POSTS_DIR)
        if any(part in EXCLUDED_PARTS for part in rel.parts):
            continue
        try:
            content = path.read_text(encoding="utf-8", errors="ignore")
        except Exception:
            continue

        slug = path.stem
        url = "/" + path.relative_to(ROOT).as_posix()
        post_id = extract_meta(content, "post-id") or slug
        title = extract_title(content, slug)
        category_name = extract_meta(content, "category-name")
        subcategory_name = extract_meta(content, "subcategory-name")
        sub_filter = extract_meta(content, "subcategory-filter")
        description = extract_meta(content, "description")
        category_key = infer_category(rel.parts)

        posts.append(
            {
                "id": post_id,
                "slug": slug,
                "title": title,
                "url": url,
                "category": category_key,
                "categoryName": category_name,
                "subcategory": subcategory_name,
                "filter": sub_filter,
                "description": description,
            }
        )
    return posts


def main() -> None:
    posts = build_index()
    counts = {}
    for p in posts:
        k = p["category"]
        counts[k] = counts.get(k, 0) + 1

    payload = {
        "total": len(posts),
        "counts": counts,
        "posts": posts,
    }
    OUTPUT_FILE.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT_FILE.write_text(
        json.dumps(payload, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )
    print(f"Generated {OUTPUT_FILE} with {len(posts)} posts.")
    print("Counts:", json.dumps(counts, ensure_ascii=False))


if __name__ == "__main__":
    main()
