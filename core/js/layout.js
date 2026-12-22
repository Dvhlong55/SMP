// ============================================
//   SMP - SHARED LAYOUT INJECTOR
//   Injects sidebar + topbar into every page
// ============================================

(function() {
    // ── Inject / Sync Favicon (Light: đỏ không nền, Dark: kem không nền) ───────────────
    (function syncFaviconByColorScheme() {
        const darkQuery = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)');
        const apply = () => {
            const isDark = !!(darkQuery && darkQuery.matches);
            const href = isDark ? '/core/image/favicon-dark.png?v=4' : '/core/image/favicon.png?v=4';
            document.querySelectorAll('link[rel="icon"], link[rel="shortcut icon"]').forEach(el => el.remove());
            const link = document.createElement('link');
            link.rel = 'icon';
            link.type = 'image/png';
            link.href = href;
            document.head.appendChild(link);
        };
        apply();
        if (darkQuery && typeof darkQuery.addEventListener === 'function') {
            darkQuery.addEventListener('change', apply);
        }
    })();

    // ── Ensure Viewport-Fit=Cover for iOS Safe Areas ───────────────
    let viewportMeta = document.querySelector('meta[name="viewport"]');
    if (viewportMeta) {
        let content = viewportMeta.getAttribute('content');
        if (content && !content.includes('viewport-fit')) {
            viewportMeta.setAttribute('content', content + ', viewport-fit=cover');
        }
    } else {
        const meta = document.createElement('meta');
        meta.name = 'viewport';
        meta.content = 'width=device-width, initial-scale=1.0, viewport-fit=cover';
        document.head.appendChild(meta);
    }

    // ── Force reload manifest.json by appending version query ───────────────
    const manifestLink = document.querySelector('link[rel="manifest"]');
    if (manifestLink) {
        const href = manifestLink.getAttribute('href');
        if (href && !href.includes('?v=')) {
            manifestLink.setAttribute('href', href + '?v=16');
        }
    }

    // ── Toggle-specific CSS only — layout stays in shared.css ───────────────
    const TOGGLE_CSS = `
        /* Sidebar must be fixed (shared.css already does this) */
        .sidebar {
            overflow: visible !important; /* let the toggle tab peek outside */
        }

        /* Scrollable inner panel */
        .sidebar-inner {
            width: 280px; /* match --sidebar-width */
            height: 100%;
            overflow-y: auto;
            overflow-x: hidden;
            scrollbar-width: none;
            padding: calc(60px + env(safe-area-inset-top, 0px) + 20px) 20px 30px;
            display: flex;
            flex-direction: column;
            align-items: center;
        }
        .sidebar-inner::-webkit-scrollbar { display: none; }

        /* Chỉ animate khi người dùng chủ động bấm toggle kéo ra/vô — triệt tiêu giật lag khi chuyển trang */
        body.sidebar-animating .sidebar {
            transition: width 0.35s cubic-bezier(.4,0,.2,1),
                        padding 0.35s cubic-bezier(.4,0,.2,1) !important;
        }
        body.sidebar-animating .sidebar-inner {
            transition: opacity 0.25s ease, transform 0.35s cubic-bezier(.4,0,.2,1) !important;
        }
        body.sidebar-animating .main-wrapper {
            transition: margin-left 0.35s cubic-bezier(.4,0,.2,1),
                        width 0.35s cubic-bezier(.4,0,.2,1) !important;
        }

        #smp-logo-canvas {
            position: relative;
            width: 120px;
            height: 90px;
            margin: 0 auto 16px;
            /* Phóng to một chút */
            transform: scale(1.7);
            transform-origin: center;
        }

        /* Old toggle tab is hidden; now toggled via header congruence button */
        .sidebar-toggle {
            display: none !important;
        }

        /* Topbar Sidebar Toggle Button (Congruence symbol ≡) */
        .topbar-sidebar-toggle {
            background: none;
            border: none;
            outline: none;
            cursor: pointer;
            color: var(--accent-cyan, #009eb3);
            display: inline-flex;
            align-items: center;
            justify-content: center;
            width: 36px;
            height: 36px;
            border-radius: 8px;
            margin-right: 12px;
            padding: 0;
            transition: background 0.2s, color 0.2s, transform 0.2s;
            flex-shrink: 0;
        }
        .topbar-sidebar-toggle:hover {
            background: rgba(92, 225, 230, 0.12);
            color: var(--accent-cyan, #009eb3);
            transform: scale(1.06);
        }
        body.dark-mode .topbar-sidebar-toggle {
            color: var(--accent-cyan, #5ce1e6);
        }
        body.dark-mode .topbar-sidebar-toggle:hover {
            background: rgba(92, 225, 230, 0.15);
            color: var(--accent-cyan, #5ce1e6);
        }
        @media (max-width: 768px) {
            .topbar-sidebar-toggle {
                display: none !important;
            }
        }
        .sidebar-toggle:hover {
            opacity: 0.85;
        }

        /* Light mode (giao diện sáng): nút nền ĐEN để nổi bật */
        body:not(.dark-mode) .sidebar-toggle {
            background: #1a1a1a;
            border-color: #1a1a1a;
            color: var(--accent-cyan, #009eb3);
        }
        body:not(.dark-mode) .sidebar-toggle:hover {
            background: #333333;
            border-color: #333333;
        }

        /* Dark mode (giao diện tối): nút nền TRẮNG để nổi bật */
        body.dark-mode .sidebar-toggle {
            background: #ffffff;
            border-color: #ffffff;
            color: var(--accent-cyan, #5ce1e6);
        }
        body.dark-mode .sidebar-toggle:hover {
            background: #e0e0e0;
            border-color: #e0e0e0;
        }

        /* Dark mode: dark-toggle button turns white */
        body.dark-mode .dark-toggle {
            color: #ffffff !important;
            border-color: rgba(255,255,255,0.25) !important;
            background: rgba(255,255,255,0.08) !important;
        }
        body.dark-mode .dark-toggle:hover {
            border-color: var(--accent-cyan, #5ce1e6) !important;
            color: var(--accent-cyan, #5ce1e6) !important;
            background: rgba(92,225,230,0.12) !important;
        }

        /* ── Collapsed state ── */
        .sidebar.collapsed,
        html.sidebar-collapsed .sidebar {
            width: 0 !important;
            padding: 0 !important;
            pointer-events: none !important; /* sidebar bị thu lại không click được */
        }
        /* Nhưng nút toggle VẪN phải click được kể cả khi sidebar đóng */
        .sidebar.collapsed .sidebar-toggle,
        html.sidebar-collapsed .sidebar .sidebar-toggle {
            pointer-events: auto !important;
        }
        .sidebar.collapsed .sidebar-inner,
        html.sidebar-collapsed .sidebar .sidebar-inner {
            opacity: 0 !important;
            pointer-events: none !important;
            transform: translateX(-16px) !important;
        }
        html.sidebar-collapsed .main-wrapper {
            margin-left: 0 !important;
            width: 100% !important;
        }

        /* Mobile Floating Action Button for sidebar toggle */
        @media (max-width: 768px) {
            .sidebar, .sidebar-toggle, .sidebar-overlay {
                display: none !important;
            }
        }

        /* Shift main-wrapper to match sidebar width */
        .main-wrapper {
            margin-left: 0;
        }

        /* One-line socials */
        .sidebar-socials {
            display: flex !important;
            flex-wrap: nowrap !important;
            gap: 5px !important;
            justify-content: center;
            width: 100%;
        }
        .sidebar-social-btn {
            flex: 1;
            justify-content: center;
            white-space: nowrap;
            font-size: 0.7rem !important;
            padding: 5px 7px !important;
            gap: 4px !important;
        }
        /* ── Sidebar Widgets (Chủ Đề & Ngày Tháng) ── */
        .sidebar-widget {
            width: 100%;
            margin-top: 28px;
            text-align: left;
        }
        .sidebar-widget-title {
            font-size: 0.85rem;
            color: #fff;
            text-transform: uppercase;
            letter-spacing: 1px;
            margin-bottom: 12px;
            padding-bottom: 8px;
            border-bottom: 1px solid var(--border-color, #2e2e2e);
            display: flex;
            justify-content: space-between;
            align-items: center;
        }
        .sidebar-widget-title::after {
            content: '—';
            color: #555;
            font-weight: 300;
        }
        .sidebar-widget-list {
            list-style: none;
            padding: 0;
            margin: 0;
            display: flex;
            flex-direction: column;
            gap: 10px;
        }
        .sidebar-widget-list li a {
            color: #888;
            text-decoration: none;
            font-size: 1.5rem;
            display: flex;
            justify-content: space-between;
            transition: color 0.2s;
        }
        .sidebar-widget-list li a:hover {
            color: var(--accent-cyan, #5ce1e6);
        }
        .sidebar-widget-list li a span {
            font-size: 0.75rem;
            color: #555;
        }

        /* ── Topbar Nav: 5 Equal & Balanced Icons ── */
        .topbar-nav {
            display: flex !important;
            align-items: center !important;
            gap: 10px !important;
        }
        .topbar-nav-btn {
            display: inline-flex !important;
            align-items: center !important;
            justify-content: center !important;
            width: 38px !important;
            height: 38px !important;
            border-radius: 8px !important;
            color: var(--text-dark, #a0a0a0) !important;
            text-decoration: none !important;
            transition: color 0.2s ease, background-color 0.2s ease, border-color 0.2s ease, transform 0.15s ease !important;
            box-sizing: border-box !important;
            cursor: pointer !important;
            flex-shrink: 0 !important;
            border: 1px solid transparent !important;
            padding: 0 !important;
            margin: 0 !important;
            line-height: 1 !important;
        }
        .topbar-nav-btn:hover {
            color: var(--accent-cyan, #5ce1e6) !important;
            background-color: rgba(92, 225, 230, 0.08) !important;
            border-color: rgba(92, 225, 230, 0.2) !important;
        }
        .topbar-nav-btn.active {
            color: var(--accent-cyan, #5ce1e6) !important;
            background-color: rgba(92, 225, 230, 0.12) !important;
            border-color: rgba(92, 225, 230, 0.3) !important;
        }
        .topbar-nav-btn svg {
            display: block !important;
            width: 18px !important;
            height: 18px !important;
            stroke: currentColor !important;
            flex-shrink: 0 !important;
        }

        /* ── Topbar Sticky & Auto-Hide Headroom (Zero-lag GPU Transform) ── */
        .topbar {
            position: sticky !important;
            top: 0 !important;
            z-index: 1000 !important;
            transition: transform 0.24s cubic-bezier(0.22, 1, 0.36, 1) !important;
            will-change: transform;
        }
        .topbar.topbar-hidden {
            transform: translateY(-100%) !important;
        }

        .topbar-desktop-inner {
            display: flex;
            align-items: center;
            width: 100%;
        }

        .topbar-article-inner {
            display: none;
            align-items: center;
            justify-content: space-between;
            width: 100%;
            position: relative;
        }

        /* Desktop: ALWAYS show standard desktop topbar */
        @media (min-width: 769px) {
            .topbar-article-inner {
                display: none !important;
            }
            .topbar-desktop-inner {
                display: flex !important;
            }
        }

        /* Mobile: Fixed topbar following viewport + Article mode support */
        @media (max-width: 768px) {
            .topbar {
                position: fixed !important;
                top: 0 !important;
                left: 0 !important;
                right: 0 !important;
                width: 100% !important;
                z-index: 1000 !important;
            }
            .main-wrapper {
                padding-top: calc(56px + env(safe-area-inset-top, 0px)) !important;
            }
            body.is-article-page .main-wrapper {
                padding-top: calc(48px + env(safe-area-inset-top, 0px)) !important;
            }
            body.is-article-page .topbar-desktop-inner {
                display: none !important;
            }
            body.is-article-page .topbar-article-inner {
                display: flex !important;
            }
            body.is-article-page .topbar {
                padding: calc(6px + env(safe-area-inset-top, 0px)) 12px 6px 12px !important;
                min-height: calc(48px + env(safe-area-inset-top, 0px)) !important;
            }
        }

        /* Back Button on Mobile Article Topbar */
        .topbar-back-btn {
            display: inline-flex !important;
            align-items: center !important;
            justify-content: center !important;
            width: 36px !important;
            height: 36px !important;
            border-radius: 50% !important;
            color: var(--text-dark, #222) !important;
            text-decoration: none !important;
            background: transparent !important;
            border: none !important;
            cursor: pointer !important;
            flex-shrink: 0 !important;
            padding: 0 !important;
            transition: background-color 0.15s ease !important;
        }
        .topbar-back-btn:active {
            background-color: rgba(92, 225, 230, 0.2) !important;
            color: var(--accent-cyan, #0E8FA3) !important;
        }

        /* Title in Mobile Article Topbar */
        .topbar-article-title {
            flex: 1 !important;
            font-size: 0.88rem !important;
            font-weight: 600 !important;
            font-family: inherit !important;
            color: var(--text-dark, #1C1B19) !important;
            white-space: nowrap !important;
            overflow: hidden !important;
            text-overflow: ellipsis !important;
            text-align: center !important;
            padding: 0 10px !important;
            line-height: 1.2 !important;
        }

        .topbar-forum-btn {
            display: inline-flex;
            position: relative;
        }
        @media (max-width: 768px) {
            .topbar-forum-btn {
                order: 0;
            }
            .topbar-forum-btn svg,
            #notif-toggle-btn svg,
            .topbar-controls .search-icon svg {
                width: 20px !important;
                height: 20px !important;
            }
        }

        /* Search on Mobile Article Topbar */
        .search-wrapper-article {
            flex-shrink: 0 !important;
            position: relative !important;
        }
        .search-icon-article {
            display: flex !important;
            align-items: center !important;
            justify-content: center !important;
            width: 36px !important;
            height: 36px !important;
            border-radius: 50% !important;
            cursor: pointer !important;
            color: var(--text-dark, #222) !important;
        }
        .search-icon-article:active {
            background-color: rgba(92, 225, 230, 0.2) !important;
        }

        .search-wrapper-article.mobile-active .search-input-mobile {
            display: block !important;
            position: absolute !important;
            top: 42px !important;
            right: 0 !important;
            width: min(280px, 80vw) !important;
            padding: 8px 12px !important;
            background: var(--topbar-bg, #fff) !important;
            border: 1px solid var(--border-light, #ddd) !important;
            border-radius: 6px !important;
            box-shadow: 0 4px 16px rgba(0,0,0,0.25) !important;
            color: var(--text-dark) !important;
            z-index: 10001 !important;
            outline: none !important;
            font-size: 0.85rem !important;
        }
        .search-wrapper-article.mobile-active .search-results-mobile {
            position: absolute !important;
            top: 84px !important;
            right: 0 !important;
            width: min(300px, 85vw) !important;
            max-height: 300px !important;
            overflow-y: auto !important;
            background: var(--topbar-bg, #fff) !important;
            border: 1px solid var(--border-light, #ddd) !important;
            border-radius: 6px !important;
            box-shadow: 0 6px 20px rgba(0,0,0,0.3) !important;
            z-index: 10002 !important;
        }

        /* Reading Progress Bar (Thin Teal Line) */
        .reading-progress-track {
            position: absolute !important;
            bottom: 0 !important;
            left: 0 !important;
            right: 0 !important;
            height: 2px !important;
            background: transparent !important;
            pointer-events: none !important;
            overflow: hidden !important;
        }
        .reading-progress-fill {
            height: 100% !important;
            width: 0% !important;
            background: var(--accent-cyan, #0E8FA3) !important;
        }
        body.dark-mode .reading-progress-fill {
            background: var(--accent-cyan, #5ce1e6) !important;
        }

        /* Mobile Bottom Navigation Bar (Icons Only) */
        .mobile-bottom-nav {
            display: none;
        }

        @media (max-width: 768px) {
            .mobile-bottom-nav {
                display: flex;
                position: fixed;
                bottom: max(2px, calc(env(safe-area-inset-bottom, 0px) - 10px));
                left: 16px;
                right: 16px;
                height: 54px;
                border-radius: 999px;
                background-color: rgba(20, 20, 24, 0.94);
                border: 1px solid rgba(255, 255, 255, 0.14);
                z-index: 9999;
                justify-content: space-around;
                align-items: center;
                padding: 0 8px;
                box-sizing: border-box;
                box-shadow: 0 8px 24px rgba(0, 0, 0, 0.24);
                transition: transform 0.34s cubic-bezier(0.22, 1, 0.36, 1) !important;
                will-change: transform;
                transform: translate3d(0, 0, 0);
            }
            html.parchment-mode .mobile-bottom-nav {
                background-color: rgba(255, 253, 247, 0.96);
                border-color: #e5dac4;
                box-shadow: 0 8px 22px rgba(60, 40, 20, 0.12);
            }
            html:not(.dark-mode):not(.parchment-mode) .mobile-bottom-nav {
                background-color: rgba(255, 255, 255, 0.96);
                border-color: #e5e7eb;
                box-shadow: 0 8px 22px rgba(0, 0, 0, 0.10);
            }

            .mobile-bottom-nav.bottom-nav-hidden {
                pointer-events: none !important;
                transform: translate3d(0, 140%, 0) !important;
            }

            .mobile-bottom-nav a {
                display: flex;
                align-items: center;
                justify-content: center;
                color: var(--text-muted, #9a9a9a);
                text-decoration: none;
                flex: 1;
                height: 52px;
                box-sizing: border-box;
                transition: color 0.2s ease, transform 0.15s ease;
            }

            .mobile-bottom-nav a .icon {
                font-size: 1.55rem;
                display: flex;
                align-items: center;
                justify-content: center;
                line-height: 1;
                transition: transform 0.2s ease;
            }

            .mobile-bottom-nav a .icon svg {
                width: 22px;
                height: 22px;
            }

            .mobile-bottom-nav a.active {
                color: var(--accent-cyan, #5ce1e6) !important;
            }

            .mobile-bottom-nav a:active .icon {
                transform: scale(0.85);
            }

            /* Hide the topbar navigation on mobile */
            .topbar-nav {
                display: none !important;
            }

            /* Adjust body padding so bottom nav doesn't overlap content */
            body {
                padding-bottom: calc(52px + env(safe-area-inset-bottom)) !important;
            }
        }
    `;

    const styleEl = document.createElement('style');
    styleEl.textContent = TOGGLE_CSS;
    document.head.appendChild(styleEl);

    const STORAGE_KEY  = 'smp-sidebar-collapsed';
    const isInitialCollapsed = localStorage.getItem(STORAGE_KEY) === 'true';
    if (isInitialCollapsed) {
        document.documentElement.classList.add('sidebar-collapsed');
    }
    const initialSidebarClass = isInitialCollapsed ? 'sidebar collapsed' : 'sidebar';
    const initialToggleIcon = isInitialCollapsed ? '&#x00BB;' : '&#x00AB;';

    // ── HTML templates ───────────────────────────────────────────────────────
    const SIDEBAR_HTML = `
    <aside class="${initialSidebarClass}" id="main-sidebar">
        <div class="sidebar-inner">
            <a href="/demo.html" style="display: block; cursor: pointer; border: none; outline: none; transition: transform 0.2s;" onmouseover="this.style.transform='scale(1.05)'" onmouseout="this.style.transform='scale(1)'" title="Xem tính năng hệ sinh thái">
                <img src="/core/image/image_49b1a4.png?v=103" alt="SMP Logo" class="sidebar-logo">
            </a>
                        <div class="sidebar-divider"></div>
            <div class="sidebar-socials">
                <a href="mailto:smp.m4th@gmail.com" class="sidebar-social-btn" title="Email" aria-label="Email">
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>
                </a>
                <a href="https://www.youtube.com/@secret.mathematical.principles" target="_blank" rel="noopener noreferrer" class="sidebar-social-btn" title="YouTube" aria-label="YouTube">
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/></svg>
                </a>
                <a href="https://www.facebook.com/Secrets.of.Mathematical.Principles" target="_blank" rel="noopener noreferrer" class="sidebar-social-btn" title="Facebook" aria-label="Facebook">
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/></svg>
                </a>
                <a href="https://www.tiktok.com/@secretofmath?is_from_webapp=1&sender_device=pc" target="_blank" rel="noopener noreferrer" class="sidebar-social-btn" title="TikTok" aria-label="TikTok">
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z"/></svg>
                </a>
                <a href="https://www.instagram.com/smp.m4th/" target="_blank" rel="noopener noreferrer" class="sidebar-social-btn" title="Instagram" aria-label="Instagram">
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="20" height="20" x="2" y="2" rx="5" ry="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" x2="17.51" y1="6.5" y2="6.5"/></svg>
                </a>
            </div>
            <nav class="sidebar-nav">
                <a href="/home.html">
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;"><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>
                    <span>Home</span>
                </a>
                <a href="/pages/toanhoc.html">
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="currentColor" style="flex-shrink:0;" aria-hidden="true"><path d="M18.6 3.5H5.2c-.3 0-.5.3-.3.6l6.7 7.9-6.9 8.1c-.2.3 0 .7.4.7h13.7l.7-4.3h-.7c-.4 1.6-1.2 2.4-3.1 2.4H7.6l5.9-7a.5.5 0 0 0 0-.7L7.9 5h7.6c1.8 0 2.5.7 2.9 2.2h.7l-.5-3.7z"/></svg>
                    <span>Math</span>
                </a>
                <a href="/pages/khampha.html?filter=tools">
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>
                    <span>Tool</span>
                </a>
                <a href="/pages/forum.html">
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
                    <span>Forum</span>
                </a>
                <a href="/pages/nonmath.html">
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>
                    <span>Non Math</span>
                </a>
                <div style="height: 1px; background: rgba(255,255,255,0.08); margin: 16px 0 12px 0;"></div>
                <a href="/pages/roadmap.html" style="color: var(--accent-cyan);">
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;"><circle cx="6" cy="19" r="3"/><path d="M9 19h8.5a3.5 3.5 0 0 0 0-7h-11a3.5 3.5 0 0 1 0-7H15"/><circle cx="18" cy="5" r="3"/></svg>
                    <span>Roadmap</span>
                </a>
                <a href="/pages/profile.html" id="sidebar-auth-btn" onclick="if(!localStorage.getItem('smp_access_token')){if(window.openAuthModal){window.openAuthModal('login');return false;}}">
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
                    <span id="sidebar-auth-label">Login</span>
                </a>
            </nav>
        </div>
        <button class="sidebar-toggle" id="sidebar-toggle" title="Toggle sidebar" aria-label="Toggle sidebar">
            <span class="toggle-icon">${initialToggleIcon}</span>
        </button>
    </aside>`;

    // ── Check if Article Page ────────────────────────────────────────────────
    const isArticlePage = window.location.pathname.includes('/posts/') || 
                          !!document.querySelector('meta[name="post-id"]') || 
                          !!document.querySelector('.exam-paper, .post-container, #smp-post-content');
    if (isArticlePage) {
        document.body.classList.add('is-article-page');
    }

    let cleanTitle = document.title || 'Bài viết';
    cleanTitle = cleanTitle.replace(/^SMP\s*[—–-]\s*/, '').replace(/\s*[—–-]\s*SMP$/, '').trim();

    const catUrlMeta = document.querySelector('meta[name="category-url"]');
    const fallbackBackUrl = catUrlMeta ? catUrlMeta.getAttribute('content') : '/pages/toanhoc.html';

    const TOPBAR_HTML = `
    <header class="topbar">
        <!-- 1. Standard Topbar (Desktop and Mobile non-article) -->
        <div class="topbar-desktop-inner">
            <button class="topbar-sidebar-toggle" onclick="var s=document.getElementById('sidebar-toggle');if(s)s.click();" title="Đóng/Mở thanh bên" aria-label="Toggle sidebar">
                <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                    <line x1="3" y1="6" x2="21" y2="6"></line>
                    <line x1="3" y1="12" x2="21" y2="12"></line>
                    <line x1="3" y1="18" x2="21" y2="18"></line>
                </svg>
            </button>
            <a href="/pages/vetoi.html" style="color: var(--accent-cyan); font-family:'JetBrains Mono',monospace; font-size: 1.5rem; letter-spacing:2px; flex-shrink:0; text-decoration:none; transition:opacity 0.2s; margin-right: 6px;" onmouseover="this.style.opacity='0.7'" onmouseout="this.style.opacity='1'" title="Về Tôi">SMP</a>
            <button id="mobile-install-app-btn" type="button" onclick="if(window.openSmpInstallModal) window.openSmpInstallModal()" title="Thêm SMP vào màn hình chính" aria-label="Tải về / Thêm vào màn hình chính" style="display:none; align-items:center; justify-content:center; width:32px; height:32px; margin-right:6px; padding:0; border:none; border-radius:8px; background:transparent; color:var(--accent-cyan); cursor:pointer; flex-shrink:0;">
                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
            </button>
            <button id="mobile-topbar-fb-btn" type="button" onclick="var f=document.getElementById('smp-fb-fab');if(f)f.click();" title="Phản hồi & Báo lỗi" aria-label="Phản hồi & Báo lỗi">
                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" x2="12" y1="8" y2="12"/><line x1="12" x2="12.01" y1="16" y2="16"/></svg>
            </button>
            
            <nav class="topbar-nav" style="flex: 1; justify-content: flex-start;">
                <a href="/home.html" class="topbar-nav-btn" title="Trang chủ">
                    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>
                </a>
                <a href="/pages/toanhoc.html" class="topbar-nav-btn" title="Toán học">
                    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M18.6 3.5H5.2c-.3 0-.5.3-.3.6l6.7 7.9-6.9 8.1c-.2.3 0 .7.4.7h13.7l.7-4.3h-.7c-.4 1.6-1.2 2.4-3.1 2.4H7.6l5.9-7a.5.5 0 0 0 0-.7L7.9 5h7.6c1.8 0 2.5.7 2.9 2.2h.7l-.5-3.7z"/></svg>
                </a>
                <a href="/pages/khampha.html" class="topbar-nav-btn" title="Khám phá">
                    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/></svg>
                </a>
                <a href="/pages/roadmap.html" class="topbar-nav-btn" title="Lộ trình">
                    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="6" cy="19" r="3"/><path d="M9 19h8.5a3.5 3.5 0 0 0 0-7h-11a3.5 3.5 0 0 1 0-7H15"/><circle cx="18" cy="5" r="3"/></svg>
                </a>
                <a href="/pages/profile.html" id="topbar-auth-btn" class="topbar-nav-btn" title="Hồ sơ cá nhân" onclick="if(!localStorage.getItem('smp_access_token')){if(window.openAuthModal){window.openAuthModal('login');return false;}}">
                    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
                </a>
            </nav>

            <div class="topbar-controls" style="display: flex; align-items: center; gap: 8px; margin-left: auto;">
                <a href="/pages/forum.html" id="topbar-forum-btn" class="topbar-nav-btn topbar-forum-btn" title="Diễn đàn (Forum)" aria-label="Diễn đàn" style="position: relative;">
                    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
                    <span id="top-forum-badge" style="display:none; position:absolute; top:7px; right:7px; background:#e74c3c; width:6px; height:6px; border-radius:50%; box-shadow:0 0 0 2px var(--topbar-bg,#fff);"></span>
                </a>

                <div class="search-wrapper">
                    <input id="search-input" class="search-input" type="text" placeholder="Tìm kiếm bài viết...">
                    <span class="search-icon" onclick="this.parentElement.classList.toggle('mobile-active'); document.getElementById('search-input').focus();" title="Tìm kiếm">
                        <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
                    </span>
                    <div id="search-results" class="search-results"></div>
                </div>

                <div class="notif-wrapper" style="position: relative;">
                    <button id="notif-toggle-btn" class="topbar-nav-btn" onclick="if(window.toggleNotificationDropdown) window.toggleNotificationDropdown(event)" title="Thông báo" style="position: relative;">
                        <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg>
                        <span id="top-notif-badge" style="display:none; position:absolute; top:7px; right:7px; background:var(--accent-cyan,#009eb3); width:6px; height:6px; border-radius:50%; box-shadow:0 0 0 2px var(--topbar-bg,#fff);"></span>
                    </button>
                </div>
            </div>
        </div>

        <!-- 2. Mobile Article Topbar (Shown on mobile on article pages) -->
        <div class="topbar-article-inner">
            <a href="javascript:void(0)" class="topbar-back-btn" onclick="window.handleArticleBack('${fallbackBackUrl}')" title="Quay lại">
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="19" y1="12" x2="5" y2="12"></line><polyline points="12 19 5 12 12 5"></polyline></svg>
            </a>
            <div class="topbar-article-title" title="${cleanTitle.replace(/"/g, '&quot;')}">${cleanTitle}</div>
            <div class="search-wrapper search-wrapper-article">
                <span class="search-icon search-icon-article" onclick="this.parentElement.classList.toggle('mobile-active'); const inp = document.getElementById('search-input-mobile'); if(inp) inp.focus();" title="Tìm kiếm">
                    <svg xmlns="http://www.w3.org/2000/svg" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
                </span>
                <input id="search-input-mobile" class="search-input search-input-mobile" type="text" placeholder="Tìm kiếm bài viết..." style="display:none;">
                <div id="search-results-mobile" class="search-results search-results-mobile"></div>
            </div>
            <div class="reading-progress-track">
                <div class="reading-progress-fill" id="reading-progress-bar"></div>
            </div>
        </div>
    </header>`;

    const FOOTER_HTML = `
    <footer class="site-footer fade-up" style="margin-top: 40px; padding: 20px; text-align: center;">
        <div class="footer-divider" style="width: 100%; height: 2px; background: linear-gradient(90deg, var(--accent-cyan), var(--accent-gold)); margin: 0 auto 15px; border-radius: 2px; opacity: 0.4;"></div>
        <div class="footer-bottom">
            <p style="font-size: 0.9rem; color: var(--text-muted); font-family: 'JetBrains Mono', monospace;">&copy; 2026 <span class="footer-brand" style="color: var(--accent-cyan); font-weight: bold;">SMP</span> — Secrets of Mathematical Principles. All rights reserved.</p>
        </div>
    </footer>`;

    const MOBILE_BOTTOM_NAV_HTML = `
    <nav class="mobile-bottom-nav">
        <a href="/home.html" title="Trang chủ">
            <span class="icon">
                <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display:inline-block; vertical-align:middle;"><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>
            </span>
        </a>
        <a href="/pages/toanhoc.html" title="Toán học">
            <span class="icon">
                <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="currentColor" style="display:inline-block; vertical-align:middle;" aria-hidden="true"><path d="M18.6 3.5H5.2c-.3 0-.5.3-.3.6l6.7 7.9-6.9 8.1c-.2.3 0 .7.4.7h13.7l.7-4.3h-.7c-.4 1.6-1.2 2.4-3.1 2.4H7.6l5.9-7a.5.5 0 0 0 0-.7L7.9 5h7.6c1.8 0 2.5.7 2.9 2.2h.7l-.5-3.7z"/></svg>
            </span>
        </a>
        <a href="/pages/khampha.html" title="Khám phá">
            <span class="icon">
                <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display:inline-block; vertical-align:middle;"><circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/></svg>
            </span>
        </a>
        <a href="/pages/roadmap.html" title="Lộ trình">
            <span class="icon">
                <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display:inline-block; vertical-align:middle;"><circle cx="6" cy="19" r="3"/><path d="M9 19h8.5a3.5 3.5 0 0 0 0-7h-11a3.5 3.5 0 0 1 0-7H15"/><circle cx="18" cy="5" r="3"/></svg>
            </span>
        </a>
        <a href="/pages/profile.html" id="mobile-bottom-auth-btn" title="Hồ sơ cá nhân" onclick="if(!localStorage.getItem('smp_access_token')){if(window.openAuthModal){window.openAuthModal('login');return false;}}">
            <span class="icon">
                <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display:inline-block; vertical-align:middle;"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
            </span>
        </a>
    </nav>`;

    // ── Inject into placeholders ─────────────────────────────────────────────
    const sidebarEl = document.getElementById('sidebar-placeholder');
    const topbarEl  = document.getElementById('topbar-placeholder');
    const leftTagsEl = document.getElementById('left-sidebar-placeholder');
    const mainEl = document.querySelector('main');

    if (typeof LEFT_TAGS_HTML !== 'undefined') window._smpLeftTagsHtml = LEFT_TAGS_HTML;
    if (sidebarEl) sidebarEl.outerHTML = SIDEBAR_HTML;
    if (topbarEl)  topbarEl.outerHTML  = TOPBAR_HTML;
    if (leftTagsEl && typeof LEFT_TAGS_HTML !== 'undefined') leftTagsEl.outerHTML = LEFT_TAGS_HTML;

    // ── Auto-generate Table of Contents (Mục lục bài viết) ──────────────
    function initPostTOC() {
        const mainBody = document.querySelector('.main-articles-body');
        const paper = document.querySelector('.exam-paper');
        if (!mainBody || !paper || document.getElementById('post-toc-widget')) return;

        const headings = Array.from(paper.querySelectorAll('h2, h3, h4')).filter(h => {
            if (h.closest('.header-box')) return false;
            return h.textContent.trim().length > 0;
        });
        if (headings.length < 2) return;

        const minLevel = Math.min(...headings.map(h => parseInt(h.tagName[1], 10)));

        const widget = document.createElement('nav');
        widget.id = 'post-toc-widget';
        widget.className = 'post-toc-widget fade-up';
        widget.setAttribute('aria-label', 'Mục lục bài viết');

        const ytMeta = document.querySelector('meta[name="youtube-url"]');
        const ytUrl = ytMeta ? ytMeta.getAttribute('content').trim() : '';
        if (ytUrl) {
            const videoBtn = document.createElement('a');
            videoBtn.className = 'post-toc-video-btn';
            videoBtn.href = ytUrl;
            videoBtn.target = '_blank';
            videoBtn.rel = 'noopener noreferrer';
            videoBtn.title = 'Xem video bài giảng trên YouTube';
            videoBtn.innerHTML = `<svg viewBox="0 0 24 24" width="16" height="16" fill="#ff0033" aria-hidden="true"><path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2 31.4 31.4 0 0 0 0 12a31.4 31.4 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1A31.4 31.4 0 0 0 24 12a31.4 31.4 0 0 0-.5-5.8zM9.6 15.6V8.4l6.2 3.6-6.2 3.6z"/></svg><span>Video bài giảng</span>`;
            widget.appendChild(videoBtn);
        }

        const toggleBtn = document.createElement('button');
        toggleBtn.type = 'button';
        toggleBtn.className = 'post-toc-toggle';
        toggleBtn.title = 'Thu gọn / Mở rộng mục lục';
        toggleBtn.innerHTML = `<span class="post-toc-equiv" aria-hidden="true">&equiv;</span><span class="post-toc-title-text">Mục lục</span>`;
        widget.appendChild(toggleBtn);

        const listEl = document.createElement('div');
        listEl.className = 'post-toc-list';

        const tocItems = [];
        headings.forEach((h, idx) => {
            if (!h.id) h.id = `smp-toc-${idx + 1}`;
            h.classList.add('smp-toc-target');

            const level = parseInt(h.tagName[1], 10);
            const depth = Math.min(2, Math.max(0, level - minLevel));

            const link = document.createElement('a');
            link.href = `#${h.id}`;
            link.className = `post-toc-link toc-depth-${depth}`;

            // Giữ lại text và LaTeX inline, loại bỏ button/input nếu có
            const clone = h.cloneNode(true);
            clone.querySelectorAll('button, input, .smp-progress-checkbox').forEach(el => el.remove());
            link.innerHTML = clone.innerHTML.trim();

            link.addEventListener('click', (e) => {
                e.preventDefault();
                h.scrollIntoView({ behavior: 'smooth', block: 'start' });
                setActiveToc(idx);
                if (history.replaceState) {
                    history.replaceState(null, '', `#${h.id}`);
                }
            });

            listEl.appendChild(link);
            tocItems.push({ heading: h, link });
        });

        const collapseWrap = document.createElement('div');
        collapseWrap.className = 'post-toc-collapse';
        const collapseInner = document.createElement('div');
        collapseInner.className = 'post-toc-collapse-inner';
        collapseInner.appendChild(listEl);
        collapseWrap.appendChild(collapseInner);
        widget.appendChild(collapseWrap);

        // Bọc .exam-paper vào .post-article-row nằm ngay dưới .exam-meta
        const articleRow = document.createElement('div');
        articleRow.className = 'post-article-row has-post-toc';
        if (window.innerWidth <= 1100) {
            articleRow.classList.add('toc-collapsed');
        }
        toggleBtn.setAttribute('aria-expanded', articleRow.classList.contains('toc-collapsed') ? 'false' : 'true');

        toggleBtn.addEventListener('click', () => {
            const collapsed = articleRow.classList.toggle('toc-collapsed');
            toggleBtn.setAttribute('aria-expanded', collapsed ? 'false' : 'true');
            if (typeof window.fixMathJaxOverflow === 'function') {
                requestAnimationFrame(window.fixMathJaxOverflow);
            }
        });

        const tocAside = document.createElement('aside');
        tocAside.className = 'post-toc-sidebar';
        tocAside.appendChild(widget);

        paper.parentNode.insertBefore(articleRow, paper);
        articleRow.appendChild(tocAside);
        articleRow.appendChild(paper);

        if (window.MathJax && typeof window.MathJax.typesetPromise === 'function') {
            window.MathJax.typesetPromise([widget]).catch(() => {});
        }

        let currentActive = -1;
        function setActiveToc(idx) {
            if (idx === currentActive || idx < 0 || idx >= tocItems.length) return;
            if (currentActive >= 0 && tocItems[currentActive]) {
                tocItems[currentActive].link.classList.remove('active');
            }
            currentActive = idx;
            const activeLink = tocItems[idx].link;
            activeLink.classList.add('active');

            if (listEl.scrollHeight > listEl.clientHeight) {
                const linkTop = activeLink.offsetTop;
                const linkBottom = linkTop + activeLink.offsetHeight;
                if (linkTop < listEl.scrollTop + 12) {
                    listEl.scrollTo({ top: Math.max(0, linkTop - 16), behavior: 'smooth' });
                } else if (linkBottom > listEl.scrollTop + listEl.clientHeight - 12) {
                    listEl.scrollTo({ top: linkBottom - listEl.clientHeight + 16, behavior: 'smooth' });
                }
            }
        }

        let tocTicking = false;
        function updateTocOnScroll() {
            tocTicking = false;
            const threshold = 135;
            let activeIdx = 0;

            if ((window.innerHeight + window.scrollY) >= (document.documentElement.scrollHeight - 40)) {
                activeIdx = tocItems.length - 1;
            } else {
                for (let i = 0; i < tocItems.length; i++) {
                    const rect = tocItems[i].heading.getBoundingClientRect();
                    if (rect.top <= threshold) {
                        activeIdx = i;
                    } else {
                        break;
                    }
                }
            }
            setActiveToc(activeIdx);
        }

        window.addEventListener('scroll', () => {
            if (!tocTicking) {
                tocTicking = true;
                requestAnimationFrame(updateTocOnScroll);
            }
        }, { passive: true });

        updateTocOnScroll();
    }
    initPostTOC();
    if (mainEl && !document.querySelector('.site-footer')) mainEl.insertAdjacentHTML('beforeend', FOOTER_HTML);

    if (!document.querySelector('.mobile-bottom-nav')) {
        document.body.insertAdjacentHTML('beforeend', MOBILE_BOTTOM_NAV_HTML);
    }

    // ── Update Topbar Mode (Dynamic switching for Home / In-page post view) ──
    window.updateTopbarMode = function(isArticle, title, fallbackUrl) {
        const tb = document.querySelector('.topbar');
        if (tb) tb.classList.remove('topbar-hidden');
        if (isArticle) {
            document.body.classList.add('is-article-page');
            const titleEl = document.querySelector('.topbar-article-title');
            if (titleEl && title) {
                let clean = title.replace(/^SMP\s*[—–-]\s*/, '').replace(/\s*[—–-]\s*SMP$/, '').trim();
                titleEl.textContent = clean;
                titleEl.setAttribute('title', clean);
            }
            if (fallbackUrl) {
                const backBtn = document.querySelector('.topbar-back-btn');
                if (backBtn) {
                    backBtn.setAttribute('onclick', `window.handleArticleBack('${fallbackUrl}')`);
                }
            }
        } else {
            document.body.classList.remove('is-article-page');
        }
    };

    // ── Handle Article Back ──────────────────────────────────────────────────
    window.handleArticleBack = function(fallbackUrl) {
        if (window.PostViewer && window.PostViewer._savedContent) {
            window.PostViewer.restoreRightColumn();
            return;
        }
        if (window.history.length > 1 && document.referrer && document.referrer.includes(window.location.host)) {
            window.history.back();
        } else {
            window.location.href = fallbackUrl || '/pages/toanhoc.html';
        }
    };

    // ── Đồng bộ chế độ topbar khi popstate hoặc khôi phục từ bộ nhớ đệm (bfcache) ──
    window.addEventListener('pageshow', (e) => {
        const isPost = window.location.pathname.includes('/posts/') || 
                       !!document.querySelector('meta[name="post-id"]') || 
                       !!document.querySelector('.exam-paper, .post-container, #smp-post-content');
        if (isPost) {
            document.body.classList.add('is-article-page');
        } else if (!window.PostViewer || !window.PostViewer._savedContent) {
            document.body.classList.remove('is-article-page');
        }
    });

    window.addEventListener('popstate', () => {
        if (window.PostViewer && window.PostViewer._savedContent) {
            window.PostViewer.restoreRightColumn(true);
        }
    });

    // ── Auto-Hide Topbar, Bottom Nav, Exit Focus Button & Reading Progress Bar on Scroll ─────────
    let lastScrollY = Math.max(0, window.pageYOffset || document.documentElement.scrollTop || 0);
    let scrollTicking = false;
    const cachedProgressBar = document.getElementById('reading-progress-bar');
    const cachedTopbar = document.querySelector('.topbar');
    const cachedBottomNav = document.querySelector('.mobile-bottom-nav');
    const cachedExitFocus = document.getElementById('exit-focus-btn');
    const cachedNotifDropdown = document.getElementById('notif-dropdown');

    window.addEventListener('scroll', () => {
        if (!scrollTicking) {
            window.requestAnimationFrame(() => {
                const currentScrollY = Math.max(0, window.pageYOffset || document.documentElement.scrollTop || document.body.scrollTop || 0);

                // 1. Update thin reading progress bar
                if (cachedProgressBar) {
                    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
                    const progress = docHeight > 0 ? (currentScrollY / docHeight) * 100 : 0;
                    cachedProgressBar.style.width = `${Math.min(100, Math.max(0, progress))}%`;
                }

                // 2. Smooth compositor-driven auto-hide on scroll down, reveal on scroll up
                const delta = currentScrollY - lastScrollY;
                if (currentScrollY <= 40) {
                    if (cachedTopbar) cachedTopbar.classList.remove('topbar-hidden');
                    if (cachedBottomNav) cachedBottomNav.classList.remove('bottom-nav-hidden');
                    if (cachedExitFocus) cachedExitFocus.classList.remove('focus-btn-hidden');
                    lastScrollY = currentScrollY;
                } else if (delta > 8 && currentScrollY > 60) {
                    const searchOpen = document.querySelector('.search-wrapper.mobile-active, .search-wrapper-article.mobile-active');
                    const notifOpen = cachedNotifDropdown && cachedNotifDropdown.style.display === 'block';
                    if (!searchOpen && !notifOpen) {
                        if (cachedTopbar) cachedTopbar.classList.add('topbar-hidden');
                        if (cachedBottomNav) cachedBottomNav.classList.add('bottom-nav-hidden');
                        if (cachedExitFocus) cachedExitFocus.classList.add('focus-btn-hidden');
                    }
                    lastScrollY = currentScrollY;
                } else if (delta < -5) {
                    if (cachedTopbar) cachedTopbar.classList.remove('topbar-hidden');
                    if (cachedBottomNav) cachedBottomNav.classList.remove('bottom-nav-hidden');
                    if (cachedExitFocus) cachedExitFocus.classList.remove('focus-btn-hidden');
                    lastScrollY = currentScrollY;
                }

                scrollTicking = false;
            });
            scrollTicking = true;
        }
    }, { passive: true });

    // Click outside to close mobile article search dropdown
    document.addEventListener('click', (e) => {
        const sw = document.querySelector('.search-wrapper-article');
        if (sw && sw.classList.contains('mobile-active')) {
            if (!sw.contains(e.target)) {
                sw.classList.remove('mobile-active');
            }
        }
    });

    // ── Sidebar collapse logic ───────────────────────────────────────────────
    function initSidebar() {
        const sidebar   = document.getElementById('main-sidebar');
        const toggleBtn = document.getElementById('sidebar-toggle');
        const wrapper   = document.querySelector('.main-wrapper');
        if (!sidebar || !toggleBtn) return;

        
        const STORAGE_KEY  = 'smp-sidebar-collapsed';
        const SIDEBAR_W    = 380;
        const iconEl = toggleBtn.querySelector('.toggle-icon');

        // Insert overlay
        let overlay = document.querySelector('.sidebar-overlay');
        if (!overlay) {
            overlay = document.createElement('div');
            overlay.className = 'sidebar-overlay';
            document.body.appendChild(overlay);
            overlay.addEventListener('click', () => setCollapsed(true, true));
        }


        
        function setCollapsed(collapsed, animate) {
            if (animate) {
                document.body.classList.add('sidebar-animating');
            }

            sidebar.classList.toggle('collapsed', collapsed);
            document.documentElement.classList.toggle('sidebar-collapsed', collapsed);

            // Drive margin-left and width of .main-wrapper directly
            if (wrapper) {
                if (collapsed) {
                    wrapper.style.marginLeft = '0';
                    wrapper.style.width = '100%';
                } else {
                    wrapper.style.marginLeft = '';
                    wrapper.style.width = '';
                }
            }

            if (typeof overlay !== 'undefined' && overlay) {
                overlay.classList.toggle('active', !collapsed);
            }

            iconEl.innerHTML = collapsed ? '&#x00BB;' : '&#x00AB;';

            localStorage.setItem(STORAGE_KEY, collapsed ? 'true' : 'false');

            if (animate) {
                setTimeout(() => {
                    document.body.classList.remove('sidebar-animating');
                }, 380);
            }
        }

        // Restore state on load — không kích hoạt animation
        const savedCollapsed = localStorage.getItem(STORAGE_KEY) === 'true';
        setCollapsed(savedCollapsed, false);

        toggleBtn.addEventListener('click', function() {
            const isCurrentlyCollapsed = document.documentElement.classList.contains('sidebar-collapsed') ||
                                         sidebar.classList.contains('collapsed');
            setCollapsed(!isCurrentlyCollapsed, true);
        });
    }

    // Chạy initSidebar ngay lập tức sau khi inject, không đợi DOMContentLoaded để tránh giật giao diện
    initSidebar();

})();

