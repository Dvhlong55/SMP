// --- CONFIGURATION ---
var COMMENT_API_BASE = window.COMMENT_API_BASE || 'https://smp-backend-kcwn.onrender.com';

function initSmpComments() {
    // Tự động khởi tạo section bình luận nếu có thẻ <main>
    const mainEl = document.querySelector('main');
    if (!mainEl) return;

    // Lấy postId từ tên file html hiện tại (giải mã URI để đồng bộ tiếng Việt có dấu)
    const path = decodeURIComponent(window.location.pathname);
    const postId = path.split('/').pop().replace('.html', '') || 'homepage';
    
    // Tìm container Giscus hoặc smp có sẵn để thay thế
    let commentSection = document.getElementById('giscus-container') || document.getElementById('smp-comments-container') || document.getElementById('smp-comments-wrapper');
    
    if (!commentSection) {
        // Tạo container mới nếu không tìm thấy
        commentSection = document.createElement('section');
        commentSection.id = 'smp-comments-wrapper';
        commentSection.className = 'fade-up';
        commentSection.style.marginTop = '40px';
        
        // Chèn section bình luận trước footer nếu có, hoặc ở cuối thẻ main
        const footer = mainEl.querySelector('.site-footer');
        if (footer) {
            mainEl.insertBefore(commentSection, footer);
        } else {
            mainEl.appendChild(commentSection);
        }
    } else {
        // Đổi ID thành smp-comments-wrapper và làm sạch container cũ
        commentSection.id = 'smp-comments-wrapper';
        commentSection.innerHTML = '';
    }
    
    // Inject CSS styling cho comment
    const css = `
        .comments-container {
            background: var(--card-bg);
            border: 1px solid var(--border-light);
            border-radius: 8px;
            padding: 32px;
            margin-bottom: 36px;
        }
        .comments-header {
            font-family: 'Playfair Display', serif;
            font-size: 1.5rem;
            margin-bottom: 24px;
            color: var(--text-dark);
            border-bottom: 1px solid var(--border-light);
            padding-bottom: 12px;
            display: flex;
            justify-content: space-between;
            align-items: center;
        }
        .comments-list {
            display: flex;
            flex-direction: column;
            gap: 16px;
            margin-bottom: 24px;
            max-height: 500px;
            overflow-y: auto;
            padding-right: 8px;
        }
        .comment-item {
            padding: 16px;
            background: rgba(255, 255, 255, 0.02);
            border: 1px solid var(--border-light);
            border-radius: 6px;
            position: relative;
            transition: border-color 0.2s;
        }
        body:not(.dark-mode) .comment-item {
            background: rgba(0, 0, 0, 0.01);
        }
        .comment-item:hover {
            border-color: var(--accent-cyan);
        }
        .comment-meta {
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-bottom: 8px;
            font-size: 0.8rem;
        }
        .comment-author {
            color: var(--accent-gold);
            font-weight: 600;
        }
        .comment-date {
            color: var(--text-muted);
        }
        .comment-content {
            font-family: "Times New Roman", Times, serif;
            font-size: 1.04rem;
            line-height: 1.8;
            color: var(--text-dark);
            white-space: pre-line;
            word-break: break-word;
            max-width: 100%;
            overflow-x: auto;
            overflow-y: hidden;
            padding-bottom: 5px;
        }
        .comment-content::-webkit-scrollbar {
            height: 4px;
        }
        .comment-content::-webkit-scrollbar-track {
            background: rgba(0,0,0,0.05);
        }
        .comment-content::-webkit-scrollbar-thumb {
            background: rgba(92, 225, 230, 0.6);
            border-radius: 4px;
        }
        body.dark-mode .comment-content::-webkit-scrollbar-track {
            background: rgba(255,255,255,0.05);
        }
        .comment-delete {
            background: none;
            border: none;
            color: #e74c3c;
            cursor: pointer;
            font-size: 0.75rem;
            font-family: 'JetBrains Mono', monospace;
            padding: 2px 6px;
            border-radius: 4px;
            border: 1px solid transparent;
            transition: all 0.2s;
        }
        .comment-delete:hover {
            border-color: #e74c3c;
            background: rgba(231, 76, 60, 0.1);
        }
        .comment-form-title {
            font-family: 'Playfair Display', serif;
            font-size: 1.2rem;
            margin-bottom: 16px;
            color: var(--text-dark);
        }
        .comment-form textarea {
            width: 100%;
            height: 100px;
            padding: 12px;
            background: rgba(255, 255, 255, 0.03);
            border: 1px solid var(--border-light);
            border-radius: 6px;
            color: var(--text-dark);
            font-family: 'JetBrains Mono', monospace;
            font-size: 0.9rem;
            resize: vertical;
            margin-bottom: 12px;
            transition: border-color 0.3s;
        }
        body:not(.dark-mode) .comment-form textarea {
            background: rgba(0, 0, 0, 0.01);
        }
        .comment-form textarea:focus {
            outline: none;
            border-color: var(--accent-cyan);
        }
        .comment-submit-btn {
            background: var(--accent-cyan);
            color: #fff;
            width: 38px;
            height: 38px;
            padding: 0;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            border-radius: 999px;
            border: none;
            cursor: pointer;
            transition: all 0.25s ease;
        }
        body.dark-mode .comment-submit-btn {
            color: #111;
        }
        .comment-submit-btn:hover {
            background: var(--accent-gold);
            transform: translateY(-1px);
        }
        .comment-submit-btn:disabled {
            opacity: 0.65;
            cursor: default;
            transform: none;
        }
        @media (max-width: 768px) {
            .comments-container {
                padding: 18px 14px;
                margin-bottom: 76px;
            }
            .comment-submit-btn {
                width: 44px;
                height: 44px;
                touch-action: manipulation;
            }
        }
        .comment-login-promo {
            text-align: center;
            padding: 24px;
            border: 1px dashed var(--border-light);
            border-radius: 6px;
            background: rgba(255, 255, 255, 0.01);
            color: var(--text-muted);
            font-size: 0.9rem;
        }
        .comment-login-promo a {
            color: var(--accent-cyan);
            font-weight: 600;
            text-decoration: underline;
        }
        .comment-login-promo a:hover {
            color: var(--accent-gold);
        }
        .comment-error-msg {
            color: #e74c3c;
            font-size: 0.8rem;
            margin-bottom: 8px;
            display: none;
        }
        .comment-like-btn {
            background: none;
            border: 1px solid var(--border-light);
            color: var(--text-muted);
            padding: 3px 8px;
            border-radius: 4px;
            cursor: pointer;
            font-size: 0.72rem;
            transition: all 0.2s;
            display: inline-flex;
            align-items: center;
            gap: 4px;
            margin-left: 12px;
            vertical-align: middle;
        }
        .comment-like-btn:hover {
            border-color: #e74c3c;
            color: #e74c3c;
            background: rgba(231, 76, 60, 0.05);
        }
        .comment-reply-btn {
            background: none;
            border: 1px solid var(--border-light);
            color: var(--text-muted);
            padding: 3px 8px;
            border-radius: 4px;
            cursor: pointer;
            font-size: 0.72rem;
            transition: all 0.2s;
            display: inline-flex;
            align-items: center;
            gap: 4px;
            margin-left: 8px;
            vertical-align: middle;
        }
        .comment-reply-btn:hover {
            border-color: var(--accent-cyan);
            color: var(--accent-cyan);
            background: rgba(92, 225, 230, 0.05);
        }
        .latex-preview-toggle {
            background: none; border: none; cursor: pointer;
            font-size: 0.72rem; font-family: 'JetBrains Mono', monospace;
            color: var(--accent-cyan); padding: 4px 0; margin-top: 6px; display: block;
            opacity: 0.75; transition: opacity 0.2s;
        }
        .latex-preview-toggle:hover { opacity: 1; }
        .latex-preview-box {
            display: none; margin-top: 8px; background: rgba(92,225,230,0.04);
            border: 1px solid rgba(92,225,230,0.15); border-radius: 8px;
            padding: 14px 18px; line-height: 1.85; color: var(--text-dark); min-height: 50px;
            max-width: 100%; overflow-x: auto; overflow-y: hidden;
        }
        .latex-preview-box.active { display: block; }
    `;
    const styleEl = document.createElement('style');
    styleEl.textContent = css;
    document.head.appendChild(styleEl);

    // Bắt đầu load bình luận
    loadComments(postId, commentSection);
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initSmpComments);
} else {
    initSmpComments();
}

