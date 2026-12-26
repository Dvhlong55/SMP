use crate::ast::Expr;
use crate::domain::Domain;

/// Math-level token produced inside a detected math span.
#[derive(Debug, Clone, PartialEq)]
enum MTok {
    /// Existing LaTeX command (already starts with `\`) — NEVER double-escaped.
    Cmd(String),
    Ident(String),
    Number(String),
    Op(String),
    Slash,
    Caret,
    Underscore,
    LParen,
    RParen,
    LBracket,
    RBracket,
    LBrace,
    RBrace,
    Pipe,
    Bang,
    Prime,
    Comma,
    Colon,
    Ellipsis,
}

fn is_vi_letter(c: char) -> bool {
    c.is_alphabetic()
}

/// Tokenize a raw math segment into typed math tokens.
fn lex_math(input: &str, domain: Domain) -> Vec<MTok> {
    let mut toks = Vec::new();
    let chars: Vec<(usize, char)> = input.char_indices().collect();
    let n = chars.len();
    let mut i = 0usize;

    while i < n {
        let (byte_pos, ch) = chars[i];
        if ch.is_whitespace() {
            i += 1;
            continue;
        }

        // 1. Existing LaTeX command `\cmd` (immutable!)
        if ch == '\\' {
            let start = byte_pos;
            i += 1;
            if i < n && chars[i].1.is_ascii_alphabetic() {
                while i < n && chars[i].1.is_ascii_alphabetic() {
                    i += 1;
                }
            } else if i < n {
                // Single-char escaped symbol like `\{`, `\}`, `\,`, `\;`, `\\`
                i += 1;
            }
            let end = if i < n { chars[i].0 } else { input.len() };
            toks.push(MTok::Cmd(input[start..end].to_string()));
            continue;
        }

        // 2. Multi-char operators
        let rest = &input[byte_pos..];
        if rest.starts_with("<=>") {
            toks.push(MTok::Op("\\Leftrightarrow".into()));
            i += 3;
            continue;
        }
        if rest.starts_with("=>") {
            toks.push(MTok::Op("\\Rightarrow".into()));
            i += 2;
            continue;
        }
        if rest.starts_with("->") {
            toks.push(MTok::Op("\\to".into()));
            i += 2;
            continue;
        }
        if rest.starts_with("<=") {
            toks.push(MTok::Op("\\le".into()));
            i += 2;
            continue;
        }
        if rest.starts_with(">=") {
            toks.push(MTok::Op("\\ge".into()));
            i += 2;
            continue;
        }
        if rest.starts_with("!=") {
            toks.push(MTok::Op("\\neq".into()));
            i += 2;
            continue;
        }
        if rest.starts_with("==") {
            toks.push(MTok::Op("\\equiv".into()));
            i += 2;
            continue;
        }
        if rest.starts_with("//") {
            toks.push(MTok::Op("\\parallel".into()));
            i += 2;
            continue;
        }
        if rest.starts_with("...") {
            toks.push(MTok::Ellipsis);
            i += 3;
            continue;
        }

        // 3. Unicode math symbols
        match ch {
            '≤' => { toks.push(MTok::Op("\\le".into())); i += 1; continue; }
            '≥' => { toks.push(MTok::Op("\\ge".into())); i += 1; continue; }
            '≠' => { toks.push(MTok::Op("\\neq".into())); i += 1; continue; }
            '≡' => { toks.push(MTok::Op("\\equiv".into())); i += 1; continue; }
            '⇒' => { toks.push(MTok::Op("\\Rightarrow".into())); i += 1; continue; }
            '⇔' => { toks.push(MTok::Op("\\Leftrightarrow".into())); i += 1; continue; }
            '→' => { toks.push(MTok::Op("\\to".into())); i += 1; continue; }
            '∞' => { toks.push(MTok::Cmd("\\infty".into())); i += 1; continue; }
            '∩' => { toks.push(MTok::Op("\\cap".into())); i += 1; continue; }
            '∪' => { toks.push(MTok::Op("\\cup".into())); i += 1; continue; }
            '∈' => { toks.push(MTok::Op("\\in".into())); i += 1; continue; }
            '∀' => { toks.push(MTok::Cmd("\\forall".into())); i += 1; continue; }
            '∃' => { toks.push(MTok::Cmd("\\exists".into())); i += 1; continue; }
            '×' => { toks.push(MTok::Op("\\times".into())); i += 1; continue; }
            '·' => { toks.push(MTok::Op("\\cdot".into())); i += 1; continue; }
            '±' => { toks.push(MTok::Op("\\pm".into())); i += 1; continue; }
            '…' => { toks.push(MTok::Ellipsis); i += 1; continue; }
            _ => {}
        }

        // 4. Single-char delimiters & operators
        match ch {
            '/' => { toks.push(MTok::Slash); i += 1; continue; }
            '^' => { toks.push(MTok::Caret); i += 1; continue; }
            '_' => { toks.push(MTok::Underscore); i += 1; continue; }
            '(' => { toks.push(MTok::LParen); i += 1; continue; }
            ')' => { toks.push(MTok::RParen); i += 1; continue; }
            '[' => { toks.push(MTok::LBracket); i += 1; continue; }
            ']' => { toks.push(MTok::RBracket); i += 1; continue; }
            '{' => { toks.push(MTok::LBrace); i += 1; continue; }
            '}' => { toks.push(MTok::RBrace); i += 1; continue; }
            '|' => { toks.push(MTok::Pipe); i += 1; continue; }
            '!' => { toks.push(MTok::Bang); i += 1; continue; }
            '\'' => { toks.push(MTok::Prime); i += 1; continue; }
            ',' => { toks.push(MTok::Comma); i += 1; continue; }
            ':' => { toks.push(MTok::Colon); i += 1; continue; }
            '*' => { toks.push(MTok::Op("\\cdot".into())); i += 1; continue; }
            '+' | '-' | '=' | '<' | '>' => {
                toks.push(MTok::Op(ch.to_string()));
                i += 1;
                continue;
            }
            _ => {}
        }

        // 5. Numbers (including decimals like `3.14`)
        if ch.is_ascii_digit() {
            let start = byte_pos;
            i += 1;
            while i < n && chars[i].1.is_ascii_digit() {
                i += 1;
            }
            if i + 1 < n && chars[i].1 == '.' && chars[i + 1].1.is_ascii_digit() {
                i += 1;
                while i < n && chars[i].1.is_ascii_digit() {
                    i += 1;
                }
            }
            let end = if i < n { chars[i].0 } else { input.len() };
            toks.push(MTok::Number(input[start..end].to_string()));
            continue;
        }

        // 6. Identifiers & Vietnamese math shorthand (`căn`, `can`, `tg`, `g`, `tau`, `phi`, `pi`, `oo`, ...)
        if is_vi_letter(ch) {
            let start = byte_pos;
            i += 1;
            while i < n && is_vi_letter(chars[i].1) {
                i += 1;
            }
            let end = if i < n { chars[i].0 } else { input.len() };
            let word = &input[start..end];
            let lower = word.to_lowercase();

            // Check multi-word Vietnamese radical: `căn bậc <n>`
            if lower == "căn" || lower == "can" {
                // Peek if followed by `bậc` / `bac`
                let mut k = i;
                while k < n && chars[k].1.is_whitespace() { k += 1; }
                if k < n {
                    let b_start = chars[k].0;
                    let mut k2 = k;
                    while k2 < n && is_vi_letter(chars[k2].1) { k2 += 1; }
                    let b_end = if k2 < n { chars[k2].0 } else { input.len() };
                    let next_w = input[b_start..b_end].to_lowercase();
                    if next_w == "bậc" || next_w == "bac" {
                        // Look for degree digit/letter after `bậc`
                        let mut k3 = k2;
                        while k3 < n && chars[k3].1.is_whitespace() { k3 += 1; }
                        if k3 < n && (chars[k3].1.is_ascii_digit() || chars[k3].1.is_ascii_alphabetic()) {
                            let d_start = chars[k3].0;
                            let mut k4 = k3 + 1;
                            while k4 < n && chars[k4].1.is_ascii_digit() { k4 += 1; }
                            let d_end = if k4 < n { chars[k4].0 } else { input.len() };
                            let deg = &input[d_start..d_end];
                            toks.push(MTok::Cmd("\\sqrt".into()));
                            toks.push(MTok::LBracket);
                            toks.push(MTok::Ident(deg.to_string()));
                            toks.push(MTok::RBracket);
                            i = k4;
                            continue;
                        }
                    }
                }
                // Check `can3(...)` or `căn2` (digit immediately attached)
                if i < n && chars[i].1.is_ascii_digit() {
                    let d_start = chars[i].0;
                    let mut d_i = i;
                    while d_i < n && chars[d_i].1.is_ascii_digit() { d_i += 1; }
                    let d_end = if d_i < n { chars[d_i].0 } else { input.len() };
                    let digits = &input[d_start..d_end];
                    // If followed by `(` -> `can3(abc)` means cube root `\sqrt[3]{abc}`
                    if d_i < n && chars[d_i].1 == '(' {
                        toks.push(MTok::Cmd("\\sqrt".into()));
                        toks.push(MTok::LBracket);
                        toks.push(MTok::Number(digits.to_string()));
                        toks.push(MTok::RBracket);
                        i = d_i;
                        continue;
                    } else {
                        // `căn2` -> `\sqrt{2}`
                        toks.push(MTok::Cmd("\\sqrt".into()));
                        toks.push(MTok::LBrace);
                        toks.push(MTok::Number(digits.to_string()));
                        toks.push(MTok::RBrace);
                        i = d_i;
                        continue;
                    }
                }
                toks.push(MTok::Cmd("\\sqrt".into()));
                continue;
            }

            // Standard math function & Greek keyword mapping
            match lower.as_str() {
                "sqrt" => toks.push(MTok::Cmd("\\sqrt".into())),
                "tau" => toks.push(MTok::Cmd("\\tau".into())),
                "phi" => toks.push(MTok::Cmd("\\varphi".into())),
                "pi" => toks.push(MTok::Cmd("\\pi".into())),
                "alpha" => toks.push(MTok::Cmd("\\alpha".into())),
                "beta" => toks.push(MTok::Cmd("\\beta".into())),
                "gamma" => toks.push(MTok::Cmd("\\gamma".into())),
                "delta" => toks.push(MTok::Cmd(if word.starts_with('D') { "\\Delta" } else { "\\delta" }.into())),
                "theta" => toks.push(MTok::Cmd("\\theta".into())),
                "lambda" => toks.push(MTok::Cmd("\\lambda".into())),
                "sigma" => toks.push(MTok::Cmd(if word.starts_with('S') { "\\Sigma" } else { "\\sigma" }.into())),
                "omega" => toks.push(MTok::Cmd(if word.starts_with('O') { "\\Omega" } else { "\\omega" }.into())),
                "oo" => toks.push(MTok::Cmd("\\infty".into())),
                "sin" => toks.push(MTok::Cmd("\\sin".into())),
                "cos" => toks.push(MTok::Cmd("\\cos".into())),
                "tan" => toks.push(MTok::Cmd("\\tan".into())),
                "cot" => toks.push(MTok::Cmd("\\cot".into())),
                "ln" => toks.push(MTok::Cmd("\\ln".into())),
                "log" => toks.push(MTok::Cmd("\\log".into())),
                "lim" => toks.push(MTok::Cmd("\\lim".into())),
                "max" => toks.push(MTok::Cmd("\\max".into())),
                "min" => toks.push(MTok::Cmd("\\min".into())),
                "gcd" => toks.push(MTok::Cmd("\\gcd".into())),
                "lcm" => toks.push(MTok::Cmd("\\operatorname{lcm}".into())),
                "sum" => toks.push(MTok::Cmd("\\sum".into())),
                "prod" => toks.push(MTok::Cmd("\\prod".into())),
                "int" => toks.push(MTok::Cmd("\\int".into())),
                "floor" => toks.push(MTok::Cmd("\\lfloor".into())),
                "tg" if domain == Domain::Geometry => toks.push(MTok::Cmd("\\triangle".into())),
                "u" if word == "U" && domain == Domain::Combinatorics => toks.push(MTok::Op("\\cup".into())),
                "mod" => toks.push(MTok::Ident("mod".into())),
                _ => toks.push(MTok::Ident(word.to_string())),
            }
            continue;
        }

        // Fallback single char
        i += 1;
    }

    toks
}

