// ========================================================
//   SMP Studio — Local-First IndexedDB & Undo/Redo Engine
// ========================================================
import { openDB, type IDBPDatabase } from 'idb';
import type { SceneSnapshot, StudioDocument, StudioMeta } from './types';

const DB_NAME = 'smp_studio_db';
const DB_VERSION = 1;
const STORE_NAME = 'notebooks';

let dbPromise: Promise<IDBPDatabase> | null = null;

function getDB(): Promise<IDBPDatabase> {
  if (!dbPromise) {
    dbPromise = openDB(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
          store.createIndex('updatedAt', 'updatedAt');
        }
      },
    });
  }
  return dbPromise;
}

export function createEmptyDocument(
  title = 'Sổ tay Toán học mới',
  sourcePost?: { title: string; url: string }
): StudioDocument {
  return {
    id: 'doc_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6),
    title,
    updatedAt: Date.now(),
    pageMode: 'a4',
    paperStyle: 'dot',
    status: 'thinking',
    tags: [],
    sourcePost,
    strokes: [],
    diagrams: [],
    geoObjects: [],
    mathBlocks: [],
  };
}

export async function saveDocument(doc: StudioDocument): Promise<void> {
  try {
    const db = await getDB();
    await db.put(STORE_NAME, { ...doc, updatedAt: Date.now() });
  } catch (err) {
    console.warn('[SMP Studio] IndexedDB save warning:', err);
  }
}

export async function loadDocument(id: string): Promise<StudioDocument | null> {
  try {
    const db = await getDB();
    const doc = await db.get(STORE_NAME, id);
    return (doc as StudioDocument) || null;
  } catch {
    return null;
  }
}

export async function listDocuments(): Promise<StudioMeta[]> {
  try {
    const db = await getDB();
    const all = (await db.getAll(STORE_NAME)) as StudioDocument[];
    return all
      .map((d) => ({
        id: d.id,
        title: d.title,
        updatedAt: d.updatedAt,
        status: d.status || 'thinking',
        tags: d.tags || [],
        sourcePost: d.sourcePost,
      }))
      .sort((a, b) => b.updatedAt - a.updatedAt);
  } catch {
    return [];
  }
}

export async function deleteDocument(id: string): Promise<void> {
  try {
    const db = await getDB();
    await db.delete(STORE_NAME, id);
  } catch {
    // ignore
  }
}

// ── Structural-Sharing History Stack (Fast Undo/Redo) ──
// Because React state updates replace only the mutated layer array
// (e.g. strokes), storing references to unchanged arrays avoids deep-cloning
// 10,000+ ink strokes on every action.
export class StudioHistory {
  private undoStack: SceneSnapshot[] = [];
  private redoStack: SceneSnapshot[] = [];
  private readonly maxDepth: number;

  constructor(maxDepth = 80) {
    this.maxDepth = maxDepth;
  }

  push(snapshot: SceneSnapshot) {
    this.undoStack.push(snapshot);
    if (this.undoStack.length > this.maxDepth) {
      this.undoStack.shift();
    }
    this.redoStack.length = 0;
  }

  undo(current: SceneSnapshot): SceneSnapshot | null {
    const prev = this.undoStack.pop();
    if (!prev) return null;
    this.redoStack.push(current);
    return prev;
  }

  redo(current: SceneSnapshot): SceneSnapshot | null {
    const next = this.redoStack.pop();
    if (!next) return null;
    this.undoStack.push(current);
    return next;
  }

  canUndo(): boolean {
    return this.undoStack.length > 0;
  }

  canRedo(): boolean {
    return this.redoStack.length > 0;
  }

  clear() {
    this.undoStack.length = 0;
    this.redoStack.length = 0;
  }
}
