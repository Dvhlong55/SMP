// ========================================================
//   SMP Studio 2.0 — Smart Ink Gesture Classifier
//   Zero-AI, zoom-invariant pure-math gesture recognizer:
//   Point · Circle (3-pt / 2-pt / free) · Reference Priming
//   Segment · Parallel (//) · Perpendicular (⊥) · Scribble Erase
// ========================================================
import type { EvaluatedGeo } from './geometryKernel';
import type { InkPoint, Point2D } from './types';

export type SmartInkResult =
  | { kind: 'erase'; center: Point2D; bounds: { minX: number; minY: number; maxX: number; maxY: number } }
  | { kind: 'point'; x: number; y: number }
  | { kind: 'midpoint'; aId: string; bId: string }
  | { kind: 'circumcircle'; aId: string; bId: string; cId: string }
  | { kind: 'incircle'; aId: string; bId: string; cId: string }
  | { kind: 'circleCenterPoint'; centerId: string; throughId: string }
  | { kind: 'circle2pt'; aId: string; bId: string }
  | { kind: 'circleFree'; cx: number; cy: number; r: number }
  | { kind: 'angleBisector'; vertexId: string; bId: string; cId: string }
  | { kind: 'reference'; lineId: string }
  | { kind: 'segment'; aId?: string; bId?: string; start: Point2D; end: Point2D }
  | { kind: 'parallel'; pointId?: string; start: Point2D; refLineId: string }
  | { kind: 'perp'; pointId?: string; start: Point2D; refLineId: string }
  | { kind: 'ink' };

function dist(a: Point2D, b: Point2D): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function pointToSegDist(p: Point2D, a: Point2D, b: Point2D): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lenSq = dx * dx + dy * dy;
  if (lenSq < 1e-6) return dist(p, a);
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / lenSq));
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
}

function minDistPointToStroke(pt: Point2D, pts: InkPoint[]): number {
  let best = Infinity;
  for (let i = 0; i < pts.length - 1; i++) {
    const d = pointToSegDist(pt, pts[i], pts[i + 1]);
    if (d < best) best = d;
  }
  return best;
}

