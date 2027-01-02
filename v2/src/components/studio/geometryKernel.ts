// ========================================================
//   SMP Studio — Dynamic Euclidean Geometry Kernel
//   Constraint Dependency DAG · 60fps Drag · Smart Labels
// ========================================================
import type { GeoObject, Point2D } from './types';

export type EvaluatedGeo =
  | { kind: 'point'; x: number; y: number; label: string; isFree: boolean; color: string }
  | { kind: 'segment'; a: Point2D; b: Point2D; dashed: boolean; color: string; tickMarks?: 0 | 1 | 2 | 3; parallelArrow?: boolean }
  | { kind: 'ray'; a: Point2D; dx: number; dy: number; dashed: boolean; color: string }
  | {
      kind: 'line';
      p: Point2D;
      dx: number; // unit direction vector
      dy: number;
      dashed: boolean;
      color: string;
      foot?: Point2D;
      rightAngleFrom?: Point2D;
    }
  | { kind: 'circle'; cx: number; cy: number; r: number; dashed: boolean; color: string }
  | { kind: 'triangleFill'; a: Point2D; b: Point2D; c: Point2D; color: string; opacity: number }
  | { kind: 'lengthMeasure'; a: Point2D; b: Point2D; value: number; color: string }
  | { kind: 'angleMeasure'; a: Point2D; b: Point2D; c: Point2D; deg: number; color: string };

const EPS = 1e-7;

function norm(dx: number, dy: number): { dx: number; dy: number } | null {
  const len = Math.hypot(dx, dy);
  if (len < EPS) return null;
  return { dx: dx / len, dy: dy / len };
}

function getPoint(map: Map<string, EvaluatedGeo>, id: string): Point2D | null {
  const item = map.get(id);
  if (item && item.kind === 'point') return { x: item.x, y: item.y };
  return null;
}

function getLine(map: Map<string, EvaluatedGeo>, id: string): { p: Point2D; dx: number; dy: number } | null {
  const item = map.get(id);
  if (!item) return null;
  if (item.kind === 'line') return { p: item.p, dx: item.dx, dy: item.dy };
  if (item.kind === 'ray') return { p: item.a, dx: item.dx, dy: item.dy };
  if (item.kind === 'segment') {
    const u = norm(item.b.x - item.a.x, item.b.y - item.a.y);
    if (!u) return null;
    return { p: item.a, dx: u.dx, dy: u.dy };
  }
  return null;
}

function intersectLineLine(
  l1: { p: Point2D; dx: number; dy: number },
  l2: { p: Point2D; dx: number; dy: number }
): Point2D | null {
  const det = l1.dx * l2.dy - l1.dy * l2.dx;
  if (Math.abs(det) < EPS) return null;
  const rx = l2.p.x - l1.p.x;
  const ry = l2.p.y - l1.p.y;
  const t = (rx * l2.dy - ry * l2.dx) / det;
  return { x: l1.p.x + t * l1.dx, y: l1.p.y + t * l1.dy };
}

function intersectLineCircle(
  line: { p: Point2D; dx: number; dy: number },
  circle: { cx: number; cy: number; r: number }
): Point2D[] {
  const fx = line.p.x - circle.cx;
  const fy = line.p.y - circle.cy;
  const b = 2 * (fx * line.dx + fy * line.dy);
  const c = fx * fx + fy * fy - circle.r * circle.r;
  const disc = b * b - 4 * c;
  if (disc < -EPS) return [];
  const sqrtD = Math.sqrt(Math.max(0, disc));
  const t1 = (-b - sqrtD) / 2;
  const t2 = (-b + sqrtD) / 2;
  const pts: Point2D[] = [{ x: line.p.x + t1 * line.dx, y: line.p.y + t1 * line.dy }];
  if (sqrtD > EPS) pts.push({ x: line.p.x + t2 * line.dx, y: line.p.y + t2 * line.dy });
  return pts;
}

function intersectCircleCircle(
  c1: { cx: number; cy: number; r: number },
  c2: { cx: number; cy: number; r: number }
): Point2D[] {
  const dx = c2.cx - c1.cx;
  const dy = c2.cy - c1.cy;
  const d = Math.hypot(dx, dy);
  if (d < EPS || d > c1.r + c2.r + EPS || d < Math.abs(c1.r - c2.r) - EPS) return [];
  const a = (c1.r * c1.r - c2.r * c2.r + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, c1.r * c1.r - a * a));
  const xm = c1.cx + (a * dx) / d;
  const ym = c1.cy + (a * dy) / d;
  const rx = (-dy * h) / d;
  const ry = (dx * h) / d;
  const pts: Point2D[] = [{ x: xm + rx, y: ym + ry }];
  if (h > EPS) pts.push({ x: xm - rx, y: ym - ry });
  return pts;
}

function computeCircumcircle(a: Point2D, b: Point2D, c: Point2D): { cx: number; cy: number; r: number } | null {
  const d = 2 * (a.x * (b.y - c.y) + b.x * (c.y - a.y) + c.x * (a.y - b.y));
  if (Math.abs(d) < EPS) return null;
  const a2 = a.x * a.x + a.y * a.y;
  const b2 = b.x * b.x + b.y * b.y;
  const c2 = c.x * c.x + c.y * c.y;
  const cx = (a2 * (b.y - c.y) + b2 * (c.y - a.y) + c2 * (a.y - b.y)) / d;
  const cy = (a2 * (c.x - b.x) + b2 * (a.x - c.x) + c2 * (b.x - a.x)) / d;
  return { cx, cy, r: Math.hypot(cx - a.x, cy - a.y) };
}

function computeIncircle(a: Point2D, b: Point2D, c: Point2D): { cx: number; cy: number; r: number } | null {
  const la = Math.hypot(b.x - c.x, b.y - c.y);
  const lb = Math.hypot(a.x - c.x, a.y - c.y);
  const lc = Math.hypot(a.x - b.x, a.y - b.y);
  const peri = la + lb + lc;
  if (peri < EPS) return null;
  const cx = (la * a.x + lb * b.x + lc * c.x) / peri;
  const cy = (la * a.y + lb * b.y + lc * c.y) / peri;
  const area2 = Math.abs((b.x - a.x) * (c.y - a.y) - (c.x - a.x) * (b.y - a.y));
  const r = area2 / peri;
  if (r < EPS) return null;
  return { cx, cy, r };
}

function computeOrthocenter(a: Point2D, b: Point2D, c: Point2D): Point2D | null {
  const uBC = norm(c.x - b.x, c.y - b.y);
  const uAC = norm(c.x - a.x, c.y - a.y);
  if (!uBC || !uAC) return null;
  return intersectLineLine(
    { p: a, dx: -uBC.dy, dy: uBC.dx },
    { p: b, dx: -uAC.dy, dy: uAC.dx }
  );
}

