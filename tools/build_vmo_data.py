#!/usr/bin/env python3
"""
Convert SMP's 5-sheet VMO Analytics Excel workbook (.xlsx) into core/data/vmo-analytics.json.
Requires: openpyxl (pip install openpyxl)

Usage:
    python tools/build_vmo_data.py core/data/VMO_Analytics_Master.xlsx
"""
import json
import sys
from datetime import date
from pathlib import Path

try:
    import openpyxl
except ImportError:
    print("Missing dependency: pip install openpyxl")
    sys.exit(1)

ROOT = Path(__file__).resolve().parent.parent
OUTPUT = ROOT / "core" / "data" / "vmo-analytics.json"


def num(val):
    if val is None or val == "":
        return None
    try:
        return round(float(val), 2)
    except (ValueError, TypeError):
        return None


def main(xlsx_path: str):
    wb = openpyxl.load_workbook(xlsx_path, data_only=True)

    # 1. Cutoff_VMO_2011_2026
    ws_c = wb["Cutoff_VMO_2011_2026"]
    cutoffs = []
    for row in ws_c.iter_rows(min_row=5, max_row=ws_c.max_row, values_only=True):
        year = num(row[0])
        if not year:
            continue
        cutoffs.append({
            "year": int(year),
            "schoolYear": str(row[1] or ""),
            "problems": int(num(row[6]) or (num(row[4]) or 0) + (num(row[5]) or 0)),
            "maxScore": int(num(row[7]) or 40),
            "kk": num(row[8]),
            "third": num(row[9]),
            "second": num(row[10]),
            "first": num(row[11]),
            "tst": num(row[12]),
            "topScore": num(row[13]),
            "firstCount": int(num(row[14])) if num(row[14]) is not None else None,
            "tstCount": int(num(row[15])) if num(row[15]) is not None else None,
            "totalAwards": int(num(row[16])) if num(row[16]) is not None else None,
            "status": str(row[19] or "").strip(),
            "source": str(row[21] or "").strip(),
            "note": str(row[22] or "").strip(),
        })

    # 2. Tu_Dien_Tag
    ws_t = wb["Tu_Dien_Tag"]
    tags = []
    subjects = []
    for row in ws_t.iter_rows(min_row=5, max_row=ws_t.max_row, values_only=True):
        code = str(row[0] or "").strip()
        if not code:
            continue
        subj = str(row[1] or "").strip()
        if subj and subj not in subjects:
            subjects.append(subj)
        tags.append({
            "code": code,
            "subject": subj,
            "nameVi": str(row[2] or "").strip(),
            "nameEn": str(row[3] or "").strip(),
        })

    # 3. Ma_Tran_De_Bai (only include rows with a subject assigned)
    ws_p = wb["Ma_Tran_De_Bai"]
    problems = []
    for row in ws_p.iter_rows(min_row=5, max_row=ws_p.max_row, values_only=True):
        pid = str(row[0] or "").strip()
        subj = str(row[5] or "").strip()
        if not pid or not subj:
            continue
        p_tags = [str(row[i] or "").strip() for i in (6, 7, 8) if row[i]]
        problems.append({
            "id": pid,
            "year": int(num(row[1]) or 0),
            "day": str(row[2] or "").strip(),
            "label": str(row[3] or "").strip(),
            "points": num(row[4]),
            "subject": subj,
            "tags": p_tags,
            "difficulty": int(num(row[9])) if num(row[9]) is not None else None,
            "realWorld": str(row[10] or "").strip().lower() in ("có", "co", "yes", "true"),
        })

    # 4. Thong_Ke_Don_Vi_TST (skip sample rows)
    ws_u = wb["Thong_Ke_Don_Vi_TST"]
    units = []
    for row in ws_u.iter_rows(min_row=5, max_row=ws_u.max_row, values_only=True):
        name = str(row[1] or "").strip()
        if not name or "MẪU TỔNG TOÀN QUỐC" in name.upper():
            continue
        units.append({
            "year": int(num(row[0]) or 0),
            "unit": name,
            "region": str(row[2] or "").strip(),
            "firstCount": int(num(row[3]) or 0),
            "tstFromVmo": int(num(row[4]) or 0),
            "tstSpecial": int(num(row[5]) or 0),
            "tstTotal": int(num(row[6]) or (num(row[4]) or 0) + (num(row[5]) or 0)),
        })

    firsts = [c["first"] for c in cutoffs if c["first"] is not None]
    tsts = [c["tst"] for c in cutoffs if c["tst"] is not None]
    summary = {
        "totalYears": len(cutoffs),
        "totalProblems": sum(c["problems"] for c in cutoffs),
        "avgFirst": round(sum(firsts) / len(firsts), 2) if firsts else None,
        "avgTST": round(sum(tsts) / len(tsts), 2) if tsts else None,
        "verifiedYears": sum(1 for c in cutoffs if c["status"] == "Đã kiểm chứng"),
        "partialYears": sum(1 for c in cutoffs if c["status"] == "Thiếu một phần"),
        "missingYears": sum(1 for c in cutoffs if c["status"] not in ("Đã kiểm chứng", "Thiếu một phần")),
        "taggedProblems": len(problems),
    }

    payload = {
        "updatedAt": date.today().isoformat(),
        "summary": summary,
        "subjects": subjects,
        "tags": tags,
        "cutoffs": cutoffs,
        "problems": problems,
        "units": units,
    }
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Wrote {OUTPUT} ({len(cutoffs)} years, {len(problems)} tagged problems, {len(units)} unit rows).")


if __name__ == "__main__":
    default_xlsx = ROOT / "core" / "data" / "VMO_Analytics_Master.xlsx"
    target = sys.argv[1] if len(sys.argv) > 1 else str(default_xlsx)
    if not Path(target).exists():
        print(f"Excel file not found: {target}")
        sys.exit(1)
    main(target)