struct Parser {
    toks: Vec<MTok>,
    pos: usize,
    domain: Domain,
}

impl Parser {
    fn new(toks: Vec<MTok>, domain: Domain) -> Self {
        Self { toks, pos: 0, domain }
    }

    fn peek(&self) -> Option<&MTok> {
        self.toks.get(self.pos)
    }

    fn peek_at(&self, offset: usize) -> Option<&MTok> {
        self.toks.get(self.pos + offset)
    }

    fn next(&mut self) -> Option<MTok> {
        if self.pos < self.toks.len() {
            let t = self.toks[self.pos].clone();
            self.pos += 1;
            Some(t)
        } else {
            None
        }
    }

    fn parse_all(&mut self) -> Expr {
        let mut items = Vec::new();
        while self.peek().is_some() {
            items.push(self.parse_relation_item());
        }
        if items.len() == 1 {
            items.pop().unwrap()
        } else {
            Expr::Seq(items)
        }
    }

    fn is_stop_for_term(&self) -> bool {
        match self.peek() {
            None => true,
            Some(
                MTok::RParen
                | MTok::RBracket
                | MTok::RBrace
                | MTok::Comma
                | MTok::Colon
                | MTok::Op(_),
            ) => true,
            _ => false,
        }
    }

    fn parse_relation_item(&mut self) -> Expr {
        // Standalone operators, commas, colons, ellipsis
        match self.peek() {
            Some(MTok::Op(_)) => {
                if let Some(MTok::Op(op)) = self.next() {
                    return Expr::Op(op);
                }
            }
            Some(MTok::Comma) => {
                self.next();
                return Expr::Raw(",".into());
            }
            Some(MTok::Colon) => {
                self.next();
                return Expr::Op(":".into());
            }
            Some(MTok::Ellipsis) => {
                self.next();
                return Expr::Cmd("\\dots".into());
            }
            Some(MTok::Pipe) => {
                self.next();
                if self.domain == Domain::NumberTheory {
                    return Expr::Op("\\mid".into());
                }
                return Expr::Raw("|".into());
            }
            _ => {}
        }

        self.parse_fraction_level()
    }

