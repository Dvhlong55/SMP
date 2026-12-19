#!/usr/bin/env python3
"""
Extract all VMO problems (2011-2026) from posts/math/vmo/vmo-YYYY.html,
auto-tag them using Tu_Dien_Tag, update core/data/vmo-analytics.json,
and generate 7 topic-split articles matching the TST Tinh 2026 format.
"""
import html as html_lib
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
VMO_DIR = ROOT / "posts" / "math" / "vmo"
ANALYTICS_FILE = ROOT / "core" / "data" / "vmo-analytics.json"

HINT_STYLE = """    <style>
        details.igo-hint-clean { margin: 8px 0 18px 0; border: none; background: transparent; }
        summary.igo-hint-trigger { list-style: none; cursor: pointer; display: inline-flex; align-items: center; padding: 3px 6px; user-select: none; color: var(--exam-bold-color, #111); width: fit-content; outline: none; }
        summary.igo-hint-trigger::-webkit-details-marker, summary.igo-hint-trigger::marker { display: none; }
        .igo-arrow { display: inline-block; width: 0; height: 0; border-style: solid; border-width: 4.5px 0 4.5px 7.5px; border-color: transparent transparent transparent currentColor; transition: transform 0.2s ease-in-out; margin-right: 8px; flex-shrink: 0; }
        details.igo-hint-clean[open] .igo-arrow { transform: rotate(90deg); }
        .igo-hint-content { padding: 8px 0 8px 16px; margin-top: 6px; border-left: 2px solid var(--border-light, #cbd5e1); font-size: 0.96rem; line-height: 1.75; color: var(--exam-text-color, #334155); }
        body.dark-mode .igo-hint-content { border-left-color: rgba(255, 255, 255, 0.15); }
        .igo-nav-link { display: inline-flex; align-items: center; gap: 6px; font-weight: 500; color: var(--accent-cyan, #0284c7) !important; text-decoration: none !important; margin: 12px 0 20px 0; }
    </style>"""

TOPIC_PAGES = [
    {
        "slug": "tong-hop-so-hoc-vmo-2011-2026",
        "post_id": "TongHopSoHocVMO",
        "title": "Tổng hợp Số học VMO (2011 – 2026)",
        "subtitle": "Tuyển tập các bài toán Số học trong Kỳ thi chọn HSG Quốc gia (VMO) giai đoạn 2011 – 2026",
        "subjects": {"Số học"},
        "tag_filter": None,
    },
    {
        "slug": "tong-hop-hinh-hoc-vmo-2011-2026",
        "post_id": "TongHopHinhHocVMO",
        "title": "Tổng hợp Hình học VMO (2011 – 2026)",
        "subtitle": "Tuyển tập các bài toán Hình học phẳng & không gian trong Kỳ thi chọn HSG Quốc gia (VMO) 2011 – 2026",
        "subjects": {"Hình học"},
        "tag_filter": None,
    },
    {
        "slug": "tong-hop-to-hop-vmo-2011-2026",
        "post_id": "TongHopToHopVMO",
        "title": "Tổng hợp Tổ hợp VMO (2011 – 2026)",
        "subtitle": "Tuyển tập các bài toán Tổ hợp, Đồ thị, Bất biến & Cực trị trong Kỳ thi chọn HSG Quốc gia (VMO) 2011 – 2026",
        "subjects": {"Tổ hợp"},
        "tag_filter": None,
    },
    {
        "slug": "tong-hop-day-so-giai-tich-vmo-2011-2026",
        "post_id": "TongHopDaySoGiaiTichVMO",
        "title": "Tổng hợp Dãy số & Giải tích VMO (2011 – 2026)",
        "subtitle": "Tuyển tập các bài toán Dãy số, Giới hạn & Giải tích trong Kỳ thi chọn HSG Quốc gia (VMO) 2011 – 2026",
        "subjects": {"Giải tích"},
        "tag_filter": None,
    },
    {
        "slug": "tong-hop-da-thuc-vmo-2011-2026",
        "post_id": "TongHopDaThucVMO",
        "title": "Tổng hợp Đa thức VMO (2011 – 2026)",
        "subtitle": "Tuyển tập các bài toán Đa thức trong Kỳ thi chọn HSG Quốc gia (VMO) 2011 – 2026",
        "subjects": None,
        "tag_filter": "ALG-01",
    },
    {
        "slug": "tong-hop-phuong-trinh-ham-vmo-2011-2026",
        "post_id": "TongHopPTHVMO",
        "title": "Tổng hợp Phương trình hàm VMO (2011 – 2026)",
        "subtitle": "Tuyển tập các bài toán Phương trình hàm trong Kỳ thi chọn HSG Quốc gia (VMO) 2011 – 2026",
        "subjects": None,
        "tag_filter": "ALG-02",
    },
    {
        "slug": "tong-hop-dai-so-ung-dung-vmo-2011-2026",
        "post_id": "TongHopDaiSoUngDungVMO",
        "title": "Tổng hợp BĐT, Hệ PT & Mô hình hóa VMO (2011 – 2026)",
        "subtitle": "Tuyển tập các bài toán Bất đẳng thức, Hệ phương trình và Toán mô hình hóa thực tiễn (VMO 2011 – 2026)",
        "subjects": {"Toán thực tế"},
        "tag_filter_in": {"ALG-03", "ALG-04", "APP-01"},
    },
]


