/**
 * ==============================================================================
 * SMP - LaTeX Quick Viewer Web Controller (v2.0)
 * Secret of Mathematical Principles
 * ==============================================================================
 */

(function () {
    'use strict';

    let wasmNormalize = null;
    let currentLatex = '';

    const SAMPLE_COMMENT =
        "Còn bài 4 chưa có lời giải mình đóng góp:\n" +
        "Ta có MN/(2EF) = MN/AB = NC/AC = CD/(CD+AD) = CD/(CD+EF) => ĐPCM.\n" +
        "Và theo định lý Menelaus thì QM/QC = FN/FC = ME/MC = PN/PC.\n" +
        "Nên MN/PQ = CM/CQ = (CQ-QM)/CQ = (FC-FN)/FC\n" +
        "Và MN/EF = CN/FC = (FC+FN)/FC\n" +
        "Nên MN/PQ + MN/EF = 2. Vậy CD = PQ";

    // Nạp bất đồng bộ Rust/WASM v2.0 (nếu trình duyệt hỗ trợ ES module)
    (async function initWasmEngine() {
        try {
            const mod = await import('/tools/latex-quick-viewer/extension/wasm/smp_math_engine.js');
            await mod.default('/tools/latex-quick-viewer/extension/wasm/smp_math_engine_bg.wasm');
            wasmNormalize = mod.normalizeMathText;
            const inputEl = document.getElementById('lqv-input');
            if (inputEl && inputEl.value.trim()) renderLiveTranslation();
        } catch (_) {
            // Fallback sang SMPNormalizer JS
        }
    })();

    /**
     * Chuyển giữa 2 nhánh chính: Dịch bình luận | Tải xuống
     */
    window.switchMainTab = function (tabId) {
        const tabs = document.querySelectorAll('.lqv-main-tab');
        const panels = document.querySelectorAll('.lqv-main-panel');
        tabs.forEach((tab) => {
            const active = tab.getAttribute('data-tab') === tabId;
            tab.classList.toggle('active', active);
            tab.setAttribute('aria-selected', active ? 'true' : 'false');
        });
        panels.forEach((panel) => {
            panel.classList.toggle('active', panel.id === 'lqv-panel-' + tabId);
        });
    };

    function renderLiveTranslation() {
        const inputEl = document.getElementById('lqv-input');
        const previewEl = document.getElementById('lqv-preview');
        if (!inputEl || !previewEl) return;

        const raw = inputEl.value;
        if (!raw.trim()) {
            currentLatex = '';
            previewEl.innerHTML = '<span class="lqv-placeholder">Kết quả biên dịch KaTeX sẽ hiển thị ngay tại đây...</span>';
            return;
        }

        let clean = raw;
        if (wasmNormalize) {
            try {
                const r = wasmNormalize(raw);
                if (r && typeof r.cleanLatex === 'string') clean = r.cleanLatex;
            } catch (_) {}
        } else if (window.SMPNormalizer && typeof window.SMPNormalizer.normalizeMathText === 'function') {
            const r = window.SMPNormalizer.normalizeMathText(raw);
            if (r && typeof r.cleanLatex === 'string') clean = r.cleanLatex;
        }

        currentLatex = clean;
        previewEl.textContent = clean;

        if (typeof window.renderMathInElement === 'function') {
            window.renderMathInElement(previewEl, {
                delimiters: [
                    { left: '$$', right: '$$', display: true },
                    { left: '$', right: '$', display: false },
                    { left: '\\(', right: '\\)', display: false },
                    { left: '\\[', right: '\\]', display: true }
                ],
                throwOnError: false
            });
        }
    }

    window.loadSampleComment = function () {
        const inputEl = document.getElementById('lqv-input');
        if (!inputEl) return;
        inputEl.value = SAMPLE_COMMENT;
        renderLiveTranslation();
    };

    window.clearTranslator = function () {
        const inputEl = document.getElementById('lqv-input');
        if (!inputEl) return;
        inputEl.value = '';
        renderLiveTranslation();
        inputEl.focus();
    };

    window.copyTranslatedLatex = function () {
        if (!currentLatex) return;
        const btn = document.getElementById('lqv-copy-btn');
        navigator.clipboard.writeText(currentLatex).then(() => {
            if (!btn) return;
            const old = btn.textContent;
            btn.textContent = 'Đã chép';
            setTimeout(() => { btn.textContent = old; }, 1600);
        });
    };

    /**
     * Chuyển đổi tab trong khu vực Showcase Ví dụ (trong nhánh Tải xuống)
     */
    window.switchShowcaseTab = function (index) {
        const tabs = document.querySelectorAll('.showcase-tab');
        const panels = document.querySelectorAll('.showcase-panel');
        tabs.forEach((tab, i) => tab.classList.toggle('active', i === index));
        panels.forEach((panel, i) => panel.classList.toggle('active', i === index));
    };

    window.openGuideModal = function () {
        const modal = document.getElementById('guide-modal');
        if (modal) {
            modal.classList.add('active');
            document.body.style.overflow = 'hidden';
        }
    };

    window.closeGuideModal = function () {
        const modal = document.getElementById('guide-modal');
        if (modal) {
            modal.classList.remove('active');
            document.body.style.overflow = '';
        }
    };

    window.openLightbox = function (src) {
        const lightbox = document.getElementById('lightbox-modal');
        const lightboxImg = document.getElementById('lightbox-img');
        if (lightbox && lightboxImg && src) {
            lightboxImg.src = src;
            lightbox.classList.add('active');
            document.body.style.overflow = 'hidden';
        }
    };

    window.closeLightbox = function () {
        const lightbox = document.getElementById('lightbox-modal');
        if (lightbox) {
            lightbox.classList.remove('active');
            document.body.style.overflow = '';
        }
    };

    document.addEventListener('DOMContentLoaded', function () {
        const inputEl = document.getElementById('lqv-input');
        if (inputEl) {
            let t = null;
            inputEl.addEventListener('input', function () {
                clearTimeout(t);
                t = setTimeout(renderLiveTranslation, 40);
            });
        }
    });

    document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') {
            closeGuideModal();
            closeLightbox();
        }
    });

    const guideModalBackdrop = document.getElementById('guide-modal');
    if (guideModalBackdrop) {
        guideModalBackdrop.addEventListener('click', function (e) {
            if (e.target === guideModalBackdrop) closeGuideModal();
        });
    }
})();
