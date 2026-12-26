// ============================================
//   SMP WEBSITE - SHARED JAVASCRIPT
//   Secret of Mathematical Principles
// ============================================

var API_BASE = 'https://smp-backend-kcwn.onrender.com';

// === EARLY THEME & SIDEBAR APPLY (áp dụng ngay lập tức trước bất kì render nào) ===
(function() {
    var ALL_THEMES = ['dark', 'parchment', 'light', 'oxford', 'midnight', 'botanical', 'espresso', 'monochrome'];
    var s = localStorage.getItem('smp-theme');
    var d = localStorage.getItem('smp-dark-mode');
    var theme = (s && ALL_THEMES.indexOf(s) !== -1) ? s : (d !== null ? (d === 'true' ? 'dark' : 'light') : 'parchment');
    if (theme !== 'light') {
        document.documentElement.classList.add(theme + '-mode');
    }
    if (document.body) {
        if (theme !== 'light') document.body.classList.add(theme + '-mode');
    } else {
        document.addEventListener('DOMContentLoaded', function() {
            var st = localStorage.getItem('smp-theme');
            var dt = localStorage.getItem('smp-dark-mode');
            var t = (st && ALL_THEMES.indexOf(st) !== -1) ? st : (dt !== null ? (dt === 'true' ? 'dark' : 'light') : 'parchment');
            if (t !== 'light') document.body.classList.add(t + '-mode');
        }, { once: true });
    }
    if (localStorage.getItem('smp-sidebar-collapsed') === 'true') {
        document.documentElement.classList.add('sidebar-collapsed');
    }
})();

// === THEME MANAGER (8 SMP Themes) ===
window.ThemeManager = {
    THEME_META: [
        { id: 'parchment',  label: 'Hàn Lâm',           desc: 'Sách giấy kem & Đỏ son',       swatches: ['#fbf5e6', '#ab3334', '#c9933e'] },
        { id: 'light',      label: 'Sáng (Cyan)',       desc: 'Trắng sạch & Xanh ngọc',       swatches: ['#fafaf8', '#009eb3', '#c9a96e'] },
        { id: 'dark',       label: 'Tối (Dark)',        desc: 'Đen dịu & Cyan sáng',          swatches: ['#141414', '#5ce1e6', '#c9a96e'] },
        { id: 'oxford',     label: 'Oxford Navy',       desc: 'Xanh hải quân & Vàng đồng',    swatches: ['#f5f7fa', '#1d4ed8', '#b48a3e'] },
        { id: 'midnight',   label: 'Midnight Editorial',desc: 'Xanh đen & Vàng hổ phách',     swatches: ['#0f172a', '#f0c040', '#5ce1e6'] },
        { id: 'botanical',  label: 'Botanical Ink',     desc: 'Kem ngà & Xanh rừng trầm',     swatches: ['#f6f6f0', '#1f6e52', '#b98b45'] },
        { id: 'espresso',   label: 'Espresso Charcoal', desc: 'Cà phê đậm & Đỏ đô ấm',        swatches: ['#191411', '#d45b5c', '#d4a359'] },
        { id: 'monochrome', label: 'Monochrome Ink',    desc: 'Đen trắng thuần khiết',        swatches: ['#fafafa', '#111111', '#8b6b3e'] }
    ],
    THEMES: ['dark', 'parchment', 'light', 'oxford', 'midnight', 'botanical', 'espresso', 'monochrome'],
    DARK_THEMES: ['dark', 'midnight', 'espresso'],

    getMeta(theme) {
        return this.THEME_META.find(m => m.id === theme) || this.THEME_META[0];
    },

    get() {
        const saved = localStorage.getItem('smp-theme');
        if (saved && this.THEMES.includes(saved)) return saved;
        const oldDark = localStorage.getItem('smp-dark-mode');
        if (oldDark !== null) return oldDark === 'true' ? 'dark' : 'light';
        return 'parchment';
    },

    set(theme, save = true) {
        if (!this.THEMES.includes(theme)) theme = 'parchment';
        const root = document.documentElement;
        const b = document.body;

        const allClasses = this.THEMES.filter(t => t !== 'light').map(t => `${t}-mode`).concat('dark-mode-pre');
        root.classList.remove(...allClasses);
        if (b) b.classList.remove(...allClasses);

        if (theme !== 'light') {
            root.classList.add(`${theme}-mode`);
            if (b) b.classList.add(`${theme}-mode`);
        }

        if (save) {
            localStorage.setItem('smp-theme', theme);
            localStorage.setItem('smp-dark-mode', this.DARK_THEMES.includes(theme) ? 'true' : 'false');
            this.syncRemote(theme);
        }

        this.updateButtons(theme);
        if (typeof window.runManimLogic === 'function' && document.getElementById('smp-logo-center')) {
            window.runManimLogic();
        }
    },

    cycle(evt) {
        const cur = this.get();
        const idx = this.THEMES.indexOf(cur);
        const next = this.THEMES[(idx + 1) % this.THEMES.length];

        const apply = () => this.set(next, true);
        const root = document.documentElement;

        this.injectTransitionStyles();

        const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (!document.startViewTransition || reduceMotion) {
            root.classList.add('theme-switching');
            apply();
            requestAnimationFrame(() => requestAnimationFrame(() => root.classList.remove('theme-switching')));
            return;
        }

        let x = window.innerWidth / 2, y = window.innerHeight / 2;
        if (evt && typeof evt.clientX === 'number' && (evt.clientX || evt.clientY)) {
            x = evt.clientX; y = evt.clientY;
        } else if (evt && evt.currentTarget && evt.currentTarget.getBoundingClientRect) {
            const r = evt.currentTarget.getBoundingClientRect();
            x = r.left + r.width / 2; y = r.top + r.height / 2;
        } else {
            const btn = document.getElementById('theme-toggle-btn') || document.getElementById('profile-dark-toggle') || document.getElementById('dark-toggle');
            if (btn) {
                const r = btn.getBoundingClientRect();
                x = r.left + r.width / 2; y = r.top + r.height / 2;
            }
        }
        const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));

        root.classList.add('theme-switching');
        try {
            const transition = document.startViewTransition(apply);
            transition.ready.then(() => {
                const anim = root.animate(
                    { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
                    { duration: 550, easing: 'cubic-bezier(0.4, 0, 0.2, 1)', pseudoElement: '::view-transition-new(root)' }
                );
                anim.addEventListener('finish', () => root.classList.remove('theme-switching'));
            }).catch(() => {
                if (transition.skipTransition) transition.skipTransition();
                root.classList.remove('theme-switching');
            });
            transition.finished.finally(() => root.classList.remove('theme-switching'));
        } catch (e) {
            apply();
            root.classList.remove('theme-switching');
        }
    },

    injectTransitionStyles() {
        if (document.getElementById('smp-theme-transition-css')) return;
        const s = document.createElement('style');
        s.id = 'smp-theme-transition-css';
        s.textContent = `
            ::view-transition-old(root), ::view-transition-new(root) {
                animation: none; mix-blend-mode: normal;
            }
            ::view-transition-new(root) { z-index: 9999; }
            ::view-transition-old(root) { z-index: 1; }
            html.theme-switching *, html.theme-switching *::before, html.theme-switching *::after {
                transition: none !important;
            }
        `;
        document.head.appendChild(s);
    },

    updateButtons(theme) {
        const btn = document.getElementById('theme-toggle-btn');
        if (btn) {
            let iconSvg = '';
            let titleText = '';
            if (theme === 'dark') {
                // Đang là Tối -> Bấm để chuyển sang Hàn Lâm (icon sách)
                iconSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1-2.5-2.5Z"/><path d="M6 6h10"/><path d="M6 10h10"/></svg>`;
                titleText = 'Chế độ: Tối. Bấm để chuyển: Hàn Lâm (Sách Giấy)';
            } else if (theme === 'parchment') {
                // Đang là Hàn Lâm -> Bấm để chuyển sang Sáng (icon mặt trời)
                iconSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>`;
                titleText = 'Chế độ: Hàn Lâm (Sách Giấy). Bấm để chuyển: Sáng';
            } else {
                // Đang là Sáng -> Bấm để chuyển sang Tối (icon mặt trăng)
                iconSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>`;
                titleText = 'Chế độ: Sáng. Bấm để chuyển: Tối';
            }
            btn.innerHTML = iconSvg;
            btn.setAttribute('title', titleText);
        }

        const oldBtn = document.getElementById('dark-toggle');
        if (oldBtn) {
            oldBtn.textContent = theme === 'dark' ? '📜 Hàn Lâm' : (theme === 'parchment' ? '☀ Sáng' : '☽ Tối');
        }

        const profileBtn = document.getElementById('profile-dark-toggle');
        if (profileBtn) {
            profileBtn.textContent = theme === 'dark' ? '📜 Chế độ Hàn Lâm' : (theme === 'parchment' ? '☀ Chế độ Sáng' : '☽ Chế độ Tối');
        }

        const profileSwitch = document.getElementById('profile-dark-switch');
        if (profileSwitch) {
            profileSwitch.checked = (theme === 'dark');
        }
        if (window.syncProfileThemeButtons) {
            window.syncProfileThemeButtons(theme);
        }
    },

    async syncRemote(theme) {
        const token = localStorage.getItem('smp_access_token');
        if (!token) return;
        const apiBase = window.API_BASE || 'https://smp-backend-kcwn.onrender.com';
        try {
            await fetch(`${apiBase}/api/activity/settings/theme`, {
                method: 'PUT',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ theme })
            });
        } catch (e) {}
    },

    init() {
        const t = this.get();
        this.set(t, false);
    }
};

// === DARK MODE BACKWARD COMPATIBILITY BRIDGE ===
window.DarkMode = {
    init() {
        if (window.ThemeManager) window.ThemeManager.init();
    },
    enable(save = true) {
        if (window.ThemeManager) window.ThemeManager.set('dark', save);
    },
    disable(save = true) {
        if (window.ThemeManager) window.ThemeManager.set('light', save);
    },
    toggle(evt) {
        if (window.ThemeManager) window.ThemeManager.cycle(evt);
    },
    updateBtn() {
        if (window.ThemeManager) window.ThemeManager.updateButtons(window.ThemeManager.get());
    },
    bindToggle() {
        const btn = document.getElementById('theme-toggle-btn');
        if (btn && !btn._bound) {
            btn._bound = true;
            btn.addEventListener('click', (e) => window.ThemeManager.cycle(e));
        }
        const oldBtn = document.getElementById('dark-toggle');
        if (oldBtn && !oldBtn._bound) {
            oldBtn._bound = true;
            oldBtn.addEventListener('click', (e) => window.ThemeManager.cycle(e));
        }
    },
    injectTransitionStyles() {
        if (window.ThemeManager) window.ThemeManager.injectTransitionStyles();
    }
};