// Load comments from API
async function loadComments(postId, container) {
    container.innerHTML = `
        <div class="comments-container">
            <h3 class="comments-title">Bình Luận</h3>
            <div style="text-align: center; padding: 20px; color: var(--text-muted);">Đang tải bình luận...</div>
        </div>
    `;
    
    try {
        const viewerId = (window.getUserId && window.getUserId()) || '';
        const response = await fetch(`${COMMENT_API_BASE}/api/comments/post/${postId}?viewer_id=${encodeURIComponent(viewerId)}`);
        if (!response.ok) throw new Error('Không thể tải bình luận');
        const comments = await response.json();
        
        renderCommentsSection(postId, comments, container);
    } catch (e) {
        container.innerHTML = `
            <div class="comments-container">
                <h3 class="comments-title">Bình Luận</h3>
                <div style="text-align: center; padding: 20px; color: #e74c3c;">
                    <div style="margin-bottom: 10px;">Không thể kết nối đến máy chủ bình luận (máy chủ có thể đang khởi động lại).</div>
                    <button type="button" class="comment-retry-btn" style="padding: 6px 14px; border-radius: 6px; border: 1px solid var(--border-light); background: transparent; color: var(--text-main); cursor: pointer;">↻ Thử lại</button>
                </div>
            </div>
        `;
        const retryBtn = container.querySelector('.comment-retry-btn');
        if (retryBtn) retryBtn.addEventListener('click', () => loadComments(postId, container));
    }
}

