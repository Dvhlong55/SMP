// ========================================================
//   SMP Studio — 4-Layer Unified Scene Graph Types
// ========================================================

export interface Point2D {
  x: number;
  y: number;
}

export interface InkPoint {
  x: number;
  y: number;
  pressure: number;
  tiltX?: number;
  tiltY?: number;
  t?: number;
}

export interface CameraState {
  x: number;
  y: number;
  zoom: number; // 0.25 to 5.0
}

export type PaperStyle =
  | 'blank'
  | 'ruled'
  | 'grid'
  | 'graph'
  | 'dot'
  | 'margin-left'
  | 'margin-right'
  | 'margin-both'
  | 'cornell'
  | 'isometric'
  | 'oxy';
export type PageMode = 'infinite' | 'a4' | 'beamer';

export interface CreateNotebookOptions {
  title?: string;
  paperStyle?: PaperStyle;
  coverColor?: string;
  beamerTheme?: 'madrid' | 'berlin' | 'metropolis' | 'cambridge' | 'smp';
  beamerAuthor?: string;
  beamerOrg?: string;
  beamerDate?: string;
  beamerOutline?: 'lecture' | 'solutions' | 'report';
}

export type PenTool = 'fountain' | 'ballpoint' | 'highlighter';
export type InkLayer = 'clean' | 'draft';
export type StudyStatus = 'thinking' | 'solved' | 'review';

export type DiagramKind = 'rect' | 'ellipse' | 'diamond' | 'arrow' | 'line' | 'node';
export type DiagramStyle = 'sketchy' | 'academic';
export type TheoremKind = 'problem' | 'lemma' | 'theorem' | 'solution';

export type GeoTool =
  | 'geo-point'
  | 'geo-segment'
  | 'geo-line'
  | 'geo-ray'
  | 'geo-circle'
  | 'geo-midpoint'
  | 'geo-perp'
  | 'geo-parallel'
  | 'geo-bisector'
  | 'geo-angle-bisector'
  | 'geo-intersect'
  | 'geo-circumcircle'
  | 'geo-incircle'
  | 'geo-circumcenter'
  | 'geo-incenter'
  | 'geo-ninepoint'
  | 'geo-eulerline'
  | 'geo-radicalaxis'
  | 'geo-invert'
  | 'geo-tangent'
  | 'geo-polar'
  | 'geo-measure-len'
  | 'geo-measure-angle'
  | 'geo-orthocenter'
  | 'geo-centroid'
  | 'geo-lemoine'
  | 'geo-ninepointcenter'
  | 'geo-kosnita'
  | 'geo-feuerbach'
  | 'geo-excircle'
  | 'geo-mixtilinear'
  | 'geo-pedal'
  | 'geo-simson'
  | 'geo-steiner'
  | 'geo-antisteiner'
  | 'geo-spiral'
  | 'geo-reflect-point'
  | 'geo-reflect-line'
  | 'geo-triangle-fill'
  | 'geo-delete';

export type StudioTool =
  | 'select'
  | 'pan'
  | 'fountain'
  | 'ballpoint'
  | 'highlighter'
  | 'eraser'
  | 'lasso'
  | 'rect'
  | 'ellipse'
  | 'diamond'
  | 'arrow'
  | 'line'
  | 'node'
  | 'math'
  | 'theorem'
  | GeoTool;

// ── Layer 1: GoodNotes Ink ──────────────────────────────
export interface SnappedShape {
  kind: 'line' | 'circle' | 'polygon';
  points?: Point2D[];
  cx?: number;
  cy?: number;
  r?: number;
}

export interface InkStroke {
  id: string;
  tool: PenTool;
  color: string;
  size: number;
  opacity: number;
  points: InkPoint[];
  snapped?: SnappedShape;
  layer?: InkLayer;
}

// ── Layer 2: Excalidraw Diagrams ────────────────────────
export interface DiagramElement {
  id: string;
  kind: DiagramKind;
  x: number;
  y: number;
  w: number;
  h: number;
  strokeColor: string;
  fillColor: string;
  strokeWidth: number;
  style: DiagramStyle;
  seed: number;
  label?: string;
  dashed?: boolean;
  // Smart Arrow Binding (Excalidraw-style)
  startBindId?: string;
  endBindId?: string;
}

