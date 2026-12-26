(function () {
    const API_BASE = (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') ? '' : 'https://smp-backend-kcwn.onrender.com';

    const DEMO_ITEMS = [
        { rank: 1, username: 'KhanhLinh', points: 245, streak: 28, role: 'specialist' },
        { rank: 2, username: 'AnNguyen', points: 120, streak: 12, role: 'wikimath' },
        { rank: 3, username: 'MinhDuc', points: 96, streak: 19, role: 'member' },
        { rank: 4, username: 'ThanhHa', points: 74, streak: 7, role: 'member' },
        { rank: 5, username: 'GiaHuy', points: 52, streak: null, role: 'member' }
    ];

    function escapeHtml(s) {
        return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
        });
    }

    function renderRows(root, items, isDemo) {
        const countEl = document.getElementById('rk-count');
        if (!Array.isArray(items) || items.length === 0) {
            root.innerHTML = '<div class="rk-empty">Chưa có dữ liệu xếp hạng.</div>';
            return;
        }
        if (countEl) countEl.textContent = `${items.length} thành viên cao nhất${isDemo ? ' (bản mẫu)' : ''}`;
        const flame = '<svg xmlns="http://www.w3.org/2000/svg" width="11" height="11" viewBox="0 0 24 24" fill="currentColor" stroke="none"><path d="M12 2c.3 3.2-1.2 5.4-2.5 7-.6.8-1.5 1.8-1.5 3.3 0 1.4.8 2.6 2 3.2-.3-.8-.2-1.8.4-2.6.3-.4.8-.8 1.2-1.2.4 1.3 1.4 2.1 2 3.1.5.8.7 1.7.4 2.6 1.5-.7 2.5-2.2 2.5-4.1 0-2.6-1.5-4.7-2.6-6.2-.7-1-1.3-2.5-1.9-5.1zM12 22c-4.4 0-8-3.4-8-7.6 0-2.9 1.7-5.6 3.5-7.6.2-.2.6-.1.6.2 0 1 .2 1.8.6 2.5.7-2.7 2.2-5 3.2-7.3.1-.3.5-.3.7 0 1.7 2.9 5.4 6.6 5.4 12.2 0 4.2-2.6 7.6-6 7.6z"/></svg>';

        root.innerHTML = items.map(u => {
            const topCls = u.rank === 1 ? 'top1' : u.rank === 2 ? 'top2' : u.rank === 3 ? 'top3' : '';
            const initial = escapeHtml((u.username || '?').trim().charAt(0).toUpperCase());
            const href = isDemo ? '/user?demo=1' : `/user?u=${encodeURIComponent(u.username)}`;
            const streakHtml = (u.streak !== null && u.streak !== undefined)
                ? `<span class="rk-streak" title="Chuỗi ngày">${flame}${escapeHtml(u.streak)}</span>`
                : '';
            return `
                <a class="rk-row" href="${href}">
                    <span class="rk-pos ${topCls}">#${escapeHtml(u.rank)}</span>
                    <span class="rk-avatar">${initial}</span>
                    <span class="rk-name-wrap">
                        <span class="rk-name">${escapeHtml(u.username)}</span>
                        ${streakHtml}
                    </span>
                    <span class="rk-pts">${escapeHtml(u.points || 0)}</span>
                </a>
            `;
        }).join('');
    }

    async function loadLeaderboard() {
        const root = document.getElementById('ranking-root');
        if (!root) return;
        const params = new URLSearchParams(window.location.search);
        if (params.get('demo') === '1') {
            renderRows(root, DEMO_ITEMS, true);
            return;
        }
        try {
            const res = await fetch(`${API_BASE}/api/users/leaderboard?limit=50`);
            if (!res.ok) throw new Error('HTTP ' + res.status);
            const data = await res.json();
            renderRows(root, data.items || [], false);
        } catch (e) {
            root.innerHTML = '<div class="rk-empty">Không thể tải bảng xếp hạng lúc này.</div>';
        }
    }

    window.smpLoadLeaderboard = loadLeaderboard;
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', loadLeaderboard);
    } else {
        loadLeaderboard();
    }
    document.addEventListener('astro:page-load', loadLeaderboard);
})();