document.addEventListener('DOMContentLoaded', () => {
    const container = document.getElementById('smp-logo-canvas');
    if (!container) return;

    // Thiết lập Intersection Observer (Chỉ chạy animation khi cuộn chuột tới logo)
    const observer = new IntersectionObserver((entries) => {
        if (entries[0].isIntersecting) {
            runManimLogic();
            observer.unobserve(container);
        }
    }, { threshold: 0.5 });
    
    observer.observe(container);
});

window.runManimLogic = runManimLogic;
function runManimLogic() {
    const center = document.getElementById('smp-logo-center');
    if (!center) return;
    center.innerHTML = ''; // Xóa nội dung cũ nếu chạy lại

    // ============================================================
    //  BẢN DỊCH KHÁNG LỖI CSS (CHỐT CỨNG TỌA ĐỘ DOM)
    // ============================================================
    const UNIT = window.innerWidth < 768 ? 16 : 30; // 1 Đơn vị Manim = 30px trên Desktop, 16px trên Mobile
    const CR = 0.15;
    const U  = 0.60;
    const GAP = U * 0.55;

    const curTheme = (window.ThemeManager && typeof window.ThemeManager.get === 'function')
        ? window.ThemeManager.get()
        : (function(){
            var s = localStorage.getItem('smp-theme');
            var d = localStorage.getItem('smp-dark-mode');
            return s || (d !== null ? (d === 'true' ? 'dark' : 'light') : 'parchment');
          })();

    let CYAN_COLOR   = "#4DE8D0";
    let SHADOW_COLOR = "#1E6B9A";
    let BLOCK_SHADOW = "0 0 0 1.5px #0b0f19, 0 0 10px rgba(77, 232, 208, 0.25)";
    let dx = 0.13;
    let dy = -0.13;
    if (curTheme === 'parchment' || document.documentElement.classList.contains('parchment-mode')) {
        CYAN_COLOR   = "#b93838"; // Đỏ Học Thuật sắc nét, tương phản cao trên giấy kem
        SHADOW_COLOR = "#4a1415"; // Đỏ Rượu Trầm / Bóng 3D sâu
        BLOCK_SHADOW = "0 0 0 2px #fbf5e6, 0 3px 8px rgba(60, 20, 20, 0.16)"; // Cắt rãnh giấy kem tách bạch từng nét chữ SMP
        dx = 0.09;
        dy = -0.09;
    } else if (curTheme === 'light' || (!document.documentElement.classList.contains('dark-mode') && !document.documentElement.classList.contains('parchment-mode'))) {
        CYAN_COLOR   = "#009eb3";
        SHADOW_COLOR = "#08505c";
        BLOCK_SHADOW = "0 0 0 2px #ffffff, 0 2px 6px rgba(0, 0, 0, 0.1)";
        dx = 0.10;
        dy = -0.10;
    }

    // Trục Y của Web bị ngược so với Manim (+Y là đi xuống)
    const webX = (x) => x * UNIT;
    const webY = (y) => -y * UNIT; 

    const col_gap = U * 1.15;
    const c1x = -2.30 * U;
    const c2x = c1x + col_gap;
    const c3x = c2x + col_gap;
    const c4x = c3x + col_gap * 1;
    const c5x = c4x + col_gap;

    const h1t = U * 2.6, h1b = U * 1.1;
    const h2t = U * 1.1, h2b = U * 2.6;
    const h3  = U * 2.2;
    const h4  = U * 4.2, h5  = U * 3.0;
    const top_y = 1.60 * U;

    const c1_top_cy = top_y - h1t / 2;
    const c1_bot_cy = c1_top_cy - h1t / 2 - GAP - h1b / 2;
    const c2_top_cy = top_y - h2t / 2;
    const c2_bot_cy = c2_top_cy - h2t / 2 - GAP - h2b / 2;
    const c3_cy = c2_bot_cy + 0.15 * U;
    const c4_cy = top_y - h4 / 2 - h2t * 0.1 - U * 0.3;
    const c5_cy = (c4_cy + h4/2) - h5/2;

    const specs = [
        {w: U, h: h1t, cx: c1x, cy: c1_top_cy},
        {w: U, h: h1b, cx: c1x, cy: c1_bot_cy},
        {w: U, h: h2t, cx: c2x, cy: c2_top_cy},
        {w: U, h: h2b, cx: c2x, cy: c2_bot_cy},
        {w: U, h: h3,  cx: c3x, cy: c3_cy},
        {w: U, h: h4, cx: c4x, cy: c4_cy},
        {w: U, h: h5, cx: c5x, cy: c5_cy}
    ];

    // Tìm tâm của toàn bộ hệ thống
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    specs.forEach(s => {
        minX = Math.min(minX, s.cx - s.w/2, s.cx + dx - s.w/2);
        maxX = Math.max(maxX, s.cx + s.w/2, s.cx + dx + s.w/2);
        minY = Math.min(minY, s.cy - s.h/2, s.cy + dy - s.h/2);
        maxY = Math.max(maxY, s.cy + s.h/2, s.cy + dy + s.h/2);
    });
    const offsetX = (minX + maxX) / 2;
    const offsetY = (minY + maxY) / 2;

    const shadowGroup = document.createElement('div');
    const logoGroup = document.createElement('div');
    [shadowGroup, logoGroup].forEach(g => {
        g.style.position = 'absolute';
        g.style.left = '0'; g.style.top = '0';
    });
    
    center.appendChild(shadowGroup);
    center.appendChild(logoGroup);

    const orbit = 6.2;
    const N = specs.length;
    const shadows = [];
    const blocks = [];

    // Khởi tạo các khối với toạ độ ĐÃ CHỐT CỨNG
    specs.forEach((s) => {
        s.cx -= offsetX; 
        s.cy -= offsetY;

        // Tính toạ độ top-left tuyệt đối (tính bằng pixel)
        const finalLeft = webX(s.cx) - (s.w * UNIT) / 2;
        const finalTop = webY(s.cy) - (s.h * UNIT) / 2;

        // Vẽ Bóng (Shadow)
        const shadow = document.createElement('div');
        shadow.style.position = 'absolute';
        shadow.style.width = `${s.w * UNIT}px`;
        shadow.style.height = `${s.h * UNIT}px`;
        shadow.style.backgroundColor = SHADOW_COLOR;
        shadow.style.borderRadius = `${CR * UNIT}px`; 
        shadow.style.left = `${finalLeft + webX(dx)}px`; 
        shadow.style.top = `${finalTop + webY(dy)}px`;
        shadow.style.opacity = '0';
        shadowGroup.appendChild(shadow);
        shadows.push(shadow);

        // Vẽ Khối Logo (Block)
        const block = document.createElement('div');
        block.style.position = 'absolute';
        block.style.width = `${s.w * UNIT}px`;
        block.style.height = `${s.h * UNIT}px`;
        block.style.backgroundColor = CYAN_COLOR;
        block.style.borderRadius = `${CR * UNIT}px`;
        block.style.boxShadow = BLOCK_SHADOW;
        block.style.left = `${finalLeft}px`;
        block.style.top = `${finalTop}px`;
        block.style.opacity = '0';
        logoGroup.appendChild(block);
        blocks.push(block);
    });

    // ============================================================
    // THỰC THI ANIMATION (Các pha 1, 2, 3)
    // ============================================================
    
    // Phase 1 – Bay vào stagger
    const stagger = 0.10 * 1000;
    const fly_time = 0.65 * 1000;
    const easeOutBack = 'cubic-bezier(0.175, 0.885, 0.32, 1.275)';
    const easeOutExpo = 'cubic-bezier(0.19, 1, 0.22, 1)';

    blocks.forEach((block, i) => {
        const s = specs[i];
        const shadow = shadows[i];

        const angle = (i / N) * (Math.PI * 2) - Math.PI / 2;
        const ox = orbit * Math.cos(angle);
        const oy = orbit * Math.sin(angle);

        // Vector tính toán khoảng cách từ vòng ngoài bay vào đúng vị trí 0,0
        const startX = webX(ox) - webX(s.cx);
        const startY = webY(oy) - webY(s.cy);

        // Block animate
        block.animate([
            { opacity: 0, transform: `translate(${startX}px, ${startY}px)` },
            { opacity: 1, transform: `translate(0px, 0px)` }
        ], { duration: fly_time, delay: i * stagger, easing: easeOutBack, fill: 'forwards' });

        // Shadow animate
        shadow.animate([
            { opacity: 0, transform: `translate(${startX}px, ${startY}px)` },
            { opacity: 0.75, transform: `translate(0px, 0px)` }
        ], { duration: fly_time, delay: i * stagger, easing: easeOutExpo, fill: 'forwards' });
    });

    // Phase 2 – Pulse (Tác động lên toàn bộ VGroup)
    const pulseDelay = (N - 1) * stagger + fly_time + 80; 
    const pulseTime = 0.42 * 1000;
    const pulseKeyframes = [
        { transform: 'scale(1)' },
        { transform: 'scale(1.055)', offset: 0.5 },
        { transform: 'scale(1)' }
    ];

    logoGroup.animate(pulseKeyframes, { duration: pulseTime, delay: pulseDelay, easing: 'ease-in-out', fill: 'forwards' });
    shadowGroup.animate(pulseKeyframes, { duration: pulseTime, delay: pulseDelay, easing: 'ease-in-out', fill: 'forwards' });

    // Phase 3 – Glow ring
    const glowDelay = pulseDelay + pulseTime;
    const glow = document.createElement('div');
    glow.style.position = 'absolute';
    glow.style.width = `${1.6 * UNIT}px`;  // Tương đương radius=0.8 trong Manim
    glow.style.height = `${1.6 * UNIT}px`;
    glow.style.left = `${-0.8 * UNIT}px`;
    glow.style.top = `${-0.8 * UNIT}px`;
    glow.style.borderRadius = '50%';
    glow.style.border = `4px solid ${CYAN_COLOR}`;
    glow.style.opacity = '0';
    center.appendChild(glow);

    glow.animate([
        { transform: 'scale(1)', opacity: 0 },
        { transform: 'scale(2.2)', opacity: 0.35, offset: 0.35 }, 
        { transform: 'scale(3.2)', opacity: 0, offset: 1 } 
    ], { duration: 650, delay: glowDelay, easing: 'ease-out', fill: 'forwards' });
}

