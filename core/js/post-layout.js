// Áp dụng ngay lập tức trước khi parse/render để triệt tiêu chớp nháy trắng & giật sidebar
(function() {
    var ALL_THEMES = ['dark', 'parchment', 'light', 'oxford', 'midnight', 'botanical', 'espresso', 'monochrome'];
    var s = localStorage.getItem('smp-theme');
    var d = localStorage.getItem('smp-dark-mode');
    var t = (s && ALL_THEMES.indexOf(s) !== -1) ? s : (d !== null ? (d === 'true' ? 'dark' : 'light') : 'parchment');
    if (t !== 'light') {
        document.documentElement.classList.add(t + '-mode');
    }
    if (localStorage.getItem('smp-sidebar-collapsed') === 'true') {
        document.documentElement.classList.add('sidebar-collapsed');
    }
})();

document.addEventListener('DOMContentLoaded', function () {
    // 1. Get configurations from meta tags
    const postIdMeta = document.querySelector('meta[name="post-id"]');
    const catNameMeta = document.querySelector('meta[name="category-name"]');
    const catUrlMeta = document.querySelector('meta[name="category-url"]');
    const subNameMeta = document.querySelector('meta[name="subcategory-name"]');
    const subFilterMeta = document.querySelector('meta[name="subcategory-filter"]');
    
    const postId = postIdMeta ? postIdMeta.getAttribute('content') : document.title.replace(/[^a-zA-Z0-9]/g, '');
    const catName = catNameMeta ? catNameMeta.getAttribute('content') : 'HOME';
    const catUrl = catUrlMeta ? catUrlMeta.getAttribute('content') : '/home.html';
    const subName = subNameMeta ? subNameMeta.getAttribute('content') : '';
    const subFilter = subFilterMeta ? subFilterMeta.getAttribute('content') : '';

    // Lấy tiêu đề bài viết từ thẻ title (hoặc cắt chuỗi nếu có "SMP — ")
    let postTitle = document.title;
    if (postTitle.startsWith('SMP — ')) postTitle = postTitle.replace('SMP — ', '');
    if (postTitle.startsWith('SMP - ')) postTitle = postTitle.replace('SMP - ', '');

    // 2. Lấy nội dung HTML của người dùng
    let contentContainer = document.getElementById('smp-post-content');
    let contentHtml = '';
    
    if (contentContainer) {
        contentHtml = contentContainer.innerHTML;
        contentContainer.remove();
    } else {
        // Fallback: nếu không có div bao bọc, lấy toàn bộ nội dung body ngoại trừ các script
        contentHtml = document.body.innerHTML;
    }

    // 3. Clear body and build the full layout
    document.body.innerHTML = '';
    document.body.style.display = 'none'; // Giấu đi chờ render xong
    var ALL_POST_THEMES = ['dark', 'parchment', 'light', 'oxford', 'midnight', 'botanical', 'espresso', 'monochrome'];
    var sPost = localStorage.getItem('smp-theme');
    var dPost = localStorage.getItem('smp-dark-mode');
    var postTheme = (sPost && ALL_POST_THEMES.indexOf(sPost) !== -1) ? sPost : (dPost !== null ? (dPost === 'true' ? 'dark' : 'light') : 'parchment');
    if (postTheme !== 'light') {
        document.body.classList.add(postTheme + '-mode');
    }
    
    // Thêm các CSS cần thiết nếu chưa có trong thẻ head
    const head = document.head;
    
    // Determine depth to root (where 'core' is)
    let depthPrefix = './';
    const path = window.location.pathname;
    const segments = path.split('/').filter(s => s !== '');
    let depth = 0;
    const pagesIdx = segments.indexOf('pages');
    const postsIdx = segments.indexOf('posts');
    const toolsIdx = segments.indexOf('tools');
    const challengesIdx = segments.indexOf('challenges');
    if (pagesIdx !== -1) {
        depth = segments.length - 1 - pagesIdx;
    } else if (postsIdx !== -1) {
        depth = segments.length - 1 - postsIdx;
    } else if (toolsIdx !== -1) {
        depth = segments.length - 1 - toolsIdx;
    } else if (challengesIdx !== -1) {
        depth = segments.length - 1 - challengesIdx;
    }
    if (depth > 0) {
        depthPrefix = '../'.repeat(depth);
    } else if (segments.length === 0 || segments[segments.length - 1].endsWith('.html') === false) {
        depthPrefix = './';
    } else {
        depthPrefix = './';
    }

    if (!document.querySelector('link[href*="fonts.googleapis.com"]')) {
        const gfPre1 = document.createElement('link');
        gfPre1.rel = 'preconnect';
        gfPre1.href = 'https://fonts.googleapis.com';
        document.head.appendChild(gfPre1);
        const gfLink = document.createElement('link');
        gfLink.rel = 'stylesheet';
        gfLink.href = 'https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,400;0,600;0,700;1,400&family=JetBrains+Mono:wght@400;500;700&display=swap';
        document.head.appendChild(gfLink);
    }

    if (!document.querySelector('link[href*="shared.css"]')) {
        const linkShared = document.createElement('link');
        linkShared.rel = 'stylesheet';
        linkShared.href = depthPrefix + 'core/css/shared.css?v=110';
        head.appendChild(linkShared);
    }
    if (!document.querySelector('link[href*="post.css"]')) {
        const linkPost = document.createElement('link');
        linkPost.rel = 'stylesheet';
        linkPost.href = depthPrefix + 'core/css/post.css?v=47';
        head.appendChild(linkPost);
    }
    if (!document.querySelector('link[href*="smp-template.css"]')) {
        const linkTemplate = document.createElement('link');
        linkTemplate.rel = 'stylesheet';
        linkTemplate.href = depthPrefix + 'core/css/smp-template.css?v=2';
        head.appendChild(linkTemplate);
    }
    if (!document.querySelector('link[href*="smp-rich-editor.css"]')) {
        const linkRichEditor = document.createElement('link');
        linkRichEditor.rel = 'stylesheet';
        linkRichEditor.href = depthPrefix + 'core/css/smp-rich-editor.css?v=8';
        head.appendChild(linkRichEditor);
    }
    if (contentHtml.includes('solution-mailbox') && !document.querySelector('link[href*="mailbox.css"]')) {
        const linkMailbox = document.createElement('link');
        linkMailbox.rel = 'stylesheet';
        linkMailbox.href = depthPrefix + 'core/css/mailbox.css';
        head.appendChild(linkMailbox);
    }
    
    // Cấu hình MathJax
    if (!window.MathJax) {
        window.MathJax = {
            tex: {
                inlineMath: [['$', '$'], ['\\(', '\\)']],
                displayMath: [['$$', '$$'], ['\\[', '\\]']]
            },
            chtml: {
                scale: 1,
                matchFontHeight: false
            },
            options: {
                enableMenu: false
            }
        };
        const scriptMathJax = document.createElement('script');
        scriptMathJax.async = true;
        scriptMathJax.src = 'https://cdn.jsdelivr.net/npm/mathjax@3/es5/tex-mml-chtml.js';
        head.appendChild(scriptMathJax);
    }

    // 4. Dựng Breadcrumb HTML
    let breadcrumbHtml = `<a href="${catUrl}" style="color: inherit; text-decoration: none;" onmouseover="this.style.textDecoration='underline'" onmouseout="this.style.textDecoration='none'">${catName}</a>`;
    if (subName) {
        breadcrumbHtml += ` &nbsp;&gt;&nbsp; <a href="${catUrl}?filter=${subFilter}" style="color: inherit; text-decoration: none;" onmouseover="this.style.textDecoration='underline'" onmouseout="this.style.textDecoration='none'">${subName}</a>`;
    }
    breadcrumbHtml += ` &nbsp;&gt;&nbsp; ${postTitle}`;

    // 5. Build the wrapper HTML
    const FULL_LAYOUT = `
    <button id="exit-focus-btn" onclick="toggleFocusMode()" title="Thoát chế độ tập trung" aria-label="Thoát tập trung">
        Thoát tập trung ✕
    </button>

    <div id="sidebar-placeholder"></div>

    <div class="main-wrapper">
        <div id="topbar-placeholder"></div>

        <main>
            <div class="main-content-layout">

                <aside class="tags-comment-sidebar">
                    <div id="left-sidebar-placeholder"></div>
                </aside>

                <div class="main-articles-body">

                    <div class="exam-meta fade-up" style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px;">
                        <span class="exam-tag">${breadcrumbHtml}</span>
                        <div style="display: inline-flex; align-items: center; gap: 12px;">
                            <span id="post-view-count" title="Lượt xem" style="font-size: 0.82rem; color: var(--text-muted); font-family: 'JetBrains Mono', monospace; display: inline-flex; align-items: center; gap: 4px;"><svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align: middle; display: inline-block; margin-top: -1px;"><path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0z"/><circle cx="12" cy="12" r="3"/></svg>--</span>
                            <button id="focus-mode-btn"
                                onclick="toggleFocusMode()"
                                title="Chế độ đọc tập trung"
                                aria-label="Đọc tập trung">
                                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align: middle;"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>
                            </button>
                            <button id="save-post-btn"
                                onclick="(function(btn){ if(window.toggleSavePost){ const postId = decodeURIComponent(window.location.pathname.split('/').pop().replace('.html','')); const title = document.title.replace(' - SMP','').trim(); toggleSavePost(postId, title, window.location.href, btn); } else { if(window.smpToast) window.smpToast('Vui lòng đăng nhập để lưu bài viết!', 'warn'); else alert('Vui lòng đăng nhập để lưu bài viết!'); } })(this)"
                                title="Lưu bài viết"
                                aria-label="Lưu bài viết">
                                &#x2606;
                            </button>
                            <button id="print-post-btn"
                                onclick="(function(){ var isStandalone = (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true; var isMobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent); if (typeof window.print === 'function' && !isStandalone) { window.print(); } else if (window.smpToast) { window.smpToast(isMobile ? 'Mở trang bằng Safari/Chrome rồi chọn Chia sẻ → In / Lưu PDF.' : 'Trình duyệt này không hỗ trợ in trực tiếp.', 'info'); } })()"
                                title="In bài viết"
                                aria-label="In bài viết"
                                style="background: transparent; border: none; padding: 4px 6px; cursor: pointer; color: var(--text-muted); display: inline-flex; align-items: center; justify-content: center;">
                                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align: middle;"><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><path d="M6 9V3a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v6"/><rect x="6" y="14" width="12" height="8" rx="1"/></svg>
                            </button>
                            <button id="share-post-btn"
                                onclick="(function(){ var u = window.location.href; if(navigator.clipboard && navigator.clipboard.writeText){ navigator.clipboard.writeText(u).then(function(){ if(window.smpToast) window.smpToast('Đã sao chép đường dẫn bài viết!', 'success'); }).catch(function(){}); } })()"
                                title="Sao chép đường dẫn bài viết"
                                aria-label="Chia sẻ bài viết"
                                style="background: transparent; border: none; padding: 4px 6px; cursor: pointer; color: var(--text-muted); display: inline-flex; align-items: center; justify-content: center;">
                                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align: middle;"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/></svg>
                            </button>
                        </div>
                    </div>

                    <div class="exam-paper fade-up">
                        ${contentHtml}
                    </div>
                </div>
            </div>



            <div class="giscus-section-outer fade-up" style="max-width: 900px; margin: 48px auto; padding: 48px 24px 0 24px; border-top: 1px solid var(--border-light);">
                <div id="smp-comments-container"></div>
            </div>


                
            <footer class="site-footer fade-up">
                <div class="footer-divider"></div>
                <div class="footer-bottom">
                    <p>&copy; 2026 <span class="footer-brand">SMP</span> — Secrets of Mathematical Principles. All rights reserved.</p>
                </div>
            </footer>
        </main>
    </div>
    `;

    document.body.innerHTML = FULL_LAYOUT;

    // 5.1. Chuẩn hóa tự động các bài viết cũ sang template chuẩn (smp-template.css)
    (function normalizeSmpAcademicTemplate(paper) {
        if (!paper) return;

        // Chuẩn hóa Section <h2> (bỏ qua .header-box)
        paper.querySelectorAll('h2').forEach(function (h2) {
            if (h2.closest('.header-box') || h2.classList.contains('smp-section-title')) return;
            var st = h2.getAttribute('style') || '';
            if (st.includes('border-bottom') || st.includes('accent-gold') || st.includes('#007bff')) {
                h2.removeAttribute('style');
                h2.classList.add('smp-section-title');
            }
        });

        // Chuẩn hóa Subsection <h3> và Bài toán <h3>
        paper.querySelectorAll('h3').forEach(function (h3) {
            if (
                h3.classList.contains('smp-subsection-title') ||
                h3.classList.contains('smp-problem-header') ||
                h3.querySelector('.smp-problem-badge')
            ) {
                return;
            }
            var txt = (h3.textContent || '').trim();
            var m = txt.match(/^(Bài toán|Bài|Problem|N)\s+(\d+(?:\.\d+)?)\b\.?\s*(.*)$/i);
            if (m) {
                var label = m[1].toLowerCase() === 'bài toán' ? 'Bài' : m[1];
                var badgeText = label + ' ' + m[2];
                var rest = (m[3] || '').trim();
                h3.removeAttribute('style');
                h3.classList.add('smp-problem-header');
                h3.innerHTML = '<span class="smp-problem-badge"></span>' + (rest ? ' ' : '');
                h3.querySelector('.smp-problem-badge').textContent = badgeText;
                if (rest) h3.appendChild(document.createTextNode(rest));
                return;
            }
            var st = h3.getAttribute('style') || '';
            if (st.includes('accent-cyan') || st.includes('accent-gold')) {
                h3.removeAttribute('style');
                h3.classList.add('smp-subsection-title');
            }
        });

        // Chuẩn hóa các box màu cũ (.note-box hoặc div có border-left / background rgba màu mè)
        paper.querySelectorAll('div.note-box, div[style]').forEach(function (div) {
            if (
                div.classList.contains('smp-graybox') ||
                div.classList.contains('smp-longnote') ||
                div.classList.contains('header-box') ||
                div.classList.contains('contact-box') ||
                div.classList.contains('solution-mailbox')
            ) {
                return;
            }
            var st = div.getAttribute('style') || '';
            if (st.includes('display: flex') || st.includes('display:flex')) return;
            var isOldColoredBox =
                div.classList.contains('note-box') ||
                /border-left:\s*[34]px\s+solid\s+(?:var\(--accent-|#007bff)/i.test(st) ||
                /background:\s*rgba\((?:92,\s*225,\s*230|168,\s*85,\s*247|167,\s*139,\s*250|201,\s*169,\s*110|0,\s*123,\s*255)/i.test(st);

            if (!isOldColoredBox) return;

            var txt = (div.textContent || '').trim();
            var isLongNote = /^(Chú ý|Nhận xét|Định hướng|Gợi ý|Lời kết|Lưu ý)\b/i.test(txt);
            div.classList.remove('note-box');
            div.removeAttribute('style');
            div.classList.add(isLongNote ? 'smp-longnote' : 'smp-graybox');

            div.querySelectorAll('b[style], strong[style]').forEach(function (b) {
                b.style.removeProperty('color');
                b.style.removeProperty('font-size');
            });
        });
    })(document.querySelector('.exam-paper'));
    
    // 6. Tải song song toàn bộ script nhưng giữ nguyên thứ tự thực thi (async = false)
    const scriptsToLoad = [
        depthPrefix + "core/js/sidebar-data.js?v=101",
        depthPrefix + "core/js/layout.js?v=121",
        depthPrefix + "core/js/shared.js?v=70",
        ...((!document.querySelector('meta[name="solution-submit"][content="false"]')) ? [depthPrefix + "core/js/challenge-submit.js?v=9"] : []),
        depthPrefix + "core/js/saved.js?v=35",
        depthPrefix + "core/js/smp-rich-editor.js?v=11",
        depthPrefix + "core/js/comment.js?v=41"
    ];

    window.toggleFocusMode = function() {
        const isFocus = document.body.classList.toggle('focus-mode');
        localStorage.setItem('smp-focus-mode', isFocus ? 'true' : 'false');
        const exitBtn = document.getElementById('exit-focus-btn');
        if (exitBtn) {
            exitBtn.classList.remove('focus-btn-hidden');
        }
        if (typeof window.fixMathJaxOverflow === 'function') {
            requestAnimationFrame(window.fixMathJaxOverflow);
        }
    };

    // Check local storage for focus mode
    if (localStorage.getItem('smp-focus-mode') === 'true') {
        document.body.classList.add('focus-mode');
        setTimeout(() => {
            const exitBtn = document.getElementById('exit-focus-btn');
            if (exitBtn) exitBtn.classList.remove('focus-btn-hidden');
        }, 50);
    }

    function loadScriptsParallelInOrder() {
        let remaining = scriptsToLoad.length;
        const onAllLoaded = () => {
            document.body.style.display = '';
            if (window.MathJax && typeof window.MathJax.typesetPromise === 'function') {
                window.MathJax.typesetPromise().then(function() {
                    if (typeof window.fixMathJaxOverflow === 'function') window.fixMathJaxOverflow();
                }).catch(function(e) { console.warn('MathJax:', e); });
            }
        };
        scriptsToLoad.forEach((src) => {
            const script = document.createElement('script');
            script.src = src;
            script.async = false;
            script.onload = script.onerror = () => {
                remaining--;
                if (remaining <= 0) onAllLoaded();
            };
            document.body.appendChild(script);
        });
    }

    loadScriptsParallelInOrder();
});