    /// Parse fraction level: `A / B` where `A` and `B` are multiplicative/postfix terms.
    fn parse_fraction_level(&mut self) -> Expr {
        let mut left = self.parse_mul_term();
        while matches!(self.peek(), Some(MTok::Slash)) {
            self.next(); // consume `/`
            if self.peek().is_none() {
                return Expr::Seq(vec![left, Expr::Raw("/".into())]);
            }
            let right = self.parse_mul_term();
            left = Expr::Frac(Box::new(left.unwrap_parens()), Box::new(right.unwrap_parens()));
        }
        left
    }

    /// Parse a single multiplicative / implicit-product term that can serve as numerator or denominator
    /// of `/`, stopping at `+`, `-`, `=`, `<`, `>`, `,`, `)`, `]`, `}`, or `\cdot`.
    fn parse_mul_term(&mut self) -> Expr {
        let mut factors = Vec::new();
        while !self.is_stop_for_term() && !matches!(self.peek(), Some(MTok::Slash | MTok::Ellipsis)) {
            // Check `(mod X)` -> `\pmod{X}`
            if matches!(self.peek(), Some(MTok::LParen))
                && matches!(self.peek_at(1), Some(MTok::Ident(s)) if s == "mod")
            {
                self.next(); // `(`
                self.next(); // `mod`
                let mut inner = Vec::new();
                while let Some(t) = self.peek() {
                    if matches!(t, MTok::RParen) {
                        self.next();
                        break;
                    }
                    inner.push(self.parse_relation_item());
                }
                let mod_expr = if inner.len() == 1 {
                    inner.pop().unwrap()
                } else {
                    Expr::Seq(inner)
                };
                factors.push(Expr::Pmod(Box::new(mod_expr)));
                continue;
            }

            // Check `|` inside expression: absolute value `|expr|` vs divisibility
            if matches!(self.peek(), Some(MTok::Pipe)) {
                if self.has_matching_pipe_before_op() {
                    self.next(); // open `|`
                    let mut inner = Vec::new();
                    while let Some(t) = self.peek() {
                        if matches!(t, MTok::Pipe) {
                            self.next();
                            break;
                        }
                        inner.push(self.parse_relation_item());
                    }
                    let body = if inner.len() == 1 {
                        inner.pop().unwrap()
                    } else {
                        Expr::Seq(inner)
                    };
                    factors.push(Expr::Group {
                        open: "|".into(),
                        inner: Box::new(body),
                        close: "|".into(),
                        auto_size: false,
                    });
                    continue;
                } else {
                    break;
                }
            }

            let atom = self.parse_postfix();
            let is_big_op = match &atom {
                Expr::Cmd(c) => matches!(c.as_str(), "\\sum" | "\\prod" | "\\int" | "\\lim" | "\\triangle"),
                Expr::Script { base, .. } => matches!(base.as_ref(), Expr::Cmd(c) if matches!(c.as_str(), "\\sum" | "\\prod" | "\\int" | "\\lim")),
                _ => false,
            };
            factors.push(atom);
            // Big prefix operators (`\sum_{n=1}^{\infty}`, `\lim_{x\to 0}`, `\int_0^1`)
            // should NOT swallow a following fraction's numerator!
            if is_big_op {
                break;
            }

            // If we just parsed a `\sin` / `\cos` / `\lim` / `\sum` / `\int` / `\triangle` and
            // next is an argument token, keep going inside this term unless it's a relation.
            if matches!(self.peek(), Some(MTok::Op(_))) {
                break;
            }
        }

        if factors.is_empty() {
            // Safety fallback: consume one token to guarantee forward progress
            if let Some(t) = self.next() {
                return self.tok_to_raw(t);
            }
            return Expr::Raw(String::new());
        }
        if factors.len() == 1 {
            factors.pop().unwrap()
        } else {
            Expr::Seq(factors)
        }
    }