const ALL_POSTS = [
    {
        title: '§ Các Bài Giải Tích "Non Tool"',
        date: 'December 23, 2026',
        url: '/posts/math/vmo/cac-bai-giai-tich-non-tool.html',
        tags: ['Dãy Số', 'Giải Tích', 'VMO'],
        page: '/pages/toanhoc.html'
    },
    {
        title: 'Trang cá nhân công khai',
        date: 'December 22, 2026',
        url: '/posts/life/thong-bao-trang-ca-nhan-cong-khai.html',
        tags: ['Cập nhật'],
        page: 'SMP'
    },
    {
        title: 'Một chút cập nhật mới cho smp-math',
        date: 'December 22, 2026',
        url: '/posts/life/thong-bao-cap-nhat-smp-thang-12-2026.html',
        tags: ['Cập nhật'],
        page: 'SMP'
    },
    {
        title: '§ Thách Thức (Số 4)',
        date: 'December 21, 2026',
        url: '/challenges/ThachThucKiNaySo42026.html',
        tags: ['Thách Thức', 'Dãy Số', 'Số Học', 'Hình Học', 'Phiêu Lưu'],
        page: '/pages/khampha.html?filter=phieu-luu'
    },
    {
        title: '§ Đi Ngược Để Tìm Tất Cả: Từ Cây Markov Đến Dãy Pell',
        date: 'December 15, 2026',
        url: '/posts/math/vmo/di-nguoc-de-tim-tat-ca-tu-cay-markov-den-day-pell.html',
        tags: ['Số Học', 'VMO'],
        page: '/pages/toanhoc.html'
    },
    {
        title: '§ Một Số Bài Dãy Chọn Lọc VMO 2026',
        date: 'December 12, 2026',
        url: '/posts/math/vmo/day-so-chon-loc-vmo-2026.html',
        tags: ['Dãy Số', 'Giải Tích', 'VMO'],
        page: '/pages/toanhoc.html'
    },
    {
        title: '§ Đồng Dạng Tương Ứng Và Ứng Dụng',
        date: 'November 29, 2026',
        url: '/posts/math/vmo/dong-dang-tuong-ung-va-ung-dung.html',
        tags: ['Hình Học', 'VMO'],
        page: '/pages/toanhoc.html'
    },
    {
        title: '§ Đề Thi CMO 2026 (Olympic Toán Trung Quốc Lần Thứ 42)',
        date: 'November 28, 2026',
        url: '/posts/math/vmo/cmo-2026.html',
        tags: ['Đề Thi', 'VMO'],
        page: '/pages/toanhoc.html'
    },
    {
        title: '§ Kỳ Thi Thử Road2VMO Test',
        date: 'November 28, 2026',
        url: '/posts/math/vmo/road2vmo-test.html',
        tags: ['Đề Thi', 'VMO'],
        page: '/pages/toanhoc.html'
    },
    {
        title: '§ Bài Toán Chia Kẹo Euler Và Phương Pháp Vách Ngăn',
        date: 'November 26, 2026',
        url: '/posts/math/vmo/chia-keo-euler-va-phuong-phap-vach-ngan.html',
        tags: ['Tổ Hợp', 'VMO'],
        page: '/pages/toanhoc.html'
    },
    {
        title: 'Tổng Quan Đề Thi Chọn Đội Tuyển Tỉnh HSGQG (2026)',
        date: 'November 22, 2026',
        url: '/posts/math/vmo/de-thi-chon-doi-tuyen-tinh.html',
        tags: ['Đề Thi', 'VMO', 'TST Tỉnh'],
        page: '/pages/toanhoc.html'
    },
    {
        title: 'Tổng Quan Đề Thi Chuyên Toán Lớp 10 (2025 – 2026)',
        date: 'November 22, 2026',
        url: '/posts/math/dethichuyen/de-thi-chuyen-toan-thcs.html',
        tags: ['Đề Thi', 'THCS', 'Chuyên Toán'],
        page: '/pages/toanhoc.html?filter=thcs'
    },
    {
        title: 'Tổng Quan Đề Thi VMO (2011 – 2026)',
        date: 'November 22, 2026',
        url: '/posts/math/vmo/de-thi-vmo.html',
        tags: ['Đề Thi', 'VMO', 'HSGQG'],
        page: '/pages/toanhoc.html'
    },
    {
        title: 'Đề Thi VMO 2026 (HSG Quốc Gia 2025 – 2026)',
        date: 'November 22, 2026',
        url: '/posts/math/vmo/vmo-2026.html',
        tags: ['Đề Thi', 'VMO', 'HSGQG'],
        page: '/pages/toanhoc.html'
    },
    {
        title: 'Đề Thi VMO 2025 (HSG Quốc Gia 2024 – 2025)',
        date: 'November 22, 2026',
        url: '/posts/math/vmo/vmo-2025.html',
        tags: ['Đề Thi', 'VMO', 'HSGQG'],
        page: '/pages/toanhoc.html'
    },
    {
        title: 'Đề Thi VMO 2024 (HSG Quốc Gia 2023 – 2024)',
        date: 'November 22, 2026',
        url: '/posts/math/vmo/vmo-2024.html',
        tags: ['Đề Thi', 'VMO', 'HSGQG'],
        page: '/pages/toanhoc.html'
    },
    {
        title: 'Đề Thi VMO 2023 (HSG Quốc Gia 2022 – 2023)',
        date: 'November 22, 2026',
        url: '/posts/math/vmo/vmo-2023.html',
        tags: ['Đề Thi', 'VMO', 'HSGQG'],
        page: '/pages/toanhoc.html'
    },
    {
        title: 'Đề Thi VMO 2022 (HSG Quốc Gia 2021 – 2022)',
        date: 'November 22, 2026',
        url: '/posts/math/vmo/vmo-2022.html',
        tags: ['Đề Thi', 'VMO', 'HSGQG'],
        page: '/pages/toanhoc.html'
    },
    {
        title: 'Đề Thi VMO 2021 (HSG Quốc Gia 2020 – 2021)',
        date: 'November 22, 2026',
        url: '/posts/math/vmo/vmo-2021.html',
        tags: ['Đề Thi', 'VMO', 'HSGQG'],
        page: '/pages/toanhoc.html'
    },
    {
        title: 'Đề Thi VMO 2020 (HSG Quốc Gia 2019 – 2020)',
        date: 'November 22, 2026',
        url: '/posts/math/vmo/vmo-2020.html',
        tags: ['Đề Thi', 'VMO', 'HSGQG'],
        page: '/pages/toanhoc.html'
    },
    {
        title: 'Đề Thi VMO 2019 (HSG Quốc Gia 2018 – 2019)',
        date: 'November 22, 2026',
        url: '/posts/math/vmo/vmo-2019.html',
        tags: ['Đề Thi', 'VMO', 'HSGQG'],
        page: '/pages/toanhoc.html'
    },
    {
        title: 'Đề Thi VMO 2018 (HSG Quốc Gia 2017 – 2018)',
        date: 'November 22, 2026',
        url: '/posts/math/vmo/vmo-2018.html',
        tags: ['Đề Thi', 'VMO', 'HSGQG'],
        page: '/pages/toanhoc.html'
    },
    {
        title: 'Đề Thi VMO 2017 (HSG Quốc Gia 2016 – 2017)',
        date: 'November 22, 2026',
        url: '/posts/math/vmo/vmo-2017.html',
        tags: ['Đề Thi', 'VMO', 'HSGQG'],
        page: '/pages/toanhoc.html'
    },
    {
        title: 'Đề Thi VMO 2016 (HSG Quốc Gia 2015 – 2016)',
        date: 'November 22, 2026',
        url: '/posts/math/vmo/vmo-2016.html',
        tags: ['Đề Thi', 'VMO', 'HSGQG'],
        page: '/pages/toanhoc.html'
    },
    {
        title: 'Đề Thi VMO 2015 (HSG Quốc Gia 2014 – 2015)',
        date: 'November 22, 2026',
        url: '/posts/math/vmo/vmo-2015.html',
        tags: ['Đề Thi', 'VMO', 'HSGQG'],
        page: '/pages/toanhoc.html'
    },
    {
        title: 'Đề Thi VMO 2014 (HSG Quốc Gia 2013 – 2014)',
        date: 'November 22, 2026',
        url: '/posts/math/vmo/vmo-2014.html',
        tags: ['Đề Thi', 'VMO', 'HSGQG'],
        page: '/pages/toanhoc.html'
    },
    {
        title: 'Đề Thi VMO 2013 (HSG Quốc Gia 2012 – 2013)',
        date: 'November 22, 2026',
        url: '/posts/math/vmo/vmo-2013.html',
        tags: ['Đề Thi', 'VMO', 'HSGQG'],
        page: '/pages/toanhoc.html'
    },
    {
        title: 'Đề Thi VMO 2012 (HSG Quốc Gia 2011 – 2012)',
        date: 'November 22, 2026',
        url: '/posts/math/vmo/vmo-2012.html',
        tags: ['Đề Thi', 'VMO', 'HSGQG'],
        page: '/pages/toanhoc.html'
    },
    {
        title: 'Đề Thi VMO 2011 (HSG Quốc Gia 2010 – 2011)',
        date: 'November 22, 2026',
        url: '/posts/math/vmo/vmo-2011.html',
        tags: ['Đề Thi', 'VMO', 'HSGQG'],
        page: '/pages/toanhoc.html'
    },
    {
        title: 'Tổng Quan Đề Thi Olympic Toán Sinh Viên (2013 – 2025)',
        date: 'November 22, 2026',
        url: '/posts/math/uni/de-thi-olympic-toan-sinh-vien.html',
        tags: ['Olympic SV', 'Calculus', 'Linear Algebra', 'Đại Học', 'OLPSV'],
        page: '/pages/toanhoc.html?filter=uni'
    },
    {
        title: 'Đề Thi Olympic Toán Sinh Viên 2025 (Đại Học)',
        date: 'November 22, 2026',
        url: '/posts/math/uni/olpsv-2025.html',
        tags: ['Olympic SV', 'Calculus', 'Linear Algebra', 'Đại Học', 'OLPSV'],
        page: '/pages/toanhoc.html?filter=uni'
    },
    {
        title: 'Đề Thi Olympic Toán Sinh Viên 2024 (Đại Học)',
        date: 'November 22, 2026',
        url: '/posts/math/uni/olpsv-2024.html',
        tags: ['Olympic SV', 'Calculus', 'Linear Algebra', 'Đại Học', 'OLPSV'],
        page: '/pages/toanhoc.html?filter=uni'
    },
    {
        title: 'Đề Thi Olympic Toán Sinh Viên 2023 (Đại Học)',
        date: 'November 22, 2026',
        url: '/posts/math/uni/olpsv-2023.html',
        tags: ['Olympic SV', 'Calculus', 'Linear Algebra', 'Đại Học', 'OLPSV'],
        page: '/pages/toanhoc.html?filter=uni'
    },
    {
        title: 'Đề Thi Olympic Toán Sinh Viên 2022 (Đại Học)',
        date: 'November 22, 2026',
        url: '/posts/math/uni/olpsv-2022.html',
        tags: ['Olympic SV', 'Calculus', 'Linear Algebra', 'Đại Học', 'OLPSV'],
        page: '/pages/toanhoc.html?filter=uni'
    },
    {
        title: 'Đề Thi Olympic Toán Sinh Viên 2019 (Đại Học)',
        date: 'November 22, 2026',
        url: '/posts/math/uni/olpsv-2019.html',
        tags: ['Olympic SV', 'Calculus', 'Linear Algebra', 'Đại Học', 'OLPSV'],
        page: '/pages/toanhoc.html?filter=uni'
    },
    {
        title: 'Đề Thi Olympic Toán Sinh Viên 2018 (Đại Học)',
        date: 'November 22, 2026',
        url: '/posts/math/uni/olpsv-2018.html',
        tags: ['Olympic SV', 'Calculus', 'Linear Algebra', 'Đại Học', 'OLPSV'],
        page: '/pages/toanhoc.html?filter=uni'
    },
    {
        title: 'Đề Thi Olympic Toán Sinh Viên 2017 (Đại Học)',
        date: 'November 22, 2026',
        url: '/posts/math/uni/olpsv-2017.html',
        tags: ['Olympic SV', 'Calculus', 'Linear Algebra', 'Đại Học', 'OLPSV'],
        page: '/pages/toanhoc.html?filter=uni'
    },
    {
        title: 'Đề Thi Olympic Toán Sinh Viên 2016 (Đại Học)',
        date: 'November 22, 2026',
        url: '/posts/math/uni/olpsv-2016.html',
        tags: ['Olympic SV', 'Calculus', 'Linear Algebra', 'Đại Học', 'OLPSV'],
        page: '/pages/toanhoc.html?filter=uni'
    },
    {
        title: 'Đề Thi Olympic Toán Sinh Viên 2015 (Đại Học)',
        date: 'November 22, 2026',
        url: '/posts/math/uni/olpsv-2015.html',
        tags: ['Olympic SV', 'Calculus', 'Linear Algebra', 'Đại Học', 'OLPSV'],
        page: '/pages/toanhoc.html?filter=uni'
    },
    {
        title: 'Đề Thi Olympic Toán Sinh Viên 2014 (Đại Học)',
        date: 'November 22, 2026',
        url: '/posts/math/uni/olpsv-2014.html',
        tags: ['Olympic SV', 'Calculus', 'Linear Algebra', 'Đại Học', 'OLPSV'],
        page: '/pages/toanhoc.html?filter=uni'
    },
    {
        title: 'Đề Thi Olympic Toán Sinh Viên 2013 (Đại Học)',
        date: 'November 22, 2026',
        url: '/posts/math/uni/olpsv-2013.html',
        tags: ['Olympic SV', 'Calculus', 'Linear Algebra', 'Đại Học', 'OLPSV'],
        page: '/pages/toanhoc.html?filter=uni'
    },
    {
        title: '§ Claude AI Và Giả Thuyết Riemann: Toàn Cảnh Sự Kiện Ngày 20–21/11/2026',
        date: 'November 22, 2026',
        url: '/posts/math/phieuluu/claude-va-gia-thuyet-riemann.html',
        tags: ['Phiêu Lưu', 'Số Học', 'Riemann', 'Claude AI'],
        page: '/pages/toanhoc.html'
    },
    {
        title: 'Tổng Quan Đề Thi Olympic Toán HSSV — Khối THPT (2016 – 2025)',
        date: 'November 20, 2026',
        url: '/posts/math/de-thi-olympic-toan-hssv-thpt.html',
        tags: ['Đề Thi', 'VMO', 'OLPHSSV'],
        page: '/pages/toanhoc.html'
    },
    {
        title: 'Đề Thi Olympic Toán HSSV 2025 (Khối THPT)',
        date: 'November 20, 2026',
        url: '/posts/math/olphssv-2025.html',
        tags: ['Đề Thi', 'Hình Học', 'Tổ Hợp', 'VMO', 'OLPHSSV'],
        page: '/pages/toanhoc.html'
    },
    {
        title: 'Đề Thi Olympic Toán HSSV 2024 (Khối THPT)',
        date: 'November 20, 2026',
        url: '/posts/math/olphssv-2024.html',
        tags: ['Đề Thi', 'Số Học', 'Tổ Hợp', 'VMO', 'OLPHSSV'],
        page: '/pages/toanhoc.html'
    },
    {
        title: 'Đề Thi Olympic Toán HSSV 2023 (Khối THPT)',
        date: 'November 20, 2026',
        url: '/posts/math/olphssv-2023.html',
        tags: ['Đề Thi', 'Đại Số', 'Hình Học', 'VMO', 'OLPHSSV'],
        page: '/pages/toanhoc.html'
    },
    {
        title: 'Đề Thi Olympic Toán HSSV 2022 (Khối THPT)',
        date: 'November 20, 2026',
        url: '/posts/math/olphssv-2022.html',
        tags: ['Đề Thi', 'Số Học', 'Hình Học', 'VMO', 'OLPHSSV'],
        page: '/pages/toanhoc.html'
    },
    {
        title: 'Đề Thi Olympic Toán HSSV 2019 (Khối THPT)',
        date: 'November 20, 2026',
        url: '/posts/math/olphssv-2019.html',
        tags: ['Đề Thi', 'Đại Số', 'Số Học', 'VMO', 'OLPHSSV'],
        page: '/pages/toanhoc.html'
    },
    {
        title: 'Đề Thi Olympic Toán HSSV 2018 (Khối THPT)',
        date: 'November 20, 2026',
        url: '/posts/math/olphssv-2018.html',
        tags: ['Đề Thi', 'Đại Số', 'Tổ Hợp', 'VMO', 'OLPHSSV'],
        page: '/pages/toanhoc.html'
    },
    {
        title: 'Đề Thi Olympic Toán HSSV 2017 (Khối THPT)',
        date: 'November 20, 2026',
        url: '/posts/math/olphssv-2017.html',
        tags: ['Đề Thi', 'Tổ Hợp', 'Số Học', 'VMO', 'OLPHSSV'],
        page: '/pages/toanhoc.html'
    },
    {
        title: 'Đề Thi Olympic Toán HSSV 2016 (Khối THPT)',
        date: 'November 20, 2026',
        url: '/posts/math/olphssv-2016.html',
        tags: ['Đề Thi', 'Số Học', 'Giải Tích', 'VMO', 'OLPHSSV'],
        page: '/pages/toanhoc.html'
    },
    {
        title: '§ Chuỗi Điều Hòa Cho Olympiad',
        date: 'November 20, 2026',
        url: '/posts/math/vmo/chuoi-dieu-hoa-cho-olympiad.html',
        tags: ['Giải Tích', 'Dãy Số', 'VMO'],
        page: '/pages/toanhoc.html'
    },
    {
        title: '§ Số Đại Số & Đa Thức Tối Tiểu',
        date: 'November 11, 2026',
        url: '/posts/math/vmo/so-dai-so-va-da-thuc-toi-tieu.html',
        tags: ['Đa Thức', 'Số Học', 'VMO'],
        page: '/pages/toanhoc.html'
    },
    {
        title: '§ Luyện Tập Về Thặng Dư Chính Phương',
        date: 'November 10, 2026',
        url: '/posts/math/vmo/luyen-tap-ve-thang-du-chinh-phuong.html',
        tags: ['Số Học', 'VMO'],
        page: '/pages/toanhoc.html'
    },
    {
        title: '§ Khảo Sát Ước Nguyên Tố & Biểu Diễn Số',
        date: 'November 10, 2026',
        url: '/posts/math/vmo/khao-sat-uoc-nguyen-to-va-bieu-dien-so.html',
        tags: ['Số Học', 'VMO'],
        page: '/pages/toanhoc.html'
    },
    {
        title: '§ Mở Đầu Về Thặng Dư Bậc Hai',
        date: 'November 10, 2026',
        url: '/posts/math/vmo/mo-dau-ve-thang-du-bac-hai.html',
        tags: ['Số Học', 'VMO'],
        page: '/pages/toanhoc.html'
    },
    {
        title: '§ Thách Thức (Số 3)',
        date: 'November 2, 2026',
        url: '/challenges/ThachThucKiNaySo32026.html',
        tags: ['Thách Thức', 'Đa Thức', 'VMO', 'Phiêu Lưu'],
        page: '/pages/toanhoc.html?filter=phieu-luu'
    },
    {
        title: '§ Về Một Bổ Đề Đơn Điệu Của Đa Thức',
        date: 'November 2, 2026',
        url: '/posts/math/vmo/ve-mot-bo-de-don-dieu-cua-da-thuc.html',
        tags: ['Đại Số', 'Đa Thức', 'VMO'],
        page: '/pages/toanhoc.html'
    },
    {
        title: 'Tổng Quan Về Kì Thi Hình Học Iran (IGO)',
        date: 'October 8, 2026',
        url: '/posts/math/de-thi-igo-2017-2025.html',
        tags: ['Hình Học', 'Đề Thi', 'VMO', 'THCS', 'IGO'],
        page: '/pages/toanhoc.html'
    },
    {
        title: 'Đề Thi IGO 2025',
        date: 'October 8, 2026',
        url: '/posts/math/igo-2025.html',
        tags: ['Hình Học', 'Đề Thi', 'VMO', 'THCS', 'IGO'],
        page: '/pages/toanhoc.html'
    },
    {
        title: 'Đề Thi IGO 2024',
        date: 'October 8, 2026',
        url: '/posts/math/igo-2024.html',
        tags: ['Hình Học', 'Đề Thi', 'VMO', 'THCS', 'IGO'],
        page: '/pages/toanhoc.html'
    },
    {
        title: 'Đề Thi IGO 2023',
        date: 'October 8, 2026',
        url: '/posts/math/igo-2023.html',
        tags: ['Hình Học', 'Đề Thi', 'VMO', 'THCS', 'IGO'],
        page: '/pages/toanhoc.html'
    },
    {
        title: 'Đề Thi IGO 2022',
        date: 'October 8, 2026',
        url: '/posts/math/igo-2022.html',
        tags: ['Hình Học', 'Đề Thi', 'VMO', 'THCS', 'IGO'],
        page: '/pages/toanhoc.html'
    },
    {
        title: 'Đề Thi IGO 2021',
        date: 'October 8, 2026',
        url: '/posts/math/igo-2021.html',
        tags: ['Hình Học', 'Đề Thi', 'VMO', 'THCS', 'IGO'],
        page: '/pages/toanhoc.html'
    },
    {
        title: 'Đề Thi IGO 2020',
        date: 'October 8, 2026',
        url: '/posts/math/igo-2020.html',
        tags: ['Hình Học', 'Đề Thi', 'VMO', 'THCS', 'IGO'],
        page: '/pages/toanhoc.html'
    },
    {
        title: 'Đề Thi IGO 2019',
        date: 'October 8, 2026',
        url: '/posts/math/igo-2019.html',
        tags: ['Hình Học', 'Đề Thi', 'VMO', 'THCS', 'IGO'],
        page: '/pages/toanhoc.html'
    },
    {
        title: 'Đề Thi IGO 2018',
        date: 'October 8, 2026',
        url: '/posts/math/igo-2018.html',
        tags: ['Hình Học', 'Đề Thi', 'VMO', 'THCS', 'IGO'],
        page: '/pages/toanhoc.html'
    },
    {
        title: 'Đề Thi IGO 2017',
        date: 'October 8, 2026',
        url: '/posts/math/igo-2017.html',
        tags: ['Hình Học', 'Đề Thi', 'VMO', 'THCS', 'IGO'],
        page: '/pages/toanhoc.html'
    },
    {
        title: 'Hàm Phi Euler',
        date: 'September 15, 2026',
        url: '/posts/math/vmo/ham-phi-euler.html',
        tags: ['Số Học', 'Hàm Số Học', 'VMO'],
        page: '/pages/toanhoc.html'
    },
    {
        title: 'Biến Đổi Đại Số Với Dãy Số',
        date: 'September 3, 2026',
        url: '/posts/math/vmo/bien-doi-dai-so-voi-day-so.html',
        tags: ['Số Học', 'Dãy Số', 'VMO'],
        page: '/pages/toanhoc.html'
    },
    {
        title: 'Problem Set 1 (Số Học)',
        date: 'August 2, 2026',
        url: '/posts/math/vmo/problem-set-1.html',
        tags: ['Số Học', 'VMO', 'Luyện Tập'],
        page: '/pages/toanhoc.html'
    },
    {
        title: 'Định Lý Legendre',
        date: 'July 1, 2026',
        url: '/posts/math/vmo/dinh-ly-legendre.html',
        tags: ['Số Học', 'VMO'],
        page: '/pages/toanhoc.html'
    },
    {
        title: 'Bổ Đề Nâng Số Mũ (LTE)',
        date: 'June 20, 2026',
        url: '/posts/math/vmo/bo-de-nang-so-mu-lte.html',
        tags: ['Số Học', 'VMO'],
        page: '/pages/toanhoc.html'
    },
    {
        title: 'Định Lý Wilson, Fermat & Euler',
        date: 'June 5, 2026',
        url: '/posts/math/vmo/wilson-fermat-euler.html',
        tags: ['Số Học', 'VMO'],
        page: '/pages/toanhoc.html'
    },
    {
        title: 'Định Lý Thặng Dư Trung Hoa',
        date: 'May 18, 2026',
        url: '/posts/math/vmo/phuong-trinh-he-phuong-trinh-dong-du.html',
        tags: ['Số Học', 'VMO'],
        page: '/pages/toanhoc.html'
    },
    {
        title: 'Hệ Thặng Dư Đầy Đủ & Thu Gọn',
        date: 'May 11, 2026',
        url: '/posts/math/vmo/he-thang-du-day-du-va-thu-gon.html',
        tags: ['Số Học', 'VMO'],
        page: '/pages/toanhoc.html'
    },
    {
        title: 'Tổng hợp Số Học TST Tỉnh 2026',
        date: 'September 19, 2026',
        url: '/posts/math/vmo/tong-hop-so-hoc-tst-tinh-2026.html',
        tags: ['Số Học', 'VMO'],
        page: '/pages/toanhoc.html'
    },
    {
        title: 'Tổng hợp Giải Tích & Dãy Số TST Tỉnh 2026',
        date: 'September 19, 2026',
        url: '/posts/math/vmo/tong-hop-day-so-tst-tinh-2026.html',
        tags: ['Dãy Số', 'VMO'],
        page: '/pages/toanhoc.html'
    },
    {
        title: 'Tổng hợp Hình Học TST Tỉnh 2026',
        date: 'September 19, 2026',
        url: '/posts/math/vmo/tong-hop-hinh-hoc-tst-tinh-2026.html',
        tags: ['Hình Học', 'VMO'],
        page: '/pages/toanhoc.html'
    },
    {
        title: 'Tổng hợp Tổ Hợp TST Tỉnh 2026',
        date: 'September 19, 2026',
        url: '/posts/math/vmo/tong-hop-to-hop-tst-tinh-2026.html',
        tags: ['Tổ Hợp', 'VMO'],
        page: '/pages/toanhoc.html'
    },
    {
        title: 'Tổng hợp Đa Thức TST Tỉnh 2026',
        date: 'September 19, 2026',
        url: '/posts/math/vmo/tong-hop-da-thuc-tst-tinh-2026.html',
        tags: ['Đa Thức', 'VMO'],
        page: '/pages/toanhoc.html'
    },
    {
        title: 'Tổng hợp Phương Trình Hàm TST Tỉnh 2026',
        date: 'September 19, 2026',
        url: '/posts/math/vmo/tong-hop-phuong-trinh-ham-tst-tinh-2026.html',
        tags: ['Phương Trình Hàm', 'VMO'],
        page: '/pages/toanhoc.html'
    },
    {
        title: 'Tổng hợp Bất Đẳng Thức TST Tỉnh 2026',
        date: 'September 19, 2026',
        url: '/posts/math/vmo/tong-hop-bat-dang-thuc-tst-tinh-2026.html',
        tags: ['Bất Đẳng Thức', 'VMO'],
        page: '/pages/toanhoc.html'
    },
    {
        title: 'Tổng hợp Một số dạng Toán khác TST Tỉnh 2026',
        date: 'September 19, 2026',
        url: '/posts/math/vmo/tong-hop-toan-khac-tst-tinh-2026.html',
        tags: ['Khác', 'VMO'],
        page: '/pages/toanhoc.html'
    },
    {
        title: '[TP. Huế] Đề thi chọn đội tuyển thi HSGQG TP. Huế năm 2026',
        date: 'October 13, 2026',
        url: '/posts/math/vmo/hue-hsgqg-2026.html',
        tags: ['Đề Thi', 'VMO'],
        page: '/pages/toanhoc.html'
    },
    {
        title: '[Gia Lai] Đề thi chọn đội tuyển thi HSGQG tỉnh Gia Lai năm 2026',
        date: 'October 13, 2026',
        url: '/posts/math/vmo/gialai-hsgqg-2026.html',
        tags: ['Đề Thi', 'VMO'],
        page: '/pages/toanhoc.html'
    },
    {
        title: '[Tuyên Quang] Đề thi chọn đội tuyển thi HSGQG tỉnh Tuyên Quang năm 2026',
        date: 'September 29, 2026',
        url: '/posts/math/vmo/tuyenquang-hsgqg-2026.html',
        tags: ['Đề Thi', 'VMO'],
        page: '/pages/toanhoc.html'
    },
    {
        title: '[Tây Ninh] Đề thi chọn học sinh giỏi THPT dự thi cấp quốc gia tỉnh Tây Ninh năm 2026',
        date: 'September 29, 2026',
        url: '/posts/math/vmo/tayninh-hsgqg-2026.html',
        tags: ['Đề Thi', 'VMO'],
        page: '/pages/toanhoc.html'
    },
    {
        title: '[Quảng Trị] Đề thi chọn đội tuyển dự thi HSGQG tỉnh Quảng Trị năm 2026',
        date: 'September 29, 2026',
        url: '/posts/math/vmo/quangtri-hsgqg-2026.html',
        tags: ['Đề Thi', 'VMO'],
        page: '/pages/toanhoc.html'
    },
    {
        title: '[Đà Nẵng] Đề thi chọn đội tuyển dự thi HSG Quốc gia TP. Đà Nẵng năm 2026',
        date: 'September 29, 2026',
        url: '/posts/math/vmo/danang-hsgqg-2026.html',
        tags: ['Đề Thi', 'VMO'],
        page: '/pages/toanhoc.html'
    },
    {
        title: '[TP. Hồ Chí Minh] Đề thi chọn đội tuyển HSGQG TP. Hồ Chí Minh năm 2026',
        date: 'September 29, 2026',
        url: '/posts/math/vmo/hcm-hsgqg-2026.html',
        tags: ['Đề Thi', 'VMO'],
        page: '/pages/toanhoc.html'
    },
    {
        title: '[Khánh Hòa] Đề thi chọn học sinh giỏi THPT dự thi cấp quốc gia tỉnh Khánh Hòa năm 2026',
        date: 'September 29, 2026',
        url: '/posts/math/vmo/khanhhoa-hsgqg-2026.html',
        tags: ['Đề Thi', 'VMO'],
        page: '/pages/toanhoc.html'
    },
    {
        title: '[Đắk Lắk] Đề thi chọn đội tuyển HSGQG tỉnh Đắk Lắk năm 2026',
        date: 'September 29, 2026',
        url: '/posts/math/vmo/daklak-hsgqg-2026.html',
        tags: ['Đề Thi', 'VMO'],
        page: '/pages/toanhoc.html'
    },
    {
        title: '[Đồng Tháp] Đề thi chọn đội tuyển thi HSGQG tỉnh Đồng Tháp năm 2026',
        date: 'September 29, 2026',
        url: '/posts/math/vmo/dongthap-hsgqg-2026.html',
        tags: ['Đề Thi', 'VMO'],
        page: '/pages/toanhoc.html'
    },
    {
        title: '[Chuyên ĐH Sư Phạm] Đề thi chọn đội tuyển thi HSGQG Trường THPT Chuyên ĐH Sư Phạm Hà Nội năm 2026',
        date: 'September 29, 2026',
        url: '/posts/math/vmo/supham-hsgqg-2026.html',
        tags: ['Đề Thi', 'VMO'],
        page: '/pages/toanhoc.html'
    },
    {
        title: '[KHTN] Đề thi chọn đội tuyển thi HSGQG Trường THPT Chuyên KHTN năm 2026',
        date: 'September 19, 2026',
        url: '/posts/math/vmo/khtn-hsgqg-2026.html',
        tags: ['Đề Thi', 'VMO'],
        page: '/pages/toanhoc.html'
    },
    {
        title: '[Nghệ An] Đề thi chọn đội tuyển thi HSGQG tỉnh Nghệ An năm 2026',
        date: 'September 19, 2026',
        url: '/posts/math/vmo/nghean-hsgqg-2026.html',
        tags: ['Đề Thi', 'VMO'],
        page: '/pages/toanhoc.html'
    },
    {
        title: '[Thái Nguyên] Đề thi chọn đội tuyển thi HSGQG tỉnh Thái Nguyên năm 2026',
        date: 'September 19, 2026',
        url: '/posts/math/vmo/thainguyen-hsgqg-2026.html',
        tags: ['Đề Thi', 'VMO'],
        page: '/pages/toanhoc.html'
    },
    {
        title: '[ĐH Vinh] Đề thi chọn đội tuyển thi HSGQG Trường Đại học Vinh năm 2026',
        date: 'September 19, 2026',
        url: '/posts/math/vmo/dh-vinh-hsgqg-2026.html',
        tags: ['Đề Thi', 'VMO'],
        page: '/pages/toanhoc.html'
    },
    {
        title: '[Đồng Nai] Đề thi lập đội tuyển HSGQG tỉnh Đồng Nai năm 2026',
        date: 'September 19, 2026',
        url: '/posts/math/vmo/dongnai-hsgqg-2026.html',
        tags: ['Đề Thi', 'VMO'],
        page: '/pages/toanhoc.html'
    },
    {
        title: '[Lam Sơn] Đề khảo sát chọn học sinh dự thi đội tuyển HSGQG Chuyên Lam Sơn năm 2026',
        date: 'September 19, 2026',
        url: '/posts/math/vmo/chuyen-lam-son-2026.html',
        tags: ['Đề Thi', 'VMO'],
        page: '/pages/toanhoc.html'
    },
    {
        title: '[Hà Tĩnh] Đề thi chọn đội tuyển thi HSGQG tỉnh Hà Tĩnh năm 2026',
        date: 'September 19, 2026',
        url: '/posts/math/vmo/hatinh-hsgqg-2026.html',
        tags: ['Đề Thi', 'VMO'],
        page: '/pages/toanhoc.html'
    },
    {
        title: '[PTNK] Đề thi chọn đội tuyển thi HSGQG Trường PTNK năm 2026',
        date: 'September 19, 2026',
        url: '/posts/math/vmo/ptnk-hsgqg-2026.html',
        tags: ['Đề Thi', 'VMO'],
        page: '/pages/toanhoc.html'
    },
    {
        title: '[Hưng Yên] Đề thi chọn đội tuyển thi HSGQG tỉnh Hưng Yên năm 2026',
        date: 'September 19, 2026',
        url: '/posts/math/vmo/hungyen-hsgqg-2026.html',
        tags: ['Đề Thi', 'VMO'],
        page: '/pages/toanhoc.html'
    },
    {
        title: '[Cần Thơ] Đề thi chọn đội tuyển thi HSGQG TP Cần Thơ năm 2026',
        date: 'September 19, 2026',
        url: '/posts/math/vmo/cantho-hsgqg-2026.html',
        tags: ['Đề Thi', 'VMO'],
        page: '/pages/toanhoc.html'
    },
    {
        title: '[Lạng Sơn] Đề thi chọn đội tuyển thi HSGQG tỉnh Lạng Sơn năm 2026',
        date: 'September 19, 2026',
        url: '/posts/math/vmo/langson-hsgqg-2026.html',
        tags: ['Đề Thi', 'VMO'],
        page: '/pages/toanhoc.html'
    },
    {
        title: '[Cà Mau] Đề thi chọn đội tuyển thi HSGQG tỉnh Cà Mau năm 2026',
        date: 'September 19, 2026',
        url: '/posts/math/vmo/camau-hsgqg-2026.html',
        tags: ['Đề Thi', 'VMO'],
        page: '/pages/toanhoc.html'
    },
    {
        title: '[Phú Thọ] Đề thi chọn đội tuyển thi HSGQG tỉnh Phú Thọ năm 2026',
        date: 'September 19, 2026',
        url: '/posts/math/vmo/phutho-hsgqg-2026.html',
        tags: ['Đề Thi', 'VMO'],
        page: '/pages/toanhoc.html'
    },
    {
        title: '[Quảng Ngãi] Đề thi chọn đội tuyển thi HSGQG tỉnh Quảng Ngãi năm 2026',
        date: 'September 18, 2026',
        url: '/posts/math/vmo/quangngai-hsgqg-2026.html',
        tags: ['Đề Thi', 'VMO'],
        page: '/pages/toanhoc.html'
    },
    {
        title: '[Bắc Ninh] Đề thi chọn đội tuyển thi HSGQG tỉnh Bắc Ninh năm 2026',
        date: 'September 16, 2026',
        url: '/posts/math/vmo/bacninh-hsgqg-2026.html',
        tags: ['Đề Thi', 'VMO'],
        page: '/pages/toanhoc.html'
    },
    {
        title: '[Ninh Bình] Đề thi chọn đội tuyển thi HSGQG tỉnh Ninh Bình năm 2026',
        date: 'September 16, 2026',
        url: '/posts/math/vmo/ninhbinh-hsgqg-2026.html',
        tags: ['Đề Thi', 'VMO'],
        page: '/pages/toanhoc.html'
    },
    {
        title: '[Lào Cai] Đề thi chọn đội tuyển thi HSGQG tỉnh Lào Cai năm 2026',
        date: 'September 16, 2026',
        url: '/posts/math/vmo/laocai-hsgqg-2026.html',
        tags: ['Đề Thi', 'VMO'],
        page: '/pages/toanhoc.html'
    },
    {
        title: '[Hà Nội] Đề thi chọn đội tuyển thi HSGQG TP Hà Nội năm 2026 (Bảng B)',
        date: 'September 15, 2026',
        url: '/posts/math/vmo/hanoi-bangb-hsgqg-2026.html',
        tags: ['Đề Thi', 'VMO'],
        page: '/pages/toanhoc.html'
    },
    {
        title: '[Hải Phòng] Đề thi chọn đội tuyển thi HSGQG TP Hải Phòng năm 2026',
        date: 'September 15, 2026',
        url: '/posts/math/vmo/haiphong-hsgqg-2026.html',
        tags: ['Đề Thi', 'VMO'],
        page: '/pages/toanhoc.html'
    },
    {
        title: '[Lâm Đồng] Đề thi chọn đội tuyển thi HSGQG tỉnh Lâm Đồng năm 2026',
        date: 'September 15, 2026',
        url: '/posts/math/vmo/lamdong-hsgqg-2026.html',
        tags: ['Đề Thi', 'VMO'],
        page: '/pages/toanhoc.html'
    },
    {
        title: '[Thanh Hóa] Đề thi chọn đội tuyển thi HSGQG tỉnh Thanh Hóa năm 2026',
        date: 'September 12, 2026',
        url: '/posts/math/vmo/thanhhoa-hsgqg-2026.html',
        tags: ['Đề Thi', 'VMO'],
        page: '/pages/toanhoc.html'
    },
    {
        title: '[Quảng Ninh] Đề thi chọn đội tuyển thi HSGQG tỉnh Quảng Ninh năm 2026',
        date: 'September 12, 2026',
        url: '/posts/math/vmo/quangninh-hsgqg-2026.html',
        tags: ['Đề Thi', 'VMO'],
        page: '/pages/toanhoc.html'
    },
    {
        title: '[Vĩnh Long] Đề thi chọn đội tuyển thi HSGQG tỉnh Vĩnh Long năm 2026',
        date: 'September 11, 2026',
        url: '/posts/math/vmo/vinhlong-hsgqg-2026.html',
        tags: ['Đề Thi', 'VMO'],
        page: '/pages/toanhoc.html'
    },
    {
        title: '§ Number Theory Set 2',
        date: 'September 05, 2026',
        url: '/posts/math/vmo/number-theory-set-2.html',
        tags: ['Số Học', 'VMO'],
        page: '/pages/toanhoc.html'
    },
    {
        title: '[An Giang] Đề thi chọn đội tuyển thi HSGQG tỉnh An Giang năm 2026',
        date: 'August 14, 2026',
        url: '/posts/math/vmo/angiang-hsgqg-2026.html',
        tags: ['Đề Thi', 'VMO'],
        page: '/pages/toanhoc.html'
    },
    {
        title: '[VIASM] Đề thi Olympic Toán học Miền Trung - Tây Nguyên năm 2026',
        date: 'August 13, 2026',
        url: '/posts/math/vmo/mientrung-taynguyen-2026.html',
        tags: ['Đề Thi', 'VMO'],
        page: '/pages/toanhoc.html'
    },
    {
        title: '§ Number Theory Set 1',
        date: 'August 12, 2026',
        url: '/posts/math/vmo/number-theory-set-1.html',
        tags: ['Số Học', 'VMO'],
        page: '/pages/toanhoc.html'
    },
    {
        title: '§ Nhiều hơn về CTTQ',
        date: 'August 11, 2026',
        url: '/posts/math/vmo/nhieu-hon-ve-cttq.html',
        tags: ['Số Học', 'VMO'],
        page: '/pages/toanhoc.html'
    },
    {
        title: '§ Tính Tuần Hoàn Số Dư',
        date: 'August 11, 2026',
        url: '/posts/math/vmo/tinh-tuan-hoan-so-du.html',
        tags: ['Số Học', 'VMO'],
        page: '/pages/toanhoc.html'
    },
    {
        title: '§ Phương Trình Đặc Trưng',
        date: 'August 10, 2026',
        url: '/posts/math/vmo/phuong-trinh-dac-trung.html',
        tags: ['Số Học', 'VMO'],
        page: '/pages/toanhoc.html'
    },
    {
        title: '[Trường hè Đà Nẵng] Đề kiểm tra Trường hè Toán học Đà Nẵng năm 2026',
        date: 'August 09, 2026',
        url: '/posts/math/vmo/truong-he-da-nang-2026.html',
        tags: ['Đề Thi', 'VMO'],
        page: '/pages/toanhoc.html'
    },
    {
        title: '[Trại hè Hùng Vương] Kỳ thi Olympic Trại hè Hùng Vương lần thứ XX, năm 2026 - Lớp 10',
        date: 'August 05, 2026',
        url: '/posts/math/vmo/trai-he-hung-vuong-2026.html',
        tags: ['Đề Thi', 'VMO'],
        page: '/pages/toanhoc.html'
    },
    {
        title: 'Lịch Sử Phát Triển Của Số Carmichael',
        date: 'August 04, 2026',
        url: '/posts/math/phieuluu/lich-su-so-carmichael.html',
        tags: ['Phiêu Lưu', 'Toán Học'],
        page: '/pages/toanhoc.html'
    },
    {
        title: '[Trường hè Phú Thọ] Đề kiểm tra Trường hè Toán học Phú Thọ năm 2026',
        date: 'July 24, 2026',
        url: '/posts/math/vmo/truong-he-phu-tho-2026.html',
        tags: ['Đề Thi', 'VMO'],
        page: '/pages/toanhoc.html'
    },
    {
        title: '§ Mở Đầu Cơ Bản Về Cấp',
        date: 'July 28, 2026',
        url: '/posts/math/vmo/mo-dau-co-ban-ve-cap.html',
        tags: ['Số Học', 'VMO'],
        page: '/pages/toanhoc.html'
    },
    {
        title: '§ Căn Nguyên Thủy & Ứng Dụng',
        date: 'July 28, 2026',
        url: '/posts/math/vmo/can-nguyen-thuy-va-ung-dung.html',
        tags: ['Số Học', 'VMO'],
        page: '/pages/toanhoc.html'
    },
    {
        title: '§ Kĩ thuật xử lý Lũy thừa \\in \\mathcal{P}',
        date: 'July 28, 2026',
        url: '/posts/math/vmo/ki-thuat-xu-ly-luy-thua-in-p.html',
        tags: ['Số Học', 'VMO'],
        page: '/pages/toanhoc.html'
    },
    {
        title: '[Quảng Ninh] Đề thi tuyển sinh lớp 10 môn Toán (Chuyên) năm 2026',
        date: 'June 26, 2026',
        url: '/posts/math/dethichuyen/quangninh-chuyen-2026.html',
        tags: ['Đề Thi', 'THCS'],
        page: '/pages/toanhoc.html'
    },
    {
        title: '[Trường hè Vinh] Đề kiểm tra Trường hè Toán phổ thông Vinh năm 2026',
        date: 'June 22, 2026',
        url: '/posts/math/vmo/truong-he-vinh-2026.html',
        tags: ['Đề Thi', 'VMO'],
        page: '/pages/toanhoc.html'
    },
    {
        title: '§ Ước Lượng Hàm Định Giá p-adic',
        date: 'June 21, 2026',
        url: '/posts/math/vmo/uoc-luong-ham-dinh-gia-p-adic.html',
        tags: ['Số Học', 'VMO'],
        page: '/pages/toanhoc.html'
    },
    {
        title: 'Bài Tập Về Hệ Thặng Dư -- Phương Trình Đồng Dư',
        date: 'June 17, 2026',
        url: '/posts/math/vmo/bai-tap-dong-du.html',
        tags: ['Số Học', 'VMO'],
        page: '/pages/toanhoc.html'
    },
    {
        title: 'Bổ đề Thue và biểu diễn số nguyên tố',
        date: 'June 13, 2026',
        url: '/posts/math/BoDeThueVaBieuDienSoNguyenTo.html',
        tags: ['Số Học', 'VMO'],
        page: '/pages/toanhoc.html'
    },
    {
        title: '[VIASM] Đề thi Vietnam IMO New Initiative 2026 - Khối 11',
        date: 'June 14, 2026',
        url: '/posts/math/vmo/viasm-khoi-11-2026.html',
        tags: ['Đề Thi', 'VMO'],
        page: '/pages/toanhoc.html'
    },
    {
        title: '[VIASM] Đề thi Vietnam IMO New Initiative 2026 - Khối 10',
        date: 'June 14, 2026',
        url: '/posts/math/vmo/viasm-khoi-10-2026.html',
        tags: ['Đề Thi', 'VMO'],
        page: '/pages/toanhoc.html'
    },
    {
        title: '[Bắc Ninh] Đề thi tuyển sinh lớp 10 môn Toán (Chuyên) năm 2026',
        date: 'June 01, 2026',
        url: '/posts/math/dethichuyen/bacninh-chuyen-2026.html',
        tags: ['Đề Thi'],
        page: '/pages/toanhoc.html'
    },
    {
        title: '[An Giang] Đề thi tuyển sinh lớp 10 môn Toán (Chuyên) năm 2026',
        date: 'June 01, 2026',
        url: '/posts/math/dethichuyen/angiang-chuyen-2026.html',
        tags: ['Đề Thi'],
        page: '/pages/toanhoc.html'
    },
    {
        title: '[Đà Nẵng] Đề thi tuyển sinh lớp 10 môn Toán (Chuyên) năm 2026',
        date: 'June 01, 2026',
        url: '/posts/math/dethichuyen/danang-chuyen-2026.html',
        tags: ['Đề Thi'],
        page: '/pages/toanhoc.html'
    },
    {
        title: '[Đồng Tháp] Đề thi tuyển sinh lớp 10 môn Toán (Chuyên) năm 2026',
        date: 'June 01, 2026',
        url: '/posts/math/dethichuyen/dongthap-chuyen-2026.html',
        tags: ['Đề Thi'],
        page: '/pages/toanhoc.html'
    },
    {
        title: '[Hải Phòng] Đề thi tuyển sinh lớp 10 môn Toán (Chuyên) năm 2026',
        date: 'June 01, 2026',
        url: '/posts/math/dethichuyen/haiphong-chuyen-2026.html',
        tags: ['Đề Thi'],
        page: '/pages/toanhoc.html'
    },
    {
        title: '[Hưng Yên] Đề thi tuyển sinh lớp 10 môn Toán (Chuyên) năm 2026',
        date: 'June 01, 2026',
        url: '/posts/math/dethichuyen/hungyen-chuyen-2026.html',
        tags: ['Đề Thi'],
        page: '/pages/toanhoc.html'
    },
    {
        title: '[Lai Châu] Đề thi tuyển sinh lớp 10 môn Toán (Chuyên) năm 2026',
        date: 'June 01, 2026',
        url: '/posts/math/dethichuyen/laichau-chuyen-2026.html',
        tags: ['Đề Thi'],
        page: '/pages/toanhoc.html'
    },
    {
        title: '[Lào Cai] Đề thi tuyển sinh lớp 10 môn Toán (Chuyên) năm 2026',
        date: 'June 01, 2026',
        url: '/posts/math/dethichuyen/laocai-chuyen-2026.html',
        tags: ['Đề Thi'],
        page: '/pages/toanhoc.html'
    },
    {
        title: '[Ninh Bình] Đề thi tuyển sinh lớp 10 môn Toán (Chuyên) năm 2026',
        date: 'June 01, 2026',
        url: '/posts/math/dethichuyen/ninhbinh-chuyen-2026.html',
        tags: ['Đề Thi'],
        page: '/pages/toanhoc.html'
    },
    {
        title: '[Quảng Ngãi] Đề thi tuyển sinh lớp 10 môn Toán (Chuyên) năm 2026',
        date: 'June 01, 2026',
        url: '/posts/math/dethichuyen/quangngai-chuyen-2026.html',
        tags: ['Đề Thi'],
        page: '/pages/toanhoc.html'
    },
    {
        title: '[Quảng Trị] Đề thi tuyển sinh lớp 10 môn Toán (Chuyên) năm 2026',
        date: 'June 01, 2026',
        url: '/posts/math/dethichuyen/quangtri-chuyen-2026.html',
        tags: ['Đề Thi'],
        page: '/pages/toanhoc.html'
    },
    {
        title: '[Thanh Hóa] Đề thi tuyển sinh lớp 10 môn Toán (Chuyên) năm 2026',
        date: 'June 01, 2026',
        url: '/posts/math/dethichuyen/thanhhoa-chuyen-2026.html',
        tags: ['Đề Thi'],
        page: '/pages/toanhoc.html'
    },
    {
        title: '[Tuyên Quang] Đề thi tuyển sinh lớp 10 môn Toán (Chuyên) năm 2026',
        date: 'June 01, 2026',
        url: '/posts/math/dethichuyen/tuyenquang-chuyen-2026.html',
        tags: ['Đề Thi'],
        page: '/pages/toanhoc.html'
    },
    {
        title: '[Nghệ An] Đề thi tuyển sinh lớp 10 môn Toán (Chuyên) năm 2026',
        date: 'June 01, 2026',
        url: '/posts/math/dethichuyen/nghean-chuyen-2026.html',
        tags: ['Đề Thi'],
        page: '/pages/toanhoc.html'
    },
{
        title: '[PTNK] Đề thi tuyển sinh lớp 10 môn Toán Chuyên năm 2026',
        date: 'June 01, 2026',
        url: '/posts/math/dethichuyen/ptnk-2026.html',
        tags: ['Đề Thi'],
        page: '/pages/toanhoc.html'
    },
    {
        title: '[Phú Thọ] Đề thi môn Toán chuyên Toán năm 2026',
        date: 'June 01, 2026',
        url: '/posts/math/dethichuyen/phutho-toan-2026.html',
        tags: ['Đề Thi'],
        page: '/pages/toanhoc.html'
    },
    {
        title: '[Phú Thọ] Đề thi môn Toán chuyên Tin năm 2026',
        date: 'June 01, 2026',
        url: '/posts/math/dethichuyen/phutho-tin-2026.html',
        tags: ['Đề Thi'],
        page: '/pages/toanhoc.html'
    },
    {
        title: '[Đắk Lắk] Đề thi môn Toán chuyên năm 2026',
        date: 'June 01, 2026',
        url: '/posts/math/dethichuyen/daklak-2026.html',
        tags: ['Đề Thi'],
        page: '/pages/toanhoc.html'
    },
    {
        title: '[Hà Nội] Đề thi tuyển sinh lớp 10 môn Toán (Chuyên) năm 2026',
        date: 'June 01, 2026',
        url: '/posts/math/dethichuyen/hanoi-chuyen-2026.html',
        tags: ['Đề Thi'],
        page: '/pages/toanhoc.html'
    },
    {
        title: '[Hà Nội] Đề thi tuyển sinh lớp 10 môn Toán (Chuyên Tin) năm 2026',
        date: 'June 01, 2026',
        url: '/posts/math/dethichuyen/hanoi-tin-2026.html',
        tags: ['Đề Thi'],
        page: '/pages/toanhoc.html'
    },
    {
        title: '[ĐH Vinh] Đề thi tuyển sinh lớp 10 THPT Chuyên ĐH Vinh năm 2026 (Vòng 2)',
        date: 'June 01, 2026',
        url: '/posts/math/dethichuyen/dhvinh-vong2-2026.html',
        tags: ['Đề Thi'],
        page: '/pages/toanhoc.html'
    },
    {
        title: '[Khánh Hòa] Đề thi tuyển sinh lớp 10 THPT Chuyên năm 2026',
        date: 'May 29, 2026',
        url: '/posts/math/dethichuyen/khanhhoa-toan-2026.html',
        tags: ['Đề Thi'],
        page: '/pages/toanhoc.html'
    },
    {
        title: '[Thái Nguyên] Đề thi tuyển sinh lớp 10 THPT môn Toán (Chuyên Toán) năm 2026',
        date: 'June 01, 2026',
        url: '/posts/math/dethichuyen/thainguyen-toan-2026.html',
        tags: ['Đề Thi'],
        page: '/pages/toanhoc.html'
    },
    {
        title: '[Huế] Đề thi tuyển sinh lớp 10 Chuyên môn Toán năm 2026',
        date: 'June 01, 2026',
        url: '/posts/math/dethichuyen/hue-toan-2026.html',
        tags: ['Đề Thi'],
        page: '/pages/toanhoc.html'
    },
    {
        title: '[KHTN] Đề thi tuyển sinh lớp 10 THPT Chuyên KHTN năm 2026 (Vòng 1 & Vòng 2)',
        date: 'June 06, 2026',
        url: '/posts/math/dethichuyen/khtn-2026.html',
        tags: ['Đề Thi'],
        page: '/pages/toanhoc.html'
    },
    {
        title: '[Hà Nội] Đề thi tuyển sinh lớp 10 môn Toán năm 2026',
        date: 'May 31, 2026',
        url: '/posts/math/hanoi-2026.html',
        tags: ['Đề Thi'],
        page: '/pages/toanhoc.html'
    },
    {
        title: '[Hà Tĩnh] Đề thi môn Toán chuyên lớp 10 THPT Chuyên Hà Tĩnh năm 2026',
        date: 'June 05, 2026',
        url: '/posts/math/dethichuyen/hatinh-2026.html',
        tags: ['Đề Thi'],
        page: '/pages/toanhoc.html'
    },
    {
        title: '[HSGS] Đề thi thử lần 2 môn Toán (Chuyên) năm 2026',
        date: 'March 08, 2026',
        url: '/posts/math/ThiThuLan2HSGS2526.html',
        tags: ['Chuyên Toán', 'Đề Thi'],
        page: '/pages/toanhoc.html'
    },
    {
        title: '[HSGS] Số Học trong đề thi thử (Toán điều kiện) năm 2026 (Đợt 2)',
        date: 'March 07, 2026',
        url: '/posts/math/SoHocTrongDeThiThuToanDKHSGS2526.html',
        tags: ['Số Học', 'Đề Thi'],
        page: '/pages/toanhoc.html'
    },
    {
        title: '[HSGS] Đề thi thử lần 2 môn Toán (Chung) năm 2026',
        date: 'March 07, 2026',
        url: '/posts/math/DeThiThuLan2ToanDKHSGS.html',
        tags: ['Đề Thi'],
        page: '/pages/toanhoc.html'
    },
    {
        title: 'HCMUS Olympic Team Selection Test (Algebra)',
        date: 'March 07, 2026',
        url: '/posts/math/HCMUS_Olympic_Team_Selection_Test_Algebra.html',
        tags: ['Math Olympiad', 'Đại số'],
        page: '/pages/toanhoc.html'
    },
    {
        title: 'On a Counting Problem, From HCMUS TST',
        date: 'March 07, 2026',
        url: '/posts/math/On_a_Counting_Problem_From_HCMUS_TST.html',
        tags: ['Tổ Hợp', 'TST'],
        page: '/pages/toanhoc.html'
    },
    {
        title: 'Về Một Bài Phương Trình Hàm',
        date: 'March 07, 2026',
        url: '/posts/math/Về_Một_Bài_Phương_Trình_Hàm.html',
        tags: ['Đại số', 'Math'],
        page: '/pages/toanhoc.html'
    },
    {
        title: 'Tọa Độ Cực và Ứng Dụng',
        date: 'May 06, 2026',
        url: '/posts/math/toa_do_cuc.html',
        tags: ['THPT'],
        page: '/pages/toanhoc.html'
    },
    {
        title: 'A Number Theory Problem from the Poland TST',
        date: 'March 07, 2026',
        url: '/posts/math/polandNumber.html',
        tags: ['Số Học', 'TST'],
        page: '/pages/toanhoc.html'
    },
    {
        title: '[Đồng Nai] Đề tuyển sinh lớp 10 môn Toán (chuyên) năm 2025',
        date: 'February 23, 2026',
        url: '/posts/math/dethichuyen/dongnai-2025.html',
        tags: ['Chuyên Toán', 'Đề Thi'],
        page: '/pages/toanhoc.html'
    },
    {
        title: 'Khóa học Số học Olympic 2026',
        date: 'April 19, 2026',
        url: '/posts/math/KhoaSoHoc.html',
        tags: ['Tài Liệu', 'Số Học'],
        page: '/pages/nonmath.html'
    }
];

