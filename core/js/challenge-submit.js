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
                    Bạn cần <a href="#" onclick="if(window.openAuthModal) window.openAuthModal('login'); return false;" style="color:var(--accent-cyan); text-decoration:underline;">đăng nhập</a> để gửi lời giải.
                </div>
                <form class="csb-form" style="display:none; position:relative;">
                    <textarea id="${textareaId}" rows="4" placeholder="Viết lời giải... (gõ / để mở menu, bôi đen để định dạng)"></textarea>
                    <div class="csb-link-row" style="display:none; margin-top:8px;">
                        <input type="url" class="csb-link-input" placeholder="Dán link lời giải (Google Drive, ảnh, PDF)..." style="width:100%; box-sizing:border-box; padding:7px 10px; border-radius:6px; border:1px solid var(--border-light, rgba(128,128,128,0.3)); background:transparent; color:inherit; font-family:'JetBrains Mono',monospace; font-size:0.78rem; outline:none;">
                    </div>
                    <div style="display:flex; justify-content:space-between; align-items:center; gap:10px; margin-top:8px;">
                        <button type="button" class="csb-link-btn" title="Đính kèm link" aria-label="Đính kèm link" style="display:inline-flex; align-items:center; justify-content:center; padding:7px 9px; border-radius:8px; border:1px solid var(--border-light, rgba(128,128,128,0.3)); background:transparent; color:var(--text-muted, inherit); cursor:pointer;">
                            <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>
                        </button>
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
        const linkBtn = details.querySelector('.csb-link-btn');
        const linkRow = details.querySelector('.csb-link-row');
        const linkInput = details.querySelector('.csb-link-input');
        if (linkBtn && linkRow) {
            linkBtn.addEventListener('click', () => {
                const show = linkRow.style.display === 'none';
                linkRow.style.display = show ? 'block' : 'none';
                if (show && linkInput) linkInput.focus();
            });
        }

        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            const content = (window.SMPRichEditor ? window.SMPRichEditor.getValue(textareaId) : document.getElementById(textareaId).value).trim();
            const linkVal = linkInput ? linkInput.value.trim() : '';
            if (!content && !linkVal) {
                alert('Vui lòng nhập lời giải hoặc đính kèm link trước khi gửi.');
                return;
            }
            const finalSolution = linkVal ? `${content}\n\n[Link đính kèm]: ${linkVal}`.trim() : content;
            const btn = form.querySelector('.csb-send-btn');
            const statusEl = form.querySelector('.csb-status');
            btn.disabled = true;
            statusEl.textContent = 'Đang gửi...';

            const authorName = localStorage.getItem('smp_username') || 'Thành viên SMP';
            const authorContact = localStorage.getItem('smp_user_email') || localStorage.getItem('smp_email') || authorName;
            const challengeTitle = document.title || 'Thách Thức SMP';

            try {
                await fetch(GAS_WEB_APP_URL, {
                    method: 'POST',
                    mode: 'no-cors',
                    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
                    body: JSON.stringify({
                        type: 'challenge_solution',
                        authorName,
                        authorContact,
                        problemTopic: challengeTitle,
                        problemSource: problemTitle,
                        difficulty: 'Thách Thức',
                        statement: `[${challengeTitle}] — ${problemTitle}`,
                        solution: finalSolution,
                        attachments: []
                    })
                });
                statusEl.textContent = '✓ Đã gửi lời giải về Ban biên tập!';
                if (window.SMPRichEditor) window.SMPRichEditor.setValue(textareaId, '');
                else document.getElementById(textareaId).value = '';
                if (linkInput) linkInput.value = '';
                if (linkRow) linkRow.style.display = 'none';
            } catch (err) {
                statusEl.textContent = '';
                alert('Lỗi kết nối khi gửi lời giải!');
            } finally {
                btn.disabled = false;
            }
        });

        return details;
    }

    function initChallengeSubmitBoxes() {
        const paper = document.querySelector('.exam-paper');
        if (!paper || paper.dataset.csbInit === '1') return;
        const headers = Array.from(paper.querySelectorAll('h3'));
        if (headers.length === 0) return;
        paper.dataset.csbInit = '1';

        headers.forEach((h3, i) => {
            const box = buildSubmitBox(h3.textContent.trim() || `Bài ${i + 1}`, i + 1);
            if (i + 1 < headers.length) {
                headers[i + 1].parentNode.insertBefore(box, headers[i + 1]);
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
})();
