function escapeHtml(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
        return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
}

window.smpInitProfile = async function () {
    if (!document.getElementById('profile-username')) return;
    const token = localStorage.getItem('smp_access_token');
    const username = localStorage.getItem('smp_username');
    if (!token) return;

    if (username && (username.toLowerCase() === 'vuqynu' || username.toUpperCase() === 'SMP')) {
        const lovePath = window.location.pathname.includes('/SMP/') 
            ? '/SMP/posts/math/vmo/love/home.html' 
            : '/posts/math/vmo/love/home.html';
        const loveBtn = document.getElementById('prof-btn-love');
        if (loveBtn) { loveBtn.href = lovePath; loveBtn.style.display = 'inline-flex'; }
    }
    
    const API_BASE_URL = (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') ? '' : 'https://smp-backend-kcwn.onrender.com';
    
    // Helper format YYYY-MM
    function formatYearMonth(dateInput) {
        const d = dateInput ? new Date(dateInput) : new Date();
        const y = d.getFullYear();
        const m = String(d.getMonth() + 1).padStart(2, '0');
        return `${y}-${m}`;
    }

    // 1. Fetch user profile data (points, username, theme, createdAt)
    try {
        const res = await fetch(`${API_BASE_URL}/api/auth/me?_t=${Date.now()}`, {
            headers: { 'Authorization': `Bearer ${token}` },
            cache: 'no-store'
        });
        if (res.ok) {
            const user = await res.json();
            
            // Set Avatar initial & Username & Submeta
            const userInitial = (user.username || 'S').charAt(0).toUpperCase();
            const avatarEl = document.getElementById('profile-avatar');
            if (avatarEl) avatarEl.textContent = userInitial;

            const nameEl = document.getElementById('profile-username');
            if (nameEl) nameEl.textContent = user.username;

            const submetaEl = document.getElementById('profile-submeta');
            if (submetaEl) {
                const joinStr = formatYearMonth(user.createdAt);
                submetaEl.textContent = `@${user.username.toLowerCase()} · tham gia ${joinStr}`;
            }

            const inputNewName = document.getElementById('new-username');
            if (inputNewName) inputNewName.value = user.username;

            // Stat: Points
            const pointsVal = user.points || 0;
            const pointsEl = document.getElementById('stat-points');
            if (pointsEl) pointsEl.textContent = pointsVal;

            const pointsHintEl = document.getElementById('stat-points-hint');
            if (pointsHintEl) {
                pointsHintEl.textContent = pointsVal > 0 ? `${pointsVal} điểm tích lũy` : 'Giải bài đầu tiên';
            }
            
            // Sync Theme buttons (Dark / Parchment / Light)
            const currentTheme = (window.ThemeManager && window.ThemeManager.get) ? window.ThemeManager.get() : (function(){
                var s = localStorage.getItem('smp-theme');
                var d = localStorage.getItem('smp-dark-mode');
                return s || (d !== null ? (d === 'true' ? 'dark' : 'light') : 'parchment');
            })();
            if (window.syncProfileThemeButtons) {
                window.syncProfileThemeButtons(currentTheme);
            }

            const localTheme = localStorage.getItem('smp-theme') || localStorage.getItem('smp-dark-mode');
            if (localTheme === null && user.theme_preference) {
                if (window.ThemeManager) {
                    window.ThemeManager.set(user.theme_preference, true);
                }
                if (window.syncProfileThemeButtons) window.syncProfileThemeButtons(user.theme_preference);
            } else if (localTheme !== null && user.theme_preference && user.theme_preference !== currentTheme) {
                updateThemePreference(currentTheme);
            }
            // Check admin indicators in profile response
            if (user.is_admin || user.role === 'admin' || (user.username && user.username.toUpperCase() === 'SMP')) {
                const adminTabBtn = document.getElementById('tab-btn-admin');
                if (adminTabBtn) adminTabBtn.style.display = 'inline-block';
            }

            const isGirlfriend = (user.id === '6a3026dcbd79864b9da81e70') || 
                                 (user._id === '6a3026dcbd79864b9da81e70') ||
                                 (user.username && user.username.toLowerCase() === 'vuqynu') || 
                                 (user.email && user.email.toLowerCase() === 'nhuquynhvu2292007@gmail.com');
            const isAdmin = user.is_admin || user.role === 'admin' || (user.username && user.username.toUpperCase() === 'SMP');

            const lovePath = window.location.pathname.includes('/SMP/') 
                ? '/SMP/posts/math/vmo/love/home.html' 
                : '/posts/math/vmo/love/home.html';
            const loveBtn = document.getElementById('prof-btn-love');

            if (isGirlfriend || isAdmin) {
                if (loveBtn) { loveBtn.href = lovePath; loveBtn.style.display = 'inline-flex'; }
            } else {
                if (loveBtn) loveBtn.style.display = 'none';
            }
        }
    } catch (e) {
        console.error("Failed to load user data", e);
    }
    
    // 2. Fetch Activity for Heatmap & Streak Stats
    try {
        const res = await fetch(`${API_BASE_URL}/api/activity/`, {
            headers: { 'Authorization': `Bearer ${token}` },
            cache: 'no-cache'
        });
        if (res.ok) {
            const activities = await res.json();
            renderHeatmap(activities);
            calculateAndRenderStreaks(activities);
        } else {
            renderHeatmap([]);
            calculateAndRenderStreaks([]);
        }
    } catch (e) {
        console.error("Failed to load activity", e);
        renderHeatmap([]);
        calculateAndRenderStreaks([]);
    }
    
    // Check admin access via backend stats API
    checkAdminAccess(token, API_BASE_URL);

    // Click outside to close admin inspector modal
    const inspectorModal = document.getElementById('admin-inspector-modal');
    if (inspectorModal) {
        inspectorModal.addEventListener('click', function(e) {
            if (e.target === this) {
                closeUserInspector();
            }
        });
    }

    // Click outside to close streak guide modal
    const streakModal = document.getElementById('streak-guide-modal');
    if (streakModal) {
        streakModal.addEventListener('click', function(e) {
            if (e.target === this) {
                window.toggleStreakGuide();
            }
        });
    }
    const badgeModal = document.getElementById('badge-guide-modal');
    if (badgeModal) {
        badgeModal.addEventListener('click', function(e) {
            if (e.target === this) {
                window.toggleBadgeGuide();
            }
        });
    }

    // Load & bind Public Profile / Privacy settings
    const pubLink = document.getElementById('prof-public-link');
    if (pubLink && username) {
        pubLink.href = `/user?u=${encodeURIComponent(username)}`;
    }
    try {
        const pRes = await fetch(`${API_BASE_URL}/api/users/me/privacy`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        if (pRes.ok) {
            const pData = await pRes.json();
            const privCb = document.getElementById('setting-is-private');
            const streakCb = document.getElementById('setting-show-streak');
            const pointsCb = document.getElementById('setting-show-points');
            const threadsCb = document.getElementById('setting-show-threads');
            const approvedCb = document.getElementById('setting-show-approved');
            const commentsCb = document.getElementById('setting-show-comments');
            const recentCb = document.getElementById('setting-show-recent');
            const bioInput = document.getElementById('setting-bio');
            const avatarInput = document.getElementById('setting-avatar-badge');
            if (privCb) privCb.checked = !!pData.isPrivate;
            if (streakCb) streakCb.checked = pData.showStreak !== false;
            if (pointsCb) pointsCb.checked = pData.showPoints !== false;
            if (threadsCb) threadsCb.checked = pData.showThreadsCount !== false;
            if (approvedCb) approvedCb.checked = pData.showApprovedCount !== false;
            if (commentsCb) commentsCb.checked = pData.showCommentsCount !== false;
            if (recentCb) recentCb.checked = pData.showRecentThreads !== false;
            if (avatarInput) avatarInput.value = pData.avatarBadge || '';
            if (bioInput) bioInput.value = pData.bio || '';
            if (pubLink && pData.username) {
                pubLink.href = `/user?u=${encodeURIComponent(pData.username)}`;
            }
            if (window.renderAvatarBadgePicker) {
                window._smpEarnedBadges = Array.isArray(pData.earnedBadges) ? pData.earnedBadges : [];
                window.renderAvatarBadgePicker(pData.avatarBadge || '', pData.username || username || '?');
            }
        }
    } catch (e) {}
    if (window.renderAvatarBadgePicker) window.renderAvatarBadgePicker((document.getElementById('setting-avatar-badge') || {}).value || '', username || '?');
};

window.renderAvatarBadgePicker = function (selectedId, uname) {
    const wrap = document.getElementById('setting-avatar-badge-picker');
    const hidden = document.getElementById('setting-avatar-badge');
    if (!wrap || !hidden) return;
    const ch = (uname || '?').trim().charAt(0).toUpperCase() || '?';
    const earnedSet = new Set(Array.isArray(window._smpEarnedBadges) ? window._smpEarnedBadges : []);
    const allOpts = [
        ['', 'Chữ cái', 'var(--accent-cyan)', 'var(--accent-cyan-dim)', `<span style="font-weight:700;font-size:0.95rem;">${escapeHtml(ch)}</span>`],
        ['admin', 'SMP Admin', '#b91c1c', 'rgba(185,28,28,0.12)', '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg>'],
        ['specialist', 'Ban chuyên môn', '#b45309', 'rgba(180,83,9,0.12)', '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="6"/><path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11"/></svg>'],
        ['wikimath', 'WikiMath', 'var(--accent-cyan)', 'var(--accent-cyan-dim)', '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>'],
        ['first_thread', 'Người khởi xướng', 'var(--accent-cyan)', 'var(--accent-cyan-dim)', '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>'],
        ['solver_10', 'Cây bút lời giải', '#b45309', 'rgba(180,83,9,0.12)', '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>'],
        ['streak_30', 'Bền bỉ 30 ngày', '#d97706', 'rgba(217,119,6,0.12)', '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/></svg>'],
        ['top_100', 'Trăm điểm đầu tiên', 'var(--accent-cyan)', 'var(--accent-cyan-dim)', '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>'],
        ['champion_gold', 'Quán quân SMP', '#b45309', 'rgba(245,158,11,0.16)', '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55-.47.98-.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/></svg>'],
        ['podium_silver', 'Á quân SMP', '#64748b', 'rgba(148,163,184,0.18)', '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="6"/><path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11"/></svg>'],
        ['podium_bronze', 'Quý quân SMP', '#9a3412', 'rgba(194,65,12,0.14)', '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7.21 15 2.66 7.14a2 2 0 0 1 .13-2.2L4.4 2.8A2 2 0 0 1 6 2h12a2 2 0 0 1 1.6.8l1.6 2.14a2 2 0 0 1 .14 2.2L16.79 15"/><path d="M11 12 5.12 2.2"/><path d="m13 12 5.88-9.8"/><circle cx="12" cy="17" r="5"/></svg>'],
        ['challenge_master', 'Khai phá Thách thức', '#7c3aed', 'rgba(124,58,237,0.14)', '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/></svg>']
    ];
    // Strictly allow selecting ONLY the default initial letter or badges the user has actually earned
    const opts = allOpts.filter(([id]) => id === '' || earnedSet.has(id));
    wrap.innerHTML = opts.map(([id, label, col, bg, svg]) => {
        const active = (selectedId || '') === id;
        return `<button type="button" title="${escapeHtml(label)}" onclick="document.getElementById('setting-avatar-badge').value='${id}'; window.renderAvatarBadgePicker('${id}', '${escapeHtml(uname || '?').replace(/'/g, "\\'")}');" style="width:38px;height:38px;border-radius:50%;border:2px solid ${active ? col : 'transparent'};background:${bg};color:${col};display:inline-flex;align-items:center;justify-content:center;cursor:pointer;transition:transform 0.15s ease;">${svg}</button>`;
    }).join('');
};

window.toggleBadgeGuide = function () {
    const modal = document.getElementById('badge-guide-modal');
    const body = document.getElementById('badge-guide-content');
    if (!modal || !body) return;
    if (modal.style.display === 'flex') {
        modal.style.display = 'none';
        return;
    }
    const groups = [
        {
            name: 'Vai trò hệ thống',
            items: [
                ['SMP Admin', 'Quản trị và vận hành hệ thống SMP.', '#b91c1c', 'rgba(185,28,28,0.12)', '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg>'],
                ['Ban chuyên môn', 'Duyệt lời giải và giữ chất lượng học thuật.', '#b45309', 'rgba(180,83,9,0.12)', '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="6"/><path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11"/></svg>'],
                ['WikiMath', 'Thành viên xây dựng hệ thống kiến thức WikiMath.', 'var(--accent-cyan)', 'var(--accent-cyan-dim)', '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>'],
                ['Thành viên', 'Thành viên chính thức đồng hành cùng SMP.', 'var(--text-muted)', 'rgba(128,128,128,0.12)', '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M6 21v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2"/></svg>']
            ]
        },
        {
            name: 'Đóng góp & Kỷ luật',
            items: [
                ['Người khởi xướng', 'Đăng chủ đề đầu tiên trên Diễn đàn Toán học.', 'var(--accent-cyan)', 'var(--accent-cyan-dim)', '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>'],
                ['Cây bút lời giải', 'Có từ 10 lời giải được Ban chuyên môn duyệt.', '#b45309', 'rgba(180,83,9,0.12)', '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>'],
                ['Bền bỉ 30 ngày', 'Duy trì chuỗi học tập liên tục 30 ngày trên SMP.', '#d97706', 'rgba(217,119,6,0.12)', '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/></svg>'],
                ['Trăm điểm đầu tiên', 'Cán mốc 100 điểm đóng góp cộng đồng.', 'var(--accent-cyan)', 'var(--accent-cyan-dim)', '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>']
            ]
        },
        {
            name: 'Cuộc thi & Sự kiện SMP',
            items: [
                ['Quán quân SMP', 'Hạng Nhất trong cuộc thi / sự kiện do SMP tổ chức.', '#b45309', 'rgba(245,158,11,0.16)', '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55-.47.98-.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/></svg>'],
                ['Á quân SMP', 'Hạng Nhì trong cuộc thi / sự kiện do SMP tổ chức.', '#64748b', 'rgba(148,163,184,0.18)', '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="6"/><path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11"/></svg>'],
                ['Quý quân SMP', 'Hạng Ba trong cuộc thi / sự kiện do SMP tổ chức.', '#9a3412', 'rgba(194,65,12,0.14)', '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7.21 15 2.66 7.14a2 2 0 0 1 .13-2.2L4.4 2.8A2 2 0 0 1 6 2h12a2 2 0 0 1 1.6.8l1.6 2.14a2 2 0 0 1 .14 2.2L16.79 15"/><path d="M11 12 5.12 2.2"/><path d="m13 12 5.88-9.8"/><circle cx="12" cy="17" r="5"/></svg>'],
                ['Khai phá Thách thức', 'Giải xuất sắc bộ bài Thách thức Toán học SMP.', '#7c3aed', 'rgba(124,58,237,0.14)', '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/></svg>']
            ]
        }
    ];
    body.innerHTML = groups.map(g => `
        <div style="font-size:0.72rem; text-transform:uppercase; letter-spacing:0.06em; color:var(--text-muted); margin:14px 0 8px 0;">${g.name}</div>
        ${g.items.map(([label, desc, col, bg, svg]) => `
            <div style="display:flex; align-items:center; gap:12px; padding:9px 10px; border-radius:10px; border:1px solid rgba(128,128,128,0.14); margin-bottom:7px;">
                <span style="display:inline-flex; align-items:center; justify-content:center; width:28px; height:28px; border-radius:50%; color:${col}; background:${bg}; flex-shrink:0;">${svg}</span>
                <div>
                    <div style="font-size:0.82rem; font-weight:600; color:var(--text-dark);">${label}</div>
                    <div style="font-size:0.74rem; color:var(--text-muted); margin-top:2px;">${desc}</div>
                </div>
            </div>
        `).join('')}
    `).join('');
    modal.style.display = 'flex';
};

window.handleSavePrivacy = async function () {
    const token = localStorage.getItem('smp_access_token');
    if (!token) return;
    const API_BASE_URL = (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') ? '' : 'https://smp-backend-kcwn.onrender.com';
    const privCb = document.getElementById('setting-is-private');
    const streakCb = document.getElementById('setting-show-streak');
    const pointsCb = document.getElementById('setting-show-points');
    const threadsCb = document.getElementById('setting-show-threads');
    const approvedCb = document.getElementById('setting-show-approved');
    const commentsCb = document.getElementById('setting-show-comments');
    const recentCb = document.getElementById('setting-show-recent');
    const bioInput = document.getElementById('setting-bio');
    const btn = document.getElementById('btn-save-privacy');
    if (btn) btn.disabled = true;
    try {
        const res = await fetch(`${API_BASE_URL}/api/users/me/privacy`, {
            method: 'PATCH',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                isPrivate: privCb ? !!privCb.checked : false,
                showStreak: streakCb ? !!streakCb.checked : true,
                showPoints: pointsCb ? !!pointsCb.checked : true,
                showThreadsCount: threadsCb ? !!threadsCb.checked : true,
                showApprovedCount: approvedCb ? !!approvedCb.checked : true,
                showCommentsCount: commentsCb ? !!commentsCb.checked : true,
                showRecentThreads: recentCb ? !!recentCb.checked : true,
                avatarBadge: (document.getElementById('setting-avatar-badge') || {}).value || '',
                bio: bioInput ? bioInput.value.trim() : ''
            })
        });
        if (res.ok) {
            if (window.smpToast) window.smpToast('Đã lưu cài đặt hồ sơ công khai!', 'success');
        } else {
            const d = await res.json().catch(() => ({}));
            if (window.smpToast) window.smpToast(d.detail || 'Không thể lưu cài đặt.', 'error');
        }
    } catch (e) {
        if (window.smpToast) window.smpToast('Lỗi kết nối khi lưu cài đặt.', 'error');
    } finally {
        if (btn) btn.disabled = false;
    }
};

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', window.smpInitProfile);
} else {
    window.smpInitProfile();
}