// ── Layer 3: GeoGebra Dynamic Euclidean Geometry ────────
export type GeoObject =
  | { id: string; kind: 'freePoint'; x: number; y: number; label: string; labelDx?: number; labelDy?: number; color?: string }
  | { id: string; kind: 'pointOnObject'; targetId: string; param: number; label: string; labelDx?: number; labelDy?: number; color?: string }
  | { id: string; kind: 'midpoint'; aId: string; bId: string; label: string; labelDx?: number; labelDy?: number; color?: string }
  | { id: string; kind: 'circleCenter'; circleId: string; label: string; labelDx?: number; labelDy?: number; color?: string }
  | { id: string; kind: 'specialPoint'; special: 'circumcenter' | 'incenter' | 'orthocenter' | 'centroid' | 'lemoine' | 'ninepointcenter' | 'kosnita' | 'feuerbach'; aId: string; bId: string; cId: string; label: string; labelDx?: number; labelDy?: number; color?: string }
  | { id: string; kind: 'intersection'; obj1Id: string; obj2Id: string; branch: 0 | 1; label: string; labelDx?: number; labelDy?: number; color?: string }
  | { id: string; kind: 'segment'; aId: string; bId: string; dashed?: boolean; color?: string; tickMarks?: 0 | 1 | 2 | 3; parallelArrow?: boolean }
  | { id: string; kind: 'line'; aId: string; bId: string; dashed?: boolean; color?: string }
  | { id: string; kind: 'ray'; aId: string; bId: string; dashed?: boolean; color?: string }
  | { id: string; kind: 'perpLine'; pointId: string; lineId: string; dashed?: boolean; rightAngle?: boolean; color?: string }
  | { id: string; kind: 'parallelLine'; pointId: string; lineId: string; dashed?: boolean; color?: string }
  | { id: string; kind: 'perpBisector'; aId: string; bId: string; dashed?: boolean; color?: string }
  | { id: string; kind: 'circleCenterPoint'; centerId: string; throughId: string; dashed?: boolean; color?: string }
  | { id: string; kind: 'circumcircle'; aId: string; bId: string; cId: string; dashed?: boolean; color?: string }
  | { id: string; kind: 'incircle'; aId: string; bId: string; cId: string; dashed?: boolean; color?: string }
  | { id: string; kind: 'excircle'; aId: string; bId: string; cId: string; dashed?: boolean; color?: string }
  | { id: string; kind: 'mixtilinearIncircle'; aId: string; bId: string; cId: string; dashed?: boolean; color?: string }
  | { id: string; kind: 'pedalCircle'; pId: string; aId: string; bId: string; cId: string; dashed?: boolean; color?: string }
  | { id: string; kind: 'simsonLine'; pId: string; aId: string; bId: string; cId: string; dashed?: boolean; color?: string }
  | { id: string; kind: 'steinerLine'; pId: string; aId: string; bId: string; cId: string; dashed?: boolean; color?: string }
  | { id: string; kind: 'antiSteinerPoint'; pId: string; aId: string; bId: string; cId: string; label: string; labelDx?: number; labelDy?: number; color?: string }
  | { id: string; kind: 'ninePointCircle'; aId: string; bId: string; cId: string; dashed?: boolean; color?: string }
  | { id: string; kind: 'eulerLine'; aId: string; bId: string; cId: string; dashed?: boolean; color?: string }
  | { id: string; kind: 'radicalAxis'; c1Id: string; c2Id: string; dashed?: boolean; color?: string }
  | { id: string; kind: 'invertPoint'; pointId: string; circleId: string; label: string; labelDx?: number; labelDy?: number; color?: string }
  | { id: string; kind: 'spiralSimPoint'; centerId: string; fromId: string; toId: string; pointId: string; label: string; labelDx?: number; labelDy?: number; color?: string }
  | { id: string; kind: 'reflectPoint'; centerId: string; pointId: string; label: string; labelDx?: number; labelDy?: number; color?: string }
  | { id: string; kind: 'reflectLine'; aId: string; bId: string; pointId: string; label: string; labelDx?: number; labelDy?: number; color?: string }
  | { id: string; kind: 'triangleFill'; aId: string; bId: string; cId: string; color?: string; opacity?: number }
  | { id: string; kind: 'angleBisectorLines'; l1Id: string; l2Id: string; dashed?: boolean; color?: string }
  | { id: string; kind: 'tangentLine'; pointId: string; circleId: string; branch: 0 | 1; dashed?: boolean; color?: string }
  | { id: string; kind: 'polarLine'; pointId: string; circleId: string; dashed?: boolean; color?: string }
  | { id: string; kind: 'polePoint'; lineId: string; circleId: string; label: string; labelDx?: number; labelDy?: number; color?: string }
  | { id: string; kind: 'lengthMeasure'; aId: string; bId: string; color?: string }
  | { id: string; kind: 'angleMeasure'; aId: string; bId: string; cId: string; color?: string };

// ── Layer 4: Superior Math & Document Blocks ────────────
export interface MathBlock {
  id: string;
  x: number;
  y: number;
  width: number;
  latex: string;
  fontSize: number;
  color: string;
  boxKind: 'none' | TheoremKind;
  title?: string;
}

// ── Unified Document & Persistence ──────────────────────
export interface StudioPage {
  id: string;
  bgImageDataUrl?: string;
  strokes: InkStroke[];
  diagrams: DiagramElement[];
  geoObjects: GeoObject[];
  mathBlocks: MathBlock[];
}

export interface StudioDocument {
  id: string;
  title: string;
  updatedAt: number;
  pageMode: PageMode;
  paperStyle: PaperStyle;
  status?: StudyStatus;
  tags?: string[];
  folder?: string;
  parentId?: string | null;
  sourcePost?: { title: string; url: string };
  bgImageDataUrl?: string;
  deletedAt?: number;
  strokes: InkStroke[];
  diagrams: DiagramElement[];
  geoObjects: GeoObject[];
  mathBlocks: MathBlock[];
  pages?: StudioPage[];
  activePageIndex?: number;
  customSheetW?: number;
  customSheetH?: number;
}

export interface SceneSnapshot {
  strokes: InkStroke[];
  diagrams: DiagramElement[];
  geoObjects: GeoObject[];
  mathBlocks: MathBlock[];
}

export interface StudioMeta {
  id: string;
  title: string;
  updatedAt: number;
  status?: StudyStatus;
  tags?: string[];
  folder?: string;
  parentId?: string | null;
  sourcePost?: { title: string; url: string };
  bgImageDataUrl?: string;
  deletedAt?: number;
}
