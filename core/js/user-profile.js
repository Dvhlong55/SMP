(function () {
    const API_BASE = window.API_BASE_URL || window.API_BASE || 'https://smp-backend-kcwn.onrender.com';

    const ROLE_LABELS = {
        admin: 'SMP Admin',
        specialist: 'Ban chuyên môn',
        wikimath: 'WikiMath',
        member: 'Thành viên'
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
        const roleLabel = ROLE_LABELS[data.role] || ROLE_LABELS.member;
        document.title = `SMP — ${data.username || 'Trang Cá Nhân'}`;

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
                    <div class="up-actions">
                        ${data.isOwner ? '<a class="up-btn primary" href="/pages/profile.html">Cài đặt hồ sơ</a>' : ''}
                        <button type="button" class="up-btn" onclick="smpCopyPublicProfileLink('${safeName.replace(/'/g, "\\'")}')">Copy link</button>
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
        if (data.streak !== null && data.streak !== undefined) {
            statItems.push({ val: data.streak, label: 'Chuỗi ngày' });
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
                        <span class="up-thread-meta">${escapeHtml(formatShortDate(t.createdAt))} · ${escapeHtml(t.replyCount || 0)} bình luận</span>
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