// ============================================
// TAB NAVIGATION
// ============================================
window.switchMainTab = function(tab) {
    const tabBtns = document.querySelectorAll('.prof-tab-btn[data-tab]');
    tabBtns.forEach(btn => {
        if (btn.getAttribute('data-tab') === tab) {
            btn.classList.add('active');
        } else {
            btn.classList.remove('active');
        }
    });

    const overviewSec = document.getElementById('tab-sec-overview');
    const publicSec = document.getElementById('tab-sec-public');
    const settingsSec = document.getElementById('tab-sec-settings');
    const adminSec = document.getElementById('admin-dashboard-section');

    if (overviewSec) overviewSec.style.display = 'none';
    if (publicSec) publicSec.style.display = 'none';
    if (settingsSec) settingsSec.style.display = 'none';
    if (adminSec) adminSec.style.display = 'none';

    if (tab === 'overview' && overviewSec) {
        overviewSec.style.display = 'block';
    } else if (tab === 'public' && publicSec) {
        publicSec.style.display = 'block';
    } else if (tab === 'settings' && settingsSec) {
        settingsSec.style.display = 'block';
    } else if (tab === 'admin' && adminSec) {
        adminSec.style.display = 'block';
        loadAdminDashboard();
    }
};

window.switchProfileTab = function(tab) {
    if (tab === 'user') window.switchMainTab('overview');
    else window.switchMainTab(tab);
};