// Render comments and form
function renderCommentsSection(postId, comments, container) {
    const currentUsername = localStorage.getItem('smp_username');
    const token = localStorage.getItem('smp_access_token');
    
    let commentsListHTML = '';
    
    if (comments.length === 0) {
        commentsListHTML = `<div style="text-align: center; padding: 30px 0; color: var(--text-muted); font-style: italic;">Chưa có bình luận nào. Hãy là người đầu tiên!</div>`;
    } else {
        comments.forEach(comment => {
            // Check if user is the author of this comment or is SMP to display Delete button
            const isAuthor = currentUsername && (comment.username === currentUsername || currentUsername.toUpperCase() === 'SMP');
            const deleteBtn = isAuthor ? `<button class="comment-delete" onclick="handleDeleteComment('${comment.id}', '${postId}')">Xóa</button>` : '';
            
            // Format time
            let dateStr = comment.createdAt;
            if (dateStr && !dateStr.endsWith('Z')) dateStr += 'Z';
            const date = new Date(dateStr);
            const timeStr = date.toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', year: 'numeric' });

            // Like button logic
            const isCommentAuthor = currentUsername && comment.username === currentUsername;
            let likeBtn = '';
            if (token) {
                if (isCommentAuthor) {
                    likeBtn = comment.likeCount > 0 ? `<span style="font-size:0.75rem; color:#e74c3c; margin-left: 12px; vertical-align: middle;">♥ ${comment.likeCount}</span>` : '';
                } else {
                    likeBtn = `
                        <button class="comment-like-btn" id="like-comment-${comment.id}" onclick="handleLikeComment('${comment.id}', '${postId}', this)"
                            style="border-color: ${comment.likedByMe ? '#e74c3c' : 'var(--border-light)'}; color: ${comment.likedByMe ? '#e74c3c' : 'var(--text-muted)'};">
                            ${comment.likedByMe ? '♥' : '♡'} <span>${comment.likeCount || 0}</span>
                        </button>
                    `;
                }
            } else {
                likeBtn = comment.likeCount > 0 ? `<span style="font-size:0.75rem; color:#e74c3c; margin-left: 12px; vertical-align: middle;">♥ ${comment.likeCount}</span>` : '';
            }

            // Reply button logic
            let replyBtn = '';
            if (token && !isCommentAuthor) {
                replyBtn = `
                    <button class="comment-reply-btn" data-author="${escapeHTML(comment.username)}" onclick="replyToCommentAuthor(this.dataset.author)">
                        ↳ Trả lời
                    </button>
                `;
            }

            const isAdminUser = !!(currentUsername && currentUsername.toUpperCase() === 'SMP');
            const approvedBadge = comment.isApproved
                ? `<span style="margin-left:8px; padding:2px 8px; border-radius:99px; font-size:0.72rem; font-weight:600; background:rgba(46,204,113,0.16); color:#2ecc71; border:1px solid rgba(46,204,113,0.35);">✓ Đã duyệt${comment.approvedPoints ? ` (+${comment.approvedPoints}đ)` : ''}</span>`
                : '';
            const approveBtn = ''; // Temporarily hidden per owner request

            commentsListHTML += `
                <div class="comment-item" ${comment.isApproved ? 'style="border-left:3px solid #2ecc71; padding-left:10px;"' : ''}>
                    <div class="comment-meta">
                        <div>
                            <a class="comment-author" href="/pages/user.html?u=${encodeURIComponent(comment.username || '')}" style="color:inherit;text-decoration:none;" onmouseover="this.style.textDecoration='underline'" onmouseout="this.style.textDecoration='none'">${escapeHTML(comment.username)}</a>
                            <span class="comment-date" style="margin-left: 8px;">(${timeStr})</span>
                            ${approvedBadge}
                            ${likeBtn}
                            ${replyBtn}
                            ${approveBtn}
                        </div>
                        ${deleteBtn}
                    </div>
                    <div class="comment-content">${renderLatexText(comment.content)}</div>
                </div>
            `;
        });
    }
    
    let formHTML = '';
    if (token) {
        formHTML = `
            <h4 class="comment-form-title">Để lại bình luận</h4>
            <div class="comment-error-msg" id="comment-form-error"></div>
            <form class="comment-form" onsubmit="handleSubmitComment(event, '${postId}')">
                <textarea id="comment-textarea" placeholder="Nhập bình luận của bạn... (gõ / để mở menu, bôi đen để định dạng)"></textarea>
                <div style="display: flex; justify-content: flex-end; align-items: center; margin-top: 10px;">
                    <button type="submit" class="comment-submit-btn" title="Gửi bình luận" aria-label="Gửi bình luận"><svg xmlns="http://www.w3.org/2000/svg" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.536 21.686a.5.5 0 0 0 .937-.024l6.5-19a.496.496 0 0 0-.635-.635l-19 6.5a.5.5 0 0 0-.024.937l7.93 3.18a2 2 0 0 1 1.112 1.11z"/><path d="m21.854 2.147-10.94 10.939"/></svg></button>
                </div>
            </form>
        `;
    } else {
        formHTML = `
            <div class="comment-login-promo">
                Bạn cần <a href="#" onclick="if(window.openAuthModal) window.openAuthModal('login'); return false;">Đăng nhập</a> để tham gia thảo luận và bình luận bài viết này.
            </div>
        `;
    }
    
    container.innerHTML = `
        <div class="comments-container">
            <h3 class="comments-header">
                Bình Luận <span>(${comments.length})</span>
            </h3>
            <div class="comments-list">
                ${commentsListHTML}
            </div>
            <div class="comment-form-container">
                ${formHTML}
            </div>
        </div>
    `;
    if (window.SMPRichEditor && document.getElementById('comment-textarea')) {
        window.SMPRichEditor.attach('comment-textarea', {
            minHeight: 96,
            placeholder: 'Nhập bình luận của bạn... (gõ / để mở menu, bôi đen để định dạng)'
        });
    }
    if (window.MathJax && window.MathJax.typesetClear && window.MathJax.typesetPromise) {
        try {
            window.MathJax.typesetClear([container]);
            window.MathJax.typesetPromise([container]).then(() => {
                if (typeof window.fixMathJaxOverflow === 'function') {
                    requestAnimationFrame(window.fixMathJaxOverflow);
                }
            }).catch(() => {});
        } catch (e) {
            console.error("MathJax comment rendering error:", e);
        }
    } else if (typeof window.fixMathJaxOverflow === 'function') {
        requestAnimationFrame(window.fixMathJaxOverflow);
    }
}