// =========================================================================
// AUTO-LOAD AUTH STATUS & COMMENTS IN POSTS
// =========================================================================

// ─── Auth Modal HTML ─────────────────────────────────────────────────────────
const AUTH_MODAL_HTML = `
<div id="auth-modal" style="display:none; position:fixed; inset:0; background:rgba(0,0,0,0.65); z-index:9999; align-items:center; justify-content:center; backdrop-filter:blur(4px); transition:opacity 0.3s;">
    <div style="background:var(--card-bg,#1a1a1a); border:1px solid var(--border-light,#2e2e2e); border-radius:12px; padding:0; width:min(440px,94vw); box-shadow:0 20px 60px rgba(0,0,0,0.6); transform:translateY(20px); transition:transform 0.3s; overflow:hidden; position:relative;">
        <!-- Header -->
        <div style="display:flex; align-items:center; justify-content:space-between; padding:18px 24px 0;">
            <div style="display:flex; gap:0; border-bottom:1px solid var(--border-light,#2e2e2e); width:100%; padding-bottom:0;">
                <button class="auth-modal-tab" data-tab="login" onclick="window.showAuthTab('login')" style="background:none; border:none; padding:10px 16px; cursor:pointer; font-family:'JetBrains Mono',monospace; font-size:0.85rem; color:var(--text-muted,#888); border-bottom:2px solid transparent; transition:all 0.2s;">ĐĂNG NHẬP</button>
                <button class="auth-modal-tab" data-tab="register" onclick="window.showAuthTab('register')" style="background:none; border:none; padding:10px 16px; cursor:pointer; font-family:'JetBrains Mono',monospace; font-size:0.85rem; color:var(--text-muted,#888); border-bottom:2px solid transparent; transition:all 0.2s;">ĐĂNG KÝ</button>
            </div>
            <button onclick="window.closeAuthModal()" style="background:none; border:none; cursor:pointer; color:var(--text-muted,#888); font-size:1.2rem; padding:4px 8px; margin-bottom: 4px; flex-shrink:0; transition:color 0.2s;" onmouseover="this.style.color='var(--accent-cyan,#5ce1e6)'" onmouseout="this.style.color='var(--text-muted,#888)'">✕</button>
        </div>
        <!-- Login Tab -->
        <div id="auth-login-tab" style="padding:24px;">
            <form onsubmit="window.handleLogin(event)">
                <div style="margin-bottom:16px;">
                    <label style="display:block; font-size:0.75rem; text-transform:uppercase; letter-spacing:1px; color:var(--text-muted,#888); margin-bottom:6px; font-family:'JetBrains Mono',monospace;">Tên đăng nhập</label>
                    <input id="modal-login-username" type="text" autocomplete="username" placeholder="username" style="width:100%; padding:10px 12px; background:rgba(255,255,255,0.05); border:1px solid var(--border-light,#2e2e2e); border-radius:6px; color:var(--text-dark,#eee); font-family:'JetBrains Mono',monospace; font-size:0.9rem; outline:none; transition:border-color 0.2s; box-sizing:border-box;" onfocus="this.style.borderColor='var(--accent-cyan,#5ce1e6)'" onblur="this.style.borderColor='var(--border-light,#2e2e2e)'">
                </div>
                <div style="margin-bottom:20px;">
                    <label style="display:block; font-size:0.75rem; text-transform:uppercase; letter-spacing:1px; color:var(--text-muted,#888); margin-bottom:6px; font-family:'JetBrains Mono',monospace;">Mật khẩu</label>
                    <input id="modal-login-password" type="password" autocomplete="current-password" placeholder="••••••••" style="width:100%; padding:10px 12px; background:rgba(255,255,255,0.05); border:1px solid var(--border-light,#2e2e2e); border-radius:6px; color:var(--text-dark,#eee); font-family:'JetBrains Mono',monospace; font-size:0.9rem; outline:none; transition:border-color 0.2s; box-sizing:border-box;" onfocus="this.style.borderColor='var(--accent-cyan,#5ce1e6)'" onblur="this.style.borderColor='var(--border-light,#2e2e2e)'">
                    <div style="text-align: right; margin-top: 6px;">
                        <a href="#" onclick="window.showAuthTab('forgot'); return false;" style="font-size: 0.72rem; color: var(--accent-cyan,#5ce1e6); text-decoration: none; font-family: 'JetBrains Mono', monospace;">Quên mật khẩu?</a>
                    </div>
                </div>
                <div id="modal-login-msg" class="auth-msg" style="display:none; margin-bottom:12px;"></div>
                <button id="modal-login-btn" type="submit" class="modal-submit-btn">ĐĂNG NHẬP</button>
            </form>
        </div>
        <!-- Forgot Password Tab -->
        <div id="auth-forgot-tab" style="padding:24px; display:none;">
            <h3 style="font-family:'JetBrains Mono',monospace; font-size:1rem; color:var(--text-dark,#eee); margin-bottom:16px; font-weight:normal; text-transform:uppercase; letter-spacing:1px;">Lấy lại tài khoản</h3>
            <form onsubmit="window.handleForgotPassword(event)">
                <div style="margin-bottom:20px;">
                    <label style="display:block; font-size:0.75rem; text-transform:uppercase; letter-spacing:1px; color:var(--text-muted,#888); margin-bottom:6px; font-family:'JetBrains Mono',monospace;">Email của tài khoản</label>
                    <input id="modal-forgot-email" type="email" placeholder="you@example.com" required style="width:100%; padding:10px 12px; background:rgba(255,255,255,0.05); border:1px solid var(--border-light,#2e2e2e); border-radius:6px; color:var(--text-dark,#eee); font-family:'JetBrains Mono',monospace; font-size:0.9rem; outline:none; transition:border-color 0.2s; box-sizing:border-box;" onfocus="this.style.borderColor='var(--accent-cyan,#5ce1e6)'" onblur="this.style.borderColor='var(--border-light,#2e2e2e)'">
                </div>
                <div id="modal-forgot-msg" class="auth-msg" style="display:none; margin-bottom:12px;"></div>
                <button id="modal-forgot-btn" type="submit" class="modal-submit-btn">KÍCH HOẠT ĐỔI MẬT KHẨU</button>
                <div style="text-align:center; margin-top:16px;">
                    <a href="#" onclick="window.showAuthTab('login'); return false;" style="font-size:0.75rem; color:var(--accent-cyan,#5ce1e6); font-family:'JetBrains Mono',monospace; text-decoration:none;">Quay lại đăng nhập</a>
                </div>
            </form>
        </div>
        <!-- Reset Password Tab -->
        <div id="auth-reset-tab" style="padding:24px; display:none;">
            <h3 style="font-family:'JetBrains Mono',monospace; font-size:1rem; color:var(--text-dark,#eee); margin-bottom:16px; font-weight:normal; text-transform:uppercase; letter-spacing:1px;">Đặt lại mật khẩu</h3>
            <form onsubmit="window.handleResetPassword(event)">
                <input type="hidden" id="modal-reset-token" value="">
                <div style="margin-bottom:16px;">
                    <label style="display:block; font-size:0.75rem; text-transform:uppercase; letter-spacing:1px; color:var(--text-muted,#888); margin-bottom:6px; font-family:'JetBrains Mono',monospace;">Mật khẩu mới</label>
                    <input id="modal-reset-password" type="password" placeholder="••••••••" required minlength="6" style="width:100%; padding:10px 12px; background:rgba(255,255,255,0.05); border:1px solid var(--border-light,#2e2e2e); border-radius:6px; color:var(--text-dark,#eee); font-family:'JetBrains Mono',monospace; font-size:0.9rem; outline:none; transition:border-color 0.2s; box-sizing:border-box;" onfocus="this.style.borderColor='var(--accent-cyan,#5ce1e6)'" onblur="this.style.borderColor='var(--border-light,#2e2e2e)'">
                </div>
                <div style="margin-bottom:20px;">
                    <label style="display:block; font-size:0.75rem; text-transform:uppercase; letter-spacing:1px; color:var(--text-muted,#888); margin-bottom:6px; font-family:'JetBrains Mono',monospace;">Xác nhận mật khẩu mới</label>
                    <input id="modal-reset-confirm" type="password" placeholder="••••••••" required minlength="6" style="width:100%; padding:10px 12px; background:rgba(255,255,255,0.05); border:1px solid var(--border-light,#2e2e2e); border-radius:6px; color:var(--text-dark,#eee); font-family:'JetBrains Mono',monospace; font-size:0.9rem; outline:none; transition:border-color 0.2s; box-sizing:border-box;" onfocus="this.style.borderColor='var(--accent-cyan,#5ce1e6)'" onblur="this.style.borderColor='var(--border-light,#2e2e2e)'">
                </div>
                <div id="modal-reset-msg" class="auth-msg" style="display:none; margin-bottom:12px;"></div>
                <button id="modal-reset-btn" type="submit" class="modal-submit-btn">ĐỔI MẬT KHẨU</button>
            </form>
        </div>
        <!-- Register Tab -->
        <div id="auth-register-tab" style="padding:24px; display:none;">
            <form onsubmit="window.handleRegister(event)">
                <div style="margin-bottom:14px;">
                    <label style="display:block; font-size:0.75rem; text-transform:uppercase; letter-spacing:1px; color:var(--text-muted,#888); margin-bottom:6px; font-family:'JetBrains Mono',monospace;">Tên đăng nhập</label>
                    <input id="modal-reg-username" type="text" autocomplete="username" placeholder="username" style="width:100%; padding:10px 12px; background:rgba(255,255,255,0.05); border:1px solid var(--border-light,#2e2e2e); border-radius:6px; color:var(--text-dark,#eee); font-family:'JetBrains Mono',monospace; font-size:0.9rem; outline:none; transition:border-color 0.2s; box-sizing:border-box;" onfocus="this.style.borderColor='var(--accent-cyan,#5ce1e6)'" onblur="this.style.borderColor='var(--border-light,#2e2e2e)'">
                </div>
                <div style="margin-bottom:14px;">
                    <label style="display:block; font-size:0.75rem; text-transform:uppercase; letter-spacing:1px; color:var(--text-muted,#888); margin-bottom:6px; font-family:'JetBrains Mono',monospace;">Email</label>
                    <input id="modal-reg-email" type="email" autocomplete="email" placeholder="you@example.com" style="width:100%; padding:10px 12px; background:rgba(255,255,255,0.05); border:1px solid var(--border-light,#2e2e2e); border-radius:6px; color:var(--text-dark,#eee); font-family:'JetBrains Mono',monospace; font-size:0.9rem; outline:none; transition:border-color 0.2s; box-sizing:border-box;" onfocus="this.style.borderColor='var(--accent-cyan,#5ce1e6)'" onblur="this.style.borderColor='var(--border-light,#2e2e2e)'">
                </div>
                <div style="margin-bottom:14px;">
                    <label style="display:block; font-size:0.75rem; text-transform:uppercase; letter-spacing:1px; color:var(--text-muted,#888); margin-bottom:6px; font-family:'JetBrains Mono',monospace;">Mật khẩu</label>
                    <input id="modal-reg-password" type="password" autocomplete="new-password" placeholder="••••••••" style="width:100%; padding:10px 12px; background:rgba(255,255,255,0.05); border:1px solid var(--border-light,#2e2e2e); border-radius:6px; color:var(--text-dark,#eee); font-family:'JetBrains Mono',monospace; font-size:0.9rem; outline:none; transition:border-color 0.2s; box-sizing:border-box;" onfocus="this.style.borderColor='var(--accent-cyan,#5ce1e6)'" onblur="this.style.borderColor='var(--border-light,#2e2e2e)'">
                </div>
                <div style="margin-bottom:20px;">
                    <label style="display:block; font-size:0.75rem; text-transform:uppercase; letter-spacing:1px; color:var(--text-muted,#888); margin-bottom:6px; font-family:'JetBrains Mono',monospace;">Xác nhận mật khẩu</label>
                    <input id="modal-reg-confirm" type="password" autocomplete="new-password" placeholder="••••••••" style="width:100%; padding:10px 12px; background:rgba(255,255,255,0.05); border:1px solid var(--border-light,#2e2e2e); border-radius:6px; color:var(--text-dark,#eee); font-family:'JetBrains Mono',monospace; font-size:0.9rem; outline:none; transition:border-color 0.2s; box-sizing:border-box;" onfocus="this.style.borderColor='var(--accent-cyan,#5ce1e6)'" onblur="this.style.borderColor='var(--border-light,#2e2e2e)'">
                </div>
                <div id="modal-reg-msg" class="auth-msg" style="display:none; margin-bottom:12px;"></div>
                <button id="modal-reg-btn" type="submit" class="modal-submit-btn">ĐĂNG KÝ</button>
            </form>
        </div>
        <!-- Profile Tab -->
        <div id="auth-profile-tab" style="padding:28px 24px; display:none; text-align:center;">
            <div style="font-size:3rem; font-family:'JetBrains Mono',monospace; color:var(--accent-cyan,#5ce1e6); margin-bottom:12px; font-weight:700; letter-spacing:2px; text-shadow:0 0 16px rgba(92,225,230,0.6);">Φ</div>
            <div style="font-family:'JetBrains Mono',monospace; font-size:1.1rem; color:var(--accent-cyan,#5ce1e6); margin-bottom:6px;" id="auth-profile-username">...</div>
            <div style="font-size:0.8rem; color:var(--text-muted,#888); margin-bottom:18px;">Đã đăng nhập</div>
            
            <div style="display:flex; flex-direction:column; gap:10px; margin-bottom:20px; text-align:left;">
                <a href="/pages/profile.html" style="display:flex; align-items:center; gap:8px; padding:10px 14px; background:rgba(92,225,230,0.1); border:1px solid rgba(92,225,230,0.25); border-radius:6px; color:var(--accent-cyan,#5ce1e6); text-decoration:none; font-family:'JetBrains Mono',monospace; font-size:0.82rem;">
                    <span>👤</span> Hồ Sơ Chi Tiết
                </a>
                <a href="/pages/saved.html" style="display:flex; align-items:center; gap:8px; padding:10px 14px; background:rgba(255,255,255,0.03); border:1px solid var(--border-light,#2e2e2e); border-radius:6px; color:var(--text-dark,#eee); text-decoration:none; font-family:'JetBrains Mono',monospace; font-size:0.82rem;">
                    <span>★</span> Bài Viết Đã Lưu
                </a>
                <a href="/pages/nonmath.html" style="display:flex; align-items:center; gap:8px; padding:10px 14px; background:rgba(255,255,255,0.03); border:1px solid var(--border-light,#2e2e2e); border-radius:6px; color:var(--text-dark,#eee); text-decoration:none; font-family:'JetBrains Mono',monospace; font-size:0.82rem;">
                    <span>✦</span> Chuyên Mục Non Math
                </a>
            </div>

            <button onclick="window.handleLogout()" class="modal-logout-btn">ĐĂNG XUẤT</button>
        </div>
    </div>
</div>
<!-- Auth Tab Active Style -->
<style>
    #auth-modal.show > div { transform: translateY(0) !important; }
    .auth-modal-tab.active { color: var(--accent-cyan,#5ce1e6) !important; border-bottom-color: var(--accent-cyan,#5ce1e6) !important; }
    .auth-msg { padding:10px 12px; border-radius:6px; font-size:0.82rem; font-family:'JetBrains Mono',monospace; }
    .auth-msg-error { background:rgba(231,76,60,0.15); color:#e74c3c; border:1px solid rgba(231,76,60,0.3); }
    .auth-msg-success { background:rgba(39,174,96,0.15); color:#27ae60; border:1px solid rgba(39,174,96,0.3); }
    .modal-submit-btn { width:100%; padding:11px; background:var(--accent-cyan,#5ce1e6); color:#111; font-family:'JetBrains Mono',monospace; font-weight:700; font-size:0.85rem; border:none; border-radius:6px; cursor:pointer; letter-spacing:1px; transition:all 0.2s; }
    .modal-submit-btn:hover { background: var(--accent-gold,#f0c040); }
    .modal-logout-btn { width:100%; padding:11px; background:#e74c3c; color:#fff; font-family:'JetBrains Mono',monospace; font-weight:700; font-size:0.85rem; border:none; border-radius:6px; cursor:pointer; letter-spacing:1px; transition:all 0.2s; }
    .modal-logout-btn:hover { background: #c0392b; }
</style>
<!-- Toast -->
<div id="auth-toast" style="display:none; position:fixed; bottom:24px; right:24px; z-index:10000; background:rgba(30,30,30,0.97); color:#fff; padding:12px 20px; border-radius:8px; font-family:'JetBrains Mono',monospace; font-size:0.85rem; box-shadow:0 4px 20px rgba(0,0,0,0.5); border:1px solid rgba(92,225,230,0.2); max-width:360px;"></div>
`;

