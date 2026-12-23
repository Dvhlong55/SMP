var API_BASE = 'https://smp-backend-kcwn.onrender.com';
let currentThreadId = null;
let editingReplyId = null;

// ─── Helpers ──────────────────────────────────────────────────────────────
function getToken() { return localStorage.getItem('smp_access_token'); }
function getUsername() { return localStorage.getItem('smp_username'); }
function smpNotify(msg, type) {
    if (window.smpToast) window.smpToast(msg, type || 'info');
    else alert(msg);
}
async function smpAskConfirm(title, msg) {
    if (window.smpConfirm) return await window.smpConfirm(title, msg);
    return confirm(msg);
}

function escapeHTML(str) {
    if (!str) return '';
    return str.replace(/[&<>'"]/g,
        t => ({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[t] || t)
    );
}

function parseLatexTextCommands(text) {
    let result = '';
    let i = 0;
    while (i < text.length) {
        if (text.startsWith('\\textbf{', i) || text.startsWith('\\textit{', i) || text.startsWith('\\underline{', i)) {
            let cmdType = '';
            let cmdLength = 0;
            if (text.startsWith('\\textbf{', i)) { cmdType = 'b'; cmdLength = 8; }
            else if (text.startsWith('\\textit{', i)) { cmdType = 'i'; cmdLength = 8; }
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

function renderLatexText(text) {
    if (!text) return '';
    if (window.SMPRichRenderer) {
        return window.SMPRichRenderer.render(text);
    }
    let parsed = parseLatexTextCommands(escapeHTML(text));
    parsed = parsed.replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>');
    parsed = parsed.replace(/(^|[^\\])\*([^*]+)\*/g, '$1<i>$2</i>');
    parsed = parsed.replace(/@([A-Za-z0-9_.-]+)/g, '<span class="forum-mention">@$1</span>');
    
    // Parse custom buttons: [button:Text|Url]
    parsed = parsed.replace(/\[button:([^\]|]+)\|([^\]]+)\]/g, (match, textVal, urlVal) => {
        return `<div style="text-align: center; margin: 12px 0;"><a href="${urlVal.trim()}" target="_blank" class="btn-primary" style="display: inline-block; text-decoration: none; padding: 8px 18px; border-radius: 6px; font-weight: bold; font-size: 0.82rem; font-family: 'JetBrains Mono', monospace; color: #111;">${textVal.trim()}</a></div>`;
    });
    
    // Parse normal markdown links: [Text](Url)
    parsed = parsed.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (match, textVal, urlVal) => {
        return `<a href="${urlVal.trim()}" target="_blank" style="color: var(--accent-cyan); text-decoration: underline; font-weight: 500;">${textVal.trim()}</a>`;
    });

    // Parse SMP problem / theory box: [smp-box]...[/smp-box]
    parsed = parsed.replace(/\[smp-box\]([\s\S]*?)\[\/smp-box\]/g, (match, inner) => {
        return `<div class="smp-graybox" style="margin: 12px 0 18px;">${inner.trim()}</div>`;
    });

    // Safe auto-linkify bare http(s):// URLs outside HTML tags
    parsed = parsed.split(/(<[^>]+>)/g).map(part => {
        if (part.startsWith('<')) return part;
        return part.replace(/(https?:\/\/[^\s<>"')]+)/gi, (url) => {
            const clean = url.replace(/[.,;:!?]+$/, '');
            const tail = url.slice(clean.length);
            return `<a href="${clean}" target="_blank" rel="noopener noreferrer" style="color: var(--accent-cyan); text-decoration: underline; word-break: break-all;">${clean}</a>${tail}`;
        });
    }).join('');

    return parsed;
}

function formatDate(iso) {
    if (!iso) return '';
    if (!iso.endsWith('Z')) iso += 'Z';
    return new Date(iso).toLocaleString('vi-VN', {
        day:'2-digit', month:'2-digit', year:'numeric', hour:'2-digit', minute:'2-digit'
    });
}

// ─── LaTeX helpers ────────────────────────────────────────────────────────
function insertLatex(textareaId, before, after) {
    const ta = document.getElementById(textareaId);
    if (!ta) return;
    const start = ta.selectionStart, end = ta.selectionEnd;
    const selected = ta.value.substring(start, end);
    ta.value = ta.value.substring(0, start) + before + (selected || after) + ta.value.substring(end);
    ta.focus();
    ta.selectionStart = ta.selectionEnd = start + before.length + (selected.length || after.length);
}

function toggleForumPreview(textareaId, previewId) {
    const box = document.getElementById(previewId);
    const src = document.getElementById(textareaId);
    if (!src || !box) return;
    if (box.classList.contains('active')) { box.classList.remove('active'); return; }
    box.classList.add('active');
    const renderBox = () => {
        const text = src.value.trim();
        if (!text) {
            box.innerHTML = '<span style="opacity:0.4;font-style:italic;">Chưa có nội dung...</span>';
        } else {
            box.innerHTML = renderLatexText(text).replace(/\n/g, '<br>');
            if (window.MathJax && window.MathJax.typesetClear && window.MathJax.typesetPromise) { MathJax.typesetClear([box]); MathJax.typesetPromise([box]).catch(()=>{}); }
        }
    };
    renderBox();
    src.oninput = () => { if (box.classList.contains('active')) renderBox(); };
}

// ─── Cascading Tags Config & State ────────────────────────────────────────
let tagsConfig = {};
let allPostsCache = [];
let currentFilters = { level1: 'all', level2: null, level3: null, keyword: '' };

const FORUM_VIEW_OFFSET = 0;

const SMP_CURATED_FORUM_THREADS = [
    {
        id: 'non-tool-giai-tich-01',
        title: 'Giải tích non Tool (Bài 1)',
        author_name: 'SMP',
        createdAt: '2026-12-23T05:10:00.000Z',
        baseViewCount: 0,
        viewCount: 0,
        replyCount: 0,
        likeCount: 0,
        likedByMe: false,
        content: `[TAGS: VMO, Giai-Tich, Tinh-Chat-Ham-So]

Cho dãy số $(u_n)_{n \\ge 0}$ thỏa mãn tính chất $u_0 > 0, u_1 > 0$ và
$$u_{n+2} = 1 + \\frac{u_{n+1}}{u_n} \\quad \\text{với mọi } n \\ge 0.$$
Chứng minh rằng $\\lim_{n \\to +\\infty} u_n = 2$.

Xem trọn bộ bài viết tại: https://smp-math.com/posts/math/vmo/cac-bai-giai-tich-non-tool.html`,
        defaultReplies: []
    },
    {
        id: 'non-tool-giai-tich-02',
        title: 'Giải tích non Tool (Bài 2)',
        author_name: 'SMP',
        createdAt: '2026-12-23T05:09:00.000Z',
        baseViewCount: 0,
        viewCount: 0,
        replyCount: 0,
        likeCount: 0,
        likedByMe: false,
        content: `[TAGS: VMO, Giai-Tich, Tinh-Chat-Ham-So]

Cho hàm số $f : \\mathbb{R} \\to \\mathbb{R}$ liên tục, khác hằng và thỏa mãn điều kiện:
$$f(x^3) + 1 = \\left(xf(x) + 2x^2 - 1\\right)^2, \\quad \\forall x \\in \\mathbb{R}.$$
Xét dãy số thực $(u_n)$, trong đó $u_1 = m$, $u_{n+1} = f(u_n)$ ($\\forall n \\in \\mathbb{N}^*$) với $m$ là tham số thực dương.
a) Chứng minh rằng tồn tại $m$ để dãy số trên tuần hoàn.
b) Giả sử $f$ là đa thức, chứng minh tồn tại vô hạn $m$ để dãy số trên hội tụ.

Xem trọn bộ bài viết tại: https://smp-math.com/posts/math/vmo/cac-bai-giai-tich-non-tool.html`,
        defaultReplies: []
    },
    {
        id: 'non-tool-giai-tich-03',
        title: 'Giải tích non Tool (Bài 3)',
        author_name: 'SMP',
        createdAt: '2026-12-23T05:08:00.000Z',
        baseViewCount: 0,
        viewCount: 0,
        replyCount: 0,
        likeCount: 0,
        likedByMe: false,
        content: `[TAGS: VMO, Giai-Tich, Tinh-Chat-Ham-So]

Cho hàm $f : \\mathbb{R} \\to \\mathbb{R}$ thỏa mãn $|f(x + y) - f(x) - f(y)| \\le 1$, $\\forall x, y \\in \\mathbb{R}$. Chứng minh rằng tồn tại hàm cộng tính $g : \\mathbb{R} \\to \\mathbb{R}$ thỏa mãn $|f(x) - g(x)| \\le 1$, $\\forall x \\in \\mathbb{R}$.

Xem trọn bộ bài viết tại: https://smp-math.com/posts/math/vmo/cac-bai-giai-tich-non-tool.html`,
        defaultReplies: []
    },
    {
        id: 'non-tool-giai-tich-04',
        title: 'Giải tích non Tool (Bài 4)',
        author_name: 'SMP',
        createdAt: '2026-12-23T05:07:00.000Z',
        baseViewCount: 0,
        viewCount: 0,
        replyCount: 0,
        likeCount: 0,
        likedByMe: false,
        content: `[TAGS: VMO, Giai-Tich, Tinh-Chat-Ham-So]

Cho $p$ là một số nguyên tố. Chứng minh rằng tồn tại số tự nhiên $m_0 \\ge 2$ sao cho: với mọi số nguyên $m \\ge m_0$, có vô hạn số nguyên dương $n$ để $\\lfloor n \\sqrt[m]{p} \\rfloor$ là lũy thừa đúng của $p$.

Xem trọn bộ bài viết tại: https://smp-math.com/posts/math/vmo/cac-bai-giai-tich-non-tool.html`,
        defaultReplies: []
    },
    {
        id: 'non-tool-giai-tich-05',
        title: 'Giải tích non Tool (Bài 5)',
        author_name: 'SMP',
        createdAt: '2026-12-23T05:06:00.000Z',
        baseViewCount: 0,
        viewCount: 0,
        replyCount: 0,
        likeCount: 0,
        likedByMe: false,
        content: `[TAGS: VMO, Giai-Tich, Tinh-Chat-Ham-So]

1. Cho hàm số $f(x)$ liên tục trên $\\mathbb{R}$. Chứng minh rằng hàm số $f^2(x)$ liên tục trên $\\mathbb{R}$.
2. Tồn tại hay không hàm số $f(x)$ gián đoạn tại mọi $x \\in \\mathbb{R}$ mà hàm số $f^2(x)$ liên tục tại mọi $x \\in \\mathbb{R}$?

Xem trọn bộ bài viết tại: https://smp-math.com/posts/math/vmo/cac-bai-giai-tich-non-tool.html`,
        defaultReplies: []
    },
    {
        id: 'non-tool-giai-tich-06',
        title: 'Giải tích non Tool (Bài 6)',
        author_name: 'SMP',
        createdAt: '2026-12-23T05:05:00.000Z',
        baseViewCount: 0,
        viewCount: 0,
        replyCount: 0,
        likeCount: 0,
        likedByMe: false,
        content: `[TAGS: VMO, Giai-Tich, Tinh-Chat-Ham-So]

Số thực $\\alpha$ được gọi là điểm tụ của dãy số $(u_n)$ nếu tồn tại một dãy con của $(u_n)$ hội tụ đến $\\alpha$.
1. Hãy chỉ ra một dãy số có vô hạn điểm tụ.
2. Chứng minh rằng nếu một dãy số có mọi dãy con hội tụ thì nó cũng hội tụ.
3. Gọi $S$ là tập hợp tất cả các số chính phương dương. Dãy số $(a_n)$ xác định bởi
$$a_n = \\frac{1}{n} \\text{ nếu } n \\in S \\quad \\text{và} \\quad a_n = \\frac{1}{n^2} \\text{ nếu } n \\notin S.$$
Đặt $b_n = \\sum_{k=1}^n a_k$. Xét tính hội tụ của các dãy số $(a_n)$ và $(b_n)$.

Xem trọn bộ bài viết tại: https://smp-math.com/posts/math/vmo/cac-bai-giai-tich-non-tool.html`,
        defaultReplies: []
    },
    {
        id: 'non-tool-giai-tich-07',
        title: 'Giải tích non Tool (Bài 7)',
        author_name: 'SMP',
        createdAt: '2026-12-23T05:04:00.000Z',
        baseViewCount: 0,
        viewCount: 0,
        replyCount: 0,
        likeCount: 0,
        likedByMe: false,
        content: `[TAGS: VMO, Giai-Tich, Tinh-Chat-Ham-So]

Cho $p > 0, q > 0, p + q = 1$ và dãy $(a_n)$ không âm, thỏa mãn $a_{n+2} \\le p a_{n+1} + q a_n$, $\\forall n \\in \\mathbb{N}^*$. Chứng minh rằng dãy $(a_n)$ có giới hạn và tìm giới hạn đó.

Xem trọn bộ bài viết tại: https://smp-math.com/posts/math/vmo/cac-bai-giai-tich-non-tool.html`,
        defaultReplies: []
    },
    {
        id: 'non-tool-giai-tich-08',
        title: 'Giải tích non Tool (Bài 8)',
        author_name: 'SMP',
        createdAt: '2026-12-23T05:03:00.000Z',
        baseViewCount: 0,
        viewCount: 0,
        replyCount: 0,
        likeCount: 0,
        likedByMe: false,
        content: `[TAGS: VMO, Giai-Tich, Tinh-Chat-Ham-So]

Cho dãy số $(u_n)$ xác định bởi $u_1 = 1$, $u_{n+1} = \\frac{1}{u_1 + u_2 + \\dots + u_n}$, $\\forall n \\ge 1$. Chứng minh rằng tồn tại $n \\in \\mathbb{N}^*$ sao cho $u_1 + u_2 + \\dots + u_n > 2020$.

Xem trọn bộ bài viết tại: https://smp-math.com/posts/math/vmo/cac-bai-giai-tich-non-tool.html`,
        defaultReplies: []
    },
    {
        id: 'non-tool-giai-tich-09',
        title: 'Giải tích non Tool (Bài 9)',
        author_name: 'SMP',
        createdAt: '2026-12-23T05:02:00.000Z',
        baseViewCount: 0,
        viewCount: 0,
        replyCount: 0,
        likeCount: 0,
        likedByMe: false,
        content: `[TAGS: VMO, Giai-Tich, Tinh-Chat-Ham-So]

Cho hàm số $f : \\mathbb{R} \\to \\mathbb{R}$. Giả sử rằng $f$ là một hàm số đơn điệu và $f + f \\circ f \\circ f$ là một hàm liên tục. Chứng minh rằng $f$ cũng là một hàm số liên tục.

Xem trọn bộ bài viết tại: https://smp-math.com/posts/math/vmo/cac-bai-giai-tich-non-tool.html`,
        defaultReplies: []
    },
    {
        id: 'non-tool-giai-tich-10',
        title: 'Giải tích non Tool (Bài 10)',
        author_name: 'SMP',
        createdAt: '2026-12-23T05:01:00.000Z',
        baseViewCount: 0,
        viewCount: 0,
        replyCount: 0,
        likeCount: 0,
        likedByMe: false,
        content: `[TAGS: VMO, Giai-Tich, Tinh-Chat-Ham-So]

Cho số nguyên dương $n$ và hàm số $f$ liên tục trên $\\mathbb{R}$ sao cho nhận cả giá trị âm và giá trị dương. Chứng minh rằng tồn tại một cấp số cộng $a_1, a_2, \\dots, a_n$ thỏa mãn:
$$f(a_1) + f(a_2) + \\dots + f(a_n) = 0.$$

Xem trọn bộ bài viết tại: https://smp-math.com/posts/math/vmo/cac-bai-giai-tich-non-tool.html`,
        defaultReplies: []
    },
    {
        id: '6b0cda9f38cd297a5499c9c6',
        title: 'Một bài dãy số lượng giác',
        author_name: 'SMP',
        createdAt: '2026-11-30T02:08:31.342Z',
        baseViewCount: 14 + FORUM_VIEW_OFFSET,
        viewCount: 14 + FORUM_VIEW_OFFSET,
        replyCount: 1,
        likeCount: 0,
        likedByMe: false,
        content: `[TAGS: VMO, Giai-Tich, Day-So, stolz]

\\textbf{Câu 1.} Cho dãy $(a_n)$ xác định bởi: $$a_1 = 1, a_{n+1} = \\dfrac{a_n^2}{n} + \\sin \\dfrac{a_n}{2}, \\forall n \\in \\mathbb{N}^*.$$
a) Chứng minh rằng $(a_n)$ có giới hạn hữu hạn và tìm giới hạn đó.
b) Tìm $\\lim \\sqrt[n]{a_n}$.`,
        defaultReplies: [
            {
                id: 'sol-6b0cda9f-1',
                author_name: 'SMP',
                createdAt: '2026-11-30T02:15:00.000Z',
                likeCount: 1,
                likedByMe: false,
                content: `\\textbf{a) Chứng minh $(a_n)$ có giới hạn hữu hạn và tìm giới hạn đó.}

Bằng quy nạp đơn giản kết hợp với $a_1 = 1 > 0$ và $0 < \\sin x < x$ ($\\forall x \\in (0, \\pi)$), ta thấy $a_n > 0$ với mọi $n \\in \\mathbb{N}^*$.

Trước hết, ta chứng minh $a_n < 3$ với mọi $n \\in \\mathbb{N}^*$. Ta kiểm tra trực tiếp $5$ số hạng đầu (sử dụng $\\sin x < x$ với $x > 0$ và $\\sin x \\le 1$ với mọi $x \\in \\mathbb{R}$):
\\begin{itemize}
    \\item $a_1 = 1 < 3$.
    \\item $a_2 = 1 + \\sin \\dfrac{1}{2} < 1 + \\dfrac{1}{2} = \\dfrac{3}{2} < 3$.
    \\item $a_3 = \\dfrac{a_2^2}{2} + \\sin \\dfrac{a_2}{2} < \\dfrac{(3/2)^2}{2} + \\dfrac{3}{4} = \\dfrac{15}{8} < 2 < 3$.
    \\item $a_4 = \\dfrac{a_3^2}{3} + \\sin \\dfrac{a_3}{2} < \\dfrac{2^2}{3} + 1 = \\dfrac{7}{3} < 3$.
    \\item $a_5 = \\dfrac{a_4^2}{4} + \\sin \\dfrac{a_4}{2} < \\dfrac{(7/3)^2}{4} + 1 = \\dfrac{85}{36} < 3$.
\\end{itemize}

Giả sử $a_k < 3$ đúng với $k \\ge 5$. Khi đó:
\\[
    a_{k+1} = \\frac{a_k^2}{k} + \\sin \\frac{a_k}{2} < \\frac{3^2}{5} + 1 = \\frac{14}{5} < 3.
\\]
Theo nguyên lý quy nạp toán học, $0 < a_n < 3$ với mọi $n \\in \\mathbb{N}^*$.

Tiếp theo, xét với mọi $n \\ge 12$, ta có $\\dfrac{a_n}{n} < \\dfrac{3}{12} = \\dfrac{1}{4}$. Kết hợp với $\\sin \\dfrac{a_n}{2} < \\dfrac{a_n}{2}$, suy ra:
\\[
    a_{n+1} = a_n \\left(\\frac{a_n}{n} + \\frac{\\sin(a_n/2)}{a_n}\\right) < a_n \\left(\\frac{1}{4} + \\frac{1}{2}\\right) = \\frac{3}{4} a_n, \\quad \\forall n \\ge 12.
\\]
Áp dụng liên tiếp bất đẳng thức trên, với mọi $n \\ge 12$ ta được:
\\[
    0 < a_n < \\left(\\frac{3}{4}\\right)^{n-12} a_{12} < 3 \\left(\\frac{3}{4}\\right)^{n-12}.
\\]
Vì $\\lim_{n \\to \\infty} 3 \\left(\\dfrac{3}{4}\\right)^{n-12} = 0$, theo nguyên lý kẹp ta suy ra $\\lim_{n \\to \\infty} a_n = 0$.

\\medskip

\\textbf{b) Tìm $\\lim \\sqrt[n]{a_n}$.}

Vì $\\lim_{n \\to \\infty} a_n = 0$ và $a_n > 0$ với mọi $n \\in \\mathbb{N}^*$, ta có:
\\[
    \\lim_{n \\to \\infty} \\frac{a_{n+1}}{a_n} = \\lim_{n \\to \\infty} \\left( \\frac{a_n}{n} + \\frac{1}{2} \\cdot \\frac{\\sin(a_n/2)}{a_n/2} \\right) = 0 + \\frac{1}{2} \\cdot 1 = \\frac{1}{2}.
\\]
Suy ra:
\\[
    \\lim_{n \\to \\infty} (\\ln a_{n+1} - \\ln a_n) = \\lim_{n \\to \\infty} \\ln\\left(\\frac{a_{n+1}}{a_n}\right) = \\ln \\frac{1}{2}.
\\]
Áp dụng định lý trung bình Cesàro (hoặc định lý Stolz--Cesàro cho dãy $\\dfrac{\\ln a_n}{n}$), ta có:
\\[
    \\lim_{n \\to \\infty} \\frac{\\ln a_n}{n} = \\lim_{n \\to \\infty} (\\ln a_{n+1} - \\ln a_n) = \\ln \\frac{1}{2}.
\\]
Do đó:
\\[
    \\lim_{n \\to \\infty} \\sqrt[n]{a_n} = \\lim_{n \\to \\infty} e^{\\frac{\\ln a_n}{n}} = e^{\\ln \\frac{1}{2}} = \\frac{1}{2}.
\\]`
            }
        ]
    },
    {
        id: 'smp-daily-trapezoid-ratio-2026',
        title: 'Hình học phẳng: Tỉ số đáy hình thang',
        author_name: 'SMP',
        createdAt: '2026-11-29T09:30:00Z',
        baseViewCount: 1 + FORUM_VIEW_OFFSET,
        viewCount: 1 + FORUM_VIEW_OFFSET,
        replyCount: 0,
        likeCount: 0,
        likedByMe: false,
        content: `[TAGS: VMO, Hinh-Hoc]
[smp-box]\\textbf{Đề bài.} Cho tứ giác lồi $ABCD$ có $AD \\parallel BC$. Hai đường chéo $AC$ và $BD$ cắt nhau tại $E$. Điểm $F$ nằm trong tam giác $BCE$ sao cho các bộ bốn điểm $A, B, E, F$ và $C, D, E, F$ đều đồng viên. Đường thẳng qua $A$, song song với $BD$, cắt đường thẳng $EF$ tại $G$. Biết rằng
$$AE^2 = EF \\cdot EG.$$
Tìm tất cả các giá trị có thể có của $\\dfrac{AD}{BC}$.[/smp-box]

Mời các bạn thảo luận và chia sẻ lời giải ở phần bình luận bên dưới.`
    },
    {
        id: 'smp-daily-floor-poly-2026',
        title: 'Đẳng thức phần nguyên của hai đa thức',
        author_name: 'SMP',
        createdAt: '2026-11-28T09:00:00Z',
        baseViewCount: 128 + FORUM_VIEW_OFFSET,
        viewCount: 128 + FORUM_VIEW_OFFSET,
        replyCount: 2,
        likeCount: 0,
        likedByMe: false,
        content: `[TAGS: VMO, Dai-So, Da-Thuc]
[smp-box]\\textbf{Đề bài.} Cho hai đa thức hệ số thực $P(x), Q(x)$ khác đa thức hằng thỏa mãn:
$$\\forall x \\in \\mathbb{R}, \\quad \\lfloor P(x) \\rfloor = \\lfloor Q(x) \\rfloor.$$
Chứng minh rằng $P(x) \\equiv Q(x)$.[/smp-box]

\\textbf{Cách 1} *(dựa theo lời giải của bạn @hvduyyy)*

Đặt $G(x) = P(x) - Q(x)$.

\\textbf{Trường hợp 1:} $G(x)$ khác đa thức hằng.
Viết $G(x) = ax^d + H(x)$ với $d \\ge 1$, $a \\ne 0$ và $\\deg H < d$. Không mất tính tổng quát, giả sử $a > 0$ (nếu $a < 0$, ta đổi vai trò của $P$ và $Q$). Khi $x \\to +\\infty$ thì $G(x) \\to +\\infty$, nên tồn tại $x_0 \\in \\mathbb{R}$ sao cho $P(x_0) - Q(x_0) = G(x_0) > 1$.
Mặt khác, từ $\\lfloor P(x) \\rfloor = \\lfloor Q(x) \\rfloor$ và bất đẳng thức $u - 1 < \\lfloor u \\rfloor \\le u$, ta luôn có $|P(x) - Q(x)| < 1$ với mọi $x \\in \\mathbb{R}$, mâu thuẫn.

\\textbf{Trường hợp 2:} $G(x) \\equiv c$ là hằng số.
Giả sử $c \\ne 0$. Đổi vai trò $P$ và $Q$ nếu cần, ta có thể giả sử $c > 0$, tức $Q(x) = P(x) + c$ (hoặc $P(x) - c$).
- Nếu $c \\ge 1$ thì $|P(x) - Q(x)| = c \\ge 1$, mâu thuẫn với $|P(x) - Q(x)| < 1$.
- Nếu $0 < c < 1$: do $P(x)$ khác đa thức hằng và liên tục trên $\\mathbb{R}$, tập giá trị của $P$ chứa một nửa khoảng dạng $[M, +\\infty)$ hoặc $(-\\infty, M]$. Do đó tồn tại số nguyên $h$ sao cho $h - c$ thuộc miền giá trị của $P(x)$, tức tồn tại $x_0 \\in \\mathbb{R}$ thỏa mãn $P(x_0) = h - c$. Khi đó:
$$\\lfloor P(x_0) \\rfloor = \\lfloor h - c \\rfloor = h - 1, \\qquad \\lfloor Q(x_0) \\rfloor = \\lfloor P(x_0) + c \\rfloor = \\lfloor h \\rfloor = h,$$
mâu thuẫn với $\\lfloor P(x_0) \\rfloor = \\lfloor Q(x_0) \\rfloor$. Vậy $c = 0$, suy ra $P(x) \\equiv Q(x)$. $\\square$

---

\\textbf{Cách 2} *(dựa theo lời giải của bạn @skyforlove)*

Đặt $\\deg P = n$ và $\\deg Q = m$ ($n, m \\ge 1$). Không mất tính tổng quát, giả sử $n \\ge m$ và hệ số cao nhất của $P(x)$ dương (trường hợp hệ số cao nhất âm lập luận tương tự khi xét giá trị âm đủ nhỏ).

\\textbf{Bước 1: Chứng minh $n = m$.}
Giả sử $n > m$. Đặt $H(x) = P(x) - Q(x)$, khi đó $\\deg H = n \\ge 1$ và hệ số cao nhất của $H(x)$ dương. Suy ra tồn tại $a \\in \\mathbb{R}$ đủ lớn sao cho với mọi $x > a$ ta có $H(x) > 0$, tức $P(x) > Q(x)$.
Vì $\\lim_{x \\to +\\infty} P(x) = +\\infty$ và $P$ liên tục, ta chọn được số nguyên dương $h > \\max_{x \\le a} P(x)$ và tồn tại $x_0 > a$ sao cho $P(x_0) = h$. Khi đó $\\lfloor P(x_0) \\rfloor = h$, còn $Q(x_0) < P(x_0) = h$ dẫn đến $\\lfloor Q(x_0) \\rfloor \\le Q(x_0) < h$, mâu thuẫn. Vậy $n = m$.

\\textbf{Bước 2: Chứng minh các hệ số trùng nhau.}
Với $n = m$, nếu $\\deg(P - Q) \\ge 1$ thì lập luận tương tự Bước 1 dẫn đến mâu thuẫn. Do đó $P(x)$ và $Q(x)$ trùng nhau toàn bộ các hệ số bậc $\\ge 1$, tức hiệu $P(x) - Q(x) \\equiv d$ là hằng số.
Giả sử $d \\ne 0$; đổi vai trò $P, Q$ nếu cần để $d > 0$, tức $Q(x) = P(x) - d$. Do $P(x)$ liên tục và $\\lim_{x \\to +\\infty} P(x) = +\\infty$, tồn tại $x_1 \\in \\mathbb{R}$ sao cho $P(x_1) = h \\in \\mathbb{Z}$ (nếu $d \\ge 1$ thì mâu thuẫn hiển nhiên; nếu $0 < d < 1$ thì $Q(x_1) = h - d \\in (h - 1, h)$). Khi ấy:
$$\\lfloor P(x_1) \\rfloor = h, \\qquad \\lfloor Q(x_1) \\rfloor = h - 1 \\implies \\lfloor P(x_1) \\rfloor - \\lfloor Q(x_1) \\rfloor = 1,$$
mâu thuẫn. Vậy $d = 0$, hay $P(x) \\equiv Q(x)$. $\\square$`
    }
];

// ─── Form Tags State ──────────────────────────────────────────────────────
let formSelectedTags = { level1: null, level2: null, level3: null };
let formUserTags = [];

const TAGS_DISPLAY_DICT = {
    // THPT
    "Dai-So-Giai-Tich": "Đại Số - Giải Tích",
    "Ham-So-Do-Thi": "Hàm Số & Đồ Thị",
    "Phuong-Trinh-Bat-PT": "Phương Trình & Bất Phương Trình",
    "Luong-Giac": "Lượng Giác",
    "Mu-Logarit": "Mũ & Logarit",
    "Day-So-Gioi-Han": "Dãy Số & Giới Hạn",
    "Dao-Ham-Tich-Phan": "Đạo Hàm & Tích Phân",
    "So-Phuc": "Số Phức",
    "Hinh-Hoc": "Hình Học",
    "Toa-Do-Phong-Oxy": "Tọa Độ Phẳng Oxy",
    "Hinh-Khong-Gian": "Hình Không Gian",
    "Khoi-Da-Dien-Tron-Xoay": "Khối Đa Diện & Tròn Xoay",
    "Toa-Do-Khong-Gian-Oxyz": "Tọa Độ Không Gian Oxyz",
    "To-Hop-Xac-Suat": "Tổ Hợp - Xác Suất",
    "Dai-So-To-Hop": "Đại Số Tổ Hợp",
    "Nhi-Thuc-Newton": "Nhị Thức Newton",
    "Xac-Suat": "Xác Suất",
    "Thong-Ke": "Thống Kê",
    "De-Thi": "Đề Thi",
    "Thi-Tot-Nghiep-THPT": "Thi Tốt Nghiệp THPT",
    "Danh-Gia-Nang-Luc": "Đánh Giá Năng Lực",
    "De-Kiem-Tra-Truong-So": "Đề Kiểm Tra Trường/Sở",
    // VMO
    "Dai-So": "Đại Số",
    "Bat-Dang-Thuc": "Bất Đẳng Thức",
    "Da-Thuc": "Đa Thức",
    "Phuong-Trinh-Ham": "Phương Trình Hàm",
    "Giai-Tich": "Giải Tích",
    "Day-So": "Dãy Số",
    "Tinh-Chat-Ham-So": "Tính Chất Hàm Số",
    "Dong-Quy-Thang-Hang": "Đồng Quy & Thẳng Hàng",
    "Hang-Diem-Cuc-Doi-Cuc": "Hàng Điểm - Cực & Đối Cực",
    "Phep-Bien-Hinh": "Phép Biến Hình",
    "Mo-hinh": "Mô Hình",
    "Mo-Hinh": "Mô Hình",
    "So-Hoc": "Số Học",
    "Chia-Het-Dong-Du": "Chia Hết - Đồng Dư",
    "Phuong-Trinh-Nghiem-Nguyen": "Phương Trình Nghiệm Nguyên",
    "Cap-Can-Nguyen-Thuy": "Cấp & Căn Nguyên Thủy",
    "Ham-So-Hoc": "Hàm Số Học",
    "To-Hop": "Tổ Hợp",
    "Bai-Toan-Dem": "Bài Toán Đếm",
    "Ly-Thuyet-Do-Thi": "Lý Thuyết Đồ Thị",
    "Bat-Bien-Nua-Bat-Bien": "Bất Biến & Nửa Bất Biến",
    "Cuc-Han-Dirichlet": "Cực Hạn - Dirichlet",
    "Tro-Choi-Toan-Hoc": "Trò Chơi Toán Học",
    "VMO-Chinh-Thuc": "VMO Chính Thức",
    "TST-Chon-Doi-Tuyen": "TST - Chọn Đội Tuyển",
    "Tap-Huan-Trai-He": "Tập Huấn - Trại Hè"
};

function getDisplayName(tag) {
    if (!tag) return '';
    if (TAGS_DISPLAY_DICT[tag]) return TAGS_DISPLAY_DICT[tag];
    // Fallback: replace hyphens with spaces, capitalize first letter
    let name = tag.replace(/-/g, ' ');
    return name.charAt(0).toUpperCase() + name.slice(1);
}

function getTagLevel(tag) {
    if (!tag) return 0;
    if (tagsConfig[tag]) return 1;
    for (let l1 in tagsConfig) {
        if (tagsConfig[l1] && tagsConfig[l1][tag] !== undefined) return 2;
    }
    for (let l1 in tagsConfig) {
        if (tagsConfig[l1]) {
            for (let l2 in tagsConfig[l1]) {
                const l3List = tagsConfig[l1][l2];
                if (Array.isArray(l3List) && l3List.includes(tag)) return 3;
            }
        }
    }
    return 4;
}

const FORUM_GEOMETRY_SVG = `<svg viewBox="0 0 20 20" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-2px;display:inline-block;"><circle cx="10" cy="10" r="7.5"/><polygon points="8,2.8 3.8,14.3 16.5,13.8" fill="none"/></svg>`;
const FORUM_EXAM_SVG = `<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-2px;display:inline-block;"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>`;

function getForumTagIcon(tag) {
    if (!tag) return '<span class="chip-latex">\\(\\cdot\\)</span>';
    const map = {
        'all': '<span class="chip-latex">\\(\\sum\\)</span>',
        'THCS': '<span class="chip-latex">\\(\\mathbb{N}\\)</span>',
        'THPT': '<span class="chip-latex">\\(\\Delta\\)</span>',
        'VMO': '<span class="chip-latex">\\(\\mathbb{Z}\\)</span>',
        'Đại Học': '<span class="chip-latex">\\(\\nabla\\)</span>',
        'Dai-So': '<span class="chip-latex">\\(x^2\\)</span>',
        'Đại Số': '<span class="chip-latex">\\(x^2\\)</span>',
        'Dai-So-Giai-Tich': '<span class="chip-latex">\\(f(x)\\)</span>',
        'Đại Số Tuyến Tính': '<span class="chip-latex">\\(A^T\\)</span>',
        'Đại Số Đại Cương': '<span class="chip-latex">\\((G,\\cdot)\\)</span>',
        'Da-Thuc': '<span class="chip-latex">\\(P(x)\\)</span>',
        'Bat-Dang-Thuc': '<span class="chip-latex">\\(\\ge\\)</span>',
        'Bất Đẳng Thức': '<span class="chip-latex">\\(\\ge\\)</span>',
        'Phuong-Trinh-Ham': '<span class="chip-latex">\\(f(x)\\)</span>',
        'Tinh-Chat-Ham-So': '<span class="chip-latex">\\(f(x)\\)</span>',
        'Ham-So-Do-Thi': '<span class="chip-latex">\\(f(x)\\)</span>',
        'Phuong-Trinh-Bat-PT': '<span class="chip-latex">\\(=\\)</span>',
        'Phương Trình / Hệ Phương Trình': '<span class="chip-latex">\\(=\\)</span>',
        'Luong-Giac': '<span class="chip-latex">\\(\\sin\\)</span>',
        'Mu-Logarit': '<span class="chip-latex">\\(\\log\\)</span>',
        'So-Phuc': '<span class="chip-latex">\\(\\mathbb{C}\\)</span>',
        'Giai-Tich': '<span class="chip-latex">\\(\\int\\)</span>',
        'Giải Tích': '<span class="chip-latex">\\(\\int\\)</span>',
        'Dao-Ham-Tich-Phan': '<span class="chip-latex">\\(\\int\\)</span>',
        'Day-So': '<span class="chip-latex">\\((a_n)\\)</span>',
        'Day-So-Gioi-Han': '<span class="chip-latex">\\((a_n)\\)</span>',
        'So-Hoc': '<span class="chip-latex">\\(\\varphi(n)\\)</span>',
        'Số Học': '<span class="chip-latex">\\(\\mathbb{Z}\\)</span>',
        'Chia-Het-Dong-Du': '<span class="chip-latex">\\(\\equiv\\)</span>',
        'Phuong-Trinh-Nghiem-Nguyen': '<span class="chip-latex">\\(\\mathbb{Z}\\)</span>',
        'Cap-Can-Nguyen-Thuy': '<span class="chip-latex">\\(\\text{ord}\\)</span>',
        'Ham-So-Hoc': '<span class="chip-latex">\\(\\varphi(n)\\)</span>',
        'To-Hop': '<span class="chip-latex">\\(C_n^k\\)</span>',
        'Tổ Hợp / Rời Rạc': '<span class="chip-latex">\\(C_n^k\\)</span>',
        'To-Hop-Xac-Suat': '<span class="chip-latex">\\(C_n^k\\)</span>',
        'Toán Rời Rạc': '<span class="chip-latex">\\(\\binom{n}{k}\\)</span>',
        'Bai-Toan-Dem': '<span class="chip-latex">\\(C_n^k\\)</span>',
        'Dai-So-To-Hop': '<span class="chip-latex">\\(C_n^k\\)</span>',
        'Nhi-Thuc-Newton': '<span class="chip-latex">\\(\\binom{n}{k}\\)</span>',
        'Ly-Thuyet-Do-Thi': '<span class="chip-latex">\\(G(V,E)\\)</span>',
        'Bat-Bien-Nua-Bat-Bien': '<span class="chip-latex">\\(\\Delta\\)</span>',
        'Cuc-Han-Dirichlet': '<span class="chip-latex">\\(\\max\\)</span>',
        'Tro-Choi-Toan-Hoc': '<span class="chip-latex">\\(\\star\\)</span>',
        'Xac-Suat': '<span class="chip-latex">\\(\\mathbb{P}\\)</span>',
        'Xác Suất Thống Kê': '<span class="chip-latex">\\(\\mathbb{P}\\)</span>',
        'Thong-Ke': '<span class="chip-latex">\\(\\mu\\)</span>',
        'Hinh-Hoc': FORUM_GEOMETRY_SVG,
        'Hình Học': FORUM_GEOMETRY_SVG,
        'Toa-Do-Phong-Oxy': FORUM_GEOMETRY_SVG,
        'Hinh-Khong-Gian': FORUM_GEOMETRY_SVG,
        'Khoi-Da-Dien-Tron-Xoay': FORUM_GEOMETRY_SVG,
        'Toa-Do-Khong-Gian-Oxyz': FORUM_GEOMETRY_SVG,
        'Dong-Quy-Thang-Hang': FORUM_GEOMETRY_SVG,
        'Hang-Diem-Cuc-Doi-Cuc': FORUM_GEOMETRY_SVG,
        'Phep-Bien-Hinh': FORUM_GEOMETRY_SVG,
        'Mo-hinh': FORUM_GEOMETRY_SVG,
        'Mo-Hinh': FORUM_GEOMETRY_SVG,
        'De-Thi': FORUM_EXAM_SVG,
        'Đề Thi': FORUM_EXAM_SVG,
        'Thi-Tot-Nghiep-THPT': FORUM_EXAM_SVG,
        'Danh-Gia-Nang-Luc': FORUM_EXAM_SVG,
        'De-Kiem-Tra-Truong-So': FORUM_EXAM_SVG,
        'VMO-Chinh-Thuc': FORUM_EXAM_SVG,
        'TST-Chon-Doi-Tuyen': FORUM_EXAM_SVG,
        'Tap-Huan-Trai-He': FORUM_EXAM_SVG
    };
    return map[tag] || '<span class="chip-latex">\\(\\cdot\\)</span>';
}

function typesetForumEl(el) {
    if (el && window.MathJax && typeof window.MathJax.typesetPromise === 'function') {
        window.MathJax.typesetPromise([el]).catch(() => {});
    }
}

function getTagStyle(tag) {
    return '';
}

function getTagClass(tag) {
    return getTagLevel(tag) === 1 ? 'forum-tag forum-tag-lvl1' : 'forum-tag';
}

async function loadTagsConfig() {
    try {
        const res = await fetch('/core/data/tags-config.json');
        tagsConfig = await res.json();
        renderMainFilterLevel(1, Object.keys(tagsConfig));
        renderFormFilterLevel(1, Object.keys(tagsConfig));
        
        // Listeners for keyword search
        const searchInput = document.getElementById('forum-search-input');
        if (searchInput) {
            let debounceTimer;
            searchInput.addEventListener('input', (e) => {
                clearTimeout(debounceTimer);
                debounceTimer = setTimeout(() => {
                    currentFilters.keyword = e.target.value;
                    applyFilters();
                }, 300);
            });
        }
        // Custom tags input
        const customInput = document.getElementById('thread-custom-tags');
        if (customInput) {
            customInput.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' || e.key === ',') {
                    e.preventDefault();
                    let tag = customInput.value.trim().replace(/,/g, '');
                    if (tag) {
                        tag = tag.toLowerCase().replace(/\s+/g, '-');
                        if (!formUserTags.includes(tag)) {
                            formUserTags.push(tag);
                            renderFormUserTags();
                        }
                    }
                    customInput.value = '';
                }
            });
        }
    } catch (err) { console.error("Failed to load tags config", err); }
}

