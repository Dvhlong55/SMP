(function () {
    const API_BASE = window.API_BASE_URL || window.API_BASE || 'https://smp-backend-kcwn.onrender.com';

    const ROLE_BADGES = {
        admin: {
            label: 'SMP Admin',
            svg: '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg>'
        },
        specialist: {
            label: 'Ban chuyên môn',
            svg: '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="6"/><path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11"/></svg>'
        },
        wikimath: {
            label: 'WikiMath',
            svg: '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>'
        },
        member: {
            label: 'Thành viên',
            svg: '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M6 21v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2"/></svg>'
        }
    };

    const DEMO_PROFILE = {
        username: 'AnNguyen',
        role: 'wikimath',
        bio: 'Thích Số học & Tổ hợp VMO. Đang cùng SMP gom các bổ đề hay.',
        isPrivate: false,
        canViewDetails: true,
        isOwner: true,
        createdAt: '2026-09-01T00:00:00Z',
        points: 120,
        streak: 12,
        stats: {
            threadsCount: 6,
            repliesCount: 19,
            approvedRepliesCount: 4,
            articleCommentsCount: 9
        },
        recentThreads: [
            { id: 'demo-1', title: 'Bổ đề nâng số mũ cho p = 2 và vài ứng dụng VMO', createdAt: '2026-12-20T10:00:00Z', replyCount: 5 },
            { id: 'demo-2', title: 'Một hướng tiếp cận thuần túy cho bài hình phẳng 2026', createdAt: '2026-12-15T14:30:00Z', replyCount: 3 },
            { id: 'demo-3', title: 'Ghi chép ngắn về bất đẳng thức Schur bậc 3 và 4', createdAt: '2026-12-08T08:15:00Z', replyCount: 2 }
        ]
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
                if (window.smpToast) window.smpToast('Đã sao chép đường dẫn hồ sơ.', 'success');
            }).catch(() => {});
        }
    }
    window.smpCopyPublicProfileLink = copyProfileLink;

    function renderProfile(root, data) {
        const safeName = escapeHtml(data.username || 'Thành viên');
        const initial = escapeHtml((data.username || '?').trim().charAt(0).toUpperCase());
        const roleKey = ROLE_BADGES[data.role] ? data.role : 'member';
        const roleBadge = ROLE_BADGES[roleKey];
        document.title = `SMP — ${data.username || 'Trang Cá Nhân'}`;

        const streakBadge = (data.canViewDetails && data.streak !== null && data.streak !== undefined)
            ? `<span class="up-streak-pill" title="Chuỗi ngày hoạt động"><svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="currentColor" stroke="none"><path d="M12 2c.3 3.2-1.2 5.4-2.5 7-.6.8-1.5 1.8-1.5 3.3 0 1.4.8 2.6 2 3.2-.3-.8-.2-1.8.4-2.6.3-.4.8-.8 1.2-1.2.4 1.3 1.4 2.1 2 3.1.5.8.7 1.7.4 2.6 1.5-.7 2.5-2.2 2.5-4.1 0-2.6-1.5-4.7-2.6-6.2-.7-1-1.3-2.5-1.9-5.1zM12 22c-4.4 0-8-3.4-8-7.6 0-2.9 1.7-5.6 3.5-7.6.2-.2.6-.1.6.2 0 1 .2 1.8.6 2.5.7-2.7 2.2-5 3.2-7.3.1-.3.5-.3.7 0 1.7 2.9 5.4 6.6 5.4 12.2 0 4.2-2.6 7.6-6 7.6z"/></svg>${escapeHtml(data.streak)}</span>`
            : '';

        const privateIcon = data.isPrivate
            ? '<span class="up-private-pill" title="Trang cá nhân riêng tư" aria-label="Trang cá nhân riêng tư"><svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="11" x="3" y="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg></span>'
            : '';

        const headerHtml = `
            <div class="up-card">
                <div class="up-header">
                    <div class="up-avatar">${initial}</div>
                    <div class="up-meta">
                        <div class="up-name-row">
                            <h1 class="up-name">${safeName}</h1>
                            <span class="up-role-badge ${escapeHtml(roleKey)}" title="${escapeHtml(roleBadge.label)}" aria-label="${escapeHtml(roleBadge.label)}">${roleBadge.svg}</span>
                            ${streakBadge}
                            ${privateIcon}
                        </div>
                        ${data.canViewDetails && data.createdAt ? `<p class="up-joined">${escapeHtml(formatJoined(data.createdAt))}</p>` : ''}
                        ${data.canViewDetails && data.bio ? `<p class="up-bio">${escapeHtml(data.bio)}</p>` : ''}
                    </div>
                    <div class="up-actions">
                        ${data.isOwner ? '<a class="up-btn" href="/pages/profile.html" title="Chỉnh sửa hồ sơ" aria-label="Chỉnh sửa hồ sơ"><svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg></a>' : ''}
                        <button type="button" class="up-btn" title="Sao chép đường dẫn" aria-label="Sao chép đường dẫn" onclick="smpCopyPublicProfileLink('${safeName.replace(/'/g, "\\'")}')"><svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg></button>
                    </div>
                </div>
            </div>
        `;

        if (!data.canViewDetails) {
            root.innerHTML = headerHtml + `
                <div class="up-card up-empty">
                    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" style="margin-bottom:8px; opacity:0.7;"><rect width="18" height="11" x="3" y="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
                    <div>Trang cá nhân này đang ở chế độ riêng tư.</div>
                </div>
            `;
            return;
        }

        const st = data.stats || {};
        const statItems = [];
        if (data.points !== null && data.points !== undefined) {
            statItems.push({ val: data.points, label: 'Điểm đóng góp' });
        }
        if (st.threadsCount !== null && st.threadsCount !== undefined) {
            statItems.push({ val: st.threadsCount, label: 'Chủ đề Forum' });
        }
        if (st.approvedRepliesCount !== null && st.approvedRepliesCount !== undefined) {
            statItems.push({ val: st.approvedRepliesCount, label: 'Lời giải duyệt' });
        }
        if (st.repliesCount !== null && st.repliesCount !== undefined) {
            const totalComments = (st.repliesCount || 0) + (st.articleCommentsCount || 0);
            statItems.push({ val: totalComments, label: 'Bình luận' });
        }

        const statsHtml = statItems.length > 0 ? `
            <div class="up-card">
                <h2 class="up-section-title">Đóng góp</h2>
                <div class="up-stats-grid">
                    ${statItems.map(item => `
                        <div class="up-stat">
                            <div class="up-stat-val">${escapeHtml(item.val)}</div>
                            <div class="up-stat-label">${escapeHtml(item.label)}</div>
                        </div>
                    `).join('')}
                </div>
            </div>
        ` : '';

        let activityHtml = '';
        if (Array.isArray(data.recentThreads)) {
            const threadsHtml = data.recentThreads.length > 0
                ? data.recentThreads.map(t => `
                    <a class="up-thread-item" href="/pages/forum.html?threadId=${encodeURIComponent(t.id)}">
                        <span class="up-thread-title">${escapeHtml(t.title || 'Chủ đề')}</span>
                    </a>
                `).join('')
                : '<div class="up-empty" style="padding:12px 0;">Chưa có chủ đề diễn đàn nào.</div>';

            activityHtml = `
                <div class="up-card">
                    <h2 class="up-section-title">Chủ đề gần đây</h2>
                    ${threadsHtml}
                </div>
            `;
        }

        root.innerHTML = headerHtml + statsHtml + activityHtml;
    }

    async function loadPublicProfile() {
        const root = document.getElementById('user-profile-root');
        if (!root) return;

        const params = new URLSearchParams(window.location.search);
        if (params.get('demo') === '1') {
            renderProfile(root, DEMO_PROFILE);
            return;
        }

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
            renderProfile(root, data);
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
