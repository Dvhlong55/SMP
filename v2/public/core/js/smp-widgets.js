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
        const dismissed = localStorage.getItem('smp_app_installed_dismissed') === '1';
        const show = window.innerWidth <= 768 && !isStandalone() && !dismissed;
        btn.style.setProperty('display', show ? 'inline-flex' : 'none', 'important');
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
                    <div style="margin-top: 14px; padding-top: 12px; border-top: 1px dashed var(--border-light); text-align: center;">
                        <button type="button" id="smp-inst-dismiss-btn" style="background: transparent; border: none; color: var(--text-muted); font-family: 'JetBrains Mono', monospace; font-size: 0.78rem; cursor: pointer; text-decoration: underline;">
                            Tôi đã tải ứng dụng (ẩn nút này vĩnh viễn)
                        </button>
                    </div>
                </div>
            `;
            document.body.appendChild(modal);

            modal.querySelector('#smp-inst-dismiss-btn')?.addEventListener('click', () => {
                localStorage.setItem('smp_app_installed_dismissed', '1');
                modal.classList.remove('show');
                syncButton();
            });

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
    document.addEventListener('astro:page-load', () => setTimeout(syncButton, 100));
})();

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