# Manual overrides verified directly against problem statements (2011-2026)
MANUAL_OVERRIDES = {
    "VMO2011_N1_B4": ("Tổ hợp", ["COM-05", "COM-04"]),
    "VMO2018_N1_B4": ("Đại số", ["ALG-04", "ANA-02"]),
    "VMO2022_N2_B6": ("Tổ hợp", ["COM-01"]),
    "VMO2023_N1_B3": ("Đại số", ["ALG-03"]),
    "VMO2024_N1_B1": ("Giải tích", ["ANA-01"]),
    "VMO2026_N2_B7": ("Tổ hợp", ["COM-01", "COM-02"]),
}


def strip_html(s: str) -> str:
    return re.sub(r"\s+", " ", html_lib.unescape(re.sub(r"<[^>]+>", " ", s))).strip()


def classify_problem(text_raw: str) -> tuple[str, list[str], bool]:
    t = text_raw.lower()
    tags = []
    real_world = any(k in t for k in ["quỹ đạo", "vệ tinh", "không gian oxyz", "mặt phẳng (oxy)", "thực tế"])

    # Geometry (check early because "tam giác", "đường tròn" are very distinct)
    geo_kw = ["tam giác", "đường tròn", "tứ giác nội tiếp", "trực tâm", "tâm đường tròn", "tiếp tuyến", "đồng quy", "thẳng hàng", "trung điểm", "đường phân giác", "tứ diện", "hình chóp", "không gian oxyz", "elip"]
    is_geo = any(k in t for k in geo_kw) and not any(k in t for k in ["đồ thị", "lưới điểm", "ô vuông", "tô màu", "mỗi lượt", "bảng ô"])

    if "quỹ đạo" in t and "oxyz" in t:
        return "Toán thực tế", ["APP-01", "GEO-05"], True

    if is_geo:
        if any(k in t for k in ["tứ diện", "hình chóp", "mặt cầu", "oxyz", "elip"]):
            tags.append("GEO-05")
        if any(k in t for k in ["điều hòa", "cực", "đối cực", "pascal"]):
            tags.append("GEO-02")
        if any(k in t for k in ["nghịch đảo", "vị tự", "đối xứng"]):
            tags.append("GEO-03")
        if any(k in t for k in ["menelaus", "ceva", "ptolemy", "simson", "desargues"]):
            tags.append("GEO-04")
        if not tags or len(tags) < 2:
            if "GEO-01" not in tags:
                tags.append("GEO-01")
        return "Hình học", tags[:2], real_world

    # Combinatorics
    comb_kw = ["bảng", "ô vuông", "tô màu", "trò chơi", "mỗi lượt", "người chơi", "viên sỏi", "tập hợp", "tập con", "cách chọn", "cách xếp", "hoán vị", "số cách", "học sinh", "người quen", "đồ thị", "đỉnh", "cạnh", "đa giác", "lưới", "mỗi bước", "ban đầu ghi"]
    if any(k in t for k in comb_kw):
        if any(k in t for k in ["đồ thị", "đỉnh", "cạnh", "chu trình", "người quen"]):
            tags.append("COM-03")
        if any(k in t for k in ["mỗi lượt", "mỗi bước", "trò chơi", "thay bằng", "ban đầu", "tô màu"]):
            tags.append("COM-02")
        if any(k in t for k in ["số cách", "đếm", "cách xếp", "cách chọn", "hoán vị", "tập con"]):
            tags.append("COM-01")
        if any(k in t for k in ["nhỏ nhất", "lớn nhất", "tối đa", "tối thiểu", "dirichlet"]):
            tags.append("COM-04")
        if any(k in t for k in ["đa giác", "mặt phẳng", "lưới", "đoạn thẳng", "điểm nguyên"]):
            tags.append("COM-05")
        if not tags:
            tags = ["COM-01"]
        return "Tổ hợp", tags[:2], real_world

    # Functional equations
    if any(k in t for k in ["tìm tất cả các hàm", "tìm mọi hàm", "tìm hàm số", "hàm số f", "f:\\mathbb{r}", "f: \\mathbb{r}", "f:\\mathbb{q}", "f: \\mathbb{n}", "f:\\mathbb{z}"]):
        return "Đại số", ["ALG-02"], real_world

    # Polynomials
    if "đa thức" in t:
        tags.append("ALG-01")
        if any(k in t for k in ["dãy", "giới hạn", "lim"]):
            tags.append("ANA-01")
            return "Giải tích", tags[:2], real_world
        if any(k in t for k in ["chia hết", "số nguyên tố", "ước nguyên"]):
            tags.append("NT-01")
        return "Đại số", tags[:2], real_world

    # Number theory
    nt_kw = ["chia hết", "số nguyên tố", "số nguyên dương", "ước nguyên", "đồng dư", "số chính phương", "nghiệm nguyên", "bội chung", "ước chung", "gcd", "lcm", "v_p", "lte", "pell", "modulo", "mod ", "mũ đúng"]
    if any(k in t for k in nt_kw) and not ("dãy số" in t and "giới hạn" in t):
        if any(k in t for k in ["nghiệm nguyên", "pell", "diophantine"]):
            tags.append("NT-03")
        if any(k in t for k in ["v_p", "lte", "số mũ đúng", "lũy thừa"]):
            tags.append("NT-02")
        if any(k in t for k in ["số chính phương", "bậc hai", "legendre"]):
            tags.append("NT-05")
        if any(k in t for k in ["số nguyên tố", "số ước", "tổng ước", "varphi", "euler"]):
            tags.append("NT-04")
        if not tags or "chia hết" in t or "đồng dư" in t:
            if "NT-01" not in tags:
                tags.append("NT-01")
        return "Số học", tags[:2], real_world

    # Sequences & Calculus
    if any(k in t for k in ["dãy số", "giới hạn", "\\lim", "x_{n+1}", "u_{n+1}", "a_{n+1}", "liên tục", "khả vi", "đạo hàm", "tích phân", "chuỗi"]):
        if any(k in t for k in ["liên tục", "khả vi", "đạo hàm"]):
            tags.append("ANA-02")
        if any(k in t for k in ["tích phân", "chuỗi"]):
            tags.append("ANA-03")
        if "dãy" in t or "lim" in t or "u_{n+1}" in t or "x_{n+1}" in t or "a_{n+1}" in t:
            tags.append("ANA-01")
        if not tags:
            tags = ["ANA-01"]
        return "Giải tích", tags[:2], real_world

    # Systems of equations
    if "hệ phương trình" in t or "\\begin{cases}" in t:
        return "Đại số", ["ALG-04"], real_world

    # Inequalities
    if any(k in t for k in ["chứng minh rằng", "giá trị lớn nhất", "giá trị nhỏ nhất", "\\ge", "\\le", "am-gm", "cauchy"]):
        return "Đại số", ["ALG-03"], real_world

    return "Đại số", ["ALG-03"], real_world


