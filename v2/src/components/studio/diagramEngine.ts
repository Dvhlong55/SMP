// ========================================================
//   SMP Studio — Excalidraw Diagram Engine
//   rough.js (Sketchy / Academic) + Smart Arrow Binding
// ========================================================
import rough from 'roughjs';
import type { DiagramElement, Point2D } from './types';

export function getDiagramCenter(el: DiagramElement): Point2D {
  return { x: el.x + el.w / 2, y: el.y + el.h / 2 };
}

// Compute boundary anchor point on a shape facing target point `toward`
export function getShapeAnchor(el: DiagramElement, toward: Point2D): Point2D {
  const cx = el.x + el.w / 2;
  const cy = el.y + el.h / 2;
  const dx = toward.x - cx;
  const dy = toward.y - cy;
  if (Math.abs(dx) < 1e-4 && Math.abs(dy) < 1e-4) return { x: cx, y: cy };

  const rx = Math.max(4, Math.abs(el.w) / 2);
  const ry = Math.max(4, Math.abs(el.h) / 2);

  if (el.kind === 'ellipse' || el.kind === 'node') {
    const angle = Math.atan2(dy, dx);
    return { x: cx + Math.cos(angle) * (rx + 4), y: cy + Math.sin(angle) * (ry + 4) };
  }

  if (el.kind === 'diamond') {
    // |x|/rx + |y|/ry = 1
    const scale = 1 / (Math.abs(dx) / rx + Math.abs(dy) / ry);
    return { x: cx + dx * scale, y: cy + dy * scale };
  }

  // Rectangle ray intersection
  const sx = Math.abs(dx) > 1e-4 ? rx / Math.abs(dx) : Infinity;
  const sy = Math.abs(dy) > 1e-4 ? ry / Math.abs(dy) : Infinity;
  const t = Math.min(sx, sy);
  return { x: cx + dx * t, y: cy + dy * t };
}

export function resolveArrowEndpoints(
  el: DiagramElement,
  allDiagrams: DiagramElement[]
): { start: Point2D; end: Point2D } {
  let start: Point2D = { x: el.x, y: el.y };
  let end: Point2D = { x: el.x + el.w, y: el.y + el.h };

  const startTarget = el.startBindId ? allDiagrams.find((d) => d.id === el.startBindId) : undefined;
  const endTarget = el.endBindId ? allDiagrams.find((d) => d.id === el.endBindId) : undefined;

  if (startTarget && endTarget) {
    const c1 = getDiagramCenter(startTarget);
    const c2 = getDiagramCenter(endTarget);
    start = getShapeAnchor(startTarget, c2);
    end = getShapeAnchor(endTarget, c1);
  } else if (startTarget) {
    start = getShapeAnchor(startTarget, end);
  } else if (endTarget) {
    end = getShapeAnchor(endTarget, start);
  }

  return { start, end };
}

export function findBindableDiagram(pt: Point2D, diagrams: DiagramElement[], excludeId?: string): DiagramElement | null {
  for (let i = diagrams.length - 1; i >= 0; i--) {
    const d = diagrams[i];
    if (d.id === excludeId) continue;
    if (d.kind === 'arrow' || d.kind === 'line') continue;
    const minX = Math.min(d.x, d.x + d.w) - 10;
    const maxX = Math.max(d.x, d.x + d.w) + 10;
    const minY = Math.min(d.y, d.y + d.h) - 10;
    const maxY = Math.max(d.y, d.y + d.h) + 10;
    if (pt.x >= minX && pt.x <= maxX && pt.y >= minY && pt.y <= maxY) {
      return d;
    }
  }
  return null;
}

export function hitTestDiagram(pt: Point2D, el: DiagramElement, allDiagrams: DiagramElement[]): boolean {
  if (el.kind === 'arrow' || el.kind === 'line') {
    const { start, end } = resolveArrowEndpoints(el, allDiagrams);
    const dx = end.x - start.x;
    const dy = end.y - start.y;
    const lenSq = dx * dx + dy * dy;
    if (lenSq < 1) return Math.hypot(pt.x - start.x, pt.y - start.y) <= 12;
    let t = ((pt.x - start.x) * dx + (pt.y - start.y) * dy) / lenSq;
    t = Math.max(0, Math.min(1, t));
    return Math.hypot(pt.x - (start.x + t * dx), pt.y - (start.y + t * dy)) <= 12;
  }
  const minX = Math.min(el.x, el.x + el.w) - 6;
  const maxX = Math.max(el.x, el.x + el.w) + 6;
  const minY = Math.min(el.y, el.y + el.h) - 6;
  const maxY = Math.max(el.y, el.y + el.h) + 6;
  return pt.x >= minX && pt.x <= maxX && pt.y >= minY && pt.y <= maxY;
}