// === LIVE SEARCH ===
const LiveSearch = {
    _posts: null,
    _loading: false,
    _normalize(str) {
        return String(str || '')
            .toLowerCase()
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .replace(/đ/g, 'd')
            .replace(/Đ/g, 'd');
    },
    _ensureIndex() {
        if (this._posts || this._loading) return;
        this._loading = true;
        fetch('/core/data/posts-index.json')
            .then(r => (r.ok ? r.json() : null))
            .then(data => {
                const seen = new Set();
                const merged = [];
                // Prioritize ALL_POSTS metadata (has date & tags), then append missing from posts-index.json
                for (const p of ALL_POSTS) {
                    if (!p || !p.url || seen.has(p.url)) continue;
                    seen.add(p.url);
                    merged.push(p);
                }
                if (data && Array.isArray(data.posts)) {
                    for (const p of data.posts) {
                        if (!p || !p.url || seen.has(p.url)) continue;
                        seen.add(p.url);
                        const tags = [p.categoryName, p.subcategory, p.category].filter(Boolean);
                        merged.push({
                            title: p.title || p.slug,
                            date: p.categoryName || p.category || '',
                            url: p.url,
                            tags: tags,
                        });
                    }
                }
                this._posts = merged;
            })
            .catch(() => {
                this._posts = ALL_POSTS;
            })
            .finally(() => {
                this._loading = false;
            });
    },
    init() {
        const bindInput = (inputId, dropdownId) => {
            const input = document.getElementById(inputId);
            const dropdown = document.getElementById(dropdownId);
            if (!input || !dropdown) return;

            input.addEventListener('focus', () => this._ensureIndex());

            input.addEventListener('input', () => {
                this._ensureIndex();
                const rawQ = input.value.trim();
                const q = this._normalize(rawQ);
                if (q.length < 2) { dropdown.classList.remove('show'); return; }

                const source = this._posts || ALL_POSTS;
                const hits = source.filter(p =>
                    this._normalize(p.title).includes(q) ||
                    (Array.isArray(p.tags) && p.tags.some(t => this._normalize(t).includes(q)))
                );

                if (hits.length === 0) {
                    dropdown.innerHTML = '<div class="search-no-results">Không tìm thấy bài viết phù hợp</div>';
                } else {
                    const maxShow = 10;
                    const escHtml = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
                    dropdown.innerHTML = hits.slice(0, maxShow).map(p => {
                        const rawUrl = String(p.url || '');
                        const isExternal = /^https?:\/\//i.test(rawUrl);
                        const safeUrl = (isExternal || rawUrl.startsWith('/')) ? escHtml(rawUrl) : '#';
                        const metaParts = [p.date, (p.tags || []).join(', ')].filter(Boolean).join(' · ');
                        return `
                            <a class="search-result-item" href="${safeUrl}" ${isExternal ? 'target="_blank" rel="noopener noreferrer"' : ''}>
                                <div class="search-result-title">${escHtml(p.title)}</div>
                                <div class="search-result-date">${escHtml(metaParts)}</div>
                            </a>
                        `;
                    }).join('') + (hits.length > maxShow ? `<div class="search-no-results" style="font-size:0.8rem;">Hiển thị ${maxShow}/${hits.length} kết quả</div>` : '');
                }
                dropdown.classList.add('show');
            });

            document.addEventListener('click', e => {
                if (!input.contains(e.target) && !dropdown.contains(e.target)) {
                    dropdown.classList.remove('show');
                }
            });

            input.addEventListener('keydown', e => {
                if (e.key === 'Escape') dropdown.classList.remove('show');
            });
        };

        bindInput('search-input', 'search-results');
        bindInput('search-input-mobile', 'search-results-mobile');
    }
};