export function evaluateGeoScene(objects: GeoObject[], defaultColor = '#1d2b3a'): Map<string, EvaluatedGeo> {
  const map = new Map<string, EvaluatedGeo>();

  for (const obj of objects) {
    const color = obj.color || defaultColor;
    switch (obj.kind) {
      case 'freePoint':
        map.set(obj.id, { kind: 'point', x: obj.x, y: obj.y, label: obj.label, isFree: true, color });
        break;

      case 'pointOnObject': {
        const tgt = map.get(obj.targetId);
        if (tgt?.kind === 'segment') {
          const t = Math.max(0, Math.min(1, obj.param));
          map.set(obj.id, {
            kind: 'point',
            x: tgt.a.x + (tgt.b.x - tgt.a.x) * t,
            y: tgt.a.y + (tgt.b.y - tgt.a.y) * t,
            label: obj.label,
            isFree: true,
            color,
          });
        } else if (tgt?.kind === 'line') {
          map.set(obj.id, {
            kind: 'point',
            x: tgt.p.x + tgt.dx * obj.param,
            y: tgt.p.y + tgt.dy * obj.param,
            label: obj.label,
            isFree: true,
            color,
          });
        } else if (tgt?.kind === 'circle') {
          map.set(obj.id, {
            kind: 'point',
            x: tgt.cx + Math.cos(obj.param) * tgt.r,
            y: tgt.cy + Math.sin(obj.param) * tgt.r,
            label: obj.label,
            isFree: true,
            color,
          });
        }
        break;
      }

      case 'midpoint': {
        const a = getPoint(map, obj.aId);
        const b = getPoint(map, obj.bId);
        if (a && b) {
          map.set(obj.id, {
            kind: 'point',
            x: (a.x + b.x) / 2,
            y: (a.y + b.y) / 2,
            label: obj.label,
            isFree: false,
            color,
          });
        }
        break;
      }

      case 'circleCenter': {
        const c = map.get(obj.circleId);
        if (c && c.kind === 'circle') {
          map.set(obj.id, {
            kind: 'point',
            x: c.cx,
            y: c.cy,
            label: obj.label,
            isFree: false,
            color,
          });
        }
        break;
      }

      case 'specialPoint': {
        const a = getPoint(map, obj.aId);
        const b = getPoint(map, obj.bId);
        const c = getPoint(map, obj.cId);
        if (!a || !b || !c) break;
        let pt: Point2D | null = null;
        if (obj.special === 'centroid') {
          pt = { x: (a.x + b.x + c.x) / 3, y: (a.y + b.y + c.y) / 3 };
        } else if (obj.special === 'circumcenter') {
          const cc = computeCircumcircle(a, b, c);
          if (cc) pt = { x: cc.cx, y: cc.cy };
        } else if (obj.special === 'incenter') {
          const ic = computeIncircle(a, b, c);
          if (ic) pt = { x: ic.cx, y: ic.cy };
        } else if (obj.special === 'orthocenter') {
          pt = computeOrthocenter(a, b, c);
        } else if (obj.special === 'lemoine') {
          const a2 = Math.pow(b.x - c.x, 2) + Math.pow(b.y - c.y, 2);
          const b2 = Math.pow(c.x - a.x, 2) + Math.pow(c.y - a.y, 2);
          const c2 = Math.pow(a.x - b.x, 2) + Math.pow(a.y - b.y, 2);
          const s = a2 + b2 + c2;
          if (s > EPS) pt = { x: (a2 * a.x + b2 * b.x + c2 * c.x) / s, y: (a2 * a.y + b2 * b.y + c2 * c.y) / s };
        } else if (obj.special === 'ninepointcenter') {
          const cc = computeCircumcircle(a, b, c);
          if (cc) {
            const hx = a.x + b.x + c.x - 2 * cc.cx;
            const hy = a.y + b.y + c.y - 2 * cc.cy;
            pt = { x: (cc.cx + hx) / 2, y: (cc.cy + hy) / 2 };
          }
        } else if (obj.special === 'kosnita') {
          const cc = computeCircumcircle(a, b, c);
          if (cc) {
            const o = { x: cc.cx, y: cc.cy };
            const oa = computeCircumcircle(o, b, c);
            const ob = computeCircumcircle(o, c, a);
            if (oa && ob) {
              const u1 = norm(oa.cx - a.x, oa.cy - a.y);
              const u2 = norm(ob.cx - b.x, ob.cy - b.y);
              if (u1 && u2) {
                pt = intersectLineLine({ p: a, dx: u1.dx, dy: u1.dy }, { p: b, dx: u2.dx, dy: u2.dy });
              }
            }
          }
        } else if (obj.special === 'feuerbach') {
          const cc = computeCircumcircle(a, b, c);
          const ic = computeIncircle(a, b, c);
          if (cc && ic) {
            const nx = (a.x + b.x + c.x - cc.cx) / 2;
            const ny = (a.y + b.y + c.y - cc.cy) / 2;
            const dx = ic.cx - nx;
            const dy = ic.cy - ny;
            const d = Math.hypot(dx, dy);
            if (d > EPS) {
              const r9 = cc.r / 2;
              pt = { x: nx + (dx / d) * r9, y: ny + (dy / d) * r9 };
            } else {
              pt = { x: (b.x + c.x) / 2, y: (b.y + c.y) / 2 };
            }
          }
        }
        if (pt) {
          map.set(obj.id, { kind: 'point', x: pt.x, y: pt.y, label: obj.label, isFree: false, color });
        }
        break;
      }

      case 'segment': {
        const a = getPoint(map, obj.aId);
        const b = getPoint(map, obj.bId);
        if (a && b) {
          map.set(obj.id, {
            kind: 'segment',
            a,
            b,
            dashed: !!obj.dashed,
            color,
            tickMarks: obj.tickMarks,
            parallelArrow: obj.parallelArrow,
          });
        }
        break;
      }

      case 'line': {
        const a = getPoint(map, obj.aId);
        const b = getPoint(map, obj.bId);
        if (a && b) {
          const u = norm(b.x - a.x, b.y - a.y);
          if (u) map.set(obj.id, { kind: 'line', p: a, dx: u.dx, dy: u.dy, dashed: !!obj.dashed, color });
        }
        break;
      }

      case 'ray': {
        const a = getPoint(map, obj.aId);
        const b = getPoint(map, obj.bId);
        if (a && b) {
          const u = norm(b.x - a.x, b.y - a.y);
          if (u) map.set(obj.id, { kind: 'ray', a, dx: u.dx, dy: u.dy, dashed: !!obj.dashed, color });
        }
        break;
      }

      case 'perpLine': {
        const pt = getPoint(map, obj.pointId);
        const line = getLine(map, obj.lineId);
        if (pt && line) {
          const perpDx = -line.dy;
          const perpDy = line.dx;
          const foot = intersectLineLine(line, { p: pt, dx: perpDx, dy: perpDy }) || undefined;
          map.set(obj.id, {
            kind: 'line',
            p: pt,
            dx: perpDx,
            dy: perpDy,
            dashed: !!obj.dashed,
            color,
            foot,
            rightAngleFrom: obj.rightAngle !== false ? pt : undefined,
          });
        }
        break;
      }

      case 'parallelLine': {
        const pt = getPoint(map, obj.pointId);
        const line = getLine(map, obj.lineId);
        if (pt && line) {
          map.set(obj.id, { kind: 'line', p: pt, dx: line.dx, dy: line.dy, dashed: !!obj.dashed, color });
        }
        break;
      }

      case 'perpBisector': {
        const a = getPoint(map, obj.aId);
        const b = getPoint(map, obj.bId);
        if (a && b) {
          const u = norm(b.x - a.x, b.y - a.y);
          if (u) {
            const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
            map.set(obj.id, {
              kind: 'line',
              p: mid,
              dx: -u.dy,
              dy: u.dx,
              dashed: obj.dashed ?? true,
              color,
              foot: mid,
            });
          }
        }
        break;
      }

      case 'circleCenterPoint': {
        const c = getPoint(map, obj.centerId);
        const t = getPoint(map, obj.throughId);
        if (c && t) {
          const r = Math.hypot(t.x - c.x, t.y - c.y);
          if (r > EPS) map.set(obj.id, { kind: 'circle', cx: c.x, cy: c.y, r, dashed: !!obj.dashed, color });
        }
        break;
      }

      case 'circumcircle': {
        const a = getPoint(map, obj.aId);
        const b = getPoint(map, obj.bId);
        const c = getPoint(map, obj.cId);
        if (a && b && c) {
          const cc = computeCircumcircle(a, b, c);
          if (cc) map.set(obj.id, { kind: 'circle', cx: cc.cx, cy: cc.cy, r: cc.r, dashed: !!obj.dashed, color });
        }
        break;
      }

      case 'incircle': {
        const a = getPoint(map, obj.aId);
        const b = getPoint(map, obj.bId);
        const c = getPoint(map, obj.cId);
        if (a && b && c) {
          const ic = computeIncircle(a, b, c);
          if (ic) map.set(obj.id, { kind: 'circle', cx: ic.cx, cy: ic.cy, r: ic.r, dashed: !!obj.dashed, color });
        }
        break;
      }

      case 'excircle': {
        const a = getPoint(map, obj.aId);
        const b = getPoint(map, obj.bId);
        const c = getPoint(map, obj.cId);
        if (a && b && c) {
          const la = Math.hypot(b.x - c.x, b.y - c.y);
          const lb = Math.hypot(c.x - a.x, c.y - a.y);
          const lc = Math.hypot(a.x - b.x, a.y - b.y);
          const denom = -la + lb + lc;
          if (Math.abs(denom) > EPS) {
            const cx = (-la * a.x + lb * b.x + lc * c.x) / denom;
            const cy = (-la * a.y + lb * b.y + lc * c.y) / denom;
            const area2 = Math.abs((b.x - a.x) * (c.y - a.y) - (c.x - a.x) * (b.y - a.y));
            map.set(obj.id, { kind: 'circle', cx, cy, r: area2 / Math.abs(denom), dashed: !!obj.dashed, color });
          }
        }
        break;
      }

      case 'mixtilinearIncircle': {
        const a = getPoint(map, obj.aId);
        const b = getPoint(map, obj.bId);
        const c = getPoint(map, obj.cId);
        if (a && b && c) {
          const ic = computeIncircle(a, b, c);
          const u1 = norm(b.x - a.x, b.y - a.y);
          const u2 = norm(c.x - a.x, c.y - a.y);
          if (ic && u1 && u2) {
            const cosA = Math.max(-0.999999, Math.min(0.999999, u1.dx * u2.dx + u1.dy * u2.dy));
            const cos2HalfA = (1 + cosA) / 2;
            if (cos2HalfA > EPS) {
              const k = 1 / cos2HalfA;
              const cx = a.x + k * (ic.cx - a.x);
              const cy = a.y + k * (ic.cy - a.y);
              map.set(obj.id, { kind: 'circle', cx, cy, r: ic.r * k, dashed: !!obj.dashed, color: obj.color || '#0284c7' });
            }
          }
        }
        break;
      }

      case 'pedalCircle': {
        const p = getPoint(map, obj.pId);
        const a = getPoint(map, obj.aId);
        const b = getPoint(map, obj.bId);
        const c = getPoint(map, obj.cId);
        if (p && a && b && c) {
          const proj = (pt: Point2D, u: Point2D, v: Point2D): Point2D => {
            const dx = v.x - u.x, dy = v.y - u.y;
            const l2 = dx * dx + dy * dy;
            if (l2 < EPS) return u;
            const t = ((pt.x - u.x) * dx + (pt.y - u.y) * dy) / l2;
            return { x: u.x + t * dx, y: u.y + t * dy };
          };
          const pa = proj(p, b, c), pb = proj(p, c, a), pc = proj(p, a, b);
          const cc = computeCircumcircle(pa, pb, pc);
          if (cc) map.set(obj.id, { kind: 'circle', cx: cc.cx, cy: cc.cy, r: cc.r, dashed: obj.dashed ?? true, color: obj.color || '#0d9488' });
        }
        break;
      }

      case 'simsonLine': {
        const p = getPoint(map, obj.pId);
        const a = getPoint(map, obj.aId);
        const b = getPoint(map, obj.bId);
        const c = getPoint(map, obj.cId);
        if (p && a && b && c) {
          const proj = (pt: Point2D, u: Point2D, v: Point2D): Point2D => {
            const dx = v.x - u.x, dy = v.y - u.y;
            const l2 = dx * dx + dy * dy;
            if (l2 < EPS) return u;
            const t = ((pt.x - u.x) * dx + (pt.y - u.y) * dy) / l2;
            return { x: u.x + t * dx, y: u.y + t * dy };
          };
          const pa = proj(p, b, c), pb = proj(p, c, a), pc = proj(p, a, b);
          const dir = norm(pb.x - pc.x, pb.y - pc.y) || norm(pa.x - pb.x, pa.y - pb.y);
          if (dir) map.set(obj.id, { kind: 'line', p: pb, dx: dir.dx, dy: dir.dy, dashed: obj.dashed ?? true, color: obj.color || '#d97706' });
        }
        break;
      }

      case 'steinerLine': {
        const p = getPoint(map, obj.pId);
        const a = getPoint(map, obj.aId);
        const b = getPoint(map, obj.bId);
        const c = getPoint(map, obj.cId);
        if (p && a && b && c) {
          const refl = (pt: Point2D, u: Point2D, v: Point2D): Point2D => {
            const dx = v.x - u.x, dy = v.y - u.y;
            const l2 = dx * dx + dy * dy;
            if (l2 < EPS) return pt;
            const t = ((pt.x - u.x) * dx + (pt.y - u.y) * dy) / l2;
            const hx = u.x + t * dx, hy = u.y + t * dy;
            return { x: 2 * hx - pt.x, y: 2 * hy - pt.y };
          };
          const ra = refl(p, b, c), rb = refl(p, c, a), rc = refl(p, a, b);
          const dir = norm(rb.x - rc.x, rb.y - rc.y) || norm(ra.x - rb.x, ra.y - rb.y);
          if (dir) map.set(obj.id, { kind: 'line', p: rb, dx: dir.dx, dy: dir.dy, dashed: obj.dashed ?? true, color: obj.color || '#9333ea' });
        }
        break;
      }

      case 'antiSteinerPoint': {
        const p = getPoint(map, obj.pId);
        const a = getPoint(map, obj.aId);
        const b = getPoint(map, obj.bId);
        const c = getPoint(map, obj.cId);
        if (p && a && b && c) {
          const h = computeOrthocenter(a, b, c);
          if (h) {
            const refl = (pt: Point2D, u: Point2D, v: Point2D): Point2D => {
              const dx = v.x - u.x, dy = v.y - u.y;
              const l2 = dx * dx + dy * dy;
              if (l2 < EPS) return pt;
              const t = ((pt.x - u.x) * dx + (pt.y - u.y) * dy) / l2;
              const hx = u.x + t * dx, hy = u.y + t * dy;
              return { x: 2 * hx - pt.x, y: 2 * hy - pt.y };
            };
            const ha = refl(h, b, c), pa = refl(p, b, c);
            const hb = refl(h, c, a), pb = refl(p, c, a);
            const d1 = norm(pa.x - ha.x, pa.y - ha.y);
            const d2 = norm(pb.x - hb.x, pb.y - hb.y);
            if (d1 && d2) {
              const pt = intersectLineLine({ p: ha, dx: d1.dx, dy: d1.dy }, { p: hb, dx: d2.dx, dy: d2.dy });
              if (pt) map.set(obj.id, { kind: 'point', x: pt.x, y: pt.y, label: obj.label, isFree: false, color: obj.color || '#e11d48' });
            }
          }
        }
        break;
      }

      case 'spiralSimPoint': {
        const o = getPoint(map, obj.centerId);
        const a = getPoint(map, obj.fromId);
        const b = getPoint(map, obj.toId);
        const p = getPoint(map, obj.pointId);
        if (o && a && b && p) {
          const ax = a.x - o.x, ay = a.y - o.y;
          const bx = b.x - o.x, by = b.y - o.y;
          const a2 = ax * ax + ay * ay;
          if (a2 > EPS) {
            // Unified Homothety + Spiral Similarity: O + ((B - O) / (A - O)) * (P - O)
            const re = (bx * ax + by * ay) / a2;
            const im = (by * ax - bx * ay) / a2;
            const px = p.x - o.x, py = p.y - o.y;
            map.set(obj.id, {
              kind: 'point',
              x: o.x + (re * px - im * py),
              y: o.y + (re * py + im * px),
              label: obj.label,
              isFree: false,
              color: obj.color || '#0284c7',
            });
          }
        }
        break;
      }

      case 'reflectPoint': {
        const o = getPoint(map, obj.centerId);
        const p = getPoint(map, obj.pointId);
        if (o && p) {
          map.set(obj.id, { kind: 'point', x: 2 * o.x - p.x, y: 2 * o.y - p.y, label: obj.label, isFree: false, color: obj.color || '#0d9488' });
        }
        break;
      }

      case 'reflectLine': {
        const a = getPoint(map, obj.aId);
        const b = getPoint(map, obj.bId);
        const p = getPoint(map, obj.pointId);
        if (a && b && p) {
          const dx = b.x - a.x, dy = b.y - a.y;
          const l2 = dx * dx + dy * dy;
          if (l2 > EPS) {
            const t = ((p.x - a.x) * dx + (p.y - a.y) * dy) / l2;
            const hx = a.x + t * dx, hy = a.y + t * dy;
            map.set(obj.id, { kind: 'point', x: 2 * hx - p.x, y: 2 * hy - p.y, label: obj.label, isFree: false, color: obj.color || '#7c3aed' });
          }
        }
        break;
      }

      case 'triangleFill': {
        const a = getPoint(map, obj.aId);
        const b = getPoint(map, obj.bId);
        const c = getPoint(map, obj.cId);
        if (a && b && c) {
          map.set(obj.id, { kind: 'triangleFill', a, b, c, color: obj.color || '#009eb3', opacity: obj.opacity ?? 0.16 });
        }
        break;
      }

      case 'angleBisectorLines': {
        const l1 = getLine(map, obj.l1Id);
        const l2 = getLine(map, obj.l2Id);
        if (l1 && l2) {
          const inter = intersectLineLine(l1, l2);
          if (inter) {
            const dot = l1.dx * l2.dx + l1.dy * l2.dy;
            const s = dot < 0 ? -1 : 1;
            const dir = norm(l1.dx + s * l2.dx, l1.dy + s * l2.dy);
            if (dir) {
              map.set(obj.id, { kind: 'line', p: inter, dx: dir.dx, dy: dir.dy, dashed: !!obj.dashed, color });
            }
          }
        }
        break;
      }

      case 'ninePointCircle': {
        const a = getPoint(map, obj.aId);
        const b = getPoint(map, obj.bId);
        const c = getPoint(map, obj.cId);
        if (a && b && c) {
          const m1 = { x: (b.x + c.x) / 2, y: (b.y + c.y) / 2 };
          const m2 = { x: (c.x + a.x) / 2, y: (c.y + a.y) / 2 };
          const m3 = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
          const nc = computeCircumcircle(m1, m2, m3);
          if (nc) map.set(obj.id, { kind: 'circle', cx: nc.cx, cy: nc.cy, r: nc.r, dashed: obj.dashed ?? true, color: obj.color || '#7c3aed' });
        }
        break;
      }

      case 'eulerLine': {
        const a = getPoint(map, obj.aId);
        const b = getPoint(map, obj.bId);
        const c = getPoint(map, obj.cId);
        if (a && b && c) {
          const cc = computeCircumcircle(a, b, c);
          const g = { x: (a.x + b.x + c.x) / 3, y: (a.y + b.y + c.y) / 3 };
          if (cc) {
            const u = norm(g.x - cc.cx, g.y - cc.cy);
            if (u) map.set(obj.id, { kind: 'line', p: g, dx: u.dx, dy: u.dy, dashed: obj.dashed ?? true, color: obj.color || '#009eb3' });
          }
        }
        break;
      }

      case 'radicalAxis': {
        const c1 = map.get(obj.c1Id);
        const c2 = map.get(obj.c2Id);
        if (c1?.kind === 'circle' && c2?.kind === 'circle') {
          const dx = c2.cx - c1.cx;
          const dy = c2.cy - c1.cy;
          const d = Math.hypot(dx, dy);
          if (d > EPS) {
            const a = (c1.r * c1.r - c2.r * c2.r + d * d) / (2 * d);
            const ux = dx / d;
            const uy = dy / d;
            const p = { x: c1.cx + ux * a, y: c1.cy + uy * a };
            map.set(obj.id, { kind: 'line', p, dx: -uy, dy: ux, dashed: obj.dashed ?? true, color: obj.color || '#dc2626' });
          }
        }
        break;
      }

      case 'invertPoint': {
        const pt = getPoint(map, obj.pointId);
        const cir = map.get(obj.circleId);
        if (pt && cir?.kind === 'circle') {
          const dx = pt.x - cir.cx;
          const dy = pt.y - cir.cy;
          const d2 = dx * dx + dy * dy;
          if (d2 > EPS) {
            const k = (cir.r * cir.r) / d2;
            map.set(obj.id, {
              kind: 'point',
              x: cir.cx + dx * k,
              y: cir.cy + dy * k,
              label: obj.label,
              isFree: false,
              color: obj.color || '#7c3aed',
            });
          }
        }
        break;
      }

      case 'intersection': {
        const g1 = map.get(obj.obj1Id);
        const g2 = map.get(obj.obj2Id);
        if (!g1 || !g2) break;
        const l1 = getLine(map, obj.obj1Id);
        const l2 = getLine(map, obj.obj2Id);
        let pt: Point2D | null = null;
        if (l1 && l2) {
          pt = intersectLineLine(l1, l2);
        } else if (l1 && g2.kind === 'circle') {
          const pts = intersectLineCircle(l1, g2);
          pt = pts[obj.branch] || pts[0] || null;
        } else if (g1.kind === 'circle' && l2) {
          const pts = intersectLineCircle(l2, g1);
          pt = pts[obj.branch] || pts[0] || null;
        } else if (g1.kind === 'circle' && g2.kind === 'circle') {
          const pts = intersectCircleCircle(g1, g2);
          pt = pts[obj.branch] || pts[0] || null;
        }
        if (pt) {
          map.set(obj.id, { kind: 'point', x: pt.x, y: pt.y, label: obj.label, isFree: false, color });
        }
        break;
      }

      case 'tangentLine': {
        const pt = getPoint(map, obj.pointId);
        const c = map.get(obj.circleId);
        if (pt && c && c.kind === 'circle') {
          const dx = pt.x - c.cx;
          const dy = pt.y - c.cy;
          const d = Math.hypot(dx, dy);
          if (d > c.r + 0.5) {
            const baseAng = Math.atan2(dy, dx);
            const delta = Math.acos(Math.max(-1, Math.min(1, c.r / d)));
            const ang = obj.branch === 0 ? baseAng + delta : baseAng - delta;
            const tx = c.cx + c.r * Math.cos(ang);
            const ty = c.cy + c.r * Math.sin(ang);
            const u = norm(tx - pt.x, ty - pt.y);
            if (u) map.set(obj.id, { kind: 'line', p: pt, dx: u.dx, dy: u.dy, dashed: !!obj.dashed, color });
          } else if (Math.abs(d - c.r) <= 0.5 && obj.branch === 0 && d > 1e-3) {
            const u = norm(-dy, dx);
            if (u) map.set(obj.id, { kind: 'line', p: pt, dx: u.dx, dy: u.dy, dashed: !!obj.dashed, color });
          }
        }
        break;
      }

      case 'polarLine': {
        const pt = getPoint(map, obj.pointId);
        const c = map.get(obj.circleId);
        if (pt && c && c.kind === 'circle') {
          const dx = pt.x - c.cx;
          const dy = pt.y - c.cy;
          const d2 = dx * dx + dy * dy;
          if (d2 > 1e-4) {
            const k = (c.r * c.r) / d2;
            const px = c.cx + dx * k;
            const py = c.cy + dy * k;
            const u = norm(-dy, dx);
            if (u) map.set(obj.id, { kind: 'line', p: { x: px, y: py }, dx: u.dx, dy: u.dy, dashed: !!obj.dashed, color });
          }
        }
        break;
      }

      case 'polePoint': {
        const ln = getLine(map, obj.lineId);
        const c = map.get(obj.circleId);
        if (ln && c && c.kind === 'circle') {
          const proj = (c.cx - ln.p.x) * ln.dx + (c.cy - ln.p.y) * ln.dy;
          const hx = ln.p.x + proj * ln.dx;
          const hy = ln.p.y + proj * ln.dy;
          const dx = hx - c.cx;
          const dy = hy - c.cy;
          const d2 = dx * dx + dy * dy;
          if (d2 > 1e-4) {
            const k = (c.r * c.r) / d2;
            map.set(obj.id, {
              kind: 'point',
              x: c.cx + dx * k,
              y: c.cy + dy * k,
              label: obj.label,
              isFree: false,
              color,
            });
          }
        }
        break;
      }

      case 'lengthMeasure': {
        const a = getPoint(map, obj.aId);
        const b = getPoint(map, obj.bId);
        if (a && b) {
          const pxLen = Math.hypot(b.x - a.x, b.y - a.y);
          map.set(obj.id, { kind: 'lengthMeasure', a, b, value: pxLen / 40, color });
        }
        break;
      }

      case 'angleMeasure': {
        const a = getPoint(map, obj.aId);
        const b = getPoint(map, obj.bId);
        const c = getPoint(map, obj.cId);
        if (a && b && c) {
          const u1 = norm(a.x - b.x, a.y - b.y);
          const u2 = norm(c.x - b.x, c.y - b.y);
          if (u1 && u2) {
            const cos = Math.max(-1, Math.min(1, u1.dx * u2.dx + u1.dy * u2.dy));
            const deg = (Math.acos(cos) * 180) / Math.PI;
            map.set(obj.id, { kind: 'angleMeasure', a, b, c, deg, color });
          }
        }
        break;
      }
    }
    if ((obj as { hidden?: boolean }).hidden) {
      const ev = map.get(obj.id);
      if (ev) (ev as { hidden?: boolean }).hidden = true;
    }
    if ((obj as { hideLabel?: boolean }).hideLabel) {
      const ev = map.get(obj.id);
      if (ev) (ev as { hideLabel?: boolean }).hideLabel = true;
    }
    if (typeof (obj as { strokeWidth?: number }).strokeWidth === 'number') {
      const ev = map.get(obj.id);
      if (ev) (ev as { strokeWidth?: number }).strokeWidth = (obj as { strokeWidth?: number }).strokeWidth;
    }
    if (typeof (obj as { opacity?: number }).opacity === 'number') {
      const ev = map.get(obj.id);
      if (ev) (ev as { opacity?: number }).opacity = (obj as { opacity?: number }).opacity;
    }
    if (typeof (obj as { pointSize?: number }).pointSize === 'number') {
      const ev = map.get(obj.id);
      if (ev) (ev as { pointSize?: number }).pointSize = (obj as { pointSize?: number }).pointSize;
    }
    if (typeof (obj as { pointStyle?: string }).pointStyle === 'string') {
      const ev = map.get(obj.id);
      if (ev) (ev as { pointStyle?: string }).pointStyle = (obj as { pointStyle?: string }).pointStyle;
    }
  }

  return map;
}

