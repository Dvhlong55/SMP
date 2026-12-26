// ========================================================
//   SMP Studio — Lightweight Offline TikZ -> GeoObject Parser
//   Converts pasted TikZ (\coordinate, \draw, circle) into
//   editable dynamic geometry objects on the A4 sheet.
// ========================================================
import type { GeoObject } from './types';

function tid(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

export function parseTikZToGeoObjects(
  tikz: string,
  centerX = 420,
  centerY = 520,
  scale = 58
): GeoObject[] {
  const objects: GeoObject[] = [];
  const nameToId = new Map<string, string>();
  const coords = new Map<string, { x: number; y: number }>();

  // 1. Extract \coordinate (A) at (x, y);
  const coordRe = /\\coordinate\s*\(([^)]+)\)\s*at\s*\(\s*([-+]?\d*\.?\d+)\s*,\s*([-+]?\d*\.?\d+)\s*\)/g;
  let m: RegExpExecArray | null;
  while ((m = coordRe.exec(tikz)) !== null) {
    const label = m[1].trim();
    const x = parseFloat(m[2]);
    const y = parseFloat(m[3]);
    if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
    coords.set(label, { x, y });
  }

  // Compute centroid so imported figure lands neatly centered on paper
  let sumX = 0;
  let sumY = 0;
  for (const p of coords.values()) {
    sumX += p.x;
    sumY += p.y;
  }
  const count = coords.size || 1;
  const cx = coords.size > 0 ? sumX / count : 0;
  const cy = coords.size > 0 ? sumY / count : 0;

  for (const [label, p] of coords.entries()) {
    const id = tid('pt');
    nameToId.set(label, id);
    objects.push({
      id,
      kind: 'freePoint',
      x: centerX + (p.x - cx) * scale,
      y: centerY - (p.y - cy) * scale, // flip Y axis from Cartesian to Canvas
      label,
    });
  }

  // 2. Extract \draw[...] (A) -- (B) [-- (C)] [-- cycle];
  const drawRe = /\\draw(\[[^\]]*\])?\s*([^;]+);/g;
  while ((m = drawRe.exec(tikz)) !== null) {
    const opts = m[1] || '';
    const body = m[2];
    const dashed = /dashed|dotted/i.test(opts);

    // Circle: (O) circle (r)
    const circleMatch = /\(([^)]+)\)\s*circle\s*\(\s*([-+]?\d*\.?\d+)\s*(?:cm|pt|mm)?\s*\)/.exec(body);
    if (circleMatch) {
      const cName = circleMatch[1].trim();
      const rVal = parseFloat(circleMatch[2]);
      const cId = nameToId.get(cName);
      const cPos = coords.get(cName);
      if (cId && cPos && Number.isFinite(rVal) && rVal > 0) {
        const throughId = tid('pt');
        objects.push({
          id: throughId,
          kind: 'freePoint',
          x: centerX + (cPos.x - cx + rVal) * scale,
          y: centerY - (cPos.y - cy) * scale,
          label: '',
        });
        objects.push({
          id: tid('cir'),
          kind: 'circleCenterPoint',
          centerId: cId,
          throughId,
          dashed,
        });
      }
      continue;
    }

    // Segments chain: (A) -- (B) -- (C) -- cycle
    const tokens = body.split('--').map((t) => t.trim());
    const refs: string[] = [];
    for (const tok of tokens) {
      if (tok === 'cycle' && refs.length >= 2) {
        refs.push(refs[0]);
        continue;
      }
      const pm = /^\(([^)]+)\)$/.exec(tok);
      if (pm) refs.push(pm[1].trim());
    }
    for (let i = 0; i < refs.length - 1; i++) {
      const aId = nameToId.get(refs[i]);
      const bId = nameToId.get(refs[i + 1]);
      if (aId && bId && aId !== bId) {
        objects.push({ id: tid('seg'), kind: 'segment', aId, bId, dashed });
      }
    }
  }

  return objects;
}