// Register Service Worker for PWA
let deferredPrompt;
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('/service-worker.js')
            .then(registration => {
                console.log('ServiceWorker registration successful with scope: ', registration.scope);
            })
            .catch(err => {
                console.log('ServiceWorker registration failed: ', err);
            });
    });

    // Tự động tải lại trang khi Service Worker mới được kích hoạt và chiếm quyền kiểm soát
    let refreshing = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (!refreshing) {
            refreshing = true;
            console.log('Service Worker updated. Reloading page...');
            window.location.reload();
        }
    });
}

window.addEventListener('beforeinstallprompt', (e) => {
    // Prevent the mini-infobar from appearing on mobile
    e.preventDefault();
    // Stash the event so it can be triggered later.
    deferredPrompt = e;
    // Update UI notify the user they can install the PWA
    const installBtn = document.getElementById('install-app-btn');
    if (installBtn) {
        installBtn.style.display = 'inline-block';
        installBtn.addEventListener('click', async () => {
            // Show the install prompt
            deferredPrompt.prompt();
            // Wait for the user to respond to the prompt
            const { outcome } = await deferredPrompt.userChoice;
            console.log(`User response to the install prompt: ${outcome}`);
            // We've used the prompt, and can't use it again, throw it away
            deferredPrompt = null;
            installBtn.style.display = 'none';
        });
    }
    if (typeof window.syncSmpInstallButton === 'function') {
        window.syncSmpInstallButton();
    }
});