function initLayout() {
    if (window.ThemeManager) {
        window.ThemeManager.updateButtons(window.ThemeManager.get());
    }
    const token = localStorage.getItem('smp_access_token');
    const username = localStorage.getItem('smp_username');
    
    // Update auth status link
    const sidebarAuthBtn = document.getElementById('sidebar-auth-btn');
    const topbarAuthBtn = document.getElementById('topbar-auth-btn');
    const mobileTopbarAuthBtn = document.getElementById('mobile-topbar-auth-btn');
    const userSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>`;
    
    const sidebarUserSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>`;

    if (token && username) {
        if (sidebarAuthBtn) {
            sidebarAuthBtn.innerHTML = `${sidebarUserSvg} <span>Profile</span>`;
            sidebarAuthBtn.title = `Hồ sơ (${username})`;
            sidebarAuthBtn.onclick = function(e) {
                e.preventDefault();
                window.location.href = '/pages/profile.html';
                return false;
            };
        }
        if (topbarAuthBtn) {
            topbarAuthBtn.innerHTML = userSvg;
            topbarAuthBtn.title = `Hồ sơ (${username})`;
            topbarAuthBtn.onclick = function(e) {
                e.preventDefault();
                window.location.href = '/pages/profile.html';
                return false;
            };
        }
        if (mobileTopbarAuthBtn) {
            mobileTopbarAuthBtn.onclick = function(e) {
                e.preventDefault();
                window.location.href = '/pages/profile.html';
                return false;
            };
        }
    } else {
        if (sidebarAuthBtn) {
            sidebarAuthBtn.innerHTML = `${sidebarUserSvg} <span>Login</span>`;
            sidebarAuthBtn.title = 'Đăng nhập';
            sidebarAuthBtn.onclick = function(e) {
                e.preventDefault();
                if (window.openAuthModal) window.openAuthModal('login');
                return false;
            };
        }
        if (topbarAuthBtn) {
            topbarAuthBtn.innerHTML = userSvg;
            topbarAuthBtn.title = 'Đăng nhập / Hồ sơ';
            topbarAuthBtn.onclick = function(e) {
                e.preventDefault();
                if (window.openAuthModal) window.openAuthModal('login');
                return false;
            };
        }
    }

    // Set active link for topbar 5 icons
    try {
        const curPath = window.location.pathname.toLowerCase();
        const searchParams = new URLSearchParams(window.location.search);
        const filterParam = searchParams.get('filter');

        document.querySelectorAll('.topbar-nav .topbar-nav-btn').forEach(btn => {
            const href = (btn.getAttribute('href') || '').toLowerCase();
            if (!href) return;
            if (href.includes('khampha.html') && curPath.includes('khampha.html')) {
                btn.classList.add('active');
            } else if (href.includes('toanhoc.html') && curPath.includes('toanhoc.html')) {
                btn.classList.add('active');
            } else if (href.includes('home.html') && (curPath.endsWith('home.html') || curPath === '/' || curPath.endsWith('/index.html') || curPath === '')) {
                btn.classList.add('active');
            } else if (href.includes('nonmath.html') && curPath.includes('nonmath.html')) {
                btn.classList.add('active');
            } else if (href.includes('roadmap.html') && curPath.includes('roadmap.html')) {
                btn.classList.add('active');
            } else if (href.includes('profile.html') && curPath.includes('profile.html')) {
                btn.classList.add('active');
            }
        });
        const topbarForumBtn = document.getElementById('topbar-forum-btn');
        if (topbarForumBtn && curPath.includes('forum.html')) {
            topbarForumBtn.classList.add('active');
        }
    } catch(e) {}

    // ── Forum New Post Red Dot Indicator ──────────────────────────────────────
    (function initForumUnreadBadge() {
        const badge = document.getElementById('top-forum-badge');
        const forumBtn = document.getElementById('topbar-forum-btn');
        const curPath = window.location.pathname.toLowerCase();
        const LAST_SEEN_KEY = 'smp_forum_last_seen';
        const CACHE_TS_KEY = 'smp_forum_latest_ts_cache';
        const CACHE_TIME_KEY = 'smp_forum_latest_ts_time';

        function markForumSeen() {
            localStorage.setItem(LAST_SEEN_KEY, String(Date.now()));
            if (badge) badge.style.display = 'none';
        }

        if (curPath.includes('forum.html')) {
            markForumSeen();
            return;
        }

        if (forumBtn) {
            forumBtn.addEventListener('click', markForumSeen);
        }

        function applyForumBadge(latestTs) {
            if (!badge || !latestTs) return;
            const lastSeen = parseInt(localStorage.getItem(LAST_SEEN_KEY) || '0', 10);
            badge.style.display = latestTs > lastSeen ? 'block' : 'none';
        }

        async function checkForumLatest() {
            if (document.hidden) return;
            try {
                const now = Date.now();
                const cachedTime = parseInt(sessionStorage.getItem(CACHE_TIME_KEY) || '0', 10);
                const cachedTs = parseInt(sessionStorage.getItem(CACHE_TS_KEY) || '0', 10);
                if (cachedTs && (now - cachedTime) < 60000) {
                    applyForumBadge(cachedTs);
                    return;
                }
                const backendUrl = window.API_BASE || 'https://smp-backend-kcwn.onrender.com';
                let latestTs = 0;
                const fastRes = await fetch(`${backendUrl}/api/forum/latest-ts`);
                if (fastRes.ok) {
                    const data = await fastRes.json();
                    if (data && data.latestTs) {
                        const ts = Date.parse(data.latestTs);
                        if (!Number.isNaN(ts)) latestTs = ts;
                    }
                } else {
                    const res = await fetch(`${backendUrl}/api/forum/threads?limit=1`);
                    if (!res.ok) return;
                    const threads = await res.json();
                    if (Array.isArray(threads) && threads[0] && threads[0].createdAt) {
                        const ts = Date.parse(threads[0].createdAt);
                        if (!Number.isNaN(ts)) latestTs = ts;
                    }
                }
                if (latestTs > 0) {
                    sessionStorage.setItem(CACHE_TS_KEY, String(latestTs));
                    sessionStorage.setItem(CACHE_TIME_KEY, String(now));
                    applyForumBadge(latestTs);
                }
            } catch (e) {}
        }

        checkForumLatest();
        setInterval(checkForumLatest, 60000);
        document.addEventListener('visibilitychange', () => {
            if (!document.hidden) checkForumLatest();
        });
    })();

    // ── Header gửi kèm khi ghi lượt xem: để backend loại trừ lượt của chủ site (tài khoản SMP) ──
    window.smpViewHeaders = function (extra) {
        const headers = Object.assign({}, extra || {});
        try {
            const token = localStorage.getItem('smp_access_token');
            if (token) headers['Authorization'] = 'Bearer ' + token;
            // Đã từng đăng nhập SMP trên thiết bị này → gắn cờ để vẫn loại trừ khi đăng xuất
            if (token && localStorage.getItem('smp_username') === 'SMP') {
                localStorage.setItem('smp_owner_device', '1');
            }
            if (localStorage.getItem('smp_owner_device') === '1') headers['X-SMP-Skip'] = '1';
        } catch (e) {}
        return headers;
    };

    // ── Site Traffic Visit Tracking ───────────────────────────────────────────
    (function trackSiteVisit() {
        try {
            const VISITOR_KEY = 'smp_site_visitor_id';
            const SESSION_KEY = 'smp_site_session_counted';
            let vid = localStorage.getItem(VISITOR_KEY);
            if (!vid) {
                vid = 'v-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
                localStorage.setItem(VISITOR_KEY, vid);
            }
            const backendUrl = window.API_BASE || 'https://smp-backend-kcwn.onrender.com';
            const device = /Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent || '') ? 'mobile' : 'desktop';
            const path = window.location.pathname || '/';

            // Chủ site: không đếm, không cần gọi server
            window.smpViewHeaders();
            if (localStorage.getItem('smp_owner_device') === '1') return;

            let newSession = false;
            try {
                if (sessionStorage.getItem(SESSION_KEY) !== '1') {
                    sessionStorage.setItem(SESSION_KEY, '1');
                    newSession = true;
                }
            } catch (e) {}

            setTimeout(() => {
                fetch(`${backendUrl}/api/views/site/visit`, {
                    method: 'POST',
                    headers: window.smpViewHeaders({ 'Content-Type': 'application/json' }),
                    body: JSON.stringify({ visitor_id: vid, path, device, new_session: newSession }),
                    keepalive: true
                }).catch(() => {});
            }, 400);

            // Heartbeat 60s/lần khi tab đang hiển thị → đếm "đang online"
            setInterval(() => {
                if (document.visibilityState !== 'visible') return;
                fetch(`${backendUrl}/api/views/site/ping`, {
                    method: 'POST',
                    headers: window.smpViewHeaders({ 'Content-Type': 'application/json' }),
                    body: JSON.stringify({ visitor_id: vid, path }),
                    keepalive: true
                }).catch(() => {});
            }, 60000);
        } catch (e) {}
    })();

    // Inject Auth Modal into body
    document.body.insertAdjacentHTML('beforeend', AUTH_MODAL_HTML);

    // Determine depth to root (where 'core' is)
    let depthPrefix = './';
    const path = window.location.pathname;
    const segments = path.split('/').filter(s => s !== '');
    let depth = 0;
    const pagesIdx = segments.indexOf('pages');
    const postsIdx = segments.indexOf('posts');
    const toolsIdx = segments.indexOf('tools');
    if (pagesIdx !== -1) {
        depth = segments.length - 1 - pagesIdx;
    } else if (postsIdx !== -1) {
        depth = segments.length - 1 - postsIdx;
    } else if (toolsIdx !== -1) {
        depth = segments.length - 1 - toolsIdx;
    }
    if (depth > 0) {
        depthPrefix = '../'.repeat(depth);
    } else if (segments.length === 0 || segments[segments.length - 1].endsWith('.html') === false) {
        // Root index
        depthPrefix = './';
    } else {
        depthPrefix = './';
    }

    // Auto-load auth.js
    if (!document.querySelector('script[src*="auth.js"]')) {
        const authScript = document.createElement('script');
        authScript.src = depthPrefix + 'core/js/auth.js?v=10';
        document.body.appendChild(authScript);
    }

    // Load comments on any page that has the comment container
    if ((document.getElementById('smp-comments-container') || document.getElementById('giscus-container')) && !document.querySelector('script[src*="comment.js"]')) {
        if (!document.querySelector('link[href*="smp-rich-editor.css"]')) {
            const editorCss = document.createElement('link');
            editorCss.rel = 'stylesheet';
            editorCss.href = depthPrefix + 'core/css/smp-rich-editor.css?v=1';
            document.head.appendChild(editorCss);
        }
        const loadCommentScript = () => {
            if (!document.querySelector('script[src*="comment.js"]')) {
                const script = document.createElement('script');
                script.src = depthPrefix + 'core/js/comment.js?v=36';
                document.body.appendChild(script);
            }
        };
        if (!document.querySelector('script[src*="smp-rich-editor.js"]')) {
            const editorScript = document.createElement('script');
            editorScript.src = depthPrefix + 'core/js/smp-rich-editor.js?v=1';
            editorScript.onload = loadCommentScript;
            editorScript.onerror = loadCommentScript;
            document.body.appendChild(editorScript);
        } else {
            loadCommentScript();
        }
    }

    // ── Inject notifications script ──────────────────────────────────────────
    if (!document.querySelector('script[src*="notifications.js"]')) {
        const notifScript = document.createElement('script');
        notifScript.src = depthPrefix + 'core/js/notifications.js?v=10';
        document.body.appendChild(notifScript);
    }

    // Close mobile search wrapper when clicking outside
    document.addEventListener('click', (e) => {
        const searchWrapper = document.querySelector('.search-wrapper');
        if (searchWrapper && searchWrapper.classList.contains('mobile-active')) {
            if (!searchWrapper.contains(e.target)) {
                searchWrapper.classList.remove('mobile-active');
            }
        }
    });

    // Footer copyright element is kept intact; avoid forced-reflow polling and destructive body wipes
    // (previously triggered false positives when users enabled Google Translate).
    var _footerEl = document.querySelector('.site-footer');
    if (_footerEl) {
        _footerEl.classList.add('notranslate');
        _footerEl.setAttribute('translate', 'no');
    }

    initDockWave();
}

