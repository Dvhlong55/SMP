// ========================================================
//   SMP Studio — GoodNotes 120Hz Ink Engine
//   perfect-freehand + Hold-to-Shape + Lasso + OCR Crop
// ========================================================
import { getStroke, type StrokeOptions } from 'perfect-freehand';
import type { InkPoint, InkStroke, PenTool, Point2D, SnappedShape } from './types';

// Cache Path2D per stroke ID to avoid recalculating polygon outlines at 60-120fps
const pathCache = new Map<string, Path2D>();

export function invalidateStrokeCache(id?: string) {
  if (id) pathCache.delete(id);
  else pathCache.clear();
}

export function getPenOptions(tool: PenTool, size: number, isComplete = true): StrokeOptions {
  if (tool === 'fountain') {
    // Expressive calligraphy thick-thin modulation tuned for Apple Pencil & mouse
    return {
      size: size * 1.38,
      thinning: 0.68,
      smoothing: 0.56,
      streamline: 0.46,
      simulatePressure: false,
      easing: (t) => Math.sin((t * Math.PI) / 2),
      start: { taper: Math.min(10, size * 1.8), cap: true },
      end: { taper: Math.min(12, size * 2.2), cap: true },
      last: isComplete,
    };
  }
  if (tool === 'highlighter') {
    return {
      size: size * 3.8,
      thinning: 0.04,
      smoothing: 0.72,
      streamline: 0.55,
      simulatePressure: false,
      start: { cap: false, taper: 0 },
      end: { cap: false, taper: 0 },
      last: isComplete,
    };
  }
  // ballpoint — tuned for crisp math writing & Vietnamese diacritics (Excalidraw feel)
  return {
    size: size * 1.15,
    thinning: 0.3,
    smoothing: 0.5,
    streamline: 0.5,
    simulatePressure: false,
    easing: (t) => Math.sin((t * Math.PI) / 2),
    start: { cap: true, taper: 0 },
    end: { cap: true, taper: 0 },
    last: isComplete,
  };
}

function getSvgPathFromStrokePoints(points: number[][]): string {
  if (!points.length) return '';
  if (points.length === 1) {
    const [x, y] = points[0];
    return `M ${x.toFixed(2)} ${y.toFixed(2)} L ${(x + 0.1).toFixed(2)} ${y.toFixed(2)} Z`;
  }
  const d: string[] = [];
  const [x0, y0] = points[0];
  d.push(`M ${x0.toFixed(2)} ${y0.toFixed(2)}`);
  for (let i = 0; i < points.length; i++) {
    const [ax, ay] = points[i];
    const [bx, by] = points[(i + 1) % points.length];
    const mx = ((ax + bx) / 2).toFixed(2);
    const my = ((ay + by) / 2).toFixed(2);
    d.push(`Q ${ax.toFixed(2)} ${ay.toFixed(2)} ${mx} ${my}`);
  }
  d.push('Z');
  return d.join(' ');
}

export function buildStrokePath2D(stroke: InkStroke): Path2D {
  const isComplete = stroke.id !== '__active__';
  if (isComplete) {
    const cached = pathCache.get(stroke.id);
    if (cached) return cached;
  }

  const hasRealPressure = stroke.points.some((p) => p.pressure > 0 && p.pressure !== 0.5);
  const opts = getPenOptions(stroke.tool, stroke.size, isComplete);
  opts.simulatePressure = !hasRealPressure;

  // Lift ultra-light Safari Apple Pencil initial contact pressure (0.05..0.15)
  // so short math strokes & Vietnamese accents never turn into jagged hairlines
  const input = stroke.points.map((p) => [
    p.x,
    p.y,
    hasRealPressure
      ? stroke.tool === 'fountain'
        ? Math.min(1, 0.18 + Math.pow(p.pressure || 0.5, 0.9) * 0.9)
        : Math.min(1, 0.36 + (p.pressure || 0.5) * 0.64)
      : 0.5,
  ]);
  const outline = getStroke(input, opts);
  const path = new Path2D(getSvgPathFromStrokePoints(outline));
  if (isComplete && stroke.id) {
    pathCache.set(stroke.id, path);
  }
  return path;
}