// === MOBILE INSTALL APP (TOP-LEFT NEXT TO SMP + MODAL HƯỚNG DẪN ANDROID / IOS) ===
(function initMobileInstallGuide() {
    function isStandalone() {
        return (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) ||
               window.navigator.standalone === true;
    }

    function isIOS() {
        return /iphone|ipad|ipod/i.test(navigator.userAgent || '');
    }

    function syncButton() {
        const btn = document.getElementById('mobile-install-app-btn');
        if (!btn) return;
        const show = window.innerWidth <= 768 && !isStandalone();
        btn.style.display = show ? 'inline-flex' : 'none';
    }

    window.addEventListener('appinstalled', () => {
        deferredPrompt = null;
        const btn = document.getElementById('mobile-install-app-btn');
        if (btn) btn.style.display = 'none';
        const modal = document.getElementById('smp-install-modal');
        if (modal) modal.classList.remove('show');
    });

    window.addEventListener('resize', syncButton);

    window.openSmpInstallModal = function () {
        let modal = document.getElementById('smp-install-modal');
        if (!modal) {
            const style = document.createElement('style');
            style.textContent = `
                #smp-install-modal {
                    position: fixed; inset: 0; z-index: 100160;
                    background: rgba(0, 0, 0, 0.48);
                    backdrop-filter: blur(6px); -webkit-backdrop-filter: blur(6px);
                    display: none; align-items: center; justify-content: center; padding: 16px;
                }
                #smp-install-modal.show { display: flex; }
                .smp-inst-card {
                    width: 100%; max-width: 410px;
                    background: var(--card-bg, #fffdf7); color: var(--text-dark, #201610);
                    border: 1px solid var(--border-light, #e5dac4); border-radius: 16px;
                    padding: 20px; box-shadow: 0 20px 50px rgba(0, 0, 0, 0.25);
                    font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", sans-serif;
                }
                body.dark-mode .smp-inst-card { background: #1b1f26; color: #eaecef; border-color: #2d333d; }
                .smp-inst-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 10px; }
                .smp-inst-title { display: flex; align-items: center; gap: 10px; margin: 0; font-size: 1.02rem; font-weight: 600; }
                .smp-inst-title img { width: 28px; height: 28px; border-radius: 7px; }
                .smp-inst-close {
                    width: 28px; height: 28px; border-radius: 50%; border: none;
                    background: rgba(128,128,128,0.14); color: inherit; font-size: 16px; cursor: pointer;
                    display: inline-flex; align-items: center; justify-content: center;
                }
                .smp-inst-desc { font-size: 0.84rem; color: var(--text-muted, #6f5b47); margin: 0 0 12px; line-height: 1.45; }
                body.dark-mode .smp-inst-desc { color: #9aa4b2; }
                .smp-inst-tabs {
                    display: grid; grid-template-columns: 1fr 1fr; gap: 4px; padding: 3px;
                    background: rgba(128,128,128,0.12); border-radius: 10px; margin-bottom: 14px;
                }
                .smp-inst-tab {
                    border: none; background: transparent; color: var(--text-muted, #6f5b47);
                    padding: 7px 10px; border-radius: 8px; font-size: 0.84rem; font-weight: 500; cursor: pointer;
                }
                .smp-inst-tab.active {
                    background: var(--card-bg, #fff); color: var(--text-dark, #111);
                    box-shadow: 0 1px 4px rgba(0,0,0,0.12); font-weight: 600;
                }
                body.dark-mode .smp-inst-tab.active { background: #2c323c; color: #fff; }
                .smp-inst-pane { display: none; font-size: 0.86rem; line-height: 1.55; }
                .smp-inst-pane.active { display: block; }
                .smp-inst-steps { margin: 0; padding-left: 18px; }
                .smp-inst-steps li { margin-bottom: 9px; }
                .smp-inst-ico {
                    display: inline-flex; align-items: center; justify-content: center;
                    vertical-align: -4px; padding: 2px 5px; margin: 0 2px;
                    border-radius: 6px; background: rgba(128,128,128,0.14);
                    color: var(--text-dark, #201610);
                }
                body.dark-mode .smp-inst-ico { color: #eaecef; background: rgba(255,255,255,0.12); }
                .smp-inst-now {
                    width: 100%; margin-top: 10px; padding: 10px 14px; border: none; border-radius: 10px;
                    background: var(--accent-cyan, #ab3334); color: #fff; font-size: 0.88rem; font-weight: 600;
                    cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 8px;
                }
                body.dark-mode .smp-inst-now { color: #111; }
                .smp-inst-note {
                    margin-top: 10px; padding: 8px 10px; border-radius: 8px;
                    background: rgba(128,128,128,0.08); font-size: 0.78rem; color: var(--text-muted, #6f5b47);
                }
                body.dark-mode .smp-inst-note { color: #9aa4b2; }
            `;
            document.head.appendChild(style);

            modal = document.createElement('div');
            modal.id = 'smp-install-modal';
            modal.innerHTML = `
                <div class="smp-inst-card" role="dialog" aria-modal="true">
                    <div class="smp-inst-head">
                        <h3 class="smp-inst-title">
                            <img src="/core/image/favicon-192.png" alt="SMP">
                            <span>Thêm vào màn hình chính</span>
                        </h3>
                        <button type="button" class="smp-inst-close" aria-label="Đóng">&times;</button>
                    </div>
                    <div class="smp-inst-tabs">
                        <button type="button" class="smp-inst-tab" data-os="android">Android</button>
                        <button type="button" class="smp-inst-tab" data-os="ios">iOS</button>
                    </div>
                    <div class="smp-inst-pane" data-pane="android">
                        <ol class="smp-inst-steps">
                            <li>Mở bằng <strong>Chrome</strong> hoặc <strong>Edge</strong>.</li>
                            <li>Bấm <strong>Cài đặt ngay</strong> bên dưới, hoặc bấm <span class="smp-inst-ico" aria-label="Menu 3 chấm"><svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="5" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="12" cy="19" r="2"/></svg></span> (góc trên phải) → <strong>Thêm vào Màn hình chính</strong> → <strong>Cài đặt</strong> (hoặc <strong>Tạo lối tắt</strong>).</li>
                        </ol>
                        <button type="button" class="smp-inst-now" id="smp-inst-android-btn" style="display:none;">
                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
                            Cài đặt ngay
                        </button>
                    </div>
                    <div class="smp-inst-pane" data-pane="ios">
                        <ol class="smp-inst-steps">
                            <li>Mở bằng <strong>Safari</strong>.</li>
                            <li>Bấm nút <span class="smp-inst-ico" aria-label="Menu trang"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><line x1="4" y1="7" x2="20" y2="7"/><line x1="4" y1="12" x2="17" y2="12"/><line x1="4" y1="17" x2="12" y2="17"/></svg></span> (hoặc <span class="smp-inst-ico" aria-label="Menu 3 chấm"><svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg></span>) → chọn <strong>Chia sẻ</strong> <span class="smp-inst-ico" aria-label="Chia sẻ iOS"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><polyline points="16 6 12 2 8 6"/><line x1="12" y1="2" x2="12" y2="15"/></svg></span>.</li>
                            <li>Bấm <strong>Xem thêm / View More</strong> (nếu chưa thấy) → chọn <span class="smp-inst-ico" aria-label="Thêm vào MH chính"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="4"/><line x1="12" y1="8" x2="12" y2="16"/><line x1="8" y1="12" x2="16" y2="12"/></svg></span> <strong>Thêm vào MH chính</strong> → <strong>Thêm</strong>.</li>
                        </ol>
                    </div>
                </div>
            `;
            document.body.appendChild(modal);

            modal.addEventListener('click', (e) => {
                if (e.target === modal || e.target.closest('.smp-inst-close')) {
                    modal.classList.remove('show');
                }
            });
            modal.querySelectorAll('.smp-inst-tab').forEach(tab => {
                tab.addEventListener('click', () => {
                    const os = tab.dataset.os;
                    modal.querySelectorAll('.smp-inst-tab').forEach(t => t.classList.toggle('active', t.dataset.os === os));
                    modal.querySelectorAll('.smp-inst-pane').forEach(p => p.classList.toggle('active', p.dataset.pane === os));
                });
            });
            modal.querySelector('#smp-inst-android-btn').addEventListener('click', async () => {
                if (typeof deferredPrompt !== 'undefined' && deferredPrompt) {
                    deferredPrompt.prompt();
                    try {
                        const { outcome } = await deferredPrompt.userChoice;
                        if (outcome === 'accepted') {
                            modal.classList.remove('show');
                            syncButton();
                        }
                    } catch (e) {}
                    deferredPrompt = null;
                }
            });
        }

        const defaultOs = isIOS() ? 'ios' : 'android';
        modal.querySelectorAll('.smp-inst-tab').forEach(t => t.classList.toggle('active', t.dataset.os === defaultOs));
        modal.querySelectorAll('.smp-inst-pane').forEach(p => p.classList.toggle('active', p.dataset.pane === defaultOs));
        const androidBtn = modal.querySelector('#smp-inst-android-btn');
        if (androidBtn) {
            androidBtn.style.display = (typeof deferredPrompt !== 'undefined' && deferredPrompt) ? 'inline-flex' : 'none';
        }
        modal.classList.add('show');
    };

    window.syncSmpInstallButton = syncButton;
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => setTimeout(syncButton, 150));
    } else {
        setTimeout(syncButton, 150);
    }
})();