function renderFormUserTags() {
    const container = document.getElementById('create-user-tags-badges');
    if (!container) return;
    container.innerHTML = formUserTags.map((t, idx) => 
        `<span class="forum-tag" style="${getTagStyle(t)}">${escapeHTML(getDisplayName(t))} <span style="cursor:pointer;margin-left:4px;" onclick="removeUserTag(${idx})">✖</span></span>`
    ).join('');
}
window.removeUserTag = function(idx) {
    formUserTags.splice(idx, 1);
    renderFormUserTags();
};

function renderMainFilterLevel(level, items) {
    if (level === 1) {
        const c = document.getElementById('filter-level1');
        if (!c) return;
        c.innerHTML = `<button class="nav-filter-btn active lvl1" data-val="all" onclick="selectMainFilter(1, 'all')"><span class="chip-icon">${getForumTagIcon('all')}</span><span class="chip-label">Tất Cả</span></button>` +
                      `<button class="nav-filter-btn lvl1" data-val="unanswered" onclick="selectMainFilter(1, 'unanswered')"><span class="chip-icon"><svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg></span><span class="chip-label">Chưa thảo luận</span></button>` +
                      items.map(i => `<button class="nav-filter-btn lvl1" data-val="${i}" onclick="selectMainFilter(1, '${i}')"><span class="chip-icon">${getForumTagIcon(i)}</span><span class="chip-label">${getDisplayName(i)}</span></button>`).join('');
        document.getElementById('filter-level2').style.display = 'none';
        document.getElementById('filter-level3').style.display = 'none';
        typesetForumEl(c);
    } else if (level === 2) {
        const c = document.getElementById('filter-level2');
        if (!c) return;
        if (!items || items.length === 0) { c.style.display = 'none'; return; }
        c.style.display = 'flex';
        c.innerHTML = items.map(i => `<button class="nav-filter-btn chip-mode lvl2" data-val="${i}" title="${getDisplayName(i)}" onclick="selectMainFilter(2, '${i}')"><span class="chip-icon">${getForumTagIcon(i)}</span><span class="chip-label">${getDisplayName(i)}</span></button>`).join('');
        document.getElementById('filter-level3').style.display = 'none';
        typesetForumEl(c);
    } else if (level === 3) {
        const c = document.getElementById('filter-level3');
        if (!c) return;
        if (!items || items.length === 0) { c.style.display = 'none'; return; }
        c.style.display = 'flex';
        c.innerHTML = items.map(i => `<button class="nav-filter-btn lvl3" data-val="${i}" title="${getDisplayName(i)}" onclick="selectMainFilter(3, '${i}')"><span class="chip-label">${getDisplayName(i)}</span></button>`).join('');
    }
}

