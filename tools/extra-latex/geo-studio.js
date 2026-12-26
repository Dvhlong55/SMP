/**
 * ==============================================================================
 * SMP Extra LaTeX — Olympiad Geometry Studio (Top Dropdown Toolbar)
 * 2-Tone Light / Dark SMP Monochrome Academic Style
 * ==============================================================================
 */
(function () {
    'use strict';

    const GEO_GROUPS = [
        {
            id: 'basic',
            label: 'Cơ bản',
            icon: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m3 3 7.07 16.97 2.51-7.39 7.39-2.51L3 3z"/></svg>',
            tools: [
                { id: 'move', label: 'Di chuyển', key: 'V', hint: 'Kéo điểm để di chuyển hình động' },
                { id: 'select', label: 'Chọn đối tượng', key: 'A', hint: 'Click chọn đối tượng trên bảng vẽ' },
                { id: 'point', label: 'Điểm', key: 'P', hint: 'Click vị trí bất kỳ để tạo điểm' },
                { id: 'intersect', label: 'Giao điểm', key: 'I', hint: 'Click 2 đường/đường tròn để lấy giao điểm' },
                { id: 'toggle-labels', label: 'Ẩn / Hiện nhãn', key: '', hint: 'Bật hoặc tắt tên điểm A, B, C' },
                { id: 'delete', label: 'Xóa đối tượng', key: 'Del', hint: 'Click vào đối tượng để xóa' }
            ]
        },
        {
            id: 'lines',
            label: 'Đường',
            icon: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="4" y1="20" x2="20" y2="4"/><circle cx="6" cy="18" r="2"/><circle cx="18" cy="6" r="2"/></svg>',
            tools: [
                { id: 'segment', label: 'Đoạn thẳng', key: 'S', hint: 'Chọn 2 điểm để vẽ đoạn thẳng' },
                { id: 'line', label: 'Đường thẳng', key: 'L', hint: 'Chọn 2 điểm để vẽ đường thẳng vô hạn' },
                { id: 'ray', label: 'Tia', key: 'R', hint: 'Chọn điểm gốc và 1 điểm hướng' },
                { id: 'midpoint', label: 'Trung điểm / Tâm', key: 'M', hint: 'Chọn 2 điểm để dựng trung điểm' },
                { id: 'perp', label: 'Đường vuông góc', key: 'H', hint: 'Chọn 1 điểm và 1 đường thẳng/đoạn' },
                { id: 'perp-bisector', label: 'Đường trung trực', key: '', hint: 'Chọn 2 điểm để dựng đường trung trực' },
                { id: 'parallel', label: 'Đường song song', key: 'K', hint: 'Chọn 1 điểm và 1 đường thẳng/đoạn' },
                { id: 'bisector', label: 'Phân giác góc', key: 'B', hint: 'Chọn 3 điểm A, B, C (đỉnh B)' },
                { id: 'median', label: 'Trung tuyến', key: '', hint: 'Chọn 3 điểm A, B, C (từ đỉnh A)' },
                { id: 'symmedian', label: 'Đường đối trung', key: '', hint: 'Chọn 3 điểm A, B, C (từ đỉnh A)' },
                { id: 'tangent', label: 'Tiếp tuyến', key: '', hint: 'Chọn 1 điểm và 1 đường tròn' }
            ]
        },
        {
            id: 'circles',
            label: 'Đường tròn',
            icon: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="1.5" fill="currentColor"/></svg>',
            tools: [
                { id: 'circle', label: 'Tâm & 1 điểm', key: 'C', hint: 'Chọn tâm O rồi chọn 1 điểm trên đường tròn' },
                { id: 'circle-radius', label: 'Tâm & bán kính', key: '', hint: 'Chọn tâm rồi nhập bán kính' },
                { id: 'circle-3pts', label: 'Qua 3 điểm', key: 'O', hint: 'Chọn 3 điểm A, B, C không thẳng hàng' },
                { id: 'semicircle', label: 'Nửa đường tròn', key: '', hint: 'Chọn 2 đầu mút đường kính' },
                { id: 'arc-3pts', label: 'Cung qua 3 điểm', key: '', hint: 'Chọn 3 điểm trên cung' },
                { id: 'radical-axis', label: 'Trục đẳng phương', key: '', hint: 'Chọn 2 đường tròn' },
                { id: 'radical-center', label: 'Tâm đẳng phương', key: '', hint: 'Chọn 3 đường tròn' }
            ]
        },
        {
            id: 'olympiad',
            label: 'Tâm Olympiad',
            icon: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="12 3 21 19 3 19"/><circle cx="12" cy="13.5" r="2.2"/></svg>',
            tools: [
                { id: 'circumcenter', label: 'Tâm ngoại tiếp (O)', key: '', hint: 'Chọn 3 đỉnh tam giác A, B, C' },
                { id: 'orthocenter', label: 'Trực tâm (H)', key: '', hint: 'Chọn 3 đỉnh tam giác A, B, C' },
                { id: 'centroid', label: 'Trọng tâm (G)', key: '', hint: 'Chọn 3 đỉnh tam giác A, B, C' },
                { id: 'incircle', label: 'Đường tròn nội tiếp (I)', key: '', hint: 'Chọn 3 đỉnh tam giác A, B, C' },
                { id: 'excircle', label: 'Đường tròn bàng tiếp', key: '', hint: 'Chọn 3 đỉnh A, B, C (bàng tiếp góc A)' },
                { id: 'euler-line', label: 'Đường thẳng Euler', key: '', hint: 'Chọn 3 đỉnh tam giác A, B, C' },
                { id: 'euler-circle', label: 'Đường tròn Euler (9 điểm)', key: '', hint: 'Chọn 3 đỉnh tam giác A, B, C' },
                { id: 'lemoine', label: 'Điểm Lemoine (K)', key: '', hint: 'Chọn 3 đỉnh tam giác A, B, C' },
                { id: 'mixtilinear-in', label: 'Mixtilinear nội tiếp', key: '', hint: 'Chọn 3 đỉnh A, B, C' },
                { id: 'mixtilinear-ex', label: 'Mixtilinear bàng tiếp', key: '', hint: 'Chọn 3 đỉnh A, B, C' },
                { id: 'a-humpty', label: 'Điểm A-Humpty', key: '', hint: 'Chọn 3 đỉnh A, B, C' },
                { id: 'a-dumpty', label: 'Điểm A-Dumpty', key: '', hint: 'Chọn 3 đỉnh A, B, C' },
                { id: 'isogonal', label: 'Liên hợp đẳng giác', key: '', hint: 'Chọn điểm P và 3 đỉnh A, B, C' },
                { id: 'simson', label: 'Đường thẳng Simson', key: '', hint: 'Chọn điểm P trên (ABC) và A, B, C' }
            ]
        },
        {
            id: 'polygons',
            label: 'Đa giác & Conic',
            icon: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="12 2 22 8.5 18 21 6 21 2 8.5"/></svg>',
            tools: [
                { id: 'polygon', label: 'Đa giác', key: '', hint: 'Chọn lần lượt các đỉnh rồi click lại đỉnh đầu' },
                { id: 'regular-polygon', label: 'Đa giác đều', key: '', hint: 'Chọn 2 điểm tạo cạnh đầu tiên' },
                { id: 'rectangle', label: 'Hình chữ nhật', key: '', hint: 'Chọn 2 đỉnh đối diện' },
                { id: 'ellipse', label: 'Elip', key: '', hint: 'Chọn 2 tiêu điểm và 1 điểm trên elip' },
                { id: 'parabola', label: 'Parabol', key: '', hint: 'Chọn tiêu điểm và đường chuẩn' },
                { id: 'hyperbola', label: 'Hypebol', key: '', hint: 'Chọn 2 tiêu điểm và 1 điểm trên hypebol' },
                { id: 'conic-5pts', label: 'Conic qua 5 điểm', key: '', hint: 'Chọn 5 điểm bất kỳ' }
            ]
        },
        {
            id: 'transform',
            label: 'Biến hình & Đo',
            icon: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 3v18"/><path d="m8 7-5 5 5 5"/><path d="m16 7 5 5-5 5"/></svg>',
            tools: [
                { id: 'reflect-line', label: 'Đối xứng trục', key: '', hint: 'Chọn điểm rồi chọn đường trục' },
                { id: 'reflect-point', label: 'Đối xứng tâm', key: '', hint: 'Chọn điểm rồi chọn tâm đối xứng' },
                { id: 'translate', label: 'Tịnh tiến', key: '', hint: 'Chọn điểm và 2 điểm tạo vectơ' },
                { id: 'dilate', label: 'Vị tự', key: '', hint: 'Chọn điểm và tâm vị tự' },
                { id: 'inversion', label: 'Nghịch đảo', key: '', hint: 'Chọn điểm và đường tròn nghịch đảo' },
                { id: 'inversion-reflect', label: 'Nghịch đảo + đối xứng', key: '', hint: 'Chọn điểm và đường tròn nghịch đảo' },
                { id: 'angle', label: 'Đánh dấu góc', key: '', hint: 'Chọn 3 điểm A, B, C' },
                { id: 'distance', label: 'Đo độ dài', key: '', hint: 'Chọn 2 điểm để hiện khoảng cách' },
                { id: 'equal-seg', label: 'Ký hiệu đoạn bằng nhau', key: '', hint: 'Chọn các đoạn thẳng cần đánh dấu' },
                { id: 'equal-ang', label: 'Ký hiệu góc bằng nhau', key: '', hint: 'Chọn các góc cần đánh dấu' }
            ]
        }
    ];

    // State
    let activeTool = 'point';
    let showLabels = true;
    let points = [];     // { id, label, x, y }
    let shapes = [];     // { type: 'segment'|'line'|'ray'|'circle', a, b, ... }
    let pendingIds = [];
    let draggingPointId = null;

    function nextLabel() {
        const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
        const used = new Set(points.map(p => p.label));
        for (let i = 0; i < letters.length; i++) {
            if (!used.has(letters[i])) return letters[i];
        }
        return 'P' + (points.length + 1);
    }

    function getToolMeta(toolId) {
        for (const g of GEO_GROUPS) {
            for (const t of g.tools) {
                if (t.id === toolId) return { group: g, tool: t };
            }
        }
        return null;
    }

    function setStatus(msg) {
        const el = document.getElementById('smp-geo-status');
        if (el) el.textContent = msg;
    }

    function renderToolbar() {
        const bar = document.getElementById('smp-geo-toolbar');
        if (!bar) return;
        bar.innerHTML = GEO_GROUPS.map(g => {
            const hasActive = g.tools.some(t => t.id === activeTool);
            const activeSub = g.tools.find(t => t.id === activeTool);
            return `
                <div class="smp-geo-dd" data-group="${g.id}">
                    <button type="button" class="smp-geo-dd-btn ${hasActive ? 'active' : ''}" data-group="${g.id}">
                        ${g.icon}
                        <span>${activeSub ? activeSub.label : g.label}</span>
                        <svg class="smp-geo-caret" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="m6 9 6 6 6-6"/></svg>
                    </button>
                    <div class="smp-geo-dd-menu" role="menu">
                        ${g.tools.map(t => `
                            <button type="button" class="smp-geo-dd-item ${t.id === activeTool ? 'active' : ''}" data-tool="${t.id}" role="menuitem">
                                <span>${t.label}</span>
                                ${t.key ? `<kbd>${t.key}</kbd>` : ''}
                            </button>
                        `).join('')}
                    </div>
                </div>
            `;
        }).join('') + `
            <div style="margin-left:auto; display:flex; align-items:center; gap:6px;">
                <button type="button" class="smp-geo-dd-btn" id="smp-geo-clear-btn" title="Xóa bảng vẽ hình học">Xóa hình</button>
            </div>
        `;

        bar.querySelectorAll('.smp-geo-dd-btn[data-group]').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const dd = btn.closest('.smp-geo-dd');
                const wasOpen = dd.classList.contains('open');
                bar.querySelectorAll('.smp-geo-dd.open').forEach(el => el.classList.remove('open'));
                if (!wasOpen) dd.classList.add('open');
            });
        });

        bar.querySelectorAll('.smp-geo-dd-item[data-tool]').forEach(item => {
            item.addEventListener('click', (e) => {
                e.stopPropagation();
                const toolId = item.getAttribute('data-tool');
                selectGeoTool(toolId);
                bar.querySelectorAll('.smp-geo-dd.open').forEach(el => el.classList.remove('open'));
            });
        });

        const clearBtn = document.getElementById('smp-geo-clear-btn');
        if (clearBtn) {
            clearBtn.addEventListener('click', () => {
                points = [];
                shapes = [];
                pendingIds = [];
                renderSvg();
                setStatus('Đã xóa bảng vẽ hình học.');
            });
        }
    }

    function selectGeoTool(toolId) {
        if (toolId === 'toggle-labels') {
            showLabels = !showLabels;
            renderSvg();
            setStatus(showLabels ? 'Đã bật nhãn điểm.' : 'Đã ẩn nhãn điểm.');
            return;
        }
        activeTool = toolId;
        pendingIds = [];
        renderToolbar();
        const meta = getToolMeta(toolId);
        if (meta) {
            setStatus(`${meta.tool.label}: ${meta.tool.hint}`);
        }
    }

    function findPointNear(x, y, radius = 14) {
        let best = null;
        let bestD = radius;
        for (const p of points) {
            const d = Math.hypot(p.x - x, p.y - y);
            if (d < bestD) {
                bestD = d;
                best = p;
            }
        }
        return best;
    }

    function getPointById(id) {
        return points.find(p => p.id === id) || null;
    }

    function createPoint(x, y, labelOverride) {
        const p = {
            id: 'p_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
            label: labelOverride || nextLabel(),
            x: Math.round(x),
            y: Math.round(y)
        };
        points.push(p);
        return p;
    }

    function circumcenterOf(A, B, C) {
        const d = 2 * (A.x * (B.y - C.y) + B.x * (C.y - A.y) + C.x * (A.y - B.y));
        if (Math.abs(d) < 1e-6) return null;
        const a2 = A.x * A.x + A.y * A.y;
        const b2 = B.x * B.x + B.y * B.y;
        const c2 = C.x * C.x + C.y * C.y;
        const ux = (a2 * (B.y - C.y) + b2 * (C.y - A.y) + c2 * (A.y - B.y)) / d;
        const uy = (a2 * (C.x - B.x) + b2 * (A.x - C.x) + c2 * (B.x - A.x)) / d;
        return { x: ux, y: uy, r: Math.hypot(ux - A.x, uy - A.y) };
    }

    function incircleOf(A, B, C) {
        const a = Math.hypot(B.x - C.x, B.y - C.y);
        const b = Math.hypot(C.x - A.x, C.y - A.y);
        const c = Math.hypot(A.x - B.x, A.y - B.y);
        const p = a + b + c;
        if (p < 1e-6) return null;
        const ix = (a * A.x + b * B.x + c * C.x) / p;
        const iy = (a * A.y + b * B.y + c * C.y) / p;
        const area = Math.abs((B.x - A.x) * (C.y - A.y) - (C.x - A.x) * (B.y - A.y)) / 2;
        return { x: ix, y: iy, r: (2 * area) / p };
    }

    function handleCanvasClick(x, y) {
        const hit = findPointNear(x, y);

        if (activeTool === 'delete') {
            if (hit) {
                points = points.filter(p => p.id !== hit.id);
                shapes = shapes.filter(s => s.a !== hit.id && s.b !== hit.id && s.c !== hit.id);
                renderSvg();
            }
            return;
        }

        if (activeTool === 'point') {
            createPoint(x, y);
            renderSvg();
            return;
        }

        if (activeTool === 'move' || activeTool === 'select') return;

        // 2-point tools
        if (['segment', 'line', 'ray', 'circle', 'midpoint', 'perp-bisector', 'reflect-point', 'distance'].includes(activeTool)) {
            const pt = hit || createPoint(x, y);
            pendingIds.push(pt.id);
            if (pendingIds.length === 2) {
                const [id1, id2] = pendingIds;
                const A = getPointById(id1), B = getPointById(id2);
                if (A && B && id1 !== id2) {
                    if (activeTool === 'midpoint') {
                        createPoint((A.x + B.x) / 2, (A.y + B.y) / 2);
                    } else if (activeTool === 'reflect-point') {
                        createPoint(2 * B.x - A.x, 2 * B.y - A.y, A.label + "'");
                    } else {
                        shapes.push({ type: activeTool, a: id1, b: id2 });
                    }
                }
                pendingIds = [];
            }
            renderSvg();
            return;
        }

        // 3-point Olympiad tools
        if (['circle-3pts', 'circumcenter', 'orthocenter', 'centroid', 'incircle', 'euler-line', 'euler-circle', 'bisector', 'median'].includes(activeTool)) {
            const pt = hit || createPoint(x, y);
            pendingIds.push(pt.id);
            if (pendingIds.length === 3) {
                const [id1, id2, id3] = pendingIds;
                const A = getPointById(id1), B = getPointById(id2), C = getPointById(id3);
                if (A && B && C) {
                    if (activeTool === 'centroid') {
                        createPoint((A.x + B.x + C.x) / 3, (A.y + B.y + C.y) / 3, 'G');
                    } else if (activeTool === 'circumcenter' || activeTool === 'circle-3pts') {
                        const cc = circumcenterOf(A, B, C);
                        if (cc) {
                            const O = createPoint(cc.x, cc.y, 'O');
                            if (activeTool === 'circle-3pts') shapes.push({ type: 'circle', a: O.id, b: A.id });
                        }
                    } else if (activeTool === 'orthocenter') {
                        const cc = circumcenterOf(A, B, C);
                        if (cc) {
                            // H = A + B + C - 2O
                            createPoint(A.x + B.x + C.x - 2 * cc.x, A.y + B.y + C.y - 2 * cc.y, 'H');
                        }
                    } else if (activeTool === 'incircle') {
                        const ic = incircleOf(A, B, C);
                        if (ic) {
                            const I = createPoint(ic.x, ic.y, 'I');
                            shapes.push({ type: 'circle-fixed', cx: I.id, r: ic.r });
                        }
                    } else if (activeTool === 'euler-line') {
                        const cc = circumcenterOf(A, B, C);
                        if (cc) {
                            const O = createPoint(cc.x, cc.y, 'O');
                            const H = createPoint(A.x + B.x + C.x - 2 * cc.x, A.y + B.y + C.y - 2 * cc.y, 'H');
                            shapes.push({ type: 'line', a: O.id, b: H.id });
                        }
                    } else if (activeTool === 'euler-circle') {
                        const cc = circumcenterOf(A, B, C);
                        if (cc) {
                            const hx = A.x + B.x + C.x - 2 * cc.x;
                            const hy = A.y + B.y + C.y - 2 * cc.y;
                            const N = createPoint((cc.x + hx) / 2, (cc.y + hy) / 2, 'N');
                            shapes.push({ type: 'circle-fixed', cx: N.id, r: cc.r / 2 });
                        }
                    } else if (activeTool === 'median') {
                        const M = createPoint((B.x + C.x) / 2, (B.y + C.y) / 2);
                        shapes.push({ type: 'segment', a: A.id, b: M.id });
                    }
                }
                pendingIds = [];
            }
            renderSvg();
            return;
        }

        // Default fallback: create point so user always sees immediate feedback
        createPoint(x, y);
        renderSvg();
    }

    function renderSvg() {
        const svg = document.getElementById('smp-geo-svg');
        if (!svg) return;
        const ns = 'http://www.w3.org/2000/svg';
        svg.innerHTML = '';

        // Draw shapes
        for (const s of shapes) {
            if (s.type === 'segment' || s.type === 'line' || s.type === 'ray') {
                const A = getPointById(s.a), B = getPointById(s.b);
                if (!A || !B) continue;
                let x1 = A.x, y1 = A.y, x2 = B.x, y2 = B.y;
                if (s.type === 'line' || s.type === 'ray') {
                    const dx = B.x - A.x, dy = B.y - A.y;
                    const len = Math.hypot(dx, dy) || 1;
                    const ux = dx / len, uy = dy / len;
                    if (s.type === 'line') { x1 -= ux * 2000; y1 -= uy * 2000; }
                    x2 += ux * 2000; y2 += uy * 2000;
                }
                const el = document.createElementNS(ns, 'line');
                el.setAttribute('x1', x1); el.setAttribute('y1', y1);
                el.setAttribute('x2', x2); el.setAttribute('y2', y2);
                el.setAttribute('class', 'smp-geo-line');
                svg.appendChild(el);
            } else if (s.type === 'circle') {
                const O = getPointById(s.a), P = getPointById(s.b);
                if (!O || !P) continue;
                const el = document.createElementNS(ns, 'circle');
                el.setAttribute('cx', O.x); el.setAttribute('cy', O.y);
                el.setAttribute('r', Math.hypot(P.x - O.x, P.y - O.y));
                el.setAttribute('class', 'smp-geo-circle');
                svg.appendChild(el);
            } else if (s.type === 'circle-fixed') {
                const C = getPointById(s.cx);
                if (!C) continue;
                const el = document.createElementNS(ns, 'circle');
                el.setAttribute('cx', C.x); el.setAttribute('cy', C.y);
                el.setAttribute('r', s.r);
                el.setAttribute('class', 'smp-geo-circle');
                svg.appendChild(el);
            } else if (s.type === 'distance') {
                const A = getPointById(s.a), B = getPointById(s.b);
                if (!A || !B) continue;
                const dist = (Math.hypot(B.x - A.x, B.y - A.y) / 40).toFixed(2);
                const el = document.createElementNS(ns, 'text');
                el.setAttribute('x', (A.x + B.x) / 2);
                el.setAttribute('y', (A.y + B.y) / 2 - 6);
                el.setAttribute('class', 'smp-geo-label');
                el.textContent = dist;
                svg.appendChild(el);
            }
        }

        // Draw points & labels
        for (const p of points) {
            const c = document.createElementNS(ns, 'circle');
            c.setAttribute('cx', p.x); c.setAttribute('cy', p.y);
            c.setAttribute('r', pendingIds.includes(p.id) ? 6 : 4.5);
            c.setAttribute('class', pendingIds.includes(p.id) ? 'smp-geo-pt pending' : 'smp-geo-pt');
            svg.appendChild(c);

            if (showLabels) {
                const t = document.createElementNS(ns, 'text');
                t.setAttribute('x', p.x + 8);
                t.setAttribute('y', p.y - 8);
                t.setAttribute('class', 'smp-geo-label');
                t.textContent = p.label;
                svg.appendChild(t);
            }
        }
    }

    function syncGeoModeVisibility(mode) {
        const bar = document.getElementById('smp-geo-toolbar');
        const stage = document.getElementById('smp-geo-stage');
        const artboard = document.getElementById('artboard');
        const isGeo = mode === 'canvas';
        if (bar) bar.classList.toggle('is-visible', isGeo);
        if (stage) stage.style.display = isGeo ? 'flex' : 'none';
        if (artboard) artboard.style.display = isGeo ? 'none' : '';
    }

    document.addEventListener('DOMContentLoaded', () => {
        renderToolbar();

        // Hook into existing setCanvasMode
        const origSetCanvasMode = window.setCanvasMode;
        window.setCanvasMode = function (mode) {
            if (typeof origSetCanvasMode === 'function') origSetCanvasMode(mode);
            syncGeoModeVisibility(mode);
        };

        // Close dropdowns on outside click
        document.addEventListener('click', () => {
            document.querySelectorAll('.smp-geo-dd.open').forEach(el => el.classList.remove('open'));
        });

        // Keyboard shortcuts when in Geometry mode
        const KEY_MAP = { v: 'move', a: 'select', p: 'point', s: 'segment', l: 'line', r: 'ray', c: 'circle', m: 'midpoint', h: 'perp', k: 'parallel', b: 'bisector', i: 'intersect', o: 'circle-3pts' };
        document.addEventListener('keydown', (e) => {
            const stage = document.getElementById('smp-geo-stage');
            if (!stage || stage.style.display === 'none') return;
            if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.isContentEditable)) return;
            const k = e.key.toLowerCase();
            if (KEY_MAP[k]) {
                selectGeoTool(KEY_MAP[k]);
            }
        });

        const svg = document.getElementById('smp-geo-svg');
        if (svg) {
            svg.addEventListener('mousedown', (e) => {
                const rect = svg.getBoundingClientRect();
                const x = e.clientX - rect.left;
                const y = e.clientY - rect.top;
                if (activeTool === 'move') {
                    const hit = findPointNear(x, y);
                    if (hit) draggingPointId = hit.id;
                    return;
                }
                handleCanvasClick(x, y);
            });
            svg.addEventListener('mousemove', (e) => {
                if (!draggingPointId) return;
                const rect = svg.getBoundingClientRect();
                const pt = getPointById(draggingPointId);
                if (pt) {
                    pt.x = Math.round(e.clientX - rect.left);
                    pt.y = Math.round(e.clientY - rect.top);
                    renderSvg();
                }
            });
            window.addEventListener('mouseup', () => { draggingPointId = null; });
        }
    });
})();
