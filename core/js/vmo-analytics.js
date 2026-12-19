/**
 * SMP VMO Analytics Dashboard Renderer (2011 - 2026) — V7
 * Reads /core/data/vmo-analytics.json and renders:
 *  - 4 KPI Stat Cards (TB KK, TB Ba, TB Nhì, TB Nhất)
 *  - Multi-line Cutoff Chart (Chart.js v4)
 *  - Placeholder for Subject Breakdown / Heatmap (auto-enabled once problems are tagged)
 */
(function () {
    'use strict';

    let cutoffChart = null;
    let cachedData = null;

    function getPalette() {
        const html = document.documentElement;
        const body = document.body;
        const isDark = html.classList.contains('dark-mode') || body.classList.contains('dark-mode');
        const isParchment = html.classList.contains('parchment-mode') || body.classList.contains('parchment-mode');

        if (isDark) {
            return {
                text: '#eef2f7',
                muted: '#9aa7b8',
                grid: 'rgba(255,255,255,0.08)',
                first: '#fbbf24',
                tst: '#4de8d0',
                second: '#60a5fa',
                third: '#a78bfa',
                kk: '#94a3b8',
            };
        }
        if (isParchment) {
            return {
                text: '#2c1e16',
                muted: '#6e5849',
                grid: 'rgba(139,58,58,0.12)',
                first: '#9b2c2c',
                tst: '#0f766e',
                second: '#1d4ed8',
                third: '#6d28d9',
                kk: '#78716c',
            };
        }
        return {
            text: '#1f2937',
            muted: '#6b7280',
            grid: 'rgba(0,0,0,0.08)',
            first: '#d97706',
            tst: '#0284c7',
            second: '#2563eb',
            third: '#7c3aed',
            kk: '#64748b',
        };
    }

    function fmt(val) {
        return val != null ? Number(val).toFixed(2) : '—';
    }

    function renderKPIs(container, data) {
        const s = data.summary || {};
        container.innerHTML = `
            <div class="vmo-section-title">Điểm chuẩn trung bình VMO (2011 – 2026)</div>
            <div class="vmo-kpi-grid">
                <div class="vmo-kpi-card">
                    <span class="vmo-kpi-label">Khuyến khích</span>
                    <span class="vmo-kpi-value">${fmt(s.avgKK)}</span>
                    <span class="vmo-kpi-hint">Thang 40 điểm</span>
                </div>
                <div class="vmo-kpi-card">
                    <span class="vmo-kpi-label">Giải Ba</span>
                    <span class="vmo-kpi-value">${fmt(s.avgThird)}</span>
                    <span class="vmo-kpi-hint">Thang 40 điểm</span>
                </div>
                <div class="vmo-kpi-card">
                    <span class="vmo-kpi-label">Giải Nhì</span>
                    <span class="vmo-kpi-value accent">${fmt(s.avgSecond)}</span>
                    <span class="vmo-kpi-hint">Thang 40 điểm</span>
                </div>
                <div class="vmo-kpi-card">
                    <span class="vmo-kpi-label">Giải Nhất</span>
                    <span class="vmo-kpi-value gold">${fmt(s.avgFirst)}</span>
                    <span class="vmo-kpi-hint">Thang 40 điểm</span>
                </div>
            </div>
        `;
    }

    function renderCutoffChart(canvas, data) {
        if (!window.Chart || !canvas) return;
        const p = getPalette();
        const labels = data.cutoffs.map(c => String(c.year));

        if (cutoffChart) {
            cutoffChart.destroy();
            cutoffChart = null;
        }

        const fontFamily = getComputedStyle(document.body).fontFamily || 'serif';

        cutoffChart = new window.Chart(canvas.getContext('2d'), {
            type: 'line',
            data: {
                labels: labels,
                datasets: [
                    {
                        label: 'Giải Nhất',
                        data: data.cutoffs.map(c => c.first),
                        borderColor: p.first,
                        backgroundColor: p.first,
                        borderWidth: 2.2,
                        tension: 0.22,
                        pointRadius: 3.5,
                        pointHoverRadius: 5.5,
                    },
                    {
                        label: 'Mốc TST (V2)',
                        data: data.cutoffs.map(c => c.tst),
                        borderColor: p.tst,
                        backgroundColor: p.tst,
                        borderWidth: 2,
                        borderDash: [5, 4],
                        tension: 0.22,
                        pointRadius: 3.5,
                        pointHoverRadius: 5.5,
                    },
                    {
                        label: 'Giải Nhì',
                        data: data.cutoffs.map(c => c.second),
                        borderColor: p.second,
                        backgroundColor: p.second,
                        borderWidth: 1.8,
                        tension: 0.22,
                        pointRadius: 3,
                    },
                    {
                        label: 'Giải Ba',
                        data: data.cutoffs.map(c => c.third),
                        borderColor: p.third,
                        backgroundColor: p.third,
                        borderWidth: 1.8,
                        tension: 0.22,
                        pointRadius: 3,
                    },
                    {
                        label: 'Khuyến khích',
                        data: data.cutoffs.map(c => c.kk),
                        borderColor: p.kk,
                        backgroundColor: p.kk,
                        borderWidth: 1.6,
                        tension: 0.22,
                        pointRadius: 2.5,
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                interaction: { mode: 'index', intersect: false },
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: { color: p.text, boxWidth: 12, font: { family: fontFamily, size: 12, weight: '400' } }
                    },
                    tooltip: {
                        titleFont: { family: fontFamily, weight: '400' },
                        bodyFont: { family: fontFamily, weight: '400' },
                        callbacks: {
                            label: function (ctx) {
                                return ctx.raw == null
                                    ? `${ctx.dataset.label}: —`
                                    : `${ctx.dataset.label}: ${ctx.raw} / 40`;
                            }
                        }
                    }
                },
                scales: {
                    x: {
                        ticks: { color: p.muted, font: { family: fontFamily, size: 12 } },
                        grid: { color: p.grid }
                    },
                    y: {
                        min: 0,
                        max: 40,
                        ticks: { color: p.muted, font: { family: fontFamily, size: 12 }, stepSize: 5 },
                        grid: { color: p.grid }
                    }
                }
            }
        });
    }

    function mount(data) {
        const root = document.getElementById('vmo-analytics-root');
        if (!root) return false;

        root.className = 'vmo-analytics';
        root.innerHTML = `
            <div id="vmo-kpi-box"></div>
            <div class="vmo-chart-card">
                <div class="vmo-chart-head">
                    <h3 class="vmo-chart-title">Biến động Điểm chuẩn VMO &amp; Mốc TST (2011 – 2026)</h3>
                    <span class="vmo-chart-note">Bấm vào nhãn chú thích bên dưới để ẩn/hiện từng đường giải</span>
                </div>
                <div class="vmo-canvas-wrap">
                    <canvas id="vmo-cutoff-canvas"></canvas>
                </div>
            </div>
            <div class="vmo-chart-card">
                <div class="vmo-chart-head">
                    <h3 class="vmo-chart-title">Cơ cấu Phân môn &amp; Ma trận Xu hướng Chuyên đề (Heatmap)</h3>
                    <span class="vmo-chart-note">${data.summary.taggedProblems || 0}/${data.summary.totalProblems || 111} bài đã gán nhãn</span>
                </div>
                <div class="vmo-placeholder">
                    Đang hoàn thiện gán nhãn chuyên đề từ đội ngũ SMP. Biểu đồ 100% Stacked Bar và Heatmap sẽ tự động hiển thị ngay khi cập nhật dữ liệu.
                </div>
            </div>
        `;

        renderKPIs(document.getElementById('vmo-kpi-box'), data);
        renderCutoffChart(document.getElementById('vmo-cutoff-canvas'), data);
        return true;
    }

    function observeTheme() {
        const obs = new MutationObserver(() => {
            if (cachedData) {
                const canvas = document.getElementById('vmo-cutoff-canvas');
                if (canvas) renderCutoffChart(canvas, cachedData);
            }
        });
        obs.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
        if (document.body) {
            obs.observe(document.body, { attributes: true, attributeFilter: ['class'] });
        }
    }

    function boot() {
        fetch('/core/data/vmo-analytics.json')
            .then(r => (r.ok ? r.json() : null))
            .then(data => {
                if (!data) return;
                cachedData = data;
                if (mount(data)) {
                    observeTheme();
                } else {
                    const waiter = new MutationObserver(() => {
                        if (mount(data)) {
                            waiter.disconnect();
                            observeTheme();
                        }
                    });
                    waiter.observe(document.body || document.documentElement, { childList: true, subtree: true });
                    setTimeout(() => waiter.disconnect(), 10000);
                }
            })
            .catch(err => console.warn('VMO Analytics load error:', err));
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', boot);
    } else {
        boot();
    }
})();