    fn has_matching_pipe_before_op(&self) -> bool {
        let mut k = 1;
        while let Some(t) = self.peek_at(k) {
            match t {
                MTok::Pipe => return k > 1,
                MTok::Op(op) if matches!(op.as_str(), "=" | "<" | ">" | "\\le" | "\\ge" | "\\neq" | "\\equiv" | "\\Rightarrow" | "\\Leftrightarrow") => {
                    return false;
                }
                _ => k += 1,
            }
        }
        false
    }

    /// Parse postfix scripts (`^`, `_`), factorials (`!`), and primes (`'`).
    fn parse_postfix(&mut self) -> Expr {
        let mut base = self.parse_primary();

        loop {
            match self.peek() {
                Some(MTok::Caret) => {
                    self.next();
                    let sup = self.parse_script_arg();
                    base = match base {
                        Expr::Script { base: b, sub, sup: None } => Expr::Script {
                            base: b,
                            sub,
                            sup: Some(Box::new(sup)),
                        },
                        other => Expr::Script {
                            base: Box::new(other),
                            sub: None,
                            sup: Some(Box::new(sup)),
                        },
                    };
                }
                Some(MTok::Underscore) => {
                    self.next();
                    let sub = self.parse_script_arg();
                    base = match base {
                        Expr::Script { base: b, sub: None, sup } => Expr::Script {
                            base: b,
                            sub: Some(Box::new(sub)),
                            sup,
                        },
                        other => Expr::Script {
                            base: Box::new(other),
                            sub: Some(Box::new(sub)),
                            sup: None,
                        },
                    };
                }
                Some(MTok::Bang) => {
                    self.next();
                    base = Expr::Factorial(Box::new(base));
                }
                Some(MTok::Prime) => {
                    let mut count = 0;
                    while matches!(self.peek(), Some(MTok::Prime)) {
                        self.next();
                        count += 1;
                    }
                    base = Expr::Prime(Box::new(base), count);
                }
                _ => break,
            }
        }

        base
    }