// ============================================
// HEATMAP & STREAK LOGIC
// ============================================
function formatDateYMD(d) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
}

function getVisitHeatmapLevel(count) {
    if (count >= 9) return 5; // 9–10+ lượt (cao nhất)
    if (count >= 7) return 4; // 7–8 lượt
    if (count >= 5) return 3; // 5–6 lượt
    if (count >= 3) return 2; // 3–4 lượt
    if (count >= 1) return 1; // 1–2 lượt
    return 0;
}

function getMergedVisitDict(activities) {
    const actDict = {};
    (activities || []).forEach(a => {
        actDict[a.date] = Math.max(actDict[a.date] || 0, a.solve_count || 0);
    });
    try {
        const u = localStorage.getItem('smp_username') || 'guest';
        const localVisits = JSON.parse(localStorage.getItem(`smp_web_visits_${u}`) || '{}');
        Object.keys(localVisits).forEach(dateStr => {
            actDict[dateStr] = Math.max(actDict[dateStr] || 0, localVisits[dateStr] || 0);
        });
    } catch (e) {}
    return actDict;
}

function renderHeatmapGrid(heatmap, actDict) {
    if (!heatmap) return;
    heatmap.innerHTML = '';

    // 52 weeks * 7 days = 364 cells aligned to Monday..Sunday
    const now = new Date();
    const currentDayOfWeek = (now.getDay() + 6) % 7; // Mon=0, Sun=6

    const endDate = new Date(now);
    endDate.setDate(now.getDate() + (6 - currentDayOfWeek)); // Sunday of current week

    const startDate = new Date(endDate);
    startDate.setDate(endDate.getDate() - (52 * 7 - 1)); // Monday 51 weeks before

    const tooltip = document.getElementById('prof-heatmap-tooltip');

    function positionTooltip(e) {
        if (!tooltip) return;
        tooltip.style.left = `${e.clientX}px`;
        tooltip.style.top = `${e.clientY - 12}px`;
    }

    for (let i = 0; i < 364; i++) {
        const d = new Date(startDate);
        d.setDate(startDate.getDate() + i);
        const dateStr = formatDateYMD(d);
        const count = actDict[dateStr] || 0;
        const level = getVisitHeatmapLevel(count);

        const cell = document.createElement('div');
        cell.className = 'heatmap-cell';
        cell.setAttribute('data-level', level);
        cell.setAttribute('data-date', dateStr);
        cell.setAttribute('data-count', count);

        if (tooltip) {
            cell.addEventListener('mouseenter', (e) => {
                const countText = `${count} lượt truy cập`;
                tooltip.textContent = `${dateStr} · ${countText}`;
                tooltip.style.display = 'block';
                positionTooltip(e);
            });
            cell.addEventListener('mousemove', (e) => {
                positionTooltip(e);
            });
            cell.addEventListener('mouseleave', () => {
                tooltip.style.display = 'none';
            });
        }

        heatmap.appendChild(cell);
    }
}

