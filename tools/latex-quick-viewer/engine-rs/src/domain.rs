use serde::Serialize;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(rename_all = "snake_case")]
pub enum Domain {
    Geometry,
    NumberTheory,
    Algebra,
    Combinatorics,
    Calculus,
    General,
}

/// Fast paragraph-level domain classifier (< 0.1 ms) providing prior bias
/// for ambiguous shorthand tokens (e.g., `tg` -> `\triangle` in Geometry,
/// `|` -> `\mid` in NumberTheory).
pub fn classify_domain(text: &str) -> Domain {
    let lower = text.to_lowercase();
    let mut scores = [0i32; 5]; // 0:Geo, 1:NT, 2:Alg, 3:Comb, 4:Calc

    const GEO_KW: &[&str] = &[
        "tam giác", "tam giac", "tứ giác", "tu giac", "nội tiếp", "noi tiep",
        "ngoại tiếp", "ngoai tiep", "trực tâm", "truc tam", "menelaus", "ceva",
        "ptolemy", "đồng quy", "dong quy", "đồng dạng", "dong dang", "tiếp điểm",
        "phương tích", "phuong tich", "hình chiếu", "trung điểm", "vuông góc",
        "tg ", "g ", "đường tròn", "định lý sin",
    ];
    const NT_KW: &[&str] = &[
        "nguyên tố", "nguyen to", "chia hết", "chia het", "số chính phương",
        "chính phương", "fermat", "wilson", "pell", "lte", "mod ", "(mod",
        "gcd(", "lcm(", "tau(", "tau^", "phi(", "v_p", "số dư", "đồng dư",
    ];
    const ALG_KW: &[&str] = &[
        "bđt", "cauchy", "schwarz", "am-gm", "holder", "jensen", "chebyshev",
        "đa thức", "da thuc", "phương trình hàm", "song ánh", "nghiệm của",
        "bất đẳng thức", "biến đổi tương đương", "dấu bằng", "căn", "sqrt",
    ];
    const COMB_KW: &[&str] = &[
        "tổ hợp", "chỉnh hợp", "hoán vị", "dirichlet", "turan", "fibonacci",
        "catalan", "bất biến", "bàn cờ", "domino", "đồ thị", "hall", "derangement",
        "bao hàm", "cách chọn", "c(n,k)", "c(2n",
    ];
    const CALC_KW: &[&str] = &[
        "lim_", "lim ", "tích phân", "tich phan", "int_", "đạo hàm", "dao ham",
        "hội tụ", "hoi tu", "phân kỳ", "stolz", "lagrange", "taylor", "gauss",
        "dãy số", "chuỗi điều hòa", "ln(", "hệ phương trình",
    ];

    for kw in GEO_KW { if lower.contains(kw) { scores[0] += 2; } }
    for kw in NT_KW { if lower.contains(kw) { scores[1] += 2; } }
    for kw in ALG_KW { if lower.contains(kw) { scores[2] += 2; } }
    for kw in COMB_KW { if lower.contains(kw) { scores[3] += 2; } }
    for kw in CALC_KW { if lower.contains(kw) { scores[4] += 2; } }

    let (best_idx, &best_score) = scores
        .iter()
        .enumerate()
        .max_by_key(|(_, &s)| s)
        .unwrap_or((0, &0));

    if best_score == 0 {
        Domain::General
    } else {
        match best_idx {
            0 => Domain::Geometry,
            1 => Domain::NumberTheory,
            2 => Domain::Algebra,
            3 => Domain::Combinatorics,
            4 => Domain::Calculus,
            _ => Domain::General,
        }
    }
}