window.selectMainFilter = function(level, val) {
    const updateActiveBtn = (containerId, val) => {
        const c = document.getElementById(containerId);
        if (c) {
            c.querySelectorAll('.nav-filter-btn').forEach(b => {
                b.classList.remove('active');
                if (b.getAttribute('data-val') === val) b.classList.add('active');
            });
        }
    };
    
    if (level === 1) {
        currentFilters.level1 = val;
        currentFilters.level2 = null;
        currentFilters.level3 = null;
        updateActiveBtn('filter-level1', val);
        if (val !== 'all' && tagsConfig[val]) {
            renderMainFilterLevel(2, Object.keys(tagsConfig[val]));
        } else {
            document.getElementById('filter-level2').style.display = 'none';
            document.getElementById('filter-level3').style.display = 'none';
        }
    } else if (level === 2) {
        currentFilters.level2 = currentFilters.level2 === val ? null : val;
        currentFilters.level3 = null;
        updateActiveBtn('filter-level2', currentFilters.level2 || '');
        if (currentFilters.level2 && tagsConfig[currentFilters.level1] && tagsConfig[currentFilters.level1][currentFilters.level2]) {
            renderMainFilterLevel(3, tagsConfig[currentFilters.level1][currentFilters.level2]);
        } else {
            document.getElementById('filter-level3').style.display = 'none';
        }
    } else if (level === 3) {
        currentFilters.level3 = currentFilters.level3 === val ? null : val;
        updateActiveBtn('filter-level3', currentFilters.level3 || '');
    }
    applyFilters();
};