def extract_year_problems(year: int) -> list[dict]:
    fpath = VMO_DIR / f"vmo-{year}.html"
    if not fpath.exists():
        return []
    raw = fpath.read_text(encoding="utf-8", errors="ignore")

    # Find #smp-post-content body
    m_body = re.search(r'<div id="smp-post-content"[^>]*>([\s\S]*)</div>\s*</body>', raw, re.IGNORECASE)
    body = m_body.group(1) if m_body else raw

    # Find all problem headers
    header_re = re.compile(
        r'<h3[^>]*class="smp-problem-header"[^>]*>\s*<span[^>]*>\s*Bài\s+(\d+)\s*\(([^)]+)\)\s*</span>\s*</h3>',
        re.IGNORECASE,
    )
    matches = list(header_re.finditer(body))
    problems = []
    for idx, m in enumerate(matches):
        pnum = int(m.group(1))
        pts_str = m.group(2).replace(",", ".")
        m_pts = re.search(r"(\d+(?:\.\d+)?)", pts_str)
        pts = float(m_pts.group(1)) if m_pts else 5.0
        day = "Ngày 1" if pnum <= (3 if year == 2025 else 4) else "Ngày 2"

        start = m.end()
        end = matches[idx + 1].start() if idx + 1 < len(matches) else len(body)
        chunk = body[start:end]
        # Strip next-day h2 heading if present at end of Day 1 last problem
        chunk = re.sub(r'<h2[^>]*id="ngay-2"[\s\S]*$', "", chunk, flags=re.IGNORECASE).strip()

        # Split statement and hint <details>
        m_det = re.search(r'<details[^>]*class="igo-hint-clean"[^>]*>[\s\S]*?</details>', chunk, re.IGNORECASE)
        hint_html = m_det.group(0).strip() if m_det else ""
        stmt_html = (chunk[:m_det.start()] if m_det else chunk).strip()

        plain = strip_html(stmt_html + " " + hint_html)
        pid = f"VMO{year}_N{1 if day == 'Ngày 1' else 2}_B{pnum}"
        subject, tags, real_world = classify_problem(plain)
        if pid in MANUAL_OVERRIDES:
            subject, tags = MANUAL_OVERRIDES[pid]

        problems.append({
            "id": pid,
            "year": year,
            "day": day,
            "num": pnum,
            "label": f"Bài {pnum}",
            "points": pts,
            "subject": subject,
            "tags": tags,
            "realWorld": real_world,
            "url": f"/posts/math/vmo/vmo-{year}.html",
            "stmt_html": stmt_html,
            "hint_html": hint_html,
        })
    return problems


