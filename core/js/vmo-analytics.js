/**
 * SMP VMO Analytics Dashboard Renderer (2011 - 2026)
 * Reads /core/data/vmo-analytics.json and renders:
 *  - KPI Stat Cards
 *  - Multi-line Cutoff Chart (Chart.js v4)
 *  - Subject Breakdown / Heatmap placeholders (auto-enabled once problems are tagged)
 *  - Year Cutoff Badges & Editorial Notes under each VMO year in .igo-toc-section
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

    function escapeHtml(s) {
        return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
        });
    }

    function renderKPIs(container, data) {
        const s = data.summary || {};
        container.innerHTML = `
            <div class="vmo-section-title">
                <span>Toàn Cảnh Kỳ Thi VMO (2011 – 2026)</span>
                <span class="vmo-section-sub">Cập nhật: ${escapeHtml(data.updatedAt || '')} · ${s.verifiedYears || 0}/${s.totalYears || 16} năm đủ 5 mốc</span>
            </div>
            <div class="vmo-kpi-grid">
                <div class="vmo-kpi-card">
                    <span class="vmo-kpi-label">Số kỳ thi</span>
                    <span class="vmo-kpi-value">${s.totalYears || 16}</span>
                    <span class="vmo-kpi-hint">Giai đoạn 2011–2026</span>
                </div>
                <div class="vmo-kpi-card">
                    <span class="vmo-kpi-label">Tổng số bài toán</span>
                    <span class="vmo-kpi-value">${s.totalProblems || 111}</span>
                    <span class="vmo-kpi-hint">Đã gán nhãn: ${s.taggedProblems || 0}</span>
                </div>
                <div class="vmo-kpi-card">
                    <span class="vmo-kpi-label">TB Mốc Giải Nhất</span>
                    <span class="vmo-kpi-value gold">${s.avgFirst != null ? s.avgFirst.toFixed(2) : '—'}</span>
                    <span class="vmo-kpi-hint">Trên thang 40 điểm</span>
                </div>
                <div class="vmo-kpi-card">
                    <span class="vmo-kpi-label">TB Mốc vào TST</span>
                    <span class="vmo-kpi-value accent">${s.avgTST != null ? s.avgTST.toFixed(2) : '—'}</span>
                    <span class="vmo-kpi-hint">Trên thang 40 điểm</span>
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
                        borderWidth: 2.5,
                        tension: 0.22,
                        spanGaps: true,
                        pointRadius: 4,
                        pointHoverRadius: 6,
                    },
                    {
                        label: 'Mốc TST (V2)',
                        data: data.cutoffs.map(c => c.tst),
                        borderColor: p.tst,
                        backgroundColor: p.tst,
                        borderWidth: 2.2,
                        borderDash: [5, 4],
                        tension: 0.22,
                        spanGaps: true,
                        pointRadius: 4,
                        pointHoverRadius: 6,
                    },
                    {
                        label: 'Giải Nhì',
                        data: data.cutoffs.map(c => c.second),
                        borderColor: p.second,
                        backgroundColor: p.second,
                        borderWidth: 2,
                        tension: 0.22,
                        spanGaps: true,
                        pointRadius: 3.5,
                    },
                    {
                        label: 'Giải Ba',
                        data: data.cutoffs.map(c => c.third),
                        borderColor: p.third,
                        backgroundColor: p.third,
                        borderWidth: 2,
                        tension: 0.22,
                        spanGaps: true,
                        pointRadius: 3.5,
                    },
                    {
                        label: 'Khuyến khích',
                        data: data.cutoffs.map(c => c.kk),
                        borderColor: p.kk,
                        backgroundColor: p.kk,
                        borderWidth: 1.8,
                        tension: 0.22,
                        spanGaps: true,
                        pointRadius: 3,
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
                        labels: { color: p.text, boxWidth: 12, font: { size: 11 } }
                    },
                    tooltip: {
                        callbacks: {
                            label: function (ctx) {
                                return ctx.raw == null
                                    ? `${ctx.dataset.label}: Chưa có dữ liệu kiểm chứng`
                                    : `${ctx.dataset.label}: ${ctx.raw} / 40`;
                            }
                        }
                    }
                },
                scales: {
                    x: {
                        ticks: { color: p.muted, font: { size: 11 } },
                        grid: { color: p.grid }
                    },
                    y: {
                        min: 0,
                        max: 40,
                        ticks: { color: p.muted, font: { size: 11 }, stepSize: 5 },
                        grid: { color: p.grid }
                    }
                }
            }
        });
    }

    function enrichYearHeadings(data) {
        const byYear = {};
        data.cutoffs.forEach(c => { byYear[String(c.year)] = c; });

        document.querySelectorAll('.igo-toc-year-name').forEach(heading => {
            if (heading.dataset.vmoEnriched === '1') return;
            const m = heading.textContent.match(/20\d{2}/);
            if (!m) return;
            const info = byYear[m[0]];
            if (!info) return;

            const badges = [];
            badges.push(`<span class="vmo-badge">${info.problems} bài</span>`);
            if (info.first != null) badges.push(`<span class="vmo-badge first">Nhất: ${info.first}đ</span>`);
            if (info.second != null) badges.push(`<span class="vmo-badge">Nhì: ${info.second}đ</span>`);
            if (info.third != null) badges.push(`<span class="vmo-badge">Ba: ${info.third}đ</span>`);
            if (info.kk != null) badges.push(`<span class="vmo-badge">KK: ${info.kk}đ</span>`);
            if (info.tst != null) badges.push(`<span class="vmo-badge tst">TST: ${info.tst}đ</span>`);

            const frag = document.createDocumentFragment();
            if (badges.length > 0) {
                const badgeWrap = document.createElement('div');
                badgeWrap.className = 'vmo-year-badges';
                badgeWrap.innerHTML = badges.join('');
                frag.appendChild(badgeWrap);
            }
            if (info.note) {
                const noteEl = document.createElement('div');
                noteEl.className = 'vmo-year-note';
                noteEl.textContent = info.note;
                frag.appendChild(noteEl);
            }
            heading.after(frag);
            heading.dataset.vmoEnriched = '1';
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
                <div class="vmo-source-foot">
                    * Các năm chưa có đủ mốc được nối nét liền/đứt qua khoảng trống (<code>spanGaps</code>) để giữ xu hướng tổng quan. Nguồn tổng hợp từ công bố cộng đồng chuyên gia (thầy Trần Nam Dũng, Lê Phúc Lữ, MathVN, SGGP) — chi tiết đối chiếu theo từng năm lưu trong cơ sở dữ liệu SMP.
                </div>
            </div>
            <div class="vmo-chart-card">
                <div class="vmo-chart-head">
                    <h3 class="vmo-chart-title">Cơ cấu Phân môn &amp; Ma trận Xu hướng Chuyên đề (Heatmap)</h3>
                    <span class="vmo-chart-note">23 chuyên đề con · ${data.summary.taggedProblems || 0}/${data.summary.totalProblems || 111} bài đã gán nhãn</span>
                </div>
                <div class="vmo-placeholder">
                    Đang hoàn thiện gán nhãn chuyên đề từ đội ngũ SMP (sheet <code>Ma_Tran_De_Bai</code>). Biểu đồ 100% Stacked Bar và Heatmap sẽ tự động hiển thị ngay khi cập nhật dữ liệu.
                </div>
            </div>
        `;

        renderKPIs(document.getElementById('vmo-kpi-box'), data);
        renderCutoffChart(document.getElementById('vmo-cutoff-canvas'), data);
        enrichYearHeadings(data);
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
                    // Wait for post-layout.js to inject #smp-post-content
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