    /// Parse the argument of `^` or `_`:
    /// - `{...}` -> inner expression
    /// - `(...)` -> inner expression (unwraps outer parens so `a^(p-1)` -> `a^{p-1}`!)
    /// - single atom (e.g., `2`, `n`, `k`, `\infty`, `-1`)
    fn parse_script_arg(&mut self) -> Expr {
        match self.peek() {
            Some(MTok::LBrace) => {
                self.next();
                let inner = self.parse_until_rbrace();
                inner
            }
            Some(MTok::LParen) => {
                self.next();
                let inner = self.parse_until_rparen();
                inner
            }
            Some(MTok::Op(op)) if op == "-" || op == "+" => {
                let sign = op.clone();
                self.next();
                let atom = self.parse_postfix();
                Expr::Seq(vec![Expr::Op(sign), atom])
            }
            _ => self.parse_primary(),
        }
    }

    fn parse_primary(&mut self) -> Expr {
        match self.next() {
            Some(MTok::Cmd(cmd)) => {
                if cmd == "\\sqrt" {
                    let degree = if matches!(self.peek(), Some(MTok::LBracket)) {
                        self.next();
                        let d = self.parse_until_rbracket();
                        Some(Box::new(d))
                    } else {
                        None
                    };
                    let body = match self.peek() {
                        Some(MTok::LBrace) => {
                            self.next();
                            self.parse_until_rbrace()
                        }
                        Some(MTok::LParen) => {
                            self.next();
                            self.parse_until_rparen()
                        }
                        _ => self.parse_primary(),
                    };
                    return Expr::Sqrt {
                        degree,
                        body: Box::new(body),
                    };
                }
                if cmd == "\\lfloor" {
                    let inner = if matches!(self.peek(), Some(MTok::LParen)) {
                        self.next();
                        self.parse_until_rparen()
                    } else {
                        self.parse_primary()
                    };
                    return Expr::Group {
                        open: "\\lfloor ".into(),
                        inner: Box::new(inner),
                        close: " \\rfloor".into(),
                        auto_size: false,
                    };
                }
                Expr::Cmd(cmd)
            }
            Some(MTok::Ident(id)) => {
                // Geometry angle shorthand: `g ABC` -> `\widehat{ABC}`
                if id == "g" && self.domain == Domain::Geometry {
                    if let Some(MTok::Ident(pts)) = self.peek() {
                        if pts.len() >= 2 && pts.len() <= 4 && pts.chars().all(|c| c.is_ascii_uppercase()) {
                            let angle_pts = pts.clone();
                            self.next();
                            return Expr::MacroCall {
                                name: "\\widehat".into(),
                                args: vec![Expr::Ident(angle_pts)],
                            };
                        }
                    }
                }
                // `C(n,k)` -> `\binom{n}{k}`? Keep standard `C(n,k)` or parse normally as Ident
                Expr::Ident(id)
            }
            Some(MTok::Number(num)) => Expr::Number(num),
            Some(MTok::LParen) => {
                let inner = self.parse_until_rparen();
                Expr::Group {
                    open: "(".into(),
                    inner: Box::new(inner),
                    close: ")".into(),
                    auto_size: false,
                }
            }
            Some(MTok::LBracket) => {
                let inner = self.parse_until_rbracket();
                Expr::Group {
                    open: "[".into(),
                    inner: Box::new(inner),
                    close: "]".into(),
                    auto_size: false,
                }
            }
            Some(MTok::LBrace) => {
                let inner = self.parse_until_rbrace();
                // Inside math (not directly after `^`, `_`, `\sqrt`, `\frac`), `{...}` is a set `\{...\}`!
                Expr::Group {
                    open: "\\{".into(),
                    inner: Box::new(inner),
                    close: "\\}".into(),
                    auto_size: false,
                }
            }
            Some(other) => self.tok_to_raw(other),
            None => Expr::Raw(String::new()),
        }
    }