function renderHeatmap(activities) {
    const heatmap = document.getElementById('activity-heatmap');
    if (!heatmap) return;
    renderHeatmapGrid(heatmap, getMergedVisitDict(activities));
}

function calculateAndRenderStreaks(activities) {
    const actDict = getMergedVisitDict(activities);
    let totalSolved = 0;
    Object.values(actDict).forEach(v => {
        totalSolved += (v || 0);
    });

    const now = new Date();
    const todayStr = formatDateYMD(now);
    
    const yesterday = new Date(now);
    yesterday.setDate(now.getDate() - 1);
    const yesterdayStr = formatDateYMD(yesterday);

    // 1. Current streak calculation
    let currentStreak = 0;
    let checkDate = null;
    if ((actDict[todayStr] || 0) > 0) {
        checkDate = new Date(now);
    } else if ((actDict[yesterdayStr] || 0) > 0) {
        checkDate = yesterday;
    }

    if (checkDate) {
        for (let i = 0; i < 365; i++) {
            const d = new Date(checkDate);
            d.setDate(checkDate.getDate() - i);
            const dateStr = formatDateYMD(d);
            if ((actDict[dateStr] || 0) > 0) {
                currentStreak++;
            } else {
                break;
            }
        }
    }

    // 2. Max streak calculation in past 365 days
    let maxStreak = 0;
    let tempStreak = 0;
    for (let i = 364; i >= 0; i--) {
        const d = new Date(now);
        d.setDate(now.getDate() - i);
        const dateStr = formatDateYMD(d);
        if ((actDict[dateStr] || 0) > 0) {
            tempStreak++;
            if (tempStreak > maxStreak) maxStreak = tempStreak;
        } else {
            tempStreak = 0;
        }
    }

    // 3. Render into DOM
    const summaryEl = document.getElementById('heatmap-summary');
    if (summaryEl) summaryEl.textContent = `${totalSolved} lượt truy cập trong 12 tháng qua`;

    const streakEl = document.getElementById('stat-streak');
    if (streakEl) streakEl.textContent = currentStreak;

    const streakHintEl = document.getElementById('stat-streak-hint');
    if (streakHintEl) streakHintEl.textContent = `Kỷ lục: ${maxStreak} ngày`;

    const solvedEl = document.getElementById('stat-solved');
    if (solvedEl) solvedEl.textContent = totalSolved;

    const solvedHintEl = document.getElementById('stat-solved-hint');
    if (solvedHintEl) solvedHintEl.textContent = totalSolved > 0 ? 'Đã hoàn thành' : 'Chưa có bài nào';

    const maxStreakEl = document.getElementById('stat-max-streak');
    if (maxStreakEl) maxStreakEl.textContent = maxStreak;

    const maxStreakHintEl = document.getElementById('stat-max-streak-hint');
    if (maxStreakHintEl) {
        maxStreakHintEl.textContent = maxStreak > 0 ? (maxStreak >= 7 ? 'Phong độ xuất sắc' : 'Duy trì phong độ') : 'Chưa xếp hạng';
    }
}

// ============================================
// STREAK GUIDE MODAL
// ============================================
window.toggleStreakGuide = function() {
    const modal = document.getElementById('streak-guide-modal');
    if (!modal) return;
    const isShowing = modal.style.display === 'flex';
    if (isShowing) {
        modal.style.opacity = '0';
        if (modal.children[0]) modal.children[0].style.transform = 'translateY(20px)';
        setTimeout(() => { modal.style.display = 'none'; }, 200);
    } else {
        modal.style.display = 'flex';
        requestAnimationFrame(() => {
            modal.style.opacity = '1';
            if (modal.children[0]) modal.children[0].style.transform = 'translateY(0)';
        });
    }
};

// ============================================
// SETTINGS: THEME, USERNAME, PASSWORD, DELETE
// ============================================
window.renderProfileThemeMenu = function() {
    const menu = document.getElementById('prof-theme-menu');
    if (!menu || !window.ThemeManager || !window.ThemeManager.THEME_META) return;
    if (menu.dataset.rendered === '1') return;

    menu.innerHTML = window.ThemeManager.THEME_META.map(item => `
        <button type="button" class="smp-theme-option" role="option" data-theme="${item.id}" onclick="selectProfileTheme('${item.id}')">
            <span class="smp-swatch-group">
                ${item.swatches.map(c => `<span class="smp-swatch-dot" style="background:${c};"></span>`).join('')}
            </span>
            <span class="smp-theme-opt-text">
                <span class="smp-theme-opt-name">${item.label}</span>
                <span class="smp-theme-opt-desc">${item.desc}</span>
            </span>
            <svg class="smp-theme-check" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>
        </button>
    `).join('');
    menu.dataset.rendered = '1';
};

window.toggleProfileThemeMenu = function(evt) {
    if (evt) evt.stopPropagation();
    window.renderProfileThemeMenu();
    const dd = document.getElementById('prof-theme-dropdown');
    const trigger = document.getElementById('prof-theme-trigger');
    if (!dd) return;
    const isOpen = dd.classList.toggle('open');
    if (trigger) trigger.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    if (isOpen) window.syncProfileThemeButtons();
};

document.addEventListener('click', function(e) {
    const dd = document.getElementById('prof-theme-dropdown');
    if (!dd || !dd.classList.contains('open')) return;
    if (!dd.contains(e.target)) {
        dd.classList.remove('open');
        const trigger = document.getElementById('prof-theme-trigger');
        if (trigger) trigger.setAttribute('aria-expanded', 'false');
    }
});

window.selectProfileTheme = function(theme) {
    if (window.ThemeManager) {
        window.ThemeManager.set(theme);
    } else if (window.DarkMode) {
        if (theme === 'dark') window.DarkMode.enable();
        else window.DarkMode.disable();
    }
    const dd = document.getElementById('prof-theme-dropdown');
    const trigger = document.getElementById('prof-theme-trigger');
    if (dd) dd.classList.remove('open');
    if (trigger) trigger.setAttribute('aria-expanded', 'false');
    window.syncProfileThemeButtons(theme);
    updateThemePreference(theme);
};

