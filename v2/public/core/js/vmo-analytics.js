/**
 * SMP VMO Analytics Dashboard Renderer (2011 - 2026) — V7
 * Reads /core/data/vmo-analytics.json and renders:
 *  - 4 KPI Stat Cards (TB KK, TB Ba, TB Nhì, TB Nhất)
 *  - Multi-line Cutoff Chart (Chart.js v4)
 *  - 100% Stacked Bar Chart (Subject distribution by year)
 *  - Interactive Heatmap (23 sub-topics x 16 years)
 */
(function () {
    'use strict';

    let cutoffChart = null;
    let subjectChart = null;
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
                subjects: {
                    'Hình học': '#60a5fa',
                    'Số học': '#fbbf24',
                    'Tổ hợp': '#34d399',
                    'Đại số': '#a78bfa',
                    'Giải tích': '#f472b6',
                    'Toán thực tế': '#f97316'
                }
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
                subjects: {
                    'Hình học': '#1d4ed8',
                    'Số học': '#b45309',
                    'Tổ hợp': '#047857',
                    'Đại số': '#6d28d9',
                    'Giải tích': '#be123c',
                    'Toán thực tế': '#c2410c'
                }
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
            subjects: {
                'Hình học': '#2563eb',
                'Số học': '#d97706',
                'Tổ hợp': '#059669',
                'Đại số': '#7c3aed',
                'Giải tích': '#e11d48',
                'Toán thực tế': '#ea580c'
            }
        };
    }

    function fmt(val) {
        return val != null ? Number(val).toFixed(2) : '—';
    }

    function esc(s) {
        return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
        });
    }

    function renderKPIs(container, data) {
        const s = data.summary || {};
        container.innerHTML = `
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
        const fontFamily = getComputedStyle(document.body).fontFamily || 'serif';

        if (cutoffChart) { cutoffChart.destroy(); cutoffChart = null; }

        cutoffChart = new window.Chart(canvas.getContext('2d'), {
            type: 'line',
            data: {
                labels: labels,
                datasets: [
                    { label: 'Giải Nhất', data: data.cutoffs.map(c => c.first), borderColor: p.first, backgroundColor: p.first, borderWidth: 2.2, tension: 0.22, pointRadius: 3.5, pointHoverRadius: 5.5 },
                    { label: 'Mốc TST (V2)', data: data.cutoffs.map(c => c.tst), borderColor: p.tst, backgroundColor: p.tst, borderWidth: 2, borderDash: [5, 4], tension: 0.22, pointRadius: 3.5, pointHoverRadius: 5.5 },
                    { label: 'Giải Nhì', data: data.cutoffs.map(c => c.second), borderColor: p.second, backgroundColor: p.second, borderWidth: 1.8, tension: 0.22, pointRadius: 3 },
                    { label: 'Giải Ba', data: data.cutoffs.map(c => c.third), borderColor: p.third, backgroundColor: p.third, borderWidth: 1.8, tension: 0.22, pointRadius: 3 },
                    { label: 'Khuyến khích', data: data.cutoffs.map(c => c.kk), borderColor: p.kk, backgroundColor: p.kk, borderWidth: 1.6, tension: 0.22, pointRadius: 2.5 }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                interaction: { mode: 'index', intersect: false },
                plugins: {
                    legend: { position: 'bottom', labels: { color: p.text, boxWidth: 12, font: { family: fontFamily, size: 12, weight: '400' } } },
                    tooltip: {
                        titleFont: { family: fontFamily, weight: '400' },
                        bodyFont: { family: fontFamily, weight: '400' },
                        callbacks: {
                            label: ctx => ctx.raw == null ? `${ctx.dataset.label}: —` : `${ctx.dataset.label}: ${ctx.raw} / 40`
                        }
                    }
                },
                scales: {
                    x: { ticks: { color: p.muted, font: { family: fontFamily, size: 12 } }, grid: { color: p.grid } },
                    y: { min: 0, max: 40, ticks: { color: p.muted, font: { family: fontFamily, size: 12 }, stepSize: 5 }, grid: { color: p.grid } }
                }
            }
        });
    }

    function renderSubjectChart(canvas, data) {
        if (!window.Chart || !canvas || !data.problems || !data.problems.length) return;
        const p = getPalette();
        const fontFamily = getComputedStyle(document.body).fontFamily || 'serif';
        const years = data.cutoffs.map(c => c.year);
        const subjects = data.subjects || [];

        const datasets = subjects.map(subj => {
            const values = years.map(y => {
                const yearProbs = data.problems.filter(pr => pr.year === y);
                const totalPts = yearProbs.reduce((acc, pr) => acc + (pr.points || 0), 0) || 40;
                const subjPts = yearProbs.filter(pr => pr.subject === subj).reduce((acc, pr) => acc + (pr.points || 0), 0);
                return Number(((subjPts / totalPts) * 100).toFixed(1));
            });
            return {
                label: subj,
                data: values,
                backgroundColor: p.subjects[subj] || '#94a3b8',
                borderWidth: 0
            };
        });

        if (subjectChart) { subjectChart.destroy(); subjectChart = null; }

        subjectChart = new window.Chart(canvas.getContext('2d'), {
            type: 'bar',
            data: { labels: years.map(String), datasets },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { position: 'bottom', labels: { color: p.text, boxWidth: 12, font: { family: fontFamily, size: 12, weight: '400' } } },
                    tooltip: {
                        titleFont: { family: fontFamily, weight: '400' },
                        bodyFont: { family: fontFamily, weight: '400' },
                        callbacks: {
                            label: ctx => ctx.raw > 0 ? `${ctx.dataset.label}: ${ctx.raw}%` : null
                        }
                    }
                },
                scales: {
                    x: { stacked: true, ticks: { color: p.muted, font: { family: fontFamily, size: 12 } }, grid: { display: false } },
                    y: { stacked: true, min: 0, max: 100, ticks: { color: p.muted, font: { family: fontFamily, size: 12 }, callback: v => v + '%' }, grid: { color: p.grid } }
                }
            }
        });
    }

    function renderHeatmap(container, data) {
        if (!container || !data.problems || !data.problems.length) return;
        const years = data.cutoffs.map(c => c.year);
        const map = {};
        data.problems.forEach(pr => {
            (pr.tags || []).forEach(tag => {
                const key = `${tag}__${pr.year}`;
                if (!map[key]) map[key] = [];
                map[key].push(pr);
            });
        });

        const rows = (data.tags || []).map(tag => {
            const cells = years.map(y => {
                const list = map[`${tag.code}__${y}`] || [];
                if (!list.length) return '<td class="vmo-hm-cell"></td>';
                const lv = list.length >= 2 ? 'lv2' : 'lv1';
                const title = list.map(pr => `VMO ${pr.year} — ${pr.label} (${pr.points}đ)`).join('\n');
                const href = list[0].url || `/posts/math/vmo/vmo-${y}.html`;
                return `<td class="vmo-hm-cell ${lv}" title="${esc(title)}"><a href="${esc(href)}" aria-label="${esc(title)}"></a></td>`;
            }).join('');
            return `<tr><td class="vmo-hm-label">${esc(tag.nameVi)}</td>${cells}</tr>`;
        }).join('');

        const head = years.map(y => `<th>${String(y).slice(2)}</th>`).join('');
        container.innerHTML = `
            <div class="vmo-heatmap-wrap">
                <table class="vmo-heatmap-table">
                    <thead><tr><th class="vmo-hm-label">Chuyên đề con</th>${head}</tr></thead>
                    <tbody>${rows}</tbody>
                </table>
            </div>
            <div class="vmo-hm-legend">
                <span class="vmo-hm-legend-item"><span class="vmo-hm-swatch"></span> 0 bài</span>
                <span class="vmo-hm-legend-item"><span class="vmo-hm-swatch lv1"></span> 1 bài</span>
                <span class="vmo-hm-legend-item"><span class="vmo-hm-swatch lv2"></span> 2+ bài</span>
            </div>
        `;
    }

    function mount(data) {
        const kpiBox = document.getElementById('vmo-kpi-box');
        const c1 = document.getElementById('vmo-cutoff-canvas');
        const c2 = document.getElementById('vmo-subject-canvas');
        const hm = document.getElementById('vmo-heatmap-box');
        if (!kpiBox && !c1) return false;

        if (kpiBox) renderKPIs(kpiBox, data);
        if (c1) renderCutoffChart(c1, data);
        if (data.problems && data.problems.length > 0) {
            if (c2) renderSubjectChart(c2, data);
            if (hm) renderHeatmap(hm, data);
        }
        return true;
    }

    function observeTheme() {
        const obs = new MutationObserver(() => {
            if (cachedData) {
                const c1 = document.getElementById('vmo-cutoff-canvas');
                const c2 = document.getElementById('vmo-subject-canvas');
                if (c1) renderCutoffChart(c1, cachedData);
                if (c2) renderSubjectChart(c2, cachedData);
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

    window.smpBootVmoAnalytics = boot;
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', boot);
    } else {
        boot();
    }
    document.addEventListener('astro:page-load', boot);
})();
