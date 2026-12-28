/* ==========================================================================
   SMP RICH VISUAL EDITOR & UNIFIED RENDERER
   - SMPRichRenderer: Parser an toàn dùng chung cho Comment & Forum (Whitelist màu, Markdown, LaTeX)
   - SMPRichEditor: CodeMirror 6 Live Visual Engine (Overleaf/Obsidian style) + Fallback Textarea
   ========================================================================== */
(function () {
    'use strict';

    // --------------------------------------------------------------------------
    // 1. UNIFIED SAFE RENDERER (Dùng chung cho cả Comment & Forum)
    // --------------------------------------------------------------------------
    const ALLOWED_COLORS = new Set(['red', 'gold', 'cyan', 'purple']);

    function escapeHTML(str) {
        if (!str) return '';
        return String(str).replace(/[&<>'"]/g, t => (
            { '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[t] || t
        ));
    }

    function parseLatexTextCommands(text) {
        let result = '';
        let i = 0;
        while (i < text.length) {
            if (text.startsWith('\\textbf{', i) || text.startsWith('\\textit{', i) || text.startsWith('\\underline{', i)) {
                let cmdType = 'b';
                let cmdLength = 8;
                if (text.startsWith('\\textit{', i)) { cmdType = 'i'; cmdLength = 8; }
                else if (text.startsWith('\\underline{', i)) { cmdType = 'u'; cmdLength = 11; }

                let braceCount = 1;
                let j = i + cmdLength;
                while (j < text.length && braceCount > 0) {
                    if (text[j] === '{') braceCount++;
                    else if (text[j] === '}') braceCount--;
                    if (braceCount > 0) j++;
                }
                if (j < text.length && text[j] === '}') {
                    const innerText = text.substring(i + cmdLength, j);
                    result += `<${cmdType}>${parseLatexTextCommands(innerText)}</${cmdType}>`;
                    i = j + 1;
                    continue;
                }
            }
            result += text[i];
            i++;
        }
        return result;
    }

    function renderRichText(rawText) {
        if (!rawText) return '';

        // 1. Tách & bảo toàn các khối LaTeX trước khi chạy parser Markdown
        const mathPlaceholders = [];
        const mathRegex = /(\$\$[\s\S]*?\$\$|\\\[[\s\S]*?\\\]|\\\([\s\S]*?\\\)|(?<!\\)\$(?!\$)(?:\\.|[^$\\\n])+?(?<!\\)\$)/g;
        let protectedText = String(rawText).replace(mathRegex, (match) => {
            const idx = mathPlaceholders.length;
            const isBlock = match.startsWith('$$') || match.startsWith('\\[');
            mathPlaceholders.push({ html: escapeHTML(match), isBlock });
            return `\uE000${idx}\uE001`; // ký tự Private Use, không đụng regex @mention / markdown
        });

        // 2. Escape HTML phần văn bản thường & xử lý \textbf, \textit, \underline
        let parsed = parseLatexTextCommands(escapeHTML(protectedText));

        // 3. Inline code `...`
        parsed = parsed.replace(/`([^`\n]+)`/g, '<code class="smp-rich-code">$1</code>');

        // 4. Bold, Italic, Underline Markdown
        parsed = parsed.replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>');
        parsed = parsed.replace(/(^|[^\\])\*([^*\n]+)\*/g, '$1<i>$2</i>');

        // 5. Whitelist màu chữ [color=red|gold|cyan|purple]...[/color]
        parsed = parsed.replace(/\[color=([a-z]+)\]([\s\S]*?)\[\/color\]/gi, (m, color, inner) => {
            const key = String(color).toLowerCase();
            if (!ALLOWED_COLORS.has(key)) return inner;
            return `<span class="smp-color-${key}">${inner}</span>`;
        });

        // 6. Blockquote (> ...) theo từng dòng
        parsed = parsed.replace(/(^|\n)&gt;\s?([^\n]+)/g, '$1<div class="smp-rich-quote">$2</div>');

        // 7. Mentions @user
        parsed = parsed.replace(/(^|[^A-Za-z0-9_.-])@([A-Za-z0-9_.-]+)/g, '$1<span class="forum-mention">@$2</span>');

        // 8. Custom buttons [button:Text|Url], Markdown images ![Alt](Url), & Markdown links [Text](Url)
        parsed = parsed.replace(/\[button:([^\]|]+)\|([^\]]+)\]/g, (m, textVal, urlVal) => {
            const safeUrl = urlVal.trim();
            if (!/^(https?:\/\/|\/)/i.test(safeUrl)) return escapeHTML(textVal);
            return `<div style="text-align:center;margin:12px 0;"><a href="${safeUrl}" target="_blank" rel="noopener" class="btn-primary" style="display:inline-block;text-decoration:none;padding:8px 18px;border-radius:6px;font-weight:bold;font-size:0.82rem;font-family:'JetBrains Mono',monospace;">${textVal.trim()}</a></div>`;
        });
        parsed = parsed.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, (m, altVal, urlVal) => {
            const safeUrl = urlVal.trim();
            if (!/^(https?:\/\/|\/)/i.test(safeUrl)) return '';
            const safeAlt = (altVal || 'Hình minh họa').trim();
            return `<figure class="smp-rich-img-wrap"><img src="${safeUrl}" alt="${safeAlt}" loading="lazy" onclick="window.SMPImageLightbox && window.SMPImageLightbox.open(this.src, this.alt)" title="Bấm để phóng to"></figure>`;
        });
        const LINK_ICON_SVG = '<svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-1.5px;margin-right:3px;display:inline-block;"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>';
        parsed = parsed.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (m, textVal, urlVal) => {
            const safeUrl = urlVal.trim();
            if (!/^(https?:\/\/|\/)/i.test(safeUrl)) return escapeHTML(textVal);
            const label = textVal.trim() || 'Link';
            return `<a href="${safeUrl}" target="_blank" rel="noopener noreferrer" title="${safeUrl}" style="color:var(--accent-cyan);text-decoration:underline;font-weight:500;">${LINK_ICON_SVG}${label}</a>`;
        });

        // 8.5 Tự động chuyển URL dán trần (http://, https://) thành nhãn gọn "Link" (hover hiện URL gốc)
        parsed = parsed.split(/(<[^>]+>)/g).map(part => {
            if (part.startsWith('<')) return part;
            return part.replace(/(https?:\/\/[^\s<>"')]+)/gi, (rawUrl) => {
                const cleanUrl = rawUrl.replace(/[.,;:!?]+$/, '');
                const tail = rawUrl.slice(cleanUrl.length);
                return `<a href="${cleanUrl}" target="_blank" rel="noopener noreferrer" title="${cleanUrl}" style="color:var(--accent-cyan);text-decoration:underline;font-weight:500;">${LINK_ICON_SVG}Link</a>${tail}`;
            });
        }).join('');

        // 9. [smp-box]...[/smp-box]
        parsed = parsed.replace(/\[smp-box\]([\s\S]*?)\[\/smp-box\]/g, '<div class="smp-graybox" style="margin: 12px 0 18px;">$1</div>');

        // 9.1 Hỗ trợ các lệnh phân đoạn LaTeX văn bản phổ biến: \medskip, \bigskip, \smallskip
        parsed = parsed.replace(/\\medskip/g, '<div style="margin: 12px 0;"></div>');
        parsed = parsed.replace(/\\bigskip/g, '<div style="margin: 18px 0;"></div>');
        parsed = parsed.replace(/\\smallskip/g, '<div style="margin: 6px 0;"></div>');

        // 9.2 Hỗ trợ môi trường danh sách LaTeX: \begin{itemize} ... \end{itemize} & \begin{enumerate}
        parsed = parsed.replace(/\\begin\{itemize\}([\s\S]*?)\\end\{itemize\}/g, (m, inner) => {
            const items = inner.split(/\\item\s*/).filter(it => it.trim());
            const lis = items.map(it => `<li style="margin-bottom: 4px;">${it.trim()}</li>`).join('');
            return `<ul style="margin: 10px 0 10px 20px; padding-left: 15px; list-style-type: disc;">${lis}</ul>`;
        });
        parsed = parsed.replace(/\\begin\{enumerate\}([\s\S]*?)\\end\{enumerate\}/g, (m, inner) => {
            const items = inner.split(/\\item\s*/).filter(it => it.trim());
            const lis = items.map(it => `<li style="margin-bottom: 4px;">${it.trim()}</li>`).join('');
            return `<ol style="margin: 10px 0 10px 20px; padding-left: 15px;">${lis}</ol>`;
        });

        // 10. Chuyển \n thành <br> (dọn bớt xung quanh thẻ khối)
        parsed = parsed.replace(/\n/g, '<br>');
        parsed = parsed.replace(/(?:<br>)*(<ul[^>]*>)/g, '$1');
        parsed = parsed.replace(/(<\/ul>)(?:<br>)*/g, '$1');
        parsed = parsed.replace(/(?:<br>)*(<ol[^>]*>)/g, '$1');
        parsed = parsed.replace(/(<\/ol>)(?:<br>)*/g, '$1');
        parsed = parsed.replace(/(?:<br>)*(<div style="margin: [^"]*"><\/div>)(?:<br>)*/g, '$1');
        parsed = parsed.replace(/(?:<br>)*(<figure class="smp-rich-img-wrap">[\s\S]*?<\/figure>)(?:<br>)*/g, '$1');

        // 10.5 Xóa <br> thừa ngay sát công thức khối ($$...$$, \[...\]) để không bị hở khoảng trắng lớn
        parsed = parsed.replace(/(?:<br>)*(\uE000(\d+)\uE001)(?:<br>)*/g, (full, token, idx) => {
            const item = mathPlaceholders[Number(idx)];
            return (item && item.isBlock) ? token : full;
        });

        // 11. Khôi phục công thức LaTeX
        parsed = parsed.replace(/\uE000(\d+)\uE001/g, (_, idx) => {
            const item = mathPlaceholders[Number(idx)];
            return item ? item.html : '';
        });

        return parsed;
    }

    window.SMPRichRenderer = {
        escapeHTML,
        render: renderRichText
    };

    // --------------------------------------------------------------------------
    // 2. SNIPPETS & SLASH COMMANDS DATA
    // --------------------------------------------------------------------------
    const EXTRA_LATEX_SNIPPETS = [
        { text: "\\dfrac{}{}", displayText: "\\dfrac{}{} - Phân số lớn (display)", offset: 3 },
        { text: "\\tfrac{}{}", displayText: "\\tfrac{}{} - Phân số nhỏ", offset: 3 },
        { text: "\\floor{}", displayText: "\\floor{} - Phần nguyên", offset: 1 },
        { text: "\\lfloor  \\rfloor", displayText: "\\lfloor \\rfloor - Phần nguyên", offset: 9 },
        { text: "\\lceil  \\rceil", displayText: "\\lceil \\rceil - Trần", offset: 8 },
        { text: "\\fbox{}", displayText: "\\fbox{} - Đóng khung", offset: 1 },
        { text: "\\iff", displayText: "\\iff - Khi và chỉ khi (⇔)", offset: 0 },
        { text: "\\left(  \\right)", displayText: "\\left( \\right) - Ngoặc tròn tự co giãn", offset: 8 },
        { text: "\\left[  \\right]", displayText: "\\left[ \\right] - Ngoặc vuông tự co giãn", offset: 8 },
        { text: "\\left\\{  \\right\\}", displayText: "\\left\\{ \\right\\} - Ngoặc nhọn tự co giãn", offset: 9 },
        { text: "\\varphi", displayText: "\\varphi - Phi (φ)", offset: 0 },
        { text: "\\phi", displayText: "\\phi - Phi (ϕ)", offset: 0 },
        { text: "\\Phi", displayText: "\\Phi - Phi hoa (Φ)", offset: 0 },
        { text: "\\lim_{n \\to \\infty}", displayText: "\\lim - Giới hạn", offset: 0 },
        { text: "\\binom{}{}", displayText: "\\binom{}{} - Tổ hợp", offset: 3 },
        { text: "\\overline{}", displayText: "\\overline{} - Gạch ngang trên", offset: 1 },
        { text: "\\overrightarrow{}", displayText: "\\overrightarrow{} - Vectơ", offset: 1 },
        { text: "\\widehat{}", displayText: "\\widehat{} - Góc / Mũ", offset: 1 }
    ];
    const BASE_SNIPPETS = (window.SMPLatexCore && Array.isArray(window.SMPLatexCore.snippets))
        ? window.SMPLatexCore.snippets
        : [
            { text: "\\frac{}{}", displayText: "\\frac{}{} - Phân số", offset: 3 },
            { text: "\\sqrt{}", displayText: "\\sqrt{} - Căn bậc hai", offset: 1 },
            { text: "\\sqrt[]{}", displayText: "\\sqrt[]{} - Căn bậc n", offset: 3 },
            { text: "\\sum_{i=1}^{n}", displayText: "\\sum - Tổng", offset: 0 },
            { text: "\\prod_{i=1}^{n}", displayText: "\\prod - Tích", offset: 0 },
            { text: "\\int_{a}^{b}", displayText: "\\int - Tích phân", offset: 0 },
            { text: "\\textbf{}", displayText: "\\textbf{} - In đậm", offset: 1 },
            { text: "\\textit{}", displayText: "\\textit{} - In nghiêng", offset: 1 },
            { text: "\\mathbb{}", displayText: "\\mathbb{} - Tập số (R, N, Z)", offset: 1 },
            { text: "\\mathbf{}", displayText: "\\mathbf{} - Chữ đậm toán học", offset: 1 },
            { text: "\\mathcal{}", displayText: "\\mathcal{} - Chữ thư pháp", offset: 1 },
            { text: "\\mathrm{}", displayText: "\\mathrm{} - Chữ La Mã", offset: 1 },
            { text: "\\mathsf{}", displayText: "\\mathsf{} - Chữ Sans Serif", offset: 1 },
            { text: "\\begin{cases}\n  & \\\\\n  &\n\\end{cases}", displayText: "\\begin{cases} - Hệ phương trình", offset: 22 },
            { text: "\\begin{align*}\n  \n\\end{align*}", displayText: "\\begin{align*} - Căn lề nhiều dòng", offset: 13 },
            { text: "\\Rightarrow", displayText: "\\Rightarrow - Suy ra", offset: 0 },
            { text: "\\Leftrightarrow", displayText: "\\Leftrightarrow - Tương đương", offset: 0 },
            { text: "\\infty", displayText: "\\infty - Vô cực", offset: 0 },
            { text: "\\le", displayText: "\\le - Nhỏ hơn hoặc bằng", offset: 0 },
            { text: "\\ge", displayText: "\\ge - Lớn hơn hoặc bằng", offset: 0 },
            { text: "\\neq", displayText: "\\neq - Khác", offset: 0 },
            { text: "\\equiv", displayText: "\\equiv - Đồng dư", offset: 0 },
            { text: "\\pmod{}", displayText: "\\pmod{} - Modulo", offset: 1 },
            { text: "\\forall", displayText: "\\forall - Với mọi", offset: 0 },
            { text: "\\exists", displayText: "\\exists - Tồn tại", offset: 0 },
            { text: "\\in", displayText: "\\in - Thuộc", offset: 0 },
            { text: "\\subset", displayText: "\\subset - Tập con", offset: 0 },
            { text: "\\cup", displayText: "\\cup - Hợp", offset: 0 },
            { text: "\\cap", displayText: "\\cap - Giao", offset: 0 },
            { text: "\\emptyset", displayText: "\\emptyset - Tập rỗng", offset: 0 }
        ];
    const seenSnippetTexts = new Set(BASE_SNIPPETS.map(s => s.text));
    const LATEX_SNIPPETS = [
        ...BASE_SNIPPETS,
        ...EXTRA_LATEX_SNIPPETS.filter(s => !seenSnippetTexts.has(s.text))
    ];

    const SLASH_ITEMS = [
        { icon: '$x$', label: 'Công thức cùng dòng ($...$)', keywords: 'math inline cong thuc latex', insert: '$$', cursorBack: 1 },
        { icon: '∑', label: 'Công thức khối (\\[...\\])', keywords: 'math block display cong thuc', insert: '\\[\n\n\\]', cursorBack: 3 },
        { icon: 'a/b', label: 'Phân số (\\frac)', keywords: 'frac phan so', insert: '$\\frac{}{}$', cursorBack: 4 },
        { icon: '{', label: 'Hệ phương trình (cases)', keywords: 'cases he phuong trinh', insert: '\\[\n\\begin{cases}\n  \n\\end{cases}\n\\]', cursorBack: 15 },
        { icon: 'B', label: 'Chữ in đậm (**...**)', keywords: 'bold dam', insert: '****', cursorBack: 2 },
        { icon: 'I', label: 'Chữ in nghiêng (*...*)', keywords: 'italic nghieng', insert: '**', cursorBack: 1 },
        { icon: '>', label: 'Trích dẫn (> )', keywords: 'quote trich dan', insert: '> ', cursorBack: 0 },
        { icon: '•', label: 'Danh sách (- )', keywords: 'list danh sach', insert: '- ', cursorBack: 0 },
        { icon: '🖼', label: 'Chèn ảnh (tải lên / dán)', keywords: 'anh image hinh photo pic upload', action: 'upload-image' },
        { icon: '🔗', label: 'Chèn liên kết (Link)', keywords: 'link url lien ket web', action: 'insert-link' }
    ];

    // --------------------------------------------------------------------------
    // 2.5 CLOUDINARY IMAGE UPLOAD & LIGHTBOX
    // --------------------------------------------------------------------------
    const CLOUDINARY_CLOUD = 'mtogaxia';
    const CLOUDINARY_PRESET = 'smp-forum';

    function compressImageForUpload(file) {
        return new Promise((resolve) => {
            if (!file || file.type === 'image/gif' || file.size <= 180 * 1024) {
                resolve(file);
                return;
            }
            const img = new Image();
            const objUrl = URL.createObjectURL(file);
            img.onload = () => {
                URL.revokeObjectURL(objUrl);
                const maxW = 1400;
                let w = img.width, h = img.height;
                if (w > maxW) {
                    h = Math.round(h * (maxW / w));
                    w = maxW;
                }
                const canvas = document.createElement('canvas');
                canvas.width = w;
                canvas.height = h;
                const ctx = canvas.getContext('2d');
                if (!ctx) { resolve(file); return; }
                ctx.drawImage(img, 0, 0, w, h);
                canvas.toBlob((blob) => {
                    if (blob && blob.size < file.size) resolve(blob);
                    else resolve(file);
                }, 'image/webp', 0.85);
            };
            img.onerror = () => { URL.revokeObjectURL(objUrl); resolve(file); };
            img.src = objUrl;
        });
    }

    async function uploadImageToCloudinary(file) {
        if (!file || !String(file.type || '').startsWith('image/')) {
            throw new Error('Chỉ hỗ trợ tệp hình ảnh.');
        }
        if (file.size > 15 * 1024 * 1024) {
            throw new Error('Ảnh vượt quá 15 MB.');
        }
        const prepared = await compressImageForUpload(file);
        const fd = new FormData();
        fd.append('file', prepared, file.name || 'diagram.webp');
        fd.append('upload_preset', CLOUDINARY_PRESET);
        const res = await fetch(`https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD}/image/upload`, {
            method: 'POST',
            body: fd
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.secure_url) {
            throw new Error(data.error?.message || 'Tải ảnh lên thất bại.');
        }
        return data.secure_url;
    }

    let lightboxEl = null;
    window.SMPImageLightbox = {
        open(src, alt) {
            if (!lightboxEl) {
                lightboxEl = document.createElement('div');
                lightboxEl.className = 'smp-img-lightbox';
                lightboxEl.innerHTML = `<button type="button" class="smp-img-lb-close" aria-label="Đóng">&times;</button><img class="smp-img-lb-img" alt="">`;
                lightboxEl.addEventListener('click', (e) => {
                    if (e.target === lightboxEl || e.target.closest('.smp-img-lb-close')) {
                        lightboxEl.classList.remove('show');
                    }
                });
                document.addEventListener('keydown', (e) => {
                    if (e.key === 'Escape' && lightboxEl && lightboxEl.classList.contains('show')) {
                        lightboxEl.classList.remove('show');
                    }
                });
                document.body.appendChild(lightboxEl);
            }
            const img = lightboxEl.querySelector('.smp-img-lb-img');
            img.src = src;
            img.alt = alt || '';
            lightboxEl.classList.add('show');
        }
    };

    // --------------------------------------------------------------------------
    // 3. MATH PARSING & LIVE CACHE (Chống giật khi gõ & di chuyển con trỏ)
    // --------------------------------------------------------------------------
    const mathDomCache = new Map();

    function findMathRanges(text) {
        const ranges = [];
        const regex = /(\$\$[\s\S]*?\$\$|\\\[[\s\S]*?\\\]|\\\([\s\S]*?\\\)|(?<!\\)\$(?!\$)(?:\\.|[^$\\\n])+?(?<!\\)\$)/g;
        let m;
        while ((m = regex.exec(text)) !== null) {
            const raw = m[0];
            let delimLen = 1;
            let isBlock = false;
            if (raw.startsWith('$$') || raw.startsWith('\\[')) {
                delimLen = 2;
                isBlock = true;
            } else if (raw.startsWith('\\(')) {
                delimLen = 2;
                isBlock = false;
            }
            const inner = raw.slice(delimLen, raw.length - delimLen);
            if (!inner.trim()) continue;
            ranges.push({
                from: m.index,
                to: m.index + raw.length,
                raw,
                inner,
                delimLen,
                isBlock
            });
        }
        return ranges;
    }

    // --------------------------------------------------------------------------
    // 4. FLOATING TOOLBAR & SLASH MENU SINGLETONS
    // --------------------------------------------------------------------------
    let activeController = null;
    let floatToolbarEl = null;
    let slashMenuEl = null;
    let slashSelectedIdx = 0;
    let currentSlashState = null;

    // Tìm các vùng định dạng (Markdown / lệnh LaTeX văn bản / màu) để ẩn ký hiệu khi soạn
    const MARKUP_PATTERNS = [
        { re: /(?<!\*)\*\*\*(?=[^\s*])([^*\n]+?)\*\*\*(?!\*)/g, open: () => 3, close: 3, cls: () => 'cm-smp-md-bold cm-smp-md-italic' },
        { re: /(?<!\*)\*\*(?=[^\s*])([^*\n]+?)\*\*(?!\*)/g, open: () => 2, close: 2, cls: () => 'cm-smp-md-bold' },
        { re: /(?<![*\\])\*(?=[^\s*])([^*\n]+?)(?<=\S)\*(?!\*)/g, open: () => 1, close: 1, cls: () => 'cm-smp-md-italic' },
        { re: /`([^`\n]+)`/g, open: () => 1, close: 1, cls: () => 'cm-smp-md-code' },
        { re: /\\textbf\{([^{}\n]*)\}/g, open: () => 8, close: 1, cls: () => 'cm-smp-md-bold' },
        { re: /\\textit\{([^{}\n]*)\}/g, open: () => 8, close: 1, cls: () => 'cm-smp-md-italic' },
        { re: /\\emph\{([^{}\n]*)\}/g, open: () => 6, close: 1, cls: () => 'cm-smp-md-italic' },
        { re: /\\underline\{([^{}\n]*)\}/g, open: () => 11, close: 1, cls: () => 'cm-smp-md-underline' },
        { re: /\[color=(red|gold|cyan|purple)\]([\s\S]*?)\[\/color\]/gi, open: (m) => 8 + m[1].length, close: 8, cls: (m) => `smp-color-${m[1].toLowerCase()}` },
        { re: /\[smp-box\]([\s\S]*?)\[\/smp-box\]/g, open: () => 9, close: 10, cls: () => 'cm-smp-md-box' }
    ];

    // tex2chtmlPromise tạo node nhưng không tự cập nhật CSS font của CHTML -> công thức bị vô hình
    let mjStyleTimer = null;
    function refreshMathJaxStyles() {
        clearTimeout(mjStyleTimer);
        mjStyleTimer = setTimeout(() => {
            try {
                if (!window.MathJax || typeof window.MathJax.chtmlStylesheet !== 'function') return;
                const sheet = window.MathJax.chtmlStylesheet();
                const old = document.getElementById(sheet.id || 'MJX-CHTML-styles');
                if (old && old !== sheet) old.replaceWith(sheet);
                else if (!old) document.head.appendChild(sheet);
            } catch (e) { /* bỏ qua */ }
        }, 30);
    }

    function findMarkupRanges(text, mathRanges) {
        const overlapsMath = (from, to) => mathRanges.some(r => from < r.to && to > r.from);
        const found = [];
        for (const p of MARKUP_PATTERNS) {
            p.re.lastIndex = 0;
            let m;
            while ((m = p.re.exec(text)) !== null) {
                const from = m.index;
                const to = from + m[0].length;
                const openLen = p.open(m);
                if (to - from <= openLen + p.close) continue; // nội dung rỗng
                // Cho phép công thức nằm bên trong, nhưng ký hiệu đóng/mở không được nằm trong công thức
                if (overlapsMath(from, from + openLen) || overlapsMath(to - p.close, to)) continue;
                // Bỏ các vùng giao nhau một phần với vùng đã nhận (chỉ cho phép lồng nhau hoặc tách rời)
                const conflict = found.some(f => (from < f.to && to > f.from) &&
                    !((from >= f.from && to <= f.to) || (f.from >= from && f.to <= to)));
                if (conflict) continue;
                found.push({ from, to, openLen, closeLen: p.close, cls: p.cls(m) });
            }
        }
        return found;
    }

    function ensurePopups() {
        if (!floatToolbarEl) {
            floatToolbarEl = document.createElement('div');
            floatToolbarEl.className = 'smp-float-toolbar';
            floatToolbarEl.innerHTML = `
                <button type="button" class="smp-ft-btn" data-act="bold" title="In đậm (Ctrl+B)"><b>B</b></button>
                <button type="button" class="smp-ft-btn" data-act="italic" title="In nghiêng (Ctrl+I)"><i>I</i></button>
                <button type="button" class="smp-ft-btn" data-act="underline" title="Gạch chân (Ctrl+U)"><u>U</u></button>
                <button type="button" class="smp-ft-btn" data-act="code" title="Mã / Monospace"><span style="font-family:monospace;font-size:0.78rem;">&lt;/&gt;</span></button>
                <button type="button" class="smp-ft-btn" data-act="math" title="Biến thành công thức LaTeX"><i>$x$</i></button>
                <button type="button" class="smp-ft-btn" data-act="link" title="Chèn / đặt tên liên kết"><svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:middle;"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg></button>
                <span class="smp-ft-sep"></span>
                <button type="button" class="smp-ft-btn" data-act="color-red" title="Màu đỏ nhấn"><span class="smp-ft-color-dot" style="background:#b93838;"></span></button>
                <button type="button" class="smp-ft-btn" data-act="color-gold" title="Màu vàng đồng"><span class="smp-ft-color-dot" style="background:#c9933e;"></span></button>
                <button type="button" class="smp-ft-btn" data-act="color-cyan" title="Màu xanh ngọc"><span class="smp-ft-color-dot" style="background:#009eb3;"></span></button>
                <button type="button" class="smp-ft-btn" data-act="color-purple" title="Màu tím"><span class="smp-ft-color-dot" style="background:#8e44ad;"></span></button>
            `;
            floatToolbarEl.addEventListener('pointerdown', (e) => {
                e.preventDefault(); // Không làm mất selection / không đóng bàn phím khi bấm nút
                const btn = e.target.closest('.smp-ft-btn');
                if (!btn || !activeController) return;
                applyFormatAction(activeController, btn.dataset.act);
                // Giữ thanh công cụ nếu vẫn còn vùng chọn (bộ lắng nghe selection sẽ tự ẩn khi hết chọn)
            });
            floatToolbarEl.addEventListener('mousedown', (e) => e.preventDefault());
            document.body.appendChild(floatToolbarEl);
        }

        if (!slashMenuEl) {
            slashMenuEl = document.createElement('div');
            slashMenuEl.className = 'smp-slash-menu';
            slashMenuEl.addEventListener('mousedown', (e) => e.preventDefault());
            slashMenuEl.addEventListener('pointerdown', (e) => {
                e.preventDefault();
                const itemBtn = e.target.closest('.smp-slash-item');
                if (!itemBtn || !currentSlashState) return;
                const idx = Number(itemBtn.dataset.idx);
                executeSlashItem(idx);
            });
            document.body.appendChild(slashMenuEl);
        }
    }

    // --- Mobile: vùng nhìn thấy thật (trừ bàn phím ảo) ---
    const IS_TOUCH = typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches;
    function getViewport() {
        const vv = window.visualViewport;
        if (vv) return { top: vv.offsetTop, left: vv.offsetLeft, width: vv.width, height: vv.height };
        return { top: 0, left: 0, width: window.innerWidth, height: window.innerHeight };
    }
    // Trên điện thoại: thanh công cụ dính ngay trên bàn phím ảo, không đè menu chọn chữ của hệ điều hành
    function placeDockedToolbar() {
        if (!floatToolbarEl) return;
        const vp = getViewport();
        floatToolbarEl.style.left = `${vp.left + 8}px`;
        floatToolbarEl.style.top = `${vp.top + vp.height - (floatToolbarEl.offsetHeight || 44) - 8}px`;
    }
    if (window.visualViewport) {
        const onVV = () => {
            if (IS_TOUCH && floatToolbarEl && floatToolbarEl.classList.contains('show')) placeDockedToolbar();
            if (slashMenuEl && slashMenuEl.classList.contains('show')) hideSlashMenu();
        };
        window.visualViewport.addEventListener('resize', onVV);
        window.visualViewport.addEventListener('scroll', () => {
            if (IS_TOUCH && floatToolbarEl && floatToolbarEl.classList.contains('show')) placeDockedToolbar();
        });
    }

    function hideFloatToolbar() {
        if (floatToolbarEl) floatToolbarEl.classList.remove('show');
    }

    function showFloatToolbarAt(rect) {
        ensurePopups();
        if (!rect) return;
        floatToolbarEl.classList.add('show');
        if (IS_TOUCH) {
            floatToolbarEl.classList.add('is-docked');
            placeDockedToolbar();
            return;
        }
        const vp = getViewport();
        const tw = floatToolbarEl.offsetWidth || 260;
        const th = floatToolbarEl.offsetHeight || 36;
        let left = rect.left + (rect.width / 2) - (tw / 2);
        left = Math.max(vp.left + 8, Math.min(vp.left + vp.width - tw - 8, left));
        let top = rect.top - th - 8;
        if (top < vp.top + 8) top = rect.bottom + 8;
        floatToolbarEl.style.left = `${left}px`;
        floatToolbarEl.style.top = `${top}px`;
    }

    function hideSlashMenu() {
        if (slashMenuEl) slashMenuEl.classList.remove('show');
        currentSlashState = null;
    }

    function renderSlashMenu(controller, fromPos, toPos, query, coords) {
        ensurePopups();
        const q = (query || '').toLowerCase();
        const filtered = SLASH_ITEMS.filter(it =>
            !q || it.label.toLowerCase().includes(q) || it.keywords.includes(q)
        );
        if (filtered.length === 0) {
            hideSlashMenu();
            return;
        }
        slashSelectedIdx = 0;
        currentSlashState = { controller, fromPos, toPos, items: filtered };
        slashMenuEl.innerHTML = filtered.map((it, idx) => `
            <button type="button" class="smp-slash-item ${idx === 0 ? 'is-active' : ''}" data-idx="${idx}">
                <span class="smp-slash-icon">${escapeHTML(it.icon)}</span>
                <span>${escapeHTML(it.label)}</span>
            </button>
        `).join('');
        slashMenuEl.classList.add('show');

        const vp = getViewport();
        // Trên màn nhỏ: giới hạn chiều cao theo vùng còn lại phía trên/dưới con trỏ
        const spaceBelow = vp.top + vp.height - coords.bottom - 12;
        const spaceAbove = coords.top - vp.top - 12;
        const placeBelow = spaceBelow >= 160 || spaceBelow >= spaceAbove;
        slashMenuEl.style.maxHeight = `${Math.max(120, Math.min(300, placeBelow ? spaceBelow : spaceAbove))}px`;
        const mw = slashMenuEl.offsetWidth || 240;
        const mh = slashMenuEl.offsetHeight || 220;
        const left = Math.max(vp.left + 8, Math.min(vp.left + vp.width - mw - 8, coords.left));
        const top = placeBelow ? coords.bottom + 6 : Math.max(vp.top + 8, coords.top - mh - 6);
        slashMenuEl.style.left = `${left}px`;
        slashMenuEl.style.top = `${top}px`;
    }

    function executeSlashItem(idx) {
        if (!currentSlashState) return;
        const { controller, fromPos, toPos, items } = currentSlashState;
        const item = items[idx];
        if (!item) return;
        if (item.action === 'upload-image') {
            controller.replaceRange(fromPos, toPos, '', 0);
            hideSlashMenu();
            if (controller.pickImage) controller.pickImage();
            return;
        }
        if (item.action === 'insert-link') {
            hideSlashMenu();
            openSmartLinkModal(controller, { from: fromPos, to: toPos, text: '' });
            return;
        }
        controller.replaceRange(fromPos, toPos, item.insert, item.cursorBack);
        hideSlashMenu();
    }

    function openSmartLinkModal(controller, selInfo) {
        const info = selInfo || (controller.getSelectionInfo ? controller.getSelectionInfo() : { from: 0, to: 0, text: '' });
        const rawText = (info.text || '').trim();
        const isRawUrl = /^(https?:\/\/|\/)/i.test(rawText);
        const initUrl = isRawUrl ? rawText : '';
        const initLabel = isRawUrl ? 'Link' : (rawText || 'Link');

        const overlay = document.createElement('div');
        overlay.className = 'smp-confirm-overlay show';
        overlay.style.cssText = 'position:fixed;inset:0;z-index:100700;background:rgba(0,0,0,0.48);display:flex;align-items:center;justify-content:center;padding:18px;';
        overlay.innerHTML = `
            <div class="smp-confirm-box" style="width:100%;max-width:400px;background:var(--card-bg,#fff);color:var(--text-dark,#1a1a1a);border:1px solid var(--border-light,#ddd);border-radius:12px;padding:18px;font-family:'JetBrains Mono',monospace;box-shadow:0 16px 40px rgba(0,0,0,0.24);">
                <h4 style="margin:0 0 12px 0;font-size:0.95rem;">Chèn liên kết</h4>
                <div style="display:flex;flex-direction:column;gap:10px;">
                    <div>
                        <label style="display:block;font-size:0.74rem;color:var(--text-muted);margin-bottom:4px;">Đường dẫn (URL)</label>
                        <input type="url" id="smp-link-url-input" placeholder="https://..." value="${escapeHTML(initUrl)}" style="width:100%;padding:8px 10px;border-radius:8px;border:1px solid var(--border-light,#ccc);background:transparent;color:inherit;font-family:inherit;font-size:0.82rem;box-sizing:border-box;">
                    </div>
                    <div>
                        <label style="display:block;font-size:0.74rem;color:var(--text-muted);margin-bottom:4px;">Tên hiển thị (mặc định: Link)</label>
                        <input type="text" id="smp-link-label-input" placeholder="Link" value="${escapeHTML(initLabel)}" style="width:100%;padding:8px 10px;border-radius:8px;border:1px solid var(--border-light,#ccc);background:transparent;color:inherit;font-family:inherit;font-size:0.82rem;box-sizing:border-box;">
                    </div>
                </div>
                <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:14px;">
                    <button type="button" id="smp-link-cancel" style="padding:7px 14px;border-radius:8px;border:1px solid var(--border-light,#ccc);background:transparent;color:var(--text-muted);font-family:inherit;font-size:0.8rem;cursor:pointer;">Hủy</button>
                    <button type="button" id="smp-link-ok" style="padding:7px 14px;border-radius:8px;border:1px solid var(--accent-cyan);background:var(--accent-cyan);color:#fff;font-family:inherit;font-size:0.8rem;cursor:pointer;">Chèn</button>
                </div>
            </div>
        `;
        document.body.appendChild(overlay);
        const urlIn = overlay.querySelector('#smp-link-url-input');
        const labelIn = overlay.querySelector('#smp-link-label-input');
        const close = () => {
            document.removeEventListener('keydown', onKey);
            overlay.remove();
            if (controller.focus) controller.focus();
        };
        const submit = () => {
            let u = (urlIn.value || '').trim();
            if (!u) {
                if (window.smpToast) window.smpToast('Vui lòng nhập đường dẫn URL.', 'warn');
                urlIn.focus();
                return;
            }
            if (!/^(https?:\/\/|\/)/i.test(u)) u = 'https://' + u;
            const lbl = (labelIn.value || '').trim() || 'Link';
            const md = `[${lbl}](${u})`;
            controller.replaceRange(info.from, info.to, md, 0);
            close();
        };
        const onKey = (e) => {
            if (e.key === 'Escape') close();
            else if (e.key === 'Enter' && (document.activeElement === urlIn || document.activeElement === labelIn)) {
                e.preventDefault();
                submit();
            }
        };
        overlay.querySelector('#smp-link-cancel').addEventListener('click', close);
        overlay.querySelector('#smp-link-ok').addEventListener('click', submit);
        overlay.addEventListener('click', (e) => { if (e.target === overlay) close(); });
        document.addEventListener('keydown', onKey);
        setTimeout(() => { (initUrl ? labelIn : urlIn).focus(); (initUrl ? labelIn : urlIn).select(); }, 20);
    }

    function applyFormatAction(controller, act) {
        if (!act) return;
        if (act === 'link') {
            hideFloatToolbar();
            openSmartLinkModal(controller);
            return;
        }
        const wrapMap = {
            bold: ['**', '**'],
            italic: ['*', '*'],
            underline: ['\\underline{', '}'],
            code: ['`', '`'],
            math: ['$', '$'],
            'color-red': ['[color=red]', '[/color]'],
            'color-gold': ['[color=gold]', '[/color]'],
            'color-cyan': ['[color=cyan]', '[/color]'],
            'color-purple': ['[color=purple]', '[/color]']
        };
        const pair = wrapMap[act];
        if (pair) controller.wrapSelection(pair[0], pair[1]);
    }

    // --------------------------------------------------------------------------
    // 5. CODEMIRROR 6 LAZY ESM LOADER
    // --------------------------------------------------------------------------
    let cm6Promise = null;
    function loadCodeMirror6() {
        if (cm6Promise) return cm6Promise;
        const merge = ([stateMod, viewMod, cmdMod, autoMod]) => ({ ...stateMod, ...viewMod, ...cmdMod, ...autoMod });
        // 1) Bản tự host (cache được bởi service worker, chạy offline)
        const local = () => Promise.all([
            import('/core/vendor/cm6/state.mjs?v=2'),
            import('/core/vendor/cm6/view.mjs?v=2'),
            import('/core/vendor/cm6/commands.mjs?v=2'),
            import('/core/vendor/cm6/autocomplete.mjs?v=2')
        ]);
        // 2) Dự phòng: CDN esm.sh
        const deps = '?deps=@codemirror/state@6.4.1,@codemirror/view@6.26.3,@codemirror/language@6.10.1';
        const cdn = () => Promise.all([
            import(`https://esm.sh/@codemirror/state@6.4.1`),
            import(`https://esm.sh/@codemirror/view@6.26.3${deps}`),
            import(`https://esm.sh/@codemirror/commands@6.5.0${deps}`),
            import(`https://esm.sh/@codemirror/autocomplete@6.15.0${deps}`)
        ]);
        cm6Promise = local()
            .catch((err) => { console.warn('SMPRichEditor: local CM6 failed, using CDN', err); return cdn(); })
            .then(merge);
        return cm6Promise;
    }

    // --------------------------------------------------------------------------
    // 6. ATTACH EDITOR INSTANCE
    // --------------------------------------------------------------------------
    const editorRegistry = new Map();

    function attach(textareaId, options = {}) {
        const textarea = document.getElementById(textareaId);
        if (!textarea) return null;

        // Tránh gắn trùng
        if (textarea.dataset.smpVeAttached === '1') {
            return editorRegistry.get(textareaId) || null;
        }
        textarea.dataset.smpVeAttached = '1';

        const placeholder = options.placeholder || textarea.getAttribute('placeholder') || '';
        const minHeight = options.minHeight || 92;

        // Bọc giao diện tối giản ngay lập tức
        const wrap = document.createElement('div');
        wrap.className = 'smp-ve-wrap';
        textarea.parentNode.insertBefore(wrap, textarea);
        textarea.className = 'smp-ve-native';
        textarea.style.minHeight = `${minHeight}px`;
        wrap.appendChild(textarea);

        const host = document.createElement('div');
        host.className = 'smp-ve-host';
        host.style.display = 'none';
        wrap.appendChild(host);

        // Nút chọn ảnh nhỏ gọn ở góc phải dưới + input ẩn (hỗ trợ cả mobile lẫn desktop)
        const fileInput = document.createElement('input');
        fileInput.type = 'file';
        fileInput.accept = 'image/*';
        fileInput.style.display = 'none';
        wrap.appendChild(fileInput);

        const imgBtn = document.createElement('button');
        imgBtn.type = 'button';
        imgBtn.className = 'smp-ve-img-btn';
        imgBtn.title = 'Chèn ảnh (hoặc Ctrl+V dán ảnh / kéo thả)';
        imgBtn.setAttribute('aria-label', 'Chèn ảnh');
        imgBtn.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="18" x="3" y="3" rx="2" ry="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/></svg>';
        imgBtn.addEventListener('mousedown', (e) => e.preventDefault());
        imgBtn.addEventListener('click', () => fileInput.click());
        wrap.appendChild(imgBtn);

        let cmView = null;
        let uploadSeq = 0;

        const controller = {
            textarea,
            wrap,
            getValue() {
                return cmView ? cmView.state.doc.toString() : textarea.value;
            },
            setValue(val) {
                const str = val == null ? '' : String(val);
                textarea.value = str;
                if (cmView) {
                    const curLen = cmView.state.doc.length;
                    cmView.dispatch({ changes: { from: 0, to: curLen, insert: str } });
                    cmView.requestMeasure();
                }
            },
            focus() {
                if (cmView) {
                    cmView.requestMeasure();
                    cmView.focus();
                } else textarea.focus();
            },
            getSelectionInfo() {
                if (cmView) {
                    const sel = cmView.state.selection.main;
                    return { from: sel.from, to: sel.to, text: cmView.state.sliceDoc(sel.from, sel.to) };
                }
                const from = textarea.selectionStart || 0;
                const to = textarea.selectionEnd || 0;
                return { from, to, text: textarea.value.slice(from, to) };
            },
            wrapSelection(before, after) {
                if (cmView) {
                    const sel = cmView.state.selection.main;
                    const doc = cmView.state.doc;
                    const selected = doc.sliceString(sel.from, sel.to);
                    // Bật/tắt: nếu đã được bọc sẵn (ký hiệu ở ngay ngoài hoặc ngay trong vùng chọn) thì gỡ ra
                    const outerBefore = doc.sliceString(Math.max(0, sel.from - before.length), sel.from);
                    const outerAfter = doc.sliceString(sel.to, Math.min(doc.length, sel.to + after.length));
                    // Với "*" (nghiêng): đếm số sao liền kề, tránh nhầm "**đậm**" là đang nghiêng
                    const countRun = (pos, dir) => {
                        let n = 0;
                        while (pos >= 0 && pos < doc.length && doc.sliceString(pos, pos + 1) === '*') { n++; pos += dir; }
                        return n;
                    };
                    let isWrapped = outerBefore === before && outerAfter === after;
                    if (isWrapped && before === '*') {
                        const l = countRun(sel.from - 1, -1), r = countRun(sel.to, 1);
                        isWrapped = (l === 1 || l === 3) && (r === 1 || r === 3);
                    }
                    if (!sel.empty && isWrapped) {
                        cmView.dispatch({
                            changes: [
                                { from: sel.from - before.length, to: sel.from, insert: '' },
                                { from: sel.to, to: sel.to + after.length, insert: '' }
                            ],
                            selection: { anchor: sel.from - before.length, head: sel.to - before.length }
                        });
                        cmView.focus();
                        return;
                    }
                    if (selected.length > before.length + after.length && selected.startsWith(before) && selected.endsWith(after)) {
                        const inner = selected.slice(before.length, selected.length - after.length);
                        cmView.dispatch({
                            changes: { from: sel.from, to: sel.to, insert: inner },
                            selection: { anchor: sel.from, head: sel.from + inner.length }
                        });
                        cmView.focus();
                        return;
                    }
                    const insert = before + selected + after;
                    // Giữ vùng chọn trên phần chữ để có thể bấm tiếp định dạng khác (vd: đậm rồi nghiêng)
                    const selection = sel.empty
                        ? { anchor: sel.from + before.length }
                        : { anchor: sel.from + before.length, head: sel.from + before.length + selected.length };
                    cmView.dispatch({
                        changes: { from: sel.from, to: sel.to, insert },
                        selection
                    });
                    cmView.focus();
                } else {
                    const start = textarea.selectionStart || 0;
                    const end = textarea.selectionEnd || 0;
                    const sel = textarea.value.slice(start, end);
                    const insert = before + sel + after;
                    textarea.value = textarea.value.slice(0, start) + insert + textarea.value.slice(end);
                    const pos = start === end ? start + before.length : start + insert.length;
                    textarea.focus();
                    textarea.setSelectionRange(pos, pos);
                }
            },
            replaceRange(from, to, insert, cursorBack = 0) {
                if (cmView) {
                    const anchor = from + insert.length - cursorBack;
                    cmView.dispatch({
                        changes: { from, to, insert },
                        selection: { anchor }
                    });
                    cmView.focus();
                }
            },
            pickImage() {
                fileInput.click();
            },
            async uploadAndInsertImage(file) {
                if (!file) return;
                const tokenId = ++uploadSeq;
                const placeholder = `![Đang tải ảnh #${tokenId}...]()`;
                if (cmView) {
                    const sel = cmView.state.selection.main;
                    const doc = cmView.state.doc;
                    const needLeadNl = sel.from > 0 && doc.sliceString(sel.from - 1, sel.from) !== '\n';
                    const ins = (needLeadNl ? '\n' : '') + placeholder + '\n';
                    cmView.dispatch({
                        changes: { from: sel.from, to: sel.to, insert: ins },
                        selection: { anchor: sel.from + ins.length }
                    });
                } else {
                    const pos = textarea.selectionStart || textarea.value.length;
                    textarea.value = textarea.value.slice(0, pos) + '\n' + placeholder + '\n' + textarea.value.slice(pos);
                }
                imgBtn.classList.add('is-uploading');
                try {
                    const url = await uploadImageToCloudinary(file);
                    const mdImg = `![ảnh](${url})`;
                    if (cmView) {
                        const curText = cmView.state.doc.toString();
                        const idx = curText.indexOf(placeholder);
                        if (idx >= 0) {
                            cmView.dispatch({
                                changes: { from: idx, to: idx + placeholder.length, insert: mdImg }
                            });
                        }
                    } else {
                        textarea.value = textarea.value.replace(placeholder, mdImg);
                    }
                } catch (err) {
                    if (cmView) {
                        const curText = cmView.state.doc.toString();
                        const idx = curText.indexOf(placeholder);
                        if (idx >= 0) {
                            cmView.dispatch({ changes: { from: idx, to: idx + placeholder.length, insert: '' } });
                        }
                    } else {
                        textarea.value = textarea.value.replace(placeholder, '');
                    }
                    if (window.smpToast) window.smpToast(err.message || 'Không thể tải ảnh lên.', 'error'); else alert(err.message || 'Không thể tải ảnh lên.');
                } finally {
                    imgBtn.classList.remove('is-uploading');
                }
            }
        };

        fileInput.addEventListener('change', () => {
            const f = fileInput.files && fileInput.files[0];
            fileInput.value = '';
            if (f) controller.uploadAndInsertImage(f);
        });

        // Dán ảnh trực tiếp (Ctrl+V / Cmd+V) & Kéo-thả ảnh vào khung soạn thảo
        wrap.addEventListener('paste', (e) => {
            const items = e.clipboardData && e.clipboardData.items;
            if (!items) return;
            for (const item of items) {
                if (item.type && item.type.startsWith('image/')) {
                    const f = item.getAsFile();
                    if (f) {
                        e.preventDefault();
                        e.stopPropagation();
                        controller.uploadAndInsertImage(f);
                        return;
                    }
                }
            }
        }, true);

        wrap.addEventListener('dragover', (e) => {
            if (e.dataTransfer && Array.from(e.dataTransfer.types || []).includes('Files')) {
                e.preventDefault();
                wrap.classList.add('is-dragover');
            }
        });
        wrap.addEventListener('dragleave', () => wrap.classList.remove('is-dragover'));
        wrap.addEventListener('drop', (e) => {
            wrap.classList.remove('is-dragover');
            const files = e.dataTransfer && e.dataTransfer.files;
            if (files && files.length > 0 && String(files[0].type || '').startsWith('image/')) {
                e.preventDefault();
                e.stopPropagation();
                controller.uploadAndInsertImage(files[0]);
            }
        });

        editorRegistry.set(textareaId, controller);

        // Nạp CodeMirror 6 và kích hoạt Live Visual Mode
        loadCodeMirror6().then((CM) => {
            if (!document.body.contains(textarea)) return;

            class MathLiveWidget extends CM.WidgetType {
                constructor(raw, inner, isBlock, fromPos, toPos) {
                    super();
                    this.raw = raw;
                    this.inner = inner;
                    this.isBlock = isBlock;
                    this.fromPos = fromPos;
                    this.toPos = toPos;
                }
                eq(other) {
                    return other.raw === this.raw && other.isBlock === this.isBlock;
                }
                toDOM(view) {
                    const el = document.createElement(this.isBlock ? 'div' : 'span');
                    el.className = `smp-math-widget ${this.isBlock ? 'is-block' : ''}`;
                    el.title = 'Bấm để sửa mã LaTeX';

                    const cacheKey = `${this.isBlock ? 'B' : 'I'}::${this.inner}`;
                    if (mathDomCache.has(cacheKey)) {
                        el.appendChild(mathDomCache.get(cacheKey).cloneNode(true));
                    } else if (window.MathJax && typeof window.MathJax.tex2chtmlPromise === 'function') {
                        el.textContent = this.raw;
                        window.MathJax.tex2chtmlPromise(this.inner, { display: this.isBlock })
                            .then((node) => {
                                mathDomCache.set(cacheKey, node.cloneNode(true));
                                if (el.isConnected) {
                                    el.textContent = '';
                                    el.appendChild(node);
                                }
                                refreshMathJaxStyles();
                            })
                            .catch(() => { el.textContent = this.raw; });
                    } else if (window.MathJax && typeof window.MathJax.typesetPromise === 'function') {
                        el.textContent = this.raw;
                        const container = document.createElement('span');
                        container.textContent = this.raw;
                        window.MathJax.typesetPromise([container])
                            .then(() => {
                                mathDomCache.set(cacheKey, container.cloneNode(true));
                                if (el.isConnected) {
                                    el.textContent = '';
                                    el.appendChild(container);
                                }
                                refreshMathJaxStyles();
                            })
                            .catch(() => { el.textContent = this.raw; });
                    } else {
                        el.textContent = this.raw;
                    }

                    // Bấm vào công thức để bung mã LaTeX sửa tiếp
                    el.addEventListener('mousedown', (e) => {
                        e.preventDefault();
                        const targetPos = Math.min(view.state.doc.length, this.fromPos + (this.raw.startsWith('$$') || this.raw.startsWith('\\[') || this.raw.startsWith('\\(') ? 2 : 1));
                        view.dispatch({ selection: { anchor: targetPos } });
                        view.focus();
                    });
                    return el;
                }
                ignoreEvent() {
                    return false;
                }
            }

            class ImageLiveWidget extends CM.WidgetType {
                constructor(url, alt, fromPos, toPos) {
                    super();
                    this.url = url;
                    this.alt = alt;
                    this.fromPos = fromPos;
                    this.toPos = toPos;
                }
                eq(other) {
                    return other.url === this.url && other.alt === this.alt;
                }
                toDOM(view) {
                    const wrap = document.createElement('span');
                    wrap.className = 'smp-editor-img-widget';
                    const img = document.createElement('img');
                    img.src = this.url;
                    img.alt = this.alt || 'Hình minh họa';
                    img.title = 'Bấm để chỉnh sửa hoặc xóa ảnh';
                    wrap.appendChild(img);
                    wrap.addEventListener('mousedown', (e) => {
                        e.preventDefault();
                        view.dispatch({ selection: { anchor: this.fromPos } });
                        view.focus();
                    });
                    return wrap;
                }
                ignoreEvent() {
                    return false;
                }
            }

            function buildMathDecorations(view) {
                const builder = new CM.RangeSetBuilder();
                const docText = view.state.doc.toString();
                const ranges = findMathRanges(docText);
                const sel = view.state.selection.main;
                const focused = view.hasFocus;

                const decos = [];
                for (const r of ranges) {
                    const cursorInside = focused && (sel.from <= r.to && sel.to >= r.from);
                    if (cursorInside) {
                        // Đang sửa: tô màu cú pháp LaTeX
                        decos.push({ from: r.from, to: r.from + r.delimLen, deco: CM.Decoration.mark({ class: 'cm-smp-math-delim' }) });
                        const innerStart = r.from + r.delimLen;
                        const innerEnd = r.to - r.delimLen;
                        if (innerEnd > innerStart) {
                            decos.push({ from: innerStart, to: innerEnd, deco: CM.Decoration.mark({ class: 'cm-smp-math-body' }) });
                            const cmdRegex = /\\[a-zA-Z]+|[{}]/g;
                            let cmMatch;
                            while ((cmMatch = cmdRegex.exec(r.inner)) !== null) {
                                const cFrom = innerStart + cmMatch.index;
                                const cTo = cFrom + cmMatch[0].length;
                                const cls = cmMatch[0].startsWith('\\') ? 'cm-smp-math-cmd' : 'cm-smp-math-brace';
                                decos.push({ from: cFrom, to: cTo, deco: CM.Decoration.mark({ class: cls }) });
                            }
                        }
                        decos.push({ from: r.to - r.delimLen, to: r.to, deco: CM.Decoration.mark({ class: 'cm-smp-math-delim' }) });
                    } else {
                        // Rời con trỏ: biên dịch Live Visual tại chỗ
                        decos.push({
                            from: r.from,
                            to: r.to,
                            deco: CM.Decoration.replace({
                                widget: new MathLiveWidget(r.raw, r.inner, r.isBlock, r.from, r.to)
                            })
                        });
                    }
                }

                // Định dạng chữ: ẩn ký hiệu **, *, `, \textbf{...}, [color=...] khi con trỏ ở ngoài
                const hideMarker = CM.Decoration.replace({});
                const dimMarker = CM.Decoration.mark({ class: 'cm-smp-md-marker' });
                for (const mk of findMarkupRanges(docText, ranges)) {
                    const cursorInside = focused && (sel.from <= mk.to && sel.to >= mk.from);
                    const marker = cursorInside ? dimMarker : hideMarker;
                    const innerFrom = mk.from + mk.openLen;
                    const innerTo = mk.to - mk.closeLen;
                    decos.push({ from: mk.from, to: innerFrom, deco: marker });
                    // Không tô đè lên widget công thức (tránh giao nhau với replace)
                    let segStart = innerFrom;
                    for (const r of ranges) {
                        if (r.to <= segStart || r.from >= innerTo) continue;
                        if (r.from > segStart) decos.push({ from: segStart, to: r.from, deco: CM.Decoration.mark({ class: mk.cls }) });
                        segStart = Math.max(segStart, r.to);
                    }
                    if (innerTo > segStart) decos.push({ from: segStart, to: innerTo, deco: CM.Decoration.mark({ class: mk.cls }) });
                    decos.push({ from: innerTo, to: mk.to, deco: marker });
                }

                // Trích dẫn "> " đầu dòng
                for (let i = 1; i <= view.state.doc.lines; i++) {
                    const line = view.state.doc.line(i);
                    const qm = /^>\s?/.exec(line.text);
                    if (!qm || line.text.length <= qm[0].length) continue;
                    if (ranges.some(r => line.from < r.to && line.from + qm[0].length > r.from)) continue;
                    const onLine = focused && sel.from <= line.to && sel.to >= line.from;
                    decos.push({ from: line.from, to: line.from, deco: CM.Decoration.line({ class: 'cm-smp-md-quote' }) });
                    decos.push({ from: line.from, to: line.from + qm[0].length, deco: onLine ? dimMarker : hideMarker });
                }

                // Hình ảnh ![alt](url): hiển thị ảnh xem trước ngay trong ô soạn khi con trỏ ở ngoài
                const imgRe = /!\[([^\]]*)\]\((https?:\/\/[^)\s]+|\/[^)\s]+)\)/g;
                let im;
                while ((im = imgRe.exec(docText)) !== null) {
                    const iFrom = im.index;
                    const iTo = iFrom + im[0].length;
                    if (ranges.some(r => iFrom < r.to && iTo > r.from)) continue;
                    const cursorInside = focused && sel.from <= iTo && sel.to >= iFrom;
                    if (!cursorInside) {
                        decos.push({
                            from: iFrom,
                            to: iTo,
                            deco: CM.Decoration.replace({
                                widget: new ImageLiveWidget(im[2], im[1], iFrom, iTo)
                            })
                        });
                    }
                }

                return CM.Decoration.set(decos.map(d => d.deco.range(d.from, d.to)), true);
            }

            const liveMathPlugin = CM.ViewPlugin.fromClass(class {
                constructor(view) {
                    this.decorations = buildMathDecorations(view);
                }
                update(update) {
                    if (update.docChanged || update.selectionSet || update.focusChanged) {
                        this.decorations = buildMathDecorations(update.view);
                    }
                }
            }, {
                decorations: v => v.decorations
            });

            // LaTeX Autocomplete (gõ \f -> gợi ý \frac, \forall, \dfrac, \iff, \infty...)
            function smpLatexCompletionSource(context) {
                const word = context.matchBefore(/\\[a-zA-Z]*/);
                if (!word || (word.from === word.to && !context.explicit)) return null;
                const qLower = word.text.toLowerCase();
                const qCmd = qLower.slice(1); // phần chữ sau "\"
                const prefixMatches = [];
                const containsMatches = [];
                for (const s of LATEX_SNIPPETS) {
                    const lower = s.text.toLowerCase();
                    if (lower.startsWith(qLower)) prefixMatches.push(s);
                    else if (qCmd && lower.includes(qCmd)) containsMatches.push(s);
                }
                const matched = [...prefixMatches, ...containsMatches];
                if (matched.length === 0) return null;
                const options = matched.map(s => ({
                    label: s.text,
                    detail: s.displayText.replace(s.text, '').replace(/^\s*-\s*/, ''),
                    apply: (view, completion, from, to) => {
                        const cursor = from + s.text.length - (s.offset || 0);
                        view.dispatch({
                            changes: { from, to, insert: s.text },
                            selection: { anchor: cursor }
                        });
                    }
                }));
                return { from: word.from, options, filter: false };
            }

            const syncAndUiListener = CM.EditorView.updateListener.of((update) => {
                if (update.docChanged) {
                    textarea.value = update.state.doc.toString();
                    textarea.dispatchEvent(new Event('input', { bubbles: true }));
                }
                if (update.focusChanged) {
                    wrap.classList.toggle('is-focused', update.view.hasFocus);
                    if (!update.view.hasFocus) {
                        // Đồng bộ lại cả khi đang gõ dở bộ gõ IME (Telex/VNI) trên mobile
                        textarea.value = update.state.doc.toString();
                        setTimeout(() => { hideFloatToolbar(); hideSlashMenu(); }, 150);
                    } else {
                        activeController = controller;
                    }
                }
                if (update.selectionSet || update.docChanged) {
                    const sel = update.state.selection.main;
                    if (!sel.empty && update.view.hasFocus) {
                        activeController = controller;
                        const c1 = update.view.coordsAtPos(sel.from);
                        const c2 = update.view.coordsAtPos(sel.to);
                        if (c1 && c2) {
                            showFloatToolbarAt({
                                left: Math.min(c1.left, c2.left),
                                top: Math.min(c1.top, c2.top),
                                bottom: Math.max(c1.bottom, c2.bottom),
                                width: Math.abs(c2.left - c1.left) || 20
                            });
                        }
                    } else {
                        hideFloatToolbar();
                    }

                    // Kiểm tra Slash Command "/"
                    if (sel.empty && update.view.hasFocus) {
                        const line = update.state.doc.lineAt(sel.from);
                        const before = line.text.slice(0, sel.from - line.from);
                        const slashMatch = before.match(/(?:^|\s)\/([a-zA-Z0-9]*)$/);
                        if (slashMatch) {
                            const slashStart = sel.from - slashMatch[1].length - 1;
                            const coords = update.view.coordsAtPos(sel.from);
                            if (coords) {
                                renderSlashMenu(controller, slashStart, sel.from, slashMatch[1], coords);
                                return;
                            }
                        }
                    }
                    hideSlashMenu();
                }
            });

            const keymapExt = CM.keymap.of([
                { key: 'Mod-b', run: () => { applyFormatAction(controller, 'bold'); return true; } },
                { key: 'Mod-i', run: () => { applyFormatAction(controller, 'italic'); return true; } },
                { key: 'Mod-u', run: () => { applyFormatAction(controller, 'underline'); return true; } },
                {
                    key: 'ArrowDown',
                    run: () => {
                        if (!currentSlashState || !slashMenuEl.classList.contains('show')) return false;
                        const items = slashMenuEl.querySelectorAll('.smp-slash-item');
                        if (items.length === 0) return false;
                        items[slashSelectedIdx]?.classList.remove('is-active');
                        slashSelectedIdx = (slashSelectedIdx + 1) % items.length;
                        items[slashSelectedIdx]?.classList.add('is-active');
                        items[slashSelectedIdx]?.scrollIntoView({ block: 'nearest' });
                        return true;
                    }
                },
                {
                    key: 'ArrowUp',
                    run: () => {
                        if (!currentSlashState || !slashMenuEl.classList.contains('show')) return false;
                        const items = slashMenuEl.querySelectorAll('.smp-slash-item');
                        if (items.length === 0) return false;
                        items[slashSelectedIdx]?.classList.remove('is-active');
                        slashSelectedIdx = (slashSelectedIdx - 1 + items.length) % items.length;
                        items[slashSelectedIdx]?.classList.add('is-active');
                        items[slashSelectedIdx]?.scrollIntoView({ block: 'nearest' });
                        return true;
                    }
                },
                {
                    key: 'Enter',
                    run: (view) => {
                        if (currentSlashState && slashMenuEl.classList.contains('show')) {
                            executeSlashItem(slashSelectedIdx);
                            return true;
                        }
                        if (CM.acceptCompletion && CM.acceptCompletion(view)) {
                            return true;
                        }
                        return false;
                    }
                },
                {
                    key: 'Tab',
                    run: (view) => {
                        if (CM.acceptCompletion && CM.acceptCompletion(view)) {
                            return true;
                        }
                        return false;
                    }
                },
                {
                    key: 'Escape',
                    run: () => {
                        if (currentSlashState && slashMenuEl.classList.contains('show')) {
                            hideSlashMenu();
                            return true;
                        }
                        return false;
                    }
                },
                {
                    key: 'Backspace',
                    run: (view) => {
                        const sel = view.state.selection.main;
                        if (!sel.empty || sel.from === 0) return false;
                        const doc = view.state.doc;
                        const pos = sel.from;
                        if (pos >= 2 && pos + 2 <= doc.length) {
                            const around4 = doc.sliceString(pos - 2, pos + 2);
                            if (around4 === '\\(\\)' || around4 === '\\[\\]' || around4 === '\\{\\}') {
                                view.dispatch({ changes: { from: pos - 2, to: pos + 2, insert: '' }, selection: { anchor: pos - 2 } });
                                return true;
                            }
                        }
                        if (pos >= 1 && pos + 1 <= doc.length) {
                            const around2 = doc.sliceString(pos - 1, pos + 1);
                            if (around2 === '()' || around2 === '[]' || around2 === '{}' || around2 === '$$') {
                                view.dispatch({ changes: { from: pos - 1, to: pos + 1, insert: '' }, selection: { anchor: pos - 1 } });
                                return true;
                            }
                        }
                        return false;
                    }
                },
                ...CM.completionKeymap,
                ...CM.defaultKeymap,
                ...CM.historyKeymap
            ]);

            // Gõ tắt LaTeX trong vùng công thức (tham khảo bộ obsidian-latex-suite)
            const MATH_AUTO_SNIPPETS = [
                // Ưu tiên chuỗi dài trước
                { t: '<=>', r: '\\iff ', w: false },
                { t: '<->', r: '\\leftrightarrow ', w: false },
                { t: '===', r: '\\equiv ', w: false },
                { t: '...', r: '\\dots ', w: false },
                { t: 'notin', r: '\\not\\in ', w: true },
                { t: 'floor', r: '\\lfloor  \\rfloor', back: 8, w: true },
                { t: 'ceil', r: '\\lceil  \\rceil', back: 7, w: true },
                { t: 'eset', r: '\\emptyset ', w: true },
                { t: 'invs', r: '^{-1}', w: true },
                { t: 'sub=', r: '\\subseteq ', w: true },
                { t: 'sup=', r: '\\supseteq ', w: true },
                { t: '@eta', r: '\\eta', w: false },
                { t: 'ooo', r: '\\infty ', w: true },
                { t: 'inn', r: '\\in ', w: true },
                { t: '==>', r: '\\implies ', w: false },
                { t: '=>', r: '\\Rightarrow ', w: false },
                { t: '=<', r: '\\impliedby ', w: false },
                { t: '->', r: '\\to ', w: false },
                { t: '!>', r: '\\mapsto ', w: false },
                { t: '!=', r: '\\neq ', w: false },
                { t: '<=', r: '\\leq ', w: false },
                { t: '>=', r: '\\geq ', w: false },
                { t: '+-', r: '\\pm ', w: false },
                { t: '-+', r: '\\mp ', w: false },
                { t: '>>', r: '\\gg ', w: false },
                { t: '<<', r: '\\ll ', w: false },
                { t: '//', r: '\\frac{}{}', back: 3, w: false },
                { t: '**', r: '\\cdot ', w: false },
                { t: 'xx', r: '\\times ', w: true },
                { t: 'sq', r: '\\sqrt{}', back: 1, w: true },
                { t: 'sr', r: '^{2}', w: true },
                { t: 'cb', r: '^{3}', w: true },
                { t: 'lr', r: '\\left(  \\right)', back: 8, w: true },
                { t: 'RR', r: '\\mathbb{R}', w: true },
                { t: 'NN', r: '\\mathbb{N}', w: true },
                { t: 'ZZ', r: '\\mathbb{Z}', w: true },
                { t: 'CC', r: '\\mathbb{C}', w: true },
                { t: '@a', r: '\\alpha', w: false },
                { t: '@b', r: '\\beta', w: false },
                { t: '@g', r: '\\gamma', w: false },
                { t: '@G', r: '\\Gamma', w: false },
                { t: '@d', r: '\\delta', w: false },
                { t: '@D', r: '\\Delta', w: false },
                { t: '@e', r: '\\epsilon', w: false },
                { t: ':e', r: '\\varepsilon', w: false },
                { t: '@z', r: '\\zeta', w: false },
                { t: '@t', r: '\\theta', w: false },
                { t: '@T', r: '\\Theta', w: false },
                { t: '@k', r: '\\kappa', w: false },
                { t: '@l', r: '\\lambda', w: false },
                { t: '@L', r: '\\Lambda', w: false },
                { t: '@s', r: '\\sigma', w: false },
                { t: '@S', r: '\\Sigma', w: false },
                { t: '@o', r: '\\omega', w: false },
                { t: '@O', r: '\\Omega', w: false }
            ];

            // Tự động đóng ngoặc & cặp LaTeX kiểu Overleaf + gõ tắt trong vùng toán
            const autoPairHandler = CM.EditorView.inputHandler.of((view, from, to, text) => {
                if (text.length !== 1) return false;
                const wrapMap = { '(': ['(', ')'], '[': ['[', ']'], '{': ['{', '}'], '$': ['$', '$'] };
                if (from !== to) {
                    const pair = wrapMap[text];
                    if (!pair) return false;
                    const inner = view.state.doc.sliceString(from, to);
                    view.dispatch({
                        changes: { from, to, insert: pair[0] + inner + pair[1] },
                        selection: { anchor: from + 1, head: to + 1 }
                    });
                    return true;
                }
                const doc = view.state.doc;
                const fullText = doc.toString();
                const mathRange = findMathRanges(fullText).find(r => (r.from + r.delimLen) <= from && from <= (r.to - r.delimLen));
                if (mathRange) {
                    const innerStart = mathRange.from + mathRange.delimLen;
                    const lookStart = Math.max(innerStart, from - 8);
                    const candidate = doc.sliceString(lookStart, from) + text;
                    for (const sn of MATH_AUTO_SNIPPETS) {
                        if (candidate.endsWith(sn.t)) {
                            const replaceFrom = from - (sn.t.length - 1);
                            if (sn.w && replaceFrom > innerStart) {
                                const chBefore = doc.sliceString(replaceFrom - 1, replaceFrom);
                                if (/[a-zA-Z\\]/.test(chBefore)) continue;
                            }
                            const anchor = replaceFrom + sn.r.length - (sn.back || 0);
                            view.dispatch({
                                changes: { from: replaceFrom, to: from, insert: sn.r },
                                selection: { anchor }
                            });
                            return true;
                        }
                    }
                }
                const prev1 = from > 0 ? doc.sliceString(from - 1, from) : '';
                const next1 = from < doc.length ? doc.sliceString(from, from + 1) : '';
                if (prev1 === '\\') {
                    const escPairs = { '(': '(\\)', '[': '[\\]', '{': '{\\}' };
                    if (escPairs[text]) {
                        view.dispatch({ changes: { from, to, insert: escPairs[text] }, selection: { anchor: from + 1 } });
                        return true;
                    }
                    return false;
                }
                if (text === '$') {
                    if (prev1 === '$' && next1 === '$') {
                        view.dispatch({ changes: { from, to, insert: '$$' }, selection: { anchor: from + 1 } });
                        return true;
                    }
                    if (next1 === '$') {
                        view.dispatch({ selection: { anchor: from + 1 } });
                        return true;
                    }
                    view.dispatch({ changes: { from, to, insert: '$$' }, selection: { anchor: from + 1 } });
                    return true;
                }
                const simplePairs = { '(': '()', '[': '[]', '{': '{}' };
                if (simplePairs[text]) {
                    view.dispatch({ changes: { from, to, insert: simplePairs[text] }, selection: { anchor: from + 1 } });
                    return true;
                }
                if ((text === ')' || text === ']' || text === '}') && next1 === text) {
                    view.dispatch({ selection: { anchor: from + 1 } });
                    return true;
                }
                return false;
            });

            const initialDoc = textarea.value || '';
            const state = CM.EditorState.create({
                doc: initialDoc,
                extensions: [
                    CM.history(),
                    CM.EditorView.lineWrapping,
                    CM.placeholder(placeholder),
                    CM.autocompletion({
                        override: [smpLatexCompletionSource],
                        activateOnTyping: true
                    }),
                    liveMathPlugin,
                    autoPairHandler,
                    keymapExt,
                    syncAndUiListener
                ]
            });

            cmView = new CM.EditorView({ state, parent: host });
            // Chặn Enter ở capture phase khi menu gợi ý LaTeX đang mở để tránh xuống dòng thừa
            let lastAcceptCompletionAt = 0;
            host.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' && host.querySelector('.cm-tooltip-autocomplete') && CM.acceptCompletion) {
                    e.preventDefault();
                    e.stopImmediatePropagation();
                    lastAcceptCompletionAt = Date.now();
                    CM.acceptCompletion(cmView);
                }
            }, true);
            host.addEventListener('beforeinput', (e) => {
                if (Date.now() - lastAcceptCompletionAt < 100 && (e.inputType === 'insertParagraph' || e.inputType === 'insertLineBreak')) {
                    e.preventDefault();
                    e.stopImmediatePropagation();
                }
            }, true);
            textarea.style.display = 'none';
            textarea.removeAttribute('required'); // Tránh lỗi browser validation trên textarea bị ẩn
            host.style.display = 'block';
        }).catch((err) => {
            console.warn('SMPRichEditor fallback to native textarea:', err);
            // Dự phòng cuối: textarea thường + bản xem trước tự cập nhật bên dưới (không lộ ký hiệu)
            const preview = document.createElement('div');
            preview.className = 'smp-ve-fallback-preview';
            wrap.appendChild(preview);
            let t = null;
            const update = () => {
                clearTimeout(t);
                t = setTimeout(() => {
                    const v = textarea.value.trim();
                    preview.style.display = v ? 'block' : 'none';
                    preview.innerHTML = v ? renderRichText(v) : '';
                    if (v && window.MathJax && window.MathJax.typesetPromise) {
                        window.MathJax.typesetPromise([preview]).catch(() => {});
                    }
                }, 300);
            };
            textarea.addEventListener('input', update);
            update();
        });

        return controller;
    }

    window.SMPRichEditor = {
        attach,
        get(id) { return editorRegistry.get(id) || null; },
        getValue(id) {
            const ed = editorRegistry.get(id);
            if (ed) return ed.getValue();
            const el = document.getElementById(id);
            return el ? el.value : '';
        },
        setValue(id, val) {
            const ed = editorRegistry.get(id);
            if (ed) ed.setValue(val);
            else {
                const el = document.getElementById(id);
                if (el) el.value = val == null ? '' : String(val);
            }
        }
    };
})();
