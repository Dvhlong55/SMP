use crate::ast::Expr;

fn needs_space_between(prev: &str, next: &str) -> bool {
    if prev.is_empty() || next.is_empty() {
        return false;
    }
    let last = prev.chars().next_back().unwrap();
    let first = next.chars().next().unwrap();

    // After a LaTeX command like `\le`, `\tau`, `\sin`, `\triangle`, `\pi` followed by a letter or digit
    if prev.ends_with(|c: char| c.is_ascii_alphabetic()) {
        // Check if prev ends with a `\cmd`
        if let Some(bs) = prev.rfind('\\') {
            let tail = &prev[bs + 1..];
            if !tail.is_empty() && tail.chars().all(|c| c.is_ascii_alphabetic()) {
                if first.is_ascii_alphanumeric() {
                    return true;
                }
            }
        }
    }

    // Space after comma
    if last == ',' {
        return true;
    }

    // Binary/relational spacing (keep `+` and `-` compact like `a+b`, `p-1`, `n+1`)
    let is_rel_or_op = |s: &str| {
        matches!(
            s,
            "=" | "<" | ">" | "\\le" | "\\ge" | "\\neq" | "\\equiv" | "\\Rightarrow"
                | "\\Leftrightarrow" | "\\to" | "\\in" | "\\mid" | "\\parallel"
                | "\\cup" | "\\cap" | "\\cdot" | "\\times" | "\\pm"
        )
    };
    if is_rel_or_op(prev.trim()) || is_rel_or_op(next.trim()) {
        // Don't put space between `(` and unary `-`, or before `)`
        if last == '(' || last == '[' || last == '{' || first == ')' || first == ']' || first == '}' || first == ',' {
            return false;
        }
        return true;
    }

    false
}

/// Emit canonical, idempotent LaTeX from a typed `Expr` AST.
pub fn emit_latex(expr: &Expr) -> String {
    match expr {
        Expr::Cmd(c) => c.clone(),
        Expr::Ident(s) => s.clone(),
        Expr::Number(n) => n.clone(),
        Expr::Op(op) => op.clone(),
        Expr::Raw(r) => r.clone(),
        Expr::Frac(num, den) => {
            format!("\\frac{{{}}}{{{}}}", emit_latex(num), emit_latex(den))
        }
        Expr::Sqrt { degree, body } => match degree {
            Some(d) => format!("\\sqrt[{}]{{{}}}", emit_latex(d), emit_latex(body)),
            None => format!("\\sqrt{{{}}}", emit_latex(body)),
        },
        Expr::Script { base, sub, sup } => {
            let mut out = emit_latex(base);
            if let Some(s) = sub {
                out.push_str("_{");
                out.push_str(&emit_latex(s));
                out.push('}');
            }
            if let Some(p) = sup {
                out.push_str("^{");
                out.push_str(&emit_latex(p));
                out.push('}');
            }
            out
        }
        Expr::Group { open, inner, close, auto_size } => {
            let body = emit_latex(inner);
            if *auto_size && inner.is_tall() {
                format!("\\left{}{}\\right{}", open, body, close)
            } else {
                format!("{}{}{}", open, body, close)
            }
        }
        Expr::Factorial(inner) => format!("{}!", emit_latex(inner)),
        Expr::Prime(inner, count) => format!("{}{}", emit_latex(inner), "'".repeat(*count)),
        Expr::Pmod(inner) => format!("\\pmod{{{}}}", emit_latex(inner)),
        Expr::MacroCall { name, args } => {
            let mut out = name.clone();
            for a in args {
                out.push('{');
                out.push_str(&emit_latex(a));
                out.push('}');
            }
            out
        }
        Expr::Seq(items) => {
            let mut out = String::new();
            let mut prev_piece = String::new();
            for item in items {
                let piece = emit_latex(item);
                if piece.is_empty() {
                    continue;
                }
                if !out.is_empty() && needs_space_between(&prev_piece, &piece) {
                    out.push(' ');
                }
                out.push_str(&piece);
                prev_piece = piece;
            }
            out
        }
    }
}
