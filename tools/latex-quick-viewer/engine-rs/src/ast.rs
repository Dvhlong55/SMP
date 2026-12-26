/// Typed Immutable Math AST for formal parsing & idempotent LaTeX emission.
#[derive(Debug, Clone, PartialEq)]
pub enum Expr {
    /// Immutable LaTeX command (already has leading `\`, e.g., `\sqrt`, `\tau`, `\pi`).
    Cmd(String),
    /// Identifier / variable (e.g., `x`, `MN`, `AB`, `P`).
    Ident(String),
    /// Numeric literal (e.g., `2`, `180`, `3.14`).
    Number(String),
    /// Binary or relational operator (`+`, `-`, `=`, `\le`, `\ge`, `\neq`, `\Rightarrow`, ...).
    Op(String),
    /// Fraction `\frac{num}{den}`.
    Frac(Box<Expr>, Box<Expr>),
    /// Radical `\sqrt[deg]{body}` or `\sqrt{body}`.
    Sqrt {
        degree: Option<Box<Expr>>,
        body: Box<Expr>,
    },
    /// Subscript and/or superscript attached to a base expression.
    Script {
        base: Box<Expr>,
        sub: Option<Box<Expr>>,
        sup: Option<Box<Expr>>,
    },
    /// Parenthesized / bracketed / braced / abs group.
    Group {
        open: String,
        inner: Box<Expr>,
        close: String,
        auto_size: bool,
    },
    /// Postfix factorial `expr!`.
    Factorial(Box<Expr>),
    /// Postfix prime `expr'` / `expr''`.
    Prime(Box<Expr>, usize),
    /// Modulo suffix `\pmod{expr}`.
    Pmod(Box<Expr>),
    /// Function/macro call with explicit braced argument(s), e.g., `\widehat{ABC}`.
    MacroCall {
        name: String,
        args: Vec<Expr>,
    },
    /// Ordered sequence of expressions (implicit multiplication, relations, etc.).
    Seq(Vec<Expr>),
    /// Raw verbatim LaTeX segment (preserved untouched).
    Raw(String),
}

impl Expr {
    /// Returns true if this expression has tall vertical layout (fractions, sums, integrals)
    /// that benefits from `\left...\right`.
    pub fn is_tall(&self) -> bool {
        match self {
            Expr::Frac(_, _) => true,
            Expr::Cmd(c) => matches!(c.as_str(), "\\sum" | "\\prod" | "\\int"),
            Expr::Sqrt { body, .. } => body.is_tall(),
            Expr::Script { base, sub, sup } => {
                base.is_tall()
                    || sub.as_ref().map_or(false, |s| s.is_tall())
                    || sup.as_ref().map_or(false, |s| s.is_tall())
            }
            Expr::Group { inner, .. } => inner.is_tall(),
            Expr::Seq(items) => items.iter().any(|e| e.is_tall()),
            _ => false,
        }
    }

    /// Unwrap a single outer `(...)` group if present (useful for numerator/denominator of `\frac`).
    pub fn unwrap_parens(self) -> Expr {
        match self {
            Expr::Group { open, inner, close, .. } if open == "(" && close == ")" => *inner,
            other => other,
        }
    }
}
