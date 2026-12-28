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
  | { kind: 'circumcircle'; aId: string; bId: string; cId: string }
  | { kind: 'circle2pt'; aId: string; bId: string }
  | { kind: 'circleFree'; cx: number; cy: number; r: number }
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
  activeRefLineId?: string | null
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

  // 2. Priority 0: Scribble-to-Erase (zig-zag with >= 3 sharp direction reversals)
  if (diag >= 24 / zoom && totalLen > diag * 2.4) {
    let reversals = 0;
    let prevDx = 0, prevDy = 0;
    for (let i = 3; i < rawPoints.length; i += 3) {
      const dx = rawPoints[i].x - rawPoints[i - 3].x;
      const dy = rawPoints[i].y - rawPoints[i - 3].y;
      const mag = Math.hypot(dx, dy);
      if (mag < 4 / zoom) continue;
      if (prevDx !== 0 || prevDy !== 0) {
        const dot = (dx * prevDx + dy * prevDy) / (mag * Math.hypot(prevDx, prevDy));
        if (dot < -0.5) reversals++;
      }
      prevDx = dx;
      prevDy = dy;
    }
    if (reversals >= 3) {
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
      if (nearPts.length === 2) {
        return { kind: 'circle2pt', aId: nearPts[0].id, bId: nearPts[1].id };
      }
      let sumR = 0;
      for (const p of rawPoints) sumR += dist(p, center);
      return { kind: 'circleFree', cx: center.x, cy: center.y, r: sumR / rawPoints.length };
    }
  }

  // 5. Straight-line family (Reference Priming / Segment / Parallel / Perp)
  if (endDist > 20 / zoom && totalLen / endDist < 1.25) {
    // Check Priority 3: Reference Priming (tracing along an existing line/segment)
    for (const [id, geo] of evaluatedGeo.entries()) {
      if (geo.kind !== 'segment' && geo.kind !== 'line') continue;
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
      if (samples > 0 && sumD / samples < refLineTol) {
        return { kind: 'reference', lineId: id };
      }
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

    // Check angle against Active Reference Line (±8°)
    if (activeRefLineId) {
      const ref = evaluatedGeo.get(activeRefLineId);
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
          return { kind: 'parallel', pointId: aId, start: first, refLineId: activeRefLineId };
        }
        if (Math.abs(angleDeg - 90) < 8) {
          return { kind: 'perp', pointId: aId, start: first, refLineId: activeRefLineId };
        }
      }
    }

    return { kind: 'segment', aId, bId, start: first, end: last };
  }

  return { kind: 'ink' };
}