    fn parse_until_rparen(&mut self) -> Expr {
        let mut items = Vec::new();
        while let Some(t) = self.peek() {
            if matches!(t, MTok::RParen) {
                self.next();
                break;
            }
            items.push(self.parse_relation_item());
        }
        if items.len() == 1 { items.pop().unwrap() } else { Expr::Seq(items) }
    }

    fn parse_until_rbracket(&mut self) -> Expr {
        let mut items = Vec::new();
        while let Some(t) = self.peek() {
            if matches!(t, MTok::RBracket) {
                self.next();
                break;
            }
            items.push(self.parse_relation_item());
        }
        if items.len() == 1 { items.pop().unwrap() } else { Expr::Seq(items) }
    }

    fn parse_until_rbrace(&mut self) -> Expr {
        let mut items = Vec::new();
        while let Some(t) = self.peek() {
            if matches!(t, MTok::RBrace) {
                self.next();
                break;
            }
            items.push(self.parse_relation_item());
        }
        if items.len() == 1 { items.pop().unwrap() } else { Expr::Seq(items) }
    }

    fn tok_to_raw(&self, t: MTok) -> Expr {
        match t {
            MTok::Cmd(c) => Expr::Cmd(c),
            MTok::Ident(s) => Expr::Ident(s),
            MTok::Number(n) => Expr::Number(n),
            MTok::Op(o) => Expr::Op(o),
            MTok::Slash => Expr::Raw("/".into()),
            MTok::Comma => Expr::Raw(",".into()),
            MTok::Colon => Expr::Op(":".into()),
            MTok::Ellipsis => Expr::Cmd("\\dots".into()),
            MTok::Pipe => Expr::Raw("|".into()),
            MTok::RParen => Expr::Raw(")".into()),
            MTok::RBracket => Expr::Raw("]".into()),
            MTok::RBrace => Expr::Raw("\\}".into()),
            _ => Expr::Raw(String::new()),
        }
    }
}

/// Public entry point: parse a raw math segment string into a typed `Expr` AST.
pub fn parse_math_expr(math_str: &str, domain: Domain) -> Expr {
    let toks = lex_math(math_str, domain);
    let mut parser = Parser::new(toks, domain);
    parser.parse_all()
}