export function nextPointLabel(objects: GeoObject[]): string {
  const used = new Set<string>();
  for (const o of objects) {
    if ('label' in o && o.label) used.add(o.label);
  }
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  for (const ch of letters) {
    if (!used.has(ch)) return ch;
  }
  for (let i = 1; i < 99; i++) {
    const lbl = `P_${i}`;
    if (!used.has(lbl)) return lbl;
  }
  return 'P';
}

export function hitTestGeoPoint(pt: Point2D, evaluated: Map<string, EvaluatedGeo>, radius = 16, includeHidden = false): string | null {
  let bestId: string | null = null;
  let bestDist = radius;
  for (const [id, geo] of evaluated.entries()) {
    if (geo.kind !== 'point') continue;
    if (!includeHidden && (geo as { hidden?: boolean }).hidden) continue;
    const d = Math.hypot(pt.x - geo.x, pt.y - geo.y);
    if (d < bestDist) {
      bestDist = d;
      bestId = id;
    }
  }
  return bestId;
}

export function hitTestGeoCurve(pt: Point2D, evaluated: Map<string, EvaluatedGeo>, radius = 13, includeHidden = false): string | null {
  let bestId: string | null = null;
  let bestDist = radius;
  for (const [id, geo] of evaluated.entries()) {
    if (!includeHidden && (geo as { hidden?: boolean }).hidden) continue;
    let d = Infinity;
    if (geo.kind === 'segment') {
      const dx = geo.b.x - geo.a.x;
      const dy = geo.b.y - geo.a.y;
      const lenSq = dx * dx + dy * dy;
      if (lenSq < 1) continue;
      let t = ((pt.x - geo.a.x) * dx + (pt.y - geo.a.y) * dy) / lenSq;
      t = Math.max(0, Math.min(1, t));
      d = Math.hypot(pt.x - (geo.a.x + t * dx), pt.y - (geo.a.y + t * dy));
    } else if (geo.kind === 'line') {
      d = Math.abs((pt.x - geo.p.x) * -geo.dy + (pt.y - geo.p.y) * geo.dx);
    } else if (geo.kind === 'ray') {
      const proj = (pt.x - geo.a.x) * geo.dx + (pt.y - geo.a.y) * geo.dy;
      const t = Math.max(0, proj);
      d = Math.hypot(pt.x - (geo.a.x + t * geo.dx), pt.y - (geo.a.y + t * geo.dy));
    } else if (geo.kind === 'circle') {
      d = Math.abs(Math.hypot(pt.x - geo.cx, pt.y - geo.cy) - geo.r);
    }
    if (d < bestDist) {
      bestDist = d;
      bestId = id;
    }
  }
  if (bestId) return bestId;
  // Lowest priority: point-in-triangle hit test for filled triangles (never steals clicks from edges/points)
  for (const [id, geo] of evaluated.entries()) {
    if (geo.kind !== 'triangleFill') continue;
    if (!includeHidden && (geo as { hidden?: boolean }).hidden) continue;
    const { a, b, c } = geo;
    const d1 = (pt.x - b.x) * (a.y - b.y) - (a.x - b.x) * (pt.y - b.y);
    const d2 = (pt.x - c.x) * (b.y - c.y) - (b.x - c.x) * (pt.y - c.y);
    const d3 = (pt.x - a.x) * (c.y - a.y) - (c.x - a.x) * (pt.y - a.y);
    const hasNeg = d1 < 0 || d2 < 0 || d3 < 0;
    const hasPos = d1 > 0 || d2 > 0 || d3 > 0;
    if (!(hasNeg && hasPos)) return id;
  }
  return null;
}