export function classifySmartInk(
  rawPoints: InkPoint[],
  evaluatedGeo: Map<string, EvaluatedGeo>,
  zoom = 1,
  activeRefLineIds: string[] = []
): SmartInkResult {
  if (rawPoints.length < 3) return { kind: 'ink' };

  // 1. Preprocess & compute stroke metrics
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  let sumX = 0, sumY = 0, totalLen = 0;
  for (let i = 0; i < rawPoints.length; i++) {
    const p = rawPoints[i];
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.y > maxY) maxY = p.y;
    sumX += p.x;
    sumY += p.y;
    if (i > 0) totalLen += dist(rawPoints[i - 1], p);
  }
  const w = maxX - minX;
  const h = maxY - minY;
  const diag = Math.hypot(w, h);
  const center = { x: sumX / rawPoints.length, y: sumY / rawPoints.length };
  const first = rawPoints[0];
  const last = rawPoints[rawPoints.length - 1];
  const endDist = dist(first, last);

  // Zoom-invariant thresholds (34px handles natural Apple Pencil / mouse swirls cleanly)
  const ptDiagMax = 34 / zoom;
  const snapPtR = 24 / zoom;
  const refLineTol = 15 / zoom;

  // 2. Priority 0: Scribble-to-Erase (relaxed: any quick back-and-forth zig-zag >= 2 reversals)
  if (diag >= 18 / zoom && totalLen > diag * 1.28) {
    let reversals = 0;
    let anchor = rawPoints[0];
    let prevDx = 0, prevDy = 0;
    const minStep = 3.5 / zoom;
    for (let i = 1; i < rawPoints.length; i++) {
      const dx = rawPoints[i].x - anchor.x;
      const dy = rawPoints[i].y - anchor.y;
      const mag = Math.hypot(dx, dy);
      if (mag < minStep) continue;
      if (prevDx !== 0 || prevDy !== 0) {
        const dot = (dx * prevDx + dy * prevDy) / (mag * Math.hypot(prevDx, prevDy));
        if (dot < 0.25) reversals++;
      }
      prevDx = dx;
      prevDy = dy;
      anchor = rawPoints[i];
    }
    if (reversals >= 2) {
      return { kind: 'erase', center, bounds: { minX, minY, maxX, maxY } };
    }
  }

  // 3. Priority 1: Point (small dense dot / tiny swirl)
  if (diag < ptDiagMax && (totalLen > 1.5 * diag || rawPoints.length >= 6)) {
    return { kind: 'point', x: center.x, y: center.y };
  }

  // 4. Priority 2: Closed Circle (winding angle 270°-420°)
  if (diag >= 26 / zoom && endDist < 0.35 * diag) {
    let totalAngle = 0;
    for (let i = 1; i < rawPoints.length; i++) {
      const a0 = Math.atan2(rawPoints[i - 1].y - center.y, rawPoints[i - 1].x - center.x);
      const a1 = Math.atan2(rawPoints[i].y - center.y, rawPoints[i].x - center.x);
      let da = a1 - a0;
      if (da > Math.PI) da -= Math.PI * 2;
      if (da < -Math.PI) da += Math.PI * 2;
      totalAngle += da;
    }
    const deg = Math.abs((totalAngle * 180) / Math.PI);
    if (deg >= 270 && deg <= 420) {
      const nearPts: { id: string; d: number }[] = [];
      for (const [id, geo] of evaluatedGeo.entries()) {
        if (geo.kind !== 'point') continue;
        const d = minDistPointToStroke(geo, rawPoints);
        if (d <= snapPtR) nearPts.push({ id, d });
      }
      nearPts.sort((a, b) => a.d - b.d);
      if (nearPts.length >= 3) {
        return { kind: 'circumcircle', aId: nearPts[0].id, bId: nearPts[1].id, cId: nearPts[2].id };
      }

      // Check Circle by Center + Through-Point (center near existing point O, rim near point A)
      let centerPtId: string | null = null;
      let bestCenterD = 26 / zoom;
      for (const [id, geo] of evaluatedGeo.entries()) {
        if (geo.kind !== 'point') continue;
        const dc = dist(center, geo);
        if (dc < bestCenterD) { bestCenterD = dc; centerPtId = id; }
      }
      if (centerPtId) {
        const rimPt = nearPts.find((np) => np.id !== centerPtId);
        if (rimPt) {
          return { kind: 'circleCenterPoint', centerId: centerPtId, throughId: rimPt.id };
        }
      }

      // Check Incircle: loop sits inside a triangle of 3 existing points and touches its 3 sides
      let sumR = 0;
      for (const p of rawPoints) sumR += dist(p, center);
      const avgR = sumR / rawPoints.length;
      const allPts: { id: string; x: number; y: number }[] = [];
      for (const [id, geo] of evaluatedGeo.entries()) {
        if (geo.kind === 'point') allPts.push({ id, x: geo.x, y: geo.y });
      }
      if (allPts.length >= 3 && allPts.length <= 24) {
        for (let i = 0; i < allPts.length; i++) {
          for (let j = i + 1; j < allPts.length; j++) {
            for (let k = j + 1; k < allPts.length; k++) {
              const A = allPts[i], B = allPts[j], C = allPts[k];
              const a = dist(B, C), b = dist(C, A), c = dist(A, B);
              const perim = a + b + c;
              if (perim < 30) continue;
              const ix = (a * A.x + b * B.x + c * C.x) / perim;
              const iy = (a * A.y + b * B.y + c * C.y) / perim;
              const area2 = Math.abs((B.x - A.x) * (C.y - A.y) - (B.y - A.y) * (C.x - A.x));
              const inR = area2 / perim;
              if (inR > 12 && dist(center, { x: ix, y: iy }) < inR * 0.45 && Math.abs(avgR - inR) < inR * 0.4) {
                return { kind: 'incircle', aId: A.id, bId: B.id, cId: C.id };
              }
            }
          }
        }
      }

      if (nearPts.length === 2) {
        return { kind: 'circle2pt', aId: nearPts[0].id, bId: nearPts[1].id };
      }
      return { kind: 'circleFree', cx: center.x, cy: center.y, r: avgR };
    }
  }

  // 4.5. Midpoint tick/cross gesture across the center of an existing segment
  if (totalLen < 88 / zoom && endDist > 6 / zoom && endDist < 68 / zoom) {
    const sdx = (last.x - first.x) / endDist;
    const sdy = (last.y - first.y) / endDist;
    const allPts: { id: string; x: number; y: number }[] = [];
    for (const [id, geo] of evaluatedGeo.entries()) {
      if (geo.kind === 'point') allPts.push({ id, x: geo.x, y: geo.y });
    }
    for (const [, geo] of evaluatedGeo.entries()) {
      if (geo.kind !== 'segment') continue;
      const mx = (geo.a.x + geo.b.x) / 2;
      const my = (geo.a.y + geo.b.y) / 2;
      const segLen = dist(geo.a, geo.b);
      if (segLen < 24 / zoom) continue;
      if (dist(center, { x: mx, y: my }) < 28 / zoom) {
        const edx = (geo.b.x - geo.a.x) / segLen;
        const edy = (geo.b.y - geo.a.y) / segLen;
        // Must cross the segment (not trace along it)
        if (Math.abs(sdx * edx + sdy * edy) < 0.85) {
          const pA = allPts.find((p) => dist(p, geo.a) < 8);
          const pB = allPts.find((p) => dist(p, geo.b) < 8);
          if (pA && pB && pA.id !== pB.id) {
            return { kind: 'midpoint', aId: pA.id, bId: pB.id };
          }
        }
      }
    }
  }

  // 5. Straight-line family (Reference Priming / Segment / Parallel / Perp)
  if (endDist > 20 / zoom && totalLen / endDist < 1.25) {
    // Check Priority 3: Reference Priming — must be parallel (|dot| > 0.92) and closest within 10/zoom
    const sdx = (last.x - first.x) / endDist;
    const sdy = (last.y - first.y) / endDist;
    let bestRefId: string | null = null;
    let bestRefDist = Math.min(refLineTol, 10 / zoom);
    for (const [id, geo] of evaluatedGeo.entries()) {
      if (geo.kind !== 'segment' && geo.kind !== 'line') continue;
      let ldx = 0, ldy = 0;
      if (geo.kind === 'segment') {
        const slen = dist(geo.a, geo.b);
        if (slen < 1e-4) continue;
        ldx = (geo.b.x - geo.a.x) / slen;
        ldy = (geo.b.y - geo.a.y) / slen;
      } else {
        ldx = geo.dx;
        ldy = geo.dy;
      }
      if (Math.abs(sdx * ldx + sdy * ldy) < 0.92) continue;
      let sumD = 0;
      const sampleStep = Math.max(1, Math.floor(rawPoints.length / 8));
      let samples = 0;
      for (let i = 0; i < rawPoints.length; i += sampleStep) {
        const p = rawPoints[i];
        const d =
          geo.kind === 'segment'
            ? pointToSegDist(p, geo.a, geo.b)
            : Math.abs((p.x - geo.p.x) * -geo.dy + (p.y - geo.p.y) * geo.dx);
        sumD += d;
        samples++;
      }
      if (samples > 0) {
        const avgD = sumD / samples;
        if (avgD < bestRefDist) {
          bestRefDist = avgD;
          bestRefId = id;
        }
      }
    }
    if (bestRefId) {
      return { kind: 'reference', lineId: bestRefId };
    }

    // Priority 4: Segment / Parallel / Perpendicular
    let aId: string | undefined;
    let bId: string | undefined;
    let bestA = snapPtR;
    let bestB = snapPtR;
    for (const [id, geo] of evaluatedGeo.entries()) {
      if (geo.kind !== 'point') continue;
      const da = dist(first, geo);
      if (da < bestA) { bestA = da; aId = id; }
      const db = dist(last, geo);
      if (db < bestB) { bestB = db; bId = id; }
    }

    if (aId && bId && aId !== bId) {
      return { kind: 'segment', aId, bId, start: first, end: last };
    }

    // Check Angle Bisector ONLY when user primed 2 edges sharing vertex aId!
    // (Prevents accidentally triggering bisector when drawing altitudes/medians/cevians)
    if (aId && !bId && activeRefLineIds.length === 2) {
      const vGeo = evaluatedGeo.get(aId);
      const r1 = evaluatedGeo.get(activeRefLineIds[0]);
      const r2 = evaluatedGeo.get(activeRefLineIds[1]);
      if (vGeo?.kind === 'point' && r1?.kind === 'segment' && r2?.kind === 'segment') {
        const allPts: { id: string; x: number; y: number }[] = [];
        for (const [id, geo] of evaluatedGeo.entries()) {
          if (geo.kind === 'point' && id !== aId) allPts.push({ id, x: geo.x, y: geo.y });
        }
        const otherOf = (seg: { a: Point2D; b: Point2D }) => {
          if (dist(seg.a, vGeo) < 6) return allPts.find((p) => dist(p, seg.b) < 6);
          if (dist(seg.b, vGeo) < 6) return allPts.find((p) => dist(p, seg.a) < 6);
          return undefined;
        };
        const p1 = otherOf(r1);
        const p2 = otherOf(r2);
        if (p1 && p2 && p1.id !== p2.id) {
          const L1 = dist(vGeo, p1), L2 = dist(vGeo, p2);
          if (L1 > 8 && L2 > 8) {
            const bx = (p1.x - vGeo.x) / L1 + (p2.x - vGeo.x) / L2;
            const by = (p1.y - vGeo.y) / L1 + (p2.y - vGeo.y) / L2;
            const bLen = Math.hypot(bx, by);
            const sdx = (last.x - first.x) / endDist;
            const sdy = (last.y - first.y) / endDist;
            if (bLen > 0.05 && (sdx * bx + sdy * by) / bLen > Math.cos((25 * Math.PI) / 180)) {
              return { kind: 'angleBisector', vertexId: aId, bId: p1.id, cId: p2.id };
            }
          }
        }
      }
    }

    // Check angle against Active Reference Line (±8°)
    const primaryRefId = activeRefLineIds[activeRefLineIds.length - 1];
    if (primaryRefId) {
      const ref = evaluatedGeo.get(primaryRefId);
      let rdx = 0, rdy = 0;
      if (ref?.kind === 'segment') {
        const len = dist(ref.a, ref.b);
        if (len > 1) { rdx = (ref.b.x - ref.a.x) / len; rdy = (ref.b.y - ref.a.y) / len; }
      } else if (ref?.kind === 'line') {
        rdx = ref.dx; rdy = ref.dy;
      }
      if (rdx !== 0 || rdy !== 0) {
        const sdx = (last.x - first.x) / endDist;
        const sdy = (last.y - first.y) / endDist;
        const cosA = Math.abs(sdx * rdx + sdy * rdy);
        const angleDeg = (Math.acos(Math.min(1, cosA)) * 180) / Math.PI;
        if (angleDeg < 8) {
          return { kind: 'parallel', pointId: aId, start: first, refLineId: primaryRefId };
        }
        if (Math.abs(angleDeg - 90) < 8) {
          return { kind: 'perp', pointId: aId, start: first, refLineId: primaryRefId };
        }
      }
    }

    return { kind: 'segment', aId, bId, start: first, end: last };
  }

  return { kind: 'ink' };
}