window.syncProfileThemeButtons = function(theme) {
    if (!theme) {
        theme = (window.ThemeManager && window.ThemeManager.get) ? window.ThemeManager.get() : (function(){
            var s = localStorage.getItem('smp-theme');
            var d = localStorage.getItem('smp-dark-mode');
            return s || (d !== null ? (d === 'true' ? 'dark' : 'light') : 'parchment');
        })();
    }
    window.renderProfileThemeMenu();
    if (window.ThemeManager && window.ThemeManager.getMeta) {
        const meta = window.ThemeManager.getMeta(theme);
        const labelEl = document.getElementById('prof-theme-trigger-label');
        const swatchEl = document.getElementById('prof-theme-trigger-swatches');
        if (labelEl) labelEl.textContent = meta.label;
        if (swatchEl) {
            swatchEl.innerHTML = meta.swatches.map(c => `<span class="smp-swatch-dot" style="background:${c};"></span>`).join('');
        }
    }
    document.querySelectorAll('.prof-theme-btn, .smp-theme-option').forEach(btn => {
        if (btn.getAttribute('data-theme') === theme) {
            btn.classList.add('active');
            btn.setAttribute('aria-selected', 'true');
        } else {
            btn.classList.remove('active');
            btn.setAttribute('aria-selected', 'false');
        }
    });
};

window.toggleProfileThemeSwitch = function(checkbox) {
    const isDark = checkbox.checked;
    window.selectProfileTheme(isDark ? 'dark' : 'light');
};

async function updateThemePreference(theme) {
    const token = localStorage.getItem('smp_access_token');
    const API_BASE_URL = (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') ? '' : 'https://smp-backend-kcwn.onrender.com';
    if (!token) return;
    
    try {
        await fetch(`${API_BASE_URL}/api/activity/settings/theme`, {
            method: 'PUT',
            headers: { 
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ theme })
        });
    } catch (e) {
        console.error("Failed to update theme remotely", e);
    }
}

async function handleUpdateUsername(e) {
    e.preventDefault();
    const token = localStorage.getItem('smp_access_token');
    const input = document.getElementById('new-username');
    const btn = document.getElementById('btn-username');
    const msg = document.getElementById('msg-username');
    const API_BASE_URL = (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') ? '' : 'https://smp-backend-kcwn.onrender.com';
    
    if (!input || !token) return;
    btn.disabled = true;
    msg.style.display = 'none';
    
    try {
        const res = await fetch(`${API_BASE_URL}/api/activity/settings/username`, {
            method: 'PUT',
            headers: { 
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ new_username: input.value.trim() })
        });
        const data = await res.json();
        
        if (!res.ok) throw new Error(data.detail || "Đổi tên thất bại.");
        
        msg.textContent = data.message || "Cập nhật tên thành công!";
        msg.className = 'msg success';
        msg.style.display = 'block';
        
        localStorage.setItem('smp_username', data.new_username);
        
        const usernameEl = document.getElementById('profile-username');
        if (usernameEl) usernameEl.textContent = data.new_username;

        const avatarEl = document.getElementById('profile-avatar');
        if (avatarEl) avatarEl.textContent = data.new_username.charAt(0).toUpperCase();

        const submetaEl = document.getElementById('profile-submeta');
        if (submetaEl) {
            const currentSubmeta = submetaEl.textContent;
            const joinPart = currentSubmeta.includes('·') ? currentSubmeta.split('·')[1].trim() : 'tham gia 2026-03';
            submetaEl.textContent = `@${data.new_username.toLowerCase()} · ${joinPart}`;
        }
        
        if (window.applyAuthUI) window.applyAuthUI(data.new_username);
        
    } catch (err) {
        msg.textContent = err.message;
        msg.className = 'msg error';
        msg.style.display = 'block';
    } finally {
        btn.disabled = false;
    }
}

async function handleUpdatePassword(e) {
    e.preventDefault();
    const token = localStorage.getItem('smp_access_token');
    const oldP = document.getElementById('old-password').value;
    const newP = document.getElementById('new-password').value;
    const btn = document.getElementById('btn-password');
    const msg = document.getElementById('msg-password');
    const API_BASE_URL = (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') ? '' : 'https://smp-backend-kcwn.onrender.com';
    
    btn.disabled = true;
    msg.style.display = 'none';
    
    try {
        const res = await fetch(`${API_BASE_URL}/api/activity/settings/password`, {
            method: 'PUT',
            headers: { 
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ old_password: oldP, new_password: newP })
        });
        const data = await res.json();
        
        if (!res.ok) throw new Error(data.detail || "Đổi mật khẩu thất bại.");
        
        msg.textContent = data.message || "Đổi mật khẩu thành công!";
        msg.className = 'msg success';
        msg.style.display = 'block';
        
        document.getElementById('old-password').value = '';
        document.getElementById('new-password').value = '';
        
    } catch (err) {
        msg.textContent = err.message;
        msg.className = 'msg error';
        msg.style.display = 'block';
    } finally {
        btn.disabled = false;
    }
}