// Handle submit new comment
async function handleSubmitComment(event, postId) {
    event.preventDefault();
    const textarea = document.getElementById('comment-textarea');
    const errorMsg = document.getElementById('comment-form-error');
    const submitBtn = event.target.querySelector('.comment-submit-btn');
    
    const content = (window.SMPRichEditor ? window.SMPRichEditor.getValue('comment-textarea') : (textarea ? textarea.value : '')).trim();
    if (!content) {
        if (errorMsg) {
            errorMsg.innerText = 'Vui lòng nhập nội dung bình luận.';
            errorMsg.style.display = 'block';
        }
        return;
    }
    
    const token = localStorage.getItem('smp_access_token');
    if (!token) return;
    
    // Disable form submission state
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="animation: spin360 1s linear infinite;"><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg>';
    if (errorMsg) errorMsg.style.display = 'none';
    
    try {
        const response = await fetch(`${COMMENT_API_BASE}/api/comments`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ postId, content })
        });
        
        const data = await response.json();
        
        if (!response.ok) {
            throw new Error(data.detail || 'Không thể gửi bình luận.');
        }
        
        // Success: reload comments
        const wrapper = document.getElementById('smp-comments-wrapper') || document.getElementById('smp-comments-container') || document.getElementById('giscus-container');
        await loadComments(postId, wrapper);
        
    } catch (err) {
        if (errorMsg) {
            errorMsg.innerText = err.message;
            errorMsg.style.display = 'block';
        }
    } finally {
        submitBtn.disabled = false;
        submitBtn.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.536 21.686a.5.5 0 0 0 .937-.024l6.5-19a.496.496 0 0 0-.635-.635l-19 6.5a.5.5 0 0 0-.024.937l7.93 3.18a2 2 0 0 1 1.112 1.11z"/><path d="m21.854 2.147-10.94 10.939"/></svg>';
    }
}