export function renderDiagramElement(
  ctx: CanvasRenderingContext2D,
  el: DiagramElement,
  allDiagrams: DiagramElement[],
  isSelected = false
) {
  ctx.save();
  const rc = rough.canvas(ctx.canvas);
  const isSketchy = el.style === 'sketchy';
  const opts = {
    stroke: el.strokeColor,
    strokeWidth: el.strokeWidth,
    fill: el.fillColor && el.fillColor !== 'transparent' ? el.fillColor : undefined,
    fillStyle: isSketchy ? ('hachure' as const) : ('solid' as const),
    roughness: isSketchy ? 1.45 : 0,
    bowing: isSketchy ? 1.1 : 0,
    seed: el.seed,
    strokeLineDash: el.dashed ? [7, 5] : undefined,
  };

  if (el.kind === 'rect') {
    if (isSketchy) {
      rc.rectangle(el.x, el.y, el.w, el.h, opts);
    } else {
      ctx.beginPath();
      ctx.roundRect(el.x, el.y, el.w, el.h, 6);
      if (opts.fill) {
        ctx.fillStyle = opts.fill;
        ctx.fill();
      }
      ctx.strokeStyle = el.strokeColor;
      ctx.lineWidth = el.strokeWidth;
      if (el.dashed) ctx.setLineDash([7, 5]);
      ctx.stroke();
    }
  } else if (el.kind === 'ellipse' || el.kind === 'node') {
    const cx = el.x + el.w / 2;
    const cy = el.y + el.h / 2;
    if (isSketchy) {
      rc.ellipse(cx, cy, Math.abs(el.w), Math.abs(el.h), opts);
    } else {
      ctx.beginPath();
      ctx.ellipse(cx, cy, Math.abs(el.w) / 2, Math.abs(el.h) / 2, 0, 0, Math.PI * 2);
      if (opts.fill) {
        ctx.fillStyle = opts.fill;
        ctx.fill();
      }
      ctx.strokeStyle = el.strokeColor;
      ctx.lineWidth = el.strokeWidth;
      if (el.dashed) ctx.setLineDash([7, 5]);
      ctx.stroke();
    }
  } else if (el.kind === 'diamond') {
    const cx = el.x + el.w / 2;
    const cy = el.y + el.h / 2;
    const pts: [number, number][] = [
      [cx, el.y],
      [el.x + el.w, cy],
      [cx, el.y + el.h],
      [el.x, cy],
    ];
    if (isSketchy) {
      rc.polygon(pts, opts);
    } else {
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
      ctx.closePath();
      if (opts.fill) {
        ctx.fillStyle = opts.fill;
        ctx.fill();
      }
      ctx.strokeStyle = el.strokeColor;
      ctx.lineWidth = el.strokeWidth;
      ctx.stroke();
    }
  } else if (el.kind === 'arrow' || el.kind === 'line') {
    const { start, end } = resolveArrowEndpoints(el, allDiagrams);
    if (isSketchy) {
      rc.line(start.x, start.y, end.x, end.y, opts);
    } else {
      ctx.beginPath();
      ctx.moveTo(start.x, start.y);
      ctx.lineTo(end.x, end.y);
      ctx.strokeStyle = el.strokeColor;
      ctx.lineWidth = el.strokeWidth;
      if (el.dashed) ctx.setLineDash([7, 5]);
      ctx.stroke();
    }
    if (el.kind === 'arrow') {
      const angle = Math.atan2(end.y - start.y, end.x - start.x);
      const headLen = Math.max(11, el.strokeWidth * 4.5);
      const p1: Point2D = {
        x: end.x - headLen * Math.cos(angle - Math.PI / 6),
        y: end.y - headLen * Math.sin(angle - Math.PI / 6),
      };
      const p2: Point2D = {
        x: end.x - headLen * Math.cos(angle + Math.PI / 6),
        y: end.y - headLen * Math.sin(angle + Math.PI / 6),
      };
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(end.x, end.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.strokeStyle = el.strokeColor;
      ctx.lineWidth = el.strokeWidth;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.setLineDash([]);
      ctx.stroke();
    }
  }

  // Optional centered label (e.g. Graph Theory node label or box title)
  if (el.label) {
    ctx.font = '600 15px "JetBrains Mono", monospace';
    ctx.fillStyle = el.strokeColor;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (el.kind === 'arrow' || el.kind === 'line') {
      const { start, end } = resolveArrowEndpoints(el, allDiagrams);
      ctx.fillText(el.label, (start.x + end.x) / 2, (start.y + end.y) / 2 - 12);
    } else {
      ctx.fillText(el.label, el.x + el.w / 2, el.y + el.h / 2);
    }
  }

  // Selection highlight
  if (isSelected) {
    ctx.setLineDash([5, 4]);
    ctx.strokeStyle = '#0ea5e9';
    ctx.lineWidth = 1.5;
    if (el.kind === 'arrow' || el.kind === 'line') {
      const { start, end } = resolveArrowEndpoints(el, allDiagrams);
      ctx.beginPath();
      ctx.arc(start.x, start.y, 5, 0, Math.PI * 2);
      ctx.arc(end.x, end.y, 5, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      const minX = Math.min(el.x, el.x + el.w) - 5;
      const minY = Math.min(el.y, el.y + el.h) - 5;
      ctx.strokeRect(minX, minY, Math.abs(el.w) + 10, Math.abs(el.h) + 10);
    }
  }

  ctx.restore();
}