window.handleDeleteAccount = async function() {
    const confirmed = window.smpConfirm
        ? await window.smpConfirm('Xóa tài khoản', 'CẢNH BÁO: Bạn có chắc chắn muốn xóa tài khoản này không? Hành động này không thể hoàn tác. Mọi điểm thưởng, chuỗi ngày và thông tin cá nhân sẽ bị xóa vĩnh viễn.')
        : confirm("CẢNH BÁO: Bạn có chắc chắn muốn xóa tài khoản này không?\n\nHành động này không thể hoàn tác. Mọi điểm thưởng, chuỗi ngày và thông tin cá nhân sẽ bị xóa vĩnh viễn.");
    if (!confirmed) return;
    
    const doubleConfirm = prompt("Vui lòng nhập 'XÓA' để xác nhận xóa tài khoản:");
    if (doubleConfirm !== 'XÓA') {
        if (window.smpToast) window.smpToast("Thao tác đã được hủy.", "info"); else alert("Thao tác đã được hủy.");
        return;
    }
    
    const token = localStorage.getItem('smp_access_token');
    const API_BASE_URL = (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') ? '' : 'https://smp-backend-kcwn.onrender.com';
    
    try {
        const res = await fetch(`${API_BASE_URL}/api/auth/me`, {
            method: 'DELETE',
            headers: { 'Authorization': `Bearer ${token}` }
        });
        if (res.ok) {
            if (window.smpToast) window.smpToast("Tài khoản của bạn đã được xóa thành công.", "success"); else alert("Tài khoản của bạn đã được xóa thành công.");
            if (window.handleLogout) {
                window.handleLogout();
            } else {
                localStorage.removeItem('smp_access_token');
                localStorage.removeItem('smp_username');
                window.location.href = '/home.html';
            }
        } else {
            const data = await res.json().catch(() => ({}));
            if (window.smpToast) window.smpToast("Không thể xóa tài khoản: " + (data.detail || "Vui lòng liên hệ quản trị viên."), "error"); else alert("Không thể xóa tài khoản: " + (data.detail || "Vui lòng liên hệ quản trị viên."));
        }
    } catch (err) {
        console.error("Delete account error:", err);
        if (window.smpToast) window.smpToast("Lỗi kết nối khi gửi yêu cầu xóa tài khoản.", "error"); else alert("Lỗi kết nối khi gửi yêu cầu xóa tài khoản.");
    }
};

// ============================================
// ADMIN DASHBOARD LOGIC
// ============================================
let allAdminUsers = [];
let adminTrafficData = null;
let currentTrafficMode = 'daily';
let currentInspectorUserId = null;

async function checkAdminAccess(token, API_BASE_URL) {
    try {
        const res = await fetch(`${API_BASE_URL}/api/admin/stats`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        if (res.ok) {
            const adminTabBtn = document.getElementById('tab-btn-admin');
            if (adminTabBtn) adminTabBtn.style.display = 'inline-block';
        }
    } catch (e) {
        // Not admin or network error
    }
}

async function loadAdminDashboard(isManual = false) {
    const token = localStorage.getItem('smp_access_token');
    const API_BASE_URL = (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') ? '' : 'https://smp-backend-kcwn.onrender.com';
    const refreshBtn = document.getElementById('admin-refresh-btn');
    if (isManual && refreshBtn) {
        refreshBtn.disabled = true;
        refreshBtn.textContent = 'Đang tải...';
    }
    
    try {
        const [statsRes, usersRes, trafficRes, modRes] = await Promise.all([
            fetch(`${API_BASE_URL}/api/admin/stats`, { headers: { 'Authorization': `Bearer ${token}` } }),
            fetch(`${API_BASE_URL}/api/admin/users`, { headers: { 'Authorization': `Bearer ${token}` } }),
            fetch(`${API_BASE_URL}/api/admin/traffic`, { headers: { 'Authorization': `Bearer ${token}` } }),
            fetch(`${API_BASE_URL}/api/admin/recent-activity`, { headers: { 'Authorization': `Bearer ${token}` } })
        ]);
        
        if (statsRes.ok) {
            const stats = await statsRes.json();
            document.getElementById('admin-stat-users').textContent = stats.total_users;
            document.getElementById('admin-stat-comments').textContent = stats.total_comments;
            document.getElementById('admin-stat-flagged').textContent = stats.flagged_users;
        }
        
        if (usersRes.ok) {
            allAdminUsers = await usersRes.json();
            renderAdminUsers(allAdminUsers);
        }

        if (trafficRes.ok) {
            adminTrafficData = await trafficRes.json();
            renderAdminTrafficSummary();
            renderAdminTrafficTable();
        }
        if (modRes && modRes.ok) {
            renderAdminModeration(await modRes.json());
        }
    } catch (e) {
        console.error("Failed to load admin data", e);
    } finally {
        if (refreshBtn) {
            refreshBtn.disabled = false;
            refreshBtn.textContent = '↻ Làm mới';
        }
    }
}

function renderAdminTrafficSummary() {
    if (!adminTrafficData) return;
    const t = adminTrafficData.today || { hits: 0, unique: 0 };
    const m = adminTrafficData.this_month || { hits: 0, unique: 0 };
    const y = adminTrafficData.this_year || { hits: 0, unique: 0 };

    const setTxt = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
    setTxt('admin-traffic-today', t.hits.toLocaleString('vi-VN'));
    setTxt('admin-traffic-today-uniq', `${t.unique.toLocaleString('vi-VN')} khách truy cập`);
    setTxt('admin-traffic-month', m.hits.toLocaleString('vi-VN'));
    setTxt('admin-traffic-month-uniq', `${m.unique.toLocaleString('vi-VN')} lượt khách/ngày`);
    setTxt('admin-traffic-year', y.hits.toLocaleString('vi-VN'));
    setTxt('admin-traffic-year-uniq', `${y.unique.toLocaleString('vi-VN')} lượt khách/ngày`);

    // Đang online + thiết bị + phiên hôm nay
    setTxt('admin-traffic-online', (adminTrafficData.online_now || 0).toLocaleString('vi-VN'));
    const mob = t.mobile || 0, desk = t.desktop || 0;
    const devTotal = mob + desk;
    const devEl = document.getElementById('admin-traffic-device');
    if (devEl) {
        if (devTotal > 0) {
            const mobIcon = '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display:inline-block;vertical-align:-2px;margin-right:3px;" aria-hidden="true"><rect width="14" height="20" x="5" y="2" rx="2" ry="2"/><path d="M12 18h.01"/></svg>';
            const deskIcon = '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display:inline-block;vertical-align:-2px;margin-right:3px;" aria-hidden="true"><rect width="18" height="12" x="3" y="4" rx="2"/><line x1="2" x2="22" y1="20" y2="20"/></svg>';
            devEl.innerHTML = `${mobIcon}${Math.round(mob / devTotal * 100)}% · ${deskIcon}${Math.round(desk / devTotal * 100)}%`;
        } else {
            devEl.textContent = '—';
        }
    }
    setTxt('admin-traffic-sessions', `${(t.sessions || 0).toLocaleString('vi-VN')} phiên truy cập`);

    renderAdminTrafficChart();
    renderAdminTopPages();
    renderAdminOnlinePages();
}

window.toggleOnlinePagesBox = function() {
    const box = document.getElementById('admin-online-pages-box');
    if (!box) return;
    box.style.display = box.style.display === 'none' ? 'block' : 'none';
};

function renderAdminOnlinePages() {
    const box = document.getElementById('admin-online-pages-box');
    if (!box || !adminTrafficData) return;
    const pages = adminTrafficData.online_pages || [];
    if (pages.length === 0) {
        box.innerHTML = '<div style="color: var(--prof-muted);">Hiện chưa có ai đang hoạt động trong 5 phút qua.</div>';
        return;
    }
    const esc = (s) => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    box.innerHTML = `<div style="font-size: 0.78rem; color: var(--prof-muted); margin-bottom: 6px;">Đang xem trực tiếp:</div>` + pages.map(p => `
        <div style="display:flex; justify-content:space-between; gap:10px; padding: 4px 0;">
            <a href="${esc(p.path)}" target="_blank" rel="noopener" style="color: var(--prof-ink); text-decoration:none; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${esc(p.path)}</a>
            <strong style="flex-shrink:0; color: var(--prof-accent);">${p.count}</strong>
        </div>`).join('');
}

function renderAdminTrafficChart() {
    const el = document.getElementById('admin-traffic-chart');
    const titleEl = document.getElementById('admin-traffic-chart-title');
    const labelsEl = document.getElementById('admin-traffic-chart-labels');
    if (!el || !adminTrafficData) return;
    if (titleEl) {
        titleEl.textContent = currentTrafficMode === 'daily'
            ? 'Lượt truy cập 30 ngày gần nhất'
            : (currentTrafficMode === 'monthly' ? 'Lượt truy cập 12 tháng gần nhất' : 'Lượt truy cập theo năm');
    }
    const rows = (adminTrafficData[currentTrafficMode] || []).slice(0, 30).reverse();
    if (rows.length === 0) {
        el.innerHTML = '<div style="color: var(--prof-muted); font-size: 0.8rem;">Chưa có dữ liệu.</div>';
        if (labelsEl) labelsEl.innerHTML = '';
        return;
    }
    const maxHits = Math.max(1, ...rows.map(r => r.hits || 0));
    el.innerHTML = rows.map(r => {
        const h = Math.max(3, Math.round(((r.hits || 0) / maxHits) * 100));
        return `<div title="${r.period}: ${(r.hits || 0).toLocaleString('vi-VN')} lượt · ${(r.unique || 0).toLocaleString('vi-VN')} khách" style="flex:1; min-width:3px; height:${h}%; background: var(--prof-accent, #0284c7); opacity:0.85; border-radius: 2px 2px 0 0;"></div>`;
    }).join('');
    if (labelsEl) {
        const first = rows[0].period;
        const mid = rows.length >= 3 ? rows[Math.floor(rows.length / 2)].period : '';
        const last = rows.length >= 2 ? rows[rows.length - 1].period : '';
        labelsEl.innerHTML = `<span>${first}</span><span>${mid}</span><span>${last}</span>`;
    }
}

function renderAdminTopPages() {
    const el = document.getElementById('admin-top-pages');
    if (!el || !adminTrafficData) return;
    const pages = adminTrafficData.top_pages || [];
    if (pages.length === 0) {
        el.innerHTML = '<div style="padding: 12px; color: var(--prof-muted); text-align:center;">Chưa có dữ liệu.</div>';
        return;
    }
    const esc = (s) => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    el.innerHTML = pages.map((p, i) => `
        <div style="display:flex; justify-content:space-between; gap:10px; padding: 8px 12px; ${i ? 'border-top: 1px solid var(--prof-line);' : ''}">
            <a href="${esc(p.path)}" target="_blank" rel="noopener" style="color: var(--prof-ink); text-decoration:none; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${i + 1}. ${esc(p.path)}</a>
            <strong style="flex-shrink:0;">${(p.hits || 0).toLocaleString('vi-VN')}</strong>
        </div>`).join('');
}

window.switchAdminTrafficTab = function(mode) {
    currentTrafficMode = mode;
    document.querySelectorAll('.admin-traffic-tab').forEach(btn => {
        const isActive = btn.dataset.mode === mode;
        btn.classList.toggle('active', isActive);
        btn.style.fontWeight = isActive ? '700' : '400';
        btn.style.borderColor = isActive ? 'var(--prof-accent)' : '';
        btn.style.color = isActive ? 'var(--prof-accent)' : '';
    });
    const colEl = document.getElementById('admin-traffic-col-period');
    if (colEl) {
        colEl.textContent = mode === 'daily' ? 'Ngày' : (mode === 'monthly' ? 'Tháng' : 'Năm');
    }
    renderAdminTrafficChart();
    renderAdminTrafficTable();
};

function renderAdminTrafficTable() {
    const tbody = document.getElementById('admin-traffic-tbody');
    if (!tbody || !adminTrafficData) return;
    const rows = adminTrafficData[currentTrafficMode] || [];
    if (rows.length === 0) {
        tbody.innerHTML = '<tr><td colspan="4" style="text-align:center; color: var(--prof-muted); padding: 16px;">Chưa có dữ liệu truy cập.</td></tr>';
        return;
    }
    const maxHits = Math.max(1, ...rows.map(r => r.hits || 0));
    tbody.innerHTML = rows.map(r => {
        const pct = Math.round(((r.hits || 0) / maxHits) * 100);
        return `
            <tr>
                <td style="font-family: monospace; font-weight: 600; color: var(--prof-ink);">${r.period}</td>
                <td style="font-weight: 600;">${(r.hits || 0).toLocaleString('vi-VN')}</td>
                <td style="color: var(--prof-muted);">${(r.unique || 0).toLocaleString('vi-VN')}</td>
                <td>
                    <div style="width: 100%; height: 8px; background: rgba(128,128,128,0.15); border-radius: 4px; overflow: hidden;">
                        <div style="width: ${pct}%; height: 100%; background: var(--prof-accent, #0284c7); border-radius: 4px;"></div>
                    </div>
                </td>
            </tr>
        `;
    }).join('');
}

window.filterAdminUsers = function(query) {
    const searchEl = document.getElementById('admin-search-user');
    const filterEl = document.getElementById('admin-user-filter');
    const q = (typeof query === 'string' ? query : (searchEl ? searchEl.value : '')).toLowerCase();
    const mode = filterEl ? filterEl.value : 'all';
    let filtered = allAdminUsers.filter(u =>
        u.username.toLowerCase().includes(q) ||
        (u.email && u.email.toLowerCase().includes(q))
    );
    if (mode === 'flagged') filtered = filtered.filter(u => u.flagged);
    else if (mode === 'suspended') filtered = filtered.filter(u => u.is_suspended);
    else if (mode === 'points') filtered = [...filtered].sort((a, b) => (b.points || 0) - (a.points || 0));
    renderAdminUsers(filtered);
};

function renderAdminModeration(items) {
    const el = document.getElementById('admin-moderation-list');
    if (!el) return;
    if (!Array.isArray(items) || items.length === 0) {
        el.innerHTML = '<div style="padding: 14px; text-align: center; color: var(--prof-muted);">Chưa có hoạt động nào.</div>';
        return;
    }
    const esc = (s) => String(s || '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    const kindLabel = { comment: 'Bình luận bài viết', forum_reply: 'Bình luận Forum', forum_thread: 'Chủ đề Forum' };
    el.innerHTML = items.map((it, idx) => {
        const dt = it.createdAt ? new Date(it.createdAt.endsWith('Z') ? it.createdAt : it.createdAt + 'Z').toLocaleString('vi-VN') : '';
        const link = it.kind === 'comment'
            ? ''
            : `<a href="/pages/forum.html?threadId=${encodeURIComponent(it.parent_id)}" target="_blank" rel="noopener" style="color: var(--prof-accent); text-decoration: none; font-size: 0.78rem;">Xem ↗</a>`;
        return `
            <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:12px; padding: 10px 14px; ${idx ? 'border-top: 1px solid var(--prof-line);' : ''}">
                <div style="min-width: 0; flex: 1;">
                    <div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap; margin-bottom: 4px; font-size: 0.78rem;">
                        <span style="padding: 1px 6px; border-radius: 4px; background: rgba(128,128,128,0.14); font-weight: 600;">${kindLabel[it.kind] || it.kind}</span>
                        <strong>${esc(it.author_name)}</strong>
                        <span style="color: var(--prof-muted);">${dt}</span>
                        ${link}
                    </div>
                    <div style="color: var(--prof-ink); word-break: break-word;">${esc(it.content)}</div>
                </div>
                <button type="button" class="prof-btn-edit" style="color:#e74c3c; border-color:rgba(231,76,60,0.4); flex-shrink:0;" onclick="deleteAdminModerationItem('${it.kind}','${it.id}')">Xóa</button>
            </div>
        `;
    }).join('');
}

window.deleteAdminModerationItem = async function(kind, id) {
    if (window.smpConfirm ? !(await window.smpConfirm('Xóa nội dung', 'Xác nhận xóa nội dung này?')) : !confirm('Xác nhận xóa nội dung này?')) return;
    const token = localStorage.getItem('smp_access_token');
    const API_BASE_URL = (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') ? '' : 'https://smp-backend-kcwn.onrender.com';
    try {
        const res = await fetch(`${API_BASE_URL}/api/admin/moderation/${kind}/${encodeURIComponent(id)}`, {
            method: 'DELETE',
            headers: { 'Authorization': `Bearer ${token}` }
        });
        if (!res.ok) {
            const d = await res.json().catch(() => ({}));
            throw new Error(d.detail || 'Không thể xóa.');
        }
        loadAdminDashboard(true);
    } catch (e) {
        if (window.smpToast) window.smpToast(e.message, "error"); else alert(e.message);
    }
};

function renderAdminUsers(users) {
    const tbody = document.getElementById('admin-users-tbody');
    if (!tbody) return;
    tbody.innerHTML = '';
    
    users.forEach(u => {
        const tr = document.createElement('tr');
        
        let statusHtml = '<span class="admin-badge badge-normal">Bình thường</span>';
        if (u.is_suspended) {
            statusHtml = '<span class="admin-badge badge-suspended">Đã khóa</span>';
        } else if (u.flagged) {
            statusHtml = '<span class="admin-badge badge-flagged">Cảnh báo</span>';
        }
        
        const shortId = u.id.substring(u.id.length - 6);
        
        tr.innerHTML = `
            <td style="color: var(--prof-muted); font-family: monospace;">...${shortId}</td>
            <td style="font-weight: bold; color: var(--prof-ink);">${escapeHtml(u.username)}</td>
            <td>${u.points}</td>
            <td>${typeof u.streak === 'number' ? u.streak : '-'}</td>
            <td>${statusHtml}</td>
            <td>
                <button class="prof-btn-edit" onclick="openUserInspector('${u.id}')">Kiểm Tra</button>
            </td>
        `;
        tbody.appendChild(tr);
    });
}

window.openUserInspector = async function(userId) {
    currentInspectorUserId = userId;
    const token = localStorage.getItem('smp_access_token');
    const API_BASE_URL = (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') ? '' : 'https://smp-backend-kcwn.onrender.com';
    
    try {
        const res = await fetch(`${API_BASE_URL}/api/admin/users/${userId}/detail`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        
        if (!res.ok) throw new Error("Failed to load user details");
        const data = await res.json();
        
        const user = data.profile || {};
        document.getElementById('insp-avatar').textContent = user.username ? user.username.charAt(0).toUpperCase() : 'U';
        document.getElementById('insp-username').textContent = user.username || 'Unknown';
        document.getElementById('insp-email').textContent = user.email || 'No email';
        document.getElementById('insp-joined').textContent = user.createdAt ? new Date(user.createdAt).toLocaleDateString('vi-VN') : '—';
        document.getElementById('insp-points').textContent = user.points ?? 0;
        
        const activitiesList = Array.isArray(data.activities) ? data.activities : [];
        const actDict = {};
        activitiesList.forEach(a => {
            const val = a.solve_count ?? a.visit_count ?? a.count ?? 0;
            actDict[a.date] = Math.max(actDict[a.date] || 0, val);
        });

        // Streak calculation
        let currentStreak = 0;
        if (activitiesList.length > 0) {
            const today = new Date();
            for (let i = 0; i < 365; i++) {
                const d = new Date(today);
                d.setDate(today.getDate() - i);
                const dateStr = formatDateYMD(d);
                if ((actDict[dateStr] || 0) > 0) {
                    currentStreak++;
                } else if (i !== 0) {
                    break;
                }
            }
        }
        document.getElementById('insp-streak').textContent = currentStreak;
        
        const anomaly = document.getElementById('insp-anomaly');
        if (user.flagged) {
            anomaly.style.display = 'block';
            document.getElementById('insp-anomaly-msg').textContent = `Lý do: ${user.flagged_reason || 'Không có'}`;
        } else if (user.is_suspended) {
            anomaly.style.display = 'block';
            document.getElementById('insp-anomaly-msg').textContent = `Tài khoản này đã bị KHÓA.`;
        } else {
            anomaly.style.display = 'none';
        }
        
        document.getElementById('insp-flag-chk').checked = !!user.flagged;
        document.getElementById('insp-flag-reason-container').style.display = user.flagged ? 'block' : 'none';
        document.getElementById('insp-flag-reason').value = user.flagged_reason || '';
        document.getElementById('insp-suspend-chk').checked = !!user.is_suspended;
        document.getElementById('insp-adjust-points').value = '';
        
        // Render Heatmap in Inspector (dùng chung lưới 364 ô căn Thứ 2..CN & tooltip)
        renderHeatmapGrid(document.getElementById('insp-heatmap'), actDict);
        
        // Render comments
        const commentsList = document.getElementById('insp-comments-list');
        commentsList.innerHTML = '';
        if (data.recent_comments && data.recent_comments.length > 0) {
            data.recent_comments.forEach(c => {
                const div = document.createElement('div');
                div.className = 'comment-item';
                div.innerHTML = `
                    <div style="font-size: 0.8rem; color: var(--prof-muted); margin-bottom: 4px;">
                        ${new Date(c.createdAt).toLocaleString('vi-VN')}
                    </div>
                    <div style="color: var(--prof-ink); margin-bottom: 4px;">${escapeHtml(c.content)}</div>
                `;
                commentsList.appendChild(div);
            });
        } else {
            commentsList.innerHTML = '<div style="color: var(--prof-muted); font-size: 0.9rem;">Chưa có bình luận nào.</div>';
        }
        
        document.getElementById('admin-inspector-modal').style.display = 'flex';
        
    } catch (e) {
        console.error("Error opening inspector", e);
        if (window.smpToast) window.smpToast("Có lỗi xảy ra khi tải dữ liệu người dùng.", "error"); else alert("Có lỗi xảy ra khi tải dữ liệu người dùng.");
    }
};

window.closeUserInspector = function() {
    document.getElementById('admin-inspector-modal').style.display = 'none';
    currentInspectorUserId = null;
};

window.submitFlag = async function() {
    if (!currentInspectorUserId) return;
    const isFlagged = document.getElementById('insp-flag-chk').checked;
    const reason = document.getElementById('insp-flag-reason').value;
    
    await adminPostRequest(`/api/admin/users/${currentInspectorUserId}/flag`, {
        flagged: isFlagged,
        reason: reason
    });
};

window.submitSuspend = async function() {
    if (!currentInspectorUserId) return;
    const isSuspended = document.getElementById('insp-suspend-chk').checked;
    
    await adminPostRequest(`/api/admin/users/${currentInspectorUserId}/suspend`, {
        is_suspended: isSuspended
    });
};

window.submitAdjustPoints = async function() {
    if (!currentInspectorUserId) return;
    const pointsDiff = parseInt(document.getElementById('insp-adjust-points').value);
    if (!pointsDiff || isNaN(pointsDiff)) return;
    
    await adminPostRequest(`/api/admin/users/${currentInspectorUserId}/adjust`, {
        points_diff: pointsDiff
    });
};

async function adminPostRequest(endpoint, body) {
    const token = localStorage.getItem('smp_access_token');
    const API_BASE_URL = (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') ? '' : 'https://smp-backend-kcwn.onrender.com';
    try {
        const res = await fetch(`${API_BASE_URL}${endpoint}`, {
            method: 'POST',
            headers: { 
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(body)
        });
        if (res.ok) {
            if (window.smpToast) window.smpToast("Thao tác thành công!", "success"); else alert("Thao tác thành công!");
            loadAdminDashboard();
            openUserInspector(currentInspectorUserId);
        } else {
            const d = await res.json();
            if (window.smpToast) window.smpToast("Lỗi: " + (d.detail || "Không rõ nguyên nhân."), "error"); else alert("Lỗi: " + (d.detail || "Không rõ nguyên nhân."));
        }
    } catch (e) {
        if (window.smpToast) window.smpToast("Lỗi kết nối.", "error"); else alert("Lỗi kết nối.");
    }
}