// ========================================================
//   Handwritten Math Point Label Recognizer (A-Z, 1-2 strokes)
//   Zero-dependency normalized template & structural matcher
// ========================================================
function resamplePts(pts: Point2D[], n = 24): Point2D[] {
  if (pts.length === 0) return [];
  if (pts.length === 1) return Array.from({ length: n }, () => ({ ...pts[0] }));
  let totalLen = 0;
  for (let i = 1; i < pts.length; i++) totalLen += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
  if (totalLen < 1e-4) return Array.from({ length: n }, () => ({ ...pts[0] }));
  const step = totalLen / (n - 1);
  const out: Point2D[] = [{ ...pts[0] }];
  let accum = 0;
  const src = pts.map((p) => ({ ...p }));
  for (let i = 1; i < src.length && out.length < n; i++) {
    const d = Math.hypot(src[i].x - src[i - 1].x, src[i].y - src[i - 1].y);
    if (accum + d >= step) {
      const t = (step - accum) / Math.max(d, 1e-6);
      const q = { x: src[i - 1].x + t * (src[i].x - src[i - 1].x), y: src[i - 1].y + t * (src[i].y - src[i - 1].y) };
      out.push(q);
      src.splice(i, 0, q);
      accum = 0;
    } else {
      accum += d;
    }
  }
  while (out.length < n) out.push({ ...pts[pts.length - 1] });
  return out;
}