// Handle delete comment
async function handleDeleteComment(commentId, postId) {
    if (window.smpConfirm ? !(await window.smpConfirm('Xóa bình luận', 'Bạn có chắc chắn muốn xóa bình luận này?')) : !confirm('Bạn có chắc chắn muốn xóa bình luận này?')) return;
    
    const token = localStorage.getItem('smp_access_token');
    if (!token) return;
    
    try {
        const response = await fetch(`${COMMENT_API_BASE}/api/comments/${commentId}`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        
        const data = await response.json();
        
        if (!response.ok) {
            throw new Error(data.detail || 'Không thể xóa bình luận.');
        }
        
        // Reload comments
        const wrapper = document.getElementById('smp-comments-wrapper') || document.getElementById('smp-comments-container') || document.getElementById('giscus-container');
        await loadComments(postId, wrapper);
    } catch (err) {
        if (window.smpToast) window.smpToast(err.message, 'error'); else alert(err.message);
    }
}

// Helper to escape HTML tags to prevent XSS
function escapeHTML(str) {
    if (!str) return '';
    return str.replace(/[&<>'"]/g, 
        tag => ({
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            "'": '&#39;',
            '"': '&quot;'
        }[tag] || tag)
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

function smpLinkifyCommentHtml(html) {
    return String(html || '').split(/(<[^>]+>)/g).map(part => {
        if (part.startsWith('<')) return part;
        return part.replace(/(https?:\/\/[^\s<>"')]+)/gi, (url) => {
            const clean = url.replace(/[.,;:!?]+$/, '');
            const tail = url.slice(clean.length);
            return `<a href="${clean}" target="_blank" rel="noopener noreferrer" style="color: var(--accent-cyan); text-decoration: underline; word-break: break-all;">${clean}</a>${tail}`;
        });
    }).join('');
}

function renderLatexText(text) {
    if (!text) return '';
    let html;
    if (window.SMPRichRenderer) {
        html = window.SMPRichRenderer.render(text);
    } else {
        html = parseLatexTextCommands(escapeHTML(text));
    }
    html = html.replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/gi, (m, label, url) => {
        return `<a href="${url}" target="_blank" rel="noopener noreferrer" style="color: var(--accent-cyan); text-decoration: underline;">${label}</a>`;
    });
    return smpLinkifyCommentHtml(html);
}

// Handle like comment
async function handleLikeComment(commentId, postId, btn) {
    const token = localStorage.getItem('smp_access_token');
    if (!token) return;
    
    btn.disabled = true;
    
    try {
        const response = await fetch(`${COMMENT_API_BASE}/api/comments/${commentId}/like`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        
        const data = await response.json();
        
        if (!response.ok) {
            throw new Error(data.detail || 'Không thể tim bình luận.');
        }
        
        const span = btn.querySelector('span');
        if (data.liked) {
            btn.style.borderColor = '#e74c3c';
            btn.style.color = '#e74c3c';
            btn.innerHTML = `♥ <span>${data.likeCount}</span>`;
        } else {
            btn.style.borderColor = 'var(--border-light)';
            btn.style.color = 'var(--text-muted)';
            btn.innerHTML = `♡ <span>${data.likeCount}</span>`;
        }
    } catch (err) {
        if (window.smpToast) window.smpToast(err.message, 'error'); else alert(err.message);
    } finally {
        btn.disabled = false;
    }
}

window.handleLikeComment = handleLikeComment;

// Handle reply to author
function replyToCommentAuthor(username) {
    const textarea = document.getElementById('comment-textarea');
    if (!textarea) return;

    const currentVal = window.SMPRichEditor ? window.SMPRichEditor.getValue('comment-textarea') : textarea.value;
    const nextVal = currentVal + (currentVal ? ' ' : '') + '@' + username + ' ';
    if (window.SMPRichEditor) {
        window.SMPRichEditor.setValue('comment-textarea', nextVal);
        const ctrl = window.SMPRichEditor.get('comment-textarea');
        if (ctrl && ctrl.focus) ctrl.focus();
    } else {
        textarea.value = nextVal;
        textarea.focus();
    }
}

window.replyToCommentAuthor = replyToCommentAuthor;

function toggleCommentPreview(textareaId, previewId) {
    const box = document.getElementById(previewId);
    const src = document.getElementById(textareaId);
    if (!src || !box) return;
    if (box.classList.contains('active')) {
        box.classList.remove('active');
        return;
    }
    box.classList.add('active');
    const renderBox = () => {
        const text = src.value.trim();
        if (!text) {
            box.innerHTML = '<span style="opacity:0.4;font-style:italic;font-size:0.85rem;">Bắt đầu gõ rồi bấm preview...</span>';
        } else {
            box.innerHTML = renderLatexText(text).replace(/\n/g, '<br>');
            if (window.MathJax && window.MathJax.typesetClear && window.MathJax.typesetPromise) {
                try {
                    window.MathJax.typesetClear([box]);
                    window.MathJax.typesetPromise([box]);
                } catch (e) {
                    console.error("MathJax preview error:", e);
                }
            }
        }
    };
    renderBox();
    src.oninput = () => { if (box.classList.contains('active')) renderBox(); };
}

window.toggleCommentPreview = toggleCommentPreview;

// Admin: Approve a comment and award 1-5 points
window.approveComment = async function(commentId, postId) {
    const token = localStorage.getItem('smp_access_token');
    if (!token) return;
    const rawPts = prompt('Nhập số điểm thưởng cho bình luận này (1 đến 5):', '2');
    if (rawPts === null) return;
    const points = parseInt(rawPts, 10);
    if (isNaN(points) || points < 1 || points > 5) {
        if (window.smpToast) window.smpToast('Số điểm phải nằm trong khoảng từ 1 đến 5.', 'warn'); else alert('Số điểm phải nằm trong khoảng từ 1 đến 5.');
        return;
    }
    try {
        const res = await fetch(`${COMMENT_API_BASE}/api/comments/${encodeURIComponent(commentId)}/approve`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ points })
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.detail || 'Không thể duyệt bình luận');
        if (window.smpToast) window.smpToast(`Đã duyệt bình luận và cộng +${points} điểm!`, 'success'); else alert(`Đã duyệt bình luận và cộng +${points} điểm!`);
        const container = document.getElementById('smp-comments-wrapper') || document.getElementById('smp-comments-container') || document.getElementById('giscus-container');
        if (container) loadComments(postId, container);
    } catch (err) {
        if (window.smpToast) window.smpToast('Lỗi: ' + err.message, 'error'); else alert('Lỗi: ' + err.message);
    }
};