function renderFormFilterLevel(level, items) {
    const createCb = (val, lv) => `<label class="tag-checkbox-label" style="padding:4px 8px; border:1px solid var(--border-light); border-radius:4px;"><input type="radio" name="form-lvl${lv}" value="${val}" onchange="selectFormFilter(${lv}, '${val}')"> ${getDisplayName(val)}</label>`;
    if (level === 1) {
        const c = document.getElementById('create-level1-tags');
        if (!c) return;
        c.innerHTML = items.map(i => createCb(i, 1)).join('');
        document.getElementById('create-level2-tags').style.display = 'none';
        document.getElementById('create-level3-tags').style.display = 'none';
    } else if (level === 2) {
        const c = document.getElementById('create-level2-tags');
        if (!c) return;
        if (!items || items.length === 0) { c.style.display = 'none'; return; }
        c.style.display = 'flex';
        c.innerHTML = items.map(i => createCb(i, 2)).join('');
        document.getElementById('create-level3-tags').style.display = 'none';
    } else if (level === 3) {
        const c = document.getElementById('create-level3-tags');
        if (!c) return;
        if (!items || items.length === 0) { c.style.display = 'none'; return; }
        c.style.display = 'flex';
        c.innerHTML = items.map(i => createCb(i, 3)).join('');
    }
}

window.selectFormFilter = function(level, val) {
    if (level === 1) {
        formSelectedTags.level1 = val;
        formSelectedTags.level2 = null;
        formSelectedTags.level3 = null;
        if (tagsConfig[val]) {
            renderFormFilterLevel(2, Object.keys(tagsConfig[val]));
        } else {
            document.getElementById('create-level2-tags').style.display = 'none';
            document.getElementById('create-level3-tags').style.display = 'none';
        }
    } else if (level === 2) {
        formSelectedTags.level2 = val;
        formSelectedTags.level3 = null;
        if (tagsConfig[formSelectedTags.level1] && tagsConfig[formSelectedTags.level1][val]) {
            renderFormFilterLevel(3, tagsConfig[formSelectedTags.level1][val]);
        } else {
            document.getElementById('create-level3-tags').style.display = 'none';
        }
    } else if (level === 3) {
        formSelectedTags.level3 = val;
    }
};

function parseTagsFromContent(content) {
    const tagsMatch = content.match(/\[TAGS:\s*(.+?)\]/);
    if (tagsMatch) {
        return tagsMatch[1].split(',').map(tag => tag.trim());
    }
    return [];
}

async function loadThreadList() {
    const container = document.getElementById('thread-list-container');
    try {
        if (allPostsCache.length === 0) {
            let apiThreads = [];
            const curatedViewPromises = SMP_CURATED_FORUM_THREADS.map(t =>
                fetch(`${API_BASE}/api/views/${t.id}`)
                    .then(r => r.ok ? r.json() : null)
                    .then(d => {
                        if (d && typeof d.views === 'number') {
                            t.viewCount = (t.baseViewCount || 0) + d.views;
                        }
                    })
                    .catch(() => {})
            );
            try {
                const [res] = await Promise.all([
                    fetch(`${API_BASE}/api/forum/threads?limit=100`),
                    ...curatedViewPromises
                ]);
                if (res && res.ok) apiThreads = await res.json();
            } catch (e) {}
            const curatedIds = new Set(SMP_CURATED_FORUM_THREADS.map(t => t.id));
            const normalizedApiThreads = apiThreads
                .filter(t => !curatedIds.has(t.id))
                .map(t => ({ ...t, viewCount: (t.viewCount || 0) + FORUM_VIEW_OFFSET }));
            allPostsCache = [...SMP_CURATED_FORUM_THREADS, ...normalizedApiThreads].sort((a, b) => {
                const toMs = (s) => s ? new Date(s.endsWith('Z') ? s : s + 'Z').getTime() || 0 : 0;
                return toMs(b.createdAt) - toMs(a.createdAt);
            });
        }
        applyFilters();
    } catch (err) {
        container.innerHTML = `<div style="color:#e74c3c; text-align:center; padding:40px;">${err.message}</div>`;
    }
}

function applyFilters() {
    const container = document.getElementById('thread-list-container');
    let threads = allPostsCache;

    if (currentFilters.keyword) {
        const kw = currentFilters.keyword.toLowerCase();
        threads = threads.filter(t => 
            t.title.toLowerCase().includes(kw) || 
            (t.author_name && t.author_name.toLowerCase().includes(kw)) ||
            parseTagsFromContent(t.content).some(tag => 
                tag.toLowerCase().includes(kw) || 
                getDisplayName(tag).toLowerCase().includes(kw)
            )
        );
    }

    if (currentFilters.level1 === 'unanswered') {
        threads = threads.filter(t => (Number(t.replyCount) || 0) === 0);
    } else if (currentFilters.level1 && currentFilters.level1 !== 'all') {
        threads = threads.filter(t => {
            const tags = parseTagsFromContent(t.content);
            if (!tags.includes(currentFilters.level1)) return false;
            if (currentFilters.level2 && !tags.includes(currentFilters.level2)) return false;
            if (currentFilters.level3 && !tags.includes(currentFilters.level3)) return false;
            return true;
        });
    }

    if (threads.length === 0) {
        container.innerHTML = `
            <div style="text-align:center; padding:60px; border:1px dashed var(--border-light); border-radius:8px;">
                <p style="color:var(--text-muted); font-size:1.1rem;">Không tìm thấy chủ đề nào phù hợp.</p>
                <p style="color:var(--text-muted); font-size:0.85rem; margin-top:8px;">Hãy tạo chủ đề mới hoặc thử từ khóa khác.</p>
            </div>`;
        return;
    }

    container.innerHTML = threads.map(t => {
        let tagsHtml = '';
        const tags = parseTagsFromContent(t.content);
        if (tags.length > 0) {
            tagsHtml = '<div style="margin-top: 8px; display: flex; flex-wrap: nowrap; overflow-x: auto; overflow-y: hidden; touch-action: pan-x; scrollbar-width: none; align-items: center;">' + tags.map(tag => {
                const iconHtml = getTagLevel(tag) >= 3 ? '' : getForumTagIcon(tag);
                return `<span class="${getTagClass(tag)}" style="flex-shrink: 0;" title="${escapeHTML(getDisplayName(tag))}">${iconHtml}<span>${escapeHTML(getDisplayName(tag))}</span></span>`;
            }).join('') + '</div>';
        }
        const previewRaw = String(t.content || '').replace(/\[TAGS:\s*(.+?)\]\n*/i, '').trim();
        const previewHtml = previewRaw ? `<div class="thread-item-preview" onclick="event.stopPropagation()">${renderLatexText(previewRaw)}</div>` : '';
        const activeCls = (currentThreadId && String(currentThreadId) === String(t.id)) ? ' is-active' : '';
        return `
        <div class="thread-item${activeCls}" data-thread-id="${escapeHTML(t.id)}" onclick="openThread('${t.id}')">
            <div class="thread-item-head">
                <div class="thread-item-title">${escapeHTML(t.title)}${t.editedAt ? '<span class="edit-badge">(đã chỉnh sửa)</span>' : ''}</div>
                ${previewRaw ? `<button type="button" class="thread-preview-toggle" title="Thu gọn / Xem nhanh" aria-label="Thu gọn hoặc xem nhanh" onclick="toggleThreadQuickPreview(event, this)"><svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg></button>` : ''}
            </div>
            <div class="thread-item-meta">
                <span title="Lượt xem"><svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align: middle; display: inline-block; margin-right: 4px; margin-top: -2px;"><path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0z"/><circle cx="12" cy="12" r="3"/></svg>${t.viewCount}</span>
                <span title="Phản hồi"><svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align: middle; display: inline-block; margin-right: 4px; margin-top: -2px;"><path d="M14 9a2 2 0 0 1-2 2H6l-4 4V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2z"/><path d="M18 9h2a2 2 0 0 1 2 2v11l-4-4h-6a2 2 0 0 1-2-2v-1"/></svg>${t.replyCount}</span>
            </div>
            ${tagsHtml}
            ${previewHtml}
        </div>
        `;
    }).join('');
    typesetForumEl(container);
}