// macOS Dock-style cosine proximity wave for topbar, sidebar & social docks (desktop, iPad & touch drag)
function initDockWave() {
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    function attachWave(containerSel, itemSel, axis) {
        const containers = document.querySelectorAll(containerSel);
        if (!containers.length) return;
        containers.forEach(container => {
            let rafId = null;
            let cachedItems = [];
            let cachedCenters = [];

            const cacheLayout = () => {
                cachedItems = Array.from(container.querySelectorAll(itemSel));
                cachedCenters = cachedItems.map(el => {
                    const rect = el.getBoundingClientRect();
                    return axis === 'y' ? rect.top + rect.height / 2 : rect.left + rect.width / 2;
                });
            };

            const reset = () => {
                cachedItems.forEach(el => {
                    el.style.transform = '';
                    el.classList.remove('dock-active');
                });
                cachedItems = [];
                cachedCenters = [];
            };

            const applyAt = (clientX, clientY) => {
                if (!cachedItems.length) cacheLayout();
                if (rafId) cancelAnimationFrame(rafId);
                rafId = requestAnimationFrame(() => {
                    const radius = axis === 'y' ? 72 : 68;
                    const cursor = axis === 'y' ? clientY : clientX;
                    for (let i = 0; i < cachedItems.length; i++) {
                        const el = cachedItems[i];
                        const dist = Math.abs(cursor - cachedCenters[i]);
                        if (dist < radius) {
                            const c = Math.cos((dist / radius) * (Math.PI / 2));
                            const t = c * c;
                            const scale = 1 + (axis === 'y' ? 0.11 : 0.16) * t;
                            const shift = (axis === 'y' ? 5 : -3) * t;
                            el.classList.add('dock-active');
                            el.style.transform = axis === 'y'
                                ? `translateX(${shift.toFixed(2)}px) scale(${scale.toFixed(3)})`
                                : `translateY(${shift.toFixed(2)}px) scale(${scale.toFixed(3)})`;
                        } else {
                            el.classList.remove('dock-active');
                            el.style.transform = '';
                        }
                    }
                });
            };

            container.addEventListener('pointerenter', cacheLayout, { passive: true });
            container.addEventListener('touchstart', cacheLayout, { passive: true });
            container.addEventListener('pointermove', (e) => applyAt(e.clientX, e.clientY), { passive: true });
            container.addEventListener('touchmove', (e) => {
                const t = e.touches && e.touches[0];
                if (t) applyAt(t.clientX, t.clientY);
            }, { passive: true });
            container.addEventListener('pointerleave', () => { if (rafId) cancelAnimationFrame(rafId); reset(); });
            container.addEventListener('touchend', () => { if (rafId) cancelAnimationFrame(rafId); reset(); }, { passive: true });
            container.addEventListener('touchcancel', () => { if (rafId) cancelAnimationFrame(rafId); reset(); }, { passive: true });
        });
    }

    attachWave('.topbar', '.topbar a, .topbar button', 'x');
    attachWave('.mobile-bottom-nav', '.mobile-bottom-nav a', 'x');
    attachWave('.sidebar-socials', '.sidebar-social-btn', 'x');
    attachWave('.sidebar-nav', '.sidebar-nav a', 'y');
    initMobileNavSlider();
}