def render_topic_page(spec: dict, items: list[dict]) -> str:
    items_sorted = sorted(items, key=lambda x: (-x["year"], x["num"]))
    blocks = []
    for i, p in enumerate(items_sorted, 1):
        pts_disp = f"{p['points']:.1f}".replace(".", ",")
        blocks.append(f"""        <h3>{i}. VMO {p['year']} — {p['day']}, {p['label']} ({pts_disp} điểm)</h3>
        {p['stmt_html']}
        {p['hint_html']}
        <p style="margin-top: 8px; margin-bottom: 20px;">
            <a href="{p['url']}" style="color: var(--accent-cyan, #0284c7); text-decoration: none; font-size: 0.9rem;"><svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="display:inline-block;vertical-align:-2px;margin-right:4px;" aria-hidden="true"><path d="M7 17 17 7"/><path d="M7 7h10v10"/></svg>Xem toàn bộ đề thi VMO {p['year']}</a>
        </p>
        <hr style="border: none; border-top: 1px dashed rgba(128,128,128,0.25); margin: 22px 0;">""")

    body_html = "\n\n".join(blocks) if blocks else "<p>Đang cập nhật dữ liệu.</p>"
    return f"""<!DOCTYPE html>
<html lang="vi">
<head>
    <link rel="manifest" href="/manifest.json">
    <meta name="theme-color" content="#121212">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="apple-mobile-web-app-capable" content="yes">
    <meta name="mobile-web-app-capable" content="yes">
    <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
    <meta name="apple-mobile-web-app-title" content="SMP">
    <link rel="apple-touch-icon" href="/core/image/favicon-192.png">
    <meta charset="UTF-8">
    <title>SMP — {spec['title']}</title>

    <meta name="post-id" content="{spec['post_id']}">
    <meta name="category-name" content="MATH">
    <meta name="category-url" content="/pages/toanhoc.html">
    <meta name="subcategory-name" content="VMO">
    <meta name="subcategory-filter" content="vmo">

    <script src="/core/js/post-layout.js?v=11"></script>
    <meta name="description" content="{spec['subtitle']}">
    <meta property="og:title" content="SMP — {spec['title']}">
    <meta property="og:description" content="{spec['subtitle']}">
    <meta property="og:image" content="https://smp-math.com/core/image/image_49b1a4.png">
    <meta property="og:url" content="https://smp-math.com/posts/math/vmo/{spec['slug']}.html">
    <meta property="og:type" content="article">
    <meta property="og:site_name" content="Secrets of Mathematical Principles">
{HINT_STYLE}
</head>
<body>
    <div id="smp-post-content" style="display: none;">
        <div class="header-box">
            <h1>{spec['title']}</h1>
            <p style="text-align: center; color: var(--exam-text-color); opacity: 0.8; font-style: italic;">{spec['subtitle']} · Gồm {len(items_sorted)} bài toán</p>
        </div>

        <div>
            <a href="/posts/math/vmo/de-thi-vmo.html" class="igo-nav-link">← Tổng quan Đề Thi VMO (2011 – 2026)</a>
        </div>

        <button class="pdf-download-btn" onclick="window.print()" title="Tải xuống hoặc In bài viết này">
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg>
            Tải bản PDF
        </button>

{body_html}
    </div>
</body>
</html>
"""