window.toggleThreadQuickPreview = function(e, btn) {
    if (e) e.stopPropagation();
    const card = btn && btn.closest('.thread-item');
    if (card) card.classList.toggle('is-collapsed');
};

// ─── Thread Detail ────────────────────────────────────────────────────────
async function openThread(threadId, skipPushState = false) {
    currentThreadId = threadId;
    if (!skipPushState && window.history && window.history.pushState) {
        const url = new URL(window.location.href);
        if (url.searchParams.get('threadId') !== String(threadId)) {
            url.searchParams.set('threadId', threadId);
            window.history.pushState({ threadId }, '', url.pathname + url.search);
        }
    }
    const ws = document.getElementById('forum-workspace');
    const fc = document.getElementById('forum-container');
    if (ws) ws.classList.add('split-active');
    if (fc) fc.classList.add('split-active');
    document.querySelectorAll('.thread-item.is-active').forEach(el => el.classList.remove('is-active'));
    const activeItem = document.querySelector(`.thread-item[data-thread-id="${CSS.escape ? CSS.escape(String(threadId)) : threadId}"]`);
    if (activeItem) activeItem.classList.add('is-active');
    document.getElementById('thread-detail-view').style.display = 'block';
    if (window.innerWidth <= 960) {
        document.getElementById('thread-list-view').style.display = 'none';
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });

    const mainContent = document.getElementById('thread-main-content');
    const repliesList = document.getElementById('thread-replies-list');
    mainContent.innerHTML = '<div style="text-align:center;color:var(--text-muted);padding:40px;">Đang tải...</div>';
    repliesList.innerHTML = '';

    // Auth check for reply form
    const token = getToken();
    document.getElementById('reply-auth-notice').style.display = token ? 'none' : 'block';
    document.getElementById('create-reply-form').style.display = token ? 'block' : 'none';

    try {
        const curated = SMP_CURATED_FORUM_THREADS.find(t => t.id === threadId);
        let thread, replies;
        if (curated) {
            thread = curated;
            try {
                const stored = JSON.parse(localStorage.getItem(`smp_curated_replies_${threadId}`) || '[]');
                const deletedIds = new Set(JSON.parse(localStorage.getItem(`smp_curated_deleted_replies_${threadId}`) || '[]').map(String));
                const storedMap = new Map(stored.map(r => [String(r.id), r]));
                // Merge defaultReplies, preferring stored version if edited, excluding deleted
                const defaults = (curated.defaultReplies || [])
                    .filter(r => !deletedIds.has(String(r.id)))
                    .map(r => storedMap.has(String(r.id)) ? storedMap.get(String(r.id)) : r);
                const extraStored = stored.filter(r =>
                    !deletedIds.has(String(r.id)) &&
                    !(curated.defaultReplies || []).some(d => String(d.id) === String(r.id))
                );
                replies = [...defaults, ...extraStored];
            } catch (e) {
                replies = curated.defaultReplies ? [...curated.defaultReplies] : [];
            }
            // Tăng lượt xem thật trên backend và cộng dồn vào mốc baseViewCount
            fetch(`${API_BASE}/api/views/${threadId}`, { method: 'POST', headers: (window.smpViewHeaders ? window.smpViewHeaders() : {}) })
                .then(r => r.ok ? r.json() : null)
                .then(d => {
                    if (d && typeof d.views === 'number') {
                        curated.viewCount = (curated.baseViewCount || 0) + d.views;
                        const viewEl = document.getElementById('thread-detail-view-num');
                        if (viewEl) viewEl.textContent = String(curated.viewCount);
                    }
                })
                .catch(() => {});
        } else {
            const viewerId = (window.getUserId && window.getUserId()) || '';
            const [threadRes, repliesRes] = await Promise.all([
                fetch(`${API_BASE}/api/forum/threads/${threadId}?viewer_id=${encodeURIComponent(viewerId)}`),
                fetch(`${API_BASE}/api/forum/threads/${threadId}/replies?viewer_id=${encodeURIComponent(viewerId)}`)
            ]);
            thread = await threadRes.json();
            thread.viewCount = (thread.viewCount || 0) + FORUM_VIEW_OFFSET;
            replies = await repliesRes.json();
        }
        const currentUser = getUsername();
        const isAuthor = currentUser && currentUser === thread.author_name;
        if (thread.title) {
            document.title = `${thread.title} — Diễn Đàn SMP`;
        }

        let displayContent = thread.content;
        let tagsHtml = '';
        const tagsMatch = displayContent.match(/\[TAGS:\s*(.+?)\]/);
        if (tagsMatch) {
            const tags = tagsMatch[1].split(',').map(tag => tag.trim());
            tagsHtml = '<div style="margin-bottom: 16px;">' + tags.map(tag => `<span class="forum-tag" style="${getTagStyle(tag)}">${escapeHTML(getDisplayName(tag))}</span>`).join('') + '</div>';
            displayContent = displayContent.replace(/\[TAGS:\s*(.+?)\]\n*/, '');
        }

        mainContent.innerHTML = `
            <div class="post-card op">
                <div class="post-top-meta" style="display:flex; align-items:center; justify-content:space-between; gap:12px; margin-bottom:10px; font-size:0.78rem; color:var(--text-muted); font-family:'JetBrains Mono', monospace;">
                    <div style="display:inline-flex; align-items:center; gap:14px;">
                        <span class="post-date" title="${formatDate(thread.createdAt)}">${formatRelativeTime(thread.createdAt)}</span>
                        <span class="post-date" title="Lượt xem"><svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align: middle; display: inline-block; margin-right: 4px; margin-top: -2px;"><path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0z"/><circle cx="12" cy="12" r="3"/></svg><span id="thread-detail-view-num">${thread.viewCount}</span></span>
                    </div>
                    <button id="save-thread-btn"
                        data-id="${thread.id}"
                        data-title="${escapeHTML(thread.title)}"
                        title="Lưu bài viết"
                        aria-label="Lưu bài viết"
                        onclick="(function(btn){ if(window.toggleSavePost){ const threadUrl = window.location.origin + window.location.pathname + '?threadId=' + btn.dataset.id; toggleSavePost(btn.dataset.id, btn.dataset.title, threadUrl, btn); } else { alert('Vui lòng đăng nhập để lưu!'); } })(this)"
                        style="background:none; border:none; color:var(--text-muted); padding:2px 4px; cursor:pointer; font-family:'JetBrains Mono', monospace; font-size:1.45rem; line-height:1; display:inline-flex; align-items:center; justify-content:center;">&#x2606;</button>
                </div>
                <h2 style="font-family:'Playfair Display',serif; font-size:1.8rem; color:var(--text-dark); margin-bottom:14px;">
                    ${escapeHTML(thread.title)}
                    ${thread.editedAt ? '<span class="edit-badge">(đã chỉnh sửa)</span>' : ''}
                </h2>
                ${tagsHtml}
                <div class="post-meta" style="margin-bottom:12px; display:flex; align-items:center; justify-content:space-between; gap:10px;">
                    <div>
                        <a class="post-author" href="/pages/user.html?u=${encodeURIComponent(thread.author_name || '')}" style="color:inherit;text-decoration:none;" onmouseover="this.style.textDecoration='underline'" onmouseout="this.style.textDecoration='none'"><svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align: middle; display: inline-block; margin-right: 4px; margin-top: -2px;"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg> ${escapeHTML(thread.author_name)}</a>
                    </div>
                    ${(isAuthor || thread.editedAt) ? `<span class="smp-more-wrap">
                        <button type="button" class="smp-more-btn" aria-label="Tùy chọn" onclick="event.stopPropagation(); document.querySelectorAll('.smp-more-wrap.open').forEach(w=>{if(w!==this.parentElement)w.classList.remove('open');}); this.parentElement.classList.toggle('open');">
                            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="12" cy="5" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="12" cy="19" r="1.8"/></svg>
                        </button>
                        <div class="smp-more-menu" role="menu">
                            ${isAuthor ? `<button type="button" class="smp-more-item" data-id="${thread.id}" data-title="${escapeHTML(thread.title)}" data-content="${escapeHTML(thread.content)}" onclick="this.closest('.smp-more-wrap').classList.remove('open'); showEditThreadForm(this.dataset.id, this.dataset.title, this.dataset.content)"><svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg> Chỉnh sửa</button>` : ''}
                            ${thread.editedAt ? `<button type="button" class="smp-more-item" onclick="this.closest('.smp-more-wrap').classList.remove('open'); showHistory('${thread.id}','thread')"><svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l4 2"/></svg> Lịch sử sửa</button>` : ''}
                            ${isAuthor ? `<button type="button" class="smp-more-item danger" onclick="this.closest('.smp-more-wrap').classList.remove('open'); deleteThread('${thread.id}')"><svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg> Xóa</button>` : ''}
                        </div>
                    </span>` : ''}
                </div>
                <div class="post-content">${renderLatexText(displayContent)}</div>
                <div class="post-actions post-footer-actions">
                    ${!isAuthor && token ? (() => {
                        const rs = getReactionState(thread);
                        return `<span class="smp-react-wrap" id="react-wrap-thread-${thread.id}">
                        <button type="button" id="like-thread-btn" class="btn-like smp-react-trigger" data-thread-id="${thread.id}" aria-label="Thả cảm xúc"
                            style="background:none; border:none; color:${rs.activeType ? rs.meta.color : 'var(--text-muted)'}; padding:4px 6px; cursor:pointer; line-height:1; display:inline-flex; align-items:center; justify-content:center; gap:5px; transition:color 0.2s;">
                            ${rs.meta.svg}${rs.total > 0 ? `<span style="font-size:0.85rem;">${rs.total}</span>` : ''}
                        </button>
                        <span class="smp-reaction-picker" role="menu">
                            ${SMP_REACTION_META.map(m => `<button type="button" class="smp-reaction-opt${m.type === rs.activeType ? ' active' : ''}" data-type="${m.type}" aria-label="${m.label}" onclick="reactForumItem('${thread.id}',null,'${m.type}',this.closest('.smp-react-wrap'))">${m.svg}</button>`).join('')}
                        </span>
                    </span>`;
                    })() : ''}
                    <button type="button" class="btn-secondary" title="Bình luận" aria-label="Bình luận" onclick="focusForumReplyBox()" style="display:inline-flex;align-items:center;justify-content:center;">
                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
                    </button>
                    <button type="button" class="btn-secondary" title="Chia sẻ liên kết" aria-label="Chia sẻ liên kết" onclick="shareForumThread('${thread.id}')" style="display:inline-flex;align-items:center;justify-content:center;">
                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" x2="15.42" y1="13.51" y2="17.49"/><line x1="15.41" x2="8.59" y1="6.51" y2="10.49"/></svg>
                    </button>
                </div>
            </div>
        `;

        if (replies.length === 0) {
            repliesList.innerHTML = '<div style="color:var(--text-muted); font-style:italic; text-align:center; padding:20px;">Chưa có bình luận nào. Hãy là người đầu tiên!</div>';
        } else {
            const renderReplyNode = (r, rootParentId, childrenHtml) => {
                const isCuratedReply = !!curated;
                const isExactReplyAuthor = !!(currentUser && currentUser === r.author_name);
                const isAdmin = !!(currentUser && currentUser.toUpperCase() === 'SMP');
                const canEditReply = isExactReplyAuthor || (isCuratedReply && isAdmin && r.author_name === 'SMP');
                const canDeleteReply = isExactReplyAuthor || isAdmin;
                const canLikeReply = !isExactReplyAuthor && !!token;
                const hasMore = canEditReply || canDeleteReply || (r.editHistory && r.editHistory.length > 0);
                const isChild = r.id !== rootParentId;

                const approvedBadge = r.isApproved
                    ? `<span style="margin-left:8px; padding:2px 8px; border-radius:99px; font-size:0.75rem; font-weight:600; background:rgba(46,204,113,0.16); color:#2ecc71; border:1px solid rgba(46,204,113,0.35);">✓ Đã duyệt${r.approvedPoints ? ` (+${r.approvedPoints}đ)` : ''}</span>`
                    : '';

                return `
                    <div class="post-card reply${isChild ? ' reply-child' : ''}" id="reply-${r.id}" ${r.isApproved ? 'style="border-left:3px solid #2ecc71;"' : ''}>
                        <div class="post-meta" style="margin-bottom:8px; display:flex; align-items:center; justify-content:space-between; gap:8px;">
                            <div>
                                <a class="post-author" href="/pages/user.html?u=${encodeURIComponent(r.author_name || '')}" style="color:inherit;text-decoration:none;" onmouseover="this.style.textDecoration='underline'" onmouseout="this.style.textDecoration='none'">${escapeHTML(r.author_name)}</a>
                                <span class="post-date" style="margin-left:10px;" title="${formatDate(r.createdAt)}">${formatRelativeTime(r.createdAt)}</span>
                                ${r.editedAt ? '<span class="edit-badge">(đã chỉnh sửa)</span>' : ''}
                                ${approvedBadge}
                            </div>
                            ${hasMore ? `<span class="smp-more-wrap">
                                <button type="button" class="smp-more-btn" aria-label="Tùy chọn" onclick="event.stopPropagation(); document.querySelectorAll('.smp-more-wrap.open').forEach(w=>{if(w!==this.parentElement)w.classList.remove('open');}); this.parentElement.classList.toggle('open');">
                                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="12" cy="5" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="12" cy="19" r="1.8"/></svg>
                                </button>
                                <div class="smp-more-menu" role="menu">
                                    ${canEditReply ? `<button type="button" class="smp-more-item" data-content="${escapeHTML(r.content)}" onclick="this.closest('.smp-more-wrap').classList.remove('open'); showEditReplyModal('${r.id}', this.dataset.content)"><svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg> Chỉnh sửa</button>` : ''}
                                    ${r.editHistory && r.editHistory.length > 0 ? `<button type="button" class="smp-more-item" onclick="this.closest('.smp-more-wrap').classList.remove('open'); showReplyHistory('${r.id}')"><svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l4 2"/></svg> Lịch sử sửa</button>` : ''}
                                    ${canDeleteReply ? `<button type="button" class="smp-more-item danger" onclick="this.closest('.smp-more-wrap').classList.remove('open'); deleteReply('${r.id}', '${currentThreadId}')"><svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg> Xóa</button>` : ''}
                                </div>
                            </span>` : ''}
                        </div>
                        <div class="post-content">${renderLatexText(r.content)}</div>
                        ${!isExactReplyAuthor ? `<div class="post-actions post-footer-actions">
                            ${canLikeReply ? (() => {
                                const rs = getReactionState(r);
                                return `<span class="smp-react-wrap" id="react-wrap-${r.id}">
                                <button type="button" class="btn-like smp-react-trigger" data-thread-id="${currentThreadId}" data-reply-id="${r.id}" aria-label="Thả cảm xúc" style="background:none; border:none; color:${rs.activeType ? rs.meta.color : 'var(--text-muted)'}; padding:4px 6px; cursor:pointer; font-size:0.9rem; line-height:1; display:inline-flex; align-items:center; justify-content:center; gap:5px; transition:color 0.2s;">${rs.meta.svg}${rs.total > 0 ? `<span style="font-size:0.8rem;">${rs.total}</span>` : ''}</button>
                                <span class="smp-reaction-picker" role="menu">
                                    ${SMP_REACTION_META.map(m => `<button type="button" class="smp-reaction-opt${m.type === rs.activeType ? ' active' : ''}" data-type="${m.type}" aria-label="${m.label}" onclick="reactForumItem('${currentThreadId}','${r.id}','${m.type}',this.closest('.smp-react-wrap'))">${m.svg}</button>`).join('')}
                                </span>
                            </span>`;
                            })() : ''}
                            <button class="btn-secondary" data-author="${escapeHTML(r.author_name)}" data-parent="${rootParentId}" onclick="replyToUser(this.dataset.author, this.dataset.parent)" title="Trả lời" aria-label="Trả lời" style="line-height:1; display:inline-flex; align-items:center; justify-content:center;">↳</button>
                        </div>` : ''}
                        ${childrenHtml || ''}
                    </div>
                `;
            };

            const topLevel = [];
            const childrenByParent = {};
            const lastByAuthor = {};
            replies.forEach(r => {
                let pid = r.parentReplyId || null;
                // Auto-nest legacy @mention replies created before parentReplyId existed
                if (!pid && typeof r.content === 'string') {
                    const m = r.content.match(/^\s*@([^\s]+)\b/);
                    if (m && lastByAuthor[m[1].toLowerCase()]) {
                        pid = lastByAuthor[m[1].toLowerCase()];
                    }
                }
                if (pid) {
                    if (!childrenByParent[pid]) childrenByParent[pid] = [];
                    childrenByParent[pid].push(r);
                } else {
                    topLevel.push(r);
                }
                if (r.author_name) {
                    const rootId = pid || r.id;
                    lastByAuthor[String(r.author_name).toLowerCase()] = rootId;
                }
            });
            repliesList.innerHTML = topLevel.map(r => {
                const kids = childrenByParent[r.id] || [];
                const kidsHtml = kids.length ? `<div class="reply-children">${kids.map(k => renderReplyNode(k, r.id, '')).join('')}</div>` : '';
                return renderReplyNode(r, r.id, kidsHtml);
            }).join('');
        }

        const doTypeset = () => {
            if (window.MathJax && typeof window.MathJax.typesetPromise === 'function') {
                window.MathJax.typesetPromise([mainContent, repliesList]).then(() => {
                    if (typeof window.fixMathJaxOverflow === 'function') {
                        requestAnimationFrame(window.fixMathJaxOverflow);
                    }
                }).catch(() => {});
            } else if (typeof window.fixMathJaxOverflow === 'function') {
                requestAnimationFrame(window.fixMathJaxOverflow);
            }
        };
        if (window.MathJax && window.MathJax.startup && window.MathJax.startup.promise) {
            window.MathJax.startup.promise.then(doTypeset).catch(doTypeset);
        } else {
            doTypeset();
        }
    } catch (err) {
        mainContent.innerHTML = `<div style="color:#e74c3c;">${err.message}</div>`;
    }
}