// Smooth sliding pill indicator on .mobile-bottom-nav (all 5 tabs, 150ms glide + prefetch)
function initMobileNavSlider() {
    const nav = document.querySelector('.mobile-bottom-nav');
    if (!nav) return;
    const links = Array.from(nav.querySelectorAll('a'));
    if (!links.length) return;

    let indicator = nav.querySelector('.mobile-nav-indicator');
    if (!indicator) {
        indicator = document.createElement('span');
        indicator.className = 'mobile-nav-indicator';
        indicator.setAttribute('aria-hidden', 'true');
        nav.insertBefore(indicator, nav.firstChild);
    }

    const getActiveIdx = () => {
        const p = (window.location.pathname || '/').toLowerCase();
        for (let i = 0; i < links.length; i++) {
            const href = (links[i].getAttribute('href') || '').toLowerCase();
            if (!href) continue;
            if ((p === '/' || p === '/index.html' || p.endsWith('/home.html')) && href.endsWith('/home.html')) return i;
            if (p === href || (href.endsWith('/toanhoc.html') && (p.includes('/toanhoc') || p.includes('/posts/math/')))) return i;
            if (href.endsWith('/khampha.html') && (p.includes('/khampha') || p.includes('/challenges/'))) return i;
            if (href.endsWith('/roadmap.html') && p.includes('/roadmap')) return i;
            if (href.endsWith('/profile.html') && p.includes('/profile')) return i;
        }
        return links.findIndex(a => a.classList.contains('active'));
    };

    const moveTo = (idx, animate) => {
        const el = links[idx];
        if (!el) return;
        const navRect = nav.getBoundingClientRect();
        if (!navRect.width) return;
        const elRect = el.getBoundingClientRect();
        const w = Math.min(50, elRect.width - 8);
        const left = (elRect.left - navRect.left) + (elRect.width - w) / 2;
        indicator.style.transition = animate
            ? 'transform 0.24s cubic-bezier(0.22, 1, 0.36, 1)'
            : 'none';
        indicator.style.width = `${w}px`;
        indicator.style.transform = `translate3d(${left.toFixed(1)}px, -50%, 0)`;
        indicator.style.opacity = '1';
    };

    const activeIdx = getActiveIdx();
    if (activeIdx >= 0) {
        links.forEach((a, i) => a.classList.toggle('active', i === activeIdx));
        const lastIdx = parseInt(sessionStorage.getItem('smp_last_nav_idx') || '-1', 10);
        if (lastIdx >= 0 && lastIdx !== activeIdx && links[lastIdx]) {
            moveTo(lastIdx, false);
            requestAnimationFrame(() => requestAnimationFrame(() => moveTo(activeIdx, true)));
        } else {
            moveTo(activeIdx, false);
        }
        sessionStorage.setItem('smp_last_nav_idx', String(activeIdx));
    }

    const prefetched = new Set();
    const prefetchUrl = (href) => {
        if (!href || prefetched.has(href) || href.startsWith('#')) return;
        prefetched.add(href);
        const l = document.createElement('link');
        l.rel = 'prefetch';
        l.href = href;
        document.head.appendChild(l);
    };

    const showNavSkeleton = () => {
        let skel = document.getElementById('smp-nav-skeleton');
        if (!skel) {
            skel = document.createElement('div');
            skel.id = 'smp-nav-skeleton';
            skel.setAttribute('aria-hidden', 'true');
            skel.innerHTML = [1, 2, 3].map(() => `
                <div class="smp-skel-card">
                    <div class="smp-skel-line short"></div>
                    <div class="smp-skel-line title"></div>
                    <div class="smp-skel-line med"></div>
                    <div class="smp-skel-line"></div>
                </div>
            `).join('');
            document.body.appendChild(skel);
        }
        requestAnimationFrame(() => skel.classList.add('show'));
    };

    window._smpMoveNavPill = (targetPath) => {
        const p = (targetPath || window.location.pathname || '').toLowerCase();
        const i = links.findIndex(a => {
            const h = (a.getAttribute('href') || '').toLowerCase();
            if (h.includes('home.html') && (p === '/' || p.endsWith('/index.html') || p.endsWith('home.html') || p === '')) return true;
            if (h.includes('toanhoc.html') && p.includes('toanhoc.html')) return true;
            if (h.includes('forum.html') && p.includes('forum.html')) return true;
            if (h.includes('roadmap.html') && p.includes('roadmap')) return true;
            if (h.includes('profile.html') && p.includes('profile.html')) return true;
            return false;
        });
        links.forEach((el, idx) => el.classList.toggle('active', idx === i));
        if (i >= 0) {
            moveTo(i, true);
            sessionStorage.setItem('smp_last_nav_idx', String(i));
        } else {
            indicator.style.opacity = '0';
        }
    };

    links.forEach((a, idx) => {
        const href = a.getAttribute('href');
        a.addEventListener('touchstart', () => {
            prefetchUrl(href);
            if (window.smpPrefetchPage) window.smpPrefetchPage(href);
        }, { passive: true });
        a.addEventListener('click', (e) => {
            if (!href || e.metaKey || e.ctrlKey || e.shiftKey) return;
            // Respect auth modal guard on profile tab when logged out
            if ((a.id === 'mobile-bottom-profile' || a.id === 'mobile-bottom-auth-btn') && !localStorage.getItem('smp_access_token')) return;
            if (window.smpNavigate && window.smpCanSoftNav && window.smpCanSoftNav(href)) {
                e.preventDefault();
                links.forEach((el, i) => el.classList.toggle('active', i === idx));
                moveTo(idx, true);
                sessionStorage.setItem('smp_last_nav_idx', String(idx));
                window.smpNavigate(href);
                return;
            }
            if (idx === activeIdx) return;
            e.preventDefault();
            prefetchUrl(href);
            links.forEach((el, i) => el.classList.toggle('active', i === idx));
            moveTo(idx, true);
            showNavSkeleton();
            sessionStorage.setItem('smp_last_nav_idx', String(idx));
            setTimeout(() => { window.location.href = href; }, 190);
        });
    });

    window.addEventListener('resize', () => {
        const cur = getActiveIdx();
        if (cur >= 0) moveTo(cur, false);
    }, { passive: true });
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initLayout);
} else {
    initLayout();
}

