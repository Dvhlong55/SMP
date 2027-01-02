import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  findBindableDiagram,
  hitTestDiagram,
  renderDiagramElement,
} from './diagramEngine';
import {
  downloadTextFile,
  exportCanvasToPDF,
  exportCanvasToPNG,
  exportDocumentToMultiPagePDF,
  exportToFullTex,
  exportToTikZ,
  renderPageThumbnails,
} from './exporters';
import {
  detectConjectures,
  evaluateGeoScene,
  hitTestGeoCurve,
  hitTestGeoLabel,
  hitTestGeoPoint,
  nextPointLabel,
  renderGeoScene,
} from './geometryKernel';
import { parseTikZToGeoObjects } from './tikzParser';
import { classifySmartInk, recognizeHandwrittenLabel } from './smartInkClassifier';
import { StudioDashboard } from './StudioDashboard';
import { BEAMER_THEMES, PaperPatternSvg } from './CreateNotebookModals';
import { getStroke } from 'perfect-freehand';
import {
  detectHoldToShape,
  getStrokesBounds,
  invalidateStrokeCache,
  pointInPolygon,
  rasterizeStrokesForOCR,
  renderInkStroke,
  strokeHitsPoint,
} from './inkEngine';
import {
  createEmptyDocument,
  deleteDocument,
  listDocuments,
  listTrashDocuments,
  loadDocument,
  restoreDocument,
  saveDocument,
  softDeleteDocument,
  StudioHistory,
} from './storage';
import type {
  CameraState,
  DiagramElement,
  DiagramKind,
  DiagramStyle,
  GeoObject,
  GeoTool,
  InkPoint,
  InkStroke,
  MathBlock,
  PageMode,
  PaperStyle,
  PenTool,
  Point2D,
  SceneSnapshot,
  StudioDocument,
  StudioMeta,
  StudioTool,
  TheoremKind,
} from './types';
import './studio.css';

declare global {
  interface Window {
    smpToast?: (msg: string, type?: string) => void;
    MathJax?: { typesetPromise?: (els?: HTMLElement[]) => Promise<void> };
    toggleZenMode?: () => void;
  }
}

type ModeTab = 'ink' | 'diagram' | 'geo' | 'math';

const INK_SWATCHES = ['#0F172A', '#B91C1C', '#B48A3E', '#2563EB', '#15803D', '#7E22CE', '#0891B2', '#FFFFFF'];
const HIGHLIGHT_SWATCHES = ['#fde047', '#facc15', '#67e8f9', '#86efac', '#fda4af', '#d8b4fe'];

const OLYMPIAD_SNIPPETS: { label: string; insert: string }[] = [
  { label: 'a/b', insert: '\\frac{#?}{#?}' },
  { label: '√x', insert: '\\sqrt{#?}' },
  { label: '∑', insert: '\\sum_{i=1}^{n} ' },
  { label: '∫', insert: '\\int_{a}^{b} ' },
  { label: '⇒', insert: '\\Rightarrow ' },
  { label: '⇔', insert: '\\Leftrightarrow ' },
  { label: 'mod', insert: '\\equiv #? \\pmod{m}' },
  { label: 'C(n,k)', insert: '\\binom{n}{k}' },
  { label: 'Hệ', insert: '\\begin{cases} #? \\\\ #? \\end{cases}' },
  { label: '∀', insert: '\\forall ' },
  { label: '∃', insert: '\\exists ' },
  { label: '∈', insert: '\\in \\mathbb{R}' },
];

const GEO_HINTS: Partial<Record<GeoTool, string>> = {
  'geo-point': 'Điểm tự do: chạm vào trang giấy để đặt điểm',
  'geo-segment': 'Đoạn thẳng: chọn 2 điểm',
  'geo-line': 'Đường thẳng: chọn 2 điểm',
  'geo-ray': 'Tia: chọn gốc tia và 1 điểm định hướng',
  'geo-circle': 'Đường tròn: chọn tâm rồi chọn 1 điểm trên đường tròn',
  'geo-midpoint': 'Trung điểm / Tâm: chọn 2 điểm, 1 đoạn thẳng, hoặc 1 đường tròn',
  'geo-perp': 'Vuông góc: chọn 1 điểm và 1 đường thẳng',
  'geo-parallel': 'Song song: chọn 1 điểm và 1 đường thẳng',
  'geo-bisector': 'Trung trực: chọn 2 điểm',
  'geo-angle-bisector': 'Phân giác: chọn 3 điểm A, B, C (B là đỉnh góc)',
  'geo-intersect': 'Giao điểm: chọn 2 đối tượng (đường / đường tròn)',
  'geo-circumcircle': 'Đường tròn ngoại tiếp (O): chọn 3 đỉnh tam giác',
  'geo-incircle': 'Đường tròn nội tiếp (I): chọn 3 đỉnh tam giác',
  'geo-circumcenter': 'Tâm ngoại tiếp O: chọn 3 đỉnh tam giác',
  'geo-incenter': 'Tâm nội tiếp I: chọn 3 đỉnh tam giác',
  'geo-orthocenter': 'Trực tâm H: chọn 3 đỉnh tam giác',
  'geo-centroid': 'Trọng tâm G: chọn 3 đỉnh tam giác',
  'geo-lemoine': 'Điểm Lemoine K: chọn 3 đỉnh tam giác',
  'geo-ninepointcenter': 'Tâm 9 điểm N: chọn 3 đỉnh tam giác',
  'geo-kosnita': 'Điểm Kosnita: chọn 3 đỉnh tam giác A, B, C',
  'geo-feuerbach': 'Điểm Feuerbach: chọn 3 đỉnh tam giác A, B, C',
  'geo-excircle': 'Đường tròn bàng tiếp góc A: chọn 3 đỉnh A, B, C',
  'geo-mixtilinear': 'Đường tròn Mixtilinear góc A: chọn 3 đỉnh A, B, C',
  'geo-pedal': 'Đường tròn Pedal: chọn điểm P rồi 3 đỉnh A, B, C',
  'geo-simson': 'Đường thẳng Simson: chọn điểm P rồi 3 đỉnh A, B, C',
  'geo-steiner': 'Đường thẳng Steiner: chọn điểm P rồi 3 đỉnh A, B, C',
  'geo-antisteiner': 'Điểm Anti-Steiner của HP: chọn P rồi 3 đỉnh A, B, C',
  'geo-spiral': 'Vị tự / Vị tự quay: chọn Tâm O → A → B (tự nhận tỉ số & góc) → P',
  'geo-reflect-point': 'Đối xứng tâm: chọn Tâm O → điểm P',
  'geo-reflect-line': 'Đối xứng trục: chọn 2 điểm A, B của trục → điểm P',
  'geo-triangle-fill': 'Tô màu tam giác: chọn 3 đỉnh A, B, C để tô diện tích tam giác',
  'geo-ninepoint': 'Đường tròn 9 điểm Euler: chọn 3 đỉnh tam giác',
  'geo-eulerline': 'Đường Euler: chọn 3 đỉnh tam giác',
  'geo-radicalaxis': 'Trục đẳng phương: chọn 2 đường tròn',
  'geo-invert': 'Nghịch đảo điểm: chọn 1 đường tròn rồi chọn điểm',
  'geo-tangent': 'Hai tiếp tuyến: chọn 1 điểm và 1 đường tròn',
  'geo-polar': 'Cực & Đối cực: chọn (Điểm hoặc Đường) và 1 đường tròn',
  'geo-measure-len': 'Đo độ dài: chọn 1 đoạn thẳng hoặc 2 điểm',
  'geo-measure-angle': 'Đo góc: chọn 3 điểm A, B, C (B là đỉnh góc)',
};

const GEO_TOTAL_STEPS: Partial<Record<GeoTool, number>> = {
  'geo-segment': 2,
  'geo-line': 2,
  'geo-ray': 2,
  'geo-circle': 2,
  'geo-midpoint': 2,
  'geo-perp': 2,
  'geo-parallel': 2,
  'geo-bisector': 2,
  'geo-angle-bisector': 3,
  'geo-intersect': 2,
  'geo-circumcircle': 3,
  'geo-incircle': 3,
  'geo-circumcenter': 3,
  'geo-incenter': 3,
  'geo-orthocenter': 3,
  'geo-centroid': 3,
  'geo-lemoine': 3,
  'geo-ninepointcenter': 3,
  'geo-kosnita': 3,
  'geo-feuerbach': 3,
  'geo-excircle': 3,
  'geo-mixtilinear': 3,
  'geo-pedal': 4,
  'geo-simson': 4,
  'geo-steiner': 4,
  'geo-antisteiner': 4,
  'geo-spiral': 4,
  'geo-reflect-point': 2,
  'geo-reflect-line': 3,
  'geo-triangle-fill': 3,
  'geo-ninepoint': 3,
  'geo-eulerline': 3,
  'geo-radicalaxis': 2,
  'geo-invert': 2,
  'geo-tangent': 2,
  'geo-polar': 2,
  'geo-measure-len': 2,
  'geo-measure-angle': 3,
};

function renderBeamerChromePng(
  themeId: string,
  isTitleSlide: boolean
): string {
  const theme = BEAMER_THEMES.find((t) => t.id === themeId) || BEAMER_THEMES[4];
  const slideW = 1120;
  const slideH = 630;
  const cv = document.createElement('canvas');
  cv.width = slideW;
  cv.height = slideH;
  const c = cv.getContext('2d');
  if (!c) return '';
  c.fillStyle = '#ffffff';
  c.fillRect(0, 0, slideW, slideH);

  if (isTitleSlide) {
    c.fillStyle = theme.bar;
    c.fillRect(0, 0, slideW, 20);
    const bx = 76;
    const by = 128;
    const bw = slideW - 152;
    const bh = 152;
    const r = 16;
    c.fillStyle = theme.accent;
    c.beginPath();
    c.moveTo(bx + r, by);
    c.lineTo(bx + bw - r, by);
    c.quadraticCurveTo(bx + bw, by, bx + bw, by + r);
    c.lineTo(bx + bw, by + bh - r);
    c.quadraticCurveTo(bx + bw, by + bh, bx + bw - r, by + bh);
    c.lineTo(bx + r, by + bh);
    c.quadraticCurveTo(bx, by + bh, bx, by + bh - r);
    c.lineTo(bx, by + r);
    c.quadraticCurveTo(bx, by, bx + r, by);
    c.closePath();
    c.fill();
  } else {
    c.fillStyle = theme.bar;
    c.fillRect(0, 0, slideW, 14);
    c.fillStyle = theme.accent;
    c.fillRect(0, 14, slideW, 66);
  }

  // Subtle bottom footer chrome (text is placed as editable mathBlock on top)
  c.fillStyle = '#f8fafc';
  c.fillRect(0, slideH - 34, slideW, 34);
  c.strokeStyle = 'rgba(15,23,42,0.08)';
  c.lineWidth = 1;
  c.beginPath();
  c.moveTo(0, slideH - 34);
  c.lineTo(slideW, slideH - 34);
  c.stroke();

  return cv.toDataURL('image/png');
}

function uid(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

// ── Lightweight Monochrome SVG Icons ────────────────────
const Icon = ({ d, size = 16 }: { d: string; size?: number }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.85"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d={d} />
  </svg>
);

// ── MathLive / Fallback Editable Block ──────────────────
// Inherited 100% from SMP Forum & Comments (smp-rich-editor.js MATH_AUTO_SNIPPETS)
const SMP_MATH_AUTO_SNIPPETS: { t: string; r: string; back?: number; w: boolean }[] = [
  { t: '<=>', r: '\\iff ', w: false },
  { t: '<->', r: '\\leftrightarrow ', w: false },
  { t: '===', r: '\\equiv ', w: false },
  { t: '...', r: '\\dots ', w: false },
  { t: 'notin', r: '\\not\\in ', w: true },
  { t: 'floor', r: '\\lfloor  \\rfloor', back: 8, w: true },
  { t: 'ceil', r: '\\lceil  \\rceil', back: 7, w: true },
  { t: 'eset', r: '\\emptyset ', w: true },
  { t: 'invs', r: '^{-1}', w: true },
  { t: 'sub=', r: '\\subseteq ', w: true },
  { t: 'sup=', r: '\\supseteq ', w: true },
  { t: '@eta', r: '\\eta', w: false },
  { t: 'ooo', r: '\\infty ', w: true },
  { t: 'inn', r: '\\in ', w: true },
  { t: '==>', r: '\\implies ', w: false },
  { t: '=>', r: '\\Rightarrow ', w: false },
  { t: '=<', r: '\\impliedby ', w: false },
  { t: '->', r: '\\to ', w: false },
  { t: '!>', r: '\\mapsto ', w: false },
  { t: '!=', r: '\\neq ', w: false },
  { t: '<=', r: '\\leq ', w: false },
  { t: '>=', r: '\\geq ', w: false },
  { t: '+-', r: '\\pm ', w: false },
  { t: '-+', r: '\\mp ', w: false },
  { t: '>>', r: '\\gg ', w: false },
  { t: '<<', r: '\\ll ', w: false },
  { t: '//', r: '\\frac{}{}', back: 3, w: false },
  { t: '**', r: '\\cdot ', w: false },
  { t: 'xx', r: '\\times ', w: true },
  { t: 'sq', r: '\\sqrt{}', back: 1, w: true },
  { t: 'sr', r: '^{2}', w: true },
  { t: 'cb', r: '^{3}', w: true },
  { t: 'lr', r: '\\left(  \\right)', back: 8, w: true },
  { t: 'RR', r: '\\mathbb{R}', w: true },
  { t: 'NN', r: '\\mathbb{N}', w: true },
  { t: 'ZZ', r: '\\mathbb{Z}', w: true },
  { t: 'CC', r: '\\mathbb{C}', w: true },
  { t: '@a', r: '\\alpha', w: false },
  { t: '@b', r: '\\beta', w: false },
  { t: '@g', r: '\\gamma', w: false },
  { t: '@G', r: '\\Gamma', w: false },
  { t: '@d', r: '\\delta', w: false },
  { t: '@D', r: '\\Delta', w: false },
  { t: '@e', r: '\\epsilon', w: false },
  { t: ':e', r: '\\varepsilon', w: false },
  { t: '@z', r: '\\zeta', w: false },
  { t: '@t', r: '\\theta', w: false },
  { t: '@T', r: '\\Theta', w: false },
  { t: '@k', r: '\\kappa', w: false },
  { t: '@l', r: '\\lambda', w: false },
  { t: '@L', r: '\\Lambda', w: false },
  { t: '@s', r: '\\sigma', w: false },
  { t: '@S', r: '\\Sigma', w: false },
  { t: '@o', r: '\\omega', w: false },
  { t: '@O', r: '\\Omega', w: false },
];

type PenPreset = {
  id: string;
  type: PenTool;
  color: string;
  size: number;
  opacity: number;
};

const PEN_STORAGE_KEY = 'smp_studio_pens_v1';
const MAX_PENS = 6;
const DEFAULT_PENS: PenPreset[] = [
  { id: 'pen-1', type: 'fountain', color: '#0F172A', size: 1.8, opacity: 1 },
  { id: 'pen-2', type: 'ballpoint', color: '#B91C1C', size: 1.2, opacity: 1 },
  { id: 'pen-3', type: 'highlighter', color: '#fde047', size: 4.8, opacity: 0.38 },
];

function loadSavedPens(): PenPreset[] {
  try {
    if (typeof window === 'undefined') return DEFAULT_PENS;
    const raw = localStorage.getItem(PEN_STORAGE_KEY);
    if (!raw) return DEFAULT_PENS;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0 && parsed.length <= MAX_PENS) {
      return parsed.filter(
        (p: PenPreset) =>
          p &&
          typeof p.id === 'string' &&
          (p.type === 'fountain' || p.type === 'ballpoint' || p.type === 'highlighter') &&
          typeof p.color === 'string' &&
          typeof p.size === 'number' &&
          typeof p.opacity === 'number'
      );
    }
  } catch {
    // ignore storage errors
  }
  return DEFAULT_PENS;
}

const PEN_TYPE_META: Record<PenTool, string> = {
  fountain: 'Bút máy',
  ballpoint: 'Bút bi',
  highlighter: 'Dạ quang',
};

const PenStrokePreview: React.FC<{ pen: PenPreset; width?: number; height?: number }> = ({
  pen,
  width = 188,
  height = 48,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    c.width = width * dpr;
    c.height = height * dpr;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    // Draw sample math text underneath highlighter so user sees real translucency!
    if (pen.type === 'highlighter') {
      ctx.save();
      ctx.font = 'italic 600 15px "Playfair Display", Georgia, serif';
      ctx.fillStyle = '#0f172a';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('f(x) = x² + 1', width / 2, height / 2);
      ctx.restore();
    }

    const padX = 16;
    const midY = height / 2;
    const amp = pen.type === 'highlighter' ? 1.5 : height * 0.25;
    const steps = 32;
    const pts = Array.from({ length: steps + 1 }, (_, i) => {
      const t = i / steps;
      const x = padX + t * (width - padX * 2);
      const y = midY - Math.sin(t * Math.PI * 2) * amp;
      const pressure =
        pen.type === 'fountain'
          ? 0.14 + 0.84 * Math.pow(Math.abs(Math.sin(t * Math.PI * 1.5)), 1.15)
          : pen.type === 'highlighter'
            ? 0.85
            : 0.52;
      return { x, y, pressure, t: i * 8 };
    });

    renderInkStroke(
      ctx,
      {
        id: '__preview__',
        tool: pen.type,
        color: pen.color,
        size: pen.type === 'highlighter' ? Math.min(6.5, pen.size) : pen.size,
        opacity: pen.opacity,
        points: pts,
      },
      false
    );
  }, [pen.type, pen.color, pen.size, pen.opacity, width, height]);

  return (
    <div
      style={{
        width: '100%',
        height,
        borderRadius: 10,
        background: 'rgba(15, 23, 42, 0.04)',
        border: '1px solid rgba(15, 23, 42, 0.06)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
      }}
    >
      <canvas ref={canvasRef} style={{ width, height, display: 'block' }} />
    </div>
  );
};

const MathBlockCard: React.FC<{
  block: MathBlock;
  selected: boolean;
  onSelect: () => void;
  onChange: (patch: Partial<MathBlock> & { height?: number }) => void;
  onDelete: () => void;
  onDone?: () => void;
  onDragStart: (e: React.PointerEvent) => void;
}> = ({ block, selected, onSelect, onChange, onDelete, onDone, onDragStart }) => {
  const [editing, setEditing] = useState(!block.latex.trim());
  const dragOriginRef = useRef<{ x: number; y: number } | null>(null);
  const richHostRef = useRef<HTMLDivElement | null>(null);
  const taId = `smp-studio-ve-${block.id}`;
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  const boxLabel: Record<MathBlock['boxKind'], string> = {
    none: '',
    problem: 'Bài toán',
    lemma: 'Bổ đề',
    theorem: 'Định lý',
    solution: 'Lời giải',
  };

  // Mount SMP's CodeMirror 6 Live Visual Engine inside an isolated imperative container
  // so SMPRichEditor's wrap.appendChild(textarea) never conflicts with React reconciliation!
  useEffect(() => {
    if (!editing) return;
    const host = richHostRef.current;
    if (!host) return;

    host.innerHTML = '';
    const ta = document.createElement('textarea');
    ta.id = taId;
    ta.className = 'studio-math-raw';
    ta.value = block.latex || '';
    ta.placeholder = '';
    host.appendChild(ta);

    let cancelled = false;
    let pollTimer: number | null = null;
    const syncHandler = () => {
      const api = (window as unknown as {
        SMPRichEditor?: { getValue: (id: string) => string };
      }).SMPRichEditor;
      const nextVal = api ? api.getValue(taId) : ta.value;
      onChangeRef.current({ latex: nextVal });
    };
    ta.addEventListener('input', syncHandler);
    ta.addEventListener('change', syncHandler);

    const attachEditor = () => {
      if (cancelled) return;
      const api = (window as unknown as {
        SMPRichEditor?: { attach: (id: string, opts?: Record<string, unknown>) => unknown };
      }).SMPRichEditor;
      if (!api) {
        pollTimer = window.setTimeout(attachEditor, 120);
        return;
      }
      api.attach(taId, { placeholder: '' });
    };
    attachEditor();

    return () => {
      cancelled = true;
      if (pollTimer !== null) window.clearTimeout(pollTimer);
      ta.removeEventListener('input', syncHandler);
      ta.removeEventListener('change', syncHandler);
      host.innerHTML = '';
    };
  }, [editing, taId]);

  const startResize = (dir: 'n' | 's' | 'e' | 'w') => (e: React.PointerEvent) => {
    e.stopPropagation();
    e.preventDefault();
    const startX = e.clientX;
    const startY = e.clientY;
    const origX = block.x;
    const origY = block.y;
    const origW = block.width || 280;
    const cardEl = (e.currentTarget as HTMLElement).parentElement;
    const origH = (block as MathBlock & { height?: number }).height || cardEl?.getBoundingClientRect().height || 88;
    const onMove = (ev: PointerEvent) => {
      const dx = ev.clientX - startX;
      const dy = ev.clientY - startY;
      if (dir === 'e') {
        onChangeRef.current({ width: Math.max(160, Math.min(960, Math.round(origW + dx))) });
      } else if (dir === 'w') {
        const nextW = Math.max(160, Math.min(960, Math.round(origW - dx)));
        const appliedDx = origW - nextW;
        onChangeRef.current({ x: Math.round(origX + appliedDx), width: nextW });
      } else if (dir === 's') {
        onChangeRef.current({ height: Math.max(68, Math.min(720, Math.round(origH + dy))) });
      } else if (dir === 'n') {
        const nextH = Math.max(68, Math.min(720, Math.round(origH - dy)));
        const appliedDy = origH - nextH;
        onChangeRef.current({ y: Math.round(origY + appliedDy), height: nextH });
      }
    };
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const blockHeight = (block as MathBlock & { height?: number }).height;

  return (
    <div
      className={`studio-math-block ${block.boxKind !== 'none' ? `box-${block.boxKind}` : ''} ${
        selected ? 'selected' : ''
      }`}
      style={{ left: block.x, top: block.y, width: block.width, minWidth: 160, minHeight: blockHeight, position: 'absolute', display: 'flex', flexDirection: 'column' }}
      onPointerDown={(e) => {
        e.stopPropagation();
        onSelect();
      }}
    >
      <div className="studio-math-header" style={{ cursor: 'grab' }} onPointerDown={onDragStart}>
        <span>{block.boxKind !== 'none' ? (block.title || boxLabel[block.boxKind]) : ''}</span>
        <div className="studio-math-actions">
          {editing && (
            <button
              type="button"
              className="studio-math-mini-btn"
              title="Xong"
              style={{ color: '#009eb3', fontWeight: 700 }}
              onPointerDown={(e) => {
                e.stopPropagation();
                e.preventDefault();
              }}
              onClick={(e) => {
                e.stopPropagation();
                const api = (window as unknown as {
                  SMPRichEditor?: { getValue: (id: string) => string };
                }).SMPRichEditor;
                const latest = api?.getValue(taId) ?? block.latex;
                onChangeRef.current({ latex: latest });
                if (latest.trim()) setEditing(false);
                onDone?.();
              }}
            >
              ✓
            </button>
          )}
          <button
            type="button"
            className="studio-math-mini-btn studio-math-close"
            title="Xóa khối"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={onDelete}
          >
            ✕
          </button>
        </div>
      </div>

      {editing ? (
        <div
          ref={richHostRef}
          className="studio-math-rich-wrap"
          onPointerDown={(e) => e.stopPropagation()}
          onKeyDown={(e) => {
            e.stopPropagation();
            if ((e.key === 'Escape' || ((e.ctrlKey || e.metaKey) && e.key === 'Enter')) && block.latex.trim()) {
              e.preventDefault();
              setEditing(false);
            }
          }}
        />
      ) : (
        <div
          className="studio-math-preview"
          title="Kéo để di chuyển · Chạm để sửa"
          style={{ padding: '2px 2px', fontSize: `${Math.max(13, block.fontSize - 3)}px`, color: block.color, lineHeight: 1.45, cursor: 'grab', minHeight: 22, overflowWrap: 'anywhere', whiteSpace: 'pre-wrap' }}
          onPointerDown={(e) => {
            dragOriginRef.current = { x: e.clientX, y: e.clientY };
            onDragStart(e);
          }}
          onClick={(e) => {
            const orig = dragOriginRef.current;
            dragOriginRef.current = null;
            if (orig && Math.hypot(e.clientX - orig.x, e.clientY - orig.y) > 4) return;
            setEditing(true);
          }}
          ref={(el) => {
            if (el) {
              // Safely display legacy \textbf{\Large ...} / \textbf{...} Beamer strings without raw HTML injection
              const normalized = (block.latex || '')
                .replace(/\\textbf\{\\Large\s+([^}]+)\}/g, '$1')
                .replace(/\\textbf\{([^}]+)\}/g, '$1')
                .replace(/\\textit\{([^}]+)\}/g, '$1');
              el.textContent = normalized;
              window.MathJax?.typesetPromise?.([el]).catch(() => {});
            }
          }}
        />
      )}

      {/* 4-direction resize handles (left / right / top / bottom) */}
      <div className="studio-math-resize-e" title="Kéo phải để đổi chiều rộng" onPointerDown={startResize('e')} />
      <div className="studio-math-resize-w" title="Kéo trái để đổi chiều rộng" onPointerDown={startResize('w')} />
      <div className="studio-math-resize-s" title="Kéo xuống để đổi chiều cao" onPointerDown={startResize('s')} />
      <div className="studio-math-resize-n" title="Kéo lên để đổi chiều cao" onPointerDown={startResize('n')} />
    </div>
  );
};

const MacSelect: React.FC<{
  value: string;
  options: { value: string; label: string }[];
  onChange: (val: string) => void;
}> = ({ value, options, onChange }) => {
  const [open, setOpen] = useState(false);
  const cur = options.find((o) => o.value === value)?.label || value;
  return (
    <div style={{ position: 'relative' }}>
      <button
        type="button"
        className="mac-select-trigger"
        onClick={(e) => { e.stopPropagation(); setOpen((v) => !v); }}
      >
        <span>{cur}</span>
        <span style={{ fontSize: 10, opacity: 0.6 }}>▾</span>
      </button>
      {open && (
        <div
          className="studio-popover mac-select-menu"
          onClick={(e) => e.stopPropagation()}
        >
          {options.map((opt) => (
            <button
              key={opt.value}
              type="button"
              className={`mac-select-item ${opt.value === value ? 'on' : ''}`}
              onClick={() => { onChange(opt.value); setOpen(false); }}
            >
              <span style={{ width: 12, textAlign: 'center', fontSize: 11 }}>{opt.value === value ? '✓' : ''}</span>
              <span>{opt.label}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

// ========================================================
//   MAIN SMP STUDIO COMPONENT
// ========================================================
export default function SmpStudio() {
  const [doc, setDoc] = useState<StudioDocument>(() => createEmptyDocument('Sổ mới 1'));
  const [docLoaded, setDocLoaded] = useState(false);
  const [notebooks, setNotebooks] = useState<StudioMeta[]>([]);
  const [openTabs, setOpenTabs] = useState<{ id: string; title: string }[]>([]);
  const [trashNotebooks, setTrashNotebooks] = useState<StudioMeta[]>([]);
  const [showTrashTab, setShowTrashTab] = useState(false);
  const [nbSearch, setNbSearch] = useState('');
  const [nbFolderFilter, setNbFolderFilter] = useState<string>('ALL');
  const [openFolders, setOpenFolders] = useState<Record<string, boolean>>(() => {
    try {
      const raw = localStorage.getItem('smp_studio_open_folders');
      return raw ? JSON.parse(raw) : { 'Số học': true, 'Hình học': true };
    } catch {
      return { 'Số học': true, 'Hình học': true };
    }
  });
  const [folders, setFolders] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem('smp_studio_folders');
      const parsed: string[] = raw ? JSON.parse(raw) : ['Số học', 'Hình học', 'Đại số', 'Tổ hợp', 'Bổ đề', 'Nháp'];
      const migrated = parsed.map((x) => (x === 'Bộ đề' ? 'Bổ đề' : x)).filter((x, i, a) => a.indexOf(x) === i);
      if (!migrated.includes('Bổ đề')) migrated.push('Bổ đề');
      if (!migrated.includes('Nháp')) migrated.push('Nháp');
      return migrated;
    } catch {
      return ['Số học', 'Hình học', 'Đại số', 'Tổ hợp', 'Nháp'];
    }
  });
  const [folderColors, setFolderColors] = useState<Record<string, string>>(() => {
    try {
      const raw = localStorage.getItem('smp_studio_folder_colors');
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });
  const [pageColors, setPageColors] = useState<Record<string, string>>(() => {
    try {
      const raw = localStorage.getItem('smp_studio_page_colors');
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });
  const [treeMenu, setTreeMenu] = useState<{ kind: 'folder' | 'page'; id: string } | null>(null);
  const saveFolders = (next: string[]) => {
    setFolders(next);
    try { localStorage.setItem('smp_studio_folders', JSON.stringify(next)); } catch {}
  };
  const saveFolderColors = (next: Record<string, string>) => {
    setFolderColors(next);
    try { localStorage.setItem('smp_studio_folder_colors', JSON.stringify(next)); } catch {}
  };
  const savePageColors = (next: Record<string, string>) => {
    setPageColors(next);
    try { localStorage.setItem('smp_studio_page_colors', JSON.stringify(next)); } catch {}
  };
  const toggleFolder = (name: string) => {
    setOpenFolders((prev) => {
      const next = { ...prev, [name]: !prev[name] };
      try { localStorage.setItem('smp_studio_open_folders', JSON.stringify(next)); } catch {}
      return next;
    });
  };
  const [modeTab, setModeTab] = useState<ModeTab>('ink');
  const [openGeoGroup, setOpenGeoGroup] = useState<string | null>(null);
  const [tool, setTool] = useState<StudioTool>('select');
  const prevToolBeforePanRef = useRef<StudioTool>('fountain');
  const dragGeoRafRef = useRef<number | null>(null);
  const dragGeoPendingRef = useRef<{ id: string; tx: number; ty: number } | null>(null);

  // Personal Pen Case (each pen slot remembers its own type, color, size & opacity)
  const [pens, setPens] = useState<PenPreset[]>(loadSavedPens);
  const [activePenId, setActivePenId] = useState<string>(() => {
    const initial = loadSavedPens();
    return initial[0]?.id || 'pen-1';
  });
  const activePen = useMemo(
    () => pens.find((p) => p.id === activePenId) || pens[0] || DEFAULT_PENS[0],
    [pens, activePenId]
  );

  // Ink / Diagram styling synced with the active personal pen
  const [color, setColor] = useState<string>(() => loadSavedPens()[0]?.color || '#0F172A');
  const [strokeSize, setStrokeSize] = useState<number>(() => loadSavedPens()[0]?.size || 3.5);
  const [inkOpacity, setInkOpacity] = useState<number>(() => loadSavedPens()[0]?.opacity ?? 1);
  const [customColors, setCustomColors] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem('smp_studio_custom_colors_v1');
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed.filter((c) => typeof c === 'string') : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(PEN_STORAGE_KEY, JSON.stringify(pens));
    } catch {
      // ignore storage errors
    }
  }, [pens]);

  const selectPen = useCallback((pen: PenPreset) => {
    setActivePenId(pen.id);
    setTool(pen.type);
    setColor(pen.color);
    setStrokeSize(pen.size);
    setInkOpacity(pen.opacity);
  }, []);

  const updateActivePen = useCallback((patch: Partial<PenPreset>) => {
    setPens((prev) =>
      prev.map((p) => (p.id === activePenId ? { ...p, ...patch } : p))
    );
    if (patch.type !== undefined) setTool(patch.type);
    if (patch.color !== undefined) setColor(patch.color);
    if (patch.size !== undefined) setStrokeSize(patch.size);
    if (patch.opacity !== undefined) setInkOpacity(patch.opacity);
  }, [activePenId]);

  const addCustomColor = useCallback((hex: string) => {
    const clean = hex.toLowerCase();
    setCustomColors((prev) => {
      if (prev.some((c) => c.toLowerCase() === clean)) return prev;
      const next = [...prev.slice(-7), clean];
      try { localStorage.setItem('smp_studio_custom_colors_v1', JSON.stringify(next)); } catch {}
      return next;
    });
    updateActivePen({ color: clean });
  }, [updateActivePen]);

  const duplicateActivePen = useCallback(() => {
    if (pens.length >= MAX_PENS) return;
    const base = activePen;
    const cloneId = `pen-${Date.now().toString(36)}`;
    const clone: PenPreset = { ...base, id: cloneId };
    setPens((prev) => [...prev, clone]);
    setActivePenId(cloneId);
    setTool(clone.type);
    setColor(clone.color);
    setStrokeSize(clone.size);
    setInkOpacity(clone.opacity);
    setDiFlyout(`pen-${cloneId}`);
  }, [pens.length, activePen]);

  const addPenOfType = useCallback((type: PenTool) => {
    if (pens.length >= MAX_PENS) return;
    const defaults: Record<PenTool, { color: string; size: number; opacity: number }> = {
      fountain: { color: '#0f172a', size: 2.0, opacity: 1 },
      ballpoint: { color: '#2563eb', size: 1.5, opacity: 1 },
      highlighter: { color: '#facc15', size: 14, opacity: 0.35 },
    };
    const d = defaults[type];
    const newId = `pen-${Date.now().toString(36)}`;
    const nextPen: PenPreset = { id: newId, type, color: d.color, size: d.size, opacity: d.opacity };
    setPens((prev) => [...prev, nextPen]);
    setActivePenId(newId);
    setTool(nextPen.type);
    setColor(nextPen.color);
    setStrokeSize(nextPen.size);
    setInkOpacity(nextPen.opacity);
    setDiFlyout(`pen-${newId}`);
  }, [pens.length]);

  const deletePen = useCallback((penId: string) => {
    setPens((prev) => {
      if (prev.length <= 1) return prev;
      const next = prev.filter((p) => p.id !== penId);
      if (activePenId === penId && next[0]) {
        setActivePenId(next[0].id);
        setTool(next[0].type);
        setColor(next[0].color);
        setStrokeSize(next[0].size);
        setInkOpacity(next[0].opacity);
      }
      return next;
    });
    setDiFlyout(null);
  }, [activePenId]);

  const [dragPenId, setDragPenId] = useState<string | null>(null);
  const [dragOverPenId, setDragOverPenId] = useState<string | null>(null);

  const reorderPens = useCallback((fromId: string, toId: string) => {
    if (fromId === toId) return;
    setPens((prev) => {
      const fromIdx = prev.findIndex((p) => p.id === fromId);
      const toIdx = prev.findIndex((p) => p.id === toId);
      if (fromIdx < 0 || toIdx < 0) return prev;
      const next = [...prev];
      const [moved] = next.splice(fromIdx, 1);
      next.splice(toIdx, 0, moved);
      return next;
    });
  }, []);

  const movePen = useCallback((penId: string, dir: -1 | 1) => {
    setPens((prev) => {
      const idx = prev.findIndex((p) => p.id === penId);
      const target = idx + dir;
      if (idx < 0 || target < 0 || target >= prev.length) return prev;
      const next = [...prev];
      const [moved] = next.splice(idx, 1);
      next.splice(target, 0, moved);
      return next;
    });
  }, []);
  const [diagramStyle, setDiagramStyle] = useState<DiagramStyle>('sketchy');
  const [applePencilOnly, setApplePencilOnly] = useState(false);
  const [smartInkOn, setSmartInkOn] = useState(false);
  const [activeRefLineIds, setActiveRefLineIds] = useState<string[]>([]);
  const [smartChip, setSmartChip] = useState<{ label: string; rawStroke: InkStroke; addedIds: string[] } | null>(null);
  const [studioToast, setStudioToast] = useState<string | null>(null);
  const smartChipTimerRef = useRef<number | null>(null);
  const studioToastTimerRef = useRef<number | null>(null);
  const [activeLayer, setActiveLayer] = useState<'clean' | 'draft'>('clean');
  const [hideDraft, setHideDraft] = useState(false);
  const [cleanProofMode, setCleanProofMode] = useState<boolean>(() => {
    try {
      const p = JSON.parse(localStorage.getItem('smp_studio_prefs_v1') || '{}');
      return !!p.cleanProofMode;
    } catch {
      return false;
    }
  });
  const [showConjectures, setShowConjectures] = useState(false);
  const [showTimerChecklist, setShowTimerChecklist] = useState(false);
  const [timerChecks, setTimerChecks] = useState<[boolean, boolean, boolean]>([false, false, false]);
  const [nbPins, setNbPins] = useState<Record<string, string>>(() => {
    try {
      const raw = localStorage.getItem('smp_studio_pins_v1');
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });
  const saveNbPin = useCallback((docId: string, text: string) => {
    setNbPins((prev) => {
      const next = { ...prev, [docId]: text };
      try { localStorage.setItem('smp_studio_pins_v1', JSON.stringify(next)); } catch {}
      return next;
    });
  }, []);
  const [savedLemmas, setSavedLemmas] = useState<Array<{
    id: string;
    title: string;
    createdAt: number;
    previewDataUrl?: string;
    strokes: Stroke[];
    diagrams: DiagramElement[];
    mathBlocks: MathBlock[];
    geoObjects: GeoObject[];
  }>>(() => {
    try {
      const raw = localStorage.getItem('smp_studio_lemmas_v1');
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  const persistLemmas = useCallback((next: typeof savedLemmas) => {
    setSavedLemmas(next);
    try { localStorage.setItem('smp_studio_lemmas_v1', JSON.stringify(next)); } catch {}
  }, []);
  const [showSettings, setShowSettings] = useState(false);
  const [smartInkAutoLabel, setSmartInkAutoLabel] = useState<boolean>(() => {
    try {
      return typeof window !== 'undefined' && localStorage.getItem('smp_smart_ink_auto_label') === '1';
    } catch {
      return false;
    }
  });
  const [labelingPointId, setLabelingPointId] = useState<string | null>(null);
  const pendingLabelRef = useRef<{ pointId: string; strokes: { id: string; pts: Point2D[] }[]; ts: number } | null>(null);
  const labelCommitTimerRef = useRef<number | null>(null);
  const [showQuickGuide, setShowQuickGuide] = useState(() => {
    try {
      return typeof window !== 'undefined' && localStorage.getItem('smp_studio_guide_seen') !== '1';
    } catch {
      return false;
    }
  });
  const dismissQuickGuide = useCallback(() => {
    setShowQuickGuide(false);
    try {
      localStorage.setItem('smp_studio_guide_seen', '1');
    } catch { /* ignore */ }
  }, []);
  const [paperPreset, setPaperPreset] = useState<'cream' | 'white' | 'chalk' | 'navy'>(() => {
    try {
      const p = JSON.parse(localStorage.getItem('smp_studio_prefs_v1') || '{}');
      return p.paperPreset === 'cream' || p.paperPreset === 'chalk' || p.paperPreset === 'navy' ? p.paperPreset : 'white';
    } catch {
      return 'white';
    }
  });
  const [darkUi, setDarkUi] = useState<boolean>(() => {
    try {
      if (typeof window === 'undefined') return false;
      const saved = localStorage.getItem('smp_studio_theme');
      if (saved === 'dark') return true;
      if (saved === 'light') return false;
      return document.body.classList.contains('dark-mode');
    } catch {
      return false;
    }
  });
  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.body.classList.toggle('dark-mode', darkUi);
    document.documentElement.classList.toggle('dark-mode', darkUi);
  }, [darkUi]);
  const islandRef = useRef<HTMLDivElement | null>(null);
  const [sliderPillY, setSliderPillY] = useState<number | null>(null);
  const [zoomLocked, setZoomLocked] = useState<boolean>(() => {
    try {
      const p = JSON.parse(localStorage.getItem('smp_studio_prefs_v1') || '{}');
      return !!p.zoomLocked;
    } catch {
      return false;
    }
  });
  const [glassOpacity, setGlassOpacity] = useState<number>(() => {
    try {
      const v = parseFloat(localStorage.getItem('smp_studio_glass_opacity') || '0.68');
      return Number.isFinite(v) ? Math.max(0.35, Math.min(0.98, v)) : 0.68;
    } catch {
      return 0.68;
    }
  });
  const [showGeoHints, setShowGeoHints] = useState<boolean>(() => {
    try {
      const v = localStorage.getItem('smp_studio_show_geo_hints');
      return v === null ? true : v === '1';
    } catch {
      return true;
    }
  });
  const [geoPanelOpen, setGeoPanelOpen] = useState(false);
  const [savedTransforms, setSavedTransforms] = useState<
    (
      | { id: string; kind: 'geo-spiral'; centerId: string; fromId: string; toId: string; label: string; icon: string }
      | { id: string; kind: 'geo-invert'; circleId: string; label: string; icon: string }
      | { id: string; kind: 'geo-reflect-point'; centerId: string; label: string; icon: string }
      | { id: string; kind: 'geo-reflect-line'; aId: string; bId: string; label: string; icon: string }
    )[]
  >([]);
  const [activeTransformId, setActiveTransformId] = useState<string | null>(null);
  const [quickEraserPos, setQuickEraserPos] = useState<{ x: number; y: number } | null>(null);
  const [quickFabTool, setQuickFabTool] = useState<StudioTool>(() => {
    try {
      return (localStorage.getItem('smp_studio_quick_fab_tool') as StudioTool) || 'eraser';
    } catch {
      return 'eraser';
    }
  });
  const [quickFabMenuOpen, setQuickFabMenuOpen] = useState(false);
  const quickEraserDragRef = useRef<{ startX: number; startY: number; origX: number; origY: number; moved: boolean } | null>(null);
  const [showHiddenGeo, setShowHiddenGeo] = useState(false);
  useEffect(() => {
    if (modeTab !== 'geo' && geoPanelOpen) setGeoPanelOpen(false);
  }, [modeTab, geoPanelOpen]);
  useEffect(() => {
    try {
      localStorage.setItem('smp_studio_show_geo_hints', showGeoHints ? '1' : '0');
    } catch {}
  }, [showGeoHints]);
  useEffect(() => {
    try {
      localStorage.setItem('smp_studio_glass_opacity', String(glassOpacity));
    } catch {}
    if (shellRef.current) {
      const rgb = darkUi ? '20, 28, 40' : '255, 255, 255';
      shellRef.current.style.setProperty('--studio-surface', `rgba(${rgb}, ${glassOpacity})`);
    }
  }, [glassOpacity, darkUi]);
  useEffect(() => {
    try {
      localStorage.setItem(
        'smp_studio_prefs_v1',
        JSON.stringify({ paperPreset, zoomLocked, cleanProofMode })
      );
    } catch {}
  }, [paperPreset, zoomLocked, cleanProofMode]);
  const [presentationMode, setPresentationMode] = useState(false);
  const [showPageOverview, setShowPageOverview] = useState(false);
  const [overviewThumbs, setOverviewThumbs] = useState<string[]>([]);
  const [overviewDeleteIdx, setOverviewDeleteIdx] = useState<number | null>(null);
  const overviewLongPressRef = useRef<number | null>(null);
  const bookMorphTimerRef = useRef<number | null>(null);
  const [dashReceding, setDashReceding] = useState(false);
  const [dashSlideIn, setDashSlideIn] = useState(false);
  const pendingTouchGeoRef = useRef<{ pointerId: number; screenX: number; screenY: number; worldPt: Point2D } | null>(null);

  useEffect(() => {
    if (!showPageOverview) return;
    let alive = true;
    renderPageThumbnails(doc, { hideDraft, thumbWidth: doc.pageMode === 'beamer' ? 280 : 210 }).then((urls) => {
      if (alive) setOverviewThumbs(urls);
    });
    return () => {
      alive = false;
    };
  }, [showPageOverview, doc, hideDraft]);
  const [dragOverPageIdx, setDragOverPageIdx] = useState<number | null>(null);
  const [showTimerMenu, setShowTimerMenu] = useState(false);
  const [timerSec, setTimerSec] = useState(0);
  const [timerCountdown, setTimerCountdown] = useState(false);
  const [timerRunning, setTimerRunning] = useState(false);
  const [customTimerMin, setCustomTimerMin] = useState('180');
  const [timerModeTab, setTimerModeTab] = useState<'exam' | 'practice'>('exam');
  const [splitView, setSplitView] = useState(false);
  const [splitDocBg, setSplitDocBg] = useState<string | null>(null);
  const [splitDocId, setSplitDocId] = useState<string>('');
  const [splitDocPages, setSplitDocPages] = useState<string[]>([]);
  const [splitMode, setSplitMode] = useState<'pdf' | 'article'>('pdf');
  const [splitArticleUrl, setSplitArticleUrl] = useState<string>('https://smp-math.com/');
  const [splitRatio, setSplitRatio] = useState<number>(42);
  const [snapPreviewSide, setSnapPreviewSide] = useState<'left' | null>(null);
  const [useDynamicIsland, setUseDynamicIsland] = useState(true);
  const [islandExpanded, setIslandExpanded] = useState(true);
  const [showDiPillars, setShowDiPillars] = useState(false);
  const [diFlyout, setDiFlyout] = useState<string | null>(null);
  const [tikzInput, setTikzInput] = useState('');
  const [importTab, setImportTab] = useState<'tikz' | 'json'>('tikz');
  const [geoProblemImg, setGeoProblemImg] = useState<string | null>(null);
  const [eraserMode, setEraserMode] = useState<'stroke' | 'pixel' | 'laser'>('stroke');
  const [islandDock, setIslandDock] = useState<'right' | 'left' | 'top' | 'bottom'>('right');
  const [islandCorner, setIslandCorner] = useState<'tl' | 'tr' | 'bl' | 'br' | null>(null);
  const [islandDragPos, setIslandDragPos] = useState<Point2D | null>(null);
  const islandDragRef = useRef<{ startX: number; startY: number; moved: boolean } | null>(null);

  useEffect(() => {
    const island = islandRef.current;
    if (!island) { setSliderPillY(null); return; }
    const activeBtn = island.querySelector<HTMLElement>('[data-di-active="1"]');
    if (!activeBtn) { setSliderPillY(null); return; }
    const islandRect = island.getBoundingClientRect();
    const btnRect = activeBtn.getBoundingClientRect();
    setSliderPillY(btnRect.top - islandRect.top + (btnRect.height - 40) / 2);
  }, [tool, modeTab, eraserMode, islandExpanded, islandDock, islandDragPos, activePenId, pens]);

  // Viewport & Fullscreen Zen
  const [camera, setCamera] = useState<CameraState>({ x: 40, y: 24, zoom: 1 });
  const [isZen, setIsZen] = useState(false);
  const [isActivelyDrawing, setIsActivelyDrawing] = useState(false);

  // Selection / Lasso / Geo construction state
  const [selectedDiagramId, setSelectedDiagramId] = useState<string | null>(null);
  const [selectedMathId, setSelectedMathId] = useState<string | null>(null);
  const [selectedGeoIds, setSelectedGeoIds] = useState<string[]>([]);
  const [geoBarAnchor, setGeoBarAnchor] = useState<{ x: number; y: number } | null>(null);
  const [geoBarSub, setGeoBarSub] = useState<'color' | 'stroke' | 'more' | null>(null);
  const [isDraggingGeo, setIsDraggingGeo] = useState(false);
  const [geoPendingIds, setGeoPendingIds] = useState<string[]>([]);
  const [lastGeoToolByGroup, setLastGeoToolByGroup] = useState<Record<string, GeoTool>>({});
  const [presentMode, setPresentMode] = useState(false);
  const [presentSlideIdx, setPresentSlideIdx] = useState(0);
  const [beamerThemeId, setBeamerThemeId] = useState<'madrid' | 'berlin' | 'metropolis' | 'cambridge' | 'smp'>('smp');

  useEffect(() => {
    try {
      const raw = localStorage.getItem('smp_studio_beamer_meta_v1');
      if (raw) {
        const parsed = JSON.parse(raw);
        const t = parsed?.[doc.id]?.theme;
        if (t) setBeamerThemeId(t);
      }
    } catch {}
  }, [doc.id]);

  const enterPresentMode = useCallback(() => {
    setPresentMode(true);
    setPresentSlideIdx(doc.activePageIndex || 0);
    setDiFlyout(null);
    setShowDiPillars(false);
    setShowSettings(false);
    setShowExportModal(false);
    try {
      const el = shellRef.current;
      if (el && el.requestFullscreen && !document.fullscreenElement) {
        el.requestFullscreen().catch(() => {});
      }
    } catch {}
  }, [doc.activePageIndex]);

  const exitPresentMode = useCallback(() => {
    setPresentMode(false);
    try {
      if (document.fullscreenElement && document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      }
    } catch {}
  }, []);

  useEffect(() => {
    if (!presentMode) return;
    const onFsChange = () => {
      if (!document.fullscreenElement) setPresentMode(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        exitPresentMode();
      } else if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'PageDown') {
        e.preventDefault();
        setPresentSlideIdx((i) => Math.min((doc.pages?.length || 1) - 1, i + 1));
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        e.preventDefault();
        setPresentSlideIdx((i) => Math.max(0, i - 1));
      }
    };
    document.addEventListener('fullscreenchange', onFsChange);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('fullscreenchange', onFsChange);
      window.removeEventListener('keydown', onKey);
    };
  }, [presentMode, doc.pages?.length, exitPresentMode]);

  useEffect(() => {
    if (!presentMode) return;
    const sheetH = doc.pageMode === 'beamer' ? 630 : 1188;
    const targetY = presentSlideIdx * sheetH;
    setCamera((c) => ({ ...c, y: -targetY * c.zoom + 24 }));
  }, [presentMode, presentSlideIdx, doc.pageMode]);
  const [lassoStrokeIds, setLassoStrokeIds] = useState<string[]>([]);
  useEffect(() => {
    setSelectedGeoIds([]);
    setGeoBarAnchor(null);
    setLassoStrokeIds([]);
    setLassoDiagramIds([]);
    setLassoMathIds([]);
    setLassoPillPos(null);
    setLassoSub(null);
    const ac = activeCanvasRef.current;
    if (ac) {
      const ctx = ac.getContext('2d');
      ctx?.clearRect(0, 0, ac.width, ac.height);
    }
  }, [tool, modeTab]);
  const [lassoDiagramIds, setLassoDiagramIds] = useState<string[]>([]);
  const [lassoMathIds, setLassoMathIds] = useState<string[]>([]);
  const [lassoPillPos, setLassoPillPos] = useState<Point2D | null>(null);
  const [lassoSub, setLassoSub] = useState<'color' | 'size' | 'more' | null>(null);
  const [lassoColor, setLassoColor] = useState<string>('#1d2638');
  const [isOcrLoading, setIsOcrLoading] = useState(false);

  // Modals
  const [showExportModal, setShowExportModal] = useState(false);
  const [exportTab, setExportTab] = useState<'tikz' | 'tex'>('tex');
  const [showNotebooksModal, setShowNotebooksModal] = useState(false);
  const pdfInputRef = useRef<HTMLInputElement | null>(null);
  const [showDashboard, setShowDashboard] = useState(() => {
    try {
      if (typeof window === 'undefined') return false;
      const params = new URLSearchParams(window.location.search);
      if (params.get('doc')) return false;
      return params.get('view') === 'library';
    } catch {
      return false;
    }
  });
  const modePillsRef = useRef<HTMLDivElement | null>(null);
  const [subbarCenterX, setSubbarCenterX] = useState<number | null>(null);
  const [saveIndicator, setSaveIndicator] = useState<'saved' | 'saving' | 'error'>('saved');
  const docRef = useRef(doc);
  docRef.current = doc;

  // Refs for 120Hz zero-re-render active drawing & multi-touch camera
  const shellRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const staticCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const activeCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const bgImgRef = useRef<{ url: string; img: HTMLImageElement } | null>(null);
  const pageImgCacheRef = useRef<Map<string, HTMLImageElement>>(new Map());

  const historyRef = useRef(new StudioHistory(80));
  const [historyTick, setHistoryTick] = useState(0);

  const activeStrokeRef = useRef<InkStroke | null>(null);
  const activePenIdRef = useRef<number | null>(null);
  const prevToolBeforeEraserRef = useRef<StudioTool>('fountain');
  const activeRafRef = useRef<number | null>(null);
  const isSafariOrIPadRef = useRef<boolean>(
    typeof navigator !== 'undefined' &&
      (/iPad|iPhone|iPod/i.test(navigator.userAgent) ||
        (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1) ||
        (/Safari/i.test(navigator.userAgent) && !/Chrome|CriOS|Edg/i.test(navigator.userAgent)))
  );
  const predictedPtRef = useRef<Point2D | null>(null);
  const geoHoverPtRef = useRef<Point2D | null>(null);
  const laserTrailRef = useRef<{ x: number; y: number; t: number }[]>([]);
  const holdTimerRef = useRef<number | null>(null);
  const lassoPolyRef = useRef<Point2D[]>([]);
  const activeDiagramRef = useRef<DiagramElement | null>(null);
  const dragStateRef = useRef<
    | { kind: 'pan'; startScreen: Point2D; startCam: CameraState }
    | { kind: 'diagram'; id: string; startWorld: Point2D; origX: number; origY: number }
    | { kind: 'geoPoint'; id: string; offsetX: number; offsetY: number }
    | { kind: 'geoLabel'; id: string; ptX: number; ptY: number }
    | { kind: 'math'; id: string; startScreen: Point2D; origX: number; origY: number }
    | { kind: 'lassoMove'; lastWorld: Point2D }
    | null
  >(null);

  // Multi-touch pinch-zoom & 2/3-finger tap Undo/Redo tracker
  const activePointersRef = useRef<Map<number, Point2D>>(new Map());
  const pinchStartRef = useRef<{ dist: number; mid: Point2D; cam: CameraState } | null>(null);
  const touchTapRef = useRef<{ startTime: number; maxTouches: number } | null>(null);

  const evaluatedGeo = useMemo(() => evaluateGeoScene(doc.geoObjects), [doc.geoObjects]);
  const conjectures = useMemo(() => {
    if (doc.geoObjects.length < 3) return [];
    return detectConjectures(evaluatedGeo, 6);
  }, [evaluatedGeo, doc.geoObjects.length]);

  // ── Load shared link (#smp=...) OR initial notebook & trash from IndexedDB ──
  useEffect(() => {
    let mounted = true;
    const hash = typeof window !== 'undefined' ? window.location.hash : '';
    if (hash.startsWith('#smp=')) {
      try {
        if (hash.length > 2_000_000) {
          throw new Error('Link chia sẻ vượt quá giới hạn kích thước an toàn.');
        }
        const b64 = decodeURIComponent(hash.slice(5));
        const json = decodeURIComponent(escape(atob(b64)));
        const shared = JSON.parse(json) as Partial<StudioDocument>;
        if (!shared || typeof shared !== 'object') {
          throw new Error('Dữ liệu không hợp lệ.');
        }
        const imported: StudioDocument = {
          ...createEmptyDocument(typeof shared.title === 'string' ? shared.title.slice(0, 140) : 'Bài chia sẻ SMP'),
          pageMode: shared.pageMode === 'beamer' || shared.pageMode === 'infinite' ? shared.pageMode : 'a4',
          paperStyle: shared.paperStyle || 'dot',
          strokes: Array.isArray(shared.strokes) ? shared.strokes.slice(0, 20000) : [],
          diagrams: Array.isArray(shared.diagrams) ? shared.diagrams.slice(0, 2000) : [],
          geoObjects: Array.isArray(shared.geoObjects) ? shared.geoObjects.slice(0, 2000) : [],
          mathBlocks: Array.isArray(shared.mathBlocks) ? shared.mathBlocks.slice(0, 1000) : [],
        };
        saveDocument(imported).then(async () => {
          if (!mounted) return;
          invalidateStrokeCache();
          setDoc(imported);
          setDocLoaded(true);
          setNotebooks(await listDocuments());
          window.history.replaceState(null, '', window.location.pathname);
          notify('✦ Đã mở bài chia sẻ & lưu bản sao về máy bạn!', 'success');
        });
        return () => { mounted = false; };
      } catch {
        notify('Link chia sẻ không hợp lệ.', 'error');
      }
    }
    Promise.all([listDocuments(), listTrashDocuments()]).then(async ([list, trash]) => {
      if (!mounted) return;
      setNotebooks(list);
      setTrashNotebooks(trash);
      const urlDocId = (() => {
        try {
          return new URLSearchParams(window.location.search).get('doc');
        } catch {
          return null;
        }
      })();
      if (list.length > 0 || urlDocId) {
        const targetId = urlDocId || list[0]?.id;
        const latest = (targetId ? await loadDocument(targetId) : null) || (list[0] ? await loadDocument(list[0].id) : null);
        if (latest && mounted) {
          invalidateStrokeCache();
          // Ensure paged documents always start with at least 2 seamless pages
          const ensureTwo =
            latest.pageMode !== 'infinite' && (!latest.pages || latest.pages.length < 2)
              ? {
                  ...latest,
                  pages: [
                    ...(latest.pages && latest.pages.length > 0
                      ? latest.pages
                      : [{ id: uid('pg'), bgImageDataUrl: latest.bgImageDataUrl, strokes: [], diagrams: [], geoObjects: [], mathBlocks: [] }]),
                    { id: uid('pg'), strokes: [], diagrams: [], geoObjects: [], mathBlocks: [] },
                  ],
                }
              : latest;
          setDoc(ensureTwo);
          if (urlDocId && latest.id === urlDocId) {
            setShowDashboard(false);
          }
        }
      } else {
        const res = await saveDocument(docRef.current);
        if (!res.ok && mounted) {
          setSaveIndicator('error');
          notify(res.error || 'Lỗi lưu dữ liệu.', 'error');
        }
        const refreshed = await listDocuments();
        if (mounted) setNotebooks(refreshed);
      }
      if (mounted) setDocLoaded(true);
    });
    return () => {
      mounted = false;
    };
  }, []);

  // Keep browser URL synced with current view (?view=library vs ?doc=<id>) so reload stays on exact page
  useEffect(() => {
    if (!docLoaded || typeof window === 'undefined') return;
    if (window.location.hash.startsWith('#smp=')) return;
    const targetUrl = showDashboard
      ? `${window.location.pathname}?view=library`
      : `${window.location.pathname}?doc=${encodeURIComponent(doc.id)}`;
    const currentUrl = `${window.location.pathname}${window.location.search}`;
    if (currentUrl !== targetUrl) {
      if (!showDashboard && window.location.search.includes('view=library')) {
        window.history.pushState({ view: 'doc', docId: doc.id }, '', targetUrl);
      } else {
        window.history.replaceState({ view: showDashboard ? 'library' : 'doc', docId: doc.id }, '', targetUrl);
      }
    }
  }, [docLoaded, showDashboard, doc.id]);

  // Browser Back button returns to Dashboard instead of leaving Studio for Home
  useEffect(() => {
    const onPop = () => {
      const sp = new URLSearchParams(window.location.search);
      const targetDoc = sp.get('doc');
      if (sp.get('view') === 'library' || !targetDoc) {
        setShowDashboard(true);
      } else if (targetDoc && targetDoc !== doc.id) {
        loadDocument(targetDoc).then((loaded) => {
          if (loaded) {
            setDoc(loaded);
            setShowDashboard(false);
          }
        });
      }
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, [doc.id]);

  // Save exact Page-1 thumbnail (same renderer as Page Overview: cover + ink + geometry + diagrams + math) for Dashboard cards
  useEffect(() => {
    if (!docLoaded || !doc.id || showDashboard) return;
    let cancelled = false;
    const t = window.setTimeout(() => {
      renderPageThumbnails(doc, { hideDraft, thumbWidth: doc.pageMode === 'beamer' ? 280 : 220 })
        .then((urls) => {
          if (cancelled || !urls[0]) return;
          try {
            const raw = localStorage.getItem('smp_studio_page1_thumbs_v1');
            const map = raw ? JSON.parse(raw) : {};
            map[doc.id] = { imgDataUrl: urls[0], paperStyle: doc.paperStyle, pageMode: doc.pageMode };
            localStorage.setItem('smp_studio_page1_thumbs_v1', JSON.stringify(map));
            window.dispatchEvent(new Event('smp-thumb-updated'));
          } catch {}
        })
        .catch(() => {});
    }, 300);
    return () => {
      cancelled = true;
      window.clearTimeout(t);
    };
  }, [docLoaded, showDashboard, doc, hideDraft]);

  // Measure horizontal center of 4-mode pills so top-docked subbar aligns straight underneath
  useEffect(() => {
    if (islandDock !== 'top' || presentationMode || showDashboard) return;
    const update = () => {
      const el = modePillsRef.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      if (r.width > 0) setSubbarCenterX(r.left + r.width / 2);
    };
    const raf = requestAnimationFrame(update);
    window.addEventListener('resize', update);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', update);
    };
  }, [islandDock, presentationMode, showDashboard, openTabs.length, modeTab]);

  // Auto-append page (n + 1) seamlessly the moment user writes/places content on the last page n
  const skipAutoAppendRef = useRef(false);
  useEffect(() => {
    if (!docLoaded || doc.pageMode === 'infinite' || skipAutoAppendRef.current) return;
    const { h: sheetH } = getSheetSize(doc.pageMode);
    if (!sheetH) return;
    const stepH = sheetH + 28;
    const pages = doc.pages && doc.pages.length > 0
      ? doc.pages
      : [{ id: uid('pg'), bgImageDataUrl: doc.bgImageDataUrl, strokes: [], diagrams: [], geoObjects: [], mathBlocks: [] }];

    let maxY = -1;
    for (const s of doc.strokes) {
      for (const p of s.points) if (p.y > maxY) maxY = p.y;
    }
    for (const d of doc.diagrams) {
      const by = d.y + Math.max(0, d.h);
      if (by > maxY) maxY = by;
    }
    for (const m of doc.mathBlocks) {
      if (m.y > maxY) maxY = m.y;
    }
    for (const g of doc.geoObjects) {
      if (g.kind === 'freePoint' && g.y > maxY) maxY = g.y;
    }

    const touchedIdx = maxY >= 0 ? Math.floor(maxY / stepH) : -1;
    const needPages = Math.max(2, touchedIdx + 2);
    if (pages.length < needPages) {
      const extras = Array.from({ length: needPages - pages.length }, () => ({
        id: uid('pg'),
        strokes: [],
        diagrams: [],
        geoObjects: [],
        mathBlocks: [],
      }));
      setDoc((prev) => ({ ...prev, pages: [...pages, ...extras] }));
    }
  }, [docLoaded, doc.pageMode, doc.strokes, doc.diagrams, doc.mathBlocks, doc.geoObjects]);

  // Keep active document registered inside the topbar tabs list (only after real doc loads)
  useEffect(() => {
    if (!docLoaded) return;
    setOpenTabs((prev) => {
      const idx = prev.findIndex((t) => t.id === doc.id);
      if (idx >= 0) {
        if (prev[idx].title === doc.title) return prev;
        const copy = [...prev];
        copy[idx] = { id: doc.id, title: doc.title };
        return copy;
      }
      return [...prev, { id: doc.id, title: doc.title }];
    });
  }, [docLoaded, doc.id, doc.title]);

  // Practice / Exam timer tick (supports both countdown & stopwatch!)
  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setTimerSec((s) => {
        if (timerCountdown) {
          if (s <= 1) {
            setTimerRunning(false);
            setTimerChecks([false, false, false]);
            setShowTimerChecklist(true);
            notify('⏰ Hết giờ làm bài!', 'info');
            return 0;
          }
          return s - 1;
        }
        return s + 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning, timerCountdown]);

  // ── Debounced Local-First Auto-Save + Error Toast + Pagehide Flush ──
  useEffect(() => {
    setSaveIndicator('saving');
    const timer = window.setTimeout(async () => {
      const res = await saveDocument(doc);
      if (!res.ok) {
        setSaveIndicator('error');
        notify(res.error || 'Lỗi lưu dữ liệu.', 'error');
        return;
      }
      setSaveIndicator('saved');
      const [list, trash] = await Promise.all([listDocuments(), listTrashDocuments()]);
      setNotebooks(list);
      setTrashNotebooks(trash);
    }, 380);
    return () => window.clearTimeout(timer);
  }, [doc]);

  useEffect(() => {
    const flush = () => {
      void saveDocument(docRef.current);
    };
    window.addEventListener('pagehide', flush);
    return () => window.removeEventListener('pagehide', flush);
  }, []);

  // ── Sync SMP ToolLayout Focus Button & Body Zen Class ──
  useEffect(() => {
    window.toggleZenMode = () => setIsZen((z) => !z);
    return () => {
      delete window.toggleZenMode;
      document.body.classList.remove('smp-studio-zen-active');
    };
  }, []);

  useEffect(() => {
    document.body.classList.toggle('smp-studio-zen-active', isZen);
    const t = window.setTimeout(() => window.dispatchEvent(new Event('resize')), 40);
    return () => window.clearTimeout(t);
  }, [isZen]);

  const toggleFullscreenZen = useCallback(() => {
    setIsZen((prev) => {
      const next = !prev;
      if (next && shellRef.current?.requestFullscreen) {
        shellRef.current.requestFullscreen().catch(() => {});
      } else if (!next && document.fullscreenElement) {
        document.exitFullscreen().catch(() => {});
      }
      return next;
    });
  }, []);

  // ── History Helpers ──
  const snapshotOf = (d: StudioDocument): SceneSnapshot => ({
    strokes: d.strokes,
    diagrams: d.diagrams,
    geoObjects: d.geoObjects,
    mathBlocks: d.mathBlocks,
  });

  const commitScene = useCallback((updater: (prev: StudioDocument) => StudioDocument) => {
    setDoc((prev) => {
      historyRef.current.push(snapshotOf(prev));
      setHistoryTick((t) => t + 1);
      return updater(prev);
    });
  }, []);

  const handleUndo = useCallback(() => {
    setDoc((prev) => {
      const restored = historyRef.current.undo(snapshotOf(prev));
      if (!restored) return prev;
      setHistoryTick((t) => t + 1);
      return { ...prev, ...restored };
    });
  }, []);

  const handleRedo = useCallback(() => {
    setDoc((prev) => {
      const restored = historyRef.current.redo(snapshotOf(prev));
      if (!restored) return prev;
      setHistoryTick((t) => t + 1);
      return { ...prev, ...restored };
    });
  }, []);

  // Studio-native bottom-left notice (never hijacked by shared.js!)
  const notify = useCallback((msg: string) => {
    setStudioToast(msg);
    if (studioToastTimerRef.current) window.clearTimeout(studioToastTimerRef.current);
    studioToastTimerRef.current = window.setTimeout(() => setStudioToast(null), 2400);
  }, []);

  // Block Safari iPadOS page-level pinch-zoom (gesturestart/gesturechange) so ONLY the paper zooms!
  useEffect(() => {
    const preventSafariZoom = (e: Event) => e.preventDefault();
    document.addEventListener('gesturestart', preventSafariZoom, { passive: false });
    document.addEventListener('gesturechange', preventSafariZoom, { passive: false });
    return () => {
      document.removeEventListener('gesturestart', preventSafariZoom);
      document.removeEventListener('gesturechange', preventSafariZoom);
    };
  }, []);

  // Clear any stuck geometry ghost preview whenever switching tools
  useEffect(() => {
    setGeoPendingIds([]);
    geoHoverPtRef.current = null;
    requestAnimationFrame(() => renderActiveLayer());
  }, [tool]);

  // Keyboard shortcuts (Ctrl+Z, Ctrl+Y, Delete, Escape)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (document.activeElement?.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'math-field') return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedo();
      } else if (e.key === 'Escape') {
        setGeoPendingIds([]);
        setLassoStrokeIds([]);
        setLassoPillPos(null);
        setSelectedDiagramId(null);
        setSelectedMathId(null);
        if (isZen) toggleFullscreenZen();
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        if (selectedGeoIds.length > 0) {
          const delSet = new Set(selectedGeoIds);
          commitScene((prev) => ({
            ...prev,
            geoObjects: prev.geoObjects.filter((obj) => !delSet.has(obj.id) && !Object.values(obj).some((v) => typeof v === 'string' && delSet.has(v))),
          }));
          setSelectedGeoIds([]);
        } else if (selectedDiagramId) {
          commitScene((prev) => ({
            ...prev,
            diagrams: prev.diagrams.filter((d) => d.id !== selectedDiagramId),
          }));
          setSelectedDiagramId(null);
        } else if (lassoStrokeIds.length > 0) {
          const setIds = new Set(lassoStrokeIds);
          commitScene((prev) => ({
            ...prev,
            strokes: prev.strokes.filter((s) => !setIds.has(s.id)),
          }));
          setLassoStrokeIds([]);
          setLassoPillPos(null);
        }
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'v') {
        try {
          const raw = localStorage.getItem('smp_studio_clipboard');
          if (!raw) return;
          const data = JSON.parse(raw) as { strokes?: InkStroke[] };
          if (!data.strokes?.length) return;
          e.preventDefault();
          const clones = data.strokes.map((s) => ({
            ...s,
            id: uid('ink'),
            points: s.points.map((p) => ({ ...p, x: p.x + 28, y: p.y + 28 })),
          }));
          commitScene((prev) => ({ ...prev, strokes: [...prev.strokes, ...clones] }));
          notify(`Đã dán ${clones.length} nét từ trang trước`, 'success');
        } catch {}
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'h') {
        e.preventDefault();
        if (selectedGeoIds.length > 0) {
          const targetId = selectedGeoIds[0];
          commitScene((prev) => ({
            ...prev,
            geoObjects: prev.geoObjects.map((o) =>
              o.id === targetId ? ({ ...o, hidden: !(o as { hidden?: boolean }).hidden } as GeoObject) : o
            ),
          }));
          notify('Đã ẩn/hiện đối tượng (Ctrl+H)', 'info');
        }
      } else if (!e.ctrlKey && !e.metaKey && !e.altKey) {
        const k = e.key.toLowerCase();
        if (k === 'p') { setModeTab('ink'); setTool('fountain'); }
        else if (k === 'e') { setModeTab('ink'); setTool('eraser'); }
        else if (k === 'l') { setModeTab('ink'); setTool('lasso'); }
        else if (k === 'v') { setTool('select'); }
        else if (k === 'h') { setTool('pan'); }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleUndo, handleRedo, isZen, toggleFullscreenZen, selectedDiagramId, lassoStrokeIds, commitScene]);

  // ── Paper Bounds, Centering & Viewport Clamping ──
  const getSheetSize = useCallback((mode: PageMode): { w: number; h: number } => {
    if (mode === 'infinite') return { w: 0, h: 0 };
    if (doc.customSheetW && doc.customSheetH) return { w: doc.customSheetW, h: doc.customSheetH };
    if (mode === 'a4') return { w: 840, h: 1188 };
    if (mode === 'beamer') return { w: 1120, h: 630 };
    return { w: 0, h: 0 };
  }, [doc.customSheetW, doc.customSheetH]);

  const deletePageAt = useCallback(
    (idx: number) => {
      const pages = doc.pages && doc.pages.length > 0 ? doc.pages : [{ id: 'p0', bgImageDataUrl: doc.bgImageDataUrl, strokes: [], diagrams: [], geoObjects: [], mathBlocks: [] }];
      if (pages.length <= 1) {
        notify('Không thể xóa trang duy nhất');
        setOverviewDeleteIdx(null);
        return;
      }
      const { h: rawH } = getSheetSize(doc.pageMode);
      const sheetH = rawH || 1188;
      const y0 = idx * sheetH;
      const y1 = y0 + sheetH;
      const nextPages = pages.filter((_, i) => i !== idx);
      const nextStrokes = doc.strokes
        .filter((st) => !st.points.every((pt) => pt.y >= y0 && pt.y < y1))
        .map((st) => ({
          ...st,
          points: st.points.map((pt) => (pt.y >= y1 ? { ...pt, y: pt.y - sheetH } : pt)),
        }));
      const nextDiagrams = doc.diagrams
        .filter((dg) => !(dg.y >= y0 && dg.y < y1))
        .map((dg) => (dg.y >= y1 ? { ...dg, y: dg.y - sheetH } : dg));
      const nextMath = doc.mathBlocks
        .filter((mb) => !(mb.y >= y0 && mb.y < y1))
        .map((mb) => (mb.y >= y1 ? { ...mb, y: mb.y - sheetH } : mb));
      const nextGeo = doc.geoObjects.map((g) =>
        g.kind === 'freePoint' && g.y >= y1 ? { ...g, y: g.y - sheetH } : g
      );
      const nextDoc: StudioDocument = {
        ...doc,
        pages: nextPages,
        bgImageDataUrl: idx === 0 ? nextPages[0]?.bgImageDataUrl : doc.bgImageDataUrl,
        activePageIndex: Math.min(doc.activePageIndex || 0, nextPages.length - 1),
        strokes: nextStrokes,
        diagrams: nextDiagrams,
        mathBlocks: nextMath,
        geoObjects: nextGeo,
      };
      skipAutoAppendRef.current = true;
      commitScene(() => nextDoc);
      setOverviewDeleteIdx(null);
      notify(`Đã xóa Trang ${idx + 1}`);
      window.setTimeout(() => {
        skipAutoAppendRef.current = false;
      }, 250);
      renderPageThumbnails(nextDoc, { hideDraft, thumbWidth: nextDoc.pageMode === 'beamer' ? 280 : 210 }).then((urls) => {
        setOverviewThumbs(urls);
        if (urls[0]) {
          try {
            const rawT = localStorage.getItem('smp_studio_page1_thumbs_v1');
            const mapT = rawT ? JSON.parse(rawT) : {};
            mapT[nextDoc.id] = { imgDataUrl: urls[0], paperStyle: nextDoc.paperStyle, pageMode: nextDoc.pageMode };
            localStorage.setItem('smp_studio_page1_thumbs_v1', JSON.stringify(mapT));
          } catch {}
        }
      });
    },
    [doc, getSheetSize, commitScene, notify, hideDraft]
  );

  const clampCamera = useCallback(
    (cam: CameraState, mode: PageMode = doc.pageMode): CameraState => {
      let zoom = zoomLocked ? camera.zoom : Math.max(0.25, Math.min(5, cam.zoom));
      if (mode === 'infinite') return { ...cam, zoom };
      const stage = activeCanvasRef.current?.parentElement || stageRef.current;
      if (!stage) return { ...cam, zoom };
      const { w: sheetW, h: sheetH } = getSheetSize(mode);
      const numPages = Math.max(1, doc.pages?.length || 1);
      const totalH = numPages * sheetH;
      const vw = stage.clientWidth;
      const vh = stage.clientHeight;
      // Magnetic snap-to-fit-width: when zooming close to exact viewport width, snap flush to both edges
      if (!zoomLocked && vw > 0 && sheetW > 0) {
        const fitW = vw / sheetW;
        if (Math.abs(zoom - fitW) / fitW <= 0.045) {
          zoom = fitW;
        }
      }
      const scaledW = sheetW * zoom;
      const scaledH = totalH * zoom;
      const margin = 48;
      let x = cam.x;
      let y = cam.y;
      if (scaledW <= vw) {
        x = (vw - scaledW) / 2;
      } else {
        x = Math.min(0, Math.max(vw - scaledW, x));
      }
      if (scaledH + margin * 2 <= vh) {
        y = (vh - scaledH) / 2;
      } else {
        y = Math.min(margin, Math.max(vh - scaledH - margin, y));
      }
      return { x, y, zoom };
    },
    [doc.pageMode, doc.pages?.length, getSheetSize]
  );

  const getCenteredCamera = useCallback(
    (mode: PageMode = doc.pageMode, zoom = 1): CameraState => {
      const stage = activeCanvasRef.current?.parentElement || stageRef.current;
      if (!stage || mode === 'infinite') return { x: 40, y: 24, zoom };
      const { w: sheetW, h: sheetH } = getSheetSize(mode);
      const fitZoom = Math.min(zoom, Math.max(0.45, (stage.clientWidth - 48) / sheetW));
      return clampCamera(
        {
          x: (stage.clientWidth - sheetW * fitZoom) / 2,
          y: Math.max(20, (stage.clientHeight - sheetH * fitZoom) / 2),
          zoom: fitZoom,
        },
        mode
      );
    },
    [doc.pageMode, getSheetSize, clampCamera]
  );

  // Center paper on initial mount, switching page, changing pageMode, or toggling Split-View
  useEffect(() => {
    const t = window.setTimeout(() => {
      setCamera(getCenteredCamera(doc.pageMode, 1));
    }, 45);
    return () => window.clearTimeout(t);
  }, [doc.id, doc.pageMode, splitView, splitRatio]);

  // ── Coordinate Transforms (uses activeCanvas rect so Split View coordinates are 100% exact!) ──
  const screenToWorld = useCallback(
    (clientX: number, clientY: number): Point2D => {
      const rect = activeCanvasRef.current?.getBoundingClientRect() || stageRef.current?.getBoundingClientRect();
      if (!rect) return { x: 0, y: 0 };
      return {
        x: (clientX - rect.left - camera.x) / camera.zoom,
        y: (clientY - rect.top - camera.y) / camera.zoom,
      };
    },
    [camera]
  );

  // ── Layer 0–3 Static Canvas Renderer ──
  const renderStaticCanvas = useCallback(() => {
    const canvas = staticCanvasRef.current;
    const container = canvas?.parentElement || stageRef.current;
    if (!canvas || !container) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = container.clientWidth;
    const h = container.clientHeight;
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      const act = activeCanvasRef.current;
      if (act) {
        act.width = canvas.width;
        act.height = canvas.height;
      }
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const isDark = document.body.classList.contains('dark-mode') || paperPreset === 'chalk' || paperPreset === 'navy';
    const bgStage = paperPreset === 'navy' ? '#070B14' : paperPreset === 'chalk' ? '#0F172A' : isDark ? '#0B1120' : '#F4F6F9';
    const bgPaper = paperPreset === 'white' ? '#FFFFFF' : paperPreset === 'chalk' ? '#1E293B' : paperPreset === 'navy' ? '#0B1120' : '#FAF8F2';
    const gridColor = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.08)';
    const axisColor = isDark ? 'rgba(255,255,255,0.28)' : 'rgba(15,23,42,0.34)';

    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = doc.pageMode === 'infinite' ? bgPaper : bgStage;
    ctx.fillRect(0, 0, w, h);

    // Apply Camera Transform
    ctx.translate(camera.x, camera.y);
    ctx.scale(camera.zoom, camera.zoom);

    // Paper sheet bounds for A4 / Beamer
    let sheetW = 0;
    let sheetH = 0;
    if (doc.pageMode === 'a4') {
      sheetW = 840;
      sheetH = 1188;
    } else if (doc.pageMode === 'beamer') {
      sheetW = 1120;
      sheetH = 630;
    }

    const PAGE_GAP = 0;
    const numPages = Math.max(1, doc.pages?.length || 1);
    const totalH = numPages * sheetH;

    if (doc.pageMode !== 'infinite') {
      // Seamless continuous sheet with single outer shadow + subtle dashed page-break hairlines
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.16)';
      ctx.shadowBlur = 22;
      ctx.shadowOffsetY = 6;
      ctx.fillStyle = bgPaper;
      ctx.fillRect(0, 0, sheetW, totalH);
      ctx.restore();
      ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.08)';
      ctx.lineWidth = 1 / camera.zoom;
      ctx.strokeRect(0, 0, sheetW, totalH);

      for (let pi = 0; pi < numPages; pi++) {
        const py = pi * sheetH;
        const pageBg = doc.pages?.[pi]?.bgImageDataUrl || (pi === 0 ? doc.bgImageDataUrl : undefined);
        if (pageBg) {
          let im = pageImgCacheRef.current.get(pageBg);
          if (!im) {
            im = new Image();
            im.onload = () => renderStaticCanvas();
            im.src = pageBg;
            pageImgCacheRef.current.set(pageBg, im);
          }
          if (im.complete && im.naturalWidth > 0) {
            // Preserve original aspect ratio (contain, never stretch/squash non-A4 pages)
            const ir = Math.min(sheetW / im.naturalWidth, sheetH / im.naturalHeight);
            const dw = im.naturalWidth * ir;
            const dh = im.naturalHeight * ir;
            const dx = (sheetW - dw) / 2;
            const dy = py + (sheetH - dh) / 2;
            ctx.drawImage(im, dx, dy, dw, dh);
          }
        }
        if (pi > 0) {
          ctx.save();
          ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.38)' : 'rgba(15,23,42,0.42)';
          ctx.lineWidth = 1.6 / camera.zoom;
          ctx.setLineDash([8 / camera.zoom, 6 / camera.zoom]);
          ctx.beginPath();
          ctx.moveTo(0, py);
          ctx.lineTo(sheetW, py);
          ctx.stroke();
          ctx.restore();
        }
      }
      // Clip all ink, grid, diagrams & geometry inside the continuous multi-page stack
      ctx.beginPath();
      ctx.rect(0, 0, sheetW, totalH);
      ctx.clip();
    }

    // Layer 0: Paper Grid / Ruled / Dot / Oxy
    const step = 32;
    const hasPage1Cover = doc.pageMode !== 'infinite' && !!doc.pages?.[0]?.bgImageDataUrl;
    const minX = doc.pageMode === 'infinite' ? Math.floor(-camera.x / camera.zoom / step) * step - step : 0;
    const maxX = doc.pageMode === 'infinite' ? Math.ceil((w - camera.x) / camera.zoom / step) * step + step : sheetW;
    const minY = doc.pageMode === 'infinite' ? Math.floor(-camera.y / camera.zoom / step) * step - step : (hasPage1Cover ? sheetH : 0);
    const maxY = doc.pageMode === 'infinite' ? Math.ceil((h - camera.y) / camera.zoom / step) * step + step : totalH;

    if (doc.paperStyle === 'dot') {
      ctx.fillStyle = isDark ? 'rgba(255,255,255,0.18)' : 'rgba(15,23,42,0.18)';
      for (let gx = minX; gx <= maxX; gx += step) {
        for (let gy = minY; gy <= maxY; gy += step) {
          ctx.beginPath();
          ctx.arc(gx, gy, 1.15, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else if (doc.paperStyle === 'grid' || doc.paperStyle === 'oxy') {
      ctx.strokeStyle = gridColor;
      ctx.lineWidth = 1 / camera.zoom;
      ctx.beginPath();
      for (let gx = minX; gx <= maxX; gx += step) {
        ctx.moveTo(gx, minY);
        ctx.lineTo(gx, maxY);
      }
      for (let gy = minY; gy <= maxY; gy += step) {
        ctx.moveTo(minX, gy);
        ctx.lineTo(maxX, gy);
      }
      ctx.stroke();

      if (doc.paperStyle === 'oxy') {
        const ox = doc.pageMode === 'infinite' ? 0 : Math.round(sheetW / 2 / step) * step;
        const oy = doc.pageMode === 'infinite' ? 0 : Math.round(sheetH / 2 / step) * step;
        ctx.strokeStyle = axisColor;
        ctx.lineWidth = 1.6 / camera.zoom;
        ctx.beginPath();
        ctx.moveTo(minX, oy);
        ctx.lineTo(maxX, oy);
        ctx.moveTo(ox, minY);
        ctx.lineTo(ox, maxY);
        ctx.stroke();
      }
    } else if (doc.paperStyle === 'graph') {
      const subStep = step / 4;
      ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.05)' : 'rgba(59,130,246,0.10)';
      ctx.lineWidth = 0.7 / camera.zoom;
      ctx.beginPath();
      for (let gx = minX; gx <= maxX; gx += subStep) {
        ctx.moveTo(gx, minY);
        ctx.lineTo(gx, maxY);
      }
      for (let gy = minY; gy <= maxY; gy += subStep) {
        ctx.moveTo(minX, gy);
        ctx.lineTo(maxX, gy);
      }
      ctx.stroke();
      ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.14)' : 'rgba(59,130,246,0.24)';
      ctx.lineWidth = 1.1 / camera.zoom;
      ctx.beginPath();
      for (let gx = minX; gx <= maxX; gx += step) {
        ctx.moveTo(gx, minY);
        ctx.lineTo(gx, maxY);
      }
      for (let gy = minY; gy <= maxY; gy += step) {
        ctx.moveTo(minX, gy);
        ctx.lineTo(maxX, gy);
      }
      ctx.stroke();
    } else if (doc.paperStyle === 'ruled' || doc.paperStyle === 'margin-left' || doc.paperStyle === 'margin-right' || doc.paperStyle === 'margin-both' || doc.paperStyle === 'cornell') {
      ctx.strokeStyle = gridColor;
      ctx.lineWidth = 1 / camera.zoom;
      ctx.beginPath();
      for (let gy = minY + step * 2; gy <= maxY; gy += step) {
        ctx.moveTo(minX, gy);
        ctx.lineTo(maxX, gy);
      }
      ctx.stroke();

      const marginColor = isDark ? 'rgba(248,113,113,0.42)' : 'rgba(220,38,38,0.42)';
      ctx.strokeStyle = marginColor;
      ctx.lineWidth = 1.25 / camera.zoom;
      const leftMarginX = doc.pageMode === 'infinite' ? minX + step * 4 : Math.round(sheetW * 0.14);
      const rightMarginX = doc.pageMode === 'infinite' ? maxX - step * 4 : Math.round(sheetW * 0.86);
      ctx.beginPath();
      if (doc.paperStyle === 'margin-left' || doc.paperStyle === 'margin-both' || doc.paperStyle === 'cornell') {
        const lx = doc.paperStyle === 'cornell' && doc.pageMode !== 'infinite' ? Math.round(sheetW * 0.28) : leftMarginX;
        ctx.moveTo(lx, minY);
        ctx.lineTo(lx, maxY);
      }
      if (doc.paperStyle === 'margin-right' || doc.paperStyle === 'margin-both') {
        ctx.moveTo(rightMarginX, minY);
        ctx.lineTo(rightMarginX, maxY);
      }
      if (doc.paperStyle === 'cornell') {
        const pageCount = Math.max(1, doc.pages?.length || 1);
        for (let pIdx = 0; pIdx < pageCount; pIdx++) {
          const sumY = pIdx * (sheetH + PAGE_GAP) + Math.round(sheetH * 0.84);
          ctx.moveTo(minX, sumY);
          ctx.lineTo(maxX, sumY);
        }
      }
      ctx.stroke();
    } else if (doc.paperStyle === 'isometric') {
      ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.09)' : 'rgba(15,23,42,0.10)';
      ctx.lineWidth = 0.9 / camera.zoom;
      const isoStep = step * 1.15;
      const hStep = isoStep * Math.sin(Math.PI / 3);
      const slope = Math.tan(Math.PI / 3);
      ctx.beginPath();
      for (let gy = minY; gy <= maxY; gy += hStep) {
        ctx.moveTo(minX, gy);
        ctx.lineTo(maxX, gy);
      }
      const spanY = maxY - minY;
      const dxSpan = spanY / slope;
      for (let gx = minX - dxSpan; gx <= maxX + dxSpan; gx += isoStep) {
        ctx.moveTo(gx, minY);
        ctx.lineTo(gx + dxSpan, maxY);
        ctx.moveTo(gx, minY);
        ctx.lineTo(gx - dxSpan, maxY);
      }
      ctx.stroke();
    }

    // Layer 1: GoodNotes Ink Strokes (respects hideDraft toggle!)
    for (const stroke of doc.strokes) {
      if (hideDraft && stroke.layer === 'draft') continue;
      renderInkStroke(ctx, stroke, isDark);
    }

    // Lasso selection highlight box (covers Ink, Geometry, Diagrams, and LaTeX blocks!)
    if (
      lassoStrokeIds.length > 0 ||
      lassoDiagramIds.length > 0 ||
      lassoMathIds.length > 0 ||
      (lassoPillPos && selectedGeoIds.length > 0)
    ) {
      let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
      if (lassoStrokeIds.length > 0) {
        const b = getStrokesBounds(doc.strokes.filter((s) => lassoStrokeIds.includes(s.id)));
        if (b) { minX = Math.min(minX, b.minX); minY = Math.min(minY, b.minY); maxX = Math.max(maxX, b.maxX); maxY = Math.max(maxY, b.maxY); }
      }
      for (const gid of selectedGeoIds) {
        const g = evaluatedGeo.get(gid);
        if (g?.kind === 'point') {
          minX = Math.min(minX, g.x - 14); minY = Math.min(minY, g.y - 14);
          maxX = Math.max(maxX, g.x + 14); maxY = Math.max(maxY, g.y + 14);
        }
      }
      for (const did of lassoDiagramIds) {
        const d = doc.diagrams.find((el) => el.id === did);
        if (d) {
          minX = Math.min(minX, Math.min(d.x, d.x + d.w));
          minY = Math.min(minY, Math.min(d.y, d.y + d.h));
          maxX = Math.max(maxX, Math.max(d.x, d.x + d.w));
          maxY = Math.max(maxY, Math.max(d.y, d.y + d.h));
        }
      }
      for (const mid of lassoMathIds) {
        const m = doc.mathBlocks.find((mb) => mb.id === mid);
        if (m) {
          minX = Math.min(minX, m.x);
          minY = Math.min(minY, m.y);
          maxX = Math.max(maxX, m.x + 180);
          maxY = Math.max(maxY, m.y + 52);
        }
      }
      if (Number.isFinite(minX)) {
        ctx.save();
        ctx.strokeStyle = '#009eb3';
        ctx.fillStyle = 'rgba(14, 165, 233, 0.08)';
        ctx.lineWidth = 1.5 / camera.zoom;
        ctx.setLineDash([6 / camera.zoom, 4 / camera.zoom]);
        ctx.fillRect(minX - 6, minY - 6, maxX - minX + 12, maxY - minY + 12);
        ctx.strokeRect(minX - 6, minY - 6, maxX - minX + 12, maxY - minY + 12);
        ctx.restore();
      }
    }

    // Layer 2: Excalidraw Rough.js Diagrams
    for (const el of doc.diagrams) {
      renderDiagramElement(ctx, el, doc.diagrams, el.id === selectedDiagramId);
    }

    // Layer 3: GeoGebra Dynamic Geometry (with draggable label offsets)
    const labelOffsets = new Map<string, { dx: number; dy: number }>();
    for (const o of doc.geoObjects) {
      if ('labelDx' in o || 'labelDy' in o) {
        labelOffsets.set(o.id, { dx: o.labelDx ?? 8, dy: o.labelDy ?? -6 });
      }
    }
    renderGeoScene(ctx, evaluatedGeo, selectedGeoIds, geoPendingIds, labelOffsets, cleanProofMode, showHiddenGeo);

    ctx.restore();
  }, [doc, camera, evaluatedGeo, selectedDiagramId, selectedGeoIds, geoPendingIds, lassoStrokeIds, lassoDiagramIds, lassoMathIds, hideDraft, cleanProofMode, paperPreset, showHiddenGeo]);

  useEffect(() => {
    renderStaticCanvas();
  }, [renderStaticCanvas]);

  useEffect(() => {
    const onResize = () => {
      setCamera((c) => clampCamera(c));
      renderStaticCanvas();
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [renderStaticCanvas, clampCamera]);

  // ── Active Stroke Canvas Renderer (Excalidraw-grade Safari-safe 2D Context) ──
  const renderActiveLayer = useCallback(() => {
    const canvas = activeCanvasRef.current;
    if (!canvas) return;
    // Never pass { desynchronized: true } on Safari/iPadOS (unsupported & causes compositing drops)
    const ctx = isSafariOrIPadRef.current
      ? canvas.getContext('2d')
      : canvas.getContext('2d', { desynchronized: true } as CanvasRenderingContext2DSettings);
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.translate(camera.x, camera.y);
    ctx.scale(camera.zoom, camera.zoom);

    if (doc.pageMode !== 'infinite') {
      const { w: sheetW, h: sheetH } = getSheetSize(doc.pageMode);
      const numPages = Math.max(1, doc.pages?.length || 1);
      const totalH = numPages * sheetH + (numPages - 1) * 28;
      ctx.beginPath();
      ctx.rect(0, 0, sheetW, totalH);
      ctx.clip();
    }

    const isDark = document.body.classList.contains('dark-mode');
    if (activeStrokeRef.current) {
      // Unified renderer: exact same stroke geometry while drawing & after pen lift (zero jump!)
      renderInkStroke(ctx, activeStrokeRef.current, isDark);
    }

    if (activeDiagramRef.current) {
      renderDiagramElement(ctx, activeDiagramRef.current, doc.diagrams, true);
    }

    if (lassoPolyRef.current.length > 1) {
      ctx.save();
      ctx.strokeStyle = '#009eb3';
      ctx.fillStyle = 'rgba(14, 165, 233, 0.1)';
      ctx.lineWidth = 1.6 / camera.zoom;
      ctx.setLineDash([6 / camera.zoom, 4 / camera.zoom]);
      ctx.beginPath();
      ctx.moveTo(lassoPolyRef.current[0].x, lassoPolyRef.current[0].y);
      for (let i = 1; i < lassoPolyRef.current.length; i++) {
        ctx.lineTo(lassoPolyRef.current[i].x, lassoPolyRef.current[i].y);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Live Ghost Geometry Preview + Magnetic Snap Halo (GeoGebra-style feedback!)
    const hoverRaw = geoHoverPtRef.current;
    if (tool.startsWith('geo-') && hoverRaw) {
      const snapPtId = hitTestGeoPoint(hoverRaw, evaluatedGeo, 20 / camera.zoom);
      const snapPt = snapPtId ? evaluatedGeo.get(snapPtId) : null;
      const hover = snapPt && snapPt.kind === 'point' ? { x: snapPt.x, y: snapPt.y } : hoverRaw;

      // Always show magnetic snap ring when hovering near an existing point
      if (snapPt && snapPt.kind === 'point') {
        ctx.save();
        ctx.strokeStyle = '#009eb3';
        ctx.fillStyle = 'rgba(14, 165, 233, 0.18)';
        ctx.lineWidth = 2.2 / camera.zoom;
        ctx.beginPath();
        ctx.arc(snapPt.x, snapPt.y, 13 / camera.zoom, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      } else {
        const tol = 16 / camera.zoom;
        let hitCount = 0;
        for (const [, cg] of evaluatedGeo.entries()) {
          if (cg.kind === 'point' || (cg as { hidden?: boolean }).hidden) continue;
          let d = Infinity;
          if (cg.kind === 'segment') {
            const dx = cg.b.x - cg.a.x;
            const dy = cg.b.y - cg.a.y;
            const lenSq = dx * dx + dy * dy;
            if (lenSq > 1) {
              const t = Math.max(0, Math.min(1, ((hoverRaw.x - cg.a.x) * dx + (hoverRaw.y - cg.a.y) * dy) / lenSq));
              d = Math.hypot(hoverRaw.x - (cg.a.x + t * dx), hoverRaw.y - (cg.a.y + t * dy));
            }
          } else if (cg.kind === 'line') {
            d = Math.abs((hoverRaw.x - cg.p.x) * -cg.dy + (hoverRaw.y - cg.p.y) * cg.dx);
          } else if (cg.kind === 'circle') {
            d = Math.abs(Math.hypot(hoverRaw.x - cg.cx, hoverRaw.y - cg.cy) - cg.r);
          }
          if (d <= tol) {
            hitCount++;
            ctx.save();
            ctx.strokeStyle = 'rgba(14, 165, 233, 0.55)';
            ctx.lineWidth = 4.5 / camera.zoom;
            ctx.lineCap = 'round';
            if (cg.kind === 'segment') {
              ctx.beginPath(); ctx.moveTo(cg.a.x, cg.a.y); ctx.lineTo(cg.b.x, cg.b.y); ctx.stroke();
            } else if (cg.kind === 'line') {
              ctx.beginPath(); ctx.moveTo(cg.p.x - cg.dx * 2000, cg.p.y - cg.dy * 2000); ctx.lineTo(cg.p.x + cg.dx * 2000, cg.p.y + cg.dy * 2000); ctx.stroke();
            } else if (cg.kind === 'circle') {
              ctx.beginPath(); ctx.arc(cg.cx, cg.cy, cg.r, 0, Math.PI * 2); ctx.stroke();
            }
            ctx.restore();
          }
        }
        if (hitCount >= 2) {
          ctx.save();
          ctx.fillStyle = '#009eb3';
          ctx.beginPath(); ctx.arc(hoverRaw.x, hoverRaw.y, 5.5 / camera.zoom, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        }
      }

      // Live cursor-tracking parallel / perpendicular line preview (when line is selected first!)
      if (geoPendingIds.length === 1 && (tool === 'geo-parallel' || tool === 'geo-perp')) {
        const fg = evaluatedGeo.get(geoPendingIds[0]);
        let ux = 0;
        let uy = 0;
        if (fg?.kind === 'segment') {
          const d = Math.hypot(fg.b.x - fg.a.x, fg.b.y - fg.a.y);
          if (d > 1) { ux = (fg.b.x - fg.a.x) / d; uy = (fg.b.y - fg.a.y) / d; }
        } else if (fg?.kind === 'line') {
          ux = fg.dx; uy = fg.dy;
        }
        if (ux !== 0 || uy !== 0) {
          const dx = tool === 'geo-perp' ? -uy : ux;
          const dy = tool === 'geo-perp' ? ux : uy;
          const span = 2000;
          ctx.save();
          ctx.strokeStyle = 'rgba(14, 165, 233, 0.65)';
          ctx.lineWidth = 1.9 / camera.zoom;
          ctx.setLineDash([6 / camera.zoom, 5 / camera.zoom]);
          ctx.beginPath();
          ctx.moveTo(hover.x - dx * span, hover.y - dy * span);
          ctx.lineTo(hover.x + dx * span, hover.y + dy * span);
          ctx.stroke();
          ctx.restore();
        }
      }

      if (geoPendingIds.length > 0 && tool !== 'geo-perp' && tool !== 'geo-parallel' && tool !== 'geo-intersect' && tool !== 'geo-radicalaxis' && tool !== 'geo-invert') {
        const pendingPts = geoPendingIds
          .map((id) => evaluatedGeo.get(id))
          .filter((g): g is { kind: 'point'; x: number; y: number; label: string } => !!g && g.kind === 'point');
        if (pendingPts.length > 0) {
          const a = pendingPts[0];
          ctx.save();
          ctx.strokeStyle = 'rgba(14, 165, 233, 0.62)';
          ctx.fillStyle = 'rgba(14, 165, 233, 0.35)';
          ctx.lineWidth = 1.8 / camera.zoom;
          ctx.setLineDash([6 / camera.zoom, 5 / camera.zoom]);

          if (tool === 'geo-circle') {
            const r = Math.hypot(hover.x - a.x, hover.y - a.y);
            ctx.beginPath();
            ctx.arc(a.x, a.y, r, 0, Math.PI * 2);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(hover.x, hover.y);
            ctx.stroke();
          } else if (tool === 'geo-midpoint') {
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(hover.x, hover.y);
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.beginPath();
            ctx.arc((a.x + hover.x) / 2, (a.y + hover.y) / 2, 4 / camera.zoom, 0, Math.PI * 2);
            ctx.fill();
          } else if (tool === 'geo-line' || tool === 'geo-ray') {
            const dx = hover.x - a.x;
            const dy = hover.y - a.y;
            const len = Math.hypot(dx, dy);
            if (len > 2) {
              const ux = dx / len;
              const uy = dy / len;
              const span = 1200;
              ctx.beginPath();
              if (tool === 'geo-ray') {
                ctx.moveTo(a.x, a.y);
                ctx.lineTo(a.x + ux * span, a.y + uy * span);
              } else {
                ctx.moveTo(a.x - ux * span, a.y - uy * span);
                ctx.lineTo(a.x + ux * span, a.y + uy * span);
              }
              ctx.stroke();
            }
          } else if (tool === 'geo-circumcircle' && pendingPts.length === 2) {
            const p0 = pendingPts[0];
            const p1 = pendingPts[1];
            const p2 = hover;
            const d = 2 * (p0.x * (p1.y - p2.y) + p1.x * (p2.y - p0.y) + p2.x * (p0.y - p1.y));
            if (Math.abs(d) > 1e-4) {
              const p0s = p0.x * p0.x + p0.y * p0.y;
              const p1s = p1.x * p1.x + p1.y * p1.y;
              const p2s = p2.x * p2.x + p2.y * p2.y;
              const cx = (p0s * (p1.y - p2.y) + p1s * (p2.y - p0.y) + p2s * (p0.y - p1.y)) / d;
              const cy = (p0s * (p2.x - p1.x) + p1s * (p0.x - p2.x) + p2s * (p1.x - p0.x)) / d;
              const r = Math.hypot(p0.x - cx, p0.y - cy);
              ctx.beginPath();
              ctx.arc(cx, cy, r, 0, Math.PI * 2);
              ctx.stroke();
              ctx.setLineDash([]);
              ctx.beginPath();
              ctx.arc(cx, cy, 3.5 / camera.zoom, 0, Math.PI * 2);
              ctx.fill();
            }
          } else if (tool === 'geo-reflect-point' || tool === 'geo-invert') {
            // No stray dashed trailing line for point reflection or inversion
          } else if (tool === 'geo-reflect-line') {
            if (pendingPts.length === 1) {
              ctx.beginPath();
              ctx.moveTo(pendingPts[0].x, pendingPts[0].y);
              ctx.lineTo(hover.x, hover.y);
              ctx.stroke();
            } else if (pendingPts.length >= 2) {
              ctx.setLineDash([]);
              ctx.strokeStyle = 'rgba(0, 158, 179, 0.6)';
              ctx.lineWidth = 3.2 / camera.zoom;
              ctx.lineCap = 'round';
              ctx.beginPath();
              ctx.moveTo(pendingPts[0].x, pendingPts[0].y);
              ctx.lineTo(pendingPts[1].x, pendingPts[1].y);
              ctx.stroke();
            }
          } else if (tool === 'geo-spiral') {
            if (pendingPts.length === 1) {
              ctx.beginPath();
              ctx.moveTo(pendingPts[0].x, pendingPts[0].y);
              ctx.lineTo(hover.x, hover.y);
              ctx.stroke();
            } else if (pendingPts.length >= 2) {
              ctx.setLineDash([]);
              ctx.strokeStyle = 'rgba(0, 158, 179, 0.6)';
              ctx.lineWidth = 3.2 / camera.zoom;
              ctx.lineCap = 'round';
              ctx.beginPath();
              ctx.moveTo(pendingPts[0].x, pendingPts[0].y);
              ctx.lineTo(pendingPts[1].x, pendingPts[1].y);
              ctx.stroke();
              if (pendingPts.length >= 3) {
                ctx.beginPath();
                ctx.moveTo(pendingPts[0].x, pendingPts[0].y);
                ctx.lineTo(pendingPts[2].x, pendingPts[2].y);
                ctx.stroke();
              }
            }
          } else {
            ctx.beginPath();
            ctx.moveTo(pendingPts[0].x, pendingPts[0].y);
            for (let i = 1; i < pendingPts.length; i++) ctx.lineTo(pendingPts[i].x, pendingPts[i].y);
            ctx.lineTo(hover.x, hover.y);
            ctx.stroke();
          }

          ctx.setLineDash([]);
          ctx.beginPath();
          ctx.arc(hover.x, hover.y, 4.2 / camera.zoom, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }
    }

    // Excalidraw-grade single-ribbon glowing Laser Pointer (perfect-freehand tapered trail!)
    const now = performance.now();
    // Ultra-fast 120fps Laser ribbon (zero getStroke / zero shadowBlur for instant Apple Pencil response)
    laserTrailRef.current = laserTrailRef.current.filter((p) => now - p.t < 650).slice(-42);
    const lPts = laserTrailRef.current;
    if (lPts.length > 1) {
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      const invZ = 1 / Math.max(0.25, camera.zoom);
      for (let i = 1; i < lPts.length; i++) {
        const p0 = lPts[i - 1];
        const p1 = lPts[i];
        const life = Math.max(0, 1 - (now - p1.t) / 650);
        const w = (1.5 + life * 6.5) * invZ;
        // Soft outer red glow (no expensive shadowBlur pass!)
        ctx.strokeStyle = `rgba(239, 68, 68, ${(life * 0.28).toFixed(3)})`;
        ctx.lineWidth = w * 2.4;
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.stroke();
        // Crisp bright core
        ctx.strokeStyle = `rgba(239, 68, 68, ${(0.2 + life * 0.8).toFixed(3)})`;
        ctx.lineWidth = w;
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.stroke();
      }
      // Bright white-hot laser tip
      const head = lPts[lPts.length - 1];
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(head.x, head.y, 3.2 * invZ, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      requestAnimationFrame(() => renderActiveLayer());
    }

    ctx.restore();
  }, [camera, doc.diagrams, tool, geoPendingIds, evaluatedGeo]);

  // ── GeoGebra Dynamic Construction Handler ──
  const handleGeoClick = useCallback(
    (worldPt: Point2D) => {
      const geoTool = tool as GeoTool;
      const hitPtId = hitTestGeoPoint(worldPt, evaluatedGeo, 20 / camera.zoom);
      const hitCurveId = hitTestGeoCurve(worldPt, evaluatedGeo, 14 / camera.zoom);

      if (geoTool === 'geo-delete') {
        const targetId = hitPtId || hitCurveId;
        if (!targetId) return;
        commitScene((prev) => ({
          ...prev,
          geoObjects: prev.geoObjects.filter((obj) => {
            if (obj.id === targetId) return false;
            // Cascade-remove dependent objects referencing the deleted point/curve
            const vals = Object.values(obj);
            return !vals.includes(targetId);
          }),
        }));
        return;
      }

      if (geoTool === 'geo-point') {
        const label = nextPointLabel(doc.geoObjects);
        // Smart auto-intersection: if user clicks near a crossing of 2 curves, bind it as a real dynamic intersection!
        const curvesNear: string[] = [];
        const tol = 14 / camera.zoom;
        for (const [id, geo] of evaluatedGeo.entries()) {
          if (geo.kind === 'point' || (geo as { hidden?: boolean }).hidden) continue;
          let d = Infinity;
          if (geo.kind === 'segment') {
            const dx = geo.b.x - geo.a.x;
            const dy = geo.b.y - geo.a.y;
            const lenSq = dx * dx + dy * dy;
            if (lenSq > 1) {
              const t = Math.max(0, Math.min(1, ((worldPt.x - geo.a.x) * dx + (worldPt.y - geo.a.y) * dy) / lenSq));
              d = Math.hypot(worldPt.x - (geo.a.x + t * dx), worldPt.y - (geo.a.y + t * dy));
            }
          } else if (geo.kind === 'line') {
            d = Math.abs((worldPt.x - geo.p.x) * -geo.dy + (worldPt.y - geo.p.y) * geo.dx);
          } else if (geo.kind === 'circle') {
            d = Math.abs(Math.hypot(worldPt.x - geo.cx, worldPt.y - geo.cy) - geo.r);
          }
          if (d <= tol) curvesNear.push(id);
          if (curvesNear.length === 2) break;
        }
        if (curvesNear.length === 2) {
          const obj1Id = curvesNear[0];
          const obj2Id = curvesNear[1];
          const test0: GeoObject = { id: '__t0', kind: 'intersection', obj1Id, obj2Id, branch: 0, label: '' };
          const test1: GeoObject = { id: '__t1', kind: 'intersection', obj1Id, obj2Id, branch: 1, label: '' };
          const ev0 = evaluateGeoScene([...doc.geoObjects, test0]).get('__t0');
          const ev1 = evaluateGeoScene([...doc.geoObjects, test1]).get('__t1');
          const d0 = ev0 && ev0.kind === 'point' ? Math.hypot(ev0.x - worldPt.x, ev0.y - worldPt.y) : Infinity;
          const d1 = ev1 && ev1.kind === 'point' ? Math.hypot(ev1.x - worldPt.x, ev1.y - worldPt.y) : Infinity;
          const branch: 0 | 1 = d1 < d0 ? 1 : 0;
          commitScene((prev) => ({
            ...prev,
            geoObjects: [
              ...prev.geoObjects,
              { id: uid('int'), kind: 'intersection', obj1Id, obj2Id, branch, label },
            ],
          }));
          notify(`Đã tạo giao điểm động ${label}`, 'success');
          return;
        }
        if (curvesNear.length === 1) {
          const cid = curvesNear[0];
          const cg = evaluatedGeo.get(cid);
          let param = 0.5;
          if (cg?.kind === 'segment') {
            const dx = cg.b.x - cg.a.x;
            const dy = cg.b.y - cg.a.y;
            const lenSq = dx * dx + dy * dy;
            param = lenSq > 1 ? Math.max(0, Math.min(1, ((worldPt.x - cg.a.x) * dx + (worldPt.y - cg.a.y) * dy) / lenSq)) : 0.5;
          } else if (cg?.kind === 'line') {
            param = (worldPt.x - cg.p.x) * cg.dx + (worldPt.y - cg.p.y) * cg.dy;
          } else if (cg?.kind === 'circle') {
            param = Math.atan2(worldPt.y - cg.cy, worldPt.x - cg.cx);
          }
          commitScene((prev) => ({
            ...prev,
            geoObjects: [...prev.geoObjects, { id: uid('pon'), kind: 'pointOnObject', targetId: cid, param, label }],
          }));
          return;
        }
        commitScene((prev) => ({
          ...prev,
          geoObjects: [...prev.geoObjects, { id: uid('pt'), kind: 'freePoint', x: worldPt.x, y: worldPt.y, label }],
        }));
        return;
      }

      // Helper: ensure clicked location has a point — GeoGebra snapping hierarchy:
      // 1) Existing point  2) Dynamic intersection of 2 nearby curves (nearest branch)
      // 3) Dynamic pointOnObject locked onto nearest curve (line / segment / circle)
      // 4) Free point on empty canvas
      const ensurePoint = (): { ptId: string; newObj?: GeoObject; snappedKind?: 'intersection' | 'curve' } => {
        if (hitPtId) return { ptId: hitPtId };
        const label = nextPointLabel(doc.geoObjects);
        const snapTol = 16 / camera.zoom;
        const nearCurves: { id: string; dist: number }[] = [];
        for (const [id, geo] of evaluatedGeo.entries()) {
          if (geo.kind === 'point' || (geo as { hidden?: boolean }).hidden) continue;
          let d = Infinity;
          if (geo.kind === 'segment') {
            const dx = geo.b.x - geo.a.x;
            const dy = geo.b.y - geo.a.y;
            const lenSq = dx * dx + dy * dy;
            if (lenSq > 1) {
              const t = Math.max(0, Math.min(1, ((worldPt.x - geo.a.x) * dx + (worldPt.y - geo.a.y) * dy) / lenSq));
              d = Math.hypot(worldPt.x - (geo.a.x + t * dx), worldPt.y - (geo.a.y + t * dy));
            }
          } else if (geo.kind === 'line') {
            d = Math.abs((worldPt.x - geo.p.x) * -geo.dy + (worldPt.y - geo.p.y) * geo.dx);
          } else if (geo.kind === 'circle') {
            d = Math.abs(Math.hypot(worldPt.x - geo.cx, worldPt.y - geo.cy) - geo.r);
          }
          if (d <= snapTol) nearCurves.push({ id, dist: d });
        }
        nearCurves.sort((a, b) => a.dist - b.dist);

        // 2 curves nearby → snap to nearest crossing (intersection)
        if (nearCurves.length >= 2) {
          const obj1Id = nearCurves[0].id;
          const obj2Id = nearCurves[1].id;
          const test0: GeoObject = { id: '__t0', kind: 'intersection', obj1Id, obj2Id, branch: 0, label: '' };
          const test1: GeoObject = { id: '__t1', kind: 'intersection', obj1Id, obj2Id, branch: 1, label: '' };
          const ev0 = evaluateGeoScene([...doc.geoObjects, test0]).get('__t0');
          const ev1 = evaluateGeoScene([...doc.geoObjects, test1]).get('__t1');
          const d0 = ev0 && ev0.kind === 'point' ? Math.hypot(ev0.x - worldPt.x, ev0.y - worldPt.y) : Infinity;
          const d1 = ev1 && ev1.kind === 'point' ? Math.hypot(ev1.x - worldPt.x, ev1.y - worldPt.y) : Infinity;
          if (Math.min(d0, d1) < 36 / camera.zoom) {
            const branch: 0 | 1 = d1 < d0 ? 1 : 0;
            const intPt: GeoObject = { id: uid('int'), kind: 'intersection', obj1Id, obj2Id, branch, label };
            return { ptId: intPt.id, newObj: intPt, snappedKind: 'intersection' };
          }
        }

        // 1 curve nearby → lock strictly onto that curve (pointOnObject)
        if (nearCurves.length >= 1) {
          const cid = nearCurves[0].id;
          const cg = evaluatedGeo.get(cid);
          let param = 0.5;
          if (cg?.kind === 'segment') {
            const dx = cg.b.x - cg.a.x;
            const dy = cg.b.y - cg.a.y;
            const lenSq = dx * dx + dy * dy;
            param = lenSq > 1 ? Math.max(0, Math.min(1, ((worldPt.x - cg.a.x) * dx + (worldPt.y - cg.a.y) * dy) / lenSq)) : 0.5;
          } else if (cg?.kind === 'line') {
            param = (worldPt.x - cg.p.x) * cg.dx + (worldPt.y - cg.p.y) * cg.dy;
          } else if (cg?.kind === 'circle') {
            param = Math.atan2(worldPt.y - cg.cy, worldPt.x - cg.cx);
          }
          const ponPt: GeoObject = { id: uid('pon'), kind: 'pointOnObject', targetId: cid, param, label };
          return { ptId: ponPt.id, newObj: ponPt, snappedKind: 'curve' };
        }

        const newPt: GeoObject = { id: uid('pt'), kind: 'freePoint', x: worldPt.x, y: worldPt.y, label };
        return { ptId: newPt.id, newObj: newPt };
      };

      // Midpoint / Center shortcut: click directly on a segment → midpoint, or on a circle → center!
      if (geoTool === 'geo-midpoint' && geoPendingIds.length === 0 && !hitPtId && hitCurveId) {
        const rawCurve = doc.geoObjects.find((o) => o.id === hitCurveId);
        const evCurve = evaluatedGeo.get(hitCurveId);
        if (rawCurve && rawCurve.kind === 'segment') {
          const lbl = nextPointLabel(doc.geoObjects);
          commitScene((prev) => ({
            ...prev,
            geoObjects: [...prev.geoObjects, { id: uid('mid'), kind: 'midpoint', aId: rawCurve.aId, bId: rawCurve.bId, label: lbl }],
          }));
          notify(`Đã dựng trung điểm ${lbl}`, 'success');
          return;
        }
        if (evCurve && evCurve.kind === 'circle') {
          const lbl = nextPointLabel(doc.geoObjects);
          commitScene((prev) => ({
            ...prev,
            geoObjects: [...prev.geoObjects, { id: uid('ctr'), kind: 'circleCenter', circleId: hitCurveId, label: lbl }],
          }));
          notify(`Đã lấy tâm đường tròn ${lbl}`, 'success');
          return;
        }
      }

      // Two-point tools: segment, line, ray, circle, midpoint, perpBisector
      if (['geo-segment', 'geo-line', 'geo-ray', 'geo-circle', 'geo-midpoint', 'geo-bisector'].includes(geoTool)) {
        const { ptId, newObj } = ensurePoint();
        if (geoPendingIds.length === 0) {
          if (newObj) {
            commitScene((prev) => ({ ...prev, geoObjects: [...prev.geoObjects, newObj] }));
          }
          setGeoPendingIds([ptId]);
        } else {
          const aId = geoPendingIds[0];
          if (aId === ptId) return;
          const nextLbl = nextPointLabel(newObj ? [...doc.geoObjects, newObj] : doc.geoObjects);
          let created: GeoObject;
          if (geoTool === 'geo-segment') created = { id: uid('seg'), kind: 'segment', aId, bId: ptId };
          else if (geoTool === 'geo-line') created = { id: uid('ln'), kind: 'line', aId, bId: ptId };
          else if (geoTool === 'geo-ray') created = { id: uid('ray'), kind: 'ray', aId, bId: ptId };
          else if (geoTool === 'geo-circle') created = { id: uid('cir'), kind: 'circleCenterPoint', centerId: aId, throughId: ptId };
          else if (geoTool === 'geo-bisector') created = { id: uid('pb'), kind: 'perpBisector', aId, bId: ptId, dashed: false };
          else created = { id: uid('mid'), kind: 'midpoint', aId, bId: ptId, label: nextLbl };

          commitScene((prev) => ({
            ...prev,
            geoObjects: [...prev.geoObjects, ...(newObj ? [newObj] : []), created],
          }));
          setGeoPendingIds([]);
        }
        return;
      }

      // Point + Line tools: perp, parallel (supports BOTH orders: point→line OR line→point!)
      if (geoTool === 'geo-perp' || geoTool === 'geo-parallel') {
        if (geoPendingIds.length === 0) {
          const picked = hitPtId || hitCurveId;
          if (!picked) {
            notify('Hãy chạm chọn 1 điểm hoặc 1 đường/đoạn thẳng.', 'info');
            return;
          }
          setGeoPendingIds([picked]);
        } else {
          const firstId = geoPendingIds[0];
          const firstGeo = evaluatedGeo.get(firstId);
          const firstIsPoint = firstGeo?.kind === 'point';
          const pointId = firstIsPoint ? firstId : hitPtId;
          const lineId = firstIsPoint ? hitCurveId : firstId;
          if (!pointId || !lineId) {
            notify(
              firstIsPoint ? 'Hãy chạm chọn 1 đoạn thẳng hoặc đường thẳng.' : 'Hãy chạm chọn 1 điểm.',
              'info'
            );
            return;
          }
          const created: GeoObject =
            geoTool === 'geo-perp'
              ? { id: uid('perp'), kind: 'perpLine', pointId, lineId, rightAngle: true, dashed: false }
              : { id: uid('par'), kind: 'parallelLine', pointId, lineId, dashed: false };
          commitScene((prev) => ({ ...prev, geoObjects: [...prev.geoObjects, created] }));
          setGeoPendingIds([]);
        }
        return;
      }

      // Intersection of 2 curves: supports BOTH 1-click directly on crossing AND 2-click fallback!
      if (geoTool === 'geo-intersect') {
        if (geoPendingIds.length === 0) {
          const nearTol = 20 / camera.zoom;
          const nearCurves: { id: string; dist: number }[] = [];
          for (const [cid, cg] of evaluatedGeo.entries()) {
            if (cg.kind === 'point' || (cg as { hidden?: boolean }).hidden) continue;
            let d = Infinity;
            if (cg.kind === 'segment') {
              const vx = cg.b.x - cg.a.x;
              const vy = cg.b.y - cg.a.y;
              const l2 = vx * vx + vy * vy || 1;
              const t = Math.max(0, Math.min(1, ((worldPt.x - cg.a.x) * vx + (worldPt.y - cg.a.y) * vy) / l2));
              d = Math.hypot(worldPt.x - (cg.a.x + t * vx), worldPt.y - (cg.a.y + t * vy));
            } else if (cg.kind === 'line') {
              d = Math.abs((worldPt.x - cg.p.x) * cg.dy - (worldPt.y - cg.p.y) * cg.dx);
            } else if (cg.kind === 'circle') {
              d = Math.abs(Math.hypot(worldPt.x - cg.cx, worldPt.y - cg.cy) - cg.r);
            }
            if (d <= nearTol) nearCurves.push({ id: cid, dist: d });
          }
          nearCurves.sort((a, b) => a.dist - b.dist);
          if (nearCurves.length >= 2) {
            const obj1Id = nearCurves[0].id;
            const obj2Id = nearCurves[1].id;
            const lbl = nextPointLabel(doc.geoObjects);
            // Pick closest branch to the clicked crossing
            const test0: GeoObject = { id: '__t0', kind: 'intersection', obj1Id, obj2Id, branch: 0, label: '' };
            const test1: GeoObject = { id: '__t1', kind: 'intersection', obj1Id, obj2Id, branch: 1, label: '' };
            const ev0 = evaluateGeoScene([...doc.geoObjects, test0]).get('__t0');
            const ev1 = evaluateGeoScene([...doc.geoObjects, test1]).get('__t1');
            const d0 = ev0 && ev0.kind === 'point' ? Math.hypot(ev0.x - worldPt.x, ev0.y - worldPt.y) : Infinity;
            const d1 = ev1 && ev1.kind === 'point' ? Math.hypot(ev1.x - worldPt.x, ev1.y - worldPt.y) : Infinity;
            const branch: 0 | 1 = d1 < d0 ? 1 : 0;
            if (Math.min(d0, d1) < 60 / camera.zoom) {
              commitScene((prev) => ({
                ...prev,
                geoObjects: [...prev.geoObjects, { id: uid('int'), kind: 'intersection', obj1Id, obj2Id, branch, label: lbl }],
              }));
              setGeoPendingIds([]);
              notify(`Đã lấy giao điểm ${lbl}`, 'success');
              return;
            }
          }
        }
        if (!hitCurveId) {
          notify('Chạm thẳng vào chỗ cắt nhau (hoặc chọn lần lượt 2 đường).', 'info');
          return;
        }
        if (geoPendingIds.length === 0) {
          setGeoPendingIds([hitCurveId]);
        } else {
          const obj1Id = geoPendingIds[0];
          if (obj1Id === hitCurveId) return;
          const g1 = evaluatedGeo.get(obj1Id);
          const g2 = evaluatedGeo.get(hitCurveId);
          const isTwoBranch = g1?.kind === 'circle' || g2?.kind === 'circle';
          const lbl1 = nextPointLabel(doc.geoObjects);
          const newObjs: GeoObject[] = [
            { id: uid('int'), kind: 'intersection', obj1Id, obj2Id: hitCurveId, branch: 0, label: lbl1 },
          ];
          if (isTwoBranch) {
            const lbl2 = nextPointLabel([...doc.geoObjects, newObjs[0]]);
            newObjs.push({ id: uid('int'), kind: 'intersection', obj1Id, obj2Id: hitCurveId, branch: 1, label: lbl2 });
          }
          commitScene((prev) => ({
            ...prev,
            geoObjects: [...prev.geoObjects, ...newObjs],
          }));
          setGeoPendingIds([]);
        }
        return;
      }

      // Circle inversion of a point across a circle
      if (geoTool === 'geo-invert') {
        const activeTr = savedTransforms.find((t) => t.id === activeTransformId && t.kind === 'geo-invert');
        if (activeTr && activeTr.kind === 'geo-invert') {
          const { ptId, newObj } = ensurePoint();
          if (newObj) commitScene((prev) => ({ ...prev, geoObjects: [...prev.geoObjects, newObj] }));
          const srcPt = evaluatedGeo.get(ptId);
          const baseLbl = srcPt && srcPt.kind === 'point' ? `${srcPt.label}'` : nextPointLabel(doc.geoObjects);
          commitScene((prev) => ({
            ...prev,
            geoObjects: [
              ...prev.geoObjects,
              { id: uid('inv'), kind: 'invertPoint', pointId: ptId, circleId: activeTr.circleId, label: baseLbl },
            ],
          }));
          return;
        }
        if (!hitCurveId) {
          notify('Chọn 1 đường tròn để xác định phép nghịch đảo.', 'info');
          return;
        }
        const g = evaluatedGeo.get(hitCurveId);
        if (!g || g.kind !== 'circle') {
          notify('Cần chọn 1 đường tròn.', 'info');
          return;
        }
        const trId = uid('trinv');
        const trLabel = 'Nghịch đảo đường tròn';
        setSavedTransforms((prev) => [
          { id: trId, kind: 'geo-invert', circleId: hitCurveId, label: trLabel, icon: 'M10 12m-5.5 0a5.5 5.5 0 1 0 11 0a5.5 5.5 0 1 0-11 0M10 12h11M18 9l3 3-3 3' },
          ...prev,
        ]);
        setActiveTransformId(trId);
        setGeoPendingIds([]);
        notify('Đã lưu phép nghịch đảo — bấm điểm bất kỳ để lấy ảnh', 'success');
        return;
      }

      // Two Tangents from Point to Circle (supports both orders)
      if (geoTool === 'geo-tangent') {
        if (geoPendingIds.length === 0) {
          const picked = hitPtId || hitCurveId;
          if (!picked) {
            notify('Chọn 1 điểm và 1 đường tròn để dựng tiếp tuyến.', 'info');
            return;
          }
          setGeoPendingIds([picked]);
        } else {
          const firstId = geoPendingIds[0];
          const firstGeo = evaluatedGeo.get(firstId);
          const pointId = firstGeo?.kind === 'point' ? firstId : hitPtId;
          const circleId = firstGeo?.kind === 'circle' ? firstId : hitCurveId;
          const cGeo = circleId ? evaluatedGeo.get(circleId) : undefined;
          if (!pointId || !circleId || cGeo?.kind !== 'circle') {
            notify('Cần chọn 1 điểm và 1 đường tròn.', 'info');
            return;
          }
          commitScene((prev) => ({
            ...prev,
            geoObjects: [
              ...prev.geoObjects,
              { id: uid('tan'), kind: 'tangentLine', pointId, circleId, branch: 0, dashed: false },
              { id: uid('tan'), kind: 'tangentLine', pointId, circleId, branch: 1, dashed: false },
            ],
          }));
          setGeoPendingIds([]);
          notify('Đã dựng tiếp tuyến', 'success');
        }
        return;
      }

      // Polar & Pole (Point + Circle → Polar line; Line/Segment/Ray + Circle → Pole point)
      if (geoTool === 'geo-polar') {
        if (geoPendingIds.length === 0) {
          const picked = hitPtId || hitCurveId;
          if (!picked) {
            notify('Chọn 1 điểm/đường thẳng và 1 đường tròn.', 'info');
            return;
          }
          setGeoPendingIds([picked]);
        } else {
          const firstId = geoPendingIds[0];
          const secondId = hitPtId || hitCurveId;
          if (!secondId || secondId === firstId) return;
          const g1 = evaluatedGeo.get(firstId);
          const g2 = evaluatedGeo.get(secondId);
          const circleId = g1?.kind === 'circle' ? firstId : g2?.kind === 'circle' ? secondId : null;
          const otherId = circleId === firstId ? secondId : firstId;
          const otherGeo = evaluatedGeo.get(otherId);
          if (!circleId || !otherGeo) {
            notify('Cực – Đối cực cần 1 đường tròn và 1 điểm hoặc đường thẳng.', 'info');
            return;
          }
          if (otherGeo.kind === 'point') {
            commitScene((prev) => ({
              ...prev,
              geoObjects: [...prev.geoObjects, { id: uid('pol'), kind: 'polarLine', pointId: otherId, circleId, dashed: true }],
            }));
            notify('Đã dựng đường đối cực', 'success');
          } else if (otherGeo.kind === 'line' || otherGeo.kind === 'segment' || otherGeo.kind === 'ray') {
            const lbl = nextPointLabel(doc.geoObjects);
            commitScene((prev) => ({
              ...prev,
              geoObjects: [...prev.geoObjects, { id: uid('pole'), kind: 'polePoint', lineId: otherId, circleId, label: lbl }],
            }));
            notify(`Đã dựng cực ${lbl}`, 'success');
          }
          setGeoPendingIds([]);
        }
        return;
      }

      // Measure Length (1-click on segment OR 2 points)
      if (geoTool === 'geo-measure-len') {
        if (geoPendingIds.length === 0 && !hitPtId && hitCurveId) {
          const rawCurve = doc.geoObjects.find((o) => o.id === hitCurveId);
          if (rawCurve && rawCurve.kind === 'segment') {
            commitScene((prev) => ({
              ...prev,
              geoObjects: [...prev.geoObjects, { id: uid('mlen'), kind: 'lengthMeasure', aId: rawCurve.aId, bId: rawCurve.bId }],
            }));
            return;
          }
        }
        const { ptId, newObj } = ensurePoint();
        if (geoPendingIds.length === 0) {
          if (newObj) commitScene((prev) => ({ ...prev, geoObjects: [...prev.geoObjects, newObj] }));
          setGeoPendingIds([ptId]);
        } else {
          const aId = geoPendingIds[0];
          if (aId === ptId) return;
          commitScene((prev) => ({
            ...prev,
            geoObjects: [...prev.geoObjects, ...(newObj ? [newObj] : []), { id: uid('mlen'), kind: 'lengthMeasure', aId, bId: ptId }],
          }));
          setGeoPendingIds([]);
        }
        return;
      }

      // Measure Angle (3 points A, B, C → ∠ABC)
      if (geoTool === 'geo-measure-angle') {
        const { ptId, newObj } = ensurePoint();
        if (newObj) commitScene((prev) => ({ ...prev, geoObjects: [...prev.geoObjects, newObj] }));
        const nextPending = [...geoPendingIds, ptId];
        if (nextPending.length < 3) {
          setGeoPendingIds(nextPending);
        } else {
          const [aId, bId, cId] = nextPending;
          commitScene((prev) => ({
            ...prev,
            geoObjects: [...prev.geoObjects, { id: uid('mang'), kind: 'angleMeasure', aId, bId, cId }],
          }));
          setGeoPendingIds([]);
        }
        return;
      }

      // Radical axis of 2 circles
      if (geoTool === 'geo-radicalaxis') {
        if (!hitCurveId) {
          notify('Chạm chọn 1 đường tròn.', 'info');
          return;
        }
        const g = evaluatedGeo.get(hitCurveId);
        if (!g || g.kind !== 'circle') {
          notify('Trục đẳng phương cần chọn 2 đường tròn.', 'info');
          return;
        }
        if (geoPendingIds.length === 0) {
          setGeoPendingIds([hitCurveId]);
        } else {
          const c1Id = geoPendingIds[0];
          if (c1Id === hitCurveId) return;
          commitScene((prev) => ({
            ...prev,
            geoObjects: [
              ...prev.geoObjects,
              { id: uid('rad'), kind: 'radicalAxis', c1Id, c2Id: hitCurveId, dashed: true },
            ],
          }));
          setGeoPendingIds([]);
        }
        return;
      }

      // Angle bisector shortcut: click 2 lines/segments directly → angle bisector!
      if (geoTool === 'geo-angle-bisector' && !hitPtId && hitCurveId) {
        const gCurve = evaluatedGeo.get(hitCurveId);
        if (gCurve && (gCurve.kind === 'segment' || gCurve.kind === 'line' || gCurve.kind === 'ray')) {
          const linePending = geoPendingIds.filter((id) => {
            const gg = evaluatedGeo.get(id);
            return gg && (gg.kind === 'segment' || gg.kind === 'line' || gg.kind === 'ray');
          });
          if (linePending.length === 0) {
            setGeoPendingIds([hitCurveId]);
            return;
          } else if (linePending[0] !== hitCurveId) {
            commitScene((prev) => ({
              ...prev,
              geoObjects: [...prev.geoObjects, { id: uid('bisL'), kind: 'angleBisectorLines', l1Id: linePending[0], l2Id: hitCurveId, dashed: false }],
            }));
            setGeoPendingIds([]);
            return;
          }
        }
      }

      // Three-point triangle tools: angle-bisector, circumcircle, incircle, circumcenter, incenter, orthocenter, centroid, lemoine, ninepointcenter, ninepoint, eulerline, kosnita, feuerbach, excircle, mixtilinear, triangle-fill
      if (['geo-angle-bisector', 'geo-circumcircle', 'geo-incircle', 'geo-circumcenter', 'geo-incenter', 'geo-orthocenter', 'geo-centroid', 'geo-lemoine', 'geo-ninepointcenter', 'geo-ninepoint', 'geo-eulerline', 'geo-kosnita', 'geo-feuerbach', 'geo-excircle', 'geo-mixtilinear', 'geo-triangle-fill'].includes(geoTool)) {
        const { ptId, newObj } = ensurePoint();
        if (newObj) {
          commitScene((prev) => ({ ...prev, geoObjects: [...prev.geoObjects, newObj] }));
        }
        const nextPending = [...geoPendingIds, ptId];
        if (nextPending.length < 3) {
          setGeoPendingIds(nextPending);
        } else {
          const [aId, bId, cId] = nextPending;
          const extras: GeoObject[] = [];
          if (geoTool === 'geo-angle-bisector') {
            const iId = uid('bisPt');
            extras.push({ id: iId, kind: 'specialPoint', special: 'incenter', aId: bId, bId: aId, cId, label: '' });
            extras.push({ id: uid('bis'), kind: 'line', aId: bId, bId: iId, dashed: false });
          } else if (geoTool === 'geo-circumcircle') {
            extras.push({ id: uid('cc'), kind: 'circumcircle', aId, bId, cId });
            extras.push({ id: uid('O'), kind: 'specialPoint', special: 'circumcenter', aId, bId, cId, label: 'O' });
          } else if (geoTool === 'geo-incircle') {
            extras.push({ id: uid('ic'), kind: 'incircle', aId, bId, cId, dashed: true });
            extras.push({ id: uid('I'), kind: 'specialPoint', special: 'incenter', aId, bId, cId, label: 'I' });
          } else if (geoTool === 'geo-excircle') {
            extras.push({ id: uid('ex'), kind: 'excircle', aId, bId, cId, dashed: true });
          } else if (geoTool === 'geo-mixtilinear') {
            extras.push({ id: uid('mix'), kind: 'mixtilinearIncircle', aId, bId, cId, dashed: false });
          } else if (geoTool === 'geo-circumcenter') {
            extras.push({ id: uid('O'), kind: 'specialPoint', special: 'circumcenter', aId, bId, cId, label: 'O' });
          } else if (geoTool === 'geo-incenter') {
            extras.push({ id: uid('I'), kind: 'specialPoint', special: 'incenter', aId, bId, cId, label: 'I' });
          } else if (geoTool === 'geo-ninepoint') {
            extras.push({ id: uid('np'), kind: 'ninePointCircle', aId, bId, cId, dashed: true });
          } else if (geoTool === 'geo-eulerline') {
            extras.push({ id: uid('eu'), kind: 'eulerLine', aId, bId, cId, dashed: true });
          } else if (geoTool === 'geo-orthocenter') {
            extras.push({ id: uid('H'), kind: 'specialPoint', special: 'orthocenter', aId, bId, cId, label: 'H' });
          } else if (geoTool === 'geo-lemoine') {
            extras.push({ id: uid('K'), kind: 'specialPoint', special: 'lemoine', aId, bId, cId, label: 'K' });
          } else if (geoTool === 'geo-ninepointcenter') {
            extras.push({ id: uid('N'), kind: 'specialPoint', special: 'ninepointcenter', aId, bId, cId, label: 'N' });
          } else if (geoTool === 'geo-kosnita') {
            extras.push({ id: uid('Ks'), kind: 'specialPoint', special: 'kosnita', aId, bId, cId, label: 'Ks' });
          } else if (geoTool === 'geo-feuerbach') {
            extras.push({ id: uid('Fe'), kind: 'specialPoint', special: 'feuerbach', aId, bId, cId, label: 'Fe' });
          } else if (geoTool === 'geo-triangle-fill') {
            const palette = ['#009eb3', '#f59e0b', '#7c3aed', '#10b981', '#e11d48'];
            const existingFills = doc.geoObjects.filter((o) => o.kind === 'triangleFill').length;
            extras.push({
              id: uid('tri'),
              kind: 'triangleFill',
              aId,
              bId,
              cId,
              color: palette[existingFills % palette.length],
              opacity: 0.16,
            });
          } else {
            extras.push({ id: uid('G'), kind: 'specialPoint', special: 'centroid', aId, bId, cId, label: 'G' });
          }
          commitScene((prev) => ({ ...prev, geoObjects: [...prev.geoObjects, ...extras] }));
          setGeoPendingIds([]);
        }
        return;
      }

      // Point reflection (O -> saves preset; then 1-click any P -> P')
      if (geoTool === 'geo-reflect-point') {
        const { ptId, newObj } = ensurePoint();
        if (newObj) commitScene((prev) => ({ ...prev, geoObjects: [...prev.geoObjects, newObj] }));
        const activeTr = savedTransforms.find((t) => t.id === activeTransformId && t.kind === 'geo-reflect-point');
        if (activeTr && activeTr.kind === 'geo-reflect-point') {
          const srcObj = doc.geoObjects.find((o) => o.id === ptId) as { label?: string } | undefined;
          const imgLabel = srcObj?.label ? `${srcObj.label}'` : "P'";
          commitScene((prev) => ({
            ...prev,
            geoObjects: [...prev.geoObjects, { id: uid('refP'), kind: 'reflectPoint', centerId: activeTr.centerId, pointId: ptId, label: imgLabel }],
          }));
          return;
        }
        const getLbl = (id: string) => (doc.geoObjects.find((o) => o.id === id) as { label?: string } | undefined)?.label || 'O';
        const trId = uid('trrefp');
        const trLabel = `ĐX Tâm ${getLbl(ptId)}`;
        setSavedTransforms((prev) => [
          { id: trId, kind: 'geo-reflect-point', centerId: ptId, label: trLabel, icon: 'M5 19L19 5M12 12m-2.2 0a2.2 2.2 0 1 0 4.4 0a2.2 2.2 0 1 0-4.4 0' },
          ...prev,
        ]);
        setActiveTransformId(trId);
        setGeoPendingIds([]);
        notify(`Đã lưu ${trLabel} — bấm điểm bất kỳ để lấy ảnh`, 'success');
        return;
      }

      // Line reflection (A, B -> saves preset; then 1-click any P -> P')
      if (geoTool === 'geo-reflect-line') {
        const { ptId, newObj } = ensurePoint();
        if (newObj) commitScene((prev) => ({ ...prev, geoObjects: [...prev.geoObjects, newObj] }));
        const activeTr = savedTransforms.find((t) => t.id === activeTransformId && t.kind === 'geo-reflect-line');
        if (activeTr && activeTr.kind === 'geo-reflect-line' && geoPendingIds.length === 0) {
          const srcObj = doc.geoObjects.find((o) => o.id === ptId) as { label?: string } | undefined;
          const imgLabel = srcObj?.label ? `${srcObj.label}'` : "P'";
          commitScene((prev) => ({
            ...prev,
            geoObjects: [...prev.geoObjects, { id: uid('refL'), kind: 'reflectLine', aId: activeTr.aId, bId: activeTr.bId, pointId: ptId, label: imgLabel }],
          }));
          return;
        }
        const nextPending = [...geoPendingIds, ptId];
        if (nextPending.length < 2) {
          setGeoPendingIds(nextPending);
        } else {
          const [aId, bId] = nextPending;
          const getLbl = (id: string) => (doc.geoObjects.find((o) => o.id === id) as { label?: string } | undefined)?.label || '?';
          const trId = uid('trrefl');
          const trLabel = `ĐX Trục ${getLbl(aId)}${getLbl(bId)}`;
          setSavedTransforms((prev) => [
            { id: trId, kind: 'geo-reflect-line', aId, bId, label: trLabel, icon: 'M12 3v18M5 12m-2 0a2 2 0 1 0 4 0a2 2 0 1 0-4 0M19 12m-2 0a2 2 0 1 0 4 0a2 2 0 1 0-4 0' },
            ...prev,
          ]);
          setActiveTransformId(trId);
          setGeoPendingIds([]);
          notify(`Đã lưu ${trLabel} — bấm điểm bất kỳ để lấy ảnh`, 'success');
        }
        return;
      }

      // Unified spiral/homothety (O, A, B -> saves preset; then 1-click any P -> P')
      if (geoTool === 'geo-spiral') {
        const { ptId, newObj } = ensurePoint();
        if (newObj) {
          commitScene((prev) => ({ ...prev, geoObjects: [...prev.geoObjects, newObj] }));
        }
        const activeSp = savedTransforms.find((s) => s.id === activeTransformId && s.kind === 'geo-spiral');
        if (activeSp && activeSp.kind === 'geo-spiral' && geoPendingIds.length === 0) {
          const srcObj = doc.geoObjects.find((o) => o.id === ptId) as { label?: string } | undefined;
          const imgLabel = srcObj?.label ? `${srcObj.label}'` : "P'";
          commitScene((prev) => ({
            ...prev,
            geoObjects: [
              ...prev.geoObjects,
              { id: uid('spi'), kind: 'spiralSimPoint', centerId: activeSp.centerId, fromId: activeSp.fromId, toId: activeSp.toId, pointId: ptId, label: imgLabel },
            ],
          }));
          return;
        }
        const nextPending = [...geoPendingIds, ptId];
        if (nextPending.length < 3) {
          setGeoPendingIds(nextPending);
        } else {
          const [cId, fId, tId] = nextPending;
          const getLbl = (id: string) => (doc.geoObjects.find((o) => o.id === id) as { label?: string } | undefined)?.label || '?';
          const spId = uid('spref');
          const spLabel = `Vị tự ${getLbl(cId)}: ${getLbl(fId)} → ${getLbl(tId)}`;
          setSavedTransforms((prev) => [
            { id: spId, kind: 'geo-spiral', centerId: cId, fromId: fId, toId: tId, label: spLabel, icon: 'M12 12m-2 0a2 2 0 1 0 4 0a2 2 0 1 0-4 0M12 12a4 4 0 0 1 4-4a6 6 0 0 1 6 6' },
            ...prev,
          ]);
          setActiveTransformId(spId);
          setGeoPendingIds([]);
          notify(`Đã lưu ${spLabel} — bấm điểm bất kỳ để lấy ảnh`, 'success');
        }
        return;
      }

      // Four-point Olympiad tools: pedalCircle, simsonLine, steinerLine, antiSteinerPoint
      if (['geo-pedal', 'geo-simson', 'geo-steiner', 'geo-antisteiner'].includes(geoTool)) {
        const { ptId, newObj } = ensurePoint();
        if (newObj) {
          commitScene((prev) => ({ ...prev, geoObjects: [...prev.geoObjects, newObj] }));
        }
        const nextPending = [...geoPendingIds, ptId];
        if (nextPending.length < 4) {
          setGeoPendingIds(nextPending);
        } else {
          const [p1, p2, p3, p4] = nextPending;
          const extras: GeoObject[] = [];
          if (geoTool === 'geo-pedal') {
            extras.push({ id: uid('ped'), kind: 'pedalCircle', pId: p1, aId: p2, bId: p3, cId: p4, dashed: true });
          } else if (geoTool === 'geo-simson') {
            extras.push({ id: uid('sim'), kind: 'simsonLine', pId: p1, aId: p2, bId: p3, cId: p4, dashed: true });
          } else if (geoTool === 'geo-steiner') {
            extras.push({ id: uid('ste'), kind: 'steinerLine', pId: p1, aId: p2, bId: p3, cId: p4, dashed: true });
          } else if (geoTool === 'geo-antisteiner') {
            extras.push({ id: uid('ast'), kind: 'antiSteinerPoint', pId: p1, aId: p2, bId: p3, cId: p4, label: 'S*' });
          } else {
            extras.push({ id: uid('spi'), kind: 'spiralSimPoint', centerId: p1, fromId: p2, toId: p3, pointId: p4, label: "P'" });
          }
          commitScene((prev) => ({ ...prev, geoObjects: [...prev.geoObjects, ...extras] }));
          setGeoPendingIds([]);
        }
      }
    },
    [tool, evaluatedGeo, camera.zoom, doc.geoObjects, geoPendingIds, commitScene, savedTransforms, activeTransformId]
  );

  // ── Pointer Events (120Hz Coalesced + Auto Apple Pencil Palm Rejection + Pinch Zoom) ──
  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    if (showDiPillars) setShowDiPillars(false);
    if (diFlyout) setDiFlyout(null);
    // Support stylus barrel button / eraser end (PointerEvent button 5 / buttons & 32 / pen button 2)
    if (e.pointerType === 'pen' && (e.button === 5 || (e.buttons & 32) !== 0 || e.button === 2)) {
      if (tool !== 'eraser' || eraserMode === 'laser') {
        prevToolBeforeEraserRef.current = tool;
        setEraserMode('stroke');
        setTool('eraser');
        setDiFlyout(null);
        notify('Đã chuyển sang Tẩy', 'info');
      } else {
        const restore = prevToolBeforeEraserRef.current;
        if (restore === 'fountain' || restore === 'ballpoint' || restore === 'highlighter') {
          selectPen(activePen);
        } else {
          setTool(restore || activePen.type);
        }
        setDiFlyout(null);
        notify('Đã quay lại bút vẽ', 'info');
      }
      return;
    }
    // Skip setPointerCapture for Apple Pencil on Safari/iPadOS (known WebKit pointercancel bug)
    if (!(isSafariOrIPadRef.current && e.pointerType === 'pen')) {
      try { e.currentTarget.setPointerCapture(e.pointerId); } catch {}
    }
    // Auto-enable Apple Pencil Only (palm rejection) the moment a real pen touches the screen
    if (e.pointerType === 'pen' && !applePencilOnly) {
      setApplePencilOnly(true);
    }
    // Auto-close any open popovers / Dynamic Island flyouts when touching the paper
    if (showSettings) setShowSettings(false);
    if (showExportModal) setShowExportModal(false);
    if (showPageOverview) setShowPageOverview(false);
    if (showTimerMenu) setShowTimerMenu(false);
    if (showDiPillars) setShowDiPillars(false);
    if (diFlyout) setDiFlyout(null);

    // Track ONLY touch pointers for pinch-zoom & 2/3-finger tap Undo/Redo
    if (e.pointerType === 'touch') {
      activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
      const sz = activePointersRef.current.size;
      if (sz === 1) touchTapRef.current = { startTime: performance.now(), maxTouches: 1 };
      else if (touchTapRef.current && sz > touchTapRef.current.maxTouches) touchTapRef.current.maxTouches = sz;
    }

    // 2-finger pinch zoom start (ONLY when NOT actively writing with Apple Pencil)
    if (!activeStrokeRef.current && e.pointerType === 'touch' && activePointersRef.current.size === 2) {
      pendingTouchGeoRef.current = null;
      const pts = Array.from(activePointersRef.current.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      const mid = { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 };
      pinchStartRef.current = { dist, mid, cam: { ...camera } };
      return;
    }

    // Palm Rejection: if Apple Pencil is actively drawing, completely ignore palm/touch events!
    const isInkTool = tool === 'fountain' || tool === 'ballpoint' || tool === 'highlighter';
    if (activeStrokeRef.current && e.pointerType === 'touch') {
      return;
    }
    if (applePencilOnly && isInkTool && e.pointerType === 'touch') {
      dragStateRef.current = { kind: 'pan', startScreen: { x: e.clientX, y: e.clientY }, startCam: { ...camera } };
      return;
    }

    const worldPt = screenToWorld(e.clientX, e.clientY);

    // Right-click on canvas (mouse) triggers quick Undo (Ctrl+Z)
    if (e.pointerType === 'mouse' && e.button === 2) {
      handleUndo();
      return;
    }

    // Prevent drawing / placing objects outside the paper bounds on paged modes (A4 / Beamer)
    if (doc.pageMode !== 'infinite' && tool !== 'pan' && tool !== 'select') {
      const { w: sheetW, h: sheetH } = getSheetSize(doc.pageMode);
      const numPages = Math.max(1, doc.pages?.length || 1);
      const totalH = numPages * sheetH + (numPages - 1) * 28;
      if (worldPt.x < 0 || worldPt.x > sheetW || worldPt.y < 0 || worldPt.y > totalH) {
        return;
      }
    }

    // When "Hiện đối tượng đã ẩn" (ghost reveal) mode is ON, clicking any hidden object unhides it immediately!
    if (showHiddenGeo) {
      const ghostPtId = hitTestGeoPoint(worldPt, evaluatedGeo, 16 / camera.zoom, true);
      const ghostCurveId = ghostPtId ? null : hitTestGeoCurve(worldPt, evaluatedGeo, 13 / camera.zoom, true);
      const ghostId = ghostPtId || ghostCurveId;
      if (ghostId) {
        const rawGhost = doc.geoObjects.find((o) => o.id === ghostId) as (GeoObject & { hidden?: boolean }) | undefined;
        if (rawGhost?.hidden) {
          commitScene((prev) => ({
            ...prev,
            geoObjects: prev.geoObjects.map((o) => (o.id === ghostId ? ({ ...o, hidden: false } as GeoObject) : o)),
          }));
          notify('Đã hiện lại đối tượng', 'success');
          return;
        }
      }
    }

    // Clear stuck geometry selection as soon as user starts panning or writing
    if ((tool === 'pan' || isInkTool || tool === 'eraser') && selectedGeoIds.length > 0) {
      setSelectedGeoIds([]);
      setGeoBarAnchor(null);
    }

    // Pan tool or middle mouse button
    if (tool === 'pan' || e.button === 1) {
      dragStateRef.current = { kind: 'pan', startScreen: { x: e.clientX, y: e.clientY }, startCam: { ...camera } };
      return;
    }

    // Math or Theorem placement
    if (tool === 'math' || tool === 'theorem') {
      const id = uid('math');
      const block: MathBlock = {
        id,
        x: worldPt.x,
        y: worldPt.y,
        width: tool === 'theorem' ? 340 : 240,
        latex: '',
        fontSize: 19,
        color,
        boxKind: tool === 'theorem' ? 'theorem' : 'none',
      };
      commitScene((prev) => ({ ...prev, mathBlocks: [...prev.mathBlocks, block] }));
      setSelectedMathId(id);
      setTool('select');
      return;
    }

    // GeoGebra tools (for touch, wait for single-finger tap on pointerUp so 2-finger pinch-zoom never drops a stray point)
    if (tool.startsWith('geo-')) {
      if (e.pointerType === 'touch') {
        pendingTouchGeoRef.current = { pointerId: e.pointerId, screenX: e.clientX, screenY: e.clientY, worldPt };
      } else {
        handleGeoClick(worldPt);
      }
      return;
    }

    // Select & Drag (GeoGebra 60fps point dragging OR Excalidraw shape dragging)
    if (tool === 'select') {
      setLassoStrokeIds([]);
      setLassoPillPos(null);
      setGeoBarSub(null);

      const shellRect = shellRef.current?.getBoundingClientRect();
      const clickAnchor = shellRect
        ? { x: e.clientX - shellRect.left, y: e.clientY - shellRect.top }
        : { x: 420, y: 240 };

      // 1. Check GeoGebra point FIRST (highest priority — including intersections/midpoints/points on lines!)
      const hitGeoPt = hitTestGeoPoint(worldPt, evaluatedGeo, 22 / camera.zoom);
      if (hitGeoPt) {
        const obj = doc.geoObjects.find((o) => o.id === hitGeoPt);
        setSelectedGeoIds([hitGeoPt]);
        setGeoBarAnchor(clickAnchor);
        setSelectedDiagramId(null);
        setSelectedMathId(null);
        if (obj && (obj.kind === 'freePoint' || obj.kind === 'pointOnObject')) {
          const evPt = evaluatedGeo.get(hitGeoPt);
          const offsetX = evPt?.kind === 'point' ? evPt.x - worldPt.x : 0;
          const offsetY = evPt?.kind === 'point' ? evPt.y - worldPt.y : 0;
          historyRef.current.push(snapshotOf(doc));
          dragStateRef.current = { kind: 'geoPoint', id: hitGeoPt, offsetX, offsetY };
          setIsDraggingGeo(true);
        }
        return;
      }

      // 2. Check geometry point label (only when not clicking the point itself)
      const curLabelOffsets = new Map<string, { dx: number; dy: number }>();
      for (const o of doc.geoObjects) {
        if ('labelDx' in o || 'labelDy' in o) {
          curLabelOffsets.set(o.id, { dx: o.labelDx ?? 8, dy: o.labelDy ?? -6 });
        }
      }
      const hitLbl = hitTestGeoLabel(worldPt, evaluatedGeo, 20 / camera.zoom, curLabelOffsets);
      if (hitLbl) {
        const g = evaluatedGeo.get(hitLbl);
        if (g && g.kind === 'point') {
          historyRef.current.push(snapshotOf(doc));
          dragStateRef.current = { kind: 'geoLabel', id: hitLbl, ptX: g.x, ptY: g.y };
          setIsDraggingGeo(true);
          return;
        }
      }

      // 3. Check GeoGebra curve (allows selecting line/segment/ray/circle)
      const hitGeoCurve = hitTestGeoCurve(worldPt, evaluatedGeo, 14 / camera.zoom);
      if (hitGeoCurve) {
        setSelectedGeoIds([hitGeoCurve]);
        setGeoBarAnchor(clickAnchor);
        setSelectedDiagramId(null);
        setSelectedMathId(null);
        return;
      }

      // 2. Check Excalidraw diagram
      for (let i = doc.diagrams.length - 1; i >= 0; i--) {
        if (hitTestDiagram(worldPt, doc.diagrams[i], doc.diagrams)) {
          const el = doc.diagrams[i];
          setSelectedDiagramId(el.id);
          historyRef.current.push(snapshotOf(doc));
          dragStateRef.current = {
            kind: 'diagram',
            id: el.id,
            startWorld: worldPt,
            origX: el.x,
            origY: el.y,
          };
          return;
        }
      }

      setSelectedDiagramId(null);
      setSelectedMathId(null);
      setSelectedGeoIds([]);
      // Hand tool grabs & pans the paper smoothly when dragging empty space
      dragStateRef.current = { kind: 'pan', startScreen: { x: e.clientX, y: e.clientY }, startCam: { ...camera } };
      return;
      return;
    }

    // Universal Eraser (deletes ink strokes, diagram elements, OR geometry objects!)
    if (tool === 'eraser') {
      const hitStroke = doc.strokes.find((s) => strokeHitsPoint(s, worldPt, 14 / camera.zoom));
      if (hitStroke) {
        commitScene((prev) => ({ ...prev, strokes: prev.strokes.filter((s) => s.id !== hitStroke.id) }));
        return;
      }
      const hitGeoPt = hitTestGeoPoint(worldPt, evaluatedGeo, 15 / camera.zoom);
      const hitGeoCv = hitGeoPt ? null : hitTestGeoCurve(worldPt, evaluatedGeo, 12 / camera.zoom);
      const geoTarget = hitGeoPt || hitGeoCv;
      if (geoTarget) {
        commitScene((prev) => ({
          ...prev,
          geoObjects: prev.geoObjects.filter((obj) => obj.id !== geoTarget && !Object.values(obj).includes(geoTarget)),
        }));
        return;
      }
      for (let i = doc.diagrams.length - 1; i >= 0; i--) {
        if (hitTestDiagram(worldPt, doc.diagrams[i], doc.diagrams)) {
          const delId = doc.diagrams[i].id;
          commitScene((prev) => ({ ...prev, diagrams: prev.diagrams.filter((d) => d.id !== delId) }));
          return;
        }
      }
      return;
    }

    // Lasso selection OR direct drag inside existing Lasso bounding box
    if (tool === 'lasso') {
      const hasSel = lassoStrokeIds.length > 0 || lassoDiagramIds.length > 0 || lassoMathIds.length > 0 || selectedGeoIds.length > 0;
      if (hasSel) {
        let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
        const addPt = (x: number, y: number) => {
          if (x < minX) minX = x;
          if (y < minY) minY = y;
          if (x > maxX) maxX = x;
          if (y > maxY) maxY = y;
        };
        const sSet = new Set(lassoStrokeIds);
        const dSet = new Set(lassoDiagramIds);
        const mSet = new Set(lassoMathIds);
        doc.strokes.forEach((s) => { if (sSet.has(s.id)) s.points.forEach((p) => addPt(p.x, p.y)); });
        doc.diagrams.forEach((d) => { if (dSet.has(d.id)) { addPt(d.x, d.y); addPt(d.x + d.w, d.y + d.h); } });
        doc.mathBlocks.forEach((m) => { if (mSet.has(m.id)) { addPt(m.x, m.y); addPt(m.x + m.w, m.y + m.h); } });
        selectedGeoIds.forEach((gid) => {
          const g = evaluatedGeo.get(gid);
          if (!g) return;
          if (g.kind === 'point') addPt(g.x, g.y);
          else if (g.kind === 'segment') { addPt(g.a.x, g.a.y); addPt(g.b.x, g.b.y); }
          else if (g.kind === 'circle') { addPt(g.cx - g.r, g.cy - g.r); addPt(g.cx + g.r, g.cy + g.r); }
        });
        const pad = 18 / camera.zoom;
        if (Number.isFinite(minX) && worldPt.x >= minX - pad && worldPt.x <= maxX + pad && worldPt.y >= minY - pad && worldPt.y <= maxY + pad) {
          historyRef.current.push(snapshotOf(doc));
          dragStateRef.current = { kind: 'lassoMove', lastWorld: worldPt };
          setLassoSub(null);
          return;
        }
      }
      lassoPolyRef.current = [worldPt];
      setLassoStrokeIds([]);
      setSelectedGeoIds([]);
      setLassoDiagramIds([]);
      setLassoMathIds([]);
      setLassoPillPos(null);
      setLassoSub(null);
      renderActiveLayer();
      return;
    }

    // Diagram creation (rect, ellipse, diamond, arrow, line, node)
    if (['rect', 'ellipse', 'diamond', 'arrow', 'line', 'node'].includes(tool)) {
      const kind = tool as DiagramKind;
      const startBind = (kind === 'arrow' || kind === 'line') ? findBindableDiagram(worldPt, doc.diagrams) : null;
      const nodeCount = doc.diagrams.filter((d) => d.kind === 'node').length + 1;
      activeDiagramRef.current = {
        id: uid('dg'),
        kind,
        x: kind === 'node' ? worldPt.x - 24 : worldPt.x,
        y: kind === 'node' ? worldPt.y - 24 : worldPt.y,
        w: kind === 'node' ? 48 : 2,
        h: kind === 'node' ? 48 : 2,
        strokeColor: color,
        fillColor: kind === 'node' ? 'rgba(14,165,233,0.12)' : 'transparent',
        strokeWidth: Math.max(1.8, strokeSize * 0.55),
        style: diagramStyle,
        seed: Math.floor(Math.random() * 100000),
        label: kind === 'node' ? `v${nodeCount}` : undefined,
        startBindId: startBind?.id,
      };
      renderActiveLayer();
      return;
    }

    // GoodNotes 120Hz Ink Start (zero React re-render — toggle DOM class directly!)
    if (isInkTool) {
      dragStateRef.current = null;
      activePenIdRef.current = e.pointerId;
      shellRef.current?.classList.add('is-drawing');
      const pt: InkPoint = {
        x: worldPt.x,
        y: worldPt.y,
        pressure: e.pointerType === 'pen' ? Math.max(0.05, e.pressure) : (e.pressure || 0.5),
        tiltX: e.tiltX,
        tiltY: e.tiltY,
        t: e.timeStamp,
      };
      activeStrokeRef.current = {
        id: '__active__',
        tool: tool as PenTool,
        color,
        size: strokeSize,
        opacity: tool === 'highlighter' ? Math.min(0.65, inkOpacity) : inkOpacity,
        points: [pt],
      };
      renderActiveLayer();
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    // While actively drawing a stroke, ignore all other pointers (e.g. resting palm!)
    if (activeStrokeRef.current && activePenIdRef.current !== null && e.pointerId !== activePenIdRef.current) {
      return;
    }
    if (activePointersRef.current.has(e.pointerId)) {
      activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }

    // 2-finger Pinch Zoom & Pan (strictly clamped so A4/Beamer stays centered!)
    if (activePointersRef.current.size === 2 && pinchStartRef.current) {
      const pts = Array.from(activePointersRef.current.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      const mid = { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 };
      const { dist: startDist, mid: startMid, cam: startCam } = pinchStartRef.current;
      const scaleFactor = dist / Math.max(1, startDist);
      const nextZoom = Math.max(0.25, Math.min(5, startCam.zoom * scaleFactor));
      const rect = stageRef.current?.getBoundingClientRect();
      if (rect) {
        const worldMidX = (startMid.x - rect.left - startCam.x) / startCam.zoom;
        const worldMidY = (startMid.y - rect.top - startCam.y) / startCam.zoom;
        setCamera(
          clampCamera({
            zoom: nextZoom,
            x: mid.x - rect.left - worldMidX * nextZoom,
            y: mid.y - rect.top - worldMidY * nextZoom,
          })
        );
      }
      return;
    }

    const drag = dragStateRef.current;
    if (drag) {
      if (drag.kind === 'pan') {
        setCamera(
          clampCamera({
            ...drag.startCam,
            x: drag.startCam.x + (e.clientX - drag.startScreen.x),
            y: drag.startCam.y + (e.clientY - drag.startScreen.y),
          })
        );
        return;
      }
      const worldPt = screenToWorld(e.clientX, e.clientY);

      if (drag.kind === 'geoPoint') {
        const tx = worldPt.x + drag.offsetX;
        const ty = worldPt.y + drag.offsetY;
        dragGeoPendingRef.current = { id: drag.id, tx, ty };
        if (dragGeoRafRef.current === null) {
          dragGeoRafRef.current = window.requestAnimationFrame(() => {
            dragGeoRafRef.current = null;
            const pending = dragGeoPendingRef.current;
            if (!pending) return;
            setDoc((prev) => ({
              ...prev,
              geoObjects: prev.geoObjects.map((o) => {
                if (o.id !== pending.id) return o;
                if (o.kind === 'freePoint') return { ...o, x: pending.tx, y: pending.ty };
                if (o.kind === 'pointOnObject') {
                  const tgt = evaluatedGeo.get(o.targetId);
                  if (tgt?.kind === 'segment') {
                    const dx = tgt.b.x - tgt.a.x;
                    const dy = tgt.b.y - tgt.a.y;
                    const lenSq = dx * dx + dy * dy;
                    const t = lenSq > 1 ? Math.max(0, Math.min(1, ((pending.tx - tgt.a.x) * dx + (pending.ty - tgt.a.y) * dy) / lenSq)) : 0.5;
                    return { ...o, param: t };
                  }
                  if (tgt?.kind === 'line') {
                    return { ...o, param: (pending.tx - tgt.p.x) * tgt.dx + (pending.ty - tgt.p.y) * tgt.dy };
                  }
                  if (tgt?.kind === 'circle') {
                    return { ...o, param: Math.atan2(pending.ty - tgt.cy, pending.tx - tgt.cx) };
                  }
                }
                return o;
              }),
            }));
          });
        }
        return;
      }
      if (drag.kind === 'geoLabel') {
        let dx = worldPt.x - drag.ptX;
        let dy = worldPt.y - drag.ptY;
        const maxR = 44;
        const d = Math.hypot(dx, dy);
        if (d > maxR) {
          dx = (dx / d) * maxR;
          dy = (dy / d) * maxR;
        }
        setDoc((prev) => ({
          ...prev,
          geoObjects: prev.geoObjects.map((o) =>
            o.id === drag.id ? { ...o, labelDx: dx, labelDy: dy } : o
          ),
        }));
        return;
      }
      if (drag.kind === 'diagram') {
        const dx = worldPt.x - drag.startWorld.x;
        const dy = worldPt.y - drag.startWorld.y;
        setDoc((prev) => ({
          ...prev,
          diagrams: prev.diagrams.map((d) =>
            d.id === drag.id ? { ...d, x: drag.origX + dx, y: drag.origY + dy } : d
          ),
        }));
        return;
      }
    }

    // Live ghost preview & magnetic snap highlight for geometry tools
    if (tool.startsWith('geo-') && !activeStrokeRef.current) {
      geoHoverPtRef.current = screenToWorld(e.clientX, e.clientY);
      requestAnimationFrame(() => renderActiveLayer());
      return;
    }

    // Continuous Eraser sweep (supports stroke, pixel split, & laser pointer!)
    if (tool === 'eraser' && e.buttons > 0) {
      const worldPt = screenToWorld(e.clientX, e.clientY);

      if (eraserMode === 'laser') {
        const nativeEv = e.nativeEvent;
        const list =
          typeof nativeEv.getCoalescedEvents === 'function' ? nativeEv.getCoalescedEvents() : [nativeEv];
        const t = performance.now();
        for (const ev of list.length > 0 ? list : [nativeEv]) {
          const wp = screenToWorld(ev.clientX, ev.clientY);
          laserTrailRef.current.push({ x: wp.x, y: wp.y, t });
        }
        requestAnimationFrame(() => renderActiveLayer());
        return;
      }
      if (eraserMode === 'pixel') {
        const r = 16 / camera.zoom;
        let changed = false;
        const nextStrokes: InkStroke[] = [];
        for (const s of doc.strokes) {
          if (s.snapped || !strokeHitsPoint(s, worldPt, r)) {
            nextStrokes.push(s);
            continue;
          }
          changed = true;
          let chunk: InkPoint[] = [];
          for (const p of s.points) {
            if (Math.hypot(p.x - worldPt.x, p.y - worldPt.y) <= r) {
              if (chunk.length >= 2) nextStrokes.push({ ...s, id: uid('ink'), points: chunk });
              chunk = [];
            } else {
              chunk.push(p);
            }
          }
          if (chunk.length >= 2) nextStrokes.push({ ...s, id: uid('ink'), points: chunk });
        }
        if (changed) {
          invalidateStrokeCache();
          setDoc((prev) => ({ ...prev, strokes: nextStrokes }));
        }
        return;
      }
      const hit = doc.strokes.find((s) => strokeHitsPoint(s, worldPt, 14 / camera.zoom));
      if (hit) {
        commitScene((prev) => ({ ...prev, strokes: prev.strokes.filter((s) => s.id !== hit.id) }));
        return;
      }
      const hitGeoPt = hitTestGeoPoint(worldPt, evaluatedGeo, 15 / camera.zoom);
      const hitGeoCv = hitGeoPt ? null : hitTestGeoCurve(worldPt, evaluatedGeo, 12 / camera.zoom);
      const geoTarget = hitGeoPt || hitGeoCv;
      if (geoTarget) {
        commitScene((prev) => ({
          ...prev,
          geoObjects: prev.geoObjects.filter((obj) => obj.id !== geoTarget && !Object.values(obj).includes(geoTarget)),
        }));
        return;
      }
      for (let i = doc.diagrams.length - 1; i >= 0; i--) {
        if (hitTestDiagram(worldPt, doc.diagrams[i], doc.diagrams)) {
          const delId = doc.diagrams[i].id;
          commitScene((prev) => ({ ...prev, diagrams: prev.diagrams.filter((d) => d.id !== delId) }));
          return;
        }
      }
      return;
    }

    // Direct Lasso bounding-box drag (moves strokes, diagrams, mathBlocks, and free points together!)
    if (dragStateRef.current?.kind === 'lassoMove') {
      const curWorld = screenToWorld(e.clientX, e.clientY);
      const dx = curWorld.x - dragStateRef.current.lastWorld.x;
      const dy = curWorld.y - dragStateRef.current.lastWorld.y;
      dragStateRef.current.lastWorld = curWorld;
      if (Math.abs(dx) > 0.01 || Math.abs(dy) > 0.01) {
        const sSet = new Set(lassoStrokeIds);
        const dSet = new Set(lassoDiagramIds);
        const mSet = new Set(lassoMathIds);
        const gSet = new Set(selectedGeoIds);
        invalidateStrokeCache();
        setDoc((prev) => ({
          ...prev,
          updatedAt: Date.now(),
          strokes: prev.strokes.map((s) =>
            sSet.has(s.id)
              ? {
                  ...s,
                  points: s.points.map((p) => ({ ...p, x: p.x + dx, y: p.y + dy })),
                  snapped: s.snapped
                    ? {
                        ...s.snapped,
                        cx: s.snapped.cx !== undefined ? s.snapped.cx + dx : undefined,
                        cy: s.snapped.cy !== undefined ? s.snapped.cy + dy : undefined,
                        points: s.snapped.points?.map((p) => ({ x: p.x + dx, y: p.y + dy })),
                      }
                    : undefined,
                }
              : s
          ),
          diagrams: prev.diagrams.map((d) => (dSet.has(d.id) ? { ...d, x: d.x + dx, y: d.y + dy } : d)),
          mathBlocks: prev.mathBlocks.map((m) => (mSet.has(m.id) ? { ...m, x: m.x + dx, y: m.y + dy } : m)),
          geoObjects: prev.geoObjects.map((g) =>
            gSet.has(g.id) && g.kind === 'freePoint' ? { ...g, x: g.x + dx, y: g.y + dy } : g
          ),
        }));
        setLassoPillPos((pos) => (pos ? { x: pos.x + dx * camera.zoom, y: pos.y + dy * camera.zoom } : pos));
      }
      return;
    }

    // Lasso polygon trace
    if (tool === 'lasso' && lassoPolyRef.current.length > 0) {
      lassoPolyRef.current.push(screenToWorld(e.clientX, e.clientY));
      renderActiveLayer();
      return;
    }

    // Diagram rubber-band preview
    if (activeDiagramRef.current && activeDiagramRef.current.kind !== 'node') {
      const worldPt = screenToWorld(e.clientX, e.clientY);

      activeDiagramRef.current.w = worldPt.x - activeDiagramRef.current.x;
      activeDiagramRef.current.h = worldPt.y - activeDiagramRef.current.y;
      if (activeDiagramRef.current.kind === 'arrow' || activeDiagramRef.current.kind === 'line') {
        const endBind = findBindableDiagram(worldPt, doc.diagrams, activeDiagramRef.current.startBindId);
        activeDiagramRef.current.endBindId = endBind?.id;
      }
      renderActiveLayer();
      return;
    }

    // Ink Capture (Excalidraw-grade: skip buggy WebKit getCoalescedEvents on Safari/iPadOS!)
    if (activeStrokeRef.current) {
      const nativeEv = e.nativeEvent;
      const coalesced =
        !isSafariOrIPadRef.current && typeof nativeEv.getCoalescedEvents === 'function'
          ? nativeEv.getCoalescedEvents()
          : [nativeEv];
      const list = coalesced.length > 0 ? coalesced : [nativeEv];
      const fallbackPressure = nativeEv.pressure > 0 ? nativeEv.pressure : 0.5;

      for (const ev of list) {
        if (ev.clientX === 0 && ev.clientY === 0 && (nativeEv.clientX !== 0 || nativeEv.clientY !== 0)) continue;
        const wp = screenToWorld(ev.clientX, ev.clientY);
        const pts = activeStrokeRef.current.points;
        const last = pts[pts.length - 1];
        if (!last || Math.hypot(wp.x - last.x, wp.y - last.y) >= 0.5) {
          const rawP = ev.pressure > 0 ? ev.pressure : fallbackPressure;
          const smoothP = last ? last.pressure * 0.6 + rawP * 0.4 : rawP;
          pts.push({
            x: wp.x,
            y: wp.y,
            pressure: smoothP,
            tiltX: ev.tiltX,
            tiltY: ev.tiltY,
            t: ev.timeStamp,
          });
        }
      }

      predictedPtRef.current = null;

      // Reset Hold-to-Shape timer (420ms stillness snaps freehand line/circle/polygon)
      if (activeStrokeRef.current.snapped) {
        activeStrokeRef.current.snapped = undefined;
      }
      if (holdTimerRef.current) window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = window.setTimeout(() => {
        if (!activeStrokeRef.current) return;
        const snapped = detectHoldToShape(activeStrokeRef.current.points);
        if (snapped) {
          activeStrokeRef.current.snapped = snapped;
          renderActiveLayer();
        }
      }, 420);

      // Single-RAF coalesced paint (prevents stacking duplicate redraws per frame on 120Hz ProMotion)
      if (activeRafRef.current === null) {
        activeRafRef.current = window.requestAnimationFrame(() => {
          activeRafRef.current = null;
          renderActiveLayer();
        });
      }
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    activePointersRef.current.delete(e.pointerId);
    if (e.pointerType === 'touch' && pendingTouchGeoRef.current?.pointerId === e.pointerId) {
      const pending = pendingTouchGeoRef.current;
      pendingTouchGeoRef.current = null;
      const moved = Math.hypot(e.clientX - pending.screenX, e.clientY - pending.screenY);
      const maxT = touchTapRef.current?.maxTouches || 1;
      if (moved < 10 && maxT === 1 && !pinchStartRef.current) {
        handleGeoClick(pending.worldPt);
      }
    }
    if (e.pointerType === 'touch' && activePointersRef.current.size === 0 && touchTapRef.current) {
      const { startTime, maxTouches } = touchTapRef.current;
      touchTapRef.current = null;
      if (performance.now() - startTime < 260) {
        if (maxTouches === 2) {
          handleUndo();
          notify('↶ Hoàn tác', 'info');
        } else if (maxTouches === 3) {
          handleRedo();
          notify('↷ Làm lại', 'info');
        }
      }
    }
    if (activePointersRef.current.size < 2) {
      pinchStartRef.current = null;
    }

    if (holdTimerRef.current) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }

    if (dragStateRef.current) {
      dragStateRef.current = null;
      setIsDraggingGeo(false);
    }

    // Commit Lasso selection (selects Ink strokes, Geometry, Diagrams, and LaTeX blocks inside loop!)
    if (tool === 'lasso' && lassoPolyRef.current.length > 2) {
      const poly = lassoPolyRef.current;
      const selectedIds = doc.strokes
        .filter((s) => s.points.some((p) => pointInPolygon(p, poly)))
        .map((s) => s.id);
      const selectedGeo: string[] = [];
      for (const [id, geo] of evaluatedGeo.entries()) {
        if ((geo as { hidden?: boolean }).hidden) continue;
        if (geo.kind === 'point' && pointInPolygon({ x: geo.x, y: geo.y }, poly)) {
          selectedGeo.push(id);
        }
      }
      const selectedDiagrams = doc.diagrams
        .filter((d) =>
          pointInPolygon({ x: d.x + d.w / 2, y: d.y + d.h / 2 }, poly) ||
          pointInPolygon({ x: d.x, y: d.y }, poly)
        )
        .map((d) => d.id);
      const selectedMaths = doc.mathBlocks
        .filter((m) =>
          pointInPolygon({ x: m.x + 70, y: m.y + 22 }, poly) ||
          pointInPolygon({ x: m.x, y: m.y }, poly)
        )
        .map((m) => m.id);

      setSelectedGeoIds(selectedGeo);
      setLassoDiagramIds(selectedDiagrams);
      setLassoMathIds(selectedMaths);
      if (selectedDiagrams.length > 0) setSelectedDiagramId(selectedDiagrams[0]);
      lassoPolyRef.current = [];
      renderActiveLayer();
      if (selectedIds.length > 0 || selectedGeo.length > 0 || selectedDiagrams.length > 0 || selectedMaths.length > 0) {
        setLassoStrokeIds(selectedIds);
        const rect = stageRef.current?.getBoundingClientRect();
        let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
        if (selectedIds.length > 0) {
          const b = getStrokesBounds(doc.strokes.filter((s) => selectedIds.includes(s.id)));
          if (b) { minX = Math.min(minX, b.minX); minY = Math.min(minY, b.minY); maxX = Math.max(maxX, b.maxX); maxY = Math.max(maxY, b.maxY); }
        }
        for (const gid of selectedGeo) {
          const g = evaluatedGeo.get(gid);
          if (g?.kind === 'point') {
            minX = Math.min(minX, g.x - 16); minY = Math.min(minY, g.y - 16);
            maxX = Math.max(maxX, g.x + 16); maxY = Math.max(maxY, g.y + 16);
          }
        }
        for (const did of selectedDiagrams) {
          const d = doc.diagrams.find((el) => el.id === did);
          if (d) {
            minX = Math.min(minX, Math.min(d.x, d.x + d.w));
            minY = Math.min(minY, Math.min(d.y, d.y + d.h));
            maxX = Math.max(maxX, Math.max(d.x, d.x + d.w));
            maxY = Math.max(maxY, Math.max(d.y, d.y + d.h));
          }
        }
        for (const mid of selectedMaths) {
          const m = doc.mathBlocks.find((mb) => mb.id === mid);
          if (m) {
            minX = Math.min(minX, m.x);
            minY = Math.min(minY, m.y);
            maxX = Math.max(maxX, m.x + 180);
            maxY = Math.max(maxY, m.y + 52);
          }
        }
        if (Number.isFinite(minX) && rect) {
          setLassoPillPos({
            x: Math.max(16, Math.min(rect.width - 260, minX * camera.zoom + camera.x)),
            y: Math.max(12, minY * camera.zoom + camera.y - 48),
          });
        }
      }
      return;
    }

    // Commit Diagram
    if (activeDiagramRef.current) {
      const el = activeDiagramRef.current;
      activeDiagramRef.current = null;
      renderActiveLayer();
      if (el.kind === 'node' || Math.hypot(el.w, el.h) > 8) {
        commitScene((prev) => ({ ...prev, diagrams: [...prev.diagrams, el] }));
        setSelectedDiagramId(el.id);
      }
      return;
    }

    // Commit Ink Stroke (ONLY when the active pen pointer itself lifts — never when a resting palm lifts!)
    if (activeStrokeRef.current) {
      if (activePenIdRef.current !== null && e.pointerId !== activePenIdRef.current) {
        return;
      }
      const finalStroke: InkStroke = { ...activeStrokeRef.current, id: uid('ink'), layer: activeLayer };
      activeStrokeRef.current = null;
      activePenIdRef.current = null;
      predictedPtRef.current = null;
      shellRef.current?.classList.remove('is-drawing');
      renderActiveLayer();

      if (smartInkOn) {
        // Dedicated Point-Labeling Mode: triggered when user swirled/tapped an existing point!
        // Keeps strokes visible while writing multi-stroke letters (A, H, T, X) and commits after 550ms pause.
        if (labelingPointId) {
          const targetId = labelingPointId;
          const now = Date.now();
          const prevPend = pendingLabelRef.current;
          const chain =
            prevPend && prevPend.pointId === targetId && now - prevPend.ts < 1800
              ? [...prevPend.strokes, { id: finalStroke.id, pts: finalStroke.points }]
              : [{ id: finalStroke.id, pts: finalStroke.points }];
          pendingLabelRef.current = { pointId: targetId, strokes: chain, ts: now };

          // Keep the stroke visible on canvas while user finishes writing 2nd/3rd stroke
          commitScene((prev) => ({ ...prev, strokes: [...prev.strokes, finalStroke] }));

          if (labelCommitTimerRef.current) window.clearTimeout(labelCommitTimerRef.current);
          labelCommitTimerRef.current = window.setTimeout(() => {
            const pend = pendingLabelRef.current;
            if (!pend || pend.pointId !== targetId) return;
            const letter = recognizeHandwrittenLabel(pend.strokes.map((c) => c.pts));
            const removeIds = new Set(pend.strokes.map((c) => c.id));
            pendingLabelRef.current = null;
            setLabelingPointId(null);
            if (letter) {
              commitScene((prev) => ({
                ...prev,
                strokes: prev.strokes.filter((s) => !removeIds.has(s.id)),
                geoObjects: prev.geoObjects.map((o) => (o.id === targetId ? { ...o, label: letter } : o)),
              }));
              notify(`Đã đặt nhãn điểm ${letter}`, 'success');
            } else {
              commitScene((prev) => ({
                ...prev,
                strokes: prev.strokes.filter((s) => !removeIds.has(s.id)),
              }));
              notify('Chưa nhận diện được chữ cái — thử viết lại rõ hơn nhé', 'info');
            }
          }, 550);
          return;
        }

        const hiddenIds = new Set((doc.geoObjects || []).filter((g: any) => g.hidden).map((g) => g.id));
        const visibleGeo = new Map(evaluatedGeo);
        hiddenIds.forEach((id) => visibleGeo.delete(id));
        const res = classifySmartInk(finalStroke.points, visibleGeo, camera.zoom, activeRefLineIds);
        const showRevertChip = (label: string, addedIds: string[]) => {
          setSmartChip({ label, rawStroke: finalStroke, addedIds });
          if (smartChipTimerRef.current) window.clearTimeout(smartChipTimerRef.current);
          smartChipTimerRef.current = window.setTimeout(() => setSmartChip(null), 3200);
        };
        if (res.kind === 'erase') {
          const { minX, minY, maxX, maxY } = res.bounds;
          const eraseTol = 18 / camera.zoom;
          const hitCurveIds = new Set<string>();
          const step = Math.max(1, Math.floor(finalStroke.points.length / 12));
          for (let i = 0; i < finalStroke.points.length; i += step) {
            const hc = hitTestGeoCurve(finalStroke.points[i], evaluatedGeo, eraseTol);
            if (hc) hitCurveIds.add(hc);
          }
          const hcCenter = hitTestGeoCurve(res.center, evaluatedGeo, eraseTol * 1.4);
          if (hcCenter) hitCurveIds.add(hcCenter);
          commitScene((prev) => ({
            ...prev,
            strokes: prev.strokes.filter((s) => !s.points.some((p) => p.x >= minX && p.x <= maxX && p.y >= minY && p.y <= maxY)),
            geoObjects: prev.geoObjects.filter((o) => {
              if (hitCurveIds.has(o.id)) return false;
              const g = evaluatedGeo.get(o.id);
              return !(g?.kind === 'point' && g.x >= minX && g.x <= maxX && g.y >= minY && g.y <= maxY);
            }),
          }));
          notify('Đã xóa nhanh bằng cử chỉ quẹt zíc-zắc', 'info');
          return;
        }
        if (res.kind === 'reference') {
          const nextRefs = activeRefLineIds.includes(res.lineId)
            ? activeRefLineIds
            : [...activeRefLineIds.slice(-1), res.lineId];
          setActiveRefLineIds(nextRefs);
          setSelectedGeoIds(nextRefs);
          notify(
            nextRefs.length === 2
              ? 'Đã chọn 2 cạnh chuẩn — kéo tia ở giữa để dựng phân giác'
              : 'Đã chọn cạnh chuẩn (kéo // hoặc ⊥, hoặc quét thêm cạnh thứ 2 cho phân giác)',
            'info'
          );
          return;
        }
        if (res.kind === 'point') {
          // 1. Swirl/tap on an EXISTING point → enter dedicated Point-Labeling Mode!
          const hitExistingPt = hitTestGeoPoint({ x: res.x, y: res.y }, evaluatedGeo, 24 / camera.zoom);
          if (hitExistingPt) {
            setLabelingPointId(hitExistingPt);
            setSelectedGeoIds([hitExistingPt]);
            pendingLabelRef.current = null;
            notify('Đang đặt tên điểm — hãy viết chữ cái (A, B, C...) để gắn nhãn', 'info');
            return;
          }

          // 2. Swirl near the intersection of 2 curves (line/segment/circle) → dynamic intersection!
          const tol = 22 / camera.zoom;
          const curvesNear: string[] = [];
          for (const [cid, g] of evaluatedGeo.entries()) {
            if ((g as { hidden?: boolean }).hidden) continue;
            if (g.kind === 'segment') {
              const dx = g.b.x - g.a.x, dy = g.b.y - g.a.y;
              const l2 = dx * dx + dy * dy;
              const t = l2 > 1e-6 ? Math.max(0, Math.min(1, ((res.x - g.a.x) * dx + (res.y - g.a.y) * dy) / l2)) : 0;
              if (Math.hypot(res.x - (g.a.x + t * dx), res.y - (g.a.y + t * dy)) <= tol) curvesNear.push(cid);
            } else if (g.kind === 'line') {
              const d = Math.abs((res.x - g.p.x) * -g.dy + (res.y - g.p.y) * g.dx);
              if (d <= tol) curvesNear.push(cid);
            } else if (g.kind === 'circle') {
              const d = Math.abs(Math.hypot(res.x - g.cx, res.y - g.cy) - g.r);
              if (d <= tol) curvesNear.push(cid);
            }
            if (curvesNear.length === 2) break;
          }

          const lbl = smartInkAutoLabel ? nextPointLabel(doc.geoObjects) : '';
          if (curvesNear.length === 2) {
            const intId = uid('int');
            // Pick branch 0 or 1 closest to (res.x, res.y) by evaluating both
            const test0 = evaluateGeoScene([...doc.geoObjects, { id: intId, kind: 'intersection', obj1Id: curvesNear[0], obj2Id: curvesNear[1], branch: 0, label: lbl }]).get(intId);
            const test1 = evaluateGeoScene([...doc.geoObjects, { id: intId, kind: 'intersection', obj1Id: curvesNear[0], obj2Id: curvesNear[1], branch: 1, label: lbl }]).get(intId);
            let branch: 0 | 1 = 0;
            if (test0?.kind === 'point' && test1?.kind === 'point') {
              const d0 = Math.hypot(test0.x - res.x, test0.y - res.y);
              const d1 = Math.hypot(test1.x - res.x, test1.y - res.y);
              branch = d1 < d0 ? 1 : 0;
            }
            commitScene((prev) => ({
              ...prev,
              geoObjects: [...prev.geoObjects, { id: intId, kind: 'intersection', obj1Id: curvesNear[0], obj2Id: curvesNear[1], branch, label: lbl }],
            }));
            showRevertChip(lbl ? `Giao điểm ${lbl}` : 'Giao điểm động', [intId]);
            return;
          }

          const pid = uid('pt');
          commitScene((prev) => ({
            ...prev,
            geoObjects: [...prev.geoObjects, { id: pid, kind: 'freePoint', x: res.x, y: res.y, label: lbl }],
          }));
          showRevertChip(lbl ? `Điểm ${lbl}` : 'Điểm mới', [pid]);
          return;
        }
        if (res.kind === 'midpoint') {
          const lbl = smartInkAutoLabel ? nextPointLabel(doc.geoObjects) : '';
          const midId = uid('mid');
          commitScene((prev) => ({
            ...prev,
            geoObjects: [...prev.geoObjects, { id: midId, kind: 'midpoint', aId: res.aId, bId: res.bId, label: lbl }],
          }));
          showRevertChip(lbl ? `Trung điểm ${lbl}` : 'Trung điểm', [midId]);
          return;
        }
        if (res.kind === 'incircle') {
          const icId = uid('ic');
          const iId = uid('I');
          commitScene((prev) => ({
            ...prev,
            geoObjects: [
              ...prev.geoObjects,
              { id: icId, kind: 'incircle', aId: res.aId, bId: res.bId, cId: res.cId },
              { id: iId, kind: 'specialPoint', special: 'incenter', aId: res.aId, bId: res.bId, cId: res.cId, label: smartInkAutoLabel ? 'I' : '' },
            ],
          }));
          showRevertChip('Nội tiếp (I)', [icId, iId]);
          return;
        }
        if (res.kind === 'circleCenterPoint') {
          const cId = uid('cir');
          commitScene((prev) => ({
            ...prev,
            geoObjects: [...prev.geoObjects, { id: cId, kind: 'circleCenterPoint', centerId: res.centerId, throughId: res.throughId }],
          }));
          showRevertChip('Đường tròn (tâm-điểm)', [cId]);
          return;
        }
        if (res.kind === 'angleBisector') {
          const iId = uid('bisPt');
          const lId = uid('bis');
          commitScene((prev) => ({
            ...prev,
            geoObjects: [
              ...prev.geoObjects,
              { id: iId, kind: 'specialPoint', special: 'incenter', aId: res.vertexId, bId: res.bId, cId: res.cId, label: '' },
              { id: lId, kind: 'line', aId: res.vertexId, bId: iId, dashed: false },
            ],
          }));
          showRevertChip('Phân giác', [iId, lId]);
          setActiveRefLineIds([]);
          return;
        }
        if (res.kind === 'circumcircle') {
          const ccId = uid('cc');
          const oId = uid('O');
          commitScene((prev) => ({
            ...prev,
            geoObjects: [
              ...prev.geoObjects,
              { id: ccId, kind: 'circumcircle', aId: res.aId, bId: res.bId, cId: res.cId },
              { id: oId, kind: 'specialPoint', special: 'circumcenter', aId: res.aId, bId: res.bId, cId: res.cId, label: smartInkAutoLabel ? 'O' : '' },
            ],
          }));
          showRevertChip('Ngoại tiếp (O)', [ccId, oId]);
          return;
        }
        if (res.kind === 'parallel' || res.kind === 'perp') {
          const newObjs: GeoObject[] = [];
          let ptId = res.pointId;
          if (!ptId) {
            ptId = uid('pt');
            newObjs.push({ id: ptId, kind: 'freePoint', x: res.start.x, y: res.start.y, label: smartInkAutoLabel ? nextPointLabel(doc.geoObjects) : '' });
          }
          const lId = uid(res.kind === 'perp' ? 'perp' : 'par');
          newObjs.push(
            res.kind === 'perp'
              ? { id: lId, kind: 'perpLine', pointId: ptId, lineId: res.refLineId, rightAngle: true, dashed: false }
              : { id: lId, kind: 'parallelLine', pointId: ptId, lineId: res.refLineId, dashed: false }
          );
          commitScene((prev) => ({ ...prev, geoObjects: [...prev.geoObjects, ...newObjs] }));
          showRevertChip(res.kind === 'perp' ? 'Vuông góc (⊥)' : 'Song song (//)', newObjs.map((o) => o.id));
          return;
        }
        if (res.kind === 'segment') {
          const newObjs: GeoObject[] = [];
          let aId = res.aId;
          let bId = res.bId;
          if (!aId) {
            aId = uid('pt');
            newObjs.push({ id: aId, kind: 'freePoint', x: res.start.x, y: res.start.y, label: smartInkAutoLabel ? nextPointLabel(doc.geoObjects) : '' });
          }
          if (!bId) {
            bId = uid('pt');
            newObjs.push({ id: bId, kind: 'freePoint', x: res.end.x, y: res.end.y, label: smartInkAutoLabel ? nextPointLabel([...doc.geoObjects, ...newObjs]) : '' });
          }
          newObjs.push({ id: uid('seg'), kind: 'segment', aId, bId });
          commitScene((prev) => ({ ...prev, geoObjects: [...prev.geoObjects, ...newObjs] }));
          showRevertChip('Đoạn thẳng', newObjs.map((o) => o.id));
          return;
        }

        // Handwritten point label recognition when Smart Ink auto-labeling is OFF
        if (res.kind === 'ink' && !smartInkAutoLabel) {
          const pts = finalStroke.points;
          let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
          for (const p of pts) {
            if (p.x < minX) minX = p.x;
            if (p.y < minY) minY = p.y;
            if (p.x > maxX) maxX = p.x;
            if (p.y > maxY) maxY = p.y;
          }
          const bw = maxX - minX;
          const bh = maxY - minY;
          const maxLetterSize = 78 / camera.zoom;
          if (bw < maxLetterSize && bh < maxLetterSize && Math.max(bw, bh) > 8 / camera.zoom) {
            const cx = (minX + maxX) / 2;
            const cy = (minY + maxY) / 2;
            const snapDist = 72 / camera.zoom;
            let nearestId: string | null = null;
            let nearestD = snapDist;
            for (const o of doc.geoObjects) {
              const g = evaluatedGeo.get(o.id);
              if (g?.kind !== 'point') continue;
              const d = Math.hypot(g.x - cx, g.y - cy);
              const isUnlabeled = !('label' in o && o.label);
              const effD = isUnlabeled ? d * 0.7 : d;
              if (effD < nearestD) {
                nearestD = effD;
                nearestId = o.id;
              }
            }
            if (nearestId) {
              const now = Date.now();
              const prevPend = pendingLabelRef.current;
              const chain =
                prevPend && prevPend.pointId === nearestId && now - prevPend.ts < 900
                  ? [...prevPend.strokes, { id: finalStroke.id, pts }]
                  : [{ id: finalStroke.id, pts }];
              const letter = recognizeHandwrittenLabel(chain.map((c) => c.pts));
              if (letter && (chain.length >= 2 || !['A', 'H', 'T', 'X'].includes(letter))) {
                const removeIds = new Set(chain.map((c) => c.id));
                pendingLabelRef.current = null;
                commitScene((prev) => ({
                  ...prev,
                  strokes: prev.strokes.filter((s) => !removeIds.has(s.id)),
                  geoObjects: prev.geoObjects.map((o) => (o.id === nearestId ? { ...o, label: letter } : o)),
                }));
                notify(`Đã đặt nhãn điểm ${letter}`, 'success');
                return;
              }
              pendingLabelRef.current = { pointId: nearestId, strokes: chain, ts: now };
            }
          }
        }
      }

      commitScene((prev) => ({ ...prev, strokes: [...prev.strokes, finalStroke] }));
    }
  };

  // Mouse wheel pan (Ctrl/Meta+Wheel pinch-zoom is handled by non-passive native listener below)
  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (e.ctrlKey || e.metaKey) return;
    setCamera((c) => clampCamera({ ...c, x: c.x - e.deltaX, y: c.y - e.deltaY }));
  };

  // Block Chrome/Desktop trackpad 2-finger pinch-zoom (ctrlKey+wheel) from zooming the browser tab
  useEffect(() => {
    const onNativeWheel = (e: WheelEvent) => {
      if (!(e.ctrlKey || e.metaKey)) return;
      e.preventDefault();
      if (zoomLocked) return;
      const rect = stageRef.current?.getBoundingClientRect();
      if (!rect) return;
      if (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom) return;
      const factor = e.deltaY < 0 ? 1.08 : 0.92;
      setCamera((cam) => {
        const nextZoom = Math.max(0.25, Math.min(5, cam.zoom * factor));
        const mx = e.clientX - rect.left;
        const my = e.clientY - rect.top;
        const wx = (mx - cam.x) / cam.zoom;
        const wy = (my - cam.y) / cam.zoom;
        return clampCamera({
          zoom: nextZoom,
          x: mx - wx * nextZoom,
          y: my - wy * nextZoom,
        });
      });
    };
    window.addEventListener('wheel', onNativeWheel, { passive: false });
    return () => window.removeEventListener('wheel', onNativeWheel);
  }, [zoomLocked, clampCamera]);

  // Block iPadOS Safari scroll/gesture hijacking on touchmove ONLY (never prevent touchstart on stylus,
  // which conflicts with WebKit Pointer Event synthesis and fires premature pointercancel!)
  useEffect(() => {
    const canvas = activeCanvasRef.current;
    if (!canvas) return;
    const blockTouchMove = (e: TouchEvent) => {
      if (e.cancelable) e.preventDefault();
    };
    canvas.addEventListener('touchmove', blockTouchMove, { passive: false });
    return () => {
      canvas.removeEventListener('touchmove', blockTouchMove);
    };
  }, []);

  // ── Lasso Ink → SMP LaTeX-OCR Bridge ──
  const handleLassoToLatex = async () => {
    if (lassoStrokeIds.length === 0 || isOcrLoading) return;
    const selectedStrokes = doc.strokes.filter((s) => lassoStrokeIds.includes(s.id));
    const raster = rasterizeStrokesForOCR(selectedStrokes);
    if (!raster) return;

    setIsOcrLoading(true);
    try {
      const isLocal = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
      const apiBase = isLocal ? '' : 'https://smp-backend-kcwn.onrender.com';
      const res = await fetch(`${apiBase}/api/tools/ocr`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ image: raster.dataUrl, mime_type: 'image/png' }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const latex = (data.latex || '').trim();
      if (!latex) throw new Error('Không nhận diện được công thức.');

      const idSet = new Set(lassoStrokeIds);
      const newMath: MathBlock = {
        id: uid('math'),
        x: raster.bounds.minX,
        y: raster.bounds.minY,
        width: Math.max(220, raster.bounds.maxX - raster.bounds.minX + 40),
        latex,
        fontSize: 20,
        color,
        boxKind: 'none',
      };
      commitScene((prev) => ({
        ...prev,
        strokes: prev.strokes.filter((s) => !idSet.has(s.id)),
        mathBlocks: [...prev.mathBlocks, newMath],
      }));
      setLassoStrokeIds([]);
      setLassoPillPos(null);
      setSelectedMathId(newMath.id);
      notify('✓ Đã chuyển nét viết tay sang công thức LaTeX!', 'success');
    } catch (err) {
      console.error('[SMP Studio OCR]', err);
      notify('Không thể nhận diện lúc này — hãy thử lại sau giây lát.', 'error');
    } finally {
      setIsOcrLoading(false);
    }
  };

  // ── Insert Olympiad Demo Triangle (Dynamic GeoGebra Showcase) ──
  const insertOlympiadTriangle = () => {
    const aId = uid('pt');
    const bId = uid('pt');
    const cId = uid('pt');
    const abId = uid('seg');
    const bcId = uid('seg');
    const caId = uid('seg');
    const demo: GeoObject[] = [
      { id: aId, kind: 'freePoint', x: 340, y: 140, label: 'A' },
      { id: bId, kind: 'freePoint', x: 180, y: 420, label: 'B' },
      { id: cId, kind: 'freePoint', x: 560, y: 420, label: 'C' },
      { id: abId, kind: 'segment', aId, bId },
      { id: bcId, kind: 'segment', aId: bId, bId: cId },
      { id: caId, kind: 'segment', aId: cId, bId: aId },
      { id: uid('cc'), kind: 'circumcircle', aId, bId, cId },
      { id: uid('O'), kind: 'specialPoint', special: 'circumcenter', aId, bId, cId, label: 'O' },
      { id: uid('altA'), kind: 'perpLine', pointId: aId, lineId: bcId, dashed: true, rightAngle: true },
      { id: uid('H'), kind: 'specialPoint', special: 'orthocenter', aId, bId, cId, label: 'H' },
    ];
    commitScene((prev) => ({ ...prev, geoObjects: [...prev.geoObjects, ...demo] }));
    setTool('select');
    notify('Đã dựng ΔABC động — kéo đỉnh A, B, C để xem (O) và H cập nhật 60fps!', 'info');
  };

  // ── Insert Olympiad Math Snippet into selected MathBlock ──
  const insertSnippet = (snippet: string) => {
    const clean = snippet.replace(/#\?/g, 'x');
    if (selectedMathId) {
      commitScene((prev) => ({
        ...prev,
        mathBlocks: prev.mathBlocks.map((m) =>
          m.id === selectedMathId ? { ...m, latex: (m.latex ? m.latex + ' ' : '') + clean } : m
        ),
      }));
    } else {
      const id = uid('math');
      commitScene((prev) => ({
        ...prev,
        mathBlocks: [
          ...prev.mathBlocks,
          { id, x: 120, y: 120, width: 260, latex: clean, fontSize: 19, color, boxKind: 'none' },
        ],
      }));
      setSelectedMathId(id);
    }
  };

  // ── MathBlock Dragging ──
  const startMathDrag = (id: string, e: React.PointerEvent) => {
    e.stopPropagation();
    const block = doc.mathBlocks.find((m) => m.id === id);
    if (!block) return;
    const startX = e.clientX;
    const startY = e.clientY;
    const origX = block.x;
    const origY = block.y;

    const onMove = (ev: PointerEvent) => {
      const dx = (ev.clientX - startX) / camera.zoom;
      const dy = (ev.clientY - startY) / camera.zoom;
      setDoc((prev) => ({
        ...prev,
        mathBlocks: prev.mathBlocks.map((m) => (m.id === id ? { ...m, x: origX + dx, y: origY + dy } : m)),
      }));
    };
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  // ── Export / Backup Helpers ──
  const exportCode = useMemo(() => {
    if (!showExportModal) return '';
    return exportTab === 'tikz' ? exportToTikZ(doc) : exportToFullTex(doc);
  }, [showExportModal, exportTab, doc]);

  const handleImportSmpNote = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 25 * 1024 * 1024) {
      notify('File .smpnote quá lớn (tối đa 25MB).', 'error');
      e.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as StudioDocument;
        if (parsed && Array.isArray(parsed.strokes)) {
          invalidateStrokeCache();
          historyRef.current.clear();
          setDoc({
            ...parsed,
            id: uid('doc'),
            title: typeof parsed.title === 'string' ? parsed.title.slice(0, 140) : 'Sổ nhập',
            strokes: parsed.strokes,
            diagrams: Array.isArray(parsed.diagrams) ? parsed.diagrams : [],
            geoObjects: Array.isArray(parsed.geoObjects) ? parsed.geoObjects : [],
            mathBlocks: Array.isArray(parsed.mathBlocks) ? parsed.mathBlocks : [],
            updatedAt: Date.now(),
          });
          setShowNotebooksModal(false);
          notify('✓ Đã nhập sổ tay .smpnote thành công!', 'success');
        } else {
          notify('File .smpnote không đúng cấu trúc.', 'error');
        }
      } catch {
        notify('File .smpnote không hợp lệ.', 'error');
      }
    };
    reader.readAsText(file);
  };

  const handleImportPdf = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';
    try {
      notify('Đang tách trang PDF...', 'info');
      const pdfjs = await import('pdfjs-dist');
      pdfjs.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;
      const buf = await file.arrayBuffer();
      const pdf = await pdfjs.getDocument({ data: buf }).promise;
      const baseName = file.name.replace(/\.pdf$/i, '') || 'PDF';
      const pdfPages: import('./types').StudioPage[] = [];
      let firstW = 0;
      let firstH = 0;
      for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        const vp = page.getViewport({ scale: 1.5 });
        if (i === 1) {
          firstW = vp.width;
          firstH = vp.height;
        }
        const cv = document.createElement('canvas');
        cv.width = vp.width;
        cv.height = vp.height;
        const cctx = cv.getContext('2d');
        if (!cctx) continue;
        await page.render({ canvas: cv, canvasContext: cctx, viewport: vp }).promise;
        pdfPages.push({
          id: uid('pg'),
          bgImageDataUrl: cv.toDataURL('image/jpeg', 0.88),
          strokes: [],
          diagrams: [],
          geoObjects: [],
          mathBlocks: [],
        });
      }
      if (pdfPages.length === 0) {
        notify('File PDF không có trang hợp lệ.', 'error');
        return;
      }
      const nbDoc = createEmptyDocument(baseName);
      nbDoc.paperStyle = 'blank';
      nbDoc.pages = pdfPages;
      nbDoc.activePageIndex = 0;
      nbDoc.bgImageDataUrl = pdfPages[0].bgImageDataUrl;
      if (firstW > 0 && firstH > 0) {
        const isLandscape = firstW > firstH;
        const normW = isLandscape ? 1120 : 840;
        const normH = Math.max(240, Math.round(normW * (firstH / firstW)));
        nbDoc.pageMode = isLandscape ? 'beamer' : 'a4';
        nbDoc.customSheetW = normW;
        nbDoc.customSheetH = normH;
      }
      await saveDocument(nbDoc);
      setNotebooks(await listDocuments());
      invalidateStrokeCache();
      historyRef.current.clear();
      setDoc(nbDoc);
      setShowNotebooksModal(false);
      setShowDashboard(false);
      notify(`Đã nhập "${baseName}" (${pdfPages.length} trang trong 1 sổ)!`, 'success');
    } catch (err) {
      console.warn('[SMP Studio] PDF import error:', err);
      notify('Không thể đọc file PDF này.', 'error');
    }
  };

  return (
    <div ref={shellRef} className={`smp-studio-shell ${isZen ? 'is-zen' : ''} ${isActivelyDrawing ? 'is-drawing' : ''} ${presentMode ? 'present-mode' : ''}`} data-beamer-theme={beamerThemeId}>
      <input
        ref={pdfInputRef}
        type="file"
        accept="application/pdf,.pdf"
        style={{ display: 'none' }}
        onChange={handleImportPdf}
      />
      {/* 1. TOP COMPACT TOOLBAR (hidden in Presentation Mode) */}
      <div className="studio-topbar" style={presentationMode ? { display: 'none' } : undefined}>
        <div className="studio-group" style={{ flex: 1, minWidth: 0, overflow: 'hidden', gap: 4 }}>
          <button
            type="button"
            className="studio-btn studio-icon-btn"
            title="Màn hình Quản lý Tài liệu (Dashboard)"
            aria-label="Mở Dashboard"
            onClick={() => {
              if (bookMorphTimerRef.current) window.clearTimeout(bookMorphTimerRef.current);
              // Always capture freshest Page 1 snapshot immediately before leaving editor
              renderPageThumbnails(doc, { hideDraft, thumbWidth: doc.pageMode === 'beamer' ? 280 : 220 })
                .then((urls) => {
                  if (!urls[0]) return;
                  try {
                    const rawT = localStorage.getItem('smp_studio_page1_thumbs_v1');
                    const mapT = rawT ? JSON.parse(rawT) : {};
                    mapT[doc.id] = { imgDataUrl: urls[0], paperStyle: doc.paperStyle, pageMode: doc.pageMode };
                    localStorage.setItem('smp_studio_page1_thumbs_v1', JSON.stringify(mapT));
                    window.dispatchEvent(new Event('smp-thumb-updated'));
                  } catch {}
                })
                .catch(() => {});
              setDashReceding(false);
              setDashSlideIn(true);
              setShowDashboard(true);
              bookMorphTimerRef.current = window.setTimeout(() => {
                setDashSlideIn(false);
              }, 260);
            }}
          >
            <Icon d="m15 18-6-6 6-6" size={16} />
          </button>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 0, overflowX: 'auto', scrollbarWidth: 'none', flex: 1, minWidth: 0 }}>
            {openTabs.map((tab) => {
              const active = tab.id === doc.id;
              return (
                <div
                  key={tab.id}
                  className={`studio-tab ${active ? 'active' : ''}`}
                  draggable
                  onDragStart={(e) => {
                    e.dataTransfer.setData('text/smp-tab-id', tab.id);
                    e.dataTransfer.effectAllowed = 'move';
                  }}
                  onDragEnd={() => setSnapPreviewSide(null)}
                  onClick={async () => {
                    if (active) return;
                    const loaded = await loadDocument(tab.id);
                    if (loaded) {
                      invalidateStrokeCache();
                      historyRef.current.clear();
                      setDoc(loaded);
                    }
                  }}
                >
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{tab.title}</span>
                  {openTabs.length > 1 && (
                    <button
                      type="button"
                      title="Đóng tab"
                      style={{ border: 'none', background: 'transparent', color: 'inherit', cursor: 'pointer', padding: 0, fontSize: '0.78rem', lineHeight: 1, opacity: 0.7 }}
                      onClick={async (e) => {
                        e.stopPropagation();
                        const nextTabs = openTabs.filter((t) => t.id !== tab.id);
                        setOpenTabs(nextTabs);
                        if (active && nextTabs[0]) {
                          const loaded = await loadDocument(nextTabs[nextTabs.length - 1].id);
                          if (loaded) {
                            invalidateStrokeCache();
                            historyRef.current.clear();
                            setDoc(loaded);
                          }
                        }
                      }}
                    >
                      ×
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* 4-Layer Mode Switcher (icon-only, matching Dynamic Island) */}
        <div ref={modePillsRef} className="studio-mode-pills" style={islandDock !== 'top' ? { display: 'none' } : undefined}>
          <button
            type="button"
            className={`studio-mode-pill ${modeTab === 'ink' ? 'active' : ''}`}
            title="Viết tay"
            onClick={() => {
              setModeTab('ink');
              setTool('fountain');
            }}
          >
            <Icon d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" size={15} />
          </button>
          <button
            type="button"
            className={`studio-mode-pill ${modeTab === 'diagram' ? 'active' : ''}`}
            title="Sơ đồ"
            onClick={() => {
              setModeTab('diagram');
              setTool('rect');
            }}
          >
            <Icon d="M3 3h7v7H3zM14 3h7v7h-7zM14 14h7v7h-7zM3 14h7v7H3z" size={15} />
          </button>
          <button
            type="button"
            className={`studio-mode-pill ${modeTab === 'geo' ? 'active' : ''}`}
            title="Hình học"
            onClick={() => {
              setModeTab('geo');
              setTool('geo-point');
            }}
          >
            <Icon d="M12 12m-9.5 0a9.5 9.5 0 1 0 19 0a9.5 9.5 0 1 0-19 0M7.25 3.77L4.22 17.45L21.46 12.83Z" size={18} />
          </button>
          <button
            type="button"
            className={`studio-mode-pill ${modeTab === 'math' ? 'active' : ''}`}
            title="LaTeX"
            onClick={() => {
              setModeTab('math');
              setTool('math');
            }}
          >
            <span style={{ fontWeight: 700, fontSize: '0.92rem' }}>∑</span>
          </button>
        </div>

        {/* Right Actions: Insert Page, Overview, Timer | Undo/Redo, Settings, Export, Fullscreen Zen */}
        <div className="studio-group">
          <button
            type="button"
            className="studio-btn"
            title="Chèn trang mới ngay bên dưới trang hiện tại"
            onClick={() => {
              const { h: sheetH } = getSheetSize(doc.pageMode);
              const curPages = doc.pages && doc.pages.length > 0 ? [...doc.pages] : [{
                id: uid('pg'), bgImageDataUrl: doc.bgImageDataUrl, strokes: [], diagrams: [], geoObjects: [], mathBlocks: [],
              }];
              // Estimate current visible page index from camera.y
              const stepH = sheetH || 1188;
              const curIdx = Math.max(0, Math.min(curPages.length - 1, Math.round((-camera.y / camera.zoom) / stepH)));
              const isBeamer = doc.pageMode === 'beamer';
              const newPageBg = isBeamer ? renderBeamerChromePng(beamerThemeId, false) : undefined;
              const newPage = {
                id: uid('pg'),
                label: isBeamer ? `Slide ${curIdx + 2}` : undefined,
                bgImageDataUrl: newPageBg,
                strokes: [],
                diagrams: [],
                geoObjects: [],
                mathBlocks: [],
              };
              curPages.splice(curIdx + 1, 0, newPage);
              // Shift all ink, geometry, diagrams & math blocks below the insertion line down by +stepH!
              const cutoffY = (curIdx + 1) * stepH;
              const newSlideBlocks: MathBlock[] = isBeamer
                ? [
                    { id: uid('mb_hdr'), x: 40, y: cutoffY + 22, width: 960, latex: `Tiêu đề slide ${curIdx + 2}`, fontSize: 24, color: '#ffffff' },
                    { id: uid('mb_body'), x: 60, y: cutoffY + 114, width: 980, latex: '', fontSize: 19, color: '#0f172a', boxKind: 'theorem' },
                    { id: uid('mb_ftr'), x: 28, y: cutoffY + stepH - 28, width: 1040, latex: `${doc.title || 'Bài giảng'} · Slide ${curIdx + 2}`, fontSize: 12, color: '#64748b' },
                  ]
                : [];
              commitScene((prev) => ({
                ...prev,
                pages: curPages,
                activePageIndex: curIdx + 1,
                strokes: prev.strokes.map((s) => {
                  const firstY = s.points[0]?.y ?? 0;
                  if (firstY < cutoffY) return s;
                  return {
                    ...s,
                    points: s.points.map((p) => ({ ...p, y: p.y + stepH })),
                    snapped: s.snapped
                      ? {
                          ...s.snapped,
                          cy: s.snapped.cy !== undefined ? s.snapped.cy + stepH : undefined,
                          points: s.snapped.points?.map((p) => ({ ...p, y: p.y + stepH })),
                        }
                      : undefined,
                  };
                }),
                diagrams: prev.diagrams.map((d) => (d.y >= cutoffY ? { ...d, y: d.y + stepH } : d)),
                geoObjects: prev.geoObjects.map((o) =>
                  o.kind === 'freePoint' && o.y >= cutoffY ? { ...o, y: o.y + stepH } : o
                ),
                mathBlocks: [
                  ...prev.mathBlocks.map((m) => (m.y >= cutoffY ? { ...m, y: m.y + stepH } : m)),
                  ...newSlideBlocks,
                ],
              }));
              if (newSlideBlocks[0]) setSelectedMathId(newSlideBlocks[0].id);
              invalidateStrokeCache();
              notify(`Đã chèn Trang ${curIdx + 2} ngay bên dưới Trang ${curIdx + 1}`, 'success');
            }}
          >
            <Icon d="M12 5v14M5 12h14" size={15} />
          </button>
          <button
            type="button"
            className="studio-btn"
            disabled={!historyRef.current.canUndo()}
            title="Hoàn tác (Ctrl+Z)"
            onClick={handleUndo}
            data-tick={historyTick}
          >
            <Icon d="M3 7v6h6M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13" />
          </button>
          <button
            type="button"
            className="studio-btn"
            disabled={!historyRef.current.canRedo()}
            title="Làm lại (Ctrl+Y)"
            onClick={handleRedo}
          >
            <Icon d="M21 7v6h-6M3 17a9 9 0 0 1 9-9 9 9 0 0 1 6 2.3l3 2.7" />
          </button>
          <span className="studio-divider" />
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 1,
              background: 'rgba(128,128,128,0.08)',
              borderRadius: 8,
              padding: '0 2px',
              height: 28,
            }}
          >
            <button
              type="button"
              className="studio-btn"
              title="Thu nhỏ"
              style={{ width: 24, height: 24, padding: 0, border: 'none', background: 'transparent' }}
              onClick={() => setCamera((c) => clampCamera({ ...c, zoom: Math.max(0.25, c.zoom - 0.1) }))}
            >
              <Icon d="M5 12h14" size={12} />
            </button>
            <button
              type="button"
              className="studio-btn"
              title={zoomLocked ? 'Đang khóa zoom (bấm để căn vừa trang)' : 'Căn vừa chiều rộng trang'}
              style={{
                height: 24,
                minWidth: 48,
                justifyContent: 'center',
                padding: '0 4px',
                border: 'none',
                background: 'transparent',
                fontFamily: 'JetBrains Mono, monospace',
                fontSize: '0.72rem',
                fontWeight: 600,
                gap: 3,
              }}
              onClick={() => setCamera(getCenteredCamera(doc.pageMode, 1))}
            >
              {zoomLocked && <Icon d="M7 11V7a5 5 0 0 1 10 0v4M5 11h14v10H5z" size={10} />}
              <span>{Math.round(camera.zoom * 100)}%</span>
            </button>
            <button
              type="button"
              className="studio-btn"
              title="Phóng to"
              style={{ width: 24, height: 24, padding: 0, border: 'none', background: 'transparent' }}
              onClick={() => setCamera((c) => clampCamera({ ...c, zoom: Math.min(5, c.zoom + 0.1) }))}
            >
              <Icon d="M12 5v14M5 12h14" size={12} />
            </button>
          </div>
          <span className="studio-divider" />
          <button
            type="button"
            className={`studio-btn ${splitView ? 'active' : ''}`}
            title="Xem song song (Web SMP / Sổ thứ 2)"
            onClick={() => {
              setSplitView((v) => !v);
              window.setTimeout(() => window.dispatchEvent(new Event('resize')), 40);
            }}
          >
            <Icon d="M3 5h18v14H3zM12 5v14" size={14} />
          </button>
          <button
            type="button"
            className={`studio-btn ${showPageOverview ? 'active' : ''}`}
            title="Tổng quan & sắp xếp trang (PowerPoint)"
            onClick={() => {
              setShowSettings(false);
              setShowExportModal(false);
              setShowPageOverview((v) => !v);
            }}
          >
            <Icon d="M3 3h7v7H3zM14 3h7v7h-7zM14 14h7v7h-7zM3 14h7v7H3z" size={14} />
          </button>
          <button
            type="button"
            className={`studio-btn ${presentMode ? 'active' : ''}`}
            title="Trình chiếu toàn màn hình (Slide / Bảng)"
            onClick={enterPresentMode}
          >
            <Icon d="M6 4l14 8-14 8V4z" size={14} />
          </button>
          <button
            id="smp-exam-mode-btn"
            type="button"
            className={`studio-btn ${timerRunning ? 'active-soft' : ''}`}
            title="Đồng hồ"
            style={timerRunning ? { background: 'rgba(0, 158, 179, 0.12)', borderColor: 'rgba(0, 158, 179, 0.32)', color: '#009eb3' } : undefined}
            onClick={() => setShowTimerMenu((v) => !v)}
          >
            <Icon d="M12 6v6l4 2M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z" size={14} />
            {(timerSec > 0 || timerRunning) && (
              <span style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: '0.72rem', marginLeft: 4 }}>
                {String(Math.floor(timerSec / 60)).padStart(2, '0')}:{String(timerSec % 60).padStart(2, '0')}
              </span>
            )}
          </button>
          <span className="studio-divider" />
          {savedTransforms.length > 0 && (
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4, transition: 'all 0.2s ease' }}>
              {savedTransforms.map((tr) => {
                const isAct = activeTransformId === tr.id;
                return (
                  <button
                    key={tr.id}
                    type="button"
                    className={`studio-btn studio-icon-btn ${isAct ? 'active' : ''}`}
                    title={isAct ? `${tr.label} (đang dùng — bấm để gỡ & reset)` : `${tr.label} (bấm để chọn dùng lại)`}
                    style={{ borderRadius: 999, transition: 'all 0.2s cubic-bezier(0.22, 1, 0.36, 1)' }}
                    onClick={() => {
                      if (isAct) {
                        setSavedTransforms((prev) => prev.filter((x) => x.id !== tr.id));
                        setActiveTransformId(null);
                        setGeoPendingIds([]);
                        notify(`Đã gỡ ${tr.label}`, 'info');
                      } else {
                        setActiveTransformId(tr.id);
                        setModeTab('geo');
                        setTool(tr.kind);
                        setGeoPendingIds([]);
                        notify(`Đang dùng ${tr.label} — bấm điểm bất kỳ để lấy ảnh`, 'info');
                      }
                    }}
                  >
                    <Icon d={tr.icon} size={15} />
                  </button>
                );
              })}
              <span className="studio-divider" />
            </div>
          )}
          <button
            type="button"
            className={`studio-btn studio-icon-btn ${showSettings ? 'active' : ''}`}
            title="Cài đặt trang hiện tại"
            aria-label="Cài đặt Studio"
            onClick={() => {
              setShowExportModal(false);
              setShowPageOverview(false);
              setShowTimerMenu(false);
              setShowSettings((v) => !v);
            }}
          >
            <Icon d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z" />
          </button>
          <button
            type="button"
            className={`studio-btn studio-icon-btn ${showExportModal ? 'active' : ''}`}
            title="Chia sẻ link & Xuất bản (PDF / PNG / TikZ / LaTeX)"
            aria-label="Chia sẻ & Xuất bản"
            onClick={() => {
              setShowSettings(false);
              setShowPageOverview(false);
              setShowTimerMenu(false);
              setShowExportModal((v) => !v);
            }}
          >
            <Icon d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8M16 6l-4-4-4 4M12 2v13" />
          </button>
        </div>
      </div>

      {/* 2. CONTEXTUAL SUB-TOOLBAR PER LAYER */}
      <div
        className="studio-subbar"
        style={
          islandDock !== 'top'
            ? { display: 'none' }
            : {
                cursor: 'grab',
                justifyContent: 'center',
                paddingLeft: subbarCenterX ? Math.max(12, Math.min(subbarCenterX - window.innerWidth * 0.5, window.innerWidth * 0.28) * 2) : 12,
              }
        }
        title="Kéo thanh này xuống để biến thành Dynamic Island"
        onPointerDown={(e) => {
          if ((e.target as HTMLElement).closest('button, input, select, label')) return;
          const startY = e.clientY;
          let detached = false;
          const onMove = (ev: PointerEvent) => {
            const rect = shellRef.current?.getBoundingClientRect();
            if (!rect) return;
            if (!detached && ev.clientY - startY > 18) {
              detached = true;
              setIslandDock('right');
              setIslandExpanded(false);
            }
            if (detached) {
              setIslandDragPos({ x: ev.clientX - rect.left, y: ev.clientY - rect.top });
            }
          };
          const onUp = (ev: PointerEvent) => {
            window.removeEventListener('pointermove', onMove);
            window.removeEventListener('pointerup', onUp);
            if (!detached) return;
            const rect = shellRef.current?.getBoundingClientRect();
            if (rect) {
              const rx = ev.clientX - rect.left;
              const ry = ev.clientY - rect.top;
              if (ry < 110) setIslandDock('top');
              else if (rx < rect.width / 2) setIslandDock('left');
              else setIslandDock('right');
            }
            setIslandDragPos(null);
            setIslandExpanded(true);
          };
          window.addEventListener('pointermove', onMove);
          window.addEventListener('pointerup', onUp);
        }}
      >
        {modeTab === 'ink' && (
          <>
            <button
              type="button"
              className={`studio-btn studio-icon-btn ${tool === 'fountain' ? 'active' : ''}`}
              title="Bút máy (Áp lực & tốc độ 120Hz)"
              aria-label="Bút máy"
              onClick={() => setTool('fountain')}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m12 19 7-7 3 3-7 7-3-3z"/><path d="m18 13-1.5-7.5L2 2l3.5 14.5L13 18l5-5z"/><path d="m2 2 7.586 7.586"/><circle cx="11" cy="11" r="2"/></svg>
            </button>
            <button
              type="button"
              className={`studio-btn studio-icon-btn ${tool === 'ballpoint' ? 'active' : ''}`}
              title="Bút bi sắc nét"
              aria-label="Bút bi"
              onClick={() => setTool('ballpoint')}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/></svg>
            </button>
            <button
              type="button"
              className={`studio-btn studio-icon-btn ${tool === 'highlighter' ? 'active' : ''}`}
              title="Bút dạ quang"
              aria-label="Bút dạ quang"
              onClick={() => {
                setTool('highlighter');
                if (!HIGHLIGHT_SWATCHES.includes(color)) setColor('#fde047');
              }}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m9 11-6 6v3h9l3-3"/><path d="m22 12-4.6 4.6a2 2 0 0 1-2.8 0l-5.2-5.2a2 2 0 0 1 0-2.8L14 4"/></svg>
            </button>
            <button
              type="button"
              className={`studio-btn studio-icon-btn ${tool === 'eraser' ? 'active' : ''}`}
              title="Tẩy nguyên nét"
              aria-label="Tẩy"
              onClick={() => setTool('eraser')}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m7 21-4.3-4.3c-1-1-1-2.5 0-3.4l9.6-9.6c1-1 2.5-1 3.4 0l5.6 5.6c1 1 1 2.5 0 3.4L13 21"/><path d="M22 21H7"/><path d="m5 11 9 9"/></svg>
            </button>
            <button
              type="button"
              className={`studio-btn studio-icon-btn ${tool === 'lasso' ? 'active' : ''}`}
              title="Khoanh Lasso (Chuyển sang LaTeX-OCR / Xóa)"
              aria-label="Lasso OCR"
              onClick={() => setTool('lasso')}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M7 22a5 5 0 0 1-2-4"/><path d="M3.3 14A6.8 6.8 0 0 1 2 10c0-4.4 4.5-8 10-8s10 3.6 10 8-4.5 8-10 8a12 12 0 0 1-5-1"/><path d="M5 18a2 2 0 1 0 0-4 2 2 0 0 0 0 4z"/></svg>
            </button>
            <span className="studio-divider" />
            <button
              type="button"
              className={`studio-btn ${smartInkOn ? 'active-soft' : ''}`}
              title="Smart Ink — Tự nhận diện hình học khi vẽ tay"
              onClick={() => {
                setSmartInkOn((v) => !v);
                notify(!smartInkOn ? '✦ Đã bật Smart Ink' : 'Đã tắt Smart Ink');
              }}
              style={{ gap: 4, padding: '0 8px' }}
            >
              <span>✦</span>
              <span>Smart Ink</span>
            </button>
            <button
              type="button"
              className={`studio-btn ${activeLayer === 'clean' ? 'active-soft' : ''}`}
              title="Đang viết trên lớp Trình bày"
              onClick={() => setActiveLayer('clean')}
            >
              Chính
            </button>
            <button
              type="button"
              className={`studio-btn ${activeLayer === 'draft' ? 'active-soft' : ''}`}
              title="Đang viết trên lớp Nháp (có thể ẩn khi xuất)"
              onClick={() => setActiveLayer('draft')}
            >
              Nháp
            </button>
            <button
              type="button"
              className={`studio-btn studio-icon-btn ${hideDraft ? 'active' : ''}`}
              title={hideDraft ? 'Hiện lớp Nháp' : 'Ẩn lớp Nháp'}
              aria-label="Ẩn/Hiện lớp Nháp"
              onClick={() => setHideDraft((v) => !v)}
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">{hideDraft ? <><path d="M9.88 9.88a3 3 0 1 0 4.24 4.24"/><path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68"/><path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61"/><line x1="2" x2="22" y1="2" y2="22"/></> : <><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></>}</svg>
            </button>
            <span className="studio-divider" />
            {(tool === 'highlighter' ? HIGHLIGHT_SWATCHES : INK_SWATCHES).map((sw) => (
              <button
                key={sw}
                type="button"
                className={`studio-swatch ${color === sw ? 'active' : ''}`}
                style={{ backgroundColor: sw, borderColor: sw === '#f8fafc' ? '#cbd5e1' : undefined }}
                onClick={() => setColor(sw)}
                aria-label={`Màu ${sw}`}
              />
            ))}
            <input
              type="range"
              className="studio-size-slider"
              min={2}
              max={16}
              value={strokeSize}
              onChange={(e) => setStrokeSize(Number(e.target.value))}
              title={`Cỡ nét: ${strokeSize}px`}
            />
            <span className="studio-divider" />
          </>
        )}

        {modeTab === 'diagram' && (
          <>
            {(
              [
                ['rect', 'Hình chữ nhật'],
                ['ellipse', 'Elip'],
                ['diamond', 'Hình thoi'],
                ['node', 'Đỉnh đồ thị'],
                ['arrow', 'Mũi tên bám mép'],
                ['line', 'Đoạn nối'],
              ] as [DiagramKind, string][]
            ).map(([k, lbl]) => (
              <button
                key={k}
                type="button"
                className={`studio-btn ${tool === k ? 'active' : ''}`}
                onClick={() => setTool(k)}
              >
                {lbl}
              </button>
            ))}
            <span className="studio-divider" />
          </>
        )}

        {modeTab === 'geo' && (
          <>
            {(
              [
                {
                  id: 'pts',
                  label: 'Điểm',
                  icon: 'M12 12m-3 0a3 3 0 1 0 6 0a3 3 0 1 0-6 0',
                  items: [
                    ['geo-point', 'Điểm tự do', 'M12 12m-3 0a3 3 0 1 0 6 0a3 3 0 1 0-6 0'],
                    ['geo-midpoint', 'Trung điểm', 'M4 12h16M12 12m-2.5 0a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0-5 0'],
                    ['geo-intersect', 'Giao điểm', 'M4 20 20 4M4 4l16 16'],
                  ],
                },
                {
                  id: 'lines',
                  label: 'Đường thẳng',
                  icon: 'M4 20 20 4',
                  items: [
                    ['geo-segment', 'Đoạn thẳng', 'M6 18L18 6M5 19m-2 0a2 2 0 1 0 4 0a2 2 0 1 0-4 0M19 5m-2 0a2 2 0 1 0 4 0a2 2 0 1 0-4 0'],
                    ['geo-line', 'Đường thẳng', 'M2 22L22 2M8.5 15.5m-1.8 0a1.8 1.8 0 1 0 3.6 0a1.8 1.8 0 1 0-3.6 0M15.5 8.5m-1.8 0a1.8 1.8 0 1 0 3.6 0a1.8 1.8 0 1 0-3.6 0'],
                    ['geo-ray', 'Tia', 'M5 19L22 2M5 19m-2 0a2 2 0 1 0 4 0a2 2 0 1 0-4 0M13.5 10.5m-1.7 0a1.7 1.7 0 1 0 3.4 0a1.7 1.7 0 1 0-3.4 0'],
                    ['geo-perp', 'Vuông góc', 'M12 3v18M4 18h16M12 14h4v4'],
                    ['geo-parallel', 'Song song', 'M4 17 18 3M6 21 20 7'],
                    ['geo-bisector', 'Trung trực', 'M4 18h16M12 3v15'],
                  ],
                },
                {
                  id: 'circles',
                  label: 'Đường tròn',
                  icon: 'M12 12m-8 0a8 8 0 1 0 16 0a8 8 0 1 0-16 0',
                  items: [
                    ['geo-circle', 'Tâm & điểm', 'M12 12m-8 0a8 8 0 1 0 16 0a8 8 0 1 0-16 0'],
                    ['geo-circumcircle', 'Ngoại tiếp (O)', 'M12 12m-9 0a9 9 0 1 0 18 0a9 9 0 1 0-18 0M12 4l7 13H5z'],
                    ['geo-incircle', 'Nội tiếp (I)', 'M12 3l9 16H3zM12 14m-4 0a4 4 0 1 0 8 0a4 4 0 1 0-8 0'],
                    ['geo-ninepoint', '9 điểm Euler', 'M12 12m-7 0a7 7 0 1 0 14 0a7 7 0 1 0-14 0M12 5m-1.3 0a1.3 1.3 0 1 0 2.6 0a1.3 1.3 0 1 0-2.6 0M6 15.5m-1.3 0a1.3 1.3 0 1 0 2.6 0a1.3 1.3 0 1 0-2.6 0M18 15.5m-1.3 0a1.3 1.3 0 1 0 2.6 0a1.3 1.3 0 1 0-2.6 0'],
                    ['geo-radicalaxis', 'Trục đẳng phương', 'M7.5 12m-4.8 0a4.8 4.8 0 1 0 9.6 0a4.8 4.8 0 1 0-9.6 0M16.5 12m-4.8 0a4.8 4.8 0 1 0 9.6 0a4.8 4.8 0 1 0-9.6 0M12 2.5v19'],
                    ['geo-invert', 'Nghịch đảo điểm', 'M10 12m-5.5 0a5.5 5.5 0 1 0 11 0a5.5 5.5 0 1 0-11 0M10 12h11.5M13.5 12m-1.2 0a1.2 1.2 0 1 0 2.4 0a1.2 1.2 0 1 0-2.4 0M19.5 12m-1.2 0a1.2 1.2 0 1 0 2.4 0a1.2 1.2 0 1 0-2.4 0'],
                    ['geo-tangent', 'Hai tiếp tuyến', 'M15 12m-6 0a6 6 0 1 0 12 0a6 6 0 1 0-12 0M3 12l12-7M3 12l12 7'],
                    ['geo-polar', 'Cực & Đối cực', 'M12 12m-6 0a6 6 0 1 0 12 0a6 6 0 1 0-12 0M3 6l18 12M19 6m-1.5 0a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0-3 0'],
                    ['geo-measure-len', 'Đo độ dài', 'M4 16L16 4M7 13l2 2M10 10l2 2M13 7l2 2'],
                    ['geo-measure-angle', 'Đo góc', 'M4 19h16M4 19L16 5M11 19a7 7 0 0 0-2.2-5.1'],
                  ],
                },
                {
                  id: 'centers',
                  label: 'Tâm tam giác',
                  icon: 'M12 3l9 16H3z',
                  items: [
                    ['geo-orthocenter', 'Trực tâm H', 'M12 3l9 16H3zM12 3v16'],
                    ['geo-centroid', 'Trọng tâm G', 'M12 3l9 16H3zM12 13m-2 0a2 2 0 1 0 4 0a2 2 0 1 0-4 0'],
                    ['geo-lemoine', 'Điểm Lemoine K', 'M12 3l9 16H3zM12 11l3 6H9z'],
                    ['geo-ninepointcenter', 'Tâm 9 điểm N', 'M12 12m-6 0a6 6 0 1 0 12 0a6 6 0 1 0-12 0M12 12m-1.5 0a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0-3 0'],
                    ['geo-kosnita', 'Điểm Kosnita', 'M12 4l7 14H5zM12 13m-2 0a2 2 0 1 0 4 0a2 2 0 1 0-4 0'],
                    ['geo-feuerbach', 'Điểm Feuerbach', 'M12 12m-7 0a7 7 0 1 0 14 0a7 7 0 1 0-14 0M12 15m-3 0a3 3 0 1 0 6 0a3 3 0 1 0-6 0'],
                    ['geo-excircle', 'Đường tròn bàng tiếp', 'M4 18l8-13 8 13M12 14m-4.5 0a4.5 4.5 0 1 0 9 0a4.5 4.5 0 1 0-9 0'],
                    ['geo-mixtilinear', 'Mixtilinear', 'M12 12m-8 0a8 8 0 1 0 16 0a8 8 0 1 0-16 0M12 15m-4 0a4 4 0 1 0 8 0a4 4 0 1 0-8 0'],
                    ['geo-pedal', 'Đường tròn Pedal', 'M12 12m-6 0a6 6 0 1 0 12 0a6 6 0 1 0-12 0M6 12h12M12 6v12'],
                    ['geo-simson', 'Đường Simson', 'M4 18L20 6M8 15m-1.5 0a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0-3 0M16 9m-1.5 0a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0-3 0'],
                    ['geo-steiner', 'Đường Steiner', 'M3 16L21 8M12 4v16'],
                    ['geo-antisteiner', 'Điểm Anti-Steiner', 'M12 12m-7 0a7 7 0 1 0 14 0a7 7 0 1 0-14 0M12 5m-2 0a2 2 0 1 0 4 0a2 2 0 1 0-4 0'],
                    ['geo-eulerline', 'Đường Euler', 'M3 21 21 3M7 17m-1.4 0a1.4 1.4 0 1 0 2.8 0a1.4 1.4 0 1 0-2.8 0M12 12m-1.4 0a1.4 1.4 0 1 0 2.8 0a1.4 1.4 0 1 0-2.8 0M17 7m-1.4 0a1.4 1.4 0 1 0 2.8 0a1.4 1.4 0 1 0-2.8 0'],
                  ],
                },
              ] as { id: string; label: string; icon: string; items: [GeoTool, string, string][] }[]
            ).map((grp) => {
              const activeItem = grp.items.find(([gt]) => gt === tool);
              const isOpen = openGeoGroup === grp.id;
              return (
                <div key={grp.id} className="studio-geo-dd">
                  <button
                    type="button"
                    className={`studio-btn ${activeItem ? 'active' : ''}`}
                    style={{ gap: 5 }}
                    onClick={() => setOpenGeoGroup(isOpen ? null : grp.id)}
                  >
                    <Icon d={activeItem ? activeItem[2] : grp.icon} size={14} />
                    <span>{activeItem ? activeItem[1] : grp.label}</span>
                    <span style={{ opacity: 0.7, fontSize: '0.7rem', marginLeft: 2 }}>▾</span>
                  </button>
                  {isOpen && (
                    <div className="studio-geo-dd-menu" role="menu">
                      {grp.items.map(([gt, lbl, ic]) => (
                        <button
                          key={gt + lbl}
                          type="button"
                          role="menuitem"
                          className={`studio-geo-dd-item ${tool === gt ? 'active' : ''}`}
                          style={{ justifyContent: 'flex-start', gap: 8 }}
                          onClick={() => {
                            setTool(gt);
                            setGeoPendingIds([]);
                            setOpenGeoGroup(null);
                          }}
                        >
                          <Icon d={ic} size={14} />
                          <span>{lbl}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
            <span className="studio-divider" />
            <button
              type="button"
              className="studio-btn studio-icon-btn"
              title="Xóa toàn bộ hình học"
              aria-label="Xóa toàn bộ hình học"
              onClick={() => {
                setOpenGeoGroup(null);
                commitScene((prev) => ({ ...prev, geoObjects: [] }));
                setGeoPendingIds([]);
              }}
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>
            </button>
            <button
              type="button"
              className="studio-btn active-soft"
              title="Dựng nhanh tam giác Olympic (O) + H để kéo thử 60fps"
              onClick={() => {
                setOpenGeoGroup(null);
                insertOlympiadTriangle();
              }}
            >
              ✦ Mẫu ΔABC
            </button>
          </>
        )}

        {modeTab === 'math' && (
          <>
            <button
              type="button"
              className={`studio-btn ${tool === 'math' ? 'active' : ''}`}
              onClick={() => setTool('math')}
            >
              + Khối LaTeX
            </button>
            <button
              type="button"
              className={`studio-btn ${tool === 'theorem' ? 'active' : ''}`}
              onClick={() => setTool('theorem')}
            >
              + Hộp Định lý
            </button>
            {(['problem', 'lemma', 'theorem', 'solution'] as TheoremKind[]).map((tk) => (
              <button
                key={tk}
                type="button"
                className="studio-btn"
                onClick={() => {
                  const id = uid('math');
                  commitScene((prev) => ({
                    ...prev,
                    mathBlocks: [
                      ...prev.mathBlocks,
                      {
                        id,
                        x: 110,
                        y: 110 + prev.mathBlocks.length * 36,
                        width: 340,
                        latex: '',
                        fontSize: 18,
                        color,
                        boxKind: tk,
                      },
                    ],
                  }));
                  setSelectedMathId(id);
                }}
              >
                {tk === 'problem' ? 'Bài toán' : tk === 'lemma' ? 'Bổ đề' : tk === 'theorem' ? 'Định lý' : 'Lời giải'}
              </button>
            ))}
            <span className="studio-divider" />
            {OLYMPIAD_SNIPPETS.map((sn) => (
              <button
                key={sn.label}
                type="button"
                className="studio-btn"
                onClick={() => insertSnippet(sn.insert)}
              >
                {sn.label}
              </button>
            ))}
          </>
        )}
      </div>

      {/* 3. MAIN VIEWPORT: OPTIONAL SPLIT VIEW + DUAL CANVAS + LAYER 4 MATH OVERLAY */}
      <div
        ref={stageRef}
        className={`studio-stage tool-${tool}`}
        onWheel={handleWheel}
        onDragOver={(e) => {
          if (e.dataTransfer.types.includes('text/smp-tab-id')) {
            e.preventDefault();
            const rect = stageRef.current?.getBoundingClientRect();
            if (rect && e.clientX - rect.left < rect.width * 0.45) {
              setSnapPreviewSide('left');
            } else {
              setSnapPreviewSide(null);
            }
          }
        }}
        onDragLeave={() => setSnapPreviewSide(null)}
        onDrop={async (e) => {
          const tabId = e.dataTransfer.getData('text/smp-tab-id');
          setSnapPreviewSide(null);
          if (!tabId) return;
          e.preventDefault();
          const rect = stageRef.current?.getBoundingClientRect();
          const isLeft = rect ? e.clientX - rect.left < rect.width * 0.5 : true;
          const loaded = await loadDocument(tabId);
          if (!loaded) return;
          if (isLeft) {
            const imgs = (loaded.pages || []).map((p) => p.bgImageDataUrl).filter(Boolean) as string[];
            setSplitDocId(tabId);
            setSplitDocPages(imgs);
            setSplitDocBg(loaded.bgImageDataUrl || imgs[0] || null);
            setSplitView(true);
            window.setTimeout(() => window.dispatchEvent(new Event('resize')), 40);
            notify('Đã ghim tab sang bên trái!', 'success');
          } else {
            invalidateStrokeCache();
            historyRef.current.clear();
            setDoc(loaded);
            notify('Đã mở tab ở khung bên phải!', 'success');
          }
        }}
        style={splitView ? { display: 'grid', gridTemplateColumns: `${splitRatio}% 6px 1fr` } : undefined}
      >
        {snapPreviewSide === 'left' && (
          <div style={{ position: 'absolute', left: 8, top: 8, bottom: 8, width: 'calc(42% - 12px)', borderRadius: 12, background: 'rgba(14, 165, 233, 0.16)', border: '2px dashed #009eb3', zIndex: 90, pointerEvents: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'JetBrains Mono, monospace', fontSize: '0.82rem', color: '#009eb3', fontWeight: 600 }}>
            Thả để chia đôi bên trái
          </div>
        )}
        {(() => {
          const QUICK_FAB_OPTIONS: { t: StudioTool; label: string; icon: string; mode?: 'ink' | 'diagram' | 'geo' | 'math' }[] = [
            { t: 'eraser', label: 'Tẩy', icon: 'm7 21-4.3-4.3c-1-1-1-2.5 0-3.4l9.6-9.6c1-1 2.5-1 3.4 0l5.6 5.6c1 1 1 2.5 0 3.4L13 21M22 21H7M5 11l9 9', mode: 'ink' },
            { t: 'select', label: 'Bàn tay', icon: 'M18 11V6a2 2 0 0 0-2-2 2 2 0 0 0-2 2M14 10V4a2 2 0 0 0-2-2 2 2 0 0 0-2 2v2M10 10.5V6a2 2 0 0 0-2-2 2 2 0 0 0-2 2v8M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15' },
            { t: 'fountain', label: 'Bút máy', icon: 'M12 19l7-7 3 3-7 7-3-3zM18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5zM2 2l7.586 7.586', mode: 'ink' },
            { t: 'pencil', label: 'Bút chì', icon: 'M17 3a2.83 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z', mode: 'ink' },
            { t: 'highlighter', label: 'Bút nhớ', icon: 'm9 11-6 6v3h9l3-3M22 12l-4.6 4.6a2 2 0 0 1-2.8 0l-5.2-5.2a2 2 0 0 1 0-2.8L14 4', mode: 'ink' },
            { t: 'lasso', label: 'Chọn vùng', icon: 'M7 22a5 5 0 0 1-2-4M3.3 14A6.8 6.8 0 0 1 2 10c0-4.4 4.5-8 10-8s10 3.6 10 8-4.5 8-10 8a12 12 0 0 1-5-1', mode: 'ink' },
            { t: 'geo-point', label: 'Điểm', icon: 'M12 12m-3 0a3 3 0 1 0 6 0a3 3 0 1 0-6 0', mode: 'geo' },
            { t: 'geo-segment', label: 'Đoạn thẳng', icon: 'M6 18L18 6M5 19m-2 0a2 2 0 1 0 4 0a2 2 0 1 0-4 0M19 5m-2 0a2 2 0 1 0 4 0a2 2 0 1 0-4 0', mode: 'geo' },
            { t: 'geo-line', label: 'Đường thẳng', icon: 'M2 22L22 2', mode: 'geo' },
            { t: 'geo-circle', label: 'Đường tròn', icon: 'M12 12m-8 0a8 8 0 1 0 16 0a8 8 0 1 0-16 0', mode: 'geo' },
            { t: 'latex', label: 'LaTeX', icon: 'M4 7V4h16v3M9 20h6M12 4v16', mode: 'math' },
          ];
          const curFabOpt = QUICK_FAB_OPTIONS.find((o) => o.t === quickFabTool) || QUICK_FAB_OPTIONS[0];
          const isFabActive = tool === quickFabTool;
          const geoSidebarOpen = modeTab === 'geo' && geoPanelOpen && !presentMode;
          const baseLeft = splitView ? undefined : (geoSidebarOpen ? 334 : 14);
          const posStyle: React.CSSProperties = quickEraserPos
            ? {
                left: geoSidebarOpen ? Math.max(334, quickEraserPos.x) : quickEraserPos.x,
                top: quickEraserPos.y,
                bottom: 'auto',
              }
            : {
                bottom: 72,
                left: splitView ? `calc(${splitRatio}% + 18px)` : baseLeft,
              };
          return (
            <div style={{ position: 'absolute', ...posStyle, zIndex: 85, transition: quickEraserDragRef.current?.moved ? 'none' : 'left 0.22s cubic-bezier(0.22, 1, 0.36, 1)' }}>
              {quickFabMenuOpen && (() => {
                const openDown = quickEraserPos ? quickEraserPos.y < 260 : false;
                const alignRight = quickEraserPos ? quickEraserPos.x > (window.innerWidth - 270) : false;
                return (
                <div
                  className="studio-popover"
                  onClick={(e) => e.stopPropagation()}
                  onPointerDown={(e) => e.stopPropagation()}
                  style={{
                    position: 'absolute',
                    ...(openDown ? { top: 50, bottom: 'auto' } : { bottom: 50, top: 'auto' }),
                    ...(alignRight ? { right: 0, left: 'auto' } : { left: 0, right: 'auto' }),
                    width: 248,
                    maxHeight: 'min(320px, 65vh)',
                    overflowY: 'auto',
                    padding: '8px',
                    borderRadius: 14,
                    display: 'grid',
                    gridTemplateColumns: '1fr 1fr',
                    gap: 4,
                    zIndex: 95,
                  }}
                >
                  {QUICK_FAB_OPTIONS.map((opt) => (
                    <button
                      key={opt.t}
                      type="button"
                      className={`studio-geo-dd-item ${quickFabTool === opt.t ? 'active' : ''}`}
                      style={{ justifyContent: 'flex-start', gap: 6, padding: '6px 8px', fontSize: '0.73rem', borderRadius: 8, whiteSpace: 'nowrap' }}
                      onClick={() => {
                        setQuickFabTool(opt.t);
                        try { localStorage.setItem('smp_studio_quick_fab_tool', opt.t); } catch {}
                        if (opt.mode) setModeTab(opt.mode);
                        setTool(opt.t);
                        setQuickFabMenuOpen(false);
                        notify(`Đã gắn nút nhanh: ${opt.label}`, 'info');
                      }}
                    >
                      <Icon d={opt.icon} size={13} />
                      <span>{opt.label}</span>
                    </button>
                  ))}
                </div>
                );
              })()}
              <button
                type="button"
                className={`studio-quick-pan-btn${isFabActive ? ' is-active' : ''}`}
                title={`${curFabOpt.label} nhanh · Bấm đúp để đổi công cụ · Kéo để di chuyển`}
                aria-label={curFabOpt.label}
                onDoubleClick={(e) => {
                  e.stopPropagation();
                  setQuickFabMenuOpen((v) => !v);
                }}
                onPointerDown={(e) => {
                  e.stopPropagation();
                  e.currentTarget.setPointerCapture(e.pointerId);
                  const wrapEl = e.currentTarget.parentElement;
                  const btnRect = wrapEl?.getBoundingClientRect();
                  const parentRect = wrapEl?.offsetParent?.getBoundingClientRect();
                  const origX = btnRect && parentRect ? btnRect.left - parentRect.left : 14;
                  const origY = btnRect && parentRect ? btnRect.top - parentRect.top : 100;
                  quickEraserDragRef.current = { startX: e.clientX, startY: e.clientY, origX, origY, moved: false };
                }}
                onPointerMove={(e) => {
                  const st = quickEraserDragRef.current;
                  if (!st) return;
                  const dx = e.clientX - st.startX;
                  const dy = e.clientY - st.startY;
                  if (!st.moved && Math.hypot(dx, dy) > 6) {
                    st.moved = true;
                    setQuickFabMenuOpen(false);
                  }
                  if (st.moved) {
                    const parentRect = e.currentTarget.parentElement?.offsetParent?.getBoundingClientRect();
                    const maxW = parentRect ? parentRect.width - 48 : window.innerWidth - 48;
                    const maxH = parentRect ? parentRect.height - 48 : window.innerHeight - 48;
                    const nx = Math.max(8, Math.min(maxW, st.origX + dx));
                    const ny = Math.max(8, Math.min(maxH, st.origY + dy));
                    setQuickEraserPos({ x: nx, y: ny });
                  }
                }}
                onPointerUp={(e) => {
                  const st = quickEraserDragRef.current;
                  quickEraserDragRef.current = null;
                  if (!st || st.moved) return;
                  if (isFabActive) {
                    setTool(prevToolBeforePanRef.current || 'select');
                  } else {
                    prevToolBeforePanRef.current = tool;
                    if (curFabOpt.mode) setModeTab(curFabOpt.mode);
                    setTool(quickFabTool);
                    setGeoPendingIds([]);
                    setDiFlyout(null);
                    setShowDiPillars(false);
                    setSelectedGeoIds([]);
                    setActiveRefLineIds([]);
                  }
                }}
                style={{
                  width: 42,
                  height: 42,
                  borderRadius: 999,
                  border: isFabActive ? '1px solid var(--studio-accent, #009eb3)' : '1px solid var(--studio-specular, rgba(255,255,255,0.45))',
                  background: isFabActive ? 'var(--studio-accent, #009eb3)' : 'var(--studio-surface, rgba(255,255,255,0.72))',
                  color: isFabActive ? '#ffffff' : 'var(--studio-text, #0f172a)',
                  backdropFilter: 'blur(8px)',
                  WebkitBackdropFilter: 'blur(8px)',
                  boxShadow: '0 6px 20px rgba(15,23,42,0.14)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'grab',
                  touchAction: 'none',
                  transition: 'transform 0.2s cubic-bezier(0.22, 1, 0.36, 1), background 0.18s ease, color 0.18s ease',
                }}
              >
                <Icon d={curFabOpt.icon} size={18} />
              </button>
            </div>
          );
        })()}
        {splitView && (
          <>
          <div style={{ height: '100%', overflowY: 'auto', background: darkUi ? '#131b26' : '#f1f5f9', padding: '6px 10px 10px', zIndex: 10, display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, position: 'sticky', top: 0, background: darkUi ? '#131b26' : '#f1f5f9', padding: '2px 0 4px', zIndex: 2 }}>
              <div className="smp-traffic-group" aria-label="Điều khiển cửa sổ chia đôi">
                <button
                  type="button"
                  className="smp-traffic-dot close"
                  title="Đóng chia đôi (về chế độ thường)"
                  aria-label="Đóng chia đôi"
                  onClick={() => { setSplitView(false); window.setTimeout(() => window.dispatchEvent(new Event('resize')), 40); }}
                >
                  <svg width="8" height="8" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round"><path d="M18 6 6 18M6 6l12 12" /></svg>
                </button>
                <button
                  type="button"
                  className={`smp-traffic-dot web ${splitMode === 'article' ? 'is-on' : ''}`}
                  title={splitMode === 'article' ? 'Chuyển về PDF / Tài liệu' : 'Mở bài viết trên web SMP'}
                  aria-label="Chuyển PDF / Web SMP"
                  onClick={() => setSplitMode((m) => (m === 'article' ? 'pdf' : 'article'))}
                >
                  <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round"><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3a13 13 0 0 1 0 18M12 3a13 13 0 0 0 0 18" /></svg>
                </button>
                <button
                  type="button"
                  className="smp-traffic-dot swap"
                  title="Đổi nhanh chế độ PDF / Web SMP"
                  aria-label="Mở rộng / Đổi chế độ"
                  onClick={() => setSplitRatio((r) => (r < 48 ? 50 : 38))}
                >
                  <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round"><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7" /></svg>
                </button>
              </div>
              <span style={{ fontSize: '0.7rem', fontWeight: 600, opacity: 0.65, fontFamily: 'JetBrains Mono, monospace', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {splitMode === 'article' ? 'Web SMP' : 'Tài liệu / PDF'}
              </span>
            </div>
            {splitMode === 'article' ? (
              <>
                <input
                  type="url"
                  value={splitArticleUrl}
                  onChange={(e) => setSplitArticleUrl(e.target.value)}
                  placeholder="Dán link bài viết https://smp-math.com/..."
                  style={{ width: '100%', height: 32, borderRadius: 8, border: '1px solid rgba(15,23,42,0.22)', background: '#ffffff', color: '#0f172a', padding: '0 10px', fontSize: '0.78rem', fontWeight: 500 }}
                />
                <iframe
                  src={(() => {
                    const raw = (splitArticleUrl || '').trim();
                    if (!raw) return 'about:blank';
                    if (raw.startsWith('/') && !raw.startsWith('//')) return raw;
                    try {
                      const u = new URL(raw);
                      if (u.protocol === 'https:') return u.toString();
                      if (u.protocol === 'http:' && (u.hostname === 'localhost' || u.hostname === '127.0.0.1')) return u.toString();
                    } catch {}
                    return 'about:blank';
                  })()}
                  referrerPolicy="no-referrer"
                  title="SMP Split-Study Reader"
                  style={{ flex: 1, width: '100%', minHeight: 420, border: '1px solid var(--studio-line, rgba(128,128,128,0.2))', borderRadius: 8, background: '#fff', cursor: 'auto' }}
                  onLoad={(e) => {
                    try {
                      const docIframe = e.currentTarget.contentDocument;
                      if (!docIframe || docIframe.getElementById('smp-split-cursor-fix')) return;
                      const st = docIframe.createElement('style');
                      st.id = 'smp-split-cursor-fix';
                      st.textContent = `
                        html, body, *, *::before, *::after { cursor: auto !important; }
                        a, button, [role="button"], summary, select, label { cursor: pointer !important; }
                        input, textarea, [contenteditable="true"] { cursor: text !important; }
                        .custom-cursor, #custom-cursor, .cursor-dot, .cursor-outline { display: none !important; opacity: 0 !important; }
                      `;
                      docIframe.head?.appendChild(st);
                    } catch {
                      // cross-origin iframe
                    }
                  }}
                />
              </>
            ) : (
              <>
                <select
                  value={splitDocId || doc.id}
                  onChange={async (e) => {
                    const id = e.target.value;
                    setSplitDocId(id);
                    const loaded = await loadDocument(id);
                    const imgs = (loaded?.pages || []).map((p) => p.bgImageDataUrl).filter(Boolean) as string[];
                    setSplitDocPages(imgs);
                    setSplitDocBg(loaded?.bgImageDataUrl || imgs[0] || null);
                  }}
                  style={{
                    width: '100%',
                    height: 32,
                    borderRadius: 10,
                    border: '1px solid rgba(15, 23, 42, 0.16)',
                    background: '#ffffff',
                    color: '#0f172a',
                    fontSize: '0.76rem',
                    fontWeight: 500,
                    fontFamily: 'JetBrains Mono, monospace',
                    padding: '0 10px',
                    outline: 'none',
                  }}
                >
                  {notebooks.map((nb) => (
                    <option key={nb.id} value={nb.id} style={{ color: '#0f172a', background: '#ffffff' }}>{nb.title}</option>
                  ))}
                </select>
                {(splitDocPages.length > 0 ? splitDocPages : (splitDocBg || (!splitDocId && doc.bgImageDataUrl) ? [splitDocBg || doc.bgImageDataUrl!] : [])).length > 0 ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    {(splitDocPages.length > 0 ? splitDocPages : [splitDocBg || doc.bgImageDataUrl!]).map((src, idx) => (
                      <img key={idx} src={src} alt={`Trang ${idx + 1}`} style={{ width: '100%', borderRadius: 6, boxShadow: '0 2px 10px rgba(0,0,0,0.1)', background: '#fff' }} />
                    ))}
                  </div>
                ) : (
                  <div style={{ fontSize: '0.78rem', opacity: 0.6, padding: 16, textAlign: 'center' }}>
                    Chọn 1 sổ PDF ở menu phía trên để cuộn liên tục đề bài bên trái.
                  </div>
                )}
              </>
            )}
          </div>
          <div
            title="Kéo để chỉnh tỉ lệ chia đôi"
            style={{ cursor: 'col-resize', background: 'rgba(128,128,128,0.2)', height: '100%', zIndex: 20 }}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              const rect = stageRef.current?.getBoundingClientRect();
              if (!rect) return;
              const onMove = (ev: PointerEvent) => {
                const pct = ((ev.clientX - rect.left) / rect.width) * 100;
                setSplitRatio(Math.max(25, Math.min(72, pct)));
              };
              const onUp = () => {
                window.removeEventListener('pointermove', onMove);
                window.removeEventListener('pointerup', onUp);
                window.dispatchEvent(new Event('resize'));
              };
              window.addEventListener('pointermove', onMove);
              window.addEventListener('pointerup', onUp);
            }}
          />
          </>
        )}
        {/* Right Interactive Canvas Pane (strictly contained in grid column 3!) */}
        <div style={{ position: 'relative', width: '100%', height: '100%', overflow: 'hidden' }}>
        {/* Static Scene Canvas (Layer 0–3) */}
        <canvas ref={staticCanvasRef} className="studio-canvas" />

        {/* Active 120Hz Stroke & Rubber-Band Canvas */}
        <canvas
          ref={activeCanvasRef}
          className="studio-canvas studio-canvas-active"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onContextMenu={(e) => e.preventDefault()}
          onDoubleClick={(e) => {
            const worldPt = screenToWorld(e.clientX, e.clientY);

            const curLabelOffsets = new Map<string, { dx: number; dy: number }>();
            for (const o of doc.geoObjects) {
              if ('labelDx' in o || 'labelDy' in o) {
                curLabelOffsets.set(o.id, { dx: o.labelDx ?? 8, dy: o.labelDy ?? -6 });
              }
            }
            const targetId =
              hitTestGeoLabel(worldPt, evaluatedGeo, 22 / camera.zoom, curLabelOffsets) ||
              hitTestGeoPoint(worldPt, evaluatedGeo, 18 / camera.zoom);
            if (!targetId) return;
            const g = evaluatedGeo.get(targetId);
            if (!g || g.kind !== 'point') return;
            setTool('select');
            setSelectedGeoIds([targetId]);
            setGeoBarSub('label');
          }}
        />

        {/* Layer 4: World-Synced MathLive & Theorem Blocks */}
        <div
          className="studio-world-overlay"
          style={{
            transform: `translate3d(${camera.x}px, ${camera.y}px, 0) scale(${camera.zoom})`,
          }}
        >
          {doc.mathBlocks.map((block) => (
            <MathBlockCard
              key={block.id}
              block={block}
              selected={block.id === selectedMathId}
              onSelect={() => setSelectedMathId(block.id)}
              onChange={(patch) =>
                setDoc((prev) => ({
                  ...prev,
                  mathBlocks: prev.mathBlocks.map((m) => (m.id === block.id ? { ...m, ...patch } : m)),
                }))
              }
              onDone={() => {
                setSelectedMathId(null);
                setTool('select');
              }}
              onDelete={() => {
                commitScene((prev) => ({
                  ...prev,
                  mathBlocks: prev.mathBlocks.filter((m) => m.id !== block.id),
                }));
                setSelectedMathId(null);
              }}
              onDragStart={(e) => startMathDrag(block.id, e)}
            />
          ))}
        </div>

        {/* macOS Frosted Lasso Bar (Color · Thickness | Duplicate · More ⋯ | Delete) */}
        {(lassoStrokeIds.length > 0 || selectedGeoIds.length > 0 || lassoDiagramIds.length > 0 || lassoMathIds.length > 0) && lassoPillPos && (() => {
          const viewW = shellRef.current?.clientWidth || window.innerWidth;
          const viewH = shellRef.current?.clientHeight || window.innerHeight;
          const safeX = Math.max(135, Math.min(viewW - 135, lassoPillPos.x));
          const safeY = Math.max(112, Math.min(viewH - 18, lassoPillPos.y));
          const openLassoBelow = safeY < 220;
          const lassoPopoverPosStyle: React.CSSProperties = openLassoBelow
            ? { position: 'absolute', top: 'calc(100% + 8px)', left: '50%', transform: 'translateX(-50%)', zIndex: 5 }
            : { position: 'absolute', bottom: 'calc(100% + 8px)', left: '50%', transform: 'translateX(-50%)', zIndex: 5 };
          return (
          <div
            className="studio-geo-bar-wrap"
            style={{ left: safeX, top: safeY, transform: 'translate(-50%, -100%)' }}
            onClick={(e) => e.stopPropagation()}
            onPointerDown={(e) => e.stopPropagation()}
          >
            {lassoSub === 'color' && (
              <div className="studio-geo-bar-t2" style={{ ...lassoPopoverPosStyle, flexDirection: 'row', gap: 10, padding: '10px 12px', minWidth: 0, borderRadius: 16 }}>
                {['#1d2638', '#0891a8', '#d92d2d', '#16874a', '#eab308', '#7e22ce'].map((sw) => (
                  <button
                    key={sw}
                    type="button"
                    title="Đổi màu"
                    onClick={() => {
                      const strokeSet = new Set(lassoStrokeIds);
                      const geoSet = new Set(selectedGeoIds);
                      const diagSet = new Set(lassoDiagramIds);
                      setLassoColor(sw);
                      commitScene((prev) => ({
                        ...prev,
                        strokes: prev.strokes.map((s) => (strokeSet.has(s.id) ? { ...s, color: sw } : s)),
                        geoObjects: prev.geoObjects.map((g) => (geoSet.has(g.id) ? { ...g, color: sw } : g)),
                        diagrams: prev.diagrams.map((d) => (diagSet.has(d.id) ? { ...d, strokeColor: sw } : d)),
                      }));
                      setLassoSub(null);
                    }}
                    style={{
                      width: 28,
                      height: 28,
                      borderRadius: '50%',
                      background: sw,
                      border: lassoColor === sw ? '2px solid #009eb3' : '1px solid rgba(128,128,128,0.25)',
                      cursor: 'pointer',
                      padding: 0,
                    }}
                  />
                ))}
              </div>
            )}

            {lassoSub === 'size' && (
              <div className="studio-geo-bar-t2" style={{ ...lassoPopoverPosStyle, flexDirection: 'row', gap: 6, padding: '8px 10px', minWidth: 0, borderRadius: 14 }}>
                {[1.2, 1.8, 3, 4.8].map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    className="studio-geo-dd-item"
                    style={{ padding: '5px 10px', justifyContent: 'center' }}
                    onClick={() => {
                      const strokeSet = new Set(lassoStrokeIds);
                      const diagSet = new Set(lassoDiagramIds);
                      commitScene((prev) => ({
                        ...prev,
                        strokes: prev.strokes.map((s) => (strokeSet.has(s.id) ? { ...s, size: sz } : s)),
                        diagrams: prev.diagrams.map((d) => (diagSet.has(d.id) ? { ...d, strokeWidth: sz } : d)),
                      }));
                      setLassoSub(null);
                    }}
                  >
                    {sz}px
                  </button>
                ))}
              </div>
            )}

            {lassoSub === 'more' && (
              <div className="studio-geo-bar-t2" style={{ ...lassoPopoverPosStyle, minWidth: 190, borderRadius: 12, padding: 6 }}>
                <button
                  type="button"
                  className="studio-geo-dd-item"
                  onClick={() => {
                    const sSet = new Set(lassoStrokeIds);
                    const dSet = new Set(lassoDiagramIds);
                    const mSet = new Set(lassoMathIds);
                    const gSet = new Set(selectedGeoIds);
                    const selStrokes = doc.strokes.filter((s) => sSet.has(s.id));
                    const selDiagrams = doc.diagrams.filter((d) => dSet.has(d.id));
                    const selMath = doc.mathBlocks.filter((m) => mSet.has(m.id));
                    const selGeo = doc.geoObjects.filter((g) => gSet.has(g.id));
                    let previewDataUrl: string | undefined;
                    const src = staticCanvasRef.current;
                    if (src) {
                      let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
                      const addPt = (wx: number, wy: number) => {
                        if (wx < minX) minX = wx;
                        if (wy < minY) minY = wy;
                        if (wx > maxX) maxX = wx;
                        if (wy > maxY) maxY = wy;
                      };
                      selStrokes.forEach((s) => s.points.forEach((p) => addPt(p.x, p.y)));
                      selDiagrams.forEach((d) => { addPt(d.x, d.y); addPt(d.x + d.w, d.y + d.h); });
                      selGeo.forEach((g) => {
                        const ev = evaluatedGeo.get(g.id);
                        if (!ev) return;
                        if (ev.kind === 'point') addPt(ev.x, ev.y);
                        else if (ev.kind === 'segment') { addPt(ev.a.x, ev.a.y); addPt(ev.b.x, ev.b.y); }
                        else if (ev.kind === 'circle') { addPt(ev.cx - ev.r, ev.cy - ev.r); addPt(ev.cx + ev.r, ev.cy + ev.r); }
                      });
                      if (Number.isFinite(minX)) {
                        const dpr = src.width / (src.clientWidth || src.width);
                        const pad = 24;
                        const sx = Math.max(0, (minX * camera.zoom + camera.x - pad) * dpr);
                        const sy = Math.max(0, (minY * camera.zoom + camera.y - pad) * dpr);
                        const ex = Math.min(src.width, (maxX * camera.zoom + camera.x + pad) * dpr);
                        const ey = Math.min(src.height, (maxY * camera.zoom + camera.y + pad) * dpr);
                        const sw = Math.max(40, ex - sx);
                        const sh = Math.max(40, ey - sy);
                        const scale = Math.min(1, 640 / Math.max(sw, sh));
                        const out = document.createElement('canvas');
                        out.width = Math.round(sw * scale);
                        out.height = Math.round(sh * scale);
                        const octx = out.getContext('2d');
                        if (octx) {
                          octx.fillStyle = '#fffdf7';
                          octx.fillRect(0, 0, out.width, out.height);
                          octx.drawImage(src, sx, sy, sw, sh, 0, 0, out.width, out.height);
                          try { previewDataUrl = out.toDataURL('image/jpeg', 0.85); } catch {}
                        }
                      }
                    }
                    const title = `Bổ đề ${savedLemmas.length + 1}`;
                    persistLemmas([{ id: uid('lem'), title, createdAt: Date.now(), previewDataUrl, strokes: selStrokes, diagrams: selDiagrams, mathBlocks: selMath, geoObjects: selGeo }, ...savedLemmas].slice(0, 30));
                    setLassoSub(null);
                    notify(`Đã ghim "${title}" vào thư mục Bổ đề`, 'success');
                  }}
                >
                  Lưu vào Bổ đề
                </button>
                <button
                  type="button"
                  className="studio-geo-dd-item"
                  disabled={isOcrLoading}
                  onClick={() => {
                    setLassoSub(null);
                    handleLassoToLatex();
                  }}
                >
                  {isOcrLoading ? 'Đang quét LaTeX...' : '✦ Chuyển sang LaTeX'}
                </button>
              </div>
            )}

            <div className="studio-geo-bar-t1" style={{ height: 50, borderRadius: 18, padding: '0 6px', gap: 2 }}>
              <button
                type="button"
                className={`studio-geo-bar-btn ${lassoSub === 'color' ? 'on' : ''}`}
                title="Màu mực"
                style={{ width: 42, height: 42, borderRadius: 12 }}
                onClick={() => setLassoSub((s) => (s === 'color' ? null : 'color'))}
              >
                <span style={{ width: 19, height: 19, borderRadius: '50%', background: lassoColor, boxShadow: '0 0 0 2px #fff, 0 0 0 3px rgba(0,0,0,0.2)' }} />
              </button>
              <button
                type="button"
                className={`studio-geo-bar-btn ${lassoSub === 'size' ? 'on' : ''}`}
                title="Độ dày nét"
                style={{ width: 42, height: 42, borderRadius: 12 }}
                onClick={() => setLassoSub((s) => (s === 'size' ? null : 'size'))}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round">
                  <path d="M4 6h16" strokeWidth="1.2" />
                  <path d="M4 12h16" strokeWidth="2.4" />
                  <path d="M4 18h16" strokeWidth="4" />
                </svg>
              </button>
              <span style={{ width: 1, height: 20, background: 'rgba(128,128,128,0.2)', margin: '0 3px' }} />
              <button
                type="button"
                className="studio-geo-bar-btn"
                title="Nhân bản"
                style={{ width: 42, height: 42, borderRadius: 12 }}
                onClick={() => {
                  const idSet = new Set(lassoStrokeIds);
                  const newIds: string[] = [];
                  commitScene((prev) => {
                    const clones = prev.strokes
                      .filter((s) => idSet.has(s.id))
                      .map((s) => {
                        const nid = uid('ink');
                        newIds.push(nid);
                        return {
                          ...s,
                          id: nid,
                          points: s.points.map((p) => ({ ...p, x: p.x + 24, y: p.y + 24 })),
                          snapped: s.snapped
                            ? {
                                ...s.snapped,
                                cx: s.snapped.cx !== undefined ? s.snapped.cx + 24 : undefined,
                                cy: s.snapped.cy !== undefined ? s.snapped.cy + 24 : undefined,
                                points: s.snapped.points?.map((p) => ({ x: p.x + 24, y: p.y + 24 })),
                              }
                            : undefined,
                        };
                      });
                    return { ...prev, strokes: [...prev.strokes, ...clones] };
                  });
                  setLassoStrokeIds(newIds);
                  setLassoPillPos((pos) => (pos ? { x: pos.x + 24, y: pos.y + 24 } : pos));
                }}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="8" y="8" width="12" height="12" rx="3" />
                  <path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" />
                </svg>
              </button>
              <button
                type="button"
                className={`studio-geo-bar-btn ${lassoSub === 'more' ? 'on' : ''}`}
                title="Thêm"
                style={{ width: 42, height: 42, borderRadius: 12 }}
                onClick={() => setLassoSub((s) => (s === 'more' ? null : 'more'))}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round">
                  <path d="M5 12h.01M12 12h.01M19 12h.01" />
                </svg>
              </button>
              <span style={{ width: 1, height: 20, background: 'rgba(128,128,128,0.2)', margin: '0 3px' }} />
              <button
                type="button"
                className="studio-geo-bar-btn"
                title="Xóa"
                style={{ width: 42, height: 42, borderRadius: 12, color: '#dc2626' }}
                onClick={() => {
                  const strokeSet = new Set(lassoStrokeIds);
                  const geoSet = new Set(selectedGeoIds);
                  const diagSet = new Set(lassoDiagramIds);
                  const mathSet = new Set(lassoMathIds);
                  commitScene((prev) => ({
                    ...prev,
                    strokes: prev.strokes.filter((s) => !strokeSet.has(s.id)),
                    geoObjects: prev.geoObjects.filter((g) => !geoSet.has(g.id)),
                    diagrams: prev.diagrams.filter((d) => !diagSet.has(d.id)),
                    mathBlocks: prev.mathBlocks.filter((m) => !mathSet.has(m.id)),
                  }));
                  setLassoStrokeIds([]);
                  setSelectedGeoIds([]);
                  setLassoDiagramIds([]);
                  setLassoMathIds([]);
                  setLassoPillPos(null);
                  setLassoSub(null);
                }}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" />
                </svg>
              </button>
            </div>
          </div>
          );
        })()}
        </div>
      </div>

      {/* 2-Tier Smart Floating Geometry Action Bar (ONLY in select mode, never overlaps other tools) */}
      {selectedGeoIds.length > 0 && tool === 'select' && !lassoPillPos && !isDraggingGeo && (() => {
        const selId = selectedGeoIds[0];
        const g = evaluatedGeo.get(selId);
        const rawObj = doc.geoObjects.find((o) => o.id === selId) as (GeoObject & { label?: string; hideLabel?: boolean; dashed?: boolean; hidden?: boolean; color?: string }) | undefined;
        if (!g || !rawObj) return null;
        const isPoint = g.kind === 'point';
        const isCircle = g.kind === 'circle';
        const isLineLike = g.kind === 'segment' || g.kind === 'line' || g.kind === 'ray';
        const showLabel = isPoint && !rawObj.hideLabel;
        const rect = activeCanvasRef.current?.getBoundingClientRect();
        const shellRect = shellRef.current?.getBoundingClientRect();
        const offX = rect && shellRect ? rect.left - shellRect.left : 0;
        const offY = rect && shellRect ? rect.top - shellRect.top : 0;
        const viewW = shellRect?.width || 800;
        const viewH = shellRect?.height || 600;

        // Anchor: prefer click position (keeps bar near hand on long lines), fallback to geometry center
        let ax = geoBarAnchor?.x ?? 420;
        let ay = geoBarAnchor?.y ?? 240;
        if (!geoBarAnchor) {
          let wx = 420, wy = 240;
          if (g.kind === 'point') { wx = g.x; wy = g.y; }
          else if (g.kind === 'segment') { wx = (g.a.x + g.b.x) / 2; wy = (g.a.y + g.b.y) / 2; }
          else if (g.kind === 'line') { wx = g.p.x; wy = g.p.y; }
          else if (g.kind === 'ray') { wx = g.a.x + g.dx * 60; wy = g.a.y + g.dy * 60; }
          else if (g.kind === 'circle') { wx = g.cx; wy = g.cy - g.r; }
          ax = offX + wx * camera.zoom + camera.x;
          ay = offY + wy * camera.zoom + camera.y;
        }

        // placeBar: try top / bottom / right / left, pick spot overlapping fewest points/labels
        const barW = 240, barH = 46, gap = 16;
        const obstacles: { x: number; y: number; w: number; h: number }[] = [];
        for (const [, ev] of evaluatedGeo.entries()) {
          if (ev.kind === 'point') {
            const px = offX + ev.x * camera.zoom + camera.x;
            const py = offY + ev.y * camera.zoom + camera.y;
            obstacles.push({ x: px - 18, y: py - 24, w: 46, h: 36 });
          }
        }
        const spots = [
          [ax - barW / 2, ay - gap - barH],
          [ax - barW / 2, ay + gap],
          [ax + gap, ay - barH / 2],
          [ax - gap - barW, ay - barH / 2],
        ].map(([l, t]) => ({
          l: Math.max(10, Math.min(l, viewW - barW - 10)),
          t: Math.max(56, Math.min(t, viewH - barH - 12)),
        }));
        const hits = (s: { l: number; t: number }) =>
          obstacles.filter((o) => s.l < o.x + o.w && s.l + barW > o.x && s.t < o.y + o.h && s.t + barH > o.y).length;
        const bestSpot = spots.reduce((best, s) => (hits(s) < hits(best) ? s : best));
        const curColor = rawObj.color || '#111827';
        const spaceBelow = viewH - (bestSpot.t + barH);
        const spaceAbove = bestSpot.t - 56;
        const flipSubUp = spaceBelow < 310 && spaceAbove > spaceBelow;
        const subMaxH = Math.max(160, Math.round((flipSubUp ? spaceAbove : spaceBelow) - 16));

        return (
          <div
            className={`studio-geo-bar-wrap ${flipSubUp ? 'flip-up' : ''}`}
            style={{ left: bestSpot.l, top: bestSpot.t, '--geo-sub-max-h': `${subMaxH}px` } as React.CSSProperties}
            onClick={(e) => e.stopPropagation()}
            onPointerDown={(e) => e.stopPropagation()}
          >
            {/* Tier 1: Compact primary actions */}
            <div className="studio-geo-bar-t1">
              <button
                type="button"
                className={`studio-geo-bar-btn ${geoBarSub === 'color' ? 'on' : ''}`}
                title="Màu sắc"
                onClick={() => setGeoBarSub((s) => (s === 'color' ? null : 'color'))}
              >
                <span style={{ width: 16, height: 16, borderRadius: '50%', background: curColor, border: '2px solid rgba(255,255,255,0.85)', boxShadow: '0 0 0 1px rgba(15,23,42,0.22)' }} />
              </button>

              <button
                type="button"
                className={`studio-geo-bar-btn ${geoBarSub === 'stroke' ? 'on' : ''}`}
                title={isPoint ? 'Kiểu & cỡ điểm' : 'Kiểu nét, độ dày & độ đậm'}
                onClick={() => setGeoBarSub((s) => (s === 'stroke' ? null : 'stroke'))}
              >
                <Icon d={isPoint ? 'M12 12m-4 0a4 4 0 1 0 8 0a4 4 0 1 0-8 0' : 'M3 12h4M10 12h4M17 12h4'} size={16} />
              </button>

              {isLineLike && (
                <>
                  <button
                    type="button"
                    className="studio-geo-bar-btn"
                    title="Dựng đường vuông góc"
                    onClick={() => {
                      setModeTab('geo');
                      setTool('geo-perp');
                      setGeoPendingIds([selId]);
                      setSelectedGeoIds([]);
                      setGeoBarSub(null);
                      notify('Chọn 1 điểm để dựng đường vuông góc', 'info');
                    }}
                  >
                    <Icon d="M12 3v18M4 18h16M12 14h4v4" size={16} />
                  </button>
                  <button
                    type="button"
                    className="studio-geo-bar-btn"
                    title="Dựng đường song song"
                    onClick={() => {
                      setModeTab('geo');
                      setTool('geo-parallel');
                      setGeoPendingIds([selId]);
                      setSelectedGeoIds([]);
                      setGeoBarSub(null);
                      notify('Chọn 1 điểm để dựng đường song song', 'info');
                    }}
                  >
                    <Icon d="M4 17 18 3M6 21 20 7" size={16} />
                  </button>
                </>
              )}

              {isCircle && (
                <button
                  type="button"
                  className="studio-geo-bar-btn"
                  title="Lấy tâm đường tròn"
                  onClick={() => {
                    const lbl = nextPointLabel(doc.geoObjects);
                    commitScene((prev) => ({
                      ...prev,
                      geoObjects: [...prev.geoObjects, { id: uid('ctr'), kind: 'circleCenter', circleId: selId, label: lbl }],
                    }));
                    setGeoBarSub(null);
                    notify(`Đã lấy tâm đường tròn ${lbl}`, 'success');
                  }}
                >
                  <Icon d="M12 12m-9 0a9 9 0 1 0 18 0a9 9 0 1 0-18 0M12 12m-2 0a2 2 0 1 0 4 0a2 2 0 1 0-4 0" size={16} />
                </button>
              )}

              <button
                type="button"
                className={`studio-geo-bar-btn ${geoBarSub === 'more' ? 'on' : ''}`}
                title="Thêm tùy chọn"
                onClick={() => setGeoBarSub((s) => (s === 'more' ? null : 'more'))}
              >
                <Icon d="M5 12h.01M12 12h.01M19 12h.01" size={18} />
              </button>
            </div>

            {/* Tier 2: Sub-panels (only 1 open at a time) */}
            {geoBarSub === 'color' && (
              <div className="studio-geo-bar-t2" style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, minWidth: 0, padding: '8px 10px' }}>
                {['#111827', '#009eb3', '#dc2626', '#2563eb', '#16a34a', '#7c3aed'].map((sw) => (
                  <button
                    key={sw}
                    type="button"
                    onClick={() => {
                      const idSet = new Set(selectedGeoIds);
                      commitScene((prev) => ({
                        ...prev,
                        geoObjects: prev.geoObjects.map((o) => (idSet.has(o.id) ? ({ ...o, color: sw } as GeoObject) : o)),
                      }));
                      setGeoBarSub(null);
                    }}
                    style={{
                      width: 22,
                      height: 22,
                      borderRadius: '50%',
                      border: curColor === sw ? '2px solid #009eb3' : '1px solid rgba(128,128,128,0.28)',
                      background: sw,
                      cursor: 'pointer',
                      padding: 0,
                    }}
                  />
                ))}
              </div>
            )}

            {geoBarSub === 'stroke' && isPoint && (() => {
              const curSize = (rawObj as { pointSize?: number }).pointSize ?? 2.8;
              const curStyle = (rawObj as { pointStyle?: 'solid' | 'hollow' | 'cross' | 'plus' }).pointStyle || (rawObj.kind === 'freePoint' ? 'solid' : 'hollow');
              return (
                <div className="studio-geo-bar-t2" style={{ flexDirection: 'column', gap: 10, minWidth: 204, padding: '10px 12px' }}>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 6 }}>
                    {([
                      { id: 'solid', title: 'Điểm đặc', icon: 'M12 12m-5 0a5 5 0 1 0 10 0a5 5 0 1 0-10 0', fill: true },
                      { id: 'hollow', title: 'Điểm rỗng', icon: 'M12 12m-5 0a5 5 0 1 0 10 0a5 5 0 1 0-10 0', fill: false },
                      { id: 'cross', title: 'Dấu nhân (×)', icon: 'M7 7l10 10M17 7L7 17', fill: false },
                      { id: 'plus', title: 'Dấu cộng (+)', icon: 'M12 5v14M5 12h14', fill: false },
                    ] as const).map((st) => (
                      <button
                        key={st.id}
                        type="button"
                        title={st.title}
                        className={`studio-geo-dd-item ${curStyle === st.id ? 'active' : ''}`}
                        style={{ justifyContent: 'center', padding: '6px 0' }}
                        onClick={() => {
                          commitScene((prev) => ({
                            ...prev,
                            geoObjects: prev.geoObjects.map((o) => (o.id === selId ? ({ ...o, pointStyle: st.id } as GeoObject) : o)),
                          }));
                        }}
                      >
                        <svg viewBox="0 0 24 24" width="15" height="15" fill={st.fill ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                          <path d={st.icon} />
                        </svg>
                      </button>
                    ))}
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.72rem', opacity: 0.78 }}>
                      <span>Độ lớn điểm</span>
                      <span style={{ fontFamily: 'JetBrains Mono, monospace' }}>{curSize.toFixed(1)}px</span>
                    </div>
                    <input
                      type="range"
                      className="smp-range"
                      min={1.5}
                      max={6.5}
                      step={0.2}
                      value={curSize}
                      onChange={(e) => {
                        const sz = parseFloat(e.target.value);
                        commitScene((prev) => ({
                          ...prev,
                          geoObjects: prev.geoObjects.map((o) => (o.id === selId ? ({ ...o, pointSize: sz } as GeoObject) : o)),
                        }));
                      }}
                      style={{ '--p': `${((curSize - 1.5) / (6.5 - 1.5)) * 100}%` } as React.CSSProperties}
                    />
                  </div>
                </div>
              );
            })()}

            {geoBarSub === 'stroke' && !isPoint && (() => {
              const curW = (rawObj as { strokeWidth?: number }).strokeWidth ?? (rawObj.kind === 'circle' ? 1.05 : rawObj.dashed ? 0.95 : 1.15);
              const curOp = (rawObj as { opacity?: number }).opacity ?? (rawObj.kind === 'triangleFill' ? 0.16 : 1);
              return (
                <div className="studio-geo-bar-t2" style={{ flexDirection: 'column', gap: 10, minWidth: 210, padding: '10px 12px' }}>
                  {rawObj.kind !== 'triangleFill' && (
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button
                        type="button"
                        title="Nét liền"
                        aria-label="Nét liền"
                        className={`studio-geo-dd-item ${!rawObj.dashed ? 'active' : ''}`}
                        style={{ flex: 1, justifyContent: 'center', padding: '6px 0' }}
                        onClick={() => {
                          commitScene((prev) => ({
                            ...prev,
                            geoObjects: prev.geoObjects.map((o) => (o.id === selId ? ({ ...o, dashed: false } as GeoObject) : o)),
                          }));
                        }}
                      >
                        <svg viewBox="0 0 36 12" width="32" height="12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                          <line x1="3" y1="6" x2="33" y2="6" />
                        </svg>
                      </button>
                      <button
                        type="button"
                        title="Nét đứt"
                        aria-label="Nét đứt"
                        className={`studio-geo-dd-item ${rawObj.dashed ? 'active' : ''}`}
                        style={{ flex: 1, justifyContent: 'center', padding: '6px 0' }}
                        onClick={() => {
                          commitScene((prev) => ({
                            ...prev,
                            geoObjects: prev.geoObjects.map((o) => (o.id === selId ? ({ ...o, dashed: true } as GeoObject) : o)),
                          }));
                        }}
                      >
                        <svg viewBox="0 0 36 12" width="32" height="12" fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray="5 4">
                          <line x1="3" y1="6" x2="33" y2="6" />
                        </svg>
                      </button>
                    </div>
                  )}
                  {rawObj.kind !== 'triangleFill' && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.72rem', opacity: 0.78 }}>
                        <span>Độ dày</span>
                        <svg viewBox="0 0 44 10" width="44" height="10" style={{ overflow: 'visible' }}>
                          <line
                            x1="2"
                            y1="5"
                            x2="42"
                            y2="5"
                            stroke={curColor}
                            strokeWidth={curW}
                            strokeOpacity={curOp}
                            strokeDasharray={rawObj.dashed ? '4.5 3.2' : undefined}
                            strokeLinecap={rawObj.dashed ? 'butt' : 'round'}
                          />
                        </svg>
                      </div>
                      <input
                        type="range"
                        className="smp-range"
                        min={0.5}
                        max={4.5}
                        step={0.1}
                        value={curW}
                        onChange={(e) => {
                          const w = parseFloat(e.target.value);
                          commitScene((prev) => ({
                            ...prev,
                            geoObjects: prev.geoObjects.map((o) => (o.id === selId ? ({ ...o, strokeWidth: w } as GeoObject) : o)),
                          }));
                        }}
                        style={{ '--p': `${((curW - 0.5) / (4.5 - 0.5)) * 100}%` } as React.CSSProperties}
                      />
                    </div>
                  )}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.72rem', opacity: 0.78 }}>
                      <span>Độ đậm nhạt</span>
                      <span style={{ fontFamily: 'JetBrains Mono, monospace' }}>{Math.round(curOp * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      className="smp-range"
                      min={0.08}
                      max={1}
                      step={0.02}
                      value={curOp}
                      onChange={(e) => {
                        const op = parseFloat(e.target.value);
                        commitScene((prev) => ({
                          ...prev,
                          geoObjects: prev.geoObjects.map((o) => (o.id === selId ? ({ ...o, opacity: op } as GeoObject) : o)),
                        }));
                      }}
                      style={{ '--p': `${((curOp - 0.08) / (1 - 0.08)) * 100}%` } as React.CSSProperties}
                    />
                  </div>
                </div>
              );
            })()}

            {geoBarSub === 'more' && (
              <div className="studio-geo-bar-t2">
                {rawObj.kind === 'segment' && (
                  <>
                    <button
                      type="button"
                      className="studio-geo-dd-item"
                      style={{ justifyContent: 'flex-start', gap: 8 }}
                      onClick={() => {
                        const lbl = nextPointLabel(doc.geoObjects);
                        commitScene((prev) => ({
                          ...prev,
                          geoObjects: [...prev.geoObjects, { id: uid('mid'), kind: 'midpoint', aId: rawObj.aId, bId: rawObj.bId, label: lbl }],
                        }));
                        setGeoBarSub(null);
                        notify(`Đã dựng trung điểm ${lbl}`, 'success');
                      }}
                    >
                      <Icon d="M4 12h16M12 12m-2.5 0a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0-5 0" size={14} />
                      <span>Trung điểm</span>
                    </button>
                    <button
                      type="button"
                      className="studio-geo-dd-item"
                      style={{ justifyContent: 'flex-start', gap: 8 }}
                      onClick={() => {
                        commitScene((prev) => ({
                          ...prev,
                          geoObjects: [...prev.geoObjects, { id: uid('pb'), kind: 'perpBisector', aId: rawObj.aId, bId: rawObj.bId, dashed: false }],
                        }));
                        setGeoBarSub(null);
                      }}
                    >
                      <Icon d="M4 18h16M12 3v15" size={14} />
                      <span>Đường trung trực</span>
                    </button>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 5, padding: '6px 10px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, fontSize: '0.76rem' }}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                          <Icon d="M4 12h16M10 8l-1 8M15 8l-1 8" size={14} />
                          <span>Vạch bằng nhau</span>
                        </span>
                        <span style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: '0.72rem', opacity: 0.78 }}>
                          {(rawObj.tickMarks || 0) === 0 ? 'Tắt' : '|'.repeat(rawObj.tickMarks || 0)}
                        </span>
                      </div>
                      <input
                        type="range"
                        className="smp-range"
                        min={0}
                        max={3}
                        step={1}
                        value={rawObj.tickMarks || 0}
                        onChange={(e) => {
                          const nextTick = parseInt(e.target.value, 10) as 0 | 1 | 2 | 3;
                          commitScene((prev) => ({
                            ...prev,
                            geoObjects: prev.geoObjects.map((o) =>
                              o.id === selId && o.kind === 'segment' ? { ...o, tickMarks: nextTick } : o
                            ),
                          }));
                        }}
                        style={{ '--p': `${((rawObj.tickMarks || 0) / 3) * 100}%` } as React.CSSProperties}
                      />
                    </div>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 10,
                        padding: '6px 10px',
                        fontSize: '0.76rem',
                      }}
                    >
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                        <Icon d="M4 12h16M12 8l4 4-4 4" size={14} />
                        <span>Mũi tên song song</span>
                      </span>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={!!rawObj.parallelArrow}
                        className={`mac-switch ${rawObj.parallelArrow ? 'on' : ''}`}
                        onClick={() => {
                          commitScene((prev) => ({
                            ...prev,
                            geoObjects: prev.geoObjects.map((o) =>
                              o.id === selId && o.kind === 'segment' ? { ...o, parallelArrow: !o.parallelArrow } : o
                            ),
                          }));
                        }}
                      />
                    </div>
                    <div style={{ height: 1, background: 'rgba(128,128,128,0.18)', margin: '2px 4px' }} />
                  </>
                )}
                {isPoint && (
                  <>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6, padding: '6px 10px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, fontSize: '0.76rem' }}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                          <Icon d="M4 7V4h16v3M9 20h6M12 4v16" size={14} />
                          <span>Nhãn</span>
                        </span>
                        <button
                          type="button"
                          role="switch"
                          aria-checked={showLabel}
                          className={`mac-switch ${showLabel ? 'on' : ''}`}
                          title={showLabel ? 'Ẩn tên điểm' : 'Hiện tên điểm'}
                          onClick={() => {
                            commitScene((prev) => ({
                              ...prev,
                              geoObjects: prev.geoObjects.map((o) =>
                                o.id === selId
                                  ? ({
                                      ...o,
                                      hideLabel: showLabel,
                                      label: !showLabel && !(o as { label?: string }).label ? nextPointLabel(prev.geoObjects) : (o as { label?: string }).label,
                                    } as GeoObject)
                                  : o
                              ),
                            }));
                          }}
                        />
                      </div>
                      {showLabel && (
                        <input
                          type="text"
                          value={rawObj.label || ''}
                          placeholder="A_1"
                          title="Nhập tên điểm (LaTeX: A_1, O', \alpha)"
                          onKeyDown={(e) => {
                            e.stopPropagation();
                            if (e.key === 'Enter' || e.key === 'Escape') (e.target as HTMLInputElement).blur();
                          }}
                          onChange={(e) => {
                            const val = e.target.value;
                            commitScene((prev) => ({
                              ...prev,
                              geoObjects: prev.geoObjects.map((o) =>
                                o.id === selId ? ({ ...o, label: val, hideLabel: false } as GeoObject) : o
                              ),
                            }));
                          }}
                          style={{
                            width: '100%',
                            boxSizing: 'border-box',
                            height: 28,
                            padding: '0 9px',
                            borderRadius: 8,
                            border: '1px solid rgba(0, 158, 179, 0.35)',
                            background: 'rgba(0, 158, 179, 0.06)',
                            color: 'inherit',
                            fontSize: '0.78rem',
                            fontFamily: "'Playfair Display', Georgia, serif",
                            fontStyle: 'italic',
                            fontWeight: 600,
                            outline: 'none',
                          }}
                        />
                      )}
                    </div>
                    <div style={{ height: 1, background: 'rgba(128,128,128,0.18)', margin: '2px 4px' }} />
                    <button
                      type="button"
                      className="studio-geo-dd-item"
                      style={{ justifyContent: 'flex-start', gap: 8 }}
                      onClick={() => {
                        setModeTab('geo');
                        setTool('geo-circle');
                        setGeoPendingIds([selId]);
                        setSelectedGeoIds([]);
                        setGeoBarSub(null);
                        notify('Chọn 1 điểm trên đường tròn', 'info');
                      }}
                    >
                      <Icon d="M12 12m-8 0a8 8 0 1 0 16 0a8 8 0 1 0-16 0" size={14} />
                      <span>Đường tròn</span>
                    </button>
                  </>
                )}
                <button
                  type="button"
                  className="studio-geo-dd-item"
                  style={{ justifyContent: 'flex-start', gap: 8 }}
                  onClick={() => {
                    const idSet = new Set(selectedGeoIds);
                    commitScene((prev) => ({
                      ...prev,
                      geoObjects: prev.geoObjects.map((o) =>
                        idSet.has(o.id) ? ({ ...o, hidden: !(o as { hidden?: boolean }).hidden } as GeoObject) : o
                      ),
                    }));
                    setSelectedGeoIds([]);
                    setGeoBarSub(null);
                  }}
                >
                  <Icon d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19M1 1l22 22" size={14} />
                  <span>{(rawObj as { hidden?: boolean }).hidden ? 'Hiện đối tượng' : 'Ẩn đối tượng'}</span>
                </button>
                <div style={{ height: 1, background: 'rgba(128,128,128,0.18)', margin: '2px 4px' }} />
                <button
                  type="button"
                  className="studio-geo-dd-item"
                  style={{ color: '#ef4444', justifyContent: 'flex-start', gap: 8 }}
                  onClick={() => {
                    const idSet = new Set(selectedGeoIds);
                    commitScene((prev) => ({
                      ...prev,
                      geoObjects: prev.geoObjects.filter((o) => !idSet.has(o.id) && !Object.values(o).some((v) => typeof v === 'string' && idSet.has(v))),
                    }));
                    setSelectedGeoIds([]);
                    setGeoBarSub(null);
                  }}
                >
                  <Icon d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6" size={14} />
                  <span>Xóa đối tượng</span>
                </button>
              </div>
            )}
          </div>
        );
      })()}

      {/* Minimalist Bottom-Left Studio Toast (replaces centered cyan site toast) */}
      {studioToast && !smartChip && (
        <div
          style={{
            position: 'absolute',
            bottom: 14,
            left: 16,
            zIndex: 86,
            padding: '5px 10px',
            borderRadius: 7,
            background: 'var(--card-bg, #ffffff)',
            color: 'var(--text-dark, #0F172A)',
            border: '1px solid rgba(128,128,128,0.25)',
            fontSize: '0.73rem',
            pointerEvents: 'none',
          }}
        >
          {studioToast}
        </div>
      )}

      {/* Smart Ink Simple Bottom-Left Revert Notice */}
      {smartChip && (
        <div
          style={{
            position: 'absolute',
            bottom: 14,
            left: 16,
            zIndex: 85,
            display: 'inline-flex',
            alignItems: 'center',
            gap: 8,
            padding: '5px 10px',
            borderRadius: 7,
            background: 'var(--card-bg, #ffffff)',
            color: 'var(--text-dark, #0F172A)',
            border: '1px solid rgba(128,128,128,0.25)',
            fontSize: '0.73rem',
          }}
        >
          <span>{smartChip.label}</span>
          <span style={{ opacity: 0.35 }}>|</span>
          <button
            type="button"
            style={{ border: 'none', background: 'transparent', color: '#009eb3', cursor: 'pointer', fontSize: '0.72rem', fontWeight: 600, padding: 0 }}
            onClick={() => {
              const delSet = new Set(smartChip.addedIds);
              commitScene((prev) => ({
                ...prev,
                geoObjects: prev.geoObjects.filter((o) => !delSet.has(o.id)),
                strokes: [...prev.strokes, smartChip.rawStroke],
              }));
              setSmartChip(null);
            }}
          >
            Giữ nét gốc
          </button>
        </div>
      )}

      {presentationMode && (
        <button
          type="button"
          className="studio-btn active"
          style={{ position: 'absolute', top: 12, right: 12, zIndex: 99, height: 30, padding: '0 12px', borderRadius: 999 }}
          onClick={() => setPresentationMode(false)}
        >
          Thoát trình chiếu
        </button>
      )}

      {/* Compact Multi-Page Switcher moved cleanly to topbar (no bottom iPad dock overlap!) */}
      {false && (
      <div
        style={{
          position: 'absolute',
          bottom: islandDock === 'bottom' ? 68 : 14,
          left: '50%',
          transform: 'translateX(-50%)',
          zIndex: 65,
          display: 'inline-flex',
          alignItems: 'center',
          gap: 4,
          padding: '4px 8px',
          borderRadius: 999,
          background: 'var(--card-bg, rgba(255,255,255,0.94))',
          border: '1px solid var(--border-light, rgba(0,0,0,0.14))',
          boxShadow: '0 8px 22px rgba(0,0,0,0.14)',
          fontFamily: 'JetBrains Mono, monospace',
          fontSize: '0.74rem',
        }}
      >
        <button
          type="button"
          className="studio-btn studio-icon-btn"
          style={{ width: 24, height: 24, fontSize: '0.9rem' }}
          disabled={(doc.activePageIndex || 0) <= 0}
          title="Trang trước"
          onClick={() => {
            const pages = doc.pages && doc.pages.length > 0 ? [...doc.pages] : [{
              id: uid('pg'), bgImageDataUrl: doc.bgImageDataUrl, strokes: doc.strokes, diagrams: doc.diagrams, geoObjects: doc.geoObjects, mathBlocks: doc.mathBlocks,
            }];
            const cur = doc.activePageIndex || 0;
            if (cur <= 0) return;
            pages[cur] = { ...pages[cur], bgImageDataUrl: doc.bgImageDataUrl, strokes: doc.strokes, diagrams: doc.diagrams, geoObjects: doc.geoObjects, mathBlocks: doc.mathBlocks };
            const prevIdx = cur - 1;
            const target = pages[prevIdx];
            invalidateStrokeCache();
            setDoc({
              ...doc,
              pages,
              activePageIndex: prevIdx,
              bgImageDataUrl: target.bgImageDataUrl,
              strokes: target.strokes || [],
              diagrams: target.diagrams || [],
              geoObjects: target.geoObjects || [],
              mathBlocks: target.mathBlocks || [],
            });
          }}
        >
          ‹
        </button>
        <span style={{ padding: '0 6px', userSelect: 'none', minWidth: 42, textAlign: 'center' }}>
          {(doc.activePageIndex || 0) + 1} / {doc.pages?.length || 1}
        </span>
        <button
          type="button"
          className="studio-btn studio-icon-btn"
          style={{ width: 24, height: 24, fontSize: '0.9rem' }}
          disabled={(doc.activePageIndex || 0) >= (doc.pages?.length || 1) - 1}
          title="Trang sau"
          onClick={() => {
            const pages = doc.pages && doc.pages.length > 0 ? [...doc.pages] : [];
            const cur = doc.activePageIndex || 0;
            if (cur >= pages.length - 1) return;
            pages[cur] = { ...pages[cur], bgImageDataUrl: doc.bgImageDataUrl, strokes: doc.strokes, diagrams: doc.diagrams, geoObjects: doc.geoObjects, mathBlocks: doc.mathBlocks };
            const nextIdx = cur + 1;
            const target = pages[nextIdx];
            invalidateStrokeCache();
            setDoc({
              ...doc,
              pages,
              activePageIndex: nextIdx,
              bgImageDataUrl: target.bgImageDataUrl,
              strokes: target.strokes || [],
              diagrams: target.diagrams || [],
              geoObjects: target.geoObjects || [],
              mathBlocks: target.mathBlocks || [],
            });
          }}
        >
          ›
        </button>
        <span style={{ width: 1, height: 14, background: 'rgba(128,128,128,0.28)', margin: '0 2px' }} />
        <button
          type="button"
          className="studio-btn studio-icon-btn"
          style={{ width: 24, height: 24, fontSize: '0.9rem' }}
          title="Thêm trang mới vào cuốn sổ này"
          onClick={() => {
            const pages = doc.pages && doc.pages.length > 0 ? [...doc.pages] : [{
              id: uid('pg'), bgImageDataUrl: doc.bgImageDataUrl, strokes: doc.strokes, diagrams: doc.diagrams, geoObjects: doc.geoObjects, mathBlocks: doc.mathBlocks,
            }];
            const cur = doc.activePageIndex || 0;
            pages[cur] = { ...pages[cur], bgImageDataUrl: doc.bgImageDataUrl, strokes: doc.strokes, diagrams: doc.diagrams, geoObjects: doc.geoObjects, mathBlocks: doc.mathBlocks };
            const newPage = { id: uid('pg'), bgImageDataUrl: undefined, strokes: [], diagrams: [], geoObjects: [], mathBlocks: [] };
            pages.push(newPage);
            const nextIdx = pages.length - 1;
            invalidateStrokeCache();
            setDoc({
              ...doc,
              pages,
              activePageIndex: nextIdx,
              bgImageDataUrl: undefined,
              strokes: [],
              diagrams: [],
              geoObjects: [],
              mathBlocks: [],
            });
          }}
        >
          +
        </button>
      </div>
      )}

      {/* Centered SMP Exam Timer Dashboard Modal (with Custom Countdown) */}
      {showTimerMenu && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 99996,
            background: 'rgba(15, 23, 42, 0.36)',
            backdropFilter: 'blur(4px)',
            WebkitBackdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
          }}
          onClick={() => setShowTimerMenu(false)}
        >
          <div
            className="studio-popover"
            role="dialog"
            aria-label="Đồng hồ"
            style={{
              width: 'min(420px, 92vw)',
              padding: '20px 22px',
              borderRadius: 20,
              display: 'flex',
              flexDirection: 'column',
              gap: 14,
              fontFamily: "'JetBrains Mono', monospace",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontWeight: 700, fontSize: '0.96rem', color: 'var(--studio-text, #0F172A)' }}>
                <span style={{ color: 'var(--studio-accent, #009eb3)', display: 'inline-flex' }}>
                  <Icon d="M12 6v6l4 2M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM9 2h6" size={17} />
                </span>
                Đồng hồ
              </span>
              <button
                type="button"
                aria-label="Đóng"
                onClick={() => setShowTimerMenu(false)}
                style={{
                  width: 30,
                  height: 30,
                  borderRadius: '50%',
                  border: '1px solid var(--studio-line, rgba(15, 23, 42, 0.12))',
                  background: 'var(--studio-field, #f1f5f9)',
                  color: 'var(--studio-muted, #475569)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  fontSize: '0.8rem',
                }}
              >
                ✕
              </button>
            </div>

            {timerRunning || timerSec > 0 ? (
              <>
                <div
                  style={{
                    textAlign: 'center',
                    fontSize: '2.35rem',
                    fontWeight: 700,
                    letterSpacing: '0.06em',
                    padding: '14px 0',
                    borderRadius: 12,
                    background: 'var(--studio-field, rgba(15, 23, 42, 0.05))',
                    color: '#dc2626',
                  }}
                >
                  {(() => {
                    const h = Math.floor(timerSec / 3600);
                    const m = Math.floor((timerSec % 3600) / 60);
                    const s = timerSec % 60;
                    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
                  })()}
                </div>

                <div style={{ display: 'flex', gap: 10 }}>
                  <button
                    type="button"
                    style={{
                      flex: 1,
                      height: 38,
                      borderRadius: 10,
                      border: '1px solid rgba(0, 158, 179, 0.34)',
                      background: 'rgba(0, 158, 179, 0.14)',
                      color: 'var(--studio-accent, #009eb3)',
                      fontFamily: 'inherit',
                      fontWeight: 700,
                      fontSize: '0.82rem',
                      cursor: 'pointer',
                    }}
                    onClick={() => setTimerRunning((r) => !r)}
                  >
                    {timerRunning ? 'Tạm dừng' : 'Tiếp tục'}
                  </button>
                  <button
                    type="button"
                    style={{
                      height: 38,
                      padding: '0 18px',
                      borderRadius: 10,
                      border: '1px solid var(--studio-line, rgba(15, 23, 42, 0.14))',
                      background: 'var(--studio-field, #f1f5f9)',
                      color: 'var(--studio-text, #334155)',
                      fontFamily: 'inherit',
                      fontWeight: 600,
                      fontSize: '0.82rem',
                      cursor: 'pointer',
                    }}
                    onClick={() => {
                      setTimerRunning(false);
                      setTimerSec(0);
                    }}
                  >
                    Đặt lại
                  </button>
                </div>
              </>
            ) : (
              <>
                {/* Segmented Mode Control (matches SMP article timer modal) */}
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '1fr 1fr',
                    padding: 4,
                    borderRadius: 12,
                    background: 'var(--studio-field, rgba(15, 23, 42, 0.06))',
                    gap: 4,
                  }}
                >
                  <button
                    type="button"
                    onClick={() => setTimerModeTab('exam')}
                    style={{
                      height: 34,
                      borderRadius: 9,
                      border: 'none',
                      background: timerModeTab === 'exam' ? 'var(--studio-surface, #ffffff)' : 'transparent',
                      color: timerModeTab === 'exam' ? 'var(--studio-text, #0F172A)' : 'var(--studio-muted, #64748B)',
                      fontWeight: timerModeTab === 'exam' ? 700 : 500,
                      fontSize: '0.82rem',
                      fontFamily: 'inherit',
                      cursor: 'pointer',
                      boxShadow: timerModeTab === 'exam' ? '0 2px 6px rgba(15, 23, 42, 0.10)' : 'none',
                    }}
                  >
                    Thi thật
                  </button>
                  <button
                    type="button"
                    onClick={() => setTimerModeTab('practice')}
                    style={{
                      height: 34,
                      borderRadius: 9,
                      border: 'none',
                      background: timerModeTab === 'practice' ? 'var(--studio-surface, #ffffff)' : 'transparent',
                      color: timerModeTab === 'practice' ? 'var(--studio-text, #0F172A)' : 'var(--studio-muted, #64748B)',
                      fontWeight: timerModeTab === 'practice' ? 700 : 500,
                      fontSize: '0.82rem',
                      fontFamily: 'inherit',
                      cursor: 'pointer',
                      boxShadow: timerModeTab === 'practice' ? '0 2px 6px rgba(15, 23, 42, 0.10)' : 'none',
                    }}
                  >
                    Tự luyện
                  </button>
                </div>

                {timerModeTab === 'exam' ? (
                  <>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                      {[
                        { label: 'Chuyên / HSG 9', mins: 150 },
                        { label: 'VMO', mins: 180 },
                        { label: 'HSG Tỉnh', mins: 180 },
                        { label: 'OTSV', mins: 180 },
                        { label: 'TST', mins: 270 },
                        { label: 'IMO', mins: 270 },
                        { label: 'IGO', mins: 270 },
                        { label: 'Đề ngắn', mins: 90 },
                      ].map((preset) => {
                        const selected = Number(customTimerMin) === preset.mins && (preset.mins !== 180 || preset.label === 'VMO') && (preset.mins !== 270 || preset.label === 'TST');
                        return (
                          <button
                            key={preset.label}
                            type="button"
                            onClick={() => setCustomTimerMin(String(preset.mins))}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              height: 38,
                              padding: '0 12px',
                              borderRadius: 10,
                              border: selected ? '1.5px solid var(--studio-accent, #009eb3)' : '1px solid var(--studio-line, rgba(15, 23, 42, 0.12))',
                              background: selected ? 'rgba(0, 158, 179, 0.12)' : 'var(--studio-field, #f1f5f9)',
                              color: 'var(--studio-text, #0F172A)',
                              fontSize: '0.78rem',
                              fontFamily: 'inherit',
                              cursor: 'pointer',
                            }}
                          >
                            <span>{preset.label}</span>
                            <span style={{ color: 'var(--studio-accent, #009eb3)', fontWeight: 700 }}>{preset.mins}p</span>
                          </button>
                        );
                      })}
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginTop: 2 }}>
                      <span style={{ fontSize: '0.82rem', color: 'var(--studio-muted, #475569)' }}>Thời gian (phút)</span>
                      <input
                        type="number"
                        min={1}
                        max={600}
                        value={customTimerMin}
                        onChange={(e) => setCustomTimerMin(e.target.value)}
                        style={{
                          width: 96,
                          height: 36,
                          padding: '0 10px',
                          borderRadius: 10,
                          border: '1px solid var(--studio-line, rgba(15, 23, 42, 0.16))',
                          background: 'var(--studio-field, #f1f5f9)',
                          color: 'var(--studio-text, #0F172A)',
                          textAlign: 'center',
                          fontFamily: 'inherit',
                          fontSize: '0.84rem',
                          fontWeight: 600,
                          outline: 'none',
                        }}
                      />
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 2 }}>
                      <button
                        type="button"
                        onClick={() => {
                          const mins = Math.max(1, Math.min(600, parseInt(customTimerMin, 10) || 180));
                          setTimerCountdown(true);
                          setTimerSec(mins * 60);
                          setTimerRunning(true);
                          setShowTimerMenu(false);
                        }}
                        style={{
                          height: 38,
                          padding: '0 22px',
                          borderRadius: 10,
                          border: 'none',
                          background: '#009eb3',
                          color: '#ffffff',
                          fontFamily: 'inherit',
                          fontWeight: 700,
                          fontSize: '0.84rem',
                          cursor: 'pointer',
                          boxShadow: '0 4px 12px rgba(0, 158, 179, 0.28)',
                        }}
                      >
                        Bắt đầu
                      </button>
                    </div>
                  </>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12, paddingTop: 4 }}>
                    <div style={{ fontSize: '0.78rem', color: '#64748B', textAlign: 'center' }}>
                      Đồng hồ bấm giờ đếm lên từ 00:00:00
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setTimerCountdown(false);
                        setTimerSec(0);
                        setTimerRunning(true);
                        setShowTimerMenu(false);
                      }}
                      style={{
                        height: 38,
                        borderRadius: 10,
                        border: 'none',
                        background: '#009eb3',
                        color: '#ffffff',
                        fontFamily: 'inherit',
                        fontWeight: 700,
                        fontSize: '0.84rem',
                        cursor: 'pointer',
                        boxShadow: '0 4px 12px rgba(0, 158, 179, 0.28)',
                      }}
                    >
                      Bắt đầu
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}

      {/* PowerPoint / iPhone-Widget Style 2-Column Draggable Page Overview */}
      {showPageOverview && (
        <div
          className="studio-settings-popover"
          role="dialog"
          aria-label="Tổng quan trang"
          style={{ width: 320, maxHeight: '76vh', overflowY: 'auto', padding: 12, gap: 10 }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontWeight: 700, fontSize: '0.78rem' }}>
            <span>Tổng quan ({doc.pages?.length || 1} trang)</span>
            <button type="button" className="studio-btn studio-icon-btn" style={{ width: 22, height: 22 }} onClick={() => setShowPageOverview(false)}>×</button>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            {(doc.pages && doc.pages.length > 0 ? doc.pages : [{ id: 'p0', bgImageDataUrl: doc.bgImageDataUrl, strokes: [], diagrams: [], geoObjects: [], mathBlocks: [] }]).map((pg, idx, arr) => (
              <div
                key={pg.id}
                draggable
                onDragStart={(e) => e.dataTransfer.setData('text/smp-pg-idx', String(idx))}
                onDragOver={(e) => { e.preventDefault(); setDragOverPageIdx(idx); }}
                onDragLeave={() => setDragOverPageIdx(null)}
                onPointerDown={() => {
                  if (overviewLongPressRef.current) window.clearTimeout(overviewLongPressRef.current);
                  overviewLongPressRef.current = window.setTimeout(() => {
                    setOverviewDeleteIdx(idx);
                  }, 420);
                }}
                onPointerUp={() => {
                  if (overviewLongPressRef.current) {
                    window.clearTimeout(overviewLongPressRef.current);
                    overviewLongPressRef.current = null;
                  }
                }}
                onPointerLeave={() => {
                  if (overviewLongPressRef.current) {
                    window.clearTimeout(overviewLongPressRef.current);
                    overviewLongPressRef.current = null;
                  }
                }}
                onContextMenu={(e) => {
                  e.preventDefault();
                  setOverviewDeleteIdx(idx);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragOverPageIdx(null);
                  const fromIdx = Number(e.dataTransfer.getData('text/smp-pg-idx'));
                  if (!Number.isFinite(fromIdx) || fromIdx === idx) return;
                  const next = [...arr];
                  const [moved] = next.splice(fromIdx, 1);
                  next.splice(idx, 0, moved);
                  setDoc((prev) => ({ ...prev, pages: next }));
                }}
                onDragEnd={() => setDragOverPageIdx(null)}
                onClick={() => {
                  if (overviewDeleteIdx === idx) return;
                  if (overviewDeleteIdx !== null) {
                    setOverviewDeleteIdx(null);
                    return;
                  }
                  const { h: sheetH } = getSheetSize(doc.pageMode);
                  const py = idx * (sheetH || 1188);
                  setCamera((c) => clampCamera({ ...c, y: 20 - py * c.zoom }));
                  setShowPageOverview(false);
                }}
                style={{
                  cursor: 'grab',
                  borderRadius: 8,
                  overflow: 'hidden',
                  border: overviewDeleteIdx === idx ? '2px solid #dc2626' : dragOverPageIdx === idx ? '2px solid #009eb3' : '1px solid rgba(128,128,128,0.28)',
                  transform: dragOverPageIdx === idx ? 'scale(1.04)' : 'scale(1)',
                  transition: 'transform 0.16s ease, border-color 0.16s ease',
                  background: '#fdfbf7',
                  boxShadow: dragOverPageIdx === idx ? '0 8px 20px rgba(14,165,233,0.25)' : '0 3px 10px rgba(0,0,0,0.08)',
                  display: 'flex',
                  flexDirection: 'column',
                  position: 'relative',
                }}
              >
                <div style={{ aspectRatio: doc.pageMode === 'beamer' ? '16 / 9' : '840 / 1188', width: '100%', background: '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', position: 'relative' }}>
                  {overviewThumbs[idx] ? (
                    <img
                      src={overviewThumbs[idx]}
                      alt={`Trang ${idx + 1}`}
                      style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', pointerEvents: 'none', display: 'block' }}
                    />
                  ) : pg.bgImageDataUrl ? (
                    <img src={pg.bgImageDataUrl} alt={`Trang ${idx + 1}`} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', pointerEvents: 'none' }} />
                  ) : (
                    <span style={{ fontSize: '0.68rem', color: '#94A3B8' }}>Đang tải...</span>
                  )}
                  {overviewDeleteIdx === idx && (
                    <div
                      onClick={(e) => e.stopPropagation()}
                      style={{
                        position: 'absolute',
                        inset: 0,
                        background: 'rgba(15, 23, 42, 0.56)',
                        backdropFilter: 'blur(3px)',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 8,
                        zIndex: 5,
                      }}
                    >
                      <button
                        type="button"
                        onClick={() => deletePageAt(idx)}
                        style={{
                          padding: '6px 12px',
                          borderRadius: 999,
                          border: 'none',
                          background: '#dc2626',
                          color: '#ffffff',
                          fontFamily: "'JetBrains Mono', monospace",
                          fontSize: '0.72rem',
                          fontWeight: 700,
                          cursor: 'pointer',
                          boxShadow: '0 4px 12px rgba(220,38,38,0.4)',
                        }}
                      >
                        Xóa trang
                      </button>
                      <button
                        type="button"
                        onClick={() => setOverviewDeleteIdx(null)}
                        style={{
                          padding: '4px 10px',
                          borderRadius: 999,
                          border: '1px solid rgba(255,255,255,0.35)',
                          background: 'rgba(255,255,255,0.16)',
                          color: '#ffffff',
                          fontFamily: "'JetBrains Mono', monospace",
                          fontSize: '0.66rem',
                          fontWeight: 600,
                          cursor: 'pointer',
                        }}
                      >
                        Hủy
                      </button>
                    </div>
                  )}
                </div>
                <div style={{ padding: '4px 6px', fontSize: '0.7rem', fontWeight: 600, textAlign: 'center', background: 'var(--card-bg, #fff)', borderTop: '1px solid rgba(128,128,128,0.16)' }}>
                  Trang {idx + 1}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Settings Popover (replaces old bottom floating dock) */}
      {showSettings && (
        <div className="studio-settings-popover" role="dialog" aria-label="Cài đặt SMP Studio">
          <div className="studio-set-row">
            <span>Khổ giấy</span>
            <MacSelect
              value={doc.pageMode}
              options={[
                { value: 'a4', label: 'A4' },
                { value: 'infinite', label: 'Vô hạn' },
                { value: 'beamer', label: 'Beamer 16:9' },
              ]}
              onChange={(v) => setDoc((prev) => ({ ...prev, pageMode: v as PageMode }))}
            />
          </div>
          <div className="studio-set-row">
            <span>Nền giấy</span>
            <MacSelect
              value={doc.paperStyle}
              options={[
                { value: 'dot', label: 'Chấm bi' },
                { value: 'blank', label: 'Trơn' },
                { value: 'ruled', label: 'Kẻ ngang' },
                { value: 'grid', label: 'Ô vuông' },
                { value: 'graph', label: 'Ô li' },
                { value: 'margin-left', label: 'Lề trái' },
                { value: 'margin-right', label: 'Lề phải' },
                { value: 'margin-both', label: 'Lề hai bên' },
                { value: 'cornell', label: 'Cornell' },
                { value: 'isometric', label: 'Đẳng cự' },
                { value: 'oxy', label: 'Hệ trục Oxy' },
              ]}
              onChange={(v) => setDoc((prev) => ({ ...prev, paperStyle: v as PaperStyle }))}
            />
          </div>
          <div className="studio-set-row">
            <span>Màu giấy</span>
            <MacSelect
              value={paperPreset}
              options={[
                { value: 'white', label: 'Trắng tinh' },
                { value: 'cream', label: 'Warm Cream' },
                { value: 'chalk', label: 'Bảng đen' },
                { value: 'navy', label: 'Midnight Navy' },
              ]}
              onChange={(v) => setPaperPreset(v as 'cream' | 'white' | 'chalk' | 'navy')}
            />
          </div>
          <div className="studio-set-sep" />
          <div className="studio-set-row">
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
              <Icon d="M7 11V7a5 5 0 0 1 10 0v4M5 11h14v10H5z" size={14} />
              Khóa Zoom
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={zoomLocked}
              className={`mac-switch ${zoomLocked ? 'on' : ''}`}
              onClick={() => setZoomLocked((v) => !v)}
            />
          </div>
          <div className="studio-set-row" style={{ flexDirection: 'column', alignItems: 'stretch', gap: 6 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
                <Icon d="M12 3a9 9 0 1 0 9 9 9 9 0 0 0-9-9zm0 2v14a7 7 0 0 1 0-14z" size={14} />
                Độ trong suốt kính
              </span>
              <span style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: '0.72rem', opacity: 0.75 }}>
                {Math.round((1 - glassOpacity) * 100)}%
              </span>
            </div>
            <input
              type="range"
              className="smp-range"
              min={0.02}
              max={0.65}
              step={0.02}
              value={Number((1 - glassOpacity).toFixed(2))}
              onChange={(e) => setGlassOpacity(Number((1 - parseFloat(e.target.value)).toFixed(2)))}
              style={{ '--p': `${(((1 - glassOpacity) - 0.02) / (0.65 - 0.02)) * 100}%` } as React.CSSProperties}
            />
          </div>
          <div className="studio-set-row">
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
              <Icon d="M4 6h16M4 12h16M4 18h10" size={14} />
              Bảng công cụ Hình học
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={geoPanelOpen}
              className={`mac-switch ${geoPanelOpen ? 'on' : ''}`}
              onClick={() => {
                setDiFlyout(null);
                setGeoPanelOpen((v) => {
                  const next = !v;
                  if (next && modeTab !== 'geo') setModeTab('geo');
                  return next;
                });
              }}
            />
          </div>
          <div className="studio-set-row">
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
              <Icon d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7zM12 12m-3 0a3 3 0 1 0 6 0a3 3 0 1 0-6 0" size={14} />
              Hiện mờ đối tượng ẩn
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={showHiddenGeo}
              className={`mac-switch ${showHiddenGeo ? 'on' : ''}`}
              onClick={() => {
                setShowHiddenGeo((v) => !v);
                notify(!showHiddenGeo ? 'Đang hiện mờ các đối tượng đã ẩn — bấm vào để hiện lại' : 'Đã tắt hiện đối tượng ẩn');
              }}
            />
          </div>
          <div className="studio-set-row">
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
              <Icon d="M12 2a7 7 0 0 0-4 12.7V17h8v-2.3A7 7 0 0 0 12 2zM9 21h6" size={14} />
              Hiện gợi ý giả thiết
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={showGeoHints}
              className={`mac-switch ${showGeoHints ? 'on' : ''}`}
              onClick={() => setShowGeoHints((v) => !v)}
            />
          </div>
          <div className="studio-set-row">
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
              <Icon d="M3 12h4M10 12h4M17 12h4" size={14} />
              Đường nét đứt
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={!cleanProofMode}
              className={`mac-switch ${!cleanProofMode ? 'on' : ''}`}
              onClick={() => setCleanProofMode((v) => !v)}
            />
          </div>
          <div className="studio-set-row">
            <span>Trình chiếu</span>
            <button
              type="button"
              role="switch"
              aria-checked={presentationMode}
              className={`mac-switch ${presentationMode ? 'on' : ''}`}
              onClick={() => { setPresentationMode((v) => !v); setShowSettings(false); }}
            />
          </div>
          <div className="studio-set-sep" />
          <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
            <span style={{ fontSize: '0.7rem', fontWeight: 600, opacity: 0.72 }}>Ý tưởng then chốt</span>
            <input
              type="text"
              value={nbPins[doc.id] || ''}
              onChange={(e) => saveNbPin(doc.id, e.target.value)}
              style={{
                width: '100%',
                height: 28,
                padding: '0 9px',
                borderRadius: 8,
                border: '1px solid rgba(128,128,128,0.24)',
                background: 'rgba(128,128,128,0.08)',
                color: 'inherit',
                fontSize: '0.74rem',
                fontFamily: 'inherit',
                outline: 'none',
                boxSizing: 'border-box',
              }}
            />
          </div>
        </div>
      )}

      {showTimerChecklist && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 1000020,
            background: 'rgba(15, 23, 42, 0.35)',
            backdropFilter: 'blur(6px)',
            WebkitBackdropFilter: 'blur(6px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
          }}
          onClick={() => setShowTimerChecklist(false)}
        >
          <div
            className="studio-popover"
            onClick={(e) => e.stopPropagation()}
            style={{
              width: 'min(340px, 92vw)',
              borderRadius: 18,
              padding: '18px 20px',
              display: 'flex',
              flexDirection: 'column',
              gap: 12,
              fontFamily: "'JetBrains Mono', monospace",
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontWeight: 700, fontSize: '0.9rem' }}>Rà soát trước khi nộp</span>
              <button type="button" className="studio-btn" style={{ width: 26, height: 26, padding: 0 }} onClick={() => setShowTimerChecklist(false)}>×</button>
            </div>
            {[
              'Đã kiểm tra trường hợp biên / suy biến?',
              'Điều kiện xảy ra dấu = rõ chưa?',
              'Câu kết luận & ký hiệu chuẩn chưa?',
            ].map((label, idx) => (
              <label key={label} style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: '0.78rem', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={timerChecks[idx]}
                  onChange={() => setTimerChecks((prev) => {
                    const next: [boolean, boolean, boolean] = [...prev] as [boolean, boolean, boolean];
                    next[idx] = !next[idx];
                    return next;
                  })}
                  style={{ accentColor: darkUi ? '#5ce1e6' : '#009eb3', width: 15, height: 15 }}
                />
                <span style={{ opacity: timerChecks[idx] ? 0.55 : 1, textDecoration: timerChecks[idx] ? 'line-through' : 'none' }}>{label}</span>
              </label>
            ))}
            <button
              type="button"
              onClick={() => setShowTimerChecklist(false)}
              style={{
                height: 34,
                borderRadius: 10,
                border: 'none',
                background: darkUi ? '#5ce1e6' : '#009eb3',
                color: darkUi ? '#0f172a' : '#fff',
                fontWeight: 700,
                fontSize: '0.8rem',
                cursor: 'pointer',
                fontFamily: 'inherit',
              }}
            >
              Xong
            </button>
          </div>
        </div>
      )}

      {conjectures.length > 0 && !showDashboard && !presentationMode && (
        <div
          style={{
            position: 'fixed',
            left: 16,
            bottom: 16,
            zIndex: 99980,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'flex-start',
            gap: 6,
            fontFamily: "'JetBrains Mono', monospace",
          }}
        >
          {showConjectures && (
            <div
              className="studio-popover"
              style={{
                width: 'min(270px, 82vw)',
                borderRadius: 14,
                padding: '10px 12px',
                display: 'flex',
                flexDirection: 'column',
                gap: 6,
                fontSize: '0.74rem',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontWeight: 700, opacity: 0.85 }}>
                <span>Giả thuyết phát hiện</span>
                <button type="button" style={{ border: 'none', background: 'transparent', color: 'inherit', cursor: 'pointer', fontSize: '0.9rem' }} onClick={() => setShowConjectures(false)}>×</button>
              </div>
              {conjectures.map((c) => (
                <div
                  key={c.id}
                  style={{
                    padding: '5px 8px',
                    borderRadius: 8,
                    background: darkUi ? 'rgba(92,225,230,0.12)' : 'rgba(0,158,179,0.08)',
                    borderLeft: `2px solid ${darkUi ? '#5ce1e6' : '#009eb3'}`,
                  }}
                >
                  {c.text}
                </div>
              ))}
            </div>
          )}
          <button
            type="button"
            className="studio-popover"
            title="Phát hiện giả thuyết hình học gần đúng"
            onClick={() => setShowConjectures((v) => !v)}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              height: 28,
              padding: '0 10px',
              borderRadius: 999,
              fontSize: '0.72rem',
              fontWeight: 600,
              cursor: 'pointer',
              fontFamily: 'inherit',
            }}
          >
            <span style={{ width: 7, height: 7, borderRadius: '50%', background: darkUi ? '#5ce1e6' : '#009eb3', display: 'inline-block' }} />
            <span>{conjectures.length} giả thuyết</span>
          </button>
        </div>
      )}

      {showQuickGuide && (
        <div className="studio-guide-card" role="dialog" aria-label="Mẹo dùng nhanh SMP Studio">
          <div className="studio-guide-header">
            <span>Mẹo nhanh SMP Studio</span>
            <button
              type="button"
              className="studio-btn studio-icon-btn"
              style={{ width: 24, height: 24, minWidth: 24, padding: 0 }}
              title="Đóng"
              aria-label="Đóng hướng dẫn"
              onClick={dismissQuickGuide}
            >
              ✕
            </button>
          </div>
          <ul className="studio-guide-list">
            <li><span className="studio-guide-dot" /><span><strong>Smart Ink (logo SMP):</strong> Xoáy chấm tạo điểm, khoanh vòng dựng đường tròn, gạch zíc-zắc để xóa.</span></li>
            <li><span className="studio-guide-dot" /><span><strong>Kéo tab chia đôi:</strong> Kéo tab sang mép trái/phải để mở Split-View song song.</span></li>
            <li><span className="studio-guide-dot" /><span><strong>2 ngón Undo:</strong> Chạm 2 ngón hoàn tác, 3 ngón làm lại trên iPad.</span></li>
            <li><span className="studio-guide-dot" /><span><strong>Nháy đúp đổi tên điểm:</strong> Double-click vào điểm hình học để sửa nhãn nhanh.</span></li>
          </ul>
        </div>
      )}

      {/* Dynamic Island Floating Pillar + Real Tool Dock (Single Sliding SMP Blue Pill!) */}
      {useDynamicIsland && islandDock !== 'top' && (
        <div
          ref={islandRef}
          className={`studio-dynamic-island dock-${islandDock} ${islandCorner ? `corner-${islandCorner}` : ''} ${islandExpanded && !islandDragPos ? 'expanded' : ''} ${islandDragPos ? 'dragging' : ''} ${modeTab === 'geo' && geoPanelOpen && !presentMode && islandDock === 'left' ? 'geo-pushed' : ''}`}
          role="toolbar"
          aria-label="Dynamic Island"
          style={islandDragPos ? { left: islandDragPos.x, top: islandDragPos.y, right: 'auto', transform: 'translate(-50%, -50%)' } : undefined}
        >
          {sliderPillY !== null && islandExpanded && !islandDragPos && (
            <span className="studio-di-slider-pill" style={{ transform: `translateY(${sliderPillY}px)` }} />
          )}
          <div className="studio-di-anchor">
          <button
            type="button"
            className="studio-btn studio-icon-btn mode-pillar"
            style={{ cursor: islandDragPos ? 'grabbing' : 'grab', touchAction: 'none' }}
            title={showDiPillars ? 'Ẩn 4 công cụ lớn' : 'Chọn 4 công cụ lớn · Kéo để di chuyển'}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              islandDragRef.current = { startX: e.clientX, startY: e.clientY, moved: false };
            }}
            onPointerMove={(e) => {
              const st = islandDragRef.current;
              if (!st) return;
              if (!st.moved && Math.hypot(e.clientX - st.startX, e.clientY - st.startY) > 6) {
                st.moved = true;
              }
              if (st.moved) {
                const rect = shellRef.current?.getBoundingClientRect();
                if (rect) {
                  setIslandDragPos({ x: e.clientX - rect.left, y: e.clientY - rect.top });
                }
              }
            }}
            onDoubleClick={(e) => {
              e.stopPropagation();
              setModeTab('ink');
              setTool('fountain');
              setShowDiPillars(false);
              setDiFlyout(null);
              notify('Đã chuyển nhanh về Bút máy', 'info');
            }}
            onPointerUp={(e) => {
              const st = islandDragRef.current;
              islandDragRef.current = null;
              if (!st) return;
              if (st.moved) {
                const rect = shellRef.current?.getBoundingClientRect();
                if (rect) {
                  const rx = e.clientX - rect.left;
                  const ry = e.clientY - rect.top;
                  const nearLeft = rx < 96;
                  const nearRight = rx > rect.width - 96;
                  const nearTop = ry < 110;
                  const nearBottom = ry > rect.height - 96;
                  const inCorner = (nearLeft || nearRight) && (nearTop || nearBottom);
                  if (inCorner) {
                    setIslandDock(nearLeft ? 'left' : 'right');
                    setIslandCorner(nearTop ? (nearLeft ? 'tl' : 'tr') : (nearLeft ? 'bl' : 'br'));
                    setIslandExpanded(false);
                  } else if (nearTop) {
                    setIslandCorner(null);
                    setIslandDock('top');
                    setIslandExpanded(true);
                  } else if (nearBottom) {
                    setIslandCorner(null);
                    setIslandDock('bottom');
                    setIslandExpanded(true);
                  } else {
                    setIslandCorner(null);
                    setIslandDock(rx < rect.width / 2 ? 'left' : 'right');
                    setIslandExpanded(true);
                  }
                }
                setIslandDragPos(null);
              } else {
                setIslandCorner(null);
                setShowDiPillars((v) => !v);
                setDiFlyout(null);
                setIslandExpanded(true);
              }
            }}
          >
            {modeTab === 'ink' && <Icon d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" size={15} />}
            {modeTab === 'diagram' && <Icon d="M4 4h6v5H4zM14 15h6v5h-6zM10 6.5h4a2 2 0 0 1 2 2V15" size={15} />}
            {modeTab === 'geo' && <Icon d="M12 12m-9.5 0a9.5 9.5 0 1 0 19 0a9.5 9.5 0 1 0-19 0M7.25 3.77L4.22 17.45L21.46 12.83Z" size={18} />}
            {modeTab === 'math' && <span style={{ fontWeight: 700 }}>∑</span>}
            <span className="studio-di-corner-caret" />
          </button>
          {showDiPillars && !islandDragPos && (
            <div className="studio-di-flyout studio-di-mode-menu" onClick={(e) => e.stopPropagation()}>
              <button type="button" className={`studio-di-mode-item ${modeTab === 'ink' ? 'active' : ''}`} title="Viết tay" onClick={() => { setModeTab('ink'); setTool('fountain'); setShowDiPillars(false); }}>
                <Icon d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" size={14} /><span>Viết</span>
              </button>
              <button type="button" className={`studio-di-mode-item ${modeTab === 'diagram' ? 'active' : ''}`} title="Sơ đồ" onClick={() => { setModeTab('diagram'); setTool('rect'); setShowDiPillars(false); }}>
                <Icon d="M4 4h6v5H4zM14 15h6v5h-6zM10 6.5h4a2 2 0 0 1 2 2V15" size={14} /><span>Sơ đồ</span>
              </button>
              <button type="button" className={`studio-di-mode-item ${modeTab === 'geo' ? 'active' : ''}`} title="Hình học" onClick={() => { setModeTab('geo'); setTool('geo-point'); setShowDiPillars(false); }}>
                <Icon d="M12 12m-9.5 0a9.5 9.5 0 1 0 19 0a9.5 9.5 0 1 0-19 0M7.25 3.77L4.22 17.45L21.46 12.83Z" size={15} /><span>Hình</span>
              </button>
              <button type="button" className={`studio-di-mode-item ${modeTab === 'math' ? 'active' : ''}`} title="Toán / LaTeX" onClick={() => { setModeTab('math'); setTool('math'); setShowDiPillars(false); }}>
                <span style={{ fontWeight: 700, fontSize: '0.9rem', lineHeight: 1 }}>∑</span><span>Toán</span>
              </button>
            </div>
          )}
          </div>

          {islandExpanded && !islandDragPos && (
            <>
              <button
                type="button"
                data-di-active={tool === 'select' ? '1' : undefined}
                className={`studio-btn studio-icon-btn ${tool === 'select' ? 'active' : ''}`}
                title="Bàn tay · Kéo điểm / Di chuyển bảng"
                onClick={() => {
                  setTool('select');
                  setGeoPendingIds([]);
                  setDiFlyout(null);
                  setShowDiPillars(false);
                  if (activeRefLineIds.length > 0) {
                    setActiveRefLineIds([]);
                    setSelectedGeoIds([]);
                  }
                }}
              >
                <Icon d="M18 11V6a2 2 0 0 0-2-2 2 2 0 0 0-2 2M14 10V4a2 2 0 0 0-2-2 2 2 0 0 0-2 2v2M10 10.5V6a2 2 0 0 0-2-2 2 2 0 0 0-2 2v8M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15" size={16} />
              </button>
              <span className="studio-di-divider" />

              {/* Context-Sensitive Personal Pen Case */}
              {modeTab === 'ink' && (
                <>
                  {pens.map((pen, penIdx) => {
                    const isSelectedPen =
                      (tool === 'fountain' || tool === 'ballpoint' || tool === 'highlighter') &&
                      activePenId === pen.id;
                    const barThickness = Math.max(2, Math.min(5, Math.round(pen.size * 0.42)));
                    const isDropTarget = dragOverPenId === pen.id && dragPenId && dragPenId !== pen.id;
                    return (
                      <div
                        key={pen.id}
                        className="studio-di-anchor"
                        onDragOver={(e) => {
                          e.preventDefault();
                          if (dragPenId && dragPenId !== pen.id) setDragOverPenId(pen.id);
                        }}
                        onDragLeave={() => {
                          if (dragOverPenId === pen.id) setDragOverPenId(null);
                        }}
                        onDrop={(e) => {
                          e.preventDefault();
                          const fromId = e.dataTransfer.getData('text/smp-pen-id') || dragPenId;
                          if (fromId) reorderPens(fromId, pen.id);
                          setDragPenId(null);
                          setDragOverPenId(null);
                        }}
                        style={{
                          opacity: dragPenId === pen.id ? 0.45 : 1,
                          boxShadow: isDropTarget ? '0 -2.5px 0 0 #009eb3' : 'none',
                          borderRadius: 999,
                          transition: 'opacity 0.15s ease, box-shadow 0.12s ease',
                        }}
                      >
                        <button
                          type="button"
                          draggable
                          onDragStart={(e) => {
                            setDragPenId(pen.id);
                            e.dataTransfer.effectAllowed = 'move';
                            e.dataTransfer.setData('text/smp-pen-id', pen.id);
                          }}
                          onDragEnd={() => {
                            setDragPenId(null);
                            setDragOverPenId(null);
                          }}
                          data-di-active={isSelectedPen ? '1' : undefined}
                          className={`studio-btn studio-icon-btn ${isSelectedPen ? 'active' : ''}`}
                          style={{ flexDirection: 'column', gap: 1, padding: 0 }}
                          title={`${PEN_TYPE_META[pen.type]} (kéo để đổi vị trí · bấm lại để chỉnh nét & màu)`}
                          onClick={() => {
                            if (isSelectedPen) {
                              setDiFlyout((f) => (f === `pen-${pen.id}` ? null : `pen-${pen.id}`));
                            } else {
                              selectPen(pen);
                              setDiFlyout((f) => (f?.startsWith('pen-') ? `pen-${pen.id}` : null));
                            }
                          }}
                        >
                          {pen.type === 'fountain' && (
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                              <path d="M12 19l7-7 3 3-7 7-3-3z" />
                              <path d="M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z" />
                              <path d="M2 2l7.586 7.586" stroke={pen.color} strokeWidth="2.2" />
                              <circle cx="11" cy="11" r="2" fill={pen.color} stroke={isSelectedPen ? '#fff' : pen.color} strokeWidth="1" />
                            </svg>
                          )}
                          {pen.type === 'ballpoint' && (
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                              <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />
                              <path d="M3.5 16.5L7.5 20.5L2 22Z" fill={pen.color} stroke={pen.color} strokeWidth="1" />
                            </svg>
                          )}
                          {pen.type === 'highlighter' && (
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                              <path d="M22 12l-4.6 4.6a2 2 0 0 1-2.8 0l-5.2-5.2a2 2 0 0 1 0-2.8L14 4" />
                              <path d="m9 11-6 6v3h9l3-3" fill={pen.color} fillOpacity="0.85" stroke={isSelectedPen ? '#fff' : pen.color} strokeWidth="1.4" />
                            </svg>
                          )}
                          <span
                            style={{
                              width: 16,
                              height: barThickness,
                              borderRadius: 99,
                              background: pen.color,
                              opacity: Math.max(0.45, pen.opacity),
                              border:
                                pen.color.toUpperCase() === '#FFFFFF' ||
                                pen.color.toLowerCase() === '#fde047' ||
                                pen.color.toLowerCase() === '#facc15'
                                  ? '0.75px solid rgba(15,23,42,0.32)'
                                  : 'none',
                              boxShadow: isSelectedPen ? '0 0 0 1px rgba(255,255,255,0.6)' : 'none',
                              pointerEvents: 'none',
                            }}
                          />
                        </button>

                        {diFlyout === `pen-${pen.id}` && (
                          <div
                            className="studio-pen-flyout-stack studio-di-flyout-top-safe"
                            onClick={(e) => e.stopPropagation()}
                            onPointerDown={(e) => e.stopPropagation()}
                          >
                            <div className="studio-pen-card">
                              {/* Header: Pen name + clean trash icon */}
                              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                <span style={{ fontWeight: 700, fontSize: '0.95rem', letterSpacing: '-0.01em' }}>
                                  {PEN_TYPE_META[pen.type]}
                                </span>
                                {pens.length > 1 && (
                                  <button
                                    type="button"
                                    className="studio-btn studio-icon-btn"
                                    style={{ width: 28, height: 28, minWidth: 28, opacity: 0.72 }}
                                    title="Xóa cây bút này"
                                    onClick={() => deletePen(pen.id)}
                                  >
                                    <Icon d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14" size={16} />
                                  </button>
                                )}
                              </div>

                              {/* Live stroke preview box */}
                              <div className="studio-pen-preview-box">
                                <PenStrokePreview pen={pen} width={212} height={54} />
                              </div>

                              {/* Clean Apple-style size slider (small dot → slider → big dot) */}
                              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                <span style={{ width: 5, height: 5, borderRadius: '50%', background: 'currentColor', opacity: 0.75, flexShrink: 0 }} />
                                <input
                                  type="range"
                                  className="studio-pen-slider"
                                  min={pen.type === 'highlighter' ? 6 : 0.6}
                                  max={pen.type === 'highlighter' ? 24 : 5.5}
                                  step={0.1}
                                  value={pen.size}
                                  onChange={(e) => updateActivePen({ size: parseFloat(e.target.value) })}
                                />
                                <span style={{ width: 12, height: 12, borderRadius: '50%', background: 'currentColor', opacity: 0.85, flexShrink: 0 }} />
                              </div>

                              {/* 4×2 Color Grid (7 swatches + rainbow wheel) */}
                              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 30px)', gap: '12px 16px', justifyContent: 'space-between', padding: '4px 4px 2px' }}>
                                {['#0f172a', '#b91c1c', '#a87c32', '#2563eb', '#15803d', '#7e22ce', '#facc15'].map((sw) => {
                                  const isActiveColor = pen.color.toLowerCase() === sw.toLowerCase();
                                  return (
                                    <button
                                      key={sw}
                                      type="button"
                                      onClick={() => updateActivePen({ color: sw })}
                                      style={{
                                        width: 30,
                                        height: 30,
                                        borderRadius: '50%',
                                        background: sw,
                                        border: sw === '#facc15' ? '1px solid rgba(180,130,0,0.28)' : 'none',
                                        cursor: 'pointer',
                                        padding: 0,
                                        boxShadow: isActiveColor
                                          ? `0 0 0 2.5px ${darkUi ? '#1e293b' : '#ffffff'}, 0 0 0 4.5px ${darkUi ? '#5ce1e6' : '#009eb3'}`
                                          : 'none',
                                        transition: 'transform 0.12s ease, box-shadow 0.14s ease',
                                      }}
                                    />
                                  );
                                })}
                                <label
                                  title="Chọn màu tùy ý"
                                  style={{
                                    position: 'relative',
                                    width: 30,
                                    height: 30,
                                    borderRadius: '50%',
                                    background: 'conic-gradient(#ef4444, #f59e0b, #eab308, #22c55e, #06b6d4, #3b82f6, #a855f7, #ec4899, #ef4444)',
                                    cursor: 'pointer',
                                    display: 'inline-block',
                                    boxShadow: !['#0f172a', '#b91c1c', '#a87c32', '#2563eb', '#15803d', '#7e22ce', '#facc15'].includes(pen.color.toLowerCase())
                                      ? `0 0 0 2.5px ${darkUi ? '#1e293b' : '#ffffff'}, 0 0 0 4.5px ${darkUi ? '#5ce1e6' : '#009eb3'}`
                                      : 'none',
                                  }}
                                >
                                <input
                                  type="color"
                                  value={/^#[0-9a-f]{6}$/i.test(pen.color) ? pen.color : '#009eb3'}
                                  onChange={(e) => addCustomColor(e.target.value)}
                                  style={{ position: 'absolute', inset: 0, opacity: 0, width: '100%', height: '100%', cursor: 'pointer', border: 'none', padding: 0 }}
                                />
                              </label>
                            </div>
                          </div>
                        </div>
                      )}
                      </div>
                    );
                  })}

                  {/* + Button to duplicate active pen (up to 6 pens) */}
                  {pens.length < MAX_PENS && (
                    <div className="studio-di-anchor">
                      <button
                        type="button"
                        className={`studio-btn studio-icon-btn ${diFlyout === 'add-pen' ? 'active' : ''}`}
                        title="Thêm bút mới"
                        onClick={() => setDiFlyout((f) => (f === 'add-pen' ? null : 'add-pen'))}
                        style={diFlyout === 'add-pen' ? undefined : { color: '#475569' }}
                      >
                        <Icon d="M12 5v14M5 12h14" size={15} />
                      </button>
                      {diFlyout === 'add-pen' && (
                        <div className="studio-di-flyout" style={{ minWidth: 164 }} onClick={(e) => e.stopPropagation()}>
                          <div style={{ fontWeight: 700, fontSize: '0.7rem', opacity: 0.65, padding: '2px 8px' }}>Thêm bút</div>
                          {([
                            { t: 'fountain' as PenTool, label: 'Bút máy', d: 'M12 19l7-7 3 3-7 7-3-3zM18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5zM2 2l7.586 7.586' },
                            { t: 'ballpoint' as PenTool, label: 'Bút bi', d: 'M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z' },
                            { t: 'highlighter' as PenTool, label: 'Dạ quang', d: 'm9 11-6 6v3h9l3-3M22 12l-4.6 4.6a2 2 0 0 1-2.8 0l-5.2-5.2a2 2 0 0 1 0-2.8L14 4' },
                          ]).map((opt) => (
                            <button
                              key={opt.t}
                              type="button"
                              className="studio-geo-dd-item"
                              style={{ justifyContent: 'flex-start', gap: 8 }}
                              onClick={() => addPenOfType(opt.t)}
                            >
                              <Icon d={opt.d} size={14} />
                              <span>{opt.label}</span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Smart Ink toggle: outlined pill so it never looks like a second active pen */}
                  <button
                    type="button"
                    className="studio-btn studio-icon-btn"
                    title="Smart Ink — Tự nhận diện Điểm, Đường tròn ngoại tiếp, //, ⊥"
                    onClick={() => {
                      setSmartInkOn((v) => !v);
                      notify(!smartInkOn ? '✦ Đã bật Smart Ink (vẽ tay → hình động)' : 'Đã tắt Smart Ink');
                    }}
                    style={
                      smartInkOn
                        ? {
                            border: darkUi ? '1.5px solid #5ce1e6' : '1.5px solid #009eb3',
                            background: darkUi ? 'rgba(92, 225, 230, 0.14)' : 'rgba(0, 158, 179, 0.08)',
                            boxShadow: 'none',
                          }
                        : undefined
                    }
                  >
                    <img
                      src={darkUi ? '/core/image/smp-logo-dark.png' : '/assets/smp-mark.png'}
                      alt="SMP Smart Ink"
                      style={{
                        width: 19,
                        height: 19,
                        objectFit: 'contain',
                        filter: smartInkOn ? 'none' : darkUi ? 'opacity(0.7)' : 'grayscale(1) opacity(0.75)',
                        pointerEvents: 'none',
                      }}
                    />
                  </button>
                </>
              )}

              {modeTab === 'diagram' && (
                <>
                  <button type="button" className={`studio-btn studio-icon-btn ${tool === 'rect' ? 'active' : ''}`} title="Hình chữ nhật" onClick={() => setTool('rect')}><Icon d="M3 5h18v14H3z" size={15} /></button>
                  <button type="button" className={`studio-btn studio-icon-btn ${tool === 'ellipse' ? 'active' : ''}`} title="Hình tròn / Ellipse" onClick={() => setTool('ellipse')}><Icon d="M12 12m-9 0a9 9 0 1 0 18 0a9 9 0 1 0-18 0" size={15} /></button>
                  <button type="button" className={`studio-btn studio-icon-btn ${tool === 'diamond' ? 'active' : ''}`} title="Hình thoi" onClick={() => setTool('diamond')}><Icon d="M12 2 22 12 12 22 2 12z" size={15} /></button>
                  <button type="button" className={`studio-btn studio-icon-btn ${tool === 'arrow' ? 'active' : ''}`} title="Mũi tên" onClick={() => setTool('arrow')}><Icon d="M5 12h14M13 6l6 6-6 6" size={15} /></button>
                  <button type="button" className={`studio-btn studio-icon-btn ${tool === 'node' ? 'active' : ''}`} title="Đỉnh đồ thị" onClick={() => setTool('node')}><Icon d="M12 12m-5 0a5 5 0 1 0 10 0a5 5 0 1 0-10 0" size={15} /></button>
                </>
              )}

              {modeTab === 'geo' && (
                <>
                  {([
                    {
                      gid: 'pts',
                      title: 'Điểm',
                      icon: 'M12 12m-3 0a3 3 0 1 0 6 0a3 3 0 1 0-6 0',
                      items: [
                        { t: 'geo-point' as GeoTool, label: 'Điểm tự do', icon: 'M12 12m-3 0a3 3 0 1 0 6 0a3 3 0 1 0-6 0' },
                        { t: 'geo-midpoint' as GeoTool, label: 'Trung điểm', icon: 'M4 12h16M12 12m-2.5 0a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0-5 0' },
                        { t: 'geo-intersect' as GeoTool, label: 'Giao điểm', icon: 'M4 20 20 4M4 4l16 16' },
                      ],
                    },
                    {
                      gid: 'lines',
                      title: 'Đường',
                      icon: 'M6 18L18 6M5 19m-2 0a2 2 0 1 0 4 0a2 2 0 1 0-4 0M19 5m-2 0a2 2 0 1 0 4 0a2 2 0 1 0-4 0',
                      items: [
                        { t: 'geo-segment' as GeoTool, label: 'Đoạn thẳng', icon: 'M6 18L18 6M5 19m-2 0a2 2 0 1 0 4 0a2 2 0 1 0-4 0M19 5m-2 0a2 2 0 1 0 4 0a2 2 0 1 0-4 0' },
                        { t: 'geo-line' as GeoTool, label: 'Đường thẳng', icon: 'M2 22L22 2M8.5 15.5m-1.8 0a1.8 1.8 0 1 0 3.6 0a1.8 1.8 0 1 0-3.6 0M15.5 8.5m-1.8 0a1.8 1.8 0 1 0 3.6 0a1.8 1.8 0 1 0-3.6 0' },
                        { t: 'geo-ray' as GeoTool, label: 'Tia', icon: 'M5 19L22 2M5 19m-2 0a2 2 0 1 0 4 0a2 2 0 1 0-4 0M13.5 10.5m-1.7 0a1.7 1.7 0 1 0 3.4 0a1.7 1.7 0 1 0-3.4 0' },
                        { t: 'geo-perp' as GeoTool, label: 'Vuông góc', icon: 'M12 3v18M4 18h16M12 14h4v4' },
                        { t: 'geo-parallel' as GeoTool, label: 'Song song', icon: 'M4 17 18 3M6 21 20 7' },
                        { t: 'geo-bisector' as GeoTool, label: 'Trung trực', icon: 'M4 18h16M12 3v15' },
                        { t: 'geo-angle-bisector' as GeoTool, label: 'Phân giác', icon: 'M4 19h16M4 19L16 5M4 19l14-6' },
                        { t: 'geo-simson' as GeoTool, label: 'Đường Simson', icon: 'M4 18L20 6M8 15m-1.5 0a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0-3 0M16 9m-1.5 0a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0-3 0' },
                        { t: 'geo-steiner' as GeoTool, label: 'Đường Steiner', icon: 'M3 16L21 8M12 4v16' },
                        { t: 'geo-eulerline' as GeoTool, label: 'Đường Euler', icon: 'M3 21 21 3M7 17m-1.4 0a1.4 1.4 0 1 0 2.8 0a1.4 1.4 0 1 0-2.8 0M12 12m-1.4 0a1.4 1.4 0 1 0 2.8 0a1.4 1.4 0 1 0-2.8 0M17 7m-1.4 0a1.4 1.4 0 1 0 2.8 0a1.4 1.4 0 1 0-2.8 0' },
                      ],
                    },
                    {
                      gid: 'circles',
                      title: 'Đường tròn',
                      icon: 'M12 12m-8 0a8 8 0 1 0 16 0a8 8 0 1 0-16 0',
                      items: [
                        { t: 'geo-circle' as GeoTool, label: 'Tâm & điểm', icon: 'M12 12m-8 0a8 8 0 1 0 16 0a8 8 0 1 0-16 0' },
                        { t: 'geo-circumcircle' as GeoTool, label: 'Ngoại tiếp (O)', icon: 'M12 12m-9 0a9 9 0 1 0 18 0a9 9 0 1 0-18 0M12 4l7 13H5z' },
                        { t: 'geo-incircle' as GeoTool, label: 'Nội tiếp (I)', icon: 'M12 3l9 16H3zM12 14m-4 0a4 4 0 1 0 8 0a4 4 0 1 0-8 0' },
                        { t: 'geo-excircle' as GeoTool, label: 'Bàng tiếp', icon: 'M4 18l8-13 8 13M12 14m-4.5 0a4.5 4.5 0 1 0 9 0a4.5 4.5 0 1 0-9 0' },
                        { t: 'geo-mixtilinear' as GeoTool, label: 'Mixtilinear', icon: 'M12 12m-8 0a8 8 0 1 0 16 0a8 8 0 1 0-16 0M12 15m-4 0a4 4 0 1 0 8 0a4 4 0 1 0-8 0' },
                        { t: 'geo-pedal' as GeoTool, label: 'Đường tròn Pedal', icon: 'M12 12m-6 0a6 6 0 1 0 12 0a6 6 0 1 0-12 0M6 12h12M12 6v12' },
                        { t: 'geo-ninepoint' as GeoTool, label: '9 điểm Euler', icon: 'M12 12m-7 0a7 7 0 1 0 14 0a7 7 0 1 0-14 0M12 5m-1.3 0a1.3 1.3 0 1 0 2.6 0a1.3 1.3 0 1 0-2.6 0M6 15.5m-1.3 0a1.3 1.3 0 1 0 2.6 0a1.3 1.3 0 1 0-2.6 0M18 15.5m-1.3 0a1.3 1.3 0 1 0 2.6 0a1.3 1.3 0 1 0-2.6 0' },
                        { t: 'geo-tangent' as GeoTool, label: 'Hai tiếp tuyến', icon: 'M15 12m-6 0a6 6 0 1 0 12 0a6 6 0 1 0-12 0M3 12l12-7M3 12l12 7' },
                        { t: 'geo-ninepointcenter' as GeoTool, label: 'Tâm Euler N', icon: 'M12 12m-6 0a6 6 0 1 0 12 0a6 6 0 1 0-12 0M12 12m-1.5 0a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0-3 0' },
                        { t: 'geo-orthocenter' as GeoTool, label: 'Trực tâm H', icon: 'M12 3l9 16H3zM12 3v16' },
                        { t: 'geo-incenter' as GeoTool, label: 'Tâm nội tiếp I', icon: 'M12 3l9 16H3zM12 14m-1.8 0a1.8 1.8 0 1 0 3.6 0a1.8 1.8 0 1 0-3.6 0' },
                      ],
                    },
                    {
                      gid: 'centers',
                      title: 'Tam giác',
                      icon: 'M12 3l9 16H3z',
                      items: [
                        { t: 'geo-triangle-fill' as GeoTool, label: 'Tô màu tam giác', icon: 'M12 3l9 16H3zM12 9l4 7H8z' },
                        { t: 'geo-circumcenter' as GeoTool, label: 'Tâm ngoại tiếp O', icon: 'M12 12m-8 0a8 8 0 1 0 16 0a8 8 0 1 0-16 0M12 12m-1.8 0a1.8 1.8 0 1 0 3.6 0a1.8 1.8 0 1 0-3.6 0' },
                        { t: 'geo-centroid' as GeoTool, label: 'Trọng tâm G', icon: 'M12 3l9 16H3zM12 13m-2 0a2 2 0 1 0 4 0a2 2 0 1 0-4 0' },
                        { t: 'geo-lemoine' as GeoTool, label: 'Điểm Lemoine K', icon: 'M12 3l9 16H3zM12 11l3 6H9z' },
                        { t: 'geo-kosnita' as GeoTool, label: 'Điểm Kosnita', icon: 'M12 4l7 14H5zM12 13m-2 0a2 2 0 1 0 4 0a2 2 0 1 0-4 0' },
                        { t: 'geo-feuerbach' as GeoTool, label: 'Điểm Feuerbach', icon: 'M12 12m-7 0a7 7 0 1 0 14 0a7 7 0 1 0-14 0M12 15m-3 0a3 3 0 1 0 6 0a3 3 0 1 0-6 0' },
                        { t: 'geo-antisteiner' as GeoTool, label: 'Điểm Anti-Steiner', icon: 'M12 12m-7 0a7 7 0 1 0 14 0a7 7 0 1 0-14 0M12 5m-2 0a2 2 0 1 0 4 0a2 2 0 1 0-4 0' },
                      ],
                    },
                    {
                      gid: 'advanced',
                      title: 'Nâng cao',
                      icon: 'M7.5 12m-4.8 0a4.8 4.8 0 1 0 9.6 0a4.8 4.8 0 1 0-9.6 0M16.5 12m-4.8 0a4.8 4.8 0 1 0 9.6 0a4.8 4.8 0 1 0-9.6 0M12 2.5v19',
                      items: [
                        { t: 'geo-invert' as GeoTool, label: 'Nghịch đảo điểm', icon: 'M10 12m-5.5 0a5.5 5.5 0 1 0 11 0a5.5 5.5 0 1 0-11 0M10 12h11.5M13.5 12m-1.2 0a1.2 1.2 0 1 0 2.4 0a1.2 1.2 0 1 0-2.4 0M19.5 12m-1.2 0a1.2 1.2 0 1 0 2.4 0a1.2 1.2 0 1 0-2.4 0' },
                        { t: 'geo-polar' as GeoTool, label: 'Cực & Đối cực', icon: 'M12 12m-6 0a6 6 0 1 0 12 0a6 6 0 1 0-12 0M3 6l18 12M19 6m-1.5 0a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0-3 0' },
                        { t: 'geo-spiral' as GeoTool, label: 'Vị tự / Vị tự quay', icon: 'M12 12m-2 0a2 2 0 1 0 4 0a2 2 0 1 0-4 0M12 12a4 4 0 0 1 4-4a6 6 0 0 1 6 6a8 8 0 0 1-8 8' },
                        { t: 'geo-reflect-point' as GeoTool, label: 'Đối xứng tâm', icon: 'M5 19L19 5M12 12m-2.2 0a2.2 2.2 0 1 0 4.4 0a2.2 2.2 0 1 0-4.4 0' },
                        { t: 'geo-reflect-line' as GeoTool, label: 'Đối xứng trục', icon: 'M12 3v18M5 12m-2 0a2 2 0 1 0 4 0a2 2 0 1 0-4 0M19 12m-2 0a2 2 0 1 0 4 0a2 2 0 1 0-4 0' },
                        { t: 'geo-radicalaxis' as GeoTool, label: 'Trục đẳng phương', icon: 'M7.5 12m-4.8 0a4.8 4.8 0 1 0 9.6 0a4.8 4.8 0 1 0-9.6 0M16.5 12m-4.8 0a4.8 4.8 0 1 0 9.6 0a4.8 4.8 0 1 0-9.6 0M12 2.5v19' },
                      ],
                    },
                    {
                      gid: 'measure',
                      title: 'Đo',
                      icon: 'M4 16L16 4M7 13l2 2M10 10l2 2M13 7l2 2',
                      items: [
                        { t: 'geo-measure-len' as GeoTool, label: 'Đo độ dài', icon: 'M4 16L16 4M7 13l2 2M10 10l2 2M13 7l2 2' },
                        { t: 'geo-measure-angle' as GeoTool, label: 'Đo góc', icon: 'M4 19h16M4 19L16 5M11 19a7 7 0 0 0-2.2-5.1' },
                      ],
                    },
                  ]).map((grp) => {
                    const activeItem = grp.items.find((i) => i.t === tool);
                    const isGroupActive = !!activeItem;
                    const lastTool = lastGeoToolByGroup[grp.gid];
                    const displayItem = activeItem || grp.items.find((i) => i.t === lastTool) || grp.items[0];
                    return (
                      <div
                        key={grp.gid}
                        className="studio-di-anchor"
                        onMouseEnter={() => setDiFlyout(grp.gid)}
                      >
                        <button
                          type="button"
                          data-di-active={isGroupActive ? '1' : undefined}
                          className={`studio-btn studio-icon-btn ${isGroupActive ? 'active' : ''}`}
                          title={`${grp.title} (${displayItem.label})`}
                          onClick={() => {
                            if (!isGroupActive) {
                              setTool(displayItem.t);
                              setGeoPendingIds([]);
                            }
                            setDiFlyout((f) => (f === grp.gid ? null : grp.gid));
                          }}
                        >
                          <Icon d={displayItem.icon} size={15} />
                          <span className="studio-di-corner-caret" />
                        </button>
                        {diFlyout === grp.gid && (
                          <div className="studio-di-flyout" onClick={(e) => e.stopPropagation()}>
                            <div style={{ fontWeight: 700, fontSize: '0.7rem', opacity: 0.65, padding: '2px 8px', textTransform: 'uppercase', letterSpacing: '0.04em' }}>{grp.title}</div>
                            {grp.items.map((it) => (
                              <button
                                key={it.t}
                                type="button"
                                className={`studio-geo-dd-item ${tool === it.t ? 'active' : ''}`}
                                style={{ justifyContent: 'space-between', gap: 8 }}
                                onClick={() => {
                                  setTool(it.t);
                                  setGeoPendingIds([]);
                                  setLastGeoToolByGroup((prev) => ({ ...prev, [grp.gid]: it.t }));
                                  setDiFlyout(null);
                                }}
                              >
                                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                                  <Icon d={it.icon} size={14} />
                                  <span>{it.label}</span>
                                </span>
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </>
              )}

              {modeTab === 'math' && (
                <>
                  <button type="button" className={`studio-btn studio-icon-btn ${tool === 'math' ? 'active' : ''}`} title="Chèn công thức / đoạn LaTeX (gõ như comment SMP)" onClick={() => { setTool('math'); setDiFlyout(null); }}><span style={{ fontWeight: 700 }}>fx</span></button>
                  <div className="studio-di-anchor">
                    <button
                      type="button"
                      className={`studio-btn studio-icon-btn ${diFlyout === 'math-layout' ? 'active' : ''}`}
                      title="Bố cục slide 1 chạm (PowerPoint / Beamer)"
                      onClick={() => setDiFlyout((f) => (f === 'math-layout' ? null : 'math-layout'))}
                    >
                      <Icon d="M3 5h18v14H3zM3 10h18M12 10v9" size={15} />
                      <span className="studio-di-corner-caret" />
                    </button>
                    {diFlyout === 'math-layout' && (
                      <div className="studio-di-flyout" style={{ minWidth: 210 }} onClick={(e) => e.stopPropagation()}>
                        <div style={{ fontWeight: 700, fontSize: '0.7rem', opacity: 0.65, padding: '2px 8px', textTransform: 'uppercase' }}>Bố cục slide</div>
                        {([
                          { id: 'title', label: 'Trang bìa', desc: 'Tiêu đề lớn + tác giả' },
                          { id: '1col', label: '1 cột nội dung', desc: 'Định lý & chứng minh' },
                          { id: '2col', label: '2 cột (Chữ + Hình)', desc: 'Chia đôi slide 16:9' },
                          { id: 'compare', label: '2 hộp song song', desc: 'So sánh 2 bổ đề / cách giải' },
                        ] as const).map((lay) => (
                          <button
                            key={lay.id}
                            type="button"
                            className="studio-geo-dd-item"
                            style={{ justifyContent: 'space-between', gap: 8 }}
                            onClick={() => {
                              const baseY = Math.max(40, -camera.y / camera.zoom + 48);
                              const blocks: MathBlock[] =
                                lay.id === 'title'
                                  ? [
                                      { id: uid('math'), x: 80, y: baseY + 80, width: 760, latex: doc.title || 'Bài giảng mới', fontSize: 30, color: '#009eb3' },
                                      { id: uid('math'), x: 80, y: baseY + 165, width: 480, latex: 'SMP · Olympiad Mathematics', fontSize: 16, color: '#475569' },
                                    ]
                                  : lay.id === '1col'
                                  ? [
                                      { id: uid('math'), x: 60, y: baseY + 20, width: 820, latex: '', fontSize: 18, color, boxKind: 'theorem' },
                                      { id: uid('math'), x: 60, y: baseY + 180, width: 820, latex: '', fontSize: 17, color, boxKind: 'solution' },
                                    ]
                                  : lay.id === '2col'
                                  ? [
                                      { id: uid('math'), x: 50, y: baseY + 20, width: 410, latex: '', fontSize: 17, color, boxKind: 'problem' },
                                      { id: uid('math'), x: 485, y: baseY + 20, width: 410, latex: '', fontSize: 17, color, boxKind: 'solution' },
                                    ]
                                  : [
                                      { id: uid('math'), x: 50, y: baseY + 20, width: 410, latex: '', fontSize: 17, color, boxKind: 'lemma' },
                                      { id: uid('math'), x: 485, y: baseY + 20, width: 410, latex: '', fontSize: 17, color, boxKind: 'theorem' },
                                    ];
                              commitScene((prev) => ({ ...prev, mathBlocks: [...prev.mathBlocks, ...blocks] }));
                              setSelectedMathId(blocks[0].id);
                              setDiFlyout(null);
                              notify(`Đã áp dụng bố cục: ${lay.label}`, 'success');
                            }}
                          >
                            <span>{lay.label}</span>
                          </button>
                        ))}
                        <div style={{ height: 1, background: 'rgba(15,23,42,0.08)', margin: '4px 0' }} />
                        <div style={{ fontWeight: 700, fontSize: '0.7rem', opacity: 0.65, padding: '2px 8px', textTransform: 'uppercase' }}>Theme Beamer</div>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, padding: '2px 6px 4px' }}>
                          {([
                            { id: 'smp', label: 'SMP', c: '#009eb3' },
                            { id: 'madrid', label: 'Madrid', c: '#3b42c4' },
                            { id: 'berlin', label: 'Berlin', c: '#2b328a' },
                            { id: 'metropolis', label: 'Metropolis', c: '#eb811b' },
                            { id: 'cambridge', label: 'Cambridge', c: '#a81d1d' },
                          ] as const).map((th) => (
                            <button
                              key={th.id}
                              type="button"
                              className={`studio-btn ${beamerThemeId === th.id ? 'active' : ''}`}
                              style={{ height: 24, fontSize: '0.68rem', padding: '0 8px', gap: 5 }}
                              onClick={() => {
                                setBeamerThemeId(th.id);
                                try {
                                  const raw = localStorage.getItem('smp_studio_beamer_meta_v1');
                                  const parsed = raw ? JSON.parse(raw) : {};
                                  parsed[doc.id] = { ...(parsed[doc.id] || { title: doc.title, author: 'SMP Author', org: 'SMP', date: '' }), theme: th.id };
                                  localStorage.setItem('smp_studio_beamer_meta_v1', JSON.stringify(parsed));
                                } catch {}
                                notify(`Đã đổi Theme: ${th.label}`, 'info');
                              }}
                            >
                              <span style={{ width: 8, height: 8, borderRadius: '50%', background: th.c, display: 'inline-block' }} />
                              <span>{th.label}</span>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                  <div className="studio-di-anchor">
                    <button
                      type="button"
                      className={`studio-btn studio-icon-btn ${tool === 'theorem' ? 'active' : ''}`}
                      title="Khối Beamer (Bài toán / Bổ đề / Định lý / Lời giải)"
                      onClick={() => setDiFlyout((f) => (f === 'math-box' ? null : 'math-box'))}
                    >
                      <Icon d="M4 4h16v16H4zM8 9h8M8 13h8" size={15} />
                      <span className="studio-di-corner-caret" />
                    </button>
                    {diFlyout === 'math-box' && (
                      <div className="studio-di-flyout" onClick={(e) => e.stopPropagation()}>
                        <div style={{ fontWeight: 700, fontSize: '0.72rem', opacity: 0.7, padding: '2px 6px' }}>Chèn khối LaTeX</div>
                        {([
                          { k: 'problem', label: 'Bài toán' },
                          { k: 'lemma', label: 'Bổ đề' },
                          { k: 'theorem', label: 'Định lý' },
                          { k: 'solution', label: 'Lời giải' },
                        ] as const).map((bx) => (
                          <button
                            key={bx.k}
                            type="button"
                            className="studio-geo-dd-item"
                            style={{ justifyContent: 'flex-start', gap: 8 }}
                            onClick={() => {
                              const id = uid('math');
                              commitScene((prev) => ({
                                ...prev,
                                mathBlocks: [
                                  ...prev.mathBlocks,
                                  {
                                    id,
                                    x: Math.max(40, (stageRef.current?.clientWidth || 600) / 2 - camera.x - 160),
                                    y: Math.max(40, 120 - camera.y + prev.mathBlocks.length * 24),
                                    width: 340,
                                    latex: '',
                                    fontSize: 18,
                                    color,
                                    boxKind: bx.k,
                                  },
                                ],
                              }));
                              setSelectedMathId(id);
                              setDiFlyout(null);
                            }}
                          >
                            <Icon d="M4 4h16v16H4zM8 9h8M8 13h8" size={13} />
                            <span>{bx.label}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                  <div className="studio-di-anchor">
                    <button
                      type="button"
                      className="studio-btn studio-icon-btn"
                      title="Chèn nhanh ký hiệu Olympiad"
                      onClick={() => setDiFlyout((f) => (f === 'math-snip' ? null : 'math-snip'))}
                    >
                      <span style={{ fontWeight: 700, fontSize: '0.85rem' }}>Ω</span>
                    </button>
                    {diFlyout === 'math-snip' && (
                      <div className="studio-di-flyout" style={{ minWidth: 210 }} onClick={(e) => e.stopPropagation()}>
                        <div style={{ fontWeight: 700, fontSize: '0.72rem', opacity: 0.7, padding: '2px 6px' }}>Ký hiệu nhanh</div>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, padding: '2px 4px' }}>
                          {OLYMPIAD_SNIPPETS.map((sn) => (
                            <button
                              key={sn.label}
                              type="button"
                              className="studio-btn"
                              style={{ height: 26, padding: '0 8px', fontSize: '0.74rem' }}
                              onClick={() => { insertSnippet(sn.insert); setDiFlyout(null); }}
                            >
                              {sn.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </>
              )}

              <span className="studio-di-divider" />
              {/* Tier 3: Shared Tools (Order: Laser → Lasso → Eraser → Hand) */}
              <button type="button" data-di-active={tool === 'eraser' && eraserMode === 'laser' ? '1' : undefined} className={`studio-btn studio-icon-btn ${tool === 'eraser' && eraserMode === 'laser' ? 'active' : ''}`} title="Con trỏ Laser (trình chiếu)" onClick={() => { setTool('eraser'); setEraserMode('laser'); setDiFlyout(null); }}><Icon d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4" size={15} /></button>
              <button type="button" data-di-active={tool === 'lasso' ? '1' : undefined} className={`studio-btn studio-icon-btn ${tool === 'lasso' ? 'active' : ''}`} title="Lasso" onClick={() => { setTool('lasso'); setDiFlyout(null); }}><Icon d="M7 22a5 5 0 0 1-2-4M3.3 14A6.8 6.8 0 0 1 2 10c0-4.4 4.5-8 10-8s10 3.6 10 8-4.5 8-10 8a12 12 0 0 1-5-1M5 18a2 2 0 1 0 0-4 2 2 0 0 0 0 4z" size={15} /></button>
              <div className="studio-di-anchor">
                <button
                  type="button"
                  data-di-active={tool === 'eraser' && eraserMode !== 'laser' ? '1' : undefined}
                  className={`studio-btn studio-icon-btn ${tool === 'eraser' && eraserMode !== 'laser' ? 'active' : ''}`}
                  title="Tẩy (bấm lại để chọn: Quét / Chính xác)"
                  onClick={() => {
                    if (tool === 'eraser' && eraserMode !== 'laser') setDiFlyout((f) => (f === 'eraser' ? null : 'eraser'));
                    else { setTool('eraser'); setEraserMode('stroke'); setDiFlyout(null); }
                  }}
                >
                  <Icon d="m7 21-4.3-4.3c-1-1-1-2.5 0-3.4l9.6-9.6c1-1 2.5-1 3.4 0l5.6 5.6c1 1 1 2.5 0 3.4L13 21M22 21H7" size={15} />
                </button>
                {diFlyout === 'eraser' && (
                  <div className="studio-di-flyout" onClick={(e) => e.stopPropagation()}>
                    <div style={{ fontWeight: 700, fontSize: '0.72rem', opacity: 0.7, padding: '2px 6px' }}>Chế độ Tẩy</div>
                    {([
                      { m: 'stroke', label: 'Xóa cả nét', icon: 'm7 21-4.3-4.3c-1-1-1-2.5 0-3.4l9.6-9.6c1-1 2.5-1 3.4 0l5.6 5.6c1 1 1 2.5 0 3.4L13 21M22 21H7' },
                      { m: 'pixel', label: 'Tẩy chính xác', icon: 'M12 12m-5 0a5 5 0 1 0 10 0a5 5 0 1 0-10 0' },
                    ] as const).map((it) => (
                      <button
                        key={it.m}
                        type="button"
                        className={`studio-geo-dd-item ${eraserMode === it.m ? 'active' : ''}`}
                        style={{ justifyContent: 'flex-start', gap: 8 }}
                        onClick={() => { setEraserMode(it.m); setTool('eraser'); setDiFlyout(null); }}
                      >
                        <Icon d={it.icon} size={14} />
                        <span>{it.label}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      )}

      {showDashboard && (
        <div className={`smp-dash-motion-layer ${dashReceding ? 'is-receding' : ''} ${dashSlideIn ? 'is-entering' : ''}`}>
        <StudioDashboard
          notebooks={notebooks}
          trashCount={trashNotebooks.length}
          folders={folders}
          folderColors={folderColors}
          onChangeFolderColor={(name, c) => saveFolderColors({ ...folderColors, [name]: c })}
          onReorderFolders={(next) => saveFolders(next)}
          savedLemmas={savedLemmas}
          onDeleteLemma={(id) => persistLemmas(savedLemmas.filter((l) => l.id !== id))}
          onRenameLemma={(id, title) => persistLemmas(savedLemmas.map((l) => (l.id === id ? { ...l, title } : l)))}
          onOpenLemma={async (id) => {
            const lem = savedLemmas.find((l) => l.id === id);
            if (!lem) return;
            const nbDoc = createEmptyDocument(lem.title);
            nbDoc.folder = 'Bổ đề';
            nbDoc.strokes = lem.strokes.map((s) => ({ ...s, id: uid('ink') }));
            nbDoc.diagrams = lem.diagrams.map((d) => ({ ...d, id: uid('dg') }));
            nbDoc.mathBlocks = lem.mathBlocks.map((m) => ({ ...m, id: uid('mb') }));
            nbDoc.geoObjects = lem.geoObjects;
            await saveDocument(nbDoc);
            setNotebooks(await listDocuments());
            invalidateStrokeCache();
            historyRef.current.clear();
            setDoc(nbDoc);
            setShowDashboard(false);
          }}
          onCreateFolder={(name) => {
            if (!folders.includes(name)) saveFolders([...folders, name]);
          }}
          onCloseDashboard={() => setShowDashboard(false)}
          darkUi={darkUi}
          onToggleDarkUi={(e) => {
            const next = !document.body.classList.contains('dark-mode');
            const applyTheme = () => {
              document.body.classList.toggle('dark-mode', next);
              document.documentElement.classList.toggle('dark-mode', next);
              setDarkUi(next);
              try { localStorage.setItem('smp_studio_theme', next ? 'dark' : 'light'); } catch {}
              window.dispatchEvent(new Event('resize'));
            };
            const rect = e?.currentTarget?.getBoundingClientRect();
            const x = rect ? rect.left + rect.width / 2 : window.innerWidth / 2;
            const y = rect ? rect.top + rect.height / 2 : window.innerHeight / 2;
            const maxR = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
            const docAny = document as any;
            if (typeof docAny.startViewTransition === 'function' && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
              const vt = docAny.startViewTransition(applyTheme);
              vt.ready?.then(() => {
                document.documentElement.animate(
                  { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${maxR}px at ${x}px ${y}px)`] },
                  { duration: 420, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', pseudoElement: '::view-transition-new(root)' }
                );
              }).catch(() => {});
            } else {
              applyTheme();
            }
          }}
          smartInkAutoLabel={smartInkAutoLabel}
          onToggleSmartInkAutoLabel={() => {
            setSmartInkAutoLabel((v) => {
              const next = !v;
              try { localStorage.setItem('smp_smart_ink_auto_label', next ? '1' : '0'); } catch {}
              return next;
            });
          }}
          onShowQuickGuide={() => {
            setShowQuickGuide(true);
          }}
          onShareNotebook={async (id) => {
            const loaded = await loadDocument(id);
            if (!loaded) return;
            try {
              const payload = {
                title: loaded.title,
                pageMode: loaded.pageMode,
                paperStyle: loaded.paperStyle,
                strokes: loaded.strokes,
                diagrams: loaded.diagrams,
                geoObjects: loaded.geoObjects,
                mathBlocks: loaded.mathBlocks,
              };
              const b64 = btoa(unescape(encodeURIComponent(JSON.stringify(payload))));
              const url = `${window.location.origin}${window.location.pathname}#smp=${encodeURIComponent(b64)}`;
              await navigator.clipboard.writeText(url);
              notify(`Đã copy link chia sẻ "${loaded.title}"!`, 'success');
            } catch {
              notify('Không thể tạo link chia sẻ.', 'error');
            }
          }}
          onExportNotebookPdf={async (id) => {
            try {
              const loaded = await loadDocument(id);
              if (!loaded) {
                notify('Không tìm thấy sổ để xuất PDF');
                return;
              }
              notify(`Đang tạo PDF: ${loaded.title}...`);
              await exportDocumentToMultiPagePDF(loaded, `${loaded.title || 'smp-studio'}.pdf`, { hideDraft });
              notify('✓ Đã xuất PDF theo từng trang!');
            } catch (err) {
              console.error('PDF export error:', err);
              notify('Xuất PDF thất bại — vui lòng thử lại');
            }
          }}
          onOpenNotebook={async (id) => {
            const loaded = await loadDocument(id);
            if (!loaded) return;
            const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
            invalidateStrokeCache();
            historyRef.current.clear();
            setDoc(loaded);
            if (reduced) {
              setShowDashboard(false);
              return;
            }
            if (bookMorphTimerRef.current) window.clearTimeout(bookMorphTimerRef.current);
            setDashSlideIn(false);
            setDashReceding(true);
            bookMorphTimerRef.current = window.setTimeout(() => {
              setShowDashboard(false);
              setDashReceding(false);
            }, 220);
          }}
          onCreateNotebook={async (mode, folder, opts) => {
            const defaultTitle = mode === 'beamer' ? `Bài giảng mới ${notebooks.length + 1}` : `Sổ mới ${notebooks.length + 1}`;
            const fresh = createEmptyDocument(opts?.title?.trim() || defaultTitle);
            fresh.pageMode = mode;
            if (opts?.paperStyle) fresh.paperStyle = opts.paperStyle;
            else if (mode === 'beamer') fresh.paperStyle = 'blank';
            if (folder) fresh.folder = folder;
            if (mode === 'beamer') {
              const outlineId = opts?.beamerOutline || 'lecture';
              const outlineSlides =
                outlineId === 'lecture'
                  ? ['Trang bìa', 'Mục lục', 'Định nghĩa', 'Định lý & chứng minh', 'Ví dụ', 'Bài tập']
                  : outlineId === 'solutions'
                  ? ['Trang bìa', 'Đề bài', 'Phân tích ý tưởng', 'Lời giải chi tiết', 'Mở rộng']
                  : ['Trang bìa', 'Đặt vấn đề', 'Kết quả chính', 'Chứng minh', 'Kết luận'];
              const tId = opts?.beamerTheme || 'smp';
              const authorText = opts?.beamerAuthor?.trim() || 'SMP Author';
              const orgText = opts?.beamerOrg?.trim() || 'SMP';
              const dateText = opts?.beamerDate?.trim() || new Date().toLocaleDateString('vi-VN');
              const slideH = 630;
              const totalSlides = outlineSlides.length;

              const titleBg = renderBeamerChromePng(tId, true);
              const contentBg = renderBeamerChromePng(tId, false);

              fresh.pages = outlineSlides.map((label, i) => ({
                id: uid(`slide_${i}`),
                label: `${i + 1}. ${label}`,
                bgImageDataUrl: i === 0 ? titleBg : contentBg,
              }));
              fresh.activePageIndex = 0;

              // ALL text (Title, Author/Org/Date, Frame Headers, Body & Footer) are 100% editable LaTeX mathBlocks!
              fresh.mathBlocks = outlineSlides.flatMap((secTitle, idx) => {
                const y0 = idx * slideH;
                const footerBlock: MathBlock = {
                  id: uid('mb_ftr'),
                  x: 28,
                  y: y0 + slideH - 28,
                  width: 1040,
                  latex: `${authorText} · ${orgText}   —   ${fresh.title || 'Bài giảng mới'}   (${idx + 1}/${totalSlides})`,
                  fontSize: 12,
                  color: '#64748b',
                };
                if (idx === 0) {
                  return [
                    { id: uid('mb_title'), x: 108, y: y0 + 174, width: 890, latex: fresh.title || 'Bài giảng mới', fontSize: 36, color: '#ffffff' },
                    { id: uid('mb_meta'), x: 84, y: y0 + 324, width: 680, latex: `${authorText}\n${orgText}\n${dateText}`, fontSize: 18, color: '#1e293b' },
                    footerBlock,
                  ];
                }
                const headerBlock: MathBlock = {
                  id: uid('mb_hdr'),
                  x: 40,
                  y: y0 + 22,
                  width: 980,
                  latex: `${idx}. ${secTitle}`,
                  fontSize: 24,
                  color: '#ffffff',
                };
                if (idx === 1 && outlineId === 'lecture') {
                  const toc = outlineSlides.slice(1).map((s, k) => `${k + 1}. ${s}`).join('\n');
                  return [
                    headerBlock,
                    { id: uid('mb_toc'), x: 60, y: y0 + 114, width: 980, latex: toc, fontSize: 20, color: '#0f172a' },
                    footerBlock,
                  ];
                }
                const boxKind =
                  secTitle.includes('Định lý') || secTitle.includes('Kết quả')
                    ? ('theorem' as const)
                    : secTitle.includes('Đề bài') || secTitle.includes('Bài tập')
                    ? ('problem' as const)
                    : secTitle.includes('Lời giải') || secTitle.includes('Chứng minh')
                    ? ('solution' as const)
                    : ('lemma' as const);
                return [
                  headerBlock,
                  { id: uid('mb_body'), x: 60, y: y0 + 114, width: 980, latex: '', fontSize: 19, color: '#0f172a', boxKind },
                  footerBlock,
                ];
              });

              // Generate real Slide 1 thumbnail (chrome + editable title/author) for Dashboard cover
              renderPageThumbnails(fresh, { thumbWidth: 280 }).then((urls) => {
                if (urls[0]) {
                  try {
                    const rawT = localStorage.getItem('smp_studio_page1_thumbs_v1');
                    const mapT = rawT ? JSON.parse(rawT) : {};
                    mapT[fresh.id] = { imgDataUrl: urls[0], paperStyle: 'blank', pageMode: 'beamer' };
                    localStorage.setItem('smp_studio_page1_thumbs_v1', JSON.stringify(mapT));
                  } catch {}
                }
              });
            }
            if (mode === 'a4' && opts?.coverColor) {
              const bgHex = opts.coverColor;
              const isLight = ['#f1f5f9', '#f8fafc', '#ffffff'].includes(bgHex.toLowerCase());
              const spineHex = isLight ? '#e2e8f0' : 'rgba(15,23,42,0.34)';
              const textHex = isLight ? '#009eb3' : '#ffffff';
              const off = document.createElement('canvas');
              off.width = 840;
              off.height = 1188;
              const octx = off.getContext('2d');
              let coverDataUrl = '';
              if (octx) {
                octx.fillStyle = bgHex;
                octx.fillRect(0, 0, 840, 1188);
                octx.fillStyle = spineHex;
                octx.fillRect(0, 0, 76, 1188);
                octx.strokeStyle = isLight ? 'rgba(15,23,42,0.12)' : 'rgba(255,255,255,0.14)';
                octx.lineWidth = 2;
                octx.beginPath();
                octx.moveTo(76, 0);
                octx.lineTo(76, 1188);
                octx.stroke();
                octx.fillStyle = textHex;
                octx.font = '700 46px "JetBrains Mono", monospace';
                octx.fillText(fresh.title || 'Sổ mới', 132, 220, 640);
                coverDataUrl = off.toDataURL('image/png');
              }
              fresh.pages = [
                { id: uid('pg_cover'), label: 'Trang bìa', bgImageDataUrl: coverDataUrl },
                { id: uid('pg_1'), label: 'Trang 2' },
              ];
              fresh.activePageIndex = 0;
              try {
                const rawT = localStorage.getItem('smp_studio_page1_thumbs_v1');
                const mapT = rawT ? JSON.parse(rawT) : {};
                mapT[fresh.id] = { imgDataUrl: coverDataUrl, paperStyle: fresh.paperStyle, pageMode: 'a4' };
                localStorage.setItem('smp_studio_page1_thumbs_v1', JSON.stringify(mapT));
              } catch {}
            }
            if (opts?.coverColor) {
              try {
                const raw = localStorage.getItem('smp_studio_nb_colors_v1');
                const parsed = raw ? JSON.parse(raw) : {};
                parsed[fresh.id] = opts.coverColor;
                localStorage.setItem('smp_studio_nb_colors_v1', JSON.stringify(parsed));
              } catch {}
            }
            if (mode === 'beamer') {
              try {
                const raw = localStorage.getItem('smp_studio_beamer_meta_v1');
                const parsed = raw ? JSON.parse(raw) : {};
                parsed[fresh.id] = {
                  theme: opts?.beamerTheme || 'smp',
                  title: fresh.title,
                  author: opts?.beamerAuthor || 'SMP Author',
                  org: opts?.beamerOrg || 'SMP',
                  date: opts?.beamerDate || '',
                };
                localStorage.setItem('smp_studio_beamer_meta_v1', JSON.stringify(parsed));
              } catch {}
            }
            await saveDocument(fresh);
            invalidateStrokeCache();
            historyRef.current.clear();
            setDoc(fresh);
            setNotebooks(await listDocuments());
            setShowDashboard(false);
          }}
          onImportPdf={() => {
            pdfInputRef.current?.click();
          }}
          onRenameNotebook={async (id, nextTitle) => {
            const target = await loadDocument(id);
            if (!target) return;
            target.title = nextTitle;
            await saveDocument(target);
            if (id === doc.id) setDoc((prev) => ({ ...prev, title: nextTitle }));
            setNotebooks(await listDocuments());
          }}
          onRenameFolder={async (oldName, newName) => {
            if (folders.includes(newName)) return;
            saveFolders(folders.map((f) => (f === oldName ? newName : f)));
            const all = await listDocuments();
            for (const m of all) {
              if (m.folder === oldName) {
                const full = await loadDocument(m.id);
                if (full) { full.folder = newName; await saveDocument(full); }
              }
            }
            if (doc.folder === oldName) setDoc((prev) => ({ ...prev, folder: newName }));
            setNotebooks(await listDocuments());
          }}
          onDeleteFolder={async (name) => {
            if (name === 'Nháp' || name === 'Bổ đề') return;
            saveFolders(folders.filter((f) => f !== name && !f.startsWith(name + '/')));
            const all = await listDocuments();
            for (const m of all) {
              if (m.folder === name) {
                const full = await loadDocument(m.id);
                if (full) { full.folder = ''; await saveDocument(full); }
              }
            }
            if (doc.folder === name) setDoc((prev) => ({ ...prev, folder: '' }));
            setNotebooks(await listDocuments());
          }}
          onDeleteNotebook={async (id) => {
            await softDeleteDocument(id);
            const [rest, trash] = await Promise.all([listDocuments(), listTrashDocuments()]);
            setNotebooks(rest);
            setTrashNotebooks(trash);
          }}
        />
        </div>
      )}

      {/* 4. 2-TAB PUBLISHING HUB POPOVER (Tài liệu | Mã nguồn) */}
      {showExportModal && (
        <div
          className="studio-settings-popover"
          role="dialog"
          aria-label="Xuất bản"
          style={{ width: 235, padding: 10, gap: 6 }}
        >
          <div style={{ display: 'flex', gap: 4 }}>
            <button type="button" className={`studio-btn ${exportTab === 'tex' ? 'active' : ''}`} style={{ flex: 1, height: 26, fontSize: '0.72rem', justifyContent: 'center' }} onClick={() => setExportTab('tex')}>Tài liệu</button>
            <button type="button" className={`studio-btn ${exportTab === 'tikz' ? 'active' : ''}`} style={{ flex: 1, height: 26, fontSize: '0.72rem', justifyContent: 'center' }} onClick={() => setExportTab('tikz')}>Mã nguồn</button>
          </div>
          <div style={{ height: 1, background: 'rgba(15, 23, 42, 0.1)', margin: '3px 2px' }} />
          {exportTab === 'tex' ? (
            <>
              <button
                type="button"
                className="studio-geo-dd-item"
                style={{ justifyContent: 'flex-start', gap: 8 }}
                onClick={async () => {
                  setShowExportModal(false);
                  try {
                    notify('Đang tạo PDF theo từng trang...');
                    await exportDocumentToMultiPagePDF(doc, `${doc.title || 'smp-studio'}.pdf`, { hideDraft });
                    notify('✓ Đã xuất PDF chuẩn từng trang!');
                  } catch (err) {
                    console.error('PDF export error:', err);
                    notify('Xuất PDF thất bại — vui lòng thử lại');
                  }
                }}
              >
                <Icon d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M12 18v-6M9.5 15.5L12 18l2.5-2.5" size={14} /><span>Tải PDF</span>
              </button>
              <button type="button" className="studio-geo-dd-item" style={{ justifyContent: 'flex-start', gap: 8 }} onClick={() => { if (staticCanvasRef.current) exportCanvasToPNG(staticCanvasRef.current, `${doc.title || 'smp-studio'}.png`); setShowExportModal(false); }}>
                <Icon d="M3 5h18v14H3zM8 10a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM21 15l-5-5L5 21" size={14} /><span>Tải ảnh PNG</span>
              </button>
              <div style={{ height: 1, background: 'rgba(128,128,128,0.18)', margin: '2px 4px' }} />
              <button
                type="button"
                className="studio-geo-dd-item"
                style={{ justifyContent: 'flex-start', gap: 8 }}
                onClick={() => {
                  try {
                    const payload = {
                      title: doc.title,
                      pageMode: doc.pageMode,
                      paperStyle: doc.paperStyle,
                      strokes: doc.strokes,
                      diagrams: doc.diagrams,
                      geoObjects: doc.geoObjects,
                      mathBlocks: doc.mathBlocks,
                    };
                    const b64 = btoa(unescape(encodeURIComponent(JSON.stringify(payload))));
                    const url = `${window.location.origin}${window.location.pathname}#smp=${encodeURIComponent(b64)}`;
                    navigator.clipboard?.writeText(url);
                    notify('✓ Đã copy Link chia sẻ bài làm tương tác!', 'success');
                  } catch {
                    notify('Bài quá lớn để tạo link trực tiếp, hãy dùng Lưu .smpnote.', 'error');
                  }
                  setShowExportModal(false);
                }}
              >
                <Icon d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" size={14} />
                <span>Chia sẻ Link</span>
              </button>
              <button type="button" className="studio-geo-dd-item" style={{ justifyContent: 'flex-start', gap: 8 }} onClick={() => { downloadTextFile(JSON.stringify(doc, null, 2), `${doc.title || 'smp-note'}.smpnote`, 'application/json'); setShowExportModal(false); }}>
                <Icon d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3" size={14} /><span>Lưu .smpnote</span>
              </button>
            </>
          ) : (
            <>
              <button type="button" className="studio-geo-dd-item" style={{ justifyContent: 'flex-start', gap: 8 }} onClick={() => { navigator.clipboard?.writeText(exportToTikZ(doc)); notify('✓ Đã copy mã TikZ!', 'success'); setShowExportModal(false); }}>
                <Icon d="M16 18l6-6-6-6M8 6l-6 6 6 6" size={14} /><span>Copy TikZ</span>
              </button>
              <button type="button" className="studio-geo-dd-item" style={{ justifyContent: 'flex-start', gap: 8 }} onClick={() => { navigator.clipboard?.writeText(doc.mathBlocks.map((m) => m.latex).filter(Boolean).join('\n')); notify('✓ Đã copy LaTeX / MathType!', 'success'); setShowExportModal(false); }}>
                <Icon d="M8 4H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2h-2" size={14} /><span>Copy MathType / LaTeX</span>
              </button>
              <button type="button" className="studio-geo-dd-item" style={{ justifyContent: 'flex-start', gap: 8 }} onClick={() => { downloadTextFile(exportToFullTex(doc), `${doc.title || 'smp-studio'}.tex`); setShowExportModal(false); }}>
                <Icon d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3" size={14} /><span>Tải file .tex</span>
              </button>
            </>
          )}
        </div>
      )}

      {/* GeoGebra-style Full-Height Rigid Geometry Sidebar (always slides out from LEFT; pushes left-docked toolbar) */}
      {modeTab === 'geo' && geoPanelOpen && !presentMode && (() => {
        return (
        <aside
          onClick={(e) => e.stopPropagation()}
          onPointerDown={(e) => e.stopPropagation()}
          style={{
            position: 'absolute',
            top: 46,
            left: 0,
            bottom: 0,
            width: 320,
            zIndex: 78,
            background: 'var(--studio-surface, rgba(255, 255, 255, 0.86))',
            backdropFilter: 'blur(14px) saturate(1.6)',
            WebkitBackdropFilter: 'blur(14px) saturate(1.6)',
            borderRight: '1px solid var(--studio-line, rgba(15, 23, 42, 0.12))',
            boxShadow: '8px 0 28px rgba(15, 23, 42, 0.08)',
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
            touchAction: 'pan-y',
            overscrollBehavior: 'contain',
            userSelect: 'none',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '11px 14px', borderBottom: '1px solid var(--studio-line, rgba(15, 23, 42, 0.1))', flexShrink: 0 }}>
            <span style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: '0.75rem', fontWeight: 700, letterSpacing: '0.03em', textTransform: 'uppercase', color: 'var(--studio-text, #0f172a)' }}>
              Công cụ Hình học
            </span>
            <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <button
                type="button"
                className={`studio-btn studio-icon-btn ${showHiddenGeo ? 'active' : ''}`}
                title={showHiddenGeo ? 'Tắt hiện mờ đối tượng đã ẩn' : 'Hiện mờ đối tượng đã ẩn (bấm để hiện lại)'}
                style={{ width: 28, height: 28 }}
                onClick={() => {
                  setShowHiddenGeo((v) => !v);
                  notify(!showHiddenGeo ? 'Đang hiện mờ các đối tượng đã ẩn — bấm vào để hiện lại' : 'Đã tắt hiện đối tượng ẩn');
                }}
              >
                <Icon d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7zM12 12m-3 0a3 3 0 1 0 6 0a3 3 0 1 0-6 0" size={14} />
              </button>
              <button
                type="button"
                className="studio-btn studio-icon-btn"
                title="Thu gọn bảng công cụ"
                style={{ width: 28, height: 28 }}
                onClick={() => setGeoPanelOpen(false)}
              >
                <Icon d="M15 18l-6-6 6-6" size={15} />
              </button>
            </div>
          </div>
          <div style={{ flex: 1, overflowY: 'auto', overflowX: 'hidden', padding: '12px 14px 28px', display: 'flex', flexDirection: 'column', gap: 12, touchAction: 'pan-y' }}>
            {([
              {
                title: 'Điểm',
                items: [
                  { t: 'select' as StudioTool, label: 'Bàn tay', icon: 'M18 11V6a2 2 0 0 0-2-2 2 2 0 0 0-2 2M14 10V4a2 2 0 0 0-2-2 2 2 0 0 0-2 2v2M10 10.5V6a2 2 0 0 0-2-2 2 2 0 0 0-2 2v8M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15' },
                  { t: 'geo-point' as StudioTool, label: 'Điểm tự do', icon: 'M12 12m-3 0a3 3 0 1 0 6 0a3 3 0 1 0-6 0' },
                  { t: 'geo-midpoint' as StudioTool, label: 'Trung điểm', icon: 'M4 12h16M12 12m-2.5 0a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0-5 0' },
                  { t: 'geo-intersect' as StudioTool, label: 'Giao điểm', icon: 'M4 20 20 4M4 4l16 16' },
                ],
              },
              {
                title: 'Đường',
                items: [
                  { t: 'geo-segment' as StudioTool, label: 'Đoạn thẳng', icon: 'M6 18L18 6M5 19m-2 0a2 2 0 1 0 4 0a2 2 0 1 0-4 0M19 5m-2 0a2 2 0 1 0 4 0a2 2 0 1 0-4 0' },
                  { t: 'geo-line' as StudioTool, label: 'Đường thẳng', icon: 'M2 22L22 2' },
                  { t: 'geo-ray' as StudioTool, label: 'Tia', icon: 'M5 19L22 2' },
                  { t: 'geo-perp' as StudioTool, label: 'Vuông góc', icon: 'M12 3v18M4 18h16M12 14h4v4' },
                  { t: 'geo-parallel' as StudioTool, label: 'Song song', icon: 'M4 17 18 3M6 21 20 7' },
                  { t: 'geo-bisector' as StudioTool, label: 'Trung trực', icon: 'M4 18h16M12 3v15' },
                  { t: 'geo-angle-bisector' as StudioTool, label: 'Phân giác', icon: 'M4 19h16M4 19L16 5M4 19l14-6' },
                  { t: 'geo-simson' as StudioTool, label: 'Simson', icon: 'M4 18L20 6' },
                  { t: 'geo-steiner' as StudioTool, label: 'Steiner', icon: 'M3 16L21 8M12 4v16' },
                  { t: 'geo-eulerline' as StudioTool, label: 'Đường Euler', icon: 'M3 21 21 3' },
                ],
              },
              {
                title: 'Đường tròn',
                items: [
                  { t: 'geo-circle' as StudioTool, label: 'Tâm & điểm', icon: 'M12 12m-8 0a8 8 0 1 0 16 0a8 8 0 1 0-16 0' },
                  { t: 'geo-circumcircle' as StudioTool, label: 'Ngoại tiếp', icon: 'M12 12m-9 0a9 9 0 1 0 18 0a9 9 0 1 0-18 0M12 4l7 13H5z' },
                  { t: 'geo-incircle' as StudioTool, label: 'Nội tiếp', icon: 'M12 3l9 16H3zM12 14m-4 0a4 4 0 1 0 8 0a4 4 0 1 0-8 0' },
                  { t: 'geo-excircle' as StudioTool, label: 'Bàng tiếp', icon: 'M4 18l8-13 8 13M12 14m-4.5 0a4.5 4.5 0 1 0 9 0a4.5 4.5 0 1 0-9 0' },
                  { t: 'geo-mixtilinear' as StudioTool, label: 'Mixtilinear', icon: 'M12 12m-8 0a8 8 0 1 0 16 0a8 8 0 1 0-16 0M12 15m-4 0a4 4 0 1 0 8 0a4 4 0 1 0-8 0' },
                  { t: 'geo-pedal' as StudioTool, label: 'Pedal', icon: 'M12 12m-6 0a6 6 0 1 0 12 0a6 6 0 1 0-12 0M6 12h12M12 6v12' },
                  { t: 'geo-ninepoint' as StudioTool, label: '9 điểm Euler', icon: 'M12 12m-7 0a7 7 0 1 0 14 0a7 7 0 1 0-14 0' },
                  { t: 'geo-tangent' as StudioTool, label: 'Tiếp tuyến', icon: 'M15 12m-6 0a6 6 0 1 0 12 0a6 6 0 1 0-12 0M3 12l12-7M3 12l12 7' },
                  { t: 'geo-ninepointcenter' as StudioTool, label: 'Tâm Euler N', icon: 'M12 12m-6 0a6 6 0 1 0 12 0a6 6 0 1 0-12 0M12 12m-1.5 0a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0-3 0' },
                  { t: 'geo-orthocenter' as StudioTool, label: 'Trực tâm H', icon: 'M12 3l9 16H3zM12 3v16' },
                  { t: 'geo-incenter' as StudioTool, label: 'Tâm I', icon: 'M12 3l9 16H3zM12 14m-1.8 0a1.8 1.8 0 1 0 3.6 0a1.8 1.8 0 1 0-3.6 0' },
                ],
              },
              {
                title: 'Tam giác',
                items: [
                  { t: 'geo-triangle-fill' as StudioTool, label: 'Tô tam giác', icon: 'M12 3l9 16H3zM12 9l4 7H8z' },
                  { t: 'geo-circumcenter' as StudioTool, label: 'Tâm O', icon: 'M12 12m-8 0a8 8 0 1 0 16 0a8 8 0 1 0-16 0M12 12m-1.8 0a1.8 1.8 0 1 0 3.6 0a1.8 1.8 0 1 0-3.6 0' },
                  { t: 'geo-centroid' as StudioTool, label: 'Trọng tâm G', icon: 'M12 3l9 16H3zM12 13m-2 0a2 2 0 1 0 4 0a2 2 0 1 0-4 0' },
                  { t: 'geo-lemoine' as StudioTool, label: 'Lemoine K', icon: 'M12 3l9 16H3zM12 11l3 6H9z' },
                  { t: 'geo-kosnita' as StudioTool, label: 'Kosnita', icon: 'M12 4l7 14H5zM12 13m-2 0a2 2 0 1 0 4 0a2 2 0 1 0-4 0' },
                  { t: 'geo-feuerbach' as StudioTool, label: 'Feuerbach', icon: 'M12 12m-7 0a7 7 0 1 0 14 0a7 7 0 1 0-14 0M12 15m-3 0a3 3 0 1 0 6 0a3 3 0 1 0-6 0' },
                  { t: 'geo-antisteiner' as StudioTool, label: 'Anti-Steiner', icon: 'M12 12m-7 0a7 7 0 1 0 14 0a7 7 0 1 0-14 0M12 5m-2 0a2 2 0 1 0 4 0a2 2 0 1 0-4 0' },
                ],
              },
              {
                title: 'Nâng cao & Đo',
                items: [
                  { t: 'geo-invert' as StudioTool, label: 'Nghịch đảo', icon: 'M10 12m-5.5 0a5.5 5.5 0 1 0 11 0a5.5 5.5 0 1 0-11 0M10 12h11.5' },
                  { t: 'geo-polar' as StudioTool, label: 'Cực & Đối cực', icon: 'M12 12m-6 0a6 6 0 1 0 12 0a6 6 0 1 0-12 0M3 6l18 12' },
                  { t: 'geo-spiral' as StudioTool, label: 'Vị tự / Quay', icon: 'M12 12m-2 0a2 2 0 1 0 4 0a2 2 0 1 0-4 0M12 12a4 4 0 0 1 4-4a6 6 0 0 1 6 6' },
                  { t: 'geo-reflect-point' as StudioTool, label: 'ĐX Tâm', icon: 'M5 19L19 5M12 12m-2.2 0a2.2 2.2 0 1 0 4.4 0a2.2 2.2 0 1 0-4.4 0' },
                  { t: 'geo-reflect-line' as StudioTool, label: 'ĐX Trục', icon: 'M12 3v18M5 12m-2 0a2 2 0 1 0 4 0a2 2 0 1 0-4 0M19 12m-2 0a2 2 0 1 0 4 0a2 2 0 1 0-4 0' },
                  { t: 'geo-radicalaxis' as StudioTool, label: 'Trục đẳng ph.', icon: 'M7.5 12m-4.8 0a4.8 4.8 0 1 0 9.6 0a4.8 4.8 0 1 0-9.6 0M16.5 12m-4.8 0a4.8 4.8 0 1 0 9.6 0a4.8 4.8 0 1 0-9.6 0M12 2.5v19' },
                  { t: 'geo-measure-len' as StudioTool, label: 'Đo độ dài', icon: 'M4 16L16 4M7 13l2 2M10 10l2 2' },
                  { t: 'geo-measure-angle' as StudioTool, label: 'Đo góc', icon: 'M4 19h16M4 19L16 5' },
                ],
              },
            ]).map((sec, secIdx, arr) => (
              <div
                key={sec.title}
                style={{
                  paddingBottom: secIdx < arr.length - 1 ? 12 : 0,
                  borderBottom: secIdx < arr.length - 1 ? '1px solid var(--studio-line, rgba(15, 23, 42, 0.1))' : 'none',
                }}
              >
                <div style={{ fontSize: '0.7rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--studio-text, #0f172a)', opacity: 0.95, marginBottom: 8, paddingLeft: 2 }}>
                  {sec.title}
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                  {sec.items.map((it) => (
                    <button
                      key={it.t}
                      type="button"
                      className={`studio-geo-dd-item ${tool === it.t ? 'active' : ''}`}
                      style={{ justifyContent: 'flex-start', gap: 6, padding: '7px 8px', fontSize: '0.74rem', borderRadius: 9, minWidth: 0 }}
                      onClick={() => {
                        setTool(it.t);
                        setGeoPendingIds([]);
                      }}
                    >
                      <Icon d={it.icon} size={13} />
                      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{it.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </aside>
        );
      })()}

      {showGeoHints && modeTab === 'geo' && !presentMode && typeof tool === 'string' && tool.startsWith('geo-') && GEO_HINTS[tool as GeoTool] && (
        <div className="studio-geo-hint-bar" role="status" aria-live="polite">
          <span className="hint-dot" />
          <span>{GEO_HINTS[tool as GeoTool]}</span>
          {GEO_TOTAL_STEPS[tool as GeoTool] && (
            <span className="hint-step">
              {geoPendingIds.length}/{GEO_TOTAL_STEPS[tool as GeoTool]}
            </span>
          )}
        </div>
      )}

      {presentMode && (
        <>
          <div className="smp-present-exit-zone">
            <button
              type="button"
              className="smp-present-exit-btn"
              title="Thoát trình chiếu (Esc)"
              aria-label="Thoát trình chiếu"
              onClick={exitPresentMode}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                <path d="M18 6 6 18M6 6l12 12" />
              </svg>
            </button>
          </div>
          <div className="smp-present-bottom-zone">
            <div className="smp-present-dock">
              <button
                type="button"
                className="smp-present-dock-btn"
                disabled={presentSlideIdx <= 0}
                title="Slide trước (←)"
                onClick={() => setPresentSlideIdx((i) => Math.max(0, i - 1))}
              >
                ←
              </button>
              <span className="smp-present-counter">
                {presentSlideIdx + 1} / {Math.max(1, doc.pages?.length || 1)}
              </span>
              <button
                type="button"
                className="smp-present-dock-btn"
                disabled={presentSlideIdx >= Math.max(1, doc.pages?.length || 1) - 1}
                title="Slide tiếp (→)"
                onClick={() => setPresentSlideIdx((i) => Math.min(Math.max(1, doc.pages?.length || 1) - 1, i + 1))}
              >
                →
              </button>
              <span className="smp-present-sep" />
              <button
                type="button"
                className={`smp-present-dock-btn ${tool === 'fountain' ? 'active' : ''}`}
                title="Bút viết giảng bài"
                onClick={() => { setModeTab('ink'); setTool('fountain'); }}
              >
                ✎
              </button>
              <button
                type="button"
                className={`smp-present-dock-btn ${tool === 'eraser' && eraserMode === 'laser' ? 'active' : ''}`}
                title="Tia Laser trình chiếu"
                onClick={() => { setEraserMode('laser'); setTool('eraser'); }}
              >
                ✦
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