export function renderInkStroke(ctx: CanvasRenderingContext2D, stroke: InkStroke, isDarkPaper = false) {
  ctx.save();
  if (stroke.tool === 'highlighter') {
    ctx.globalAlpha = stroke.opacity || 0.34;
    ctx.globalCompositeOperation = isDarkPaper ? 'screen' : 'multiply';
  } else {
    ctx.globalAlpha = stroke.opacity ?? 1;
    ctx.globalCompositeOperation = 'source-over';
  }

  if (stroke.snapped) {
    ctx.strokeStyle = stroke.color;
    ctx.lineWidth = stroke.tool === 'highlighter' ? stroke.size * 3.5 : Math.max(1.5, stroke.size * 0.72);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    if (stroke.snapped.kind === 'circle' && stroke.snapped.cx !== undefined && stroke.snapped.cy !== undefined && stroke.snapped.r !== undefined) {
      ctx.arc(stroke.snapped.cx, stroke.snapped.cy, stroke.snapped.r, 0, Math.PI * 2);
    } else if (stroke.snapped.points && stroke.snapped.points.length >= 2) {
      const pts = stroke.snapped.points;
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
      if (stroke.snapped.kind === 'polygon') ctx.closePath();
    }
    ctx.stroke();
    ctx.restore();
    return;
  }

  const path = buildStrokePath2D(stroke);
  ctx.fillStyle = stroke.color;
  ctx.fill(path);
  ctx.restore();
}

// ── Hold-to-Shape Recognition (GoodNotes-style) ─────────
function dist(a: Point2D, b: Point2D): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function pointToSegmentDist(p: Point2D, a: Point2D, b: Point2D): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return dist(p, a);
  let t = ((p.x - a.x) * dx + (p.y - a.y) * dy) / lenSq;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
}

function rdpSimplify(points: Point2D[], epsilon: number): Point2D[] {
  if (points.length <= 2) return points;
  let maxDist = 0;
  let index = 0;
  const first = points[0];
  const last = points[points.length - 1];
  for (let i = 1; i < points.length - 1; i++) {
    const d = pointToSegmentDist(points[i], first, last);
    if (d > maxDist) {
      maxDist = d;
      index = i;
    }
  }
  if (maxDist > epsilon) {
    const left = rdpSimplify(points.slice(0, index + 1), epsilon);
    const right = rdpSimplify(points.slice(index), epsilon);
    return [...left.slice(0, -1), ...right];
  }
  return [first, last];
}

export function detectHoldToShape(points: InkPoint[]): SnappedShape | null {
  if (points.length < 8) return null;
  const first = points[0];
  const last = points[points.length - 1];

  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  let pathLen = 0;
  for (let i = 0; i < points.length; i++) {
    const p = points[i];
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.y > maxY) maxY = p.y;
    if (i > 0) pathLen += dist(points[i - 1], p);
  }
  const diag = Math.hypot(maxX - minX, maxY - minY);
  if (diag < 28) return null;

  const endDist = dist(first, last);

  // 1. Straight line check
  let maxLineDev = 0;
  for (const p of points) {
    const d = pointToSegmentDist(p, first, last);
    if (d > maxLineDev) maxLineDev = d;
  }
  if (endDist > diag * 0.72 && maxLineDev < Math.max(10, diag * 0.08)) {
    // Snap horizontal / vertical if within 5 degrees
    const angle = Math.atan2(last.y - first.y, last.x - first.x);
    const deg = (angle * 180) / Math.PI;
    let endPt: Point2D = { x: last.x, y: last.y };
    if (Math.abs(deg) < 5 || Math.abs(Math.abs(deg) - 180) < 5) endPt = { x: last.x, y: first.y };
    else if (Math.abs(Math.abs(deg) - 90) < 5) endPt = { x: first.x, y: last.y };
    return { kind: 'line', points: [{ x: first.x, y: first.y }, endPt] };
  }

  // 2. Closed shape (Circle vs Triangle / Quad)
  if (endDist < diag * 0.34 && pathLen > diag * 2.1) {
    // Fit circle using bounding center & mean radius
    const cx = (minX + maxX) / 2;
    const cy = (minY + maxY) / 2;
    let sumR = 0;
    for (const p of points) sumR += Math.hypot(p.x - cx, p.y - cy);
    const avgR = sumR / points.length;
    let maxRadErr = 0;
    for (const p of points) {
      const err = Math.abs(Math.hypot(p.x - cx, p.y - cy) - avgR);
      if (err > maxRadErr) maxRadErr = err;
    }
    const aspect = (maxX - minX) / Math.max(1, maxY - minY);
    if (maxRadErr < avgR * 0.24 && aspect > 0.72 && aspect < 1.38) {
      return { kind: 'circle', cx, cy, r: avgR };
    }

    // Polygon via RDP
    const simplified = rdpSimplify(points, Math.max(12, diag * 0.09));
    // Remove closing duplicate vertex
    if (simplified.length >= 4 && dist(simplified[0], simplified[simplified.length - 1]) < diag * 0.25) {
      simplified.pop();
    }
    if (simplified.length === 3 || simplified.length === 4) {
      return { kind: 'polygon', points: simplified };
    }
  }

  return null;
}