/* === GLOBAL ETHEREAL MATH BACKGROUND (Toggle & 6 Minimal Styles in Settings) === */
(function () {
    let rafId = null;
    let resizeHandler = null;

    function ensureStyle() {
        if (document.getElementById('smp-math-bg-style')) return;
        const st = document.createElement('style');
        st.id = 'smp-math-bg-style';
        st.textContent = `
            #smp-math-bg-canvas {
                position: fixed;
                inset: 0;
                width: 100vw;
                height: 100vh;
                pointer-events: none;
                z-index: 0;
            }
            html.smp-math-bg-on .main-wrapper,
            html.smp-math-bg-on main {
                background: transparent !important;
                background-color: transparent !important;
                position: relative;
                z-index: 1;
            }
        `;
        document.head.appendChild(st);
    }

    function stopMathBg() {
        if (rafId) {
            cancelAnimationFrame(rafId);
            rafId = null;
        }
        if (resizeHandler) {
            window.removeEventListener('resize', resizeHandler);
            resizeHandler = null;
        }
        const c = document.getElementById('smp-math-bg-canvas');
        if (c) c.remove();
        document.documentElement.classList.remove('smp-math-bg-on');
    }

    function getThemeColors() {
        const root = document.documentElement;
        if (root.classList.contains('dark-mode')) {
            return { fg: 'rgba(226, 242, 255, 0.36)', accent: 'rgba(92, 225, 230, 0.5)', soft: 'rgba(92, 225, 230, 0.14)', grid: 'rgba(92, 225, 230, 0.08)' };
        }
        if (root.classList.contains('parchment-mode')) {
            return { fg: 'rgba(140, 45, 45, 0.25)', accent: 'rgba(171, 51, 52, 0.35)', soft: 'rgba(171, 51, 52, 0.10)', grid: 'rgba(140, 45, 45, 0.08)' };
        }
        return { fg: 'rgba(0, 110, 130, 0.28)', accent: 'rgba(0, 158, 179, 0.38)', soft: 'rgba(0, 158, 179, 0.10)', grid: 'rgba(0, 110, 130, 0.08)' };
    }

    function startCanvasBg(mode) {
        stopMathBg();
        ensureStyle();
        document.documentElement.classList.add('smp-math-bg-on');

        const canvas = document.createElement('canvas');
        canvas.id = 'smp-math-bg-canvas';
        canvas.setAttribute('aria-hidden', 'true');
        document.body.prepend(canvas);

        const ctx = canvas.getContext('2d');
        const items = [
            { type: 'text', text: 'y = sin x', size: 22, depth: 1.0 },
            { type: 'text', text: '∫ dx / sin²x = -cot x + C', size: 20, depth: 0.75 },
            { type: 'text', text: 'ζ(s) = ∑ 1 / nˢ', size: 22, depth: 0.9 },
            { type: 'text', text: 'S = πr²', size: 21, depth: 0.85 },
            { type: 'text', text: 'sin α = 1 / √(1 + cot²α)', size: 17, depth: 0.65 },
            { type: 'text', text: '∫ dx / (a² + x²) = (1/a) arctan(x/a)', size: 18, depth: 0.55 },
            { type: 'text', text: 'φ(pᵏ) = pᵏ⁻¹(p - 1)', size: 18, depth: 0.8 },
            { type: 'text', text: 'V = ⅓ πr²h', size: 20, depth: 0.7 },
            { type: 'circle', r: 28, depth: 0.9 },
            { type: 'triangle', size: 48, depth: 0.85 },
            { type: 'sine', w: 90, h: 36, depth: 0.95 },
            { type: 'parallelogram', w: 68, h: 36, depth: 0.6 }
        ];

        let particles = [];
        let W = 0, H = 0, DPR = 1;
        const isTouchTablet = (window.matchMedia && window.matchMedia('(pointer: coarse)').matches)
            || (navigator.maxTouchPoints > 1 && window.innerWidth <= 1366);
        let isScrolling = false;
        let scrollPauseTimer = 0;
        window.addEventListener('scroll', () => {
            if (!isTouchTablet && W >= 768) return;
            isScrolling = true;
            clearTimeout(scrollPauseTimer);
            scrollPauseTimer = setTimeout(() => { isScrolling = false; }, 150);
        }, { passive: true });

        function resize() {
            const isLowPerf = W < 768 || isTouchTablet;
            DPR = isLowPerf ? 1 : Math.min(window.devicePixelRatio || 1, 2);
            W = window.innerWidth;
            H = window.innerHeight;
            canvas.width = W * DPR;
            canvas.height = H * DPR;
            ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
        }

        function spawn() {
            particles = [];
            if (mode === 'constellation') {
                const isMob = W < 768;
                const count = isMob
                    ? Math.max(10, Math.min(18, Math.floor((W * H) / 60000)))
                    : (isTouchTablet
                        ? Math.max(14, Math.min(22, Math.floor((W * H) / 52000)))
                        : Math.max(24, Math.min(48, Math.floor((W * H) / 36000))));
                for (let i = 0; i < count; i++) {
                    particles.push({
                        x: Math.random() * W,
                        y: Math.random() * H,
                        vx: (Math.random() - 0.5) * 0.35,
                        vy: (Math.random() - 0.5) * 0.35,
                        r: 1.8 + Math.random() * 1.8
                    });
                }
                return;
            }
            const count = Math.max(14, Math.min(26, Math.floor(W / 65)));
            for (let i = 0; i < count; i++) {
                const tpl = items[i % items.length];
                particles.push({
                    tpl,
                    x: Math.random() * W,
                    y: Math.random() * H,
                    vx: (Math.random() - 0.5) * 0.28 * tpl.depth,
                    vy: (-0.15 - Math.random() * 0.25) * tpl.depth,
                    rot: (Math.random() - 0.5) * 0.22,
                    vrot: (Math.random() - 0.5) * 0.0008,
                    phase: Math.random() * Math.PI * 2
                });
            }
        }

        let lastDraw = 0;
        function draw(ts) {
            if (document.hidden || isScrolling) {
                rafId = requestAnimationFrame(draw);
                return;
            }
            if ((W < 768 || isTouchTablet) && ts - lastDraw < 33) {
                rafId = requestAnimationFrame(draw);
                return;
            }
            lastDraw = ts;
            ctx.clearRect(0, 0, W, H);
            const { fg, accent, soft, grid } = getThemeColors();

            if (mode === 'grid') {
                ctx.strokeStyle = grid;
                ctx.lineWidth = 1;
                const step = 48;
                ctx.beginPath();
                for (let x = 0; x < W; x += step) { ctx.moveTo(x, 0); ctx.lineTo(x, H); }
                for (let y = 0; y < H; y += step) { ctx.moveTo(0, y); ctx.lineTo(W, y); }
                ctx.stroke();

                [
                    { y: H * 0.35, amp: 46, freq: 0.006, speed: 0.0009, alpha: 0.65 },
                    { y: H * 0.62, amp: 60, freq: 0.0045, speed: -0.0007, alpha: 0.5 },
                    { y: H * 0.78, amp: 32, freq: 0.009, speed: 0.0012, alpha: 0.45 }
                ].forEach(w => {
                    ctx.save();
                    ctx.strokeStyle = accent;
                    ctx.globalAlpha = w.alpha;
                    ctx.lineWidth = 1.6;
                    ctx.beginPath();
                    for (let x = 0; x <= W; x += 6) {
                        const y = w.y + Math.sin(x * w.freq + ts * w.speed) * w.amp;
                        if (x === 0) ctx.moveTo(x, y);
                        else ctx.lineTo(x, y);
                    }
                    ctx.stroke();
                    ctx.restore();
                });
                rafId = requestAnimationFrame(draw);
                return;
            }

            if (mode === 'constellation') {
                const maxD = 155;
                for (let i = 0; i < particles.length; i++) {
                    const a = particles[i];
                    a.x += a.vx;
                    a.y += a.vy;
                    if (a.x < 0 || a.x > W) a.vx *= -1;
                    if (a.y < 0 || a.y > H) a.vy *= -1;
                    ctx.fillStyle = accent;
                    ctx.beginPath();
                    ctx.arc(a.x, a.y, a.r, 0, Math.PI * 2);
                    ctx.fill();
                    for (let j = i + 1; j < particles.length; j++) {
                        const b = particles[j];
                        const dx = a.x - b.x, dy = a.y - b.y;
                        const d = Math.hypot(dx, dy);
                        if (d < maxD) {
                            ctx.strokeStyle = soft;
                            ctx.globalAlpha = (1 - d / maxD) * 0.9;
                            ctx.lineWidth = 1.1;
                            ctx.beginPath();
                            ctx.moveTo(a.x, a.y);
                            ctx.lineTo(b.x, b.y);
                            ctx.stroke();
                        }
                    }
                    ctx.globalAlpha = 1;
                }
                rafId = requestAnimationFrame(draw);
                return;
            }

            if (mode === 'orbit') {
                const cx = W * 0.72, cy = H * 0.42;
                const radii = [90, 155, 230, 315, 410];
                ctx.save();
                radii.forEach((r, idx) => {
                    ctx.strokeStyle = grid;
                    ctx.lineWidth = 1.2;
                    ctx.beginPath();
                    ctx.arc(cx, cy, r, 0, Math.PI * 2);
                    ctx.stroke();

                    const ang = ts * (0.00025 + idx * 0.00009) * (idx % 2 === 0 ? 1 : -1) + idx * 1.1;
                    const px = cx + Math.cos(ang) * r;
                    const py = cy + Math.sin(ang) * r;
                    ctx.fillStyle = accent;
                    ctx.beginPath();
                    ctx.arc(px, py, 3.2 + (idx % 2), 0, Math.PI * 2);
                    ctx.fill();
                });
                ctx.restore();
                rafId = requestAnimationFrame(draw);
                return;
            }

            if (mode === 'dots') {
                const gap = 38;
                const cx = W * 0.5, cy = H * 0.5;
                ctx.fillStyle = fg;
                for (let x = gap / 2; x < W; x += gap) {
                    for (let y = gap / 2; y < H; y += gap) {
                        const dist = Math.hypot(x - cx, y - cy);
                        const wave = 0.5 + 0.5 * Math.sin(dist * 0.012 - ts * 0.0018);
                        ctx.globalAlpha = 0.12 + 0.42 * wave;
                        ctx.beginPath();
                        ctx.arc(x, y, 1.3 + 1.1 * wave, 0, Math.PI * 2);
                        ctx.fill();
                    }
                }
                ctx.globalAlpha = 1;
                rafId = requestAnimationFrame(draw);
                return;
            }

            if (mode === 'horizon') {
                const vx = W * 0.5, vy = H * 0.46;
                ctx.strokeStyle = grid;
                ctx.lineWidth = 1.1;
                ctx.beginPath();
                const rays = 18;
                for (let i = -rays; i <= rays; i++) {
                    ctx.moveTo(vx, vy);
                    ctx.lineTo(vx + i * (W / 14), H + 40);
                }
                ctx.stroke();

                const offset = (ts * 0.028) % 60;
                ctx.strokeStyle = soft;
                for (let k = 1; k <= 12; k++) {
                    const p = ((k * 60 + offset) / 720);
                    const y = vy + p * p * (H - vy + 60);
                    ctx.globalAlpha = 0.25 + 0.65 * p;
                    ctx.beginPath();
                    ctx.moveTo(0, y);
                    ctx.lineTo(W, y);
                    ctx.stroke();
                }
                ctx.globalAlpha = 0.55;
                ctx.strokeStyle = accent;
                ctx.lineWidth = 1.4;
                ctx.beginPath();
                ctx.moveTo(0, vy);
                ctx.lineTo(W, vy);
                ctx.stroke();
                ctx.globalAlpha = 1;
                rafId = requestAnimationFrame(draw);
                return;
            }

            // Default: 'formulas'
            for (let i = 0; i < particles.length; i++) {
                const p = particles[i];
                p.x += p.vx;
                p.y += p.vy;
                p.rot += p.vrot;
                if (p.y < -80) p.y = H + 80;
                if (p.x < -140) p.x = W + 140;
                if (p.x > W + 140) p.x = -140;

                const pulse = 0.72 + 0.28 * Math.sin(ts * 0.001 + p.phase);
                ctx.save();
                ctx.translate(p.x, p.y);
                ctx.rotate(p.rot);
                ctx.globalAlpha = pulse * p.tpl.depth;
                ctx.strokeStyle = fg;
                ctx.fillStyle = fg;
                ctx.shadowColor = accent;
                ctx.shadowBlur = p.tpl.depth > 0.8 ? 8 : 2;
                ctx.lineWidth = 1.4;

                if (p.tpl.type === 'text') {
                    ctx.font = 'italic 500 ' + p.tpl.size + 'px "JetBrains Mono", monospace';
                    ctx.fillText(p.tpl.text, 0, 0);
                } else if (p.tpl.type === 'circle') {
                    ctx.beginPath();
                    ctx.arc(0, 0, p.tpl.r, 0, Math.PI * 2);
                    ctx.moveTo(0, 0);
                    ctx.lineTo(p.tpl.r, 0);
                    ctx.stroke();
                } else if (p.tpl.type === 'triangle') {
                    const s = p.tpl.size;
                    ctx.beginPath();
                    ctx.moveTo(-s * 0.6, s * 0.4);
                    ctx.lineTo(s * 0.6, s * 0.4);
                    ctx.lineTo(s * 0.1, -s * 0.55);
                    ctx.closePath();
                    ctx.stroke();
                } else if (p.tpl.type === 'sine') {
                    ctx.beginPath();
                    ctx.moveTo(-p.tpl.w / 2, 0);
                    ctx.lineTo(p.tpl.w / 2, 0);
                    ctx.moveTo(0, p.tpl.h / 2);
                    ctx.lineTo(0, -p.tpl.h / 2);
                    ctx.stroke();
                    ctx.beginPath();
                    for (let x = -p.tpl.w / 2; x <= p.tpl.w / 2; x += 4) {
                        const y = -Math.sin((x / p.tpl.w) * Math.PI * 2) * (p.tpl.h * 0.38);
                        if (x === -p.tpl.w / 2) ctx.moveTo(x, y);
                        else ctx.lineTo(x, y);
                    }
                    ctx.stroke();
                } else if (p.tpl.type === 'parallelogram') {
                    const pw = p.tpl.w, ph = p.tpl.h;
                    ctx.beginPath();
                    ctx.moveTo(-pw * 0.4, ph * 0.4);
                    ctx.lineTo(pw * 0.35, ph * 0.4);
                    ctx.lineTo(pw * 0.5, -ph * 0.4);
                    ctx.lineTo(-pw * 0.25, -ph * 0.4);
                    ctx.closePath();
                    ctx.stroke();
                }
                ctx.restore();
            }
            rafId = requestAnimationFrame(draw);
        }

        resizeHandler = () => { resize(); spawn(); };
        resize();
        spawn();
        window.addEventListener('resize', resizeHandler);
        rafId = requestAnimationFrame(draw);
    }

    window.setSmpMathBg = function (enabled, style) {
        if (style) localStorage.setItem('smp-math-bg-style', style);
        let curStyle = localStorage.getItem('smp-math-bg-style') || 'constellation';
        if (curStyle === 'vortex') {
            curStyle = 'constellation';
            localStorage.setItem('smp-math-bg-style', curStyle);
        }
        localStorage.setItem('smp-math-bg', enabled ? 'true' : 'false');
        if (!enabled) stopMathBg();
        else startCanvasBg(curStyle);
    };

    function initMathBgFromStorage() {
        const stored = localStorage.getItem('smp-math-bg');
        const isEnabled = stored === null ? true : stored === 'true';
        if (isEnabled && !document.getElementById('math-bg-canvas')) {
            let curStyle = localStorage.getItem('smp-math-bg-style') || 'constellation';
            if (curStyle === 'vortex') curStyle = 'constellation';
            startCanvasBg(curStyle);
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initMathBgFromStorage);
    } else {
        initMathBgFromStorage();
    }
})();