// ─── Like Thread ──────────────────────────────────────────────────────────
window.toggleLikeThread = async function(threadId, btn) {
    const token = getToken();
    if (!token) { smpNotify('Vui lòng đăng nhập để tim bài!', 'warn'); return; }
    try {
        const res = await fetch(`${API_BASE}/api/forum/threads/${threadId}/like`, {
            method: 'POST',
            headers: { 'Authorization': `Bearer ${token}` }
        });
        if (!res.ok) { const d = await res.json(); throw new Error(d.detail || 'Lỗi'); }
        const data = await res.json();
        const countEl = btn.querySelector('span') || document.getElementById('like-thread-count');
        if (data.liked) {
            btn.innerHTML = '♥';
            btn.style.color = '#e74c3c';
            btn.style.borderColor = '#e74c3c';
        } else {
            btn.innerHTML = '♡';
            btn.style.color = 'var(--text-muted)';
            btn.style.borderColor = 'var(--border-light)';
        }
    } catch (err) { smpNotify(err.message, 'error'); }
};

// ─── Like Reply ───────────────────────────────────────────────────────────
window.toggleLikeReply = async function(threadId, replyId, btn) {
    const token = getToken();
    if (!token) { smpNotify('Vui lòng đăng nhập để thích bình luận!', 'warn'); return; }
    try {
        const res = await fetch(`${API_BASE}/api/forum/threads/${threadId}/replies/${replyId}/like`, {
            method: 'POST',
            headers: { 'Authorization': `Bearer ${token}` }
        });
        if (!res.ok) { const d = await res.json(); throw new Error(d.detail || 'Lỗi'); }
        const data = await res.json();
        const existingSpan = btn.querySelector('span');
        let nextCount = typeof data.likeCount === 'number'
            ? data.likeCount
            : (existingSpan ? parseInt(existingSpan.textContent, 10) || 0 : 0);
        if (typeof data.likeCount !== 'number') {
            nextCount = data.liked ? nextCount + 1 : Math.max(0, nextCount - 1);
        }
        const heart = data.liked ? '♥' : '♡';
        btn.innerHTML = nextCount > 0 ? `${heart} <span>${nextCount}</span>` : heart;
        if (data.liked) {
            btn.style.color = '#e74c3c';
            btn.style.borderColor = '#e74c3c';
        } else {
            btn.style.color = 'var(--text-muted)';
            btn.style.borderColor = 'var(--border-light)';
        }
    } catch (err) { smpNotify(err.message, 'error'); }
};