// === MATHJAX OVERFLOW FIXER ===
// Chỉ chạy khi cần (sau typeset / resize), tách pha ĐỌC - GHI để tránh Layout Thrashing gây giật lag
window.fixMathJaxOverflow = function() {
    const inlineNodes = document.querySelectorAll('mjx-container:not([display="true"])');
    if (inlineNodes.length > 0) {
        const widthCache = new WeakMap();
        const updates = [];

        // Pha 1: Đọc kích thước (Read-only)
        inlineNodes.forEach(mjx => {
            const blockContainer = mjx.closest('p, li, dd, dt, div, td, th, blockquote, .exam-paper');
            if (!blockContainer) return;

            let availWidth = widthCache.get(blockContainer);
            if (availWidth === undefined) {
                const cw = blockContainer.clientWidth;
                if (cw <= 50) {
                    widthCache.set(blockContainer, -1);
                    return;
                }
                const cs = getComputedStyle(blockContainer);
                availWidth = cw - (parseFloat(cs.paddingLeft) || 0) - (parseFloat(cs.paddingRight) || 0);
                widthCache.set(blockContainer, availWidth);
            }
            if (availWidth <= 50) return;

            const naturalWidth = Math.max(mjx.scrollWidth, mjx.getBoundingClientRect().width);
            const needOverflow = naturalWidth > availWidth + 2;
            const isActive = mjx.dataset.overflowActive === '1';

            if (needOverflow && !isActive) {
                updates.push({ mjx, enable: true });
            } else if (!needOverflow && (isActive || mjx.style.display === 'block' || mjx.style.display === 'inline-block')) {
                updates.push({ mjx, enable: false });
            }
        });

        // Pha 2: Ghi style (Write-only)
        updates.forEach(({ mjx, enable }) => {
            if (enable) {
                mjx.dataset.overflowActive = '1';
                mjx.style.display = 'inline-block';
                mjx.style.verticalAlign = 'middle';
                mjx.style.overflowX = 'auto';
                mjx.style.overflowY = 'hidden';
                mjx.style.setProperty('max-width', '100%', 'important');
                mjx.style.minWidth = '0';
                mjx.style.padding = '5px 0';
                mjx.style.touchAction = 'pan-x pan-y';
                mjx.style.webkitOverflowScrolling = 'touch';
            } else {
                delete mjx.dataset.overflowActive;
                mjx.style.display = '';
                mjx.style.verticalAlign = '';
                mjx.style.overflowX = '';
                mjx.style.overflowY = '';
                mjx.style.removeProperty('max-width');
                mjx.style.minWidth = '';
                mjx.style.padding = '';
                mjx.style.touchAction = '';
                mjx.style.webkitOverflowScrolling = '';
            }
        });
    }

    // Đánh dấu mọi công thức (block + inline) đang tràn để bật trượt trái/phải + gợi ý mép mờ
    const allNodes = document.querySelectorAll('mjx-container[display="true"], mjx-container[data-overflow-active="1"]');
    const marks = [];
    allNodes.forEach(mjx => {
        marks.push({ mjx, scrollable: mjx.scrollWidth > mjx.clientWidth + 2 });
    });
    marks.forEach(({ mjx, scrollable }) => {
        mjx.classList.toggle('mjx-scrollable', scrollable);
        if (scrollable) {
            attachMathSwipe(mjx);
            updateMathScrollEdges(mjx);
        } else {
            mjx.classList.remove('mjx-scrolled', 'mjx-at-end');
        }
    });
};

function updateMathScrollEdges(el) {
    const max = el.scrollWidth - el.clientWidth;
    el.classList.toggle('mjx-scrolled', el.scrollLeft > 2);
    el.classList.toggle('mjx-at-end', el.scrollLeft >= max - 2);
}

// Trượt bằng chuột (kéo) cho desktop; cảm ứng dùng cuộn ngang gốc của trình duyệt
function attachMathSwipe(el) {
    if (el.dataset.swipeBound === '1') return;
    el.dataset.swipeBound = '1';
    el.addEventListener('scroll', () => updateMathScrollEdges(el), { passive: true });

    let startX = 0, startLeft = 0, dragging = false, moved = false;
    el.addEventListener('pointerdown', (e) => {
        if (e.pointerType !== 'mouse' || e.button !== 0 || !el.classList.contains('mjx-scrollable')) return;
        dragging = true; moved = false;
        startX = e.clientX; startLeft = el.scrollLeft;
    });
    window.addEventListener('pointermove', (e) => {
        if (!dragging) return;
        const dx = e.clientX - startX;
        if (!moved && Math.abs(dx) > 4) {
            moved = true;
            el.classList.add('mjx-dragging');
        }
        if (moved) el.scrollLeft = startLeft - dx;
    }, { passive: true });
    window.addEventListener('pointerup', () => {
        if (!dragging) return;
        dragging = false;
        el.classList.remove('mjx-dragging');
    });
    // Lăn chuột dọc khi giữ Shift đã được trình duyệt hỗ trợ; thêm lăn ngang bằng trackpad mặc định
}

(function() {
    let resizeTimer = null;
    window.addEventListener('resize', () => {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(window.fixMathJaxOverflow, 180);
    }, { passive: true });
    document.addEventListener('toggle', (e) => {
        if (e.target && e.target.tagName === 'DETAILS' && e.target.open) {
            requestAnimationFrame(window.fixMathJaxOverflow);
            setTimeout(window.fixMathJaxOverflow, 80);
        }
    }, true);
    if (document.readyState === 'complete') {
        setTimeout(window.fixMathJaxOverflow, 150);
    } else {
        window.addEventListener('load', () => setTimeout(window.fixMathJaxOverflow, 150), { once: true });
    }
})();


// === HIGHLIGHT ACTIVE NAV LINK ===
function setActiveNav() {
    let current = window.location.pathname;
    // Normalise trailing slash to /home.html
    if (current === '/' || current === '') current = '/home.html';
    if (current === '/SMP' || current === '/') current = '/home.html';
    document.querySelectorAll('.sidebar-nav a, .mobile-bottom-nav a').forEach(a => {
        a.classList.toggle('active', a.getAttribute('href') === current);
    });
}

// === POST VIEWER (Xem trước đã được gỡ bỏ hoàn toàn, bấm vào thẻ chuyển hướng trực tiếp) ===
const PostViewer = {
    _currentUrl: null,
    _savedContent: null,

    init() {
        // Gỡ bỏ modal xem trước nếu còn tồn tại trong DOM
        const existingModal = document.getElementById('post-viewer-modal');
        if (existingModal) existingModal.remove();
    },

    loadIntoRightColumn(url, col) {
        if (url) window.location.href = url;
    },

    restoreRightColumn() {},

    openHTML(htmlContent) {}
};

window.PostViewer = PostViewer;

// === ADD SAVE BUTTONS TO CARDS DYNAMICALLY ===
function addSaveButtonsToCards() {
    const cards = document.querySelectorAll('.card, .featured-card');
    cards.forEach(card => {
        if (card.querySelector('.card-save-btn')) return;

        const link = card.querySelector('.card-link, .featured-link');
        const titleEl = card.querySelector('h3');
        if (!link || !titleEl) return;

        const url = link.getAttribute('href');
        const title = titleEl.innerText.trim();

        if (!url || url.startsWith('http') || url.startsWith('#') || url.includes('forum.html')) return;

        const postId = decodeURIComponent(url.split('/').pop().replace('.html', ''));

        const saveBtn = document.createElement('button');
        saveBtn.className = 'card-save-btn';
        saveBtn.title = 'Lưu bài viết';
        saveBtn.setAttribute('aria-label', 'Lưu bài viết');
        saveBtn.innerHTML = '&#x2606;';
        Object.assign(saveBtn.style, {
            background: 'none',
            border: '1px solid var(--border-light)',
            color: 'var(--text-muted)',
            padding: '2px 8px',
            borderRadius: '4px',
            cursor: 'pointer',
            fontSize: '1.1rem',
            lineHeight: '1',
            fontFamily: "'JetBrains Mono', monospace",
            transition: 'all 0.2s',
            marginLeft: 'auto'
        });
        
        saveBtn.onmouseover = () => { saveBtn.style.color = 'var(--accent-gold)'; saveBtn.style.borderColor = 'var(--accent-gold)'; };
        saveBtn.onmouseout = () => { 
            if (!saveBtn.classList.contains('saved-active')) { 
                saveBtn.style.color = 'var(--text-muted)'; 
                saveBtn.style.borderColor = 'var(--border-light)'; 
            } 
        };

        saveBtn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            if (window.toggleSavePost) {
                const fullUrl = window.location.origin + url;
                window.toggleSavePost(postId, title, fullUrl, saveBtn);
            } else {
                if (window.smpToast) window.smpToast('Vui lòng đăng nhập để lưu bài viết!', 'warn'); else alert('Vui lòng đăng nhập để lưu bài viết!');
            }
        });

        const footerDiv = document.createElement('div');
        footerDiv.style.display = 'flex';
        footerDiv.style.justifyContent = 'space-between';
        footerDiv.style.alignItems = 'center';
        footerDiv.style.marginTop = '15px';
        
        link.style.marginTop = '0';
        
        link.parentNode.insertBefore(footerDiv, link);
        footerDiv.appendChild(link);
        footerDiv.appendChild(saveBtn);
    });
}