function normalizePts(pts: Point2D[]): Point2D[] {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const p of pts) {
    if (p.x < minX) minX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.x > maxX) maxX = p.x;
    if (p.y > maxY) maxY = p.y;
  }
  const scale = Math.max(maxX - minX, maxY - minY, 1e-4);
  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;
  return pts.map((p) => ({ x: (p.x - cx) / scale, y: (p.y - cy) / scale }));
}

function pathDist(a: Point2D[], b: Point2D[]): number {
  let sum = 0;
  const n = Math.min(a.length, b.length);
  for (let i = 0; i < n; i++) sum += Math.hypot(a[i].x - b[i].x, a[i].y - b[i].y);
  return sum / Math.max(1, n);
}

const SINGLE_TEMPLATES: { label: string; pts: Point2D[] }[] = [
  { label: 'C', pts: [{ x: 1, y: 0.15 }, { x: 0.5, y: 0 }, { x: 0, y: 0.5 }, { x: 0.5, y: 1 }, { x: 1, y: 0.85 }] },
  { label: 'O', pts: [{ x: 0.5, y: 0 }, { x: 0, y: 0.5 }, { x: 0.5, y: 1 }, { x: 1, y: 0.5 }, { x: 0.5, y: 0 }] },
  { label: 'L', pts: [{ x: 0, y: 0 }, { x: 0, y: 1 }, { x: 0.9, y: 1 }] },
  { label: 'M', pts: [{ x: 0, y: 1 }, { x: 0, y: 0 }, { x: 0.5, y: 0.65 }, { x: 1, y: 0 }, { x: 1, y: 1 }] },
  { label: 'N', pts: [{ x: 0, y: 1 }, { x: 0, y: 0 }, { x: 1, y: 1 }, { x: 1, y: 0 }] },
  { label: 'S', pts: [{ x: 1, y: 0.1 }, { x: 0.3, y: 0 }, { x: 0.1, y: 0.35 }, { x: 0.9, y: 0.65 }, { x: 0.7, y: 1 }, { x: 0, y: 0.9 }] },
  { label: 'U', pts: [{ x: 0, y: 0 }, { x: 0, y: 0.85 }, { x: 0.5, y: 1 }, { x: 1, y: 0.85 }, { x: 1, y: 0 }] },
  { label: 'V', pts: [{ x: 0, y: 0 }, { x: 0.5, y: 1 }, { x: 1, y: 0 }] },
  { label: 'W', pts: [{ x: 0, y: 0 }, { x: 0.25, y: 1 }, { x: 0.5, y: 0.4 }, { x: 0.75, y: 1 }, { x: 1, y: 0 }] },
  { label: 'Z', pts: [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 0, y: 1 }, { x: 1, y: 1 }] },
  { label: 'D', pts: [{ x: 0, y: 0 }, { x: 0, y: 1 }, { x: 0.7, y: 0.9 }, { x: 1, y: 0.5 }, { x: 0.7, y: 0.1 }, { x: 0, y: 0 }] },
  { label: 'P', pts: [{ x: 0, y: 1 }, { x: 0, y: 0 }, { x: 0.8, y: 0.1 }, { x: 0.8, y: 0.45 }, { x: 0, y: 0.5 }] },
  { label: 'B', pts: [{ x: 0, y: 0 }, { x: 0, y: 1 }, { x: 0.8, y: 0.9 }, { x: 0.8, y: 0.55 }, { x: 0, y: 0.5 }, { x: 0.75, y: 0.4 }, { x: 0.75, y: 0.1 }, { x: 0, y: 0 }] },
  { label: 'I', pts: [{ x: 0.5, y: 0 }, { x: 0.5, y: 1 }] },
  { label: 'A', pts: [{ x: 0, y: 1 }, { x: 0.5, y: 0 }, { x: 1, y: 1 }, { x: 0.2, y: 0.6 }, { x: 0.8, y: 0.6 }] },
].map((t) => ({ label: t.label, pts: normalizePts(resamplePts(t.pts, 24)) }));