// ─── Edit Thread ──────────────────────────────────────────────────────────
function showEditThreadForm(id, title, content) {
    const formEl = document.getElementById('edit-thread-form-container');
    formEl.style.display = 'block';
    document.getElementById('edit-thread-title').value = title;
    if (window.SMPRichEditor) {
        window.SMPRichEditor.setValue('edit-thread-content', content);
    } else {
        const box = document.getElementById('edit-thread-content');
        if (box) box.value = content;
    }
    formEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// ─── Edit Reply ───────────────────────────────────────────────────────────
function showEditReplyModal(replyId, currentContent) {
    editingReplyId = replyId;
    if (window.SMPRichEditor) {
        window.SMPRichEditor.setValue('edit-reply-content', currentContent);
    } else {
        const box = document.getElementById('edit-reply-content');
        if (box) box.value = currentContent;
    }
    document.getElementById('edit-reply-modal').classList.add('show');
}
window.showEditReplyModal = showEditReplyModal;
window.showEditThreadForm = showEditThreadForm;
window.deleteThread = deleteThread;
window.deleteReply = deleteReply;

window.replyToUser = function(username, parentReplyId) {
    window._activeParentReplyId = parentReplyId || null;
    const box = document.getElementById('reply-content');
    if (!box) return;

    const currentVal = window.SMPRichEditor ? window.SMPRichEditor.getValue('reply-content') : box.value;
    const appendText = (currentVal ? ' ' : '') + '@' + username + ' ';
    const moveCaretToEnd = (el) => {
        if (!el) return;
        if (el.tagName === 'TEXTAREA' || el.tagName === 'INPUT') {
            const len = el.value.length;
            try { el.setSelectionRange(len, len); } catch (_) {}
        } else if (el.isContentEditable) {
            try {
                const range = document.createRange();
                range.selectNodeContents(el);
                range.collapse(false);
                const sel = window.getSelection();
                sel.removeAllRanges();
                sel.addRange(range);
            } catch (_) {}
        }
    };
    if (window.SMPRichEditor) {
        window.SMPRichEditor.setValue('reply-content', currentVal + appendText);
        const ctrl = window.SMPRichEditor.get('reply-content');
        if (ctrl && ctrl.focus) ctrl.focus();
        setTimeout(() => {
            const ed = (ctrl && ctrl.editor) || document.querySelector('#reply-form-container [contenteditable="true"]') || box;
            if (ed && ed.focus) ed.focus();
            moveCaretToEnd(ed);
        }, 0);
    } else {
        box.value = currentVal + appendText;
        box.focus();
        moveCaretToEnd(box);
    }

    document.getElementById('reply-form-container').scrollIntoView({ behavior: 'smooth', block: 'end' });
};

async function showHistory(id, type) {
    const modal = document.getElementById('history-modal');
    const list = document.getElementById('history-list');
    list.innerHTML = '<div style="color:var(--text-muted)">Đang tải...</div>';
    modal.classList.add('show');
    try {
        const res = await fetch(`${API_BASE}/api/forum/threads/${id}/history`);
        const history = await res.json();
        if (!history || history.length === 0) {
            list.innerHTML = '<div style="color:var(--text-muted); font-style:italic;">Không có lịch sử chỉnh sửa.</div>';
            return;
        }
        list.innerHTML = history.reverse().map((h, i) => `
            <div class="history-item">
                <div style="font-size:0.8rem; color:var(--text-muted); margin-bottom:6px; font-family:'JetBrains Mono',monospace;">
                    Phiên bản ${history.length - i} — ${formatDate(h.editedAt)}
                </div>
                ${h.title ? `<div style="font-weight:bold; margin-bottom:4px;">${escapeHTML(h.title)}</div>` : ''}
                <div style="font-size:0.9rem; color:var(--text-dark); white-space:pre-wrap;">${escapeHTML(h.content)}</div>
            </div>
        `).join('');
    } catch (e) {
        list.innerHTML = '<div style="color:#e74c3c;">Lỗi tải lịch sử</div>';
    }
}

async function showReplyHistory(replyId) {
    // For replies, inline — just show modal with the reply's editHistory loaded from DOM data
    // (We'd need a separate API for this; for now show a generic modal)
    smpNotify('Tính năng xem lịch sử bình luận đang phát triển.', 'info');
}

async function deleteThread(threadId) {
    if (!(await smpAskConfirm('Xóa chủ đề', 'Bạn có chắc chắn muốn xóa chủ đề này? Toàn bộ bình luận sẽ bị xóa theo.'))) return;
    const token = getToken();
    if (!token) return;
    try {
        const res = await fetch(`${API_BASE}/api/forum/threads/${threadId}`, {
            method: 'DELETE',
            headers: { 'Authorization': `Bearer ${token}` }
        });
        if (!res.ok) throw new Error('Lỗi xóa chủ đề');
        // Back to list and exit split-view
        document.getElementById('thread-detail-view').style.display = 'none';
        document.getElementById('thread-list-view').style.display = 'block';
        const workspace = document.querySelector('.forum-workspace');
        const container = document.querySelector('.forum-container');
        if (workspace) workspace.classList.remove('split-active');
        if (container) container.classList.remove('split-active');
        currentThreadId = null;
        loadThreadList();
    } catch (err) {
        smpNotify(err.message, 'error');
    }
}

async function deleteReply(replyId, threadId) {
    if (!(await smpAskConfirm('Xóa bình luận', 'Bạn có chắc chắn muốn xóa bình luận này?'))) return;
    const targetId = String(replyId);
    const isCurated = SMP_CURATED_FORUM_THREADS.some(t => t.id === threadId);
    if (isCurated) {
        const key = `smp_curated_replies_${threadId}`;
        const list = JSON.parse(localStorage.getItem(key) || '[]');
        const updatedList = list.filter(r => String(r.id) !== targetId);
        localStorage.setItem(key, JSON.stringify(updatedList));
        const delKey = `smp_curated_deleted_replies_${threadId}`;
        const delList = JSON.parse(localStorage.getItem(delKey) || '[]').map(String);
        if (!delList.includes(targetId)) {
            delList.push(targetId);
            localStorage.setItem(delKey, JSON.stringify(delList));
        }
        const curated = SMP_CURATED_FORUM_THREADS.find(t => t.id === threadId);
        if (curated && curated.defaultReplies) {
            curated.defaultReplies = curated.defaultReplies.filter(r => String(r.id) !== targetId);
        }
        openThread(threadId);
        return;
    }
    const token = getToken();
    if (!token) {
        smpNotify('Bạn cần đăng nhập để xóa bình luận.', 'warn');
        return;
    }
    try {
        const res = await fetch(`${API_BASE}/api/forum/threads/${threadId}/replies/${encodeURIComponent(targetId)}`, {
            method: 'DELETE',
            headers: { 'Authorization': `Bearer ${token}` }
        });
        if (!res.ok) {
            const errData = await res.json().catch(() => ({}));
            throw new Error(errData.detail || `Lỗi xóa bình luận (${res.status})`);
        }
        openThread(threadId);
    } catch (err) {
        smpNotify(err.message, 'error');
    }
}

function showForumList(skipPushState = false) {
    const ws = document.getElementById('forum-workspace');
    const fc = document.getElementById('forum-container');
    if (ws) ws.classList.remove('split-active');
    if (fc) fc.classList.remove('split-active');
    document.querySelectorAll('.thread-item.is-active').forEach(el => el.classList.remove('is-active'));
    document.getElementById('thread-detail-view').style.display = 'none';
    document.getElementById('thread-list-view').style.display = 'block';
    document.getElementById('edit-thread-form-container').style.display = 'none';
    currentThreadId = null;
    document.title = 'Diễn Đàn Toán Học - SMP';
    if (!skipPushState && window.history && window.history.pushState) {
        const url = new URL(window.location.href);
        if (url.searchParams.has('threadId')) {
            url.searchParams.delete('threadId');
            window.history.pushState({}, '', url.pathname + url.search);
        }
    }
    loadThreadList();
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

// ─── Form Handlers ────────────────────────────────────────────────────────
function setupFormHandlers() {
    // Back button
    document.getElementById('btn-back-to-list').addEventListener('click', () => showForumList(false));

    window.addEventListener('popstate', () => {
        const tId = new URLSearchParams(window.location.search).get('threadId');
        if (tId) {
            openThread(tId, true);
        } else {
            showForumList(true);
        }
    });

    // Show create form
    document.getElementById('btn-show-create').addEventListener('click', () => {
        const formEl = document.getElementById('create-thread-form-container');
        const isVisible = formEl.style.display === 'block';
        formEl.style.display = isVisible ? 'none' : 'block';
        if (!isVisible) {
            const token = getToken();
            document.getElementById('create-login-notice').style.display = token ? 'none' : 'block';
            document.getElementById('create-thread-form').style.display = token ? 'block' : 'none';
            formEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
    });

    document.getElementById('btn-cancel-create').addEventListener('click', () => {
        document.getElementById('create-thread-form-container').style.display = 'none';
    });

    // Submit create thread
    document.getElementById('create-thread-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const token = getToken();
        if (!token) return;
        const title = document.getElementById('thread-title').value.trim();
        let content = (window.SMPRichEditor ? window.SMPRichEditor.getValue('create-content') : document.getElementById('create-content').value).trim();
        if (!content) { smpNotify('Vui lòng nhập nội dung bài viết.', 'warn'); return; }
        
        // Combine tags
        let selectedTags = [];
        if (formSelectedTags.level1) selectedTags.push(formSelectedTags.level1);
        if (formSelectedTags.level2) selectedTags.push(formSelectedTags.level2);
        if (formSelectedTags.level3) selectedTags.push(formSelectedTags.level3);
        
        selectedTags = selectedTags.concat(formUserTags);
        
        const customTagsInput = document.getElementById('thread-custom-tags');
        if (customTagsInput && customTagsInput.value.trim()) {
            const customTags = customTagsInput.value.split(',').map(t => t.trim().toLowerCase().replace(/\s+/g, '-')).filter(t => t);
            selectedTags = selectedTags.concat(customTags);
        }
        
        // Remove duplicates
        selectedTags = [...new Set(selectedTags)];
        
        if (selectedTags.length > 0) {
            content = `[TAGS: ${selectedTags.join(', ')}]\n\n` + content;
        }

        const btn = document.getElementById('btn-submit-create');
        btn.disabled = true; btn.innerText = 'Đang đăng...';
        try {
            const res = await fetch(`${API_BASE}/api/forum/threads`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                body: JSON.stringify({ title, content })
            });
            if (!res.ok) { const d = await res.json(); throw new Error(d.detail || 'Lỗi đăng bài'); }
            e.target.reset();
            if (window.SMPRichEditor) window.SMPRichEditor.setValue('create-content', '');
            allPostsCache = []; // clear cache
            document.getElementById('create-thread-form-container').style.display = 'none';
            loadThreadList();
        } catch (err) { smpNotify(err.message, 'error'); }
        finally { btn.disabled = false; btn.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="vertical-align: middle; display: inline-block; margin-right: 6px;"><line x1="22" x2="11" y1="2" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg> Đăng bài'; }
    });

    // Submit edit thread
    document.getElementById('edit-thread-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const token = getToken();
        if (!token || !currentThreadId) return;
        const title = document.getElementById('edit-thread-title').value.trim();
        const content = (window.SMPRichEditor ? window.SMPRichEditor.getValue('edit-thread-content') : document.getElementById('edit-thread-content').value).trim();
        if (!content) { smpNotify('Vui lòng nhập nội dung bài viết.', 'warn'); return; }
        try {
            const res = await fetch(`${API_BASE}/api/forum/threads/${currentThreadId}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                body: JSON.stringify({ title, content })
            });
            if (!res.ok) { const d = await res.json(); throw new Error(d.detail || 'Lỗi sửa bài'); }
            document.getElementById('edit-thread-form-container').style.display = 'none';
            openThread(currentThreadId);
        } catch (err) { smpNotify(err.message, 'error'); }
    });

    // Submit reply
    document.getElementById('create-reply-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const token = getToken();
        if (!token || !currentThreadId) return;
        const content = (window.SMPRichEditor ? window.SMPRichEditor.getValue('reply-content') : document.getElementById('reply-content').value).trim();
        if (!content) { smpNotify('Vui lòng nhập nội dung bình luận.', 'warn'); return; }
        const btn = document.getElementById('btn-submit-reply');
        btn.disabled = true; btn.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="animation: spin360 1s linear infinite;"><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg>';
        try {
            const isCurated = SMP_CURATED_FORUM_THREADS.some(t => t.id === currentThreadId);
            if (isCurated) {
                const key = `smp_curated_replies_${currentThreadId}`;
                const list = JSON.parse(localStorage.getItem(key) || '[]');
                list.push({
                    id: 'local-' + Date.now(),
                    author_name: getUsername() || 'Thành viên SMP',
                    content,
                    createdAt: new Date().toISOString(),
                    likeCount: 0,
                    likedByMe: false
                });
                localStorage.setItem(key, JSON.stringify(list));
            } else {
                const res = await fetch(`${API_BASE}/api/forum/threads/${currentThreadId}/replies`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                    body: JSON.stringify({ content, parentReplyId: window._activeParentReplyId || null })
                });
                if (!res.ok) { const d = await res.json(); throw new Error(d.detail || 'Lỗi gửi'); }
            }
            e.target.reset();
            if (window.SMPRichEditor) window.SMPRichEditor.setValue('reply-content', '');
            const prev = document.getElementById('reply-preview');
            if (prev) prev.classList.remove('active');
            openThread(currentThreadId);
        } catch (err) { smpNotify(err.message, 'error'); }
        finally { btn.disabled = false; btn.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.536 21.686a.5.5 0 0 0 .937-.024l6.5-19a.496.496 0 0 0-.635-.635l-19 6.5a.5.5 0 0 0-.024.937l7.93 3.18a2 2 0 0 1 1.112 1.11z"/><path d="m21.854 2.147-10.94 10.939"/></svg>'; }
    });

    // Save reply edit
    document.getElementById('btn-save-reply-edit').addEventListener('click', async () => {
        if (!editingReplyId || !currentThreadId) return;
        const content = (window.SMPRichEditor ? window.SMPRichEditor.getValue('edit-reply-content') : document.getElementById('edit-reply-content').value).trim();
        if (!content) { smpNotify('Vui lòng nhập nội dung bình luận.', 'warn'); return; }
        
        const isCurated = SMP_CURATED_FORUM_THREADS.some(t => t.id === currentThreadId);
        if (isCurated) {
            const key = `smp_curated_replies_${currentThreadId}`;
            let list = [];
            try {
                list = JSON.parse(localStorage.getItem(key) || '[]');
            } catch (e) {
                list = [];
            }

            const curated = SMP_CURATED_FORUM_THREADS.find(t => t.id === currentThreadId);
            let updatedInCurated = false;
            if (curated && curated.defaultReplies) {
                const targetDef = curated.defaultReplies.find(r => r.id === editingReplyId);
                if (targetDef) {
                    targetDef.content = content;
                    targetDef.editedAt = new Date().toISOString();
                    updatedInCurated = true;
                }
            }

            let foundInList = false;
            list = list.map(r => {
                if (r.id === editingReplyId) {
                    foundInList = true;
                    return { ...r, content, editedAt: new Date().toISOString() };
                }
                return r;
            });

            // If it was in defaultReplies but not stored, or already stored, persist to local storage
            if (updatedInCurated && !foundInList) {
                const defReply = curated.defaultReplies.find(r => r.id === editingReplyId);
                list.push({ ...defReply });
            }
            localStorage.setItem(key, JSON.stringify(list));

            document.getElementById('edit-reply-modal').classList.remove('show');
            editingReplyId = null;
            openThread(currentThreadId);
            return;
        }

        const token = getToken();
        if (!token) {
            smpNotify('Vui lòng đăng nhập để lưu chỉnh sửa.', 'warn');
            return;
        }
        try {
            const res = await fetch(`${API_BASE}/api/forum/threads/${currentThreadId}/replies/${editingReplyId}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                body: JSON.stringify({ content, parentReplyId: window._activeParentReplyId || null })
            });
            if (!res.ok) { const d = await res.json(); throw new Error(d.detail || 'Lỗi sửa'); }
            document.getElementById('edit-reply-modal').classList.remove('show');
            editingReplyId = null;
            openThread(currentThreadId);
        } catch (err) { smpNotify(err.message, 'error'); }
    });

    // Close history modal clicking outside
    const historyModalEl = document.getElementById('history-modal');
    if (historyModalEl && !historyModalEl.dataset.pjaxBound) {
        historyModalEl.dataset.pjaxBound = '1';
        historyModalEl.addEventListener('click', (e) => {
            if (e.target === e.currentTarget) e.currentTarget.classList.remove('show');
        });
    }
    const editReplyModalEl = document.getElementById('edit-reply-modal');
    if (editReplyModalEl && !editReplyModalEl.dataset.pjaxBound) {
        editReplyModalEl.dataset.pjaxBound = '1';
        editReplyModalEl.addEventListener('click', (e) => {
            if (e.target === e.currentTarget) e.currentTarget.classList.remove('show');
        });
    }

    // Filter Buttons logic has been replaced by selectMainFilter and selectFormFilter
}