/* === APP SHELL SOFT NAVIGATION (ZERO-RELOAD TOPBAR, SIDEBAR, PILL NAV & CANVAS) === */
(function () {
    const SOFT_NAV_ROUTES = [
        '/', '/index.html', '/home.html',
        '/pages/toanhoc.html', '/pages/forum.html',
        '/pages/roadmap.html', '/pages/roadmap-to-hop.html', '/pages/roadmap-chuyen-toan.html',
        '/pages/profile.html', '/pages/khampha.html', '/pages/nonmath.html',
        '/pages/vetoi.html', '/pages/saved.html', '/pages/notifications.html'
    ];

    const CORE_SCRIPTS_SKIP = [
        'layout.js', 'shared.js', 'sidebar-data.js', 'auth.js',
        'notifications.js', 'post-layout.js', 'mathjax', 'tex-mml-chtml'
    ];

    const SCRIPT_REINIT_MAP = {
        'forum.js': 'smpInitForum',
        'profile.js': 'smpInitProfile',
        'saved.js': 'smpInitSaved',
        'mailbox.js': 'smpInitMailbox'
    };

    const htmlCache = new Map();
    const loadedScriptNames = new Set();
    let initialStylesTagged = false;
    let navSeq = 0;

    function normPath(pathname) {
        let p = (pathname || '/').toLowerCase();
        if (p.startsWith('/smp/')) p = p.slice(4);
        if (p === '') p = '/';
        return p;
    }

    function canSoftNav(rawUrl) {
        try {
            if (!document.querySelector('main') || !document.querySelector('.topbar')) return false;
            if (document.body.classList.contains('is-article-page') || document.body.classList.contains('focus-mode')) return false;
            const u = new URL(rawUrl, window.location.href);
            if (u.origin !== window.location.origin) return false;
            const p = normPath(u.pathname);
            return SOFT_NAV_ROUTES.includes(p);
        } catch (e) {
            return false;
        }
    }

    function recordInitialLoadedScripts() {
        document.querySelectorAll('script[src]').forEach(s => {
            const name = (s.getAttribute('src') || '').split('?')[0].split('/').pop().toLowerCase();
            if (name) loadedScriptNames.add(name);
        });
    }

    function tagInitialPageStyles() {
        if (initialStylesTagged) return;
        initialStylesTagged = true;
        document.head.querySelectorAll('style').forEach(st => {
            if (st.id) return;
            const txt = st.textContent || '';
            if (
                txt.includes('topbar') ||
                txt.includes('sidebar') ||
                txt.includes('mobile-bottom-nav') ||
                txt.includes('smp-math-bg') ||
                txt.includes('auth-modal') ||
                txt.includes('MJX-') ||
                txt.includes('smp-')
            ) return;
            st.setAttribute('data-pjax-style', '1');
        });
    }

    function syncTopbarAndNavActive(urlObj) {
        const curPath = normPath(urlObj.pathname);
        document.querySelectorAll('.topbar-nav .topbar-nav-btn').forEach(btn => {
            const href = (btn.getAttribute('href') || '').toLowerCase();
            let isAct = false;
            if (href.includes('khampha.html') && curPath.includes('khampha.html')) isAct = true;
            else if (href.includes('toanhoc.html') && curPath.includes('toanhoc.html')) isAct = true;
            else if (href.includes('home.html') && (curPath.endsWith('home.html') || curPath === '/' || curPath.endsWith('/index.html'))) isAct = true;
            else if (href.includes('nonmath.html') && curPath.includes('nonmath.html')) isAct = true;
            else if (href.includes('roadmap.html') && curPath.includes('roadmap')) isAct = true;
            else if (href.includes('profile.html') && curPath.includes('profile.html')) isAct = true;
            btn.classList.toggle('active', isAct);
        });
        const topbarForumBtn = document.getElementById('topbar-forum-btn');
        if (topbarForumBtn) topbarForumBtn.classList.toggle('active', curPath.includes('forum.html'));
        if (window._smpMoveNavPill) window._smpMoveNavPill(curPath);
    }

    function getSkeletonEl() {
        let skel = document.getElementById('smp-nav-skeleton');
        if (!skel) {
            skel = document.createElement('div');
            skel.id = 'smp-nav-skeleton';
            skel.setAttribute('aria-hidden', 'true');
            skel.innerHTML = [1, 2, 3].map(() => `
                <div class="smp-skel-card">
                    <div class="smp-skel-line short"></div>
                    <div class="smp-skel-line title"></div>
                    <div class="smp-skel-line med"></div>
                    <div class="smp-skel-line"></div>
                </div>
            `).join('');
            document.body.appendChild(skel);
        }
        return skel;
    }

    function prefetchPage(rawUrl) {
        if (!canSoftNav(rawUrl)) return null;
        const u = new URL(rawUrl, window.location.href);
        const key = u.pathname + u.search;
        if (htmlCache.has(key)) return htmlCache.get(key);
        const p = fetch(u.href, { credentials: 'same-origin' })
            .then(r => {
                if (!r.ok) throw new Error('HTTP ' + r.status);
                return r.text();
            })
            .catch(err => {
                htmlCache.delete(key);
                throw err;
            });
        htmlCache.set(key, p);
        return p;
    }

    function ensureStylesheets(newDoc) {
        const isGlobalSheet = (href) => {
            const l = (href || '').toLowerCase();
            return l.includes('shared.css') || l.includes('fonts.googleapis.com');
        };
        const targetBases = new Set(
            Array.from(newDoc.head.querySelectorAll('link[rel="stylesheet"]'))
                .map(l => (l.getAttribute('href') || '').split('?')[0].toLowerCase())
                .filter(Boolean)
        );
        // Disable page-specific stylesheets from previous page to prevent !important CSS leaks
        document.head.querySelectorAll('link[rel="stylesheet"]').forEach(link => {
            const href = link.getAttribute('href') || '';
            if (!href || isGlobalSheet(href)) return;
            const base = href.split('?')[0].toLowerCase();
            link.disabled = !targetBases.has(base);
        });
        const existingMap = new Map();
        document.head.querySelectorAll('link[rel="stylesheet"]').forEach(l => {
            const base = (l.getAttribute('href') || '').split('?')[0].toLowerCase();
            if (base) existingMap.set(base, l);
        });
        const waits = [];
        newDoc.head.querySelectorAll('link[rel="stylesheet"]').forEach(link => {
            const href = link.getAttribute('href');
            if (!href) return;
            const base = href.split('?')[0].toLowerCase();
            if (existingMap.has(base)) {
                existingMap.get(base).disabled = false;
                return;
            }
            const el = document.createElement('link');
            el.rel = 'stylesheet';
            el.href = href;
            waits.push(new Promise(resolve => {
                el.onload = resolve;
                el.onerror = resolve;
                setTimeout(resolve, 350);
            }));
            document.head.appendChild(el);
            existingMap.set(base, el);
        });
        return Promise.all(waits);
    }

    function swapInlineStyles(newDoc) {
        tagInitialPageStyles();
        document.head.querySelectorAll('style[data-pjax-style="1"]').forEach(s => s.remove());
        newDoc.head.querySelectorAll('style').forEach(st => {
            const txt = st.textContent || '';
            if (txt.includes('#smp-splash-screen')) return;
            const clone = document.createElement('style');
            clone.setAttribute('data-pjax-style', '1');
            clone.textContent = txt;
            document.head.appendChild(clone);
        });
    }

    function loadExternalScript(src) {
        return new Promise(resolve => {
            const s = document.createElement('script');
            s.src = src;
            s.onload = resolve;
            s.onerror = resolve;
            document.body.appendChild(s);
        });
    }

    async function runPageScripts(newDoc) {
        const scripts = Array.from(newDoc.querySelectorAll('script'));
        const pendingDomReady = [];
        const origAdd = document.addEventListener.bind(document);
        document.addEventListener = function (type, listener, options) {
            if (type === 'DOMContentLoaded' && typeof listener === 'function') {
                pendingDomReady.push(listener);
                return;
            }
            return origAdd(type, listener, options);
        };

        try {
            for (const s of scripts) {
                const src = s.getAttribute('src');
                if (src) {
                    const lower = src.toLowerCase();
                    if (CORE_SCRIPTS_SKIP.some(skip => lower.includes(skip))) continue;
                    const fileName = lower.split('?')[0].split('/').pop();
                    if (loadedScriptNames.has(fileName)) {
                        const reinitFn = SCRIPT_REINIT_MAP[fileName];
                        if (reinitFn && typeof window[reinitFn] === 'function') {
                            try { window[reinitFn](); } catch (e) { console.warn('SoftNav reinit error:', reinitFn, e); }
                        }
                    } else {
                        loadedScriptNames.add(fileName);
                        await loadExternalScript(src);
                    }
                } else {
                    const code = (s.textContent || '').trim();
                    if (!code) continue;
                    // Skip head theme/MathJax config and splash screen scripts
                    if (code.includes('smp-splash-screen') || code.includes('window.MathJax =') || code.includes('smp-sidebar-collapsed')) continue;
                    try {
                        // Execute in global scope so onclick handlers defined by the page remain accessible
                        (0, eval)(code);
                    } catch (e) {
                        console.warn('SoftNav inline script warning:', e);
                    }
                }
            }
        } finally {
            document.addEventListener = origAdd;
        }

        for (const fn of pendingDomReady) {
            try { fn(); } catch (e) { console.warn('SoftNav DOMContentLoaded hook error:', e); }
        }
    }

    async function smpNavigate(rawUrl, opts) {
        opts = opts || {};
        if (!canSoftNav(rawUrl)) {
            window.location.href = rawUrl;
            return;
        }

        const u = new URL(rawUrl, window.location.href);
        const curKey = window.location.pathname + window.location.search;
        const nextKey = u.pathname + u.search;
        if (!opts.fromPopState && curKey === nextKey && !u.hash) {
            window.scrollTo({ top: 0, behavior: 'smooth' });
            return;
        }

        const mySeq = ++navSeq;
        recordInitialLoadedScripts();
        syncTopbarAndNavActive(u);

        // Close open popovers/drawers cleanly without touching topbar
        const notifDrop = document.getElementById('notif-dropdown');
        if (notifDrop) notifDrop.style.display = 'none';
        document.querySelectorAll('.search-wrapper.mobile-active').forEach(el => el.classList.remove('mobile-active'));

        // Show skeleton only if fetch takes > 55ms (cached swaps are instantaneous!)
        const skel = getSkeletonEl();
        let skelTimer = setTimeout(() => {
            if (mySeq === navSeq) skel.classList.add('show');
        }, 55);

        try {
            const html = await prefetchPage(u.href);
            if (mySeq !== navSeq) return;

            const parser = new DOMParser();
            const newDoc = parser.parseFromString(html, 'text/html');
            const newMain = newDoc.querySelector('main');
            const curMain = document.querySelector('main');
            if (!newMain || !curMain) {
                window.location.href = u.href;
                return;
            }

            await ensureStylesheets(newDoc);
            if (mySeq !== navSeq) return;

            swapInlineStyles(newDoc);

            // Update URL & title BEFORE running page scripts so URLSearchParams / location.pathname are accurate
            document.title = newDoc.title || document.title;
            if (!opts.fromPopState) {
                history.pushState({ smpPjax: true, url: u.href }, '', u.href);
            }

            // Swap ONLY <main> content — .topbar, #main-sidebar, .mobile-bottom-nav & canvas stay 100% mounted!
            curMain.className = newMain.className;
            curMain.innerHTML = newMain.innerHTML;

            // Remove any stray page-specific modals left on <body> (including ones from initial hard load)
            document.querySelectorAll('[data-pjax-extra="1"], .history-modal-overlay, #edit-reply-modal, #history-modal, #streak-guide-modal, #admin-inspector-modal').forEach(el => el.remove());
            Array.from(newDoc.body.children).forEach(child => {
                if (child.tagName !== 'DIV') return;
                const cid = child.id || '';
                if (cid === 'sidebar-placeholder' || cid === 'smp-splash-screen' || cid === 'main-sidebar' || child.classList.contains('main-wrapper')) return;
                if (cid && document.getElementById(cid)) return;
                const clone = child.cloneNode(true);
                clone.setAttribute('data-pjax-extra', '1');
                document.body.appendChild(clone);
            });

            // Re-hydrate left sub-sidebar (#left-sidebar-placeholder) & Home Manim logo (#smp-logo-canvas)
            const newLeftTags = curMain.querySelector('#left-sidebar-placeholder');
            if (newLeftTags && window._smpLeftTagsHtml) {
                newLeftTags.outerHTML = window._smpLeftTagsHtml;
            }
            if (curMain.querySelector('#smp-logo-canvas') && typeof window.runManimLogic === 'function') {
                window.runManimLogic();
            }

            // Ensure topbar & pill nav are visible at top of new page
            const tb = document.querySelector('.topbar');
            const bn = document.querySelector('.mobile-bottom-nav');
            if (tb) tb.classList.remove('topbar-hidden');
            if (bn) bn.classList.remove('bottom-nav-hidden');
            window.scrollTo(0, 0);

            await runPageScripts(newDoc);

            if (typeof window.smpRefreshShared === 'function') {
                window.smpRefreshShared();
            }
            if (window.MathJax && typeof window.MathJax.typesetPromise === 'function') {
                window.MathJax.typesetPromise([curMain]).catch(() => {});
            }
        } catch (err) {
            console.warn('SoftNav fallback to full reload:', err);
            window.location.href = u.href;
            return;
        } finally {
            clearTimeout(skelTimer);
            if (mySeq === navSeq) {
                skel.classList.remove('show');
            }
        }
    }

    // Intercept eligible same-origin clicks across topbar, sidebar, and main content
    document.addEventListener('click', (e) => {
        if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        const a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
        if (!a) return;
        if (a.target === '_blank' || a.hasAttribute('download') || a.hasAttribute('data-no-pjax')) return;
        const href = a.getAttribute('href');
        if (!href || href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:') || href.startsWith('javascript:')) return;
        // Respect auth modal guard on profile links when logged out
        if (href.toLowerCase().includes('profile.html') && !localStorage.getItem('smp_access_token')) return;
        if (!canSoftNav(href)) return;
        e.preventDefault();
        smpNavigate(href);
    });

    // Warm prefetch on hover / touchstart for instant <16ms swaps
    const warmPrefetch = (e) => {
        const a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
        if (!a || a.target === '_blank' || a.hasAttribute('data-no-pjax')) return;
        const href = a.getAttribute('href');
        if (href && canSoftNav(href)) prefetchPage(href);
    };
    document.addEventListener('pointerenter', warmPrefetch, true);
    document.addEventListener('touchstart', warmPrefetch, { passive: true, capture: true });

    // Handle Browser Back / Forward seamlessly
    window.addEventListener('popstate', () => {
        if (canSoftNav(window.location.href)) {
            smpNavigate(window.location.href, { fromPopState: true });
        } else {
            window.location.reload();
        }
    });

    window.smpCanSoftNav = canSoftNav;
    window.smpPrefetchPage = prefetchPage;
    window.smpNavigate = smpNavigate;
})();