export function recognizeHandwrittenLabel(strokes: Point2D[][]): string | null {
  if (strokes.length === 0) return null;

  // Multi-stroke common geometry letters: A, H, T, X, F, E, K, D, P, B
  if (strokes.length === 2) {
    const s1 = strokes[0];
    const s2 = strokes[1];
    const b1 = getBounds(s1);
    const b2 = getBounds(s2);
    const w1 = b1.maxX - b1.minX;
    const h1 = b1.maxY - b1.minY;
    const w2 = b2.maxX - b2.minX;
    const h2 = b2.maxY - b2.minY;
    const s2Horiz = w2 > h2 * 1.6;
    const s1Vert = h1 > w1 * 1.6;

    // A: stroke 1 is inverted-V (starts low, peaks high, ends low), stroke 2 is horizontal bar near middle
    if (s2Horiz && s1.length >= 3) {
      const startY = s1[0].y;
      const endY = s1[s1.length - 1].y;
      const midY = (b1.minY + b1.maxY) / 2;
      if (startY > midY && endY > midY && b1.minY < midY - h1 * 0.25) {
        return 'A';
      }
    }
    // T: one vertical + one top horizontal
    if (s1Vert && s2Horiz && (b2.minY + b2.maxY) / 2 < b1.minY + h1 * 0.35) return 'T';
    if (w1 > h1 * 1.6 && h2 > w2 * 1.6 && (b1.minY + b1.maxY) / 2 < b2.minY + h2 * 0.35) return 'T';
    // X: two diagonal strokes with opposite slopes
    const dx1 = s1[s1.length - 1].x - s1[0].x;
    const dy1 = s1[s1.length - 1].y - s1[0].y;
    const dx2 = s2[s2.length - 1].x - s2[0].x;
    const dy2 = s2[s2.length - 1].y - s2[0].y;
    if (Math.abs(dx1) > 4 && Math.abs(dy1) > 4 && Math.abs(dx2) > 4 && Math.abs(dy2) > 4) {
      if ((dx1 * dy1) * (dx2 * dy2) < 0) return 'X';
    }
    // D / P / B: vertical stem + curved loop on right
    if (s1Vert && b2.maxX > b1.maxX + 3) {
      const loopH = h2 / Math.max(h1, 1);
      if (loopH < 0.65 && (b2.minY + b2.maxY) / 2 < b1.minY + h1 * 0.55) return 'P';
      return 'D';
    }
  }

  // 3-stroke H or A or E
  if (strokes.length === 3) {
    const horizCount = strokes.filter((s) => {
      const b = getBounds(s);
      return (b.maxX - b.minX) > (b.maxY - b.minY) * 1.5;
    }).length;
    if (horizCount === 1) {
      const b0 = getBounds(strokes[0]);
      const b1 = getBounds(strokes[1]);
      const topDist = Math.abs(strokes[0][0].x - strokes[1][0].x);
      const botDist = Math.abs(strokes[0][strokes[0].length - 1].x - strokes[1][strokes[1].length - 1].x);
      if (topDist < botDist * 0.65 && Math.abs(b0.minY - b1.minY) < 15) return 'A';
      return 'H';
    }
  }

  // Single-stroke template matching
  const raw = strokes[strokes.length - 1];
  if (raw.length < 3) return null;
  const b = getBounds(raw);
  const w = b.maxX - b.minX;
  const h = b.maxY - b.minY;
  if (h > w * 2.8 && h > 10) return 'I';

  const norm = normalizePts(resamplePts(raw, 24));
  let bestLabel: string | null = null;
  let bestScore = 0.28; // strict enough to avoid random scribbles
  for (const tpl of SINGLE_TEMPLATES) {
    const d = pathDist(norm, tpl.pts);
    if (d < bestScore) {
      bestScore = d;
      bestLabel = tpl.label;
    }
  }
  return bestLabel;
}