// ─── Init ─────────────────────────────────────────────────────────────────
window.smpInitForum = function () {
    if (!document.getElementById('thread-list-container')) return;
    loadTagsConfig().then(() => loadThreadList()).then(() => {
        const params = new URLSearchParams(window.location.search);
        const tId = params.get('threadId');
        if (tId) {
            openThread(tId);
        }
    });
    setupFormHandlers();
    if (typeof SMPRichEditor !== 'undefined') {
        SMPRichEditor.attach('create-content', { minHeight: 180, placeholder: 'Nhập nội dung bài viết. Gõ / để chèn công thức, bôi đen để định dạng...' });
        SMPRichEditor.attach('edit-thread-content', { minHeight: 180 });
        SMPRichEditor.attach('reply-content', { minHeight: 110, placeholder: 'Viết bình luận... (gõ / để mở menu, bôi đen để định dạng)' });
        SMPRichEditor.attach('edit-reply-content', { minHeight: 130 });
    } else if (typeof SMPLatexCore !== 'undefined') {
        setTimeout(() => {
            SMPLatexCore.init('create-content');
            SMPLatexCore.init('edit-thread-content');
            SMPLatexCore.init('reply-content');
            SMPLatexCore.init('edit-reply-content');
        }, 100);
    }
};

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', window.smpInitForum);
} else {
    window.smpInitForum();
}

// Admin: Approve a forum reply and award 1-5 points
window.approveForumReply = async function(replyId) {
    const token = localStorage.getItem('smp_access_token');
    if (!token) return;
    const rawPts = prompt('Nhập số điểm thưởng cho lời giải này (1 đến 5):', '3');
    if (rawPts === null) return;
    const points = parseInt(rawPts, 10);
    if (isNaN(points) || points < 1 || points > 5) {
        smpNotify('Số điểm phải nằm trong khoảng từ 1 đến 5.', 'warn');
        return;
    }
    try {
        const res = await fetch(`${API_BASE}/api/forum/replies/${encodeURIComponent(replyId)}/approve`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ points })
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.detail || 'Không thể duyệt lời giải');
        smpNotify(`Đã duyệt lời giải và cộng +${points} điểm!`, 'success');
        if (currentThreadId) openThread(currentThreadId);
    } catch (err) {
        smpNotify('Lỗi: ' + err.message, 'error');
    }
};

window.smpShowToast = function(msg) {
    let el = document.getElementById('smp-toast');
    if (!el) {
        el = document.createElement('div');
        el.id = 'smp-toast';
        document.body.appendChild(el);
    }
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(el._timer);
    el._timer = setTimeout(() => el.classList.remove('show'), 2200);
};

window.shareForumThread = function(threadId) {
    const url = `${window.location.origin}${window.location.pathname}?threadId=${encodeURIComponent(threadId)}`;
    if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(url).then(() => smpShowToast('Đã sao chép liên kết')).catch(() => smpShowToast('Không thể sao chép liên kết'));
    } else {
        const ta = document.createElement('textarea');
        ta.value = url;
        document.body.appendChild(ta);
        ta.select();
        try { document.execCommand('copy'); smpShowToast('Đã sao chép liên kết'); } catch (_) { smpShowToast('Không thể sao chép liên kết'); }
        ta.remove();
    }
};

window.focusForumReplyBox = function() {
    const form = document.getElementById('reply-form-container');
    if (form) form.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setTimeout(() => {
        if (window.SMPRichEditor) {
            const ctrl = window.SMPRichEditor.get('reply-content');
            if (ctrl && ctrl.focus) { ctrl.focus(); return; }
        }
        const box = document.getElementById('reply-content');
        if (box) box.focus();
    }, 250);
};

document.addEventListener('click', (e) => {
    if (!e.target.closest('.smp-more-wrap')) {
        document.querySelectorAll('.smp-more-wrap.open').forEach(w => w.classList.remove('open'));
    }
});

// Close modals or exit split-view on Escape
document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    const tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : '';
    if (tag === 'input' || tag === 'textarea' || (e.target && e.target.isContentEditable)) return;
    const historyModal = document.getElementById('history-modal');
    if (historyModal && historyModal.style.display && historyModal.style.display !== 'none') {
        historyModal.style.display = 'none';
        return;
    }
    const workspace = document.querySelector('.forum-workspace');
    const container = document.querySelector('.forum-container');
    if (workspace && workspace.classList.contains('split-active')) {
        workspace.classList.remove('split-active');
        if (container) container.classList.remove('split-active');
        const detailView = document.getElementById('thread-detail-view');
        const listView = document.getElementById('thread-list-view');
        if (detailView) detailView.style.display = 'none';
        if (listView) listView.style.display = 'block';
        currentThreadId = null;
    }
});

function formatRelativeTime(iso) {
    if (!iso) return '';
    const raw = String(iso);
    const d = new Date(raw.endsWith('Z') || raw.includes('+') ? raw : raw + 'Z');
    if (isNaN(d.getTime())) return formatDate(iso);
    const diffSec = Math.max(0, Math.floor((Date.now() - d.getTime()) / 1000));
    if (diffSec < 60) return 'Vừa xong';
    const diffMin = Math.floor(diffSec / 60);
    if (diffMin < 60) return `${diffMin}p`;
    const diffHr = Math.floor(diffMin / 60);
    if (diffHr < 24) return `${diffHr}h`;
    const diffDay = Math.floor(diffHr / 24);
    if (diffDay < 30) return `${diffDay} ngày`;
    return d.toLocaleDateString('vi-VN');
}

// Single-click = quick heart toggle; long-press (320ms, canceled if scrolling) = open 5-reaction picker
(function initReactionLongPress() {
    let timer = null;
    let openedByHold = false;
    let startX = 0, startY = 0;
    const clearHold = () => { if (timer) { clearTimeout(timer); timer = null; } };
    document.addEventListener('pointerdown', (e) => {
        const btn = e.target.closest('.smp-react-trigger');
        if (!btn) return;
        openedByHold = false;
        startX = e.clientX;
        startY = e.clientY;
        const wrap = btn.closest('.smp-react-wrap');
        clearHold();
        timer = setTimeout(() => {
            openedByHold = true;
            document.querySelectorAll('.smp-react-wrap.open').forEach(w => { if (w !== wrap) w.classList.remove('open'); });
            if (wrap) wrap.classList.add('open');
        }, 320);
    });
    document.addEventListener('pointermove', (e) => {
        if (!timer) return;
        if (Math.hypot(e.clientX - startX, e.clientY - startY) > 8) clearHold();
    }, { passive: true });
    document.addEventListener('pointerup', clearHold);
    document.addEventListener('pointercancel', clearHold);
    document.addEventListener('click', (e) => {
        const btn = e.target.closest('.smp-react-trigger');
        if (!btn) {
            if (!e.target.closest('.smp-react-wrap')) {
                document.querySelectorAll('.smp-react-wrap.open').forEach(w => w.classList.remove('open'));
            }
            return;
        }
        if (openedByHold) { openedByHold = false; return; }
        const wrap = btn.closest('.smp-react-wrap');
        const tid = btn.dataset.threadId;
        const rid = btn.dataset.replyId || null;
        if (tid && typeof window.reactForumItem === 'function') {
            window.reactForumItem(tid, rid, 'heart', wrap);
        }
    });
})();
const SMP_REACTION_META = [
    {
        type: 'heart',
        label: 'Tim',
        color: '#e11d48',
        svg: '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path fill="#f43f5e" d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/><path fill="#fda4af" fill-opacity="0.55" d="M7.5 4.8c-1.8 0-3.2 1.2-3.5 2.9 0 .3.2.5.5.4 1.3-.3 2.5-.8 3.5-1.8.3-.3.2-.8-.2-1-.1-.3-.2-.5-.3-.5z"/></svg>'
    },
    {
        type: 'smile',
        label: 'Cười :)',
        color: '#d97706',
        svg: '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#fbbf24"/><circle cx="8.5" cy="9.5" r="1.4" fill="#451a03"/><circle cx="15.5" cy="9.5" r="1.4" fill="#451a03"/><circle cx="6.2" cy="13" r="1.6" fill="#f97316" fill-opacity="0.35"/><circle cx="17.8" cy="13" r="1.6" fill="#f97316" fill-opacity="0.35"/><path d="M8 14c1.1 2.2 2.6 3.2 4 3.2s2.9-1 4-3.2" fill="none" stroke="#451a03" stroke-width="1.8" stroke-linecap="round"/></svg>'
    },
    {
        type: 'haha',
        label: 'Haha',
        color: '#ea580c',
        svg: '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#fbbf24"/><path d="M6.8 9.2l2.6 1.3-2.6 1.3M17.2 9.2l-2.6 1.3 2.6 1.3" fill="none" stroke="#451a03" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><path d="M7.2 13.5h9.6c-.4 3.1-2.4 5-4.8 5s-4.4-1.9-4.8-5z" fill="#7c2d12"/><path d="M8.5 16.7c1-.9 2.2-1.4 3.5-1.4s2.5.5 3.5 1.4c-.9 1.1-2.1 1.8-3.5 1.8s-2.6-.7-3.5-1.8z" fill="#fb7185"/></svg>'
    },
    {
        type: 'wow',
        label: 'Wow',
        color: '#2563eb',
        svg: '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#fbbf24"/><path d="M6.8 7.5c.8-.9 2-1.2 3-.8M17.2 7.5c-.8-.9-2-1.2-3-.8" fill="none" stroke="#451a03" stroke-width="1.6" stroke-linecap="round"/><ellipse cx="8.6" cy="10.2" rx="1.4" ry="1.8" fill="#451a03"/><ellipse cx="15.4" cy="10.2" rx="1.4" ry="1.8" fill="#451a03"/><ellipse cx="12" cy="15.8" rx="2.4" ry="3" fill="#7c2d12"/></svg>'
    },
    {
        type: 'sad',
        label: 'Buồn',
        color: '#4f46e5',
        svg: '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#fbbf24"/><path d="M6.5 9.2c1-.4 2-.9 2.8-1.6M17.5 9.2c-1-.4-2-.9-2.8-1.6" fill="none" stroke="#451a03" stroke-width="1.6" stroke-linecap="round"/><circle cx="8.5" cy="10.8" r="1.35" fill="#451a03"/><circle cx="15.5" cy="10.8" r="1.35" fill="#451a03"/><path d="M8.5 16.8c1-1.6 2.2-2.3 3.5-2.3s2.5.7 3.5 2.3" fill="none" stroke="#451a03" stroke-width="1.8" stroke-linecap="round"/><path d="M16.6 12.6c0 0 2 2.2 2 3.5a2 2 0 1 1-4 0c0-1.3 2-3.5 2-3.5z" fill="#38bdf8"/></svg>'
    }
];

const SMP_HEART_OUTLINE_SVG = '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/></svg>';

function getReactionState(item) {
    const activeType = item && (item.userReaction || (item.likedByMe ? 'heart' : null)) || null;
    const found = activeType ? SMP_REACTION_META.find(m => m.type === activeType) : null;
    const meta = found || { type: null, label: 'Tim', color: 'var(--text-muted)', svg: SMP_HEART_OUTLINE_SVG };
    let total = 0;
    if (item && item.reactions && typeof item.reactions === 'object') {
        total = Object.values(item.reactions).reduce((sum, v) => sum + (Number(v) || 0), 0);
    }
    if (!total && item && typeof item.likeCount === 'number') {
        total = item.likeCount;
    }
    return { activeType, meta, total };
}

window.reactForumItem = async function(threadId, replyId, type, wrapEl) {
    const token = getToken();
    if (!token) { smpNotify('Vui lòng đăng nhập để thả cảm xúc!', 'warn'); return; }
    const endpoint = replyId
        ? `${API_BASE}/api/forum/threads/${encodeURIComponent(threadId)}/replies/${encodeURIComponent(replyId)}/react`
        : `${API_BASE}/api/forum/threads/${encodeURIComponent(threadId)}/react`;
    try {
        const res = await fetch(endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
            body: JSON.stringify({ type })
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.detail || 'Không thể thả cảm xúc');
        if (wrapEl) {
            wrapEl.classList.remove('open');
            wrapEl.querySelectorAll('.smp-reaction-opt').forEach(opt => {
                opt.classList.toggle('active', opt.dataset.type === data.userReaction);
            });
            const trigger = wrapEl.querySelector('.smp-react-trigger');
            if (trigger) {
                const found = data.userReaction ? SMP_REACTION_META.find(m => m.type === data.userReaction) : null;
                const meta = found || { type: null, label: 'Tim', color: 'var(--text-muted)', svg: SMP_HEART_OUTLINE_SVG };
                const total = typeof data.total === 'number'
                    ? data.total
                    : (data.reactions && typeof data.reactions === 'object'
                        ? Object.values(data.reactions).reduce((sum, v) => sum + (Number(v) || 0), 0)
                        : (data.likeCount || 0));
                trigger.innerHTML = total > 0 ? `${meta.svg} <span>${total}</span>` : meta.svg;
                trigger.style.color = data.userReaction ? meta.color : 'var(--text-muted)';
                trigger.style.borderColor = data.userReaction ? meta.color : 'var(--border-light)';
            }
        }
    } catch (err) {
        smpNotify(err.message, 'error');
    }
};
