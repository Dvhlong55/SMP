(function () {
    const GAS_WEB_APP_URL = 'https://script.google.com/macros/s/AKfycbwdOWHrWq0fSP9gW8UMk-MjH2pWwlipoZHFDDiI6u2Qx7k8NM7bt6Pe5KYylU1CunOqAA/exec';

    function ensureRichEditorLoaded() {
        if (window.SMPRichEditor) return Promise.resolve();
        return new Promise((resolve) => {
            const s = document.createElement('script');
            s.src = '/core/js/smp-rich-editor.js?v=9';
            s.onload = () => resolve();
            s.onerror = () => resolve();
            document.body.appendChild(s);
        });
    }

    function buildSubmitBox(problemTitle, idx) {
        const details = document.createElement('details');
        details.className = 'igo-hint-clean smp-challenge-submit-box';
        const textareaId = `challenge-sol-${idx}`;

        details.innerHTML = `
            <summary class="igo-hint-trigger"><span class="igo-arrow" aria-hidden="true"></span> Gửi lời giải</summary>
            <div class="igo-hint-content">
                <div class="csb-auth-notice" style="display:none; font-family:'JetBrains Mono',monospace; font-size:0.84rem; opacity:0.8;">
                    Bạn cần <a href="/profile" style="color:var(--accent-cyan); text-decoration:underline;">đăng nhập</a> để gửi lời giải.
                </div>
                <form class="csb-form" style="display:none; position:relative;">
                    <textarea id="${textareaId}" rows="4" placeholder="Viết lời giải... (gõ / để mở menu, bôi đen để định dạng)"></textarea>
                    <div style="display:flex; justify-content:space-between; align-items:center; gap:10px; margin-top:8px;">
                        <div style="display:flex; align-items:center; gap:8px;">
                            <label class="csb-attach-btn" title="Đính kèm ảnh / PDF" aria-label="Đính kèm ảnh / PDF" style="position:relative; display:inline-flex; align-items:center; justify-content:center; padding:7px 9px; border-radius:8px; border:1px solid var(--border-light, rgba(128,128,128,0.3)); background:transparent; color:var(--text-muted, inherit); cursor:pointer;">
                                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48"/></svg>
                                <input type="file" class="csb-file-input" accept="image/*,.pdf" multiple style="position:absolute; inset:0; opacity:0; cursor:pointer;">
                            </label>
                            <span class="csb-file-names" style="font-family:'JetBrains Mono',monospace; font-size:0.74rem; color:var(--accent-cyan);"></span>
                        </div>
                        <div style="display:flex; align-items:center; gap:10px;">
                            <span class="csb-status" style="font-family:'JetBrains Mono',monospace; font-size:0.78rem; color:var(--accent-cyan);"></span>
                            <button type="submit" class="csb-send-btn" title="Gửi lời giải" aria-label="Gửi lời giải" style="display:inline-flex; align-items:center; justify-content:center; padding:8px 10px; border-radius:8px; background:var(--accent-cyan); color:#fff; border:none; cursor:pointer;">
                                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.536 21.686a.5.5 0 0 0 .937-.024l6.5-19a.496.496 0 0 0-.635-.635l-19 6.5a.5.5 0 0 0-.024.937l7.93 3.18a2 2 0 0 1 1.112 1.11z"/><path d="m21.854 2.147-10.94 10.939"/></svg>
                            </button>
                        </div>
                    </div>
                </form>
            </div>
        `;

        let attached = false;
        details.addEventListener('toggle', async () => {
            if (!details.open) return;
            const token = localStorage.getItem('smp_access_token');
            const notice = details.querySelector('.csb-auth-notice');
            const form = details.querySelector('.csb-form');
            if (!token) {
                notice.style.display = 'block';
                form.style.display = 'none';
                return;
            }
            notice.style.display = 'none';
            form.style.display = 'block';
            if (!attached) {
                attached = true;
                await ensureRichEditorLoaded();
                if (window.SMPRichEditor) {
                    window.SMPRichEditor.attach(textareaId, {
                        minHeight: 110,
                        placeholder: 'Viết lời giải... (gõ / để mở menu, bôi đen để định dạng)'
                    });
                }
            }
        });

        const form = details.querySelector('.csb-form');
        const fileInput = details.querySelector('.csb-file-input');
        const fileNamesEl = details.querySelector('.csb-file-names');
        if (fileInput && fileNamesEl) {
            fileInput.addEventListener('change', () => {
                const files = Array.from(fileInput.files || []);
                fileNamesEl.textContent = files.length ? files.map(f => f.name).join(', ') : '';
            });
        }

        function readB64(file) {
            return new Promise((resolve, reject) => {
                const r = new FileReader();
                r.onload = () => resolve({ name: file.name, mimeType: file.type || 'application/octet-stream', data: String(r.result).split(',')[1] || '' });
                r.onerror = reject;
                r.readAsDataURL(file);
            });
        }

        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            const content = (window.SMPRichEditor ? window.SMPRichEditor.getValue(textareaId) : document.getElementById(textareaId).value).trim();
            const files = Array.from((fileInput && fileInput.files) || []);
            if (!content && files.length === 0) {
                if (window.smpToast) window.smpToast('Vui lòng nhập lời giải hoặc đính kèm file trước khi gửi.', 'warn'); else alert('Vui lòng nhập lời giải hoặc đính kèm file trước khi gửi.');
                return;
            }
            const btn = form.querySelector('.csb-send-btn');
            const statusEl = form.querySelector('.csb-status');
            btn.disabled = true;
            statusEl.textContent = 'Đang gửi...';

            const authorName = localStorage.getItem('smp_username') || 'Thành viên SMP';
            const fetchedEmail = window.getSMPUserEmail ? await window.getSMPUserEmail() : '';
            const authorContact = fetchedEmail || localStorage.getItem('smp_user_email') || localStorage.getItem('smp_email') || authorName;
            const challengeTitle = document.title || 'Thách Thức SMP';

            try {
                const filesData = await Promise.all(files.map(readB64));
                await fetch(GAS_WEB_APP_URL, {
                    method: 'POST',
                    mode: 'no-cors',
                    body: JSON.stringify({
                        type: 'loi_giai',
                        name: authorName,
                        contact: authorContact,
                        problem: `[${challengeTitle}] — ${problemTitle}`,
                        content: content || '(Đính kèm file)',
                        files: filesData
                    })
                });
                statusEl.textContent = '✓ Đã gửi lời giải về Ban biên tập!';
                if (window.SMPRichEditor) window.SMPRichEditor.setValue(textareaId, '');
                else document.getElementById(textareaId).value = '';
                if (fileInput) fileInput.value = '';
                if (fileNamesEl) fileNamesEl.textContent = '';
            } catch (err) {
                statusEl.textContent = '';
                if (window.smpToast) window.smpToast('Lỗi kết nối khi gửi lời giải!', 'error'); else alert('Lỗi kết nối khi gửi lời giải!');
            } finally {
                btn.disabled = false;
            }
        });

        return details;
    }

    function hasHintOrSolution(startEl, stopEl) {
        let cur = startEl.nextElementSibling;
        while (cur && cur !== stopEl) {
            if (cur.tagName === 'DETAILS' && !cur.classList.contains('csb-details')) return true;
            if (cur.querySelector && cur.querySelector('details:not(.csb-details), .smp-hint-box, .hint-box, .solution-box, .igo-hint-trigger')) return true;
            const txt = (cur.textContent || '').trim();
            if (/^(lời giải|gợi ý|hướng dẫn giải|đáp án)(\s*[:.\-–—]|$)/i.test(txt)) return true;
            const firstBold = cur.querySelector && cur.querySelector(':scope > b, :scope > strong');
            if (firstBold && /^(lời giải|gợi ý|hướng dẫn giải|đáp án|chứng minh)\s*[:.\-–—]?$/i.test(firstBold.textContent.trim())) return true;
            cur = cur.nextElementSibling;
        }
        return false;
    }

    function initChallengeSubmitBoxes() {
        if (!document.getElementById('csb-hide-ve-img-style')) {
            const st = document.createElement('style');
            st.id = 'csb-hide-ve-img-style';
            st.textContent = '.smp-challenge-submit-box .smp-ve-img-btn { display: none !important; } .smp-challenge-submit-box .smp-ve-host .cm-scroller { padding-right: 12px !important; }';
            document.head.appendChild(st);
        }
        const paper = document.querySelector('.exam-paper');
        if (!paper || paper.dataset.csbInit === '1') return;
        const headers = Array.from(paper.querySelectorAll('h3')).filter(h3 =>
            h3.classList.contains('smp-problem-header') ||
            /^(bài|câu|problem)\s*\d+/i.test(h3.textContent.trim())
        );
        if (headers.length === 0) return;
        paper.dataset.csbInit = '1';

        const examEnd = paper.querySelector('.exam-end');
        headers.forEach((h3, i) => {
            const stopEl = (i + 1 < headers.length) ? headers[i + 1] : ((examEnd && examEnd.parentNode === paper) ? examEnd : null);
            if (hasHintOrSolution(h3, stopEl)) return;

            const box = buildSubmitBox(h3.textContent.trim() || `Bài ${i + 1}`, i + 1);
            if (stopEl && stopEl.parentNode) {
                stopEl.parentNode.insertBefore(box, stopEl);
            } else {
                paper.appendChild(box);
            }
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => setTimeout(initChallengeSubmitBoxes, 150));
    } else {
        setTimeout(initChallengeSubmitBoxes, 150);
    }
    document.addEventListener('astro:page-load', () => setTimeout(initChallengeSubmitBoxes, 150));
})();