def main():
    all_problems = []
    for year in range(2011, 2027):
        probs = extract_year_problems(year)
        all_problems.extend(probs)
    print(f"Extracted {len(all_problems)} VMO problems across 2011-2026.")

    # Count by subject
    by_subj = {}
    for p in all_problems:
        by_subj[p["subject"]] = by_subj.get(p["subject"], 0) + 1
    print("Subject counts:", json.dumps(by_subj, ensure_ascii=False))

    # Update vmo-analytics.json (strip heavy HTML fields)
    analytics = json.loads(ANALYTICS_FILE.read_text(encoding="utf-8"))
    analytics["problems"] = [
        {
            "id": p["id"],
            "year": p["year"],
            "day": p["day"],
            "label": p["label"],
            "points": p["points"],
            "subject": p["subject"],
            "tags": p["tags"],
            "realWorld": p["realWorld"],
            "url": p["url"],
        }
        for p in all_problems
    ]
    analytics["summary"]["totalProblems"] = len(all_problems)
    analytics["summary"]["taggedProblems"] = len(all_problems)
    ANALYTICS_FILE.write_text(json.dumps(analytics, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Updated {ANALYTICS_FILE}")

    # Generate 7 topic-split HTML files
    for spec in TOPIC_PAGES:
        if spec.get("tag_filter"):
            items = [p for p in all_problems if spec["tag_filter"] in p["tags"]]
        elif spec.get("tag_filter_in"):
            allowed = spec["tag_filter_in"]
            items = [p for p in all_problems if (p["subject"] in (spec["subjects"] or set())) or any(t in allowed for t in p["tags"])]
        else:
            items = [p for p in all_problems if p["subject"] in spec["subjects"]]

        out_path = VMO_DIR / f"{spec['slug']}.html"
        out_path.write_text(render_topic_page(spec, items), encoding="utf-8")
        print(f"  Generated {out_path.name}: {len(items)} problems")


if __name__ == "__main__":
    main()
