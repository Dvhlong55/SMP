(function () {
    const API_BASE = (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') ? '' : 'https://smp-backend-kcwn.onrender.com';

    const BADGE_CATALOG = [
        // 1. Vai trò hệ thống
        {
            id: 'admin', group: 'Vai trò hệ thống', cls: 'admin',
            label: 'SMP Admin', desc: 'Quản trị và vận hành hệ thống SMP.',
            svg: '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg>'
        },
        {
            id: 'specialist', group: 'Vai trò hệ thống', cls: 'specialist',
            label: 'Ban chuyên môn', desc: 'Duyệt lời giải và giữ chất lượng học thuật trên SMP.',
            svg: '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="6"/><path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11"/></svg>'
        },
        {
            id: 'wikimath', group: 'Vai trò hệ thống', cls: 'wikimath',
            label: 'WikiMath', desc: 'Thành viên đóng góp xây dựng hệ thống kiến thức WikiMath.',
            svg: '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>'
        },
        {
            id: 'member', group: 'Vai trò hệ thống', cls: 'member',
            label: 'Thành viên', desc: 'Thành viên chính thức đồng hành cùng SMP.',
            svg: '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M6 21v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2"/></svg>'
        },
        // 2. Đóng góp & Kỷ luật
        {
            id: 'first_thread', group: 'Đóng góp & Kỷ luật', cls: 'wikimath',
            label: 'Người khởi xướng', desc: 'Đăng chủ đề đầu tiên trên Diễn đàn Toán học.',
            svg: '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>'
        },
        {
            id: 'solver_10', group: 'Đóng góp & Kỷ luật', cls: 'specialist',
            label: 'Cây bút lời giải', desc: 'Có từ 10 lời giải được Ban chuyên môn duyệt.',
            svg: '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>'
        },
        {
            id: 'streak_30', group: 'Đóng góp & Kỷ luật', cls: 'streak',
            label: 'Bền bỉ 30 ngày', desc: 'Duy trì chuỗi học tập liên tục 30 ngày trên SMP.',
            svg: '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/></svg>'
        },
        {
            id: 'top_100', group: 'Đóng góp & Kỷ luật', cls: 'wikimath',
            label: 'Trăm điểm đầu tiên', desc: 'Cán mốc 100 điểm đóng góp cộng đồng.',
            svg: '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>'
        },
        // 3. Cuộc thi & Sự kiện SMP
        {
            id: 'champion_gold', group: 'Cuộc thi & Sự kiện SMP', cls: 'gold',
            label: 'Quán quân SMP', desc: 'Hạng Nhất trong cuộc thi hoặc sự kiện do SMP tổ chức.',
            svg: '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/></svg>'
        },
        {
            id: 'podium_silver', group: 'Cuộc thi & Sự kiện SMP', cls: 'silver',
            label: 'Á quân SMP', desc: 'Hạng Nhì trong cuộc thi hoặc sự kiện do SMP tổ chức.',
            svg: '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="6"/><path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11"/></svg>'
        },
        {
            id: 'podium_bronze', group: 'Cuộc thi & Sự kiện SMP', cls: 'bronze',
            label: 'Quý quân SMP', desc: 'Hạng Ba trong cuộc thi hoặc sự kiện do SMP tổ chức.',
            svg: '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7.21 15 2.66 7.14a2 2 0 0 1 .13-2.2L4.4 2.8A2 2 0 0 1 6 2h12a2 2 0 0 1 1.6.8l1.6 2.14a2 2 0 0 1 .14 2.2L16.79 15"/><path d="M11 12 5.12 2.2"/><path d="m13 12 5.88-9.8"/><circle cx="12" cy="17" r="5"/></svg>'
        },
        {
            id: 'challenge_master', group: 'Cuộc thi & Sự kiện SMP', cls: 'event',
            label: 'Khai phá Thách thức', desc: 'Giải xuất sắc bộ bài Thách thức Toán học SMP.',
            svg: '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/></svg>'
        }
    ];

    const BADGE_MAP = Object.fromEntries(BADGE_CATALOG.map(b => [b.id, b]));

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
        badges: ['wikimath', 'first_thread', 'top_100', 'challenge_master'],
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

    function deriveEarnedBadges(data) {
        const earned = new Set();
        const roleKey = BADGE_MAP[data.role] ? data.role : 'member';
        earned.add(roleKey);
        if (Array.isArray(data.badges)) {
            data.badges.forEach(id => { if (BADGE_MAP[id]) earned.add(id); });
        }
        const st = data.stats || {};
        if ((st.threadsCount || 0) >= 1) earned.add('first_thread');
        if ((st.approvedRepliesCount || 0) >= 10) earned.add('solver_10');
        if ((data.streak || 0) >= 30) earned.add('streak_30');
        if ((data.points || 0) >= 100) earned.add('top_100');
        return Array.from(earned);
    }

    function openBadgeGuide(earnedIds) {
        let overlay = document.getElementById('up-badge-guide-modal');
        if (!overlay) {
            overlay = document.createElement('div');
            overlay.id = 'up-badge-guide-modal';
            overlay.className = 'up-modal-overlay';
            overlay.addEventListener('click', (e) => {
                if (e.target === overlay) overlay.classList.remove('show');
            });
            document.addEventListener('keydown', (e) => {
                if (e.key === 'Escape') overlay.classList.remove('show');
            });
            document.body.appendChild(overlay);
        }
        const earnedSet = new Set(earnedIds || []);
        const groups = ['Vai trò hệ thống', 'Đóng góp & Kỷ luật', 'Cuộc thi & Sự kiện SMP'];
        const bodyHtml = groups.map(g => {
            const items = BADGE_CATALOG.filter(b => b.group === g);
            return `
                <div class="up-cat-label">${escapeHtml(g)}</div>
                ${items.map(b => {
                    const has = earnedSet.has(b.id);
                    return `
                        <div class="up-catalog-row ${has ? '' : 'locked'}">
                            <span class="up-role-badge ${escapeHtml(b.cls)}">${b.svg}</span>
                            <div>
                                <div class="up-catalog-name">${escapeHtml(b.label)}</div>
                                <div class="up-catalog-desc">${escapeHtml(b.desc)}</div>
                            </div>
                            <span class="up-catalog-status">${has ? 'Đã đạt' : 'Chưa mở'}</span>
                        </div>
                    `;
                }).join('')}
            `;
        }).join('');

        overlay.innerHTML = `
            <div class="up-modal">
                <div class="up-modal-head">
                    <h3>Hệ thống huy hiệu SMP (${earnedSet.size}/${BADGE_CATALOG.length})</h3>
                    <button type="button" class="up-btn" aria-label="Đóng" onclick="document.getElementById('up-badge-guide-modal').classList.remove('show')">
                        <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
                    </button>
                </div>
                ${bodyHtml}
            </div>
        `;
        overlay.classList.add('show');
    }

    function copyProfileLink(username) {
        const url = `${window.location.origin}/user?u=${encodeURIComponent(username)}`;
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
        const roleKey = BADGE_MAP[data.role] ? data.role : 'member';
        const roleBadge = BADGE_MAP[roleKey];
        const earnedIds = deriveEarnedBadges(data);
        window._smpCurrentEarnedBadges = earnedIds;
        window.smpOpenBadgeGuide = () => openBadgeGuide(window._smpCurrentEarnedBadges);
        document.title = `SMP — ${data.username || 'Trang Cá Nhân'}`;

        const streakBadge = (data.canViewDetails && data.streak !== null && data.streak !== undefined)
            ? `<span class="up-streak-pill" title="Chuỗi ngày hoạt động"><svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="currentColor" stroke="none"><path d="M12 2c.3 3.2-1.2 5.4-2.5 7-.6.8-1.5 1.8-1.5 3.3 0 1.4.8 2.6 2 3.2-.3-.8-.2-1.8.4-2.6.3-.4.8-.8 1.2-1.2.4 1.3 1.4 2.1 2 3.1.5.8.7 1.7.4 2.6 1.5-.7 2.5-2.2 2.5-4.1 0-2.6-1.5-4.7-2.6-6.2-.7-1-1.3-2.5-1.9-5.1zM12 22c-4.4 0-8-3.4-8-7.6 0-2.9 1.7-5.6 3.5-7.6.2-.2.6-.1.6.2 0 1 .2 1.8.6 2.5.7-2.7 2.2-5 3.2-7.3.1-.3.5-.3.7 0 1.7 2.9 5.4 6.6 5.4 12.2 0 4.2-2.6 7.6-6 7.6z"/></svg>${escapeHtml(data.streak)}</span>`
            : '';

        const privateIcon = data.isPrivate
            ? '<span class="up-private-pill" title="Trang cá nhân riêng tư" aria-label="Trang cá nhân riêng tư"><svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="11" x="3" y="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg></span>'
            : '';

        const BADGE_PRIORITY = [
            'champion_gold', 'podium_silver', 'podium_bronze',
            'admin', 'specialist', 'wikimath', 'challenge_master',
            'solver_10', 'streak_30', 'top_100', 'first_thread'
        ];
        let resolvedAvatarId = data.avatarBadge && BADGE_MAP[data.avatarBadge] ? data.avatarBadge : '';
        if (!resolvedAvatarId && earnedIds.length > 0) {
            resolvedAvatarId = BADGE_PRIORITY.find(id => earnedIds.includes(id)) || '';
        }
        const avatarBadgeObj = resolvedAvatarId && BADGE_MAP[resolvedAvatarId] ? BADGE_MAP[resolvedAvatarId] : null;
        const avatarInner = avatarBadgeObj
            ? avatarBadgeObj.svg.replace('width="14"', 'width="28"').replace('height="14"', 'height="28"').replace('width="13"', 'width="26"').replace('height="13"', 'height="26"')
            : initial;
        const avatarExtraCls = avatarBadgeObj ? ` up-role-badge ${escapeHtml(avatarBadgeObj.cls)}` : '';

        const privateNote = (data.isPrivate && data.canViewDetails)
            ? '<p class="up-joined" style="margin-top:8px; color:var(--accent-cyan);">Đang bật chế độ riêng tư (chỉ bạn / Admin thấy chi tiết).</p>'
            : '';

        const headerHtml = `
            <div class="up-header">
                <div class="up-avatar${avatarExtraCls}" style="${avatarBadgeObj ? 'width:68px;height:68px;border:1.5px solid currentColor;' : ''}">${avatarInner}</div>
                <div class="up-meta">
                    <div class="up-name-row">
                        <h1 class="up-name">${safeName}</h1>
                        ${streakBadge}
                        ${privateIcon}
                    </div>
                    ${data.canViewDetails && data.createdAt ? `<p class="up-joined">${escapeHtml(formatJoined(data.createdAt))}</p>` : ''}
                    ${data.canViewDetails && data.bio ? `<p class="up-bio">${escapeHtml(data.bio)}</p>` : ''}
                    ${privateNote}
                </div>
                <div class="up-actions">
                    ${data.canViewDetails ? `<button type="button" class="up-btn up-chest-btn" title="Mở rương huy hiệu (${earnedIds.length}/${BADGE_CATALOG.length})" aria-label="Mở rương huy hiệu" onclick="var d=document.getElementById('up-chest-drawer'); if(d) d.classList.toggle('open');"><svg xmlns="http://www.w3.org/2000/svg" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M4 10a4 4 0 0 1 4-4h8a4 4 0 0 1 4 4v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-8Z"/><path d="M4 12h16"/><path d="M10 12v2a2 2 0 0 0 4 0v-2"/><path d="M8 6V5a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v1"/></svg><span class="up-chest-count">${earnedIds.length}</span></button>` : ''}
                    ${data.isOwner ? '<a class="up-btn" href="/profile" title="Chỉnh sửa hồ sơ" aria-label="Chỉnh sửa hồ sơ"><svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg></a>' : ''}
                    <button type="button" class="up-btn" title="Sao chép đường dẫn" aria-label="Sao chép đường dẫn" onclick="smpCopyPublicProfileLink('${safeName.replace(/'/g, "\\'")}')"><svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg></button>
                </div>
            </div>
            ${data.canViewDetails ? `
            <div class="up-chest-drawer" id="up-chest-drawer">
                <div class="up-section-head" style="margin-bottom:10px;">
                    <span class="up-badge-count">Kho huy hiệu (${earnedIds.length}/${BADGE_CATALOG.length})</span>
                    <button type="button" class="up-btn" title="Xem danh sách & cách nhận huy hiệu" aria-label="Xem danh sách huy hiệu" onclick="smpOpenBadgeGuide()">
                        <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><path d="M12 17h.01"/></svg>
                    </button>
                </div>
                <div class="up-badge-grid">
                    ${earnedIds.map(id => {
                        const b = BADGE_MAP[id];
                        return `
                            <div class="up-badge-chip" title="${escapeHtml(b.desc)}">
                                <span class="up-role-badge ${escapeHtml(b.cls)}">${b.svg}</span>
                                <span>${escapeHtml(b.label)}</span>
                            </div>
                        `;
                    }).join('')}
                </div>
            </div>` : ''}
        `;

        if (!data.canViewDetails) {
            root.innerHTML = `<div class="up-card">${headerHtml}<div class="up-section up-empty" style="padding:24px 0 8px 0;">
                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" style="margin-bottom:8px; opacity:0.7;"><rect width="18" height="11" x="3" y="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
                <div>Trang cá nhân này đang ở chế độ riêng tư.</div>
            </div></div>`;
            return;
        }

        const badgesHtml = '';

        const st = data.stats || {};
        const statItems = [];
        if (data.points !== null && data.points !== undefined) {
            statItems.push({ val: data.points, label: 'Điểm đóng góp', href: '/ranking' });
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
            <div class="up-section">
                <h2 class="up-section-title" style="border:none; padding-bottom:0; margin-bottom:14px;">Đóng góp</h2>
                <div class="up-stats-grid">
                    ${statItems.map(item => item.href
                        ? `<a class="up-stat" href="${item.href}" style="text-decoration:none;color:inherit;display:block;" title="Xem bảng xếp hạng"><div class="up-stat-val">${escapeHtml(item.val)}</div><div class="up-stat-label">${escapeHtml(item.label)} →</div></a>`
                        : `<div class="up-stat"><div class="up-stat-val">${escapeHtml(item.val)}</div><div class="up-stat-label">${escapeHtml(item.label)}</div></div>`
                    ).join('')}
                </div>
            </div>
        ` : '';

        let activityHtml = '';
        if (Array.isArray(data.recentThreads)) {
            const threadsHtml = data.recentThreads.length > 0
                ? data.recentThreads.map(t => `
                    <a class="up-thread-item" href="/forum?threadId=${encodeURIComponent(t.id)}">
                        <span class="up-thread-title">${escapeHtml(t.title || 'Chủ đề')}</span>
                    </a>
                `).join('')
                : '<div class="up-empty" style="padding:12px 0;">Chưa có chủ đề diễn đàn nào.</div>';

            activityHtml = `
                <div class="up-section">
                    <h2 class="up-section-title" style="border:none; padding-bottom:0; margin-bottom:8px;">Chủ đề gần đây</h2>
                    ${threadsHtml}
                </div>
            `;
        }

        root.innerHTML = `<div class="up-card">${headerHtml}${badgesHtml}${statsHtml}${activityHtml}</div>`;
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

    window.smpLoadPublicProfile = loadPublicProfile;
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', loadPublicProfile);
    } else {
        loadPublicProfile();
    }
    document.addEventListener('astro:page-load', loadPublicProfile);
})();
