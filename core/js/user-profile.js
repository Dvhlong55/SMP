(function () {
    const API_BASE = window.API_BASE_URL || window.API_BASE || 'https://smp-backend-kcwn.onrender.com';

    const ROLE_LABELS = {
        admin: 'SMP Admin',
        specialist: 'Ban chuyên môn',
        wikimath: 'WikiMath',
        member: 'Thành viên'
    };

    function escapeHtml(s) {
        return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
        });
    }

    function formatJoined(iso) {
        if (!iso) return '';
        const d = new Date(iso);
        if (Number.isNaN(d.getTime())) return '';
        return `Tham gia từ ${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
    }

    function formatShortDate(iso) {
        if (!iso) return '';
        const d = new Date(iso);
        if (Number.isNaN(d.getTime())) return '';
        return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
    }

    function copyProfileLink(username) {
        const url = `${window.location.origin}/pages/user.html?u=${encodeURIComponent(username)}`;
        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(url).then(() => {
                if (window.smpToast) window.smpToast('Đã sao chép đường dẫn hồ sơ!', 'success');
            }).catch(() => {});
        }
    }
    window.smpCopyPublicProfileLink = copyProfileLink;

    async function loadPublicProfile() {
        const root = document.getElementById('user-profile-root');
        if (!root) return;

        const params = new URLSearchParams(window.location.search);
        const identifier = params.get('u') || params.get('id') || '';
        if (!identifier) {
            root.innerHTML = '<div class="up-card up-empty">Không tìm thấy thông tin thành viên.</div>';
            return;
        }

        const headers = {};
        const token = localStorage.getItem('smp_access_token');
        if (token) headers['Authorization'] = `Bearer ${token}`;

        try {
            const res = await fetch(`${API_BASE}/api/users/public/${encodeURIComponent(identifier)}`, { headers });
            if (!res.ok) {
                root.innerHTML = '<div class="up-card up-empty">Không tìm thấy thành viên này.</div>';
                return;
            }
            const data = await res.json();
            const safeName = escapeHtml(data.username || 'Thành viên');
            const initial = escapeHtml((data.username || '?').trim().charAt(0).toUpperCase());
            const roleLabel = ROLE_LABELS[data.role] || ROLE_LABELS.member;
            document.title = `SMP — ${data.username || 'Trang Cá Nhân'}`;

            const headerActions = `
                <div class="up-actions">
                    ${data.isOwner ? '<a class="up-btn primary" href="/pages/profile.html">Chỉnh sửa hồ sơ</a>' : ''}
                    <button type="button" class="up-btn" onclick="smpCopyPublicProfileLink('${safeName.replace(/'/g, "\\'")}')">Sao chép link</button>
                </div>
            `;

            const headerHtml = `
                <div class="up-card">
                    <div class="up-header">
                        <div class="up-avatar">${initial}</div>
                        <div class="up-meta">
                            <div class="up-name-row">
                                <h1 class="up-name">${safeName}</h1>
                                <span class="up-role-badge">${escapeHtml(roleLabel)}</span>
                                ${data.isPrivate ? '<span class="up-role-badge" style="border-color: var(--text-muted); color: var(--text-muted);">Riêng tư</span>' : ''}
                            </div>
                            ${data.canViewDetails && data.createdAt ? `<p class="up-joined">${escapeHtml(formatJoined(data.createdAt))}</p>` : ''}
                            ${data.canViewDetails && data.bio ? `<p class="up-bio">${escapeHtml(data.bio)}</p>` : ''}
                        </div>
                        ${headerActions}
                    </div>
                </div>
            `;

            if (!data.canViewDetails) {
                root.innerHTML = headerHtml + `
                    <div class="up-card up-empty">
                        <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" style="margin-bottom:10px; opacity:0.75;"><rect width="18" height="11" x="3" y="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
                        <div>Trang cá nhân này đang ở chế độ riêng tư.</div>
                    </div>
                `;
                return;
            }

            const st = data.stats || {};
            const totalComments = (st.repliesCount || 0) + (st.articleCommentsCount || 0);
            const streakCard = data.streak !== null && data.streak !== undefined
                ? `<div class="up-stat"><div class="up-stat-val">${escapeHtml(data.streak)}</div><div class="up-stat-label">Chuỗi ngày (Streak)</div></div>`
                : '';

            const statsHtml = `
                <div class="up-card">
                    <h2 class="up-section-title">Mức độ đóng góp</h2>
                    <div class="up-stats-grid">
                        <div class="up-stat"><div class="up-stat-val">${escapeHtml(data.points || 0)}</div><div class="up-stat-label">Điểm đóng góp</div></div>
                        <div class="up-stat"><div class="up-stat-val">${escapeHtml(st.threadsCount || 0)}</div><div class="up-stat-label">Chủ đề Diễn đàn</div></div>
                        <div class="up-stat"><div class="up-stat-val">${escapeHtml(st.approvedRepliesCount || 0)}</div><div class="up-stat-label">Lời giải được duyệt</div></div>
                        <div class="up-stat"><div class="up-stat-val">${escapeHtml(totalComments)}</div><div class="up-stat-label">Bình luận &amp; Thảo luận</div></div>
                        ${streakCard}
                    </div>
                </div>
            `;

            const threads = Array.isArray(data.recentThreads) ? data.recentThreads : [];
            const threadsHtml = threads.length > 0
                ? threads.map(t => `
                    <a class="up-thread-item" href="/pages/forum.html?threadId=${encodeURIComponent(t.id)}">
                        <span class="up-thread-title">${escapeHtml(t.title || 'Chủ đề')}</span>
                        <span class="up-thread-meta">${escapeHtml(formatShortDate(t.createdAt))} · ${escapeHtml(t.replyCount || 0)} bình luận</span>
                    </a>
                `).join('')
                : '<div class="up-empty" style="padding:14px 0;">Chưa có chủ đề diễn đàn nào.</div>';

            const activityHtml = `
                <div class="up-card">
                    <h2 class="up-section-title">Chủ đề diễn đàn gần đây</h2>
                    ${threadsHtml}
                </div>
            `;

            root.innerHTML = headerHtml + statsHtml + activityHtml;
        } catch (err) {
            root.innerHTML = '<div class="up-card up-empty">Không thể tải dữ liệu hồ sơ lúc này.</div>';
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', loadPublicProfile);
    } else {
        loadPublicProfile();
    }
})();