// ── Hit-Testing & Lasso Selection ───────────────────────
export function strokeHitsPoint(stroke: InkStroke, pt: Point2D, radius: number): boolean {
  if (stroke.snapped) {
    if (stroke.snapped.kind === 'circle' && stroke.snapped.cx !== undefined && stroke.snapped.cy !== undefined && stroke.snapped.r !== undefined) {
      const d = Math.abs(Math.hypot(pt.x - stroke.snapped.cx, pt.y - stroke.snapped.cy) - stroke.snapped.r);
      return d <= radius + stroke.size;
    }
    if (stroke.snapped.points && stroke.snapped.points.length >= 2) {
      const pts = stroke.snapped.points;
      for (let i = 0; i < pts.length - 1; i++) {
        if (pointToSegmentDist(pt, pts[i], pts[i + 1]) <= radius + stroke.size) return true;
      }
      if (stroke.snapped.kind === 'polygon' && pointToSegmentDist(pt, pts[pts.length - 1], pts[0]) <= radius + stroke.size) return true;
      return false;
    }
  }
  const thresh = radius + stroke.size * 0.8;
  for (let i = 0; i < stroke.points.length; i += 2) {
    if (Math.hypot(stroke.points[i].x - pt.x, stroke.points[i].y - pt.y) <= thresh) return true;
  }
  return false;
}

export function pointInPolygon(pt: Point2D, poly: Point2D[]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i].x, yi = poly[i].y;
    const xj = poly[j].x, yj = poly[j].y;
    const intersect = yi > pt.y !== yj > pt.y && pt.x < ((xj - xi) * (pt.y - yi)) / (yj - yi + 1e-9) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

export function getStrokesBounds(strokes: InkStroke[]): { minX: number; minY: number; maxX: number; maxY: number } | null {
  if (!strokes.length) return null;
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const s of strokes) {
    const pad = s.size * 1.5;
    if (s.snapped?.kind === 'circle' && s.snapped.cx !== undefined && s.snapped.cy !== undefined && s.snapped.r !== undefined) {
      minX = Math.min(minX, s.snapped.cx - s.snapped.r - pad);
      maxX = Math.max(maxX, s.snapped.cx + s.snapped.r + pad);
      minY = Math.min(minY, s.snapped.cy - s.snapped.r - pad);
      maxY = Math.max(maxY, s.snapped.cy + s.snapped.r + pad);
    } else {
      const pts = s.snapped?.points || s.points;
      for (const p of pts) {
        if (p.x - pad < minX) minX = p.x - pad;
        if (p.x + pad > maxX) maxX = p.x + pad;
        if (p.y - pad < minY) minY = p.y - pad;
        if (p.y + pad > maxY) maxY = p.y + pad;
      }
    }
  }
  if (!Number.isFinite(minX)) return null;
  return { minX, minY, maxX, maxY };
}

// ── Lasso Ink → PNG DataURL (2x HiRes for SMP LaTeX-OCR) ─
export function rasterizeStrokesForOCR(strokes: InkStroke[]): { dataUrl: string; bounds: { minX: number; minY: number; maxX: number; maxY: number } } | null {
  const bounds = getStrokesBounds(strokes);
  if (!bounds) return null;
  const pad = 28;
  const w = Math.max(60, bounds.maxX - bounds.minX + pad * 2);
  const h = Math.max(40, bounds.maxY - bounds.minY + pad * 2);
  const scale = 2;

  const canvas = document.createElement('canvas');
  canvas.width = Math.round(w * scale);
  canvas.height = Math.round(h * scale);
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.scale(scale, scale);
  ctx.translate(-bounds.minX + pad, -bounds.minY + pad);

  for (const s of strokes) {
    // Force dark high-contrast ink on white for optimal OCR recognition
    renderInkStroke(ctx, { ...s, color: '#111111', opacity: 1 }, false);
  }

  return { dataUrl: canvas.toDataURL('image/png'), bounds };
}