// === INIT ON DOM READY ===
function initShared() {
    if (window.location.search.includes('embed=true')) {
        document.body.classList.add('embed-mode');
    }
    
    window.DarkMode.init();
    LiveSearch.init();
    setActiveNav();
    PostViewer.init();
    addSaveButtonsToCards();

    // Fetch and display view count for posts
    const viewCountEl = document.getElementById('post-view-count');
    if (viewCountEl) {
        const postIdMeta = document.querySelector('meta[name="post-id"]');
        const postId = postIdMeta ? postIdMeta.getAttribute('content') : null;
        if (postId) {
            fetch(`${API_BASE}/api/views/${postId}`, { method: 'POST', headers: (window.smpViewHeaders ? window.smpViewHeaders() : {}) })
                .then(res => res.json())
                .then(data => {
                    if (data.views !== undefined) {
                        viewCountEl.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align: middle; display: inline-block; margin-right: 4px; margin-top: -2px;"><path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0z"/><circle cx="12" cy="12" r="3"/></svg>${data.views}`;
                    }
                })
                .catch(err => console.error('Error fetching view count:', err));
        }
    }

    // === BACK BUTTON: dùng history.back() thay vì link cứng ===
    // Intercept tất cả .exam-back-btn để quay lại trang trước
    document.querySelectorAll('.exam-back-btn').forEach(btn => {
        btn.addEventListener('click', function(e) {
            if (window.history.length > 1) {
                e.preventDefault();
                window.history.back();
            }
        });
    });

    initCustomCursor();
    initFadeUpAnimation();
    syncSavedPostsState();
    initLearningProgressTracker();
}

// === TOGGLE SAVE POST GLOBAL LOGIC ===
window.toggleSavePost = async function(postId, postTitle, postUrl, btnElement) {
    const token = localStorage.getItem('smp_access_token');
    if (!token) {
        if (window.smpToast) window.smpToast("Vui lòng đăng nhập để lưu bài viết!", "warn"); else alert("Vui lòng đăng nhập để lưu bài viết!");
        if (window.openAuthModal) window.openAuthModal('login');
        return;
    }
    
    const isPageBtn = btnElement.id === 'save-post-btn';
    const isIconOnlyBtn = isPageBtn || btnElement.id === 'save-thread-btn' || /^[☆★\s]+$/.test((btnElement.textContent || '').trim());
    const originalHtml = btnElement.innerHTML;
    btnElement.disabled = true;
    if (!isIconOnlyBtn) {
        btnElement.style.fontFamily = "'JetBrains Mono', monospace";
        btnElement.innerText = 'Đang xử lý...';
    } else {
        btnElement.style.opacity = '0.5';
    }
    
    try {
        const res = await fetch(`${API_BASE}/api/users/saved`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ postId, postTitle, postUrl })
        });
        
        const data = await res.json();
        if (res.ok) {
            if (data.saved) {
                if (isPageBtn) {
                    btnElement.innerHTML = '&#x2605;';
                    btnElement.classList.add('saved-active');
                    btnElement.style.color = 'var(--accent-gold)';
                    btnElement.title = 'Đã lưu bài viết';
                } else {
                    btnElement.innerHTML = '&#x2605;';
                    btnElement.title = 'Đã lưu bài viết';
                    btnElement.classList.add('saved-active');
                    btnElement.style.color = 'var(--accent-gold)';
                    btnElement.style.borderColor = 'var(--accent-gold)';
                }
            } else {
                if (isPageBtn) {
                    btnElement.innerHTML = '&#x2606;';
                    btnElement.classList.remove('saved-active');
                    btnElement.style.color = 'var(--text-muted)';
                    btnElement.title = 'Lưu bài viết';
                } else {
                    btnElement.innerHTML = '&#x2606;';
                    btnElement.title = 'Lưu bài viết';
                    btnElement.classList.remove('saved-active');
                    btnElement.style.color = 'var(--text-muted)';
                    btnElement.style.borderColor = 'var(--border-light)';
                }
            }
        } else {
            btnElement.innerHTML = originalHtml;
            if (window.smpToast) window.smpToast(data.detail || "Lỗi lưu bài viết", "error"); else alert(data.detail || "Lỗi lưu bài viết");
        }
    } catch (err) {
        btnElement.innerHTML = originalHtml;
        if (window.smpToast) window.smpToast("Không thể kết nối đến máy chủ.", "error"); else alert("Không thể kết nối đến máy chủ.");
    } finally {
        btnElement.disabled = false;
        btnElement.style.opacity = '1';
    }
}

// === CUSTOM CURSOR ===
function initCustomCursor() {
    if (window.matchMedia('(pointer: coarse)').matches) return; // Ignore on touch devices

    const cursor = document.createElement('div');
    cursor.className = 'custom-cursor';
    document.body.appendChild(cursor);

    let cursorX = -100, cursorY = -100, cursorVisible = false, cursorRaf = 0;

    function updateCursorFrame() {
        cursorRaf = 0;
        cursor.style.transform = `translate3d(${cursorX}px, ${cursorY}px, 0) translate(-50%, -50%)`;
        cursor.style.opacity = cursorVisible ? '1' : '0';
    }

    document.addEventListener('mousemove', (e) => {
        cursorX = e.clientX;
        cursorY = e.clientY;
        cursorVisible = !(e.clientX <= 1 || e.clientY <= 1 || e.clientX >= window.innerWidth - 1 || e.clientY >= window.innerHeight - 1);
        if (!cursorRaf) {
            cursorRaf = requestAnimationFrame(updateCursorFrame);
        }
    }, { passive: true });

    document.addEventListener('mouseleave', () => {
        cursorVisible = false;
        if (!cursorRaf) cursorRaf = requestAnimationFrame(updateCursorFrame);
    }, { passive: true });

    document.addEventListener('mouseenter', () => {
        cursorVisible = true;
        if (!cursorRaf) cursorRaf = requestAnimationFrame(updateCursorFrame);
    }, { passive: true });

    // Dùng Event Delegation thay cho MutationObserver toàn trang (tránh lag khi MathJax render DOM)
    const INTERACTIVE_SEL = 'a, button, input, textarea, select, .sidebar-toggle, .post-card, .custom-cursor-hover, .thread-item';
    document.addEventListener('mouseover', (e) => {
        if (e.target && typeof e.target.closest === 'function' && e.target.closest(INTERACTIVE_SEL)) {
            cursor.classList.add('hovering');
        } else {
            cursor.classList.remove('hovering');
        }
    }, { passive: true });
}

// === FADE-UP ANIMATION ===
function initFadeUpAnimation() {
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('visible');
                observer.unobserve(entry.target);
            }
        });
    }, { threshold: 0.1 });

    const observeFadeElements = () => {
        document.querySelectorAll('.post-card, .post-container, .forum-post, .home-banner, .comment-item').forEach(el => {
            if (!el.classList.contains('fade-up')) el.classList.add('fade-up');
            if (!el.dataset.fadeObserved) {
                observer.observe(el);
                el.dataset.fadeObserved = 'true';
            }
        });
    };

    observeFadeElements();

    // Debounce MutationObserver và bỏ qua các node MathJax để tránh giật khi render công thức
    let fadeTimer = null;
    const mutObserver = new MutationObserver((mutations) => {
        for (let i = 0; i < mutations.length; i++) {
            const m = mutations[i];
            if (m.addedNodes.length > 0 && !(m.target && m.target.nodeName && m.target.nodeName.startsWith('MJX-'))) {
                clearTimeout(fadeTimer);
                fadeTimer = setTimeout(observeFadeElements, 120);
                break;
            }
        }
    });
    mutObserver.observe(document.body, { childList: true, subtree: true });
}

window.smpRefreshShared = function () {
    try { setActiveNav(); } catch (e) {}
    try { addSaveButtonsToCards(); } catch (e) {}
};

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initShared);
} else {
    initShared();
}

// === GLOBAL TOAST, CONFIRM & KEYBOARD SHORTCUTS (PHASE 3 UX) ===
window.smpToast = function (message, type) {
    type = type || 'info';
    let wrap = document.getElementById('smp-toast-wrap');
    if (!wrap) {
        wrap = document.createElement('div');
        wrap.id = 'smp-toast-wrap';
        wrap.setAttribute('aria-live', 'polite');
        document.body.appendChild(wrap);
    }
    const toast = document.createElement('div');
    toast.className = 'smp-toast smp-toast-' + type;
    toast.textContent = String(message || '');
    wrap.appendChild(toast);
    requestAnimationFrame(() => toast.classList.add('show'));
    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => toast.remove(), 220);
    }, 2600);
};

window.smpConfirm = function (title, message) {
    return new Promise((resolve) => {
        const overlay = document.createElement('div');
        overlay.className = 'smp-confirm-overlay';
        const box = document.createElement('div');
        box.className = 'smp-confirm-box';

        const h = document.createElement('h4');
        h.textContent = title || 'Xác nhận';
        const p = document.createElement('p');
        p.textContent = message || '';

        const actions = document.createElement('div');
        actions.className = 'smp-confirm-actions';
        const cancelBtn = document.createElement('button');
        cancelBtn.type = 'button';
        cancelBtn.className = 'smp-confirm-btn cancel';
        cancelBtn.textContent = 'Hủy';
        const okBtn = document.createElement('button');
        okBtn.type = 'button';
        okBtn.className = 'smp-confirm-btn ok';
        okBtn.textContent = 'Xác nhận';

        actions.appendChild(cancelBtn);
        actions.appendChild(okBtn);
        box.appendChild(h);
        box.appendChild(p);
        box.appendChild(actions);
        overlay.appendChild(box);
        document.body.appendChild(overlay);

        const finish = (val) => {
            document.removeEventListener('keydown', onKey);
            overlay.classList.remove('show');
            setTimeout(() => overlay.remove(), 180);
            resolve(val);
        };
        const onKey = (e) => {
            if (e.key === 'Escape') finish(false);
            else if (e.key === 'Enter') finish(true);
        };
        cancelBtn.addEventListener('click', () => finish(false));
        okBtn.addEventListener('click', () => finish(true));
        overlay.addEventListener('click', (e) => { if (e.target === overlay) finish(false); });
        document.addEventListener('keydown', onKey);
        requestAnimationFrame(() => overlay.classList.add('show'));
    });
};

// Global shortcuts: Ctrl/Cmd + K opens search, Esc closes overlays
document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        const searchWrapper = document.querySelector('.topbar .search-wrapper');
        const input = searchWrapper ? searchWrapper.querySelector('.search-input, input') : null;
        if (input) {
            e.preventDefault();
            searchWrapper.classList.add('mobile-active');
            setTimeout(() => { input.focus(); input.select && input.select(); }, 20);
        }
    } else if (e.key === 'Escape') {
        const notif = document.getElementById('notif-dropdown');
        if (notif && notif.style.display === 'block') notif.style.display = 'none';
        document.querySelectorAll('.search-wrapper.mobile-active, .search-wrapper-article.mobile-active').forEach(el => el.classList.remove('mobile-active'));
    }
});

window.getUserId = function() {
    const userId = localStorage.getItem('smp_user_id');
    if (userId) return userId;
    const token = localStorage.getItem('smp_access_token');
    if (!token) return '';
    try {
        const base64Url = token.split('.')[1];
        const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
        const jsonPayload = decodeURIComponent(atob(base64).split('').map(function(c) {
            return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
        }).join(''));
        const payload = JSON.parse(jsonPayload);
        if (payload && payload.sub) {
            localStorage.setItem('smp_user_id', payload.sub);
            return payload.sub;
        }
    } catch (e) {
        console.error("Error parsing token sub", e);
    }
    return '';
};

window.getSMPUserEmail = async function() {
    const cached = localStorage.getItem('smp_user_email');
    if (cached && cached.includes('@')) return cached;
    const token = localStorage.getItem('smp_access_token');
    if (!token) return '';
    try {
        const base = (typeof API_BASE !== 'undefined' && API_BASE) ? API_BASE : 'https://smp-backend-kcwn.onrender.com';
        const res = await fetch(`${base}/api/auth/me`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        if (res.ok) {
            const u = await res.json();
            if (u && u.email) {
                localStorage.setItem('smp_user_email', u.email);
                return u.email;
            }
        }
    } catch (e) {}
    return '';
};

// === SYNC SAVED POSTS STATE ===
async function syncSavedPostsState() {
    const token = localStorage.getItem('smp_access_token');
    if (!token) return;

    try {
        const res = await fetch(`${API_BASE}/api/users/saved`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        if (!res.ok) return;
        const savedList = await res.json();
        const savedIds = new Set(savedList.map(p => p.postId));

        // Update card buttons
        document.querySelectorAll('.card, .featured-card').forEach(card => {
            const link = card.querySelector('.card-link, .featured-link');
            if (!link) return;
            const url = link.getAttribute('href');
            if (!url) return;
            const postId = decodeURIComponent(url.split('/').pop().replace('.html', ''));
            if (savedIds.has(postId)) {
                const btn = card.querySelector('.card-save-btn');
                if (btn) {
                    btn.innerHTML = '&#x2605;';
                    btn.title = 'Đã lưu bài viết';
                    btn.classList.add('saved-active');
                    btn.style.color = 'var(--accent-gold)';
                    btn.style.borderColor = 'var(--accent-gold)';
                }
            }
        });

        // Update page-level save button if it exists
        const pageSaveBtn = document.getElementById('save-post-btn');
        if (pageSaveBtn) {
            const postId = decodeURIComponent(window.location.pathname.split('/').pop().replace('.html', ''));
            if (savedIds.has(postId)) {
                pageSaveBtn.innerHTML = '&#x2605;';
                pageSaveBtn.classList.add('saved-active');
                pageSaveBtn.style.color = 'var(--accent-gold)';
                pageSaveBtn.title = 'Đã lưu bài viết';
            } else {
                pageSaveBtn.innerHTML = '&#x2606;';
                pageSaveBtn.classList.remove('saved-active');
                pageSaveBtn.style.color = 'var(--text-muted)';
                pageSaveBtn.title = 'Lưu bài viết';
            }
        }
    } catch (err) {
        console.error('Error syncing saved posts state:', err);
    }
}

// === LEARNING PROGRESS TRACKER ===
function initLearningProgressTracker() {
    const postIdMeta = document.querySelector('meta[name="post-id"]');
    if (!postIdMeta) return;
    const postId = postIdMeta.getAttribute('content');

    const topicLists = document.querySelectorAll('ol.topic-list');
    if (topicLists.length === 0) return;

    const container = document.querySelector('.smp-dynamic-theme');
    let progressBarContainer = null;
    if (container) {
        progressBarContainer = document.createElement('div');
        progressBarContainer.className = 'progress-tracker-header fade-up';
        progressBarContainer.innerHTML = `
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px; font-family:'JetBrains Mono',monospace; font-size:0.85rem;">
                <span style="color:var(--text-muted);">Tiến độ học tập chuyên đề</span>
                <span id="smp-progress-percent" style="font-weight:bold; color:var(--accent-cyan);">0%</span>
            </div>
            <div style="width:100%; height:8px; background:var(--border-light); border-radius:4px; overflow:hidden;">
                <div id="smp-progress-bar" style="width:0%; height:100%; background:linear-gradient(90deg, var(--accent-cyan), var(--accent-gold)); transition:width 0.3s ease;"></div>
            </div>
        `;
        const headerBox = container.querySelector('.header-box');
        if (headerBox) {
            headerBox.parentNode.insertBefore(progressBarContainer, headerBox.nextSibling);
        }
    }

    let totalItems = 0;
    let checkedItems = 0;
    const checkboxes = [];

    function updateOverallProgress() {
        checkedItems = checkboxes.filter(cb => cb.checked).length;
        const percent = totalItems > 0 ? Math.round((checkedItems / totalItems) * 100) : 0;
        const percentEl = document.getElementById('smp-progress-percent');
        const barEl = document.getElementById('smp-progress-bar');
        if (percentEl) percentEl.textContent = `${percent}% (${checkedItems}/${totalItems} bài hoàn thành)`;
        if (barEl) barEl.style.width = `${percent}%`;
    }

    topicLists.forEach((list, listIdx) => {
        const parentItems = list.querySelectorAll(':scope > li');
        parentItems.forEach((parentItem, parentIdx) => {
            const subItems = parentItem.querySelectorAll('ol > li');
            subItems.forEach((subItem, subIdx) => {
                totalItems++;
                const key = `progress-${postId}-${listIdx}-${parentIdx}-${subIdx}`;
                
                subItem.classList.add('has-progress-tracker');
                
                const checkbox = document.createElement('input');
                checkbox.type = 'checkbox';
                checkbox.className = 'smp-progress-checkbox';
                
                const completed = localStorage.getItem(key) === 'true';
                checkbox.checked = completed;
                if (completed) {
                    subItem.style.opacity = '0.65';
                }
                
                checkbox.addEventListener('change', () => {
                    localStorage.setItem(key, checkbox.checked ? 'true' : 'false');
                    if (checkbox.checked) {
                        subItem.style.opacity = '0.65';
                    } else {
                        subItem.style.opacity = '1';
                    }
                    updateOverallProgress();
                });
                
                subItem.insertBefore(checkbox, subItem.firstChild);
                checkboxes.push(checkbox);
            });
        });
    });

    updateOverallProgress();
}

// === DAILY WEB VISIT & USAGE TRACKER (HEATMAP 1 -> 10) ===
(function recordDailyWebVisit() {
    function getTodayYMD() {
        const now = new Date();
        const y = now.getFullYear();
        const m = String(now.getMonth() + 1).padStart(2, '0');
        const d = String(now.getDate()).padStart(2, '0');
        return `${y}-${m}-${d}`;
    }

    function syncVisitToBackend(dateStr, delta) {
        try {
            const token = localStorage.getItem('smp_access_token');
            if (!token) return;
            if (sessionStorage.getItem('smp_visit_api_missing') === '1') return;
            const apiBase = window.API_BASE_URL || 'https://smp-backend-kcwn.onrender.com';
            fetch(`${apiBase}/api/activity/visit`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({ date: dateStr, delta })
            }).then(res => {
                if (res && (res.status === 404 || res.status === 405)) {
                    sessionStorage.setItem('smp_visit_api_missing', '1');
                }
            }).catch(() => {});
        } catch (e) {}
    }

    function bumpTodayCount(delta) {
        try {
            const today = getTodayYMD();
            const username = localStorage.getItem('smp_username') || 'guest';
            const storageKey = `smp_web_visits_${username}`;
            const visits = JSON.parse(localStorage.getItem(storageKey) || '{}');
            visits[today] = (visits[today] || 0) + delta;
            localStorage.setItem(storageKey, JSON.stringify(visits));
            syncVisitToBackend(today, delta);
        } catch (e) {}
    }

    try {
        if (sessionStorage.getItem('smp_visit_counted_session') !== '1') {
            sessionStorage.setItem('smp_visit_counted_session', '1');
            bumpTodayCount(1);
        }

        // Nếu mở 1 lần và học lâu: mỗi 15 phút tab đang mở hiển thị tính thêm +1 lượt sử dụng
        setInterval(function () {
            if (document.visibilityState !== 'visible') return;
            try {
                const today = getTodayYMD();
                const username = localStorage.getItem('smp_username') || 'guest';
                const minKey = `smp_web_active_mins_${username}_${today}`;
                let mins = parseInt(localStorage.getItem(minKey) || '0', 10) + 1;
                if (mins >= 15) {
                    mins -= 15;
                    bumpTodayCount(1);
                }
                localStorage.setItem(minKey, String(mins));
            } catch (e) {}
        }, 60000);
    } catch (e) {}
})();

// ========================================================
// NÚT TRÒN BÁO CÁO SỰ CỐ / GÓP Ý (CHỈ USER ĐĂNG NHẬP SMP)
// ========================================================
(function initSmpFeedbackWidget() {
    const GAS_URL = 'https://script.google.com/macros/s/AKfycbwdOWHrWq0fSP9gW8UMk-MjH2pWwlipoZHFDDiI6u2Qx7k8NM7bt6Pe5KYylU1CunOqAA/exec';
    let selectedFiles = [];
    let currentKind = 'Báo cáo sự cố';

    function compressToBase64(file) {
        return new Promise((resolve, reject) => {
            const img = new Image();
            const url = URL.createObjectURL(file);
            img.onload = () => {
                URL.revokeObjectURL(url);
                const maxW = 1280;
                let w = img.width, h = img.height;
                if (w > maxW) {
                    h = Math.round(h * (maxW / w));
                    w = maxW;
                }
                const canvas = document.createElement('canvas');
                canvas.width = w;
                canvas.height = h;
                const ctx = canvas.getContext('2d');
                if (ctx) {
                    ctx.drawImage(img, 0, 0, w, h);
                    const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
                    resolve({
                        name: (file.name || 'screenshot').replace(/\.[^.]+$/, '') + '.jpg',
                        mimeType: 'image/jpeg',
                        data: dataUrl.split(',')[1]
                    });
                    return;
                }
                fallbackRead();
            };
            img.onerror = () => { URL.revokeObjectURL(url); fallbackRead(); };
            function fallbackRead() {
                const reader = new FileReader();
                reader.onload = () => resolve({
                    name: file.name || 'image.png',
                    mimeType: file.type || 'image/png',
                    data: String(reader.result || '').split(',')[1]
                });
                reader.onerror = reject;
                reader.readAsDataURL(file);
            }
            img.src = url;
        });
    }

    function mountWidget() {
        const token = localStorage.getItem('smp_access_token');
        if (!token || document.getElementById('smp-fb-fab')) return;

        const style = document.createElement('style');
        style.textContent = `
            #smp-fb-fab {
                position: fixed;
                right: 22px;
                bottom: 22px;
                width: 38px;
                height: 38px;
                border-radius: 50%;
                border: 1px solid var(--border-light, #e5dac4);
                background: rgba(255, 253, 247, 0.88);
                backdrop-filter: blur(12px);
                -webkit-backdrop-filter: blur(12px);
                color: var(--text-muted, #6f5b47);
                box-shadow: 0 4px 16px rgba(0, 0, 0, 0.12);
                display: flex;
                align-items: center;
                justify-content: center;
                cursor: pointer;
                z-index: 9990;
                transition: transform 0.2s ease, color 0.2s ease, border-color 0.2s ease, box-shadow 0.2s ease;
                padding: 0;
            }
            #smp-fb-fab:hover {
                transform: translateY(-2px);
                color: var(--accent-cyan, #ab3334);
                border-color: var(--accent-cyan, #ab3334);
                box-shadow: 0 6px 20px rgba(0, 0, 0, 0.18);
            }
            body.dark-mode #smp-fb-fab {
                background: rgba(28, 32, 39, 0.86);
                border-color: rgba(255, 255, 255, 0.12);
                color: #b8c0cc;
            }
            body.dark-mode #smp-fb-fab:hover {
                color: var(--accent-cyan, #5ce1e6);
                border-color: var(--accent-cyan, #5ce1e6);
            }
            @media (max-width: 768px) {
                #smp-fb-fab {
                    right: 14px;
                    bottom: 74px;
                    width: 40px;
                    height: 40px;
                }
            }
            #smp-fb-modal {
                position: fixed;
                inset: 0;
                background: rgba(0, 0, 0, 0.45);
                backdrop-filter: blur(6px);
                -webkit-backdrop-filter: blur(6px);
                z-index: 100150;
                display: none;
                align-items: center;
                justify-content: center;
                padding: 16px;
            }
            #smp-fb-modal.show { display: flex; }
            .smp-fb-card {
                width: 100%;
                max-width: 430px;
                background: var(--card-bg, #fffdf7);
                color: var(--text-dark, #201610);
                border: 1px solid var(--border-light, #e5dac4);
                border-radius: 16px;
                padding: 20px;
                box-shadow: 0 20px 50px rgba(0, 0, 0, 0.25);
                font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", sans-serif;
            }
            body.dark-mode .smp-fb-card {
                background: #1b1f26;
                color: #eaecef;
                border-color: #2d333d;
            }
            .smp-fb-head {
                display: flex;
                align-items: center;
                justify-content: space-between;
                margin-bottom: 14px;
            }
            .smp-fb-title {
                font-size: 1.02rem;
                font-weight: 600;
                margin: 0;
                display: flex;
                align-items: center;
                gap: 8px;
            }
            .smp-fb-close {
                width: 28px;
                height: 28px;
                border-radius: 50%;
                border: none;
                background: rgba(128, 128, 128, 0.14);
                color: inherit;
                font-size: 16px;
                cursor: pointer;
                display: flex;
                align-items: center;
                justify-content: center;
            }
            .smp-fb-seg {
                display: grid;
                grid-template-columns: 1fr 1fr;
                gap: 4px;
                padding: 3px;
                background: rgba(128, 128, 128, 0.12);
                border-radius: 10px;
                margin-bottom: 12px;
            }
            .smp-fb-seg-btn {
                border: none;
                background: transparent;
                color: var(--text-muted, #6f5b47);
                padding: 7px 10px;
                border-radius: 8px;
                font-size: 0.84rem;
                font-weight: 500;
                cursor: pointer;
                transition: all 0.18s ease;
            }
            .smp-fb-seg-btn.active {
                background: var(--card-bg, #fff);
                color: var(--text-dark, #111);
                box-shadow: 0 1px 4px rgba(0, 0, 0, 0.12);
                font-weight: 600;
            }
            body.dark-mode .smp-fb-seg-btn.active {
                background: #2c323c;
                color: #fff;
            }
            .smp-fb-text {
                width: 100%;
                min-height: 105px;
                padding: 10px 12px;
                border-radius: 10px;
                border: 1px solid var(--border-light, #e5dac4);
                background: rgba(128, 128, 128, 0.04);
                color: inherit;
                font-size: 0.92rem;
                line-height: 1.5;
                resize: vertical;
                box-sizing: border-box;
                outline: none;
            }
            .smp-fb-text:focus {
                border-color: var(--accent-cyan, #ab3334);
            }
            .smp-fb-thumbs {
                display: flex;
                flex-wrap: wrap;
                gap: 8px;
                margin-top: 10px;
            }
            .smp-fb-thumb {
                position: relative;
                width: 58px;
                height: 58px;
                border-radius: 8px;
                overflow: hidden;
                border: 1px solid var(--border-light, #e5dac4);
            }
            .smp-fb-thumb img {
                width: 100%;
                height: 100%;
                object-fit: cover;
                display: block;
            }
            .smp-fb-thumb button {
                position: absolute;
                top: 2px;
                right: 2px;
                width: 18px;
                height: 18px;
                border-radius: 50%;
                border: none;
                background: rgba(0, 0, 0, 0.65);
                color: #fff;
                font-size: 12px;
                line-height: 1;
                cursor: pointer;
                padding: 0;
            }
            .smp-fb-actions {
                display: flex;
                align-items: center;
                justify-content: space-between;
                margin-top: 14px;
                gap: 10px;
            }
            .smp-fb-add-img {
                display: inline-flex;
                align-items: center;
                gap: 6px;
                padding: 7px 12px;
                border-radius: 999px;
                border: 1px solid var(--border-light, #e5dac4);
                background: transparent;
                color: inherit;
                font-size: 0.82rem;
                cursor: pointer;
            }
            .smp-fb-send {
                padding: 8px 18px;
                border-radius: 999px;
                border: none;
                background: var(--accent-cyan, #ab3334);
                color: #fff;
                font-size: 0.86rem;
                font-weight: 600;
                cursor: pointer;
                display: inline-flex;
                align-items: center;
                gap: 6px;
            }
            body.dark-mode .smp-fb-send { color: #111; }
            .smp-fb-send:disabled { opacity: 0.6; cursor: default; }
        `;
        document.head.appendChild(style);

        // Nút tròn nhỏ chuẩn iOS (SF Symbol exclamationmark.bubble)
        const fab = document.createElement('button');
        fab.id = 'smp-fb-fab';
        fab.type = 'button';
        fab.title = 'Báo cáo sự cố / Góp ý';
        fab.setAttribute('aria-label', 'Báo cáo sự cố hoặc góp ý');
        fab.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/><line x1="12" y1="8" x2="12" y2="12.5"/><circle cx="12" cy="15.8" r="0.6" fill="currentColor"/></svg>`;

        const modal = document.createElement('div');
        modal.id = 'smp-fb-modal';
        modal.innerHTML = `
            <div class="smp-fb-card" role="dialog" aria-modal="true">
                <div class="smp-fb-head">
                    <h3 class="smp-fb-title">
                        <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/><line x1="12" y1="8" x2="12" y2="12.5"/><circle cx="12" cy="15.8" r="0.6" fill="currentColor"/></svg>
                        Phản hồi &amp; Báo lỗi
                    </h3>
                    <button type="button" class="smp-fb-close" aria-label="Đóng">&times;</button>
                </div>
                <div class="smp-fb-seg">
                    <button type="button" class="smp-fb-seg-btn active" data-kind="Báo cáo sự cố">Báo cáo sự cố</button>
                    <button type="button" class="smp-fb-seg-btn" data-kind="Góp ý">Góp ý cải thiện</button>
                </div>
                <textarea class="smp-fb-text" id="smp-fb-desc" placeholder="Mô tả sự cố hoặc góp ý của bạn... (có thể Ctrl+V dán ảnh chụp màn hình)"></textarea>
                <div class="smp-fb-thumbs" id="smp-fb-thumbs"></div>
                <div class="smp-fb-actions">
                    <label class="smp-fb-add-img">
                        <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="18" x="3" y="3" rx="2" ry="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/></svg>
                        <span>Thêm ảnh</span>
                        <input type="file" id="smp-fb-files" accept="image/*" multiple style="display:none;">
                    </label>
                    <button type="button" class="smp-fb-send" id="smp-fb-send-btn">Gửi phản hồi</button>
                </div>
            </div>
        `;

        document.body.appendChild(fab);
        document.body.appendChild(modal);

        const descEl = modal.querySelector('#smp-fb-desc');
        const thumbsEl = modal.querySelector('#smp-fb-thumbs');
        const fileInput = modal.querySelector('#smp-fb-files');
        const sendBtn = modal.querySelector('#smp-fb-send-btn');

        function renderThumbs() {
            thumbsEl.innerHTML = '';
            selectedFiles.forEach((f, idx) => {
                const box = document.createElement('div');
                box.className = 'smp-fb-thumb';
                const img = document.createElement('img');
                const url = URL.createObjectURL(f);
                img.src = url;
                img.onload = () => URL.revokeObjectURL(url);
                const rm = document.createElement('button');
                rm.type = 'button';
                rm.textContent = '×';
                rm.onclick = () => { selectedFiles.splice(idx, 1); renderThumbs(); };
                box.appendChild(img);
                box.appendChild(rm);
                thumbsEl.appendChild(box);
            });
        }

        function addImages(fileList) {
            for (const f of fileList) {
                if (f && String(f.type || '').startsWith('image/') && selectedFiles.length < 5) {
                    selectedFiles.push(f);
                }
            }
            renderThumbs();
        }

        fab.addEventListener('click', () => {
            modal.classList.add('show');
            setTimeout(() => descEl.focus(), 50);
        });
        modal.addEventListener('click', (e) => {
            if (e.target === modal || e.target.closest('.smp-fb-close')) {
                modal.classList.remove('show');
            }
        });
        modal.querySelectorAll('.smp-fb-seg-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                modal.querySelectorAll('.smp-fb-seg-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                currentKind = btn.dataset.kind;
            });
        });
        fileInput.addEventListener('change', () => {
            addImages(Array.from(fileInput.files || []));
            fileInput.value = '';
        });
        modal.addEventListener('paste', (e) => {
            const items = e.clipboardData && e.clipboardData.items;
            if (!items) return;
            const imgs = [];
            for (const it of items) {
                if (it.type && it.type.startsWith('image/')) {
                    const f = it.getAsFile();
                    if (f) imgs.push(f);
                }
            }
            if (imgs.length > 0) addImages(imgs);
        });

        sendBtn.addEventListener('click', async () => {
            const desc = descEl.value.trim();
            if (!desc) {
                if (window.smpToast) window.smpToast('Vui lòng nhập nội dung mô tả sự cố hoặc góp ý.', 'warn'); else alert('Vui lòng nhập nội dung mô tả sự cố hoặc góp ý.');
                descEl.focus();
                return;
            }
            const username = localStorage.getItem('smp_username') || 'Thành viên SMP';
            sendBtn.disabled = true;
            sendBtn.textContent = 'Đang gửi...';
            try {
                const filesData = [];
                for (const f of selectedFiles) {
                    filesData.push(await compressToBase64(f));
                }
                const payload = {
                    type: 'loi_giai',
                    name: `${username} (${currentKind})`,
                    contact: `Tài khoản SMP: @${username} | Trang: ${window.location.pathname}`,
                    problem: `[${currentKind}] ${window.location.pathname}`,
                    content: `[${currentKind}]\nTrang: ${window.location.href}\nThiết bị: ${navigator.userAgent}\n\nNội dung:\n${desc}`,
                    files: filesData
                };
                await fetch(GAS_URL, {
                    method: 'POST',
                    mode: 'no-cors',
                    body: JSON.stringify(payload)
                });
                if (window.smpToast) window.smpToast('Cảm ơn bạn! Phản hồi đã được gửi đến email của quản trị viên.', 'success'); else alert('Cảm ơn bạn! Phản hồi đã được gửi đến email của quản trị viên.');
                descEl.value = '';
                selectedFiles = [];
                renderThumbs();
                modal.classList.remove('show');
            } catch (err) {
                if (window.smpToast) window.smpToast('Không thể gửi phản hồi lúc này. Vui lòng thử lại sau!', 'error'); else alert('Không thể gửi phản hồi lúc này. Vui lòng thử lại sau!');
            } finally {
                sendBtn.disabled = false;
                sendBtn.textContent = 'Gửi phản hồi';
            }
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => setTimeout(mountWidget, 150));
    } else {
        setTimeout(mountWidget, 150);
    }
})();
