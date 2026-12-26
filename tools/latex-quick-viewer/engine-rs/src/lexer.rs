/// Lossless top-level segmenter that protects immutable spans BEFORE any math tagging:
/// 1. Existing LaTeX blocks (`$$...$$`, `\[...\]`, `$...$`) -> 100% Idempotency!
/// 2. URLs (`https://...`, `http://...`) -> never mangled by fraction rules!
/// 3. Dates (`10/11/2026`, `20/1/2026`) -> never turned into `\frac{10}{11}`!
/// 4. Vietnamese slash abbreviations (`c/m`, `đ/k`, `t/m`, `t/c`, `p/s`, `d/k`, `v/v`, `a/c`).

#[derive(Debug, Clone, PartialEq, Eq)]
pub enum SegmentKind {
    /// Already valid LaTeX (`$...$`, `$$...$$`, `\[...\]`) — must be emitted verbatim.
    ProtectedMath,
    /// URL, date, or Vietnamese slash abbreviation — must be emitted verbatim as plain text.
    ProtectedText,
    /// Unprocessed raw text slice eligible for domain-aware math tagging & AST parsing.
    RawText,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Segment<'a> {
    pub kind: SegmentKind,
    pub text: &'a str,
    pub utf16_start: usize,
    pub utf16_end: usize,
}

const SLASH_ABBRS: &[&str] = &["c/m", "t/m", "đ/k", "d/k", "t/c", "p/s", "v/v", "a/c"];

fn is_word_boundary_before(s: &str, byte_idx: usize) -> bool {
    if byte_idx == 0 {
        return true;
    }
    match s[..byte_idx].chars().next_back() {
        Some(c) => !c.is_alphanumeric() && c != '_',
        None => true,
    }
}

fn is_word_boundary_after(s: &str, byte_idx: usize) -> bool {
    if byte_idx >= s.len() {
        return true;
    }
    match s[byte_idx..].chars().next() {
        Some(c) => !c.is_alphanumeric() && c != '_',
        None => true,
    }
}

fn try_match_url(s: &str, i: usize) -> Option<usize> {
    let rest = &s[i..];
    if rest.starts_with("https://") || rest.starts_with("http://") {
        let mut end = i;
        for (off, ch) in rest.char_indices() {
            if ch.is_whitespace() || matches!(ch, '"' | '\'' | '<' | '>' | ')') {
                break;
            }
            end = i + off + ch.len_utf8();
        }
        // Trim trailing sentence punctuation (`.`, `,`, `;`)
        while end > i {
            let last = s[..end].chars().next_back().unwrap();
            if matches!(last, '.' | ',' | ';' | '!' | '?') {
                end -= last.len_utf8();
            } else {
                break;
            }
        }
        if end > i + 8 {
            return Some(end);
        }
    }
    None
}

fn try_match_existing_math(s: &str, i: usize) -> Option<usize> {
    let rest = &s[i..];
    // $$ ... $$
    if rest.starts_with("$$") {
        if let Some(rel_end) = rest[2..].find("$$") {
            return Some(i + 2 + rel_end + 2);
        }
    }
    // \[ ... \]
    if rest.starts_with("\\[") {
        if let Some(rel_end) = rest[2..].find("\\]") {
            return Some(i + 2 + rel_end + 2);
        }
    }
    // $ ... $ (single line, non-empty, not escaped)
    if rest.starts_with('$') && !rest.starts_with("$$") {
        let mut chars = rest[1..].char_indices();
        let mut prev_bs = false;
        while let Some((off, ch)) = chars.next() {
            if ch == '\n' {
                return None;
            }
            if ch == '$' && !prev_bs {
                if off > 0 {
                    return Some(i + 1 + off + 1);
                }
                return None;
            }
            prev_bs = ch == '\\' && !prev_bs;
        }
    }
    None
}

fn try_match_date(s: &str, i: usize) -> Option<usize> {
    if !is_word_boundary_before(s, i) {
        return None;
    }
    let bytes = s.as_bytes();
    let n = bytes.len();
    // DD/MM/YYYY
    let mut p = i;
    let d1_start = p;
    while p < n && bytes[p].is_ascii_digit() && p - d1_start < 2 {
        p += 1;
    }
    if p == d1_start || p >= n || bytes[p] != b'/' {
        return None;
    }
    let day: u32 = s[d1_start..p].parse().ok()?;
    p += 1;
    let m_start = p;
    while p < n && bytes[p].is_ascii_digit() && p - m_start < 2 {
        p += 1;
    }
    if p == m_start || p >= n || bytes[p] != b'/' {
        return None;
    }
    let month: u32 = s[m_start..p].parse().ok()?;
    p += 1;
    let y_start = p;
    while p < n && bytes[p].is_ascii_digit() && p - y_start < 4 {
        p += 1;
    }
    let y_len = p - y_start;
    if (y_len == 4 || y_len == 2) && day >= 1 && day <= 31 && month >= 1 && month <= 12 && is_word_boundary_after(s, p) {
        return Some(p);
    }
    None
}

fn try_match_slash_abbr(s: &str, i: usize) -> Option<usize> {
    if !is_word_boundary_before(s, i) {
        return None;
    }
    let rest = &s[i..];
    let lower_prefix: String = rest.chars().take(4).collect::<String>().to_lowercase();
    for abbr in SLASH_ABBRS {
        if lower_prefix.starts_with(abbr) {
            // Compute exact byte length in `rest` matching `abbr.chars().count()`
            let char_count = abbr.chars().count();
            let byte_len: usize = rest.chars().take(char_count).map(|c| c.len_utf8()).sum();
            let end = i + byte_len;
            if is_word_boundary_after(s, end) {
                return Some(end);
            }
        }
    }
    None
}

pub fn segment_line<'a>(line: &'a str) -> Vec<Segment<'a>> {
    let mut out = Vec::new();
    let mut i = 0usize;
    let mut raw_start = 0usize;
    let mut utf16_pos = 0usize;
    let mut raw_utf16_start = 0usize;

    while i < line.len() {
        let protected = if let Some(end) = try_match_existing_math(line, i) {
            Some((SegmentKind::ProtectedMath, end))
        } else if let Some(end) = try_match_url(line, i) {
            Some((SegmentKind::ProtectedText, end))
        } else if let Some(end) = try_match_date(line, i) {
            Some((SegmentKind::ProtectedText, end))
        } else if let Some(end) = try_match_slash_abbr(line, i) {
            Some((SegmentKind::ProtectedText, end))
        } else {
            None
        };

        if let Some((kind, end)) = protected {
            if i > raw_start {
                out.push(Segment {
                    kind: SegmentKind::RawText,
                    text: &line[raw_start..i],
                    utf16_start: raw_utf16_start,
                    utf16_end: utf16_pos,
                });
            }
            let slice = &line[i..end];
            let slice_u16 = slice.encode_utf16().count();
            out.push(Segment {
                kind,
                text: slice,
                utf16_start: utf16_pos,
                utf16_end: utf16_pos + slice_u16,
            });
            utf16_pos += slice_u16;
            i = end;
            raw_start = end;
            raw_utf16_start = utf16_pos;
        } else {
            let ch = line[i..].chars().next().unwrap();
            i += ch.len_utf8();
            utf16_pos += ch.len_utf16();
        }
    }

    if raw_start < line.len() {
        out.push(Segment {
            kind: SegmentKind::RawText,
            text: &line[raw_start..],
            utf16_start: raw_utf16_start,
            utf16_end: utf16_pos,
        });
    }

    out
}