export function hitTestGeoLabel(
  pt: Point2D,
  evaluated: Map<string, EvaluatedGeo>,
  radius = 20,
  labelOffsets?: Map<string, { dx: number; dy: number }>
): string | null {
  for (const [id, geo] of evaluated.entries()) {
    if (geo.kind !== 'point' || !geo.label) continue;
    if ((geo as { hidden?: boolean }).hidden || (geo as { hideLabel?: boolean }).hideLabel) continue;
    const off = labelOffsets?.get(id);
    const lx = geo.x + (off?.dx ?? 8);
    const ly = geo.y + (off?.dy ?? -6);
    if (Math.hypot(pt.x - (lx + 6), pt.y - (ly - 7)) <= radius) return id;
  }
  return null;
}

export function renderGeoScene(
  ctx: CanvasRenderingContext2D,
  evaluated: Map<string, EvaluatedGeo>,
  selectedIds: string[],
  pendingIds: string[],
  labelOffsets?: Map<string, { dx: number; dy: number }>,
  cleanProofMode = false,
  showHidden = false
) {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const EXTENT = 3000;

  // 0. Draw filled triangles underneath all lines & points
  for (const [id, geo] of evaluated.entries()) {
    if (geo.kind !== 'triangleFill') continue;
    const isHidden = !!(geo as { hidden?: boolean }).hidden;
    if (isHidden && !showHidden) continue;
    const isSel = selectedIds.includes(id) || pendingIds.includes(id);
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(geo.a.x, geo.a.y);
    ctx.lineTo(geo.b.x, geo.b.y);
    ctx.lineTo(geo.c.x, geo.c.y);
    ctx.closePath();
    ctx.globalAlpha = isHidden ? 0.1 : isSel ? Math.min(0.32, geo.opacity + 0.1) : geo.opacity;
    ctx.fillStyle = geo.color || '#009eb3';
    ctx.fill();
    ctx.globalAlpha = isHidden ? 0.35 : isSel ? 0.9 : 0.45;
    if (isHidden) ctx.setLineDash([4, 3]);
    ctx.lineWidth = isSel ? 1.8 : 0.9;
    ctx.strokeStyle = geo.color || '#009eb3';
    ctx.stroke();
    ctx.restore();
  }

  // 1. Draw lines, segments, circles first (4-tier textbook black/gray hierarchy)
  for (const [id, geo] of evaluated.entries()) {
    if (geo.kind === 'point' || geo.kind === 'triangleFill') continue;
    const isHidden = !!(geo as { hidden?: boolean }).hidden;
    if (isHidden && !showHidden) continue;
    if (cleanProofMode && geo.dashed) continue;
    const isSel = selectedIds.includes(id) || pendingIds.includes(id);
    ctx.save();
    const customOpacity = (geo as { opacity?: number }).opacity;
    if (isHidden) {
      ctx.globalAlpha = 0.28;
    } else if (typeof customOpacity === 'number' && Number.isFinite(customOpacity)) {
      ctx.globalAlpha = Math.max(0.08, Math.min(1, customOpacity));
    }
    ctx.lineCap = geo.dashed ? 'butt' : 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = isSel
      ? '#009eb3'
      : geo.color && geo.color !== '#1d2b3a'
      ? geo.color
      : geo.dashed
      ? 'rgba(15, 23, 42, 0.58)'
      : geo.kind === 'circle'
      ? 'rgba(15, 23, 42, 0.86)'
      : '#0f172a';
    // LaTeX / TikZ publication hairline weights (semithick 0.6pt–0.8pt aesthetic), with optional per-object strokeWidth
    const baseW = (geo as { strokeWidth?: number }).strokeWidth;
    ctx.lineWidth = isSel ? Math.max(1.9, (baseW ?? 1.15) + 0.6) : typeof baseW === 'number' && Number.isFinite(baseW) ? baseW : geo.dashed ? 0.95 : geo.kind === 'circle' ? 1.05 : 1.15;
    if (geo.dashed) ctx.setLineDash([4.5, 3.2]);

    if (geo.kind === 'segment') {
      ctx.beginPath();
      ctx.moveTo(geo.a.x, geo.a.y);
      ctx.lineTo(geo.b.x, geo.b.y);
      ctx.stroke();

      // Dynamic equal-length tick marks & parallel chevron arrow at midpoint
      const dx = geo.b.x - geo.a.x;
      const dy = geo.b.y - geo.a.y;
      const len = Math.hypot(dx, dy);
      if (len > 22 && ((geo.tickMarks && geo.tickMarks > 0) || geo.parallelArrow)) {
        const ux = dx / len;
        const uy = dy / len;
        const nx = -uy;
        const ny = ux;
        const mx = (geo.a.x + geo.b.x) / 2;
        const my = (geo.a.y + geo.b.y) / 2;
        ctx.setLineDash([]);
        ctx.lineWidth = isSel ? 1.8 : 1.35;
        if (geo.tickMarks && geo.tickMarks > 0) {
          const n = geo.tickMarks;
          const gap = 5;
          const halfH = 6;
          for (let i = 0; i < n; i++) {
            const off = (i - (n - 1) / 2) * gap;
            const cx = mx + ux * off;
            const cy = my + uy * off;
            ctx.beginPath();
            ctx.moveTo(cx - nx * halfH, cy - ny * halfH);
            ctx.lineTo(cx + nx * halfH, cy + ny * halfH);
            ctx.stroke();
          }
        }
        if (geo.parallelArrow) {
          const shift = geo.tickMarks && geo.tickMarks > 0 ? 18 : 0;
          const px = mx + ux * shift;
          const py = my + uy * shift;
          const aLen = 6;
          const aWid = 5;
          ctx.beginPath();
          ctx.moveTo(px - ux * aLen + nx * aWid, py - uy * aLen + ny * aWid);
          ctx.lineTo(px + ux * 1.5, py + uy * 1.5);
          ctx.lineTo(px - ux * aLen - nx * aWid, py - uy * aLen - ny * aWid);
          ctx.stroke();
        }
      }
    } else if (geo.kind === 'line') {
      ctx.beginPath();
      ctx.moveTo(geo.p.x - geo.dx * EXTENT, geo.p.y - geo.dy * EXTENT);
      ctx.lineTo(geo.p.x + geo.dx * EXTENT, geo.p.y + geo.dy * EXTENT);
      ctx.stroke();

      // Right-angle square marker at foot
      if (geo.foot && geo.rightAngleFrom) {
        const s = 11;
        const ux = geo.dx;
        const uy = geo.dy;
        const vx = -uy;
        const vy = ux;
        // Orient toward the point
        const dot = (geo.rightAngleFrom.x - geo.foot.x) * ux + (geo.rightAngleFrom.y - geo.foot.y) * uy;
        const dir = dot >= 0 ? 1 : -1;
        ctx.setLineDash([]);
        ctx.strokeStyle = 'rgba(17, 24, 39, 0.65)';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(geo.foot.x + vx * s, geo.foot.y + vy * s);
        ctx.lineTo(geo.foot.x + vx * s + ux * dir * s, geo.foot.y + vy * s + uy * dir * s);
        ctx.lineTo(geo.foot.x + ux * dir * s, geo.foot.y + uy * dir * s);
        ctx.stroke();
      }
    } else if (geo.kind === 'ray') {
      ctx.beginPath();
      ctx.moveTo(geo.a.x, geo.a.y);
      ctx.lineTo(geo.a.x + geo.dx * EXTENT, geo.a.y + geo.dy * EXTENT);
      ctx.stroke();
    } else if (geo.kind === 'circle') {
      ctx.beginPath();
      ctx.arc(geo.cx, geo.cy, geo.r, 0, Math.PI * 2);
      ctx.stroke();
      // Highlight the circle's center in teal whenever the circle is selected
      if (isSel) {
        ctx.save();
        ctx.setLineDash([]);
        ctx.beginPath();
        ctx.arc(geo.cx, geo.cy, 7.5, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(0, 158, 179, 0.22)';
        ctx.fill();
        ctx.beginPath();
        ctx.arc(geo.cx, geo.cy, 3.8, 0, Math.PI * 2);
        ctx.fillStyle = '#009eb3';
        ctx.fill();
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = '#ffffff';
        ctx.stroke();
        ctx.restore();
      }
    } else if (geo.kind === 'lengthMeasure') {
      const mx = (geo.a.x + geo.b.x) / 2;
      const my = (geo.a.y + geo.b.y) / 2;
      const text = `${geo.value.toFixed(2)}`;
      ctx.setLineDash([]);
      ctx.font = '600 11.5px "JetBrains Mono", monospace';
      const tw = ctx.measureText(text).width + 10;
      ctx.fillStyle = 'rgba(0, 158, 179, 0.14)';
      ctx.strokeStyle = '#009eb3';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(mx - tw / 2, my - 10, tw, 20, 999);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#009eb3';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, mx, my);
    } else if (geo.kind === 'angleMeasure') {
      const ang1 = Math.atan2(geo.a.y - geo.b.y, geo.a.x - geo.b.x);
      const ang2 = Math.atan2(geo.c.y - geo.b.y, geo.c.x - geo.b.x);
      let diff = ang2 - ang1;
      while (diff <= -Math.PI) diff += Math.PI * 2;
      while (diff > Math.PI) diff -= Math.PI * 2;
      const rArc = 24;
      ctx.setLineDash([]);
      ctx.strokeStyle = '#009eb3';
      ctx.fillStyle = 'rgba(0, 158, 179, 0.14)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(geo.b.x, geo.b.y);
      ctx.arc(geo.b.x, geo.b.y, rArc, ang1, ang1 + diff, diff < 0);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.arc(geo.b.x, geo.b.y, rArc, ang1, ang1 + diff, diff < 0);
      ctx.stroke();
      const midAng = ang1 + diff / 2;
      const lx = geo.b.x + Math.cos(midAng) * (rArc + 16);
      const ly = geo.b.y + Math.sin(midAng) * (rArc + 16);
      ctx.font = '600 11px "JetBrains Mono", monospace';
      ctx.fillStyle = '#009eb3';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${geo.deg.toFixed(1)}°`, lx, ly);
    }
    ctx.restore();
  }

  // 2. Draw points & Smart Labels on top
  for (const [id, geo] of evaluated.entries()) {
    if (geo.kind !== 'point') continue;
    const isHidden = !!(geo as { hidden?: boolean }).hidden;
    if (isHidden && !showHidden) continue;
    const isSel = selectedIds.includes(id) || pendingIds.includes(id);

    ctx.save();
    if (isHidden) ctx.globalAlpha = 0.3;
    const baseR = (geo as { pointSize?: number }).pointSize ?? 2.8;
    const ptStyle = (geo as { pointStyle?: 'solid' | 'hollow' | 'cross' | 'plus' }).pointStyle || (geo.isFree ? 'solid' : 'hollow');
    const ptColor = isSel ? '#009eb3' : geo.color && geo.color !== '#1d2b3a' ? geo.color : '#0f172a';
    const r = isSel ? Math.max(4.4, baseR + 1.2) : baseR;
    if (ptStyle === 'cross' || ptStyle === 'plus') {
      const s = r + 1.6;
      ctx.lineWidth = isSel ? 2 : 1.5;
      ctx.lineCap = 'round';
      ctx.strokeStyle = ptColor;
      ctx.beginPath();
      if (ptStyle === 'cross') {
        ctx.moveTo(geo.x - s, geo.y - s);
        ctx.lineTo(geo.x + s, geo.y + s);
        ctx.moveTo(geo.x + s, geo.y - s);
        ctx.lineTo(geo.x - s, geo.y + s);
      } else {
        ctx.moveTo(geo.x - s, geo.y);
        ctx.lineTo(geo.x + s, geo.y);
        ctx.moveTo(geo.x, geo.y - s);
        ctx.lineTo(geo.x, geo.y + s);
      }
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(geo.x, geo.y, r, 0, Math.PI * 2);
      if (ptStyle === 'solid' || isSel) {
        ctx.fillStyle = ptColor;
        ctx.fill();
        ctx.lineWidth = isSel ? 1.6 : 1.2;
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
        ctx.stroke();
      } else {
        ctx.fillStyle = '#ffffff';
        ctx.fill();
        ctx.lineWidth = 1.3;
        ctx.strokeStyle = ptColor;
        ctx.stroke();
      }
    }

    // Smart label offset with clean white halo (lblw) + auto LaTeX subscript/superscript/Greek!
    if (geo.label && !(geo as { hideLabel?: boolean }).hideLabel) {
      const off = labelOffsets?.get(id);
      const lx = geo.x + (off?.dx ?? 8);
      const ly = geo.y + (off?.dy ?? -6);
      const cleaned = geo.label
        .replace(/^\$+|\$+$/g, '')
        .replace(/\\alpha/g, 'α')
        .replace(/\\beta/g, 'β')
        .replace(/\\gamma/g, 'γ')
        .replace(/\\delta/g, 'δ')
        .replace(/\\theta/g, 'θ')
        .replace(/\\lambda/g, 'λ')
        .replace(/\\mu/g, 'μ')
        .replace(/\\pi/g, 'π')
        .replace(/\\sigma/g, 'σ')
        .replace(/\\omega/g, 'ω')
        .replace(/\\Omega/g, 'Ω')
        .replace(/\\Gamma/g, 'Γ')
        .replace(/\\Delta/g, 'Δ')
        .replace(/\\Sigma/g, 'Σ')
        .replace(/\\infty/g, '∞')
        .replace(/\\prime/g, '′')
        .replace(/'/g, '′');

      // Tokenize base, _{sub} / _x, ^{sup} / ^x
      const tokens: { text: string; script?: 'sub' | 'sup' }[] = [];
      let i = 0;
      while (i < cleaned.length) {
        const ch = cleaned[i];
        if ((ch === '_' || ch === '^') && i + 1 < cleaned.length) {
          const script: 'sub' | 'sup' = ch === '_' ? 'sub' : 'sup';
          i++;
          if (cleaned[i] === '{') {
            const close = cleaned.indexOf('}', i + 1);
            if (close !== -1) {
              tokens.push({ text: cleaned.slice(i + 1, close), script });
              i = close + 1;
              continue;
            }
          }
          tokens.push({ text: cleaned[i], script });
          i++;
        } else {
          let j = i + 1;
          while (j < cleaned.length && cleaned[j] !== '_' && cleaned[j] !== '^') j++;
          tokens.push({ text: cleaned.slice(i, j) });
          i = j;
        }
      }

      ctx.textAlign = 'left';
      ctx.textBaseline = 'bottom';
      ctx.lineWidth = 3.5;
      ctx.lineJoin = 'round';
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.94)';
      ctx.fillStyle = '#111827';
      let curX = lx;
      for (const tk of tokens) {
        const isScript = tk.script === 'sub' || tk.script === 'sup';
        ctx.font = isScript
          ? 'italic 500 11px "EB Garamond", "Times New Roman", Georgia, serif'
          : 'italic 500 15.5px "EB Garamond", "Times New Roman", Georgia, serif';
        const dy = tk.script === 'sub' ? 3.5 : tk.script === 'sup' ? -6.5 : 0;
        ctx.strokeText(tk.text, curX, ly + dy);
        ctx.fillText(tk.text, curX, ly + dy);
        curX += ctx.measureText(tk.text).width;
      }
    }
    ctx.restore();
  }

  ctx.restore();
}

export interface GeoConjecture {
  id: string;
  kind: 'collinear' | 'concyclic' | 'parallel' | 'perp';
  text: string;
  objIds: string[];
}

/**
 * Silent Olympiad Conjecture Detector:
 * Finds visually near-exact collinear triples, concyclic quadruples, parallel & perpendicular lines.
 * Purely geometric & fast (capped to keep 60fps smooth).
 */
export function detectConjectures(evaluated: Map<string, EvaluatedGeo>, maxResults = 6): GeoConjecture[] {
  const results: GeoConjecture[] = [];
  const pts: { id: string; x: number; y: number; label: string }[] = [];
  const lines: { id: string; label: string; dx: number; dy: number }[] = [];

  for (const [id, g] of evaluated.entries()) {
    if ((g as { hidden?: boolean }).hidden) continue;
    if (g.kind === 'point' && g.label && g.label.trim()) {
      pts.push({ id, x: g.x, y: g.y, label: g.label.trim() });
    } else if (g.kind === 'segment') {
      const dx = g.b.x - g.a.x;
      const dy = g.b.y - g.a.y;
      const len = Math.hypot(dx, dy);
      if (len > 15) lines.push({ id, label: `${pts.find((p) => Math.hypot(p.x - g.a.x, p.y - g.a.y) < 3)?.label || ''}${pts.find((p) => Math.hypot(p.x - g.b.x, p.y - g.b.y) < 3)?.label || ''}`, dx: dx / len, dy: dy / len });
    } else if (g.kind === 'line') {
      const len = Math.hypot(g.dx, g.dy);
      if (len > 0.01) lines.push({ id, label: '', dx: g.dx / len, dy: g.dy / len });
    }
  }

  // 1. Parallel & Perpendicular pairs (segments with clear vertex labels)
  const namedLines = lines.filter((l) => l.label.length >= 2);
  for (let i = 0; i < namedLines.length && results.length < maxResults; i++) {
    for (let j = i + 1; j < namedLines.length && results.length < maxResults; j++) {
      const l1 = namedLines[i];
      const l2 = namedLines[j];
      if (l1.label === l2.label) continue;
      const cross = Math.abs(l1.dx * l2.dy - l1.dy * l2.dx);
      const dot = Math.abs(l1.dx * l2.dx + l1.dy * l2.dy);
      if (cross < 0.025) {
        results.push({ id: `par_${l1.id}_${l2.id}`, kind: 'parallel', text: `${l1.label} ∥ ${l2.label}`, objIds: [l1.id, l2.id] });
      } else if (dot < 0.025) {
        results.push({ id: `perp_${l1.id}_${l2.id}`, kind: 'perp', text: `${l1.label} ⊥ ${l2.label}`, objIds: [l1.id, l2.id] });
      }
    }
  }

  // 2. Collinear triples (cap search to first 14 named points for instant perf)
  const pCap = pts.slice(0, 14);
  for (let i = 0; i < pCap.length && results.length < maxResults; i++) {
    for (let j = i + 1; j < pCap.length && results.length < maxResults; j++) {
      for (let k = j + 1; k < pCap.length && results.length < maxResults; k++) {
        const a = pCap[i], b = pCap[j], c = pCap[k];
        const ab = Math.hypot(b.x - a.x, b.y - a.y);
        const bc = Math.hypot(c.x - b.x, c.y - b.y);
        const ca = Math.hypot(a.x - c.x, a.y - c.y);
        const maxSide = Math.max(ab, bc, ca);
        if (maxSide < 40 || Math.min(ab, bc, ca) < 8) continue;
        const area2 = Math.abs((b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x));
        const height = area2 / maxSide;
        if (height < 2.2) {
          results.push({ id: `col_${a.id}_${b.id}_${c.id}`, kind: 'collinear', text: `${a.label}, ${b.label}, ${c.label} thẳng hàng`, objIds: [a.id, b.id, c.id] });
        }
      }
    }
  }

  // 3. Concyclic quadruples (cap search to first 10 named points)
  const qCap = pts.slice(0, 10);
  for (let i = 0; i < qCap.length && results.length < maxResults; i++) {
    for (let j = i + 1; j < qCap.length && results.length < maxResults; j++) {
      for (let k = j + 1; k < qCap.length && results.length < maxResults; k++) {
        const a = qCap[i], b = qCap[j], c = qCap[k];
        const d = 2 * (a.x * (b.y - c.y) + b.x * (c.y - a.y) + c.x * (a.y - b.y));
        if (Math.abs(d) < 400) continue;
        const a2 = a.x * a.x + a.y * a.y;
        const b2 = b.x * b.x + b.y * b.y;
        const c2 = c.x * c.x + c.y * c.y;
        const cx = (a2 * (b.y - c.y) + b2 * (c.y - a.y) + c2 * (a.y - b.y)) / d;
        const cy = (a2 * (c.x - b.x) + b2 * (a.x - c.x) + c2 * (b.x - a.x)) / d;
        const r = Math.hypot(a.x - cx, a.y - cy);
        if (r > 1800 || r < 12) continue;
        for (let m = k + 1; m < qCap.length && results.length < maxResults; m++) {
          const p = qCap[m];
          const dr = Math.abs(Math.hypot(p.x - cx, p.y - cy) - r);
          if (dr < 2.6) {
            results.push({ id: `ccy_${a.id}_${b.id}_${c.id}_${p.id}`, kind: 'concyclic', text: `${a.label}, ${b.label}, ${c.label}, ${p.label} đồng viên`, objIds: [a.id, b.id, c.id, p.id] });
          }
        }
      }
    }
  }

  return results;
}
