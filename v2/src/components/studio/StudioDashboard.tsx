// ========================================================
//   SMP Studio — 2-Column Academic Library Hub (macOS + SMP)
//   Collapsible Sidebar · Expandable Search · Minimal Covers
// ========================================================
import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { CreateNotebookOptions, PageMode, StudioMeta } from './types';
import { BEAMER_THEMES, CreateA4NotebookModal, CreateBeamerModal, PaperPatternSvg } from './CreateNotebookModals';

interface StudioDashboardProps {
  notebooks: StudioMeta[];
  trashCount: number;
  folders: string[];
  onOpenNotebook: (id: string, meta?: { rect?: DOMRect; coverUrl?: string; coverBg?: string; title?: string }) => void;
  onCreateNotebook: (mode: PageMode, folder?: string, opts?: CreateNotebookOptions) => void;
  onImportPdf: () => void;
  onDeleteNotebook: (id: string) => void;
  onRenameNotebook: (id: string, nextTitle: string) => void;
  onShareNotebook?: (id: string) => void;
  onExportNotebookPdf?: (id: string) => void;
  onCreateFolder: (name: string) => void;
  onRenameFolder: (oldName: string, newName: string) => void;
  onDeleteFolder: (name: string) => void;
  onReorderFolders?: (next: string[]) => void;
  savedLemmas?: Array<{
    id: string;
    title: string;
    createdAt: number;
    previewDataUrl?: string;
    strokes?: unknown[];
    diagrams?: unknown[];
    mathBlocks?: unknown[];
    geoObjects?: unknown[];
  }>;
  onDeleteLemma?: (id: string) => void;
  onRenameLemma?: (id: string, title: string) => void;
  onOpenLemma?: (id: string) => void;
  folderColors: Record<string, string>;
  onChangeFolderColor: (name: string, color: string) => void;
  onCloseDashboard: () => void;
  darkUi?: boolean;
  onToggleDarkUi?: (e?: React.MouseEvent<HTMLButtonElement>) => void;
  smartInkAutoLabel?: boolean;
  onToggleSmartInkAutoLabel?: () => void;
  onShowQuickGuide?: () => void;
}

const FOLDER_SWATCHES = ['#009eb3', '#0F172A', '#2563EB', '#15803D', '#7E22CE', '#0891B2'];

// Basic macOS + SMP cover palettes (calm academic tones)
const COVER_THEMES = [
  { bg: 'linear-gradient(155deg, #009eb3 0%, #009eb3 55%, #007d8f 100%)', brand: '#009eb3', pattern: 'rgba(255,255,255,0.22)' },
  { bg: 'linear-gradient(155deg, #334155 0%, #1E293B 55%, #0F172A 100%)', brand: '#0F172A', pattern: 'rgba(255,255,255,0.14)' },
  { bg: 'linear-gradient(155deg, #009eb3 0%, #009eb3 100%)', brand: '#007d8f', pattern: 'rgba(255,255,255,0.24)' },
  { bg: 'linear-gradient(155deg, #F8FAFC 0%, #E2E8F0 100%)', brand: '#009eb3', pattern: 'rgba(15,23,42,0.1)', light: true },
];

function getCoverTheme(id: string) {
  let hash = 0;
  for (let i = 0; i < id.length; i++) hash = (hash * 31 + id.charCodeAt(i)) >>> 0;
  return COVER_THEMES[hash % COVER_THEMES.length];
}

const FolderIcon = ({ color }: { color?: string }) => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill={color && color !== '#0F172A' && color !== '#F8FAFC' ? color : 'none'} stroke={color && color !== '#F8FAFC' ? color : 'currentColor'} strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
    <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
  </svg>
);

const MenuIcon = ({ d }: { d: string }) => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
    <path d={d} />
  </svg>
);

const DotsIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
    <circle cx="12" cy="5" r="1.8" />
    <circle cx="12" cy="12" r="1.8" />
    <circle cx="12" cy="19" r="1.8" />
  </svg>
);

const HamburgerIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
    <line x1="4" y1="6.5" x2="20" y2="6.5" />
    <line x1="4" y1="12" x2="20" y2="12" />
    <line x1="4" y1="17.5" x2="20" y2="17.5" />
  </svg>
);

const SearchIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="11" cy="11" r="7" />
    <line x1="20" y1="20" x2="16.2" y2="16.2" />
  </svg>
);

const QuickIcon = ({ kind }: { kind: 'a4' | 'beamer' | 'whiteboard' | 'pdf' }) => {
  if (kind === 'a4') {
    return (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
        <polyline points="14 2 14 8 20 8" />
        <line x1="8" y1="13" x2="16" y2="13" />
        <line x1="8" y1="17" x2="13" y2="17" />
      </svg>
    );
  }
  if (kind === 'beamer') {
    return (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
        <rect x="2" y="4" width="20" height="13" rx="2" />
        <line x1="8" y1="21" x2="16" y2="21" />
        <line x1="12" y1="17" x2="12" y2="21" />
      </svg>
    );
  }
  if (kind === 'whiteboard') {
    return (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 19l7-7 3 3-7 7-3-3z" />
        <path d="M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z" />
      </svg>
    );
  }
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="17 8 12 3 7 8" />
      <line x1="12" y1="3" x2="12" y2="15" />
    </svg>
  );
};

export const StudioDashboard: React.FC<StudioDashboardProps> = ({
  notebooks,
  trashCount,
  folders,
  onOpenNotebook,
  onCreateNotebook,
  onImportPdf,
  onDeleteNotebook,
  onRenameNotebook,
  onShareNotebook,
  onExportNotebookPdf,
  onCreateFolder,
  onRenameFolder,
  onDeleteFolder,
  onReorderFolders,
  savedLemmas = [],
  onDeleteLemma,
  onRenameLemma,
  onOpenLemma,
  folderColors,
  onChangeFolderColor,
  darkUi = false,
  onToggleDarkUi,
  smartInkAutoLabel = false,
  onToggleSmartInkAutoLabel,
  onShowQuickGuide,
}) => {
  const [selectedFolder, setSelectedFolder] = useState<string>('ALL');
  const [search, setSearch] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [createModal, setCreateModal] = useState<{ kind: 'a4' | 'beamer'; folder?: string } | null>(null);
  const [selectMode, setSelectMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [beamerMetaMap, setBeamerMetaMap] = useState<Record<string, { theme: string; title: string; author: string; org: string; date: string }>>(() => {
    try {
      const raw = localStorage.getItem('smp_studio_beamer_meta_v1');
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });
  const [page1Thumbs, setPage1Thumbs] = useState<Record<string, { imgDataUrl?: string; paperStyle?: any; pageMode?: string }>>(() => {
    try {
      const raw = localStorage.getItem('smp_studio_page1_thumbs_v1');
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });
  useEffect(() => {
    const syncThumbs = () => {
      try {
        const rawC = localStorage.getItem('smp_studio_nb_colors_v1');
        if (rawC) setNbColors(JSON.parse(rawC));
        const rawB = localStorage.getItem('smp_studio_beamer_meta_v1');
        if (rawB) setBeamerMetaMap(JSON.parse(rawB));
        const rawT = localStorage.getItem('smp_studio_page1_thumbs_v1');
        if (rawT) setPage1Thumbs(JSON.parse(rawT));
      } catch {}
    };
    syncThumbs();
    window.addEventListener('smp-thumb-updated', syncThumbs);
    return () => window.removeEventListener('smp-thumb-updated', syncThumbs);
  }, [notebooks]);
  const [showGlobalSettings, setShowGlobalSettings] = useState(false);
  const [updateStatus, setUpdateStatus] = useState<'idle' | 'checking' | 'latest' | 'available' | 'error'>('idle');
  const [updateVersion, setUpdateVersion] = useState<string>('');
  const handleCheckUpdate = async () => {
    setUpdateStatus('checking');
    const ctrl = new AbortController();
    const timer = window.setTimeout(() => ctrl.abort(), 6000);
    try {
      const res = await fetch(`/service-worker.js?t=${Date.now()}`, { cache: 'no-store', signal: ctrl.signal });
      window.clearTimeout(timer);
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const text = await res.text();
      const m = text.match(/CACHE_NAME\s*=\s*['"]([^'"]+)['"]/);
      const remoteVer = m ? m[1] : '';
      let currentVer = '';
      try {
        if ('caches' in window) {
          const keys = await caches.keys();
          const smpKeys = keys.filter((k) => k.startsWith('smp-cache-')).sort();
          currentVer = smpKeys[smpKeys.length - 1] || '';
        }
      } catch {}
      setUpdateVersion(remoteVer);
      if (remoteVer && (!currentVer || remoteVer !== currentVer)) {
        setUpdateStatus('available');
      } else {
        setUpdateStatus('latest');
      }
    } catch {
      window.clearTimeout(timer);
      setUpdateStatus('error');
    }
  };
  const handleApplyUpdate = async () => {
    try {
      if ('serviceWorker' in navigator) {
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(regs.map((r) => r.unregister()));
      }
      if ('caches' in window) {
        const keys = await caches.keys();
        await Promise.all(keys.map((k) => caches.delete(k)));
      }
    } catch {}
    const u = new URL(window.location.href);
    u.searchParams.set('_v', String(Date.now()));
    window.location.replace(u.toString());
  };
  const [showCreateMenu, setShowCreateMenu] = useState(false);
  const [nbColors, setNbColors] = useState<Record<string, string>>(() => {
    try {
      const raw = localStorage.getItem('smp_studio_nb_colors_v1');
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });
  const saveNbColor = (nbId: string, hex: string) => {
    setNbColors((prev) => {
      const next = { ...prev, [nbId]: hex };
      try { localStorage.setItem('smp_studio_nb_colors_v1', JSON.stringify(next)); } catch {}
      return next;
    });
  };
  const [sidebarOpen, setSidebarOpen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth > 768 : true
  );
  const [openMenu, setOpenMenu] = useState<{ kind: 'folder' | 'doc'; id: string } | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (searchOpen) {
      requestAnimationFrame(() => searchInputRef.current?.focus());
    }
  }, [searchOpen]);

  const closeSidebarOnMobile = () => {
    if (typeof window !== 'undefined' && window.innerWidth <= 768) {
      setSidebarOpen(false);
    }
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase().replace(/^#/, '');
    return notebooks.filter((nb) => {
      const nf = nb.folder || '';
      if (selectedFolder === 'UNFILED' && nf) return false;
      if (selectedFolder !== 'ALL' && selectedFolder !== 'UNFILED' && nf !== selectedFolder && !nf.startsWith(selectedFolder + '/')) return false;
      if (!q) return true;
      return (
        nb.title.toLowerCase().includes(q) ||
        nf.toLowerCase().includes(q) ||
        (nb.tags || []).some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [notebooks, selectedFolder, search]);

  const [dragFolder, setDragFolder] = useState<string | null>(null);
  const [dragOverFolder, setDragOverFolder] = useState<string | null>(null);
  const [quickLookLemmaId, setQuickLookLemmaId] = useState<string | null>(null);
  const quickLookLemma = quickLookLemmaId ? savedLemmas.find((l) => l.id === quickLookLemmaId) || null : null;
  const orderedFolders = folders;

  const moveFolder = (fromName: string, toIndex: number) => {
    const idx = folders.indexOf(fromName);
    if (idx === -1 || toIndex < 0 || toIndex >= folders.length || idx === toIndex) return;
    const next = [...folders];
    const [item] = next.splice(idx, 1);
    next.splice(toIndex, 0, item);
    onReorderFolders?.(next);
  };

  return (
    <div
      className="smp-dash"
      onClick={() => openMenu && setOpenMenu(null)}
    >
      {/* Mobile Backdrop */}
      <div
        className={`smp-dash-backdrop ${sidebarOpen ? 'open' : ''}`}
        onClick={() => setSidebarOpen(false)}
      />

      {/* Left Sidebar (macOS Light Frosted, Collapsible) */}
      <aside className={`smp-dash-sidebar ${sidebarOpen ? '' : 'collapsed'}`}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 2px' }}>
          <span
            style={{
              fontWeight: 700,
              fontSize: '1.12rem',
              letterSpacing: '-0.01em',
              color: 'var(--studio-text, #0F172A)',
              fontFamily: "'Playfair Display', 'STIX Two Text', Georgia, serif",
            }}
          >
            Studio
          </span>
        </div>

        <div style={{ position: 'relative' }}>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setShowCreateMenu((v) => !v);
            }}
            style={{
              width: '100%',
              padding: '10px 14px',
              borderRadius: 999,
              border: 'none',
              background: '#009eb3',
              color: '#fff',
              fontWeight: 700,
              fontSize: '0.84rem',
              cursor: 'pointer',
              textAlign: 'center',
              fontFamily: 'inherit',
              boxShadow: '0 4px 12px rgba(0, 158, 179, 0.28)',
              whiteSpace: 'nowrap',
            }}
          >
            + Tạo
          </button>
          {showCreateMenu && (
            <div
              className="studio-popover"
              onClick={(e) => e.stopPropagation()}
              style={{
                position: 'absolute',
                top: 'calc(100% + 6px)',
                left: 0,
                right: 0,
                borderRadius: 14,
                padding: 5,
                zIndex: 60,
                display: 'flex',
                flexDirection: 'column',
                gap: 2,
                fontSize: '0.78rem',
              }}
            >
              <button
                type="button"
                className="studio-geo-dd-item"
                style={{ justifyContent: 'flex-start', gap: 8, padding: '8px 10px' }}
                onClick={() => {
                  setShowCreateMenu(false);
                  setCreateModal({
                    kind: 'a4',
                    folder: selectedFolder !== 'ALL' && selectedFolder !== 'UNFILED' ? selectedFolder : undefined,
                  });
                  closeSidebarOnMobile();
                }}
              >
                <MenuIcon d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM12 11v6M9 14h6" />
                <span>Tạo sổ mới</span>
              </button>
              <button
                type="button"
                className="studio-geo-dd-item"
                style={{ justifyContent: 'flex-start', gap: 8, padding: '8px 10px' }}
                onClick={() => {
                  setShowCreateMenu(false);
                  const name = prompt('Tên thư mục mới:');
                  if (name && name.trim()) onCreateFolder(name.trim());
                }}
              >
                <MenuIcon d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2zM12 11v6M9 14h6" />
                <span>Tạo thư mục mới</span>
              </button>
            </div>
          )}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: '0.78rem' }}>
          {[
            { id: 'ALL', label: 'Tất cả tài liệu', count: notebooks.length },
            { id: 'UNFILED', label: 'Chưa phân loại', count: notebooks.filter((n) => !n.folder).length },
          ].map((sys) => (
            <button
              key={sys.id}
              type="button"
              className={`smp-dash-nav-item ${selectedFolder === sys.id ? 'active' : ''}`}
              onClick={() => {
                setSelectedFolder(sys.id);
                closeSidebarOnMobile();
              }}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '8px 10px',
                borderRadius: 10,
                border: 'none',
                fontWeight: selectedFolder === sys.id ? 600 : 400,
                cursor: 'pointer',
                textAlign: 'left',
                fontFamily: 'inherit',
                whiteSpace: 'nowrap',
              }}
            >
              <span>{sys.label}</span>
              <span style={{ opacity: 0.65 }}>{sys.count}</span>
            </button>
          ))}
        </div>

        <div className="smp-dash-section-label" style={{ fontSize: '0.68rem', fontWeight: 700, letterSpacing: '0.08em', padding: '4px 10px 0' }}>
          THƯ MỤC
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: '0.78rem', flex: 1 }}>
          {orderedFolders.map((f, fIdx) => {
            const parts = f.split('/');
            const depth = Math.max(0, parts.length - 1);
            const displayName = parts[parts.length - 1];
            const isProtected = f === 'Nháp' || f === 'Bổ đề';
            const nbCnt = notebooks.filter((n) => (n.folder || '') === f || (n.folder || '').startsWith(f + '/')).length;
            const cnt = f === 'Bổ đề' ? nbCnt + savedLemmas.length : nbCnt;
            const isMenuOpen = openMenu?.kind === 'folder' && openMenu.id === f;
            return (
              <div
                key={f}
                style={{
                  position: 'relative',
                  borderTop: dragOverFolder === f && dragFolder !== f ? '2px solid #009eb3' : '2px solid transparent',
                }}
                draggable
                onDragStart={(e) => {
                  setDragFolder(f);
                  e.dataTransfer.effectAllowed = 'move';
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  if (dragFolder && dragFolder !== f) setDragOverFolder(f);
                }}
                onDragLeave={() => {
                  if (dragOverFolder === f) setDragOverFolder(null);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  if (dragFolder && dragFolder !== f) {
                    moveFolder(dragFolder, fIdx);
                  }
                  setDragFolder(null);
                  setDragOverFolder(null);
                }}
                onDragEnd={() => {
                  setDragFolder(null);
                  setDragOverFolder(null);
                }}
              >
                <div
                  className={`smp-dash-nav-item ${selectedFolder === f ? 'active' : ''}`}
                  onClick={() => {
                    setSelectedFolder(f);
                    closeSidebarOnMobile();
                  }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    padding: `7px 8px 7px ${10 + depth * 16}px`,
                    borderRadius: 10,
                    fontWeight: selectedFolder === f ? 600 : 400,
                    cursor: 'pointer',
                  }}
                >
                  {depth > 0 && <span style={{ width: 6, height: 1, background: 'rgba(148,163,184,0.6)', flexShrink: 0 }} />}
                  <FolderIcon color={folderColors[f]} />
                  <span style={{ flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{displayName}</span>
                  <span style={{ opacity: 0.6, fontSize: '0.72rem' }}>{cnt}</span>
                  <button
                    type="button"
                    title="Tùy chọn thư mục"
                    onClick={(e) => {
                      e.stopPropagation();
                      setOpenMenu(isMenuOpen ? null : { kind: 'folder', id: f });
                    }}
                    style={{
                      width: 22,
                      height: 22,
                      borderRadius: 6,
                      border: 'none',
                      background: isMenuOpen ? 'rgba(15,23,42,0.08)' : 'transparent',
                      color: 'inherit',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      cursor: 'pointer',
                    }}
                  >
                    <DotsIcon />
                  </button>
                </div>

                {isMenuOpen && (
                  <div
                    className="studio-popover smp-dash-folder-menu"
                    onClick={(e) => e.stopPropagation()}
                    style={{
                      position: 'absolute',
                      top: 'calc(100% + 2px)',
                      right: 6,
                      minWidth: 184,
                      borderRadius: 14,
                      padding: 5,
                      zIndex: 50,
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 2,
                      fontSize: '0.74rem',
                    }}
                  >
                    <button
                      type="button"
                      className="studio-geo-dd-item"
                      onClick={() => {
                        setOpenMenu(null);
                        onCreateNotebook('a4', f);
                      }}
                      style={{ justifyContent: 'flex-start', gap: 8, padding: '7px 9px' }}
                    >
                      <MenuIcon d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM12 11v6M9 14h6" />
                      <span>Tạo trang mới</span>
                    </button>
                    <button
                      type="button"
                      className="studio-geo-dd-item"
                      onClick={() => {
                        setOpenMenu(null);
                        const name = prompt(`Tên thư mục trong "${displayName}":`);
                        if (name && name.trim()) onCreateFolder(`${f}/${name.trim()}`);
                      }}
                      style={{ justifyContent: 'flex-start', gap: 8, padding: '7px 9px' }}
                    >
                      <MenuIcon d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2zM12 11v6M9 14h6" />
                      <span>Tạo thư mục</span>
                    </button>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '5px 8px', flexWrap: 'wrap' }}>
                      {FOLDER_SWATCHES.map((sw) => (
                        <button
                          key={sw}
                          type="button"
                          title="Đổi màu thư mục"
                          onClick={() => onChangeFolderColor(f, sw)}
                          style={{
                            width: 16,
                            height: 16,
                            borderRadius: '50%',
                            border: folderColors[f] === sw ? '2px solid #009eb3' : '1px solid rgba(15,23,42,0.18)',
                            background: sw,
                            cursor: 'pointer',
                            padding: 0,
                          }}
                        />
                      ))}
                      <label
                        title="Tự chọn màu khác"
                        style={{
                          position: 'relative',
                          width: 16,
                          height: 16,
                          borderRadius: '50%',
                          background: 'conic-gradient(#ef4444, #f59e0b, #eab308, #22c55e, #06b6d4, #3b82f6, #a855f7, #ec4899, #ef4444)',
                          padding: 1.5,
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          boxSizing: 'border-box',
                        }}
                      >
                        <span style={{ width: '100%', height: '100%', borderRadius: '50%', background: '#fff', color: '#0f172a', fontSize: 10, fontWeight: 700, lineHeight: 1, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>+</span>
                        <input
                          type="color"
                          value={/^#[0-9a-f]{6}$/i.test(folderColors[f] || '') ? folderColors[f] : '#009eb3'}
                          onChange={(e) => onChangeFolderColor(f, e.target.value)}
                          style={{ position: 'absolute', inset: 0, opacity: 0, width: '100%', height: '100%', cursor: 'pointer', border: 'none', padding: 0 }}
                        />
                      </label>
                    </div>
                    {!isProtected && (
                      <>
                        <div style={{ height: 1, background: 'rgba(15,23,42,0.08)', margin: '3px 4px' }} />
                        <button
                          type="button"
                          className="studio-geo-dd-item"
                          onClick={() => {
                            setOpenMenu(null);
                            const next = prompt('Đổi tên thư mục:', f);
                            if (next && next.trim() && next.trim() !== f) {
                              onRenameFolder(f, next.trim());
                              if (selectedFolder === f) setSelectedFolder(next.trim());
                            }
                          }}
                          style={{ justifyContent: 'flex-start', gap: 8, padding: '7px 9px' }}
                        >
                          <MenuIcon d="M12 20h9M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" />
                          <span>Đổi tên</span>
                        </button>
                        <button
                          type="button"
                          className="studio-geo-dd-item"
                          onClick={() => {
                            setOpenMenu(null);
                            if (confirm(`Xóa thư mục "${f}"? Các trang bên trong sẽ chuyển về Chưa phân loại.`)) {
                              onDeleteFolder(f);
                              if (selectedFolder === f) setSelectedFolder('ALL');
                            }
                          }}
                          style={{ justifyContent: 'flex-start', gap: 8, padding: '7px 9px', color: '#ef4444' }}
                        >
                          <MenuIcon d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14" />
                          <span>Xóa thư mục</span>
                        </button>
                      </>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Clean Footer: Global Settings above Trash & Home */}
        <div className="smp-dash-footer" style={{ display: 'flex', flexDirection: 'column', gap: 4, paddingTop: 10, fontSize: '0.76rem' }}>
          <button
            type="button"
            className="smp-dash-footer-item"
            onClick={() => setShowGlobalSettings(true)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              padding: '7px 10px',
              borderRadius: 10,
              border: 'none',
              background: 'transparent',
              fontFamily: 'inherit',
              fontSize: 'inherit',
              cursor: 'pointer',
              textAlign: 'left',
              whiteSpace: 'nowrap',
            }}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="3" />
              <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.604.852.997 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
            </svg>
            <span>Cài đặt</span>
          </button>
          <div className="smp-dash-footer-muted" style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '6px 10px', whiteSpace: 'nowrap' }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14" />
            </svg>
            <span>Thùng rác ({trashCount})</span>
          </div>
          <a
            href="/"
            className="smp-dash-footer-home"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              padding: '7px 10px',
              borderRadius: 10,
              textDecoration: 'none',
              whiteSpace: 'nowrap',
            }}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 10.5 12 3l9 7.5V19.5A1.5 1.5 0 0 1 19.5 21h-15A1.5 1.5 0 0 1 3 19.5z" />
            </svg>
            <span>Về Trang chủ</span>
          </a>
        </div>
      </aside>

      {/* Right Main Workspace */}
      <main className="smp-dash-main">
        <div className="smp-dash-topbar">
          <div className="smp-dash-title-wrap">
            <button
              type="button"
              className="smp-dash-hamburger"
              aria-label={sidebarOpen ? 'Thu gọn thanh bên' : 'Mở thanh bên'}
              title={sidebarOpen ? 'Thu gọn thanh bên' : 'Mở thanh bên'}
              onClick={() => setSidebarOpen((v) => !v)}
            >
              <HamburgerIcon />
            </button>
            <h2 className="smp-dash-heading">
              {selectedFolder === 'ALL' ? 'Tất cả tài liệu' : selectedFolder === 'UNFILED' ? 'Chưa phân loại' : selectedFolder}
            </h2>
          </div>

          {/* Expandable Search Icon -> Horizontal Pill Expanding Left */}
          <div className={`smp-dash-search ${searchOpen ? 'open' : ''}`}>
            {searchOpen && (
              <>
                <input
                  ref={searchInputRef}
                  type="text"
                  className="smp-dash-search-input"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') {
                      if (search) setSearch('');
                      else setSearchOpen(false);
                    }
                  }}
                  onBlur={() => {
                    if (!search.trim()) setSearchOpen(false);
                  }}
                  placeholder="Tìm tài liệu, #thẻ..."
                />
                {search && (
                  <button
                    type="button"
                    className="smp-dash-search-clear"
                    aria-label="Xóa tìm kiếm"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => {
                      setSearch('');
                      searchInputRef.current?.focus();
                    }}
                  >
                    ×
                  </button>
                )}
              </>
            )}
            <button
              type="button"
              className="smp-dash-search-btn"
              aria-label="Tìm kiếm"
              title="Tìm kiếm"
              onMouseDown={(e) => {
                if (searchOpen) e.preventDefault();
              }}
              onClick={() => {
                if (searchOpen && !search.trim()) {
                  setSearchOpen(false);
                } else {
                  setSearchOpen(true);
                  requestAnimationFrame(() => searchInputRef.current?.focus());
                }
              }}
            >
              <SearchIcon />
            </button>
          </div>
          <button
            type="button"
            className={`smp-ios-select-toggle ${selectMode ? 'active' : ''}`}
            title={selectMode ? 'Thoát chế độ chọn' : 'Chọn nhiều sổ (iOS)'}
            onClick={() => {
              setSelectMode((v) => {
                if (v) setSelectedIds([]);
                return !v;
              });
            }}
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="9.5" />
              <path d="M8.5 12.2l2.3 2.3 4.8-5" />
            </svg>
            <span>{selectMode ? 'Xong' : 'Chọn'}</span>
          </button>
        </div>

        {/* Quick Launch Strip (4 Clean Cards, Responsive 2x2 on Mobile, No Redundant Badges) */}
        <div className="smp-dash-quick">
          {([
            { kind: 'a4', title: 'Sổ A4', sub: 'Chọn bìa & mẫu giấy', onClick: () => setCreateModal({ kind: 'a4', folder: selectedFolder !== 'ALL' && selectedFolder !== 'UNFILED' ? selectedFolder : undefined }) },
            { kind: 'beamer', title: 'Beamer 16:9', sub: 'Slide giảng dạy', onClick: () => setCreateModal({ kind: 'beamer', folder: selectedFolder !== 'ALL' && selectedFolder !== 'UNFILED' ? selectedFolder : undefined }) },
            { kind: 'whiteboard', title: 'Whiteboard', sub: 'Bảng vô hạn', onClick: () => onCreateNotebook('infinite') },
            { kind: 'pdf', title: 'Import PDF', sub: 'Giải đề trực tiếp', onClick: onImportPdf },
          ] as const).map((c) => (
            <button
              key={c.title}
              type="button"
              className="smp-dash-quick-card"
              onClick={c.onClick}
            >
              <span className="smp-dash-quick-icon">
                <QuickIcon kind={c.kind} />
              </span>
              <span className="smp-dash-quick-text">
                <span className="smp-dash-quick-title">{c.title}</span>
                <span className="smp-dash-quick-sub">{c.sub}</span>
              </span>
            </button>
          ))}
        </div>

        {/* Saved Lemmas Section as Sticky Note Cards when inside "Bổ đề" */}
        {selectedFolder === 'Bổ đề' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 18 }}>
            <div className="smp-dash-section-label" style={{ fontSize: '0.72rem', fontWeight: 700, letterSpacing: '0.06em' }}>
              GIẤY NOTE BỔ ĐỀ ({savedLemmas.length})
            </div>
            {savedLemmas.length === 0 ? (
              <div className="smp-dash-card" style={{ padding: '16px 18px', fontSize: '0.78rem', opacity: 0.78 }}>
                <p style={{ margin: 0, lineHeight: 1.55 }}>
                  Khoanh <strong>Lasso</strong> vào hình hoặc công thức → bấm icon <strong>bookmark</strong> để cắt lưu thành giấy note ở đây.
                </p>
              </div>
            ) : (
              <div className="smp-dash-grid">
                {savedLemmas.map((lem) => (
                  <button
                    key={lem.id}
                    type="button"
                    onClick={() => setQuickLookLemmaId(lem.id)}
                    style={{
                      padding: 0,
                      border: '1px solid rgba(15,23,42,0.08)',
                      borderRadius: 16,
                      overflow: 'hidden',
                      background: '#fffdf7',
                      boxShadow: '0 6px 18px rgba(15,23,42,0.07), 0 1px 2px rgba(15,23,42,0.04)',
                      cursor: 'pointer',
                      textAlign: 'left',
                      display: 'flex',
                      flexDirection: 'column',
                      fontFamily: 'inherit',
                      transition: 'transform 0.16s ease, box-shadow 0.16s ease',
                    }}
                  >
                    <div
                      style={{
                        height: 142,
                        width: '100%',
                        background: '#fffdf7',
                        borderBottom: '1px dashed rgba(15,23,42,0.1)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        padding: 8,
                        boxSizing: 'border-box',
                        overflow: 'hidden',
                      }}
                    >
                      {lem.previewDataUrl ? (
                        <img
                          src={lem.previewDataUrl}
                          alt={lem.title}
                          style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain', borderRadius: 6 }}
                        />
                      ) : (
                        <span style={{ fontSize: '0.72rem', color: '#94a3b8' }}>Bổ đề</span>
                      )}
                    </div>
                    <div style={{ padding: '9px 12px', display: 'flex', flexDirection: 'column', gap: 2 }}>
                      <div style={{ fontWeight: 600, fontSize: '0.8rem', color: '#0f172a', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {lem.title}
                      </div>
                      <div style={{ fontSize: '0.67rem', color: '#64748b' }}>
                        {new Date(lem.createdAt).toLocaleDateString('vi-VN')}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Document Grid with Minimalist macOS + SMP Notebook Covers */}
        <div className="smp-dash-grid">
          {filtered.map((nb) => {
            const isDocMenu = openMenu?.kind === 'doc' && openMenu.id === nb.id;
            const isSelected = selectedIds.includes(nb.id);
            const customCoverColor = nbColors[nb.id];
            const isLightColor = !!customCoverColor && ['#f8fafc', '#ffffff', '#f1f5f9'].includes(customCoverColor.toLowerCase());
            const baseCover = getCoverTheme(nb.id || nb.title);
            const cover = customCoverColor
              ? {
                  bg: customCoverColor,
                  brand: isLightColor ? '#009eb3' : customCoverColor,
                  pattern: isLightColor ? 'rgba(15,23,42,0.12)' : 'rgba(255,255,255,0.22)',
                  light: isLightColor,
                }
              : baseCover;
            const beamerMeta = beamerMetaMap[nb.id];
            const beamerTheme = beamerMeta ? (BEAMER_THEMES.find((t) => t.id === beamerMeta.theme) || BEAMER_THEMES[4]) : null;
            return (
              <div
                key={nb.id}
                data-nb-id={nb.id}
                className={`smp-dash-card ${isSelected ? 'ios-selected' : ''}`}
                onClick={(e) => {
                  if (selectMode) {
                    setSelectedIds((prev) => (prev.includes(nb.id) ? prev.filter((x) => x !== nb.id) : [...prev, nb.id]));
                    return;
                  }
                  const stageEl = (e.currentTarget as HTMLElement).querySelector('.smp-dash-cover-stage') as HTMLElement | null;
                  const rect = (stageEl || (e.currentTarget as HTMLElement)).getBoundingClientRect();
                  const thumbUrl = page1Thumbs[nb.id]?.imgDataUrl;
                  onOpenNotebook(nb.id, {
                    rect,
                    coverUrl: thumbUrl,
                    coverBg: beamerTheme ? '#ffffff' : (cover.bg || '#ffffff'),
                    title: nb.title,
                  });
                }}
              >
                <div className="smp-dash-cover-stage" style={{ position: 'relative' }}>
                  {selectMode && (
                    <span className={`smp-ios-check-badge ${isSelected ? 'checked' : ''}`} aria-hidden="true">
                      {isSelected && (
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M5 12.5l4.5 4.5 9.5-9.5" />
                        </svg>
                      )}
                    </span>
                  )}
                  {page1Thumbs[nb.id]?.imgDataUrl ? (
                    <div
                      style={{
                        width: page1Thumbs[nb.id].pageMode === 'beamer' ? 148 : 114,
                        aspectRatio: page1Thumbs[nb.id].pageMode === 'beamer' ? '16 / 9' : '840 / 1188',
                        borderRadius: 7,
                        overflow: 'hidden',
                        background: '#ffffff',
                        border: '1px solid rgba(15,23,42,0.12)',
                        boxShadow: '0 8px 20px rgba(15,23,42,0.12)',
                      }}
                    >
                      <img
                        src={page1Thumbs[nb.id].imgDataUrl}
                        alt={nb.title}
                        style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'top center', display: 'block' }}
                      />
                    </div>
                  ) : beamerMeta && beamerTheme ? (
                    <div className="smp-dash-beamer-cover">
                      <div style={{ height: 5, width: '100%', background: beamerTheme.bar }} />
                      <div className="smp-dash-beamer-title" style={{ background: beamerTheme.accent, color: beamerTheme.barText }}>
                        {nb.title || beamerMeta.title || 'Bài giảng mới'}
                      </div>
                      <div className="smp-dash-beamer-meta">
                        <div style={{ fontWeight: 700 }}>{beamerMeta.author}</div>
                        <div>{beamerMeta.org}</div>
                        {beamerMeta.date && <div style={{ opacity: 0.7 }}>{beamerMeta.date}</div>}
                      </div>
                    </div>
                  ) : (
                    /* Basic macOS + SMP Notebook Cover */
                    <div
                      className="smp-notebook-cover"
                      style={{
                        background: cover.bg,
                        border: cover.light ? '1px solid rgba(15,23,42,0.12)' : 'none',
                      }}
                    >
                      <span
                        className="smp-notebook-spine"
                        style={{
                          background: cover.light ? 'rgba(15,23,42,0.08)' : 'rgba(15,23,42,0.22)',
                        }}
                      />
                      <span className="smp-notebook-crease" />

                      {/* Minimal Title on Cover (matches Create Notebook modal) */}
                      <div
                        style={{
                          position: 'relative',
                          zIndex: 1,
                          padding: '6px 6px 0 10px',
                          fontFamily: "'JetBrains Mono', monospace",
                          fontSize: '0.72rem',
                          fontWeight: 700,
                          lineHeight: 1.35,
                          color: cover.light ? '#009eb3' : '#ffffff',
                          wordBreak: 'break-word',
                        }}
                      >
                        {nb.title}
                      </div>
                    </div>
                  )}
                </div>

                <div style={{ padding: '10px 10px 10px 12px', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 6 }}>
                  <div style={{ minWidth: 0 }}>
                    <div className="smp-dash-card-title" style={{ fontWeight: 600, fontSize: '0.8rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{nb.title}</div>
                    <div className="smp-dash-card-date" style={{ fontSize: '0.68rem', marginTop: 2 }}>
                      {new Date(nb.updatedAt).toLocaleDateString('vi-VN')}
                    </div>
                  </div>
                  <button
                    type="button"
                    className="smp-dash-card-dots"
                    title="Tùy chọn sổ tay"
                    onClick={(e) => {
                      e.stopPropagation();
                      setOpenMenu(isDocMenu ? null : { kind: 'doc', id: nb.id });
                    }}
                    style={{
                      width: 24,
                      height: 24,
                      borderRadius: 6,
                      border: 'none',
                      background: isDocMenu ? 'rgba(148,163,184,0.2)' : 'transparent',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      cursor: 'pointer',
                      flexShrink: 0,
                    }}
                  >
                    <DotsIcon />
                  </button>
                </div>

                {isDocMenu && (
                  <div
                    className="studio-popover"
                    onClick={(e) => e.stopPropagation()}
                    style={{
                      position: 'absolute',
                      right: 8,
                      bottom: 40,
                      minWidth: 192,
                      borderRadius: 14,
                      padding: 6,
                      zIndex: 50,
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 2,
                      fontSize: '0.74rem',
                    }}
                  >
                    <button
                      type="button"
                      className="studio-geo-dd-item"
                      style={{ justifyContent: 'flex-start', gap: 8, padding: '7px 9px' }}
                      onClick={() => {
                        setOpenMenu(null);
                        onExportNotebookPdf?.(nb.id);
                      }}
                    >
                      <MenuIcon d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM12 18v-6M9 15l3 3 3-3" />
                      <span>Tải xuống PDF</span>
                    </button>
                    <button
                      type="button"
                      className="studio-geo-dd-item"
                      style={{ justifyContent: 'flex-start', gap: 8, padding: '7px 9px' }}
                      onClick={() => {
                        setOpenMenu(null);
                        onShareNotebook?.(nb.id);
                      }}
                    >
                      <MenuIcon d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
                      <span>Chia sẻ link</span>
                    </button>
                    <div style={{ height: 1, background: 'rgba(128,128,128,0.16)', margin: '3px 4px' }} />
                    <div style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '4px 8px', flexWrap: 'wrap' }}>
                      {['#009eb3', '#0F172A', '#2563EB', '#15803D', '#7E22CE', '#F8FAFC'].map((sw) => (
                        <button
                          key={sw}
                          type="button"
                          title="Đổi màu bìa sổ"
                          onClick={() => saveNbColor(nb.id, sw)}
                          style={{
                            width: 17,
                            height: 17,
                            borderRadius: '50%',
                            border: nbColors[nb.id] === sw ? '2px solid #009eb3' : '1px solid rgba(15,23,42,0.2)',
                            background: sw,
                            cursor: 'pointer',
                            padding: 0,
                          }}
                        />
                      ))}
                      <label
                        title="Tự chọn màu bìa"
                        style={{
                          position: 'relative',
                          width: 17,
                          height: 17,
                          borderRadius: '50%',
                          background: 'conic-gradient(#ef4444, #f59e0b, #eab308, #22c55e, #06b6d4, #3b82f6, #a855f7, #ec4899, #ef4444)',
                          padding: 1.5,
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          boxSizing: 'border-box',
                        }}
                      >
                        <span style={{ width: '100%', height: '100%', borderRadius: '50%', background: '#fff', color: '#0f172a', fontSize: 11, fontWeight: 700, lineHeight: 1, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>+</span>
                        <input
                          type="color"
                          value={/^#[0-9a-f]{6}$/i.test(nbColors[nb.id] || '') ? nbColors[nb.id] : '#009eb3'}
                          onChange={(e) => saveNbColor(nb.id, e.target.value)}
                          style={{ position: 'absolute', inset: 0, opacity: 0, width: '100%', height: '100%', cursor: 'pointer', border: 'none', padding: 0 }}
                        />
                      </label>
                    </div>
                    <div style={{ height: 1, background: 'rgba(128,128,128,0.16)', margin: '3px 4px' }} />
                    <button
                      type="button"
                      className="studio-geo-dd-item"
                      style={{ justifyContent: 'flex-start', gap: 8, padding: '7px 9px' }}
                      onClick={() => {
                        setOpenMenu(null);
                        const next = prompt('Đổi tên sổ tay:', nb.title);
                        if (next && next.trim() && next.trim() !== nb.title) {
                          onRenameNotebook(nb.id, next.trim());
                        }
                      }}
                    >
                      <MenuIcon d="M12 20h9M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" />
                      <span>Đổi tên</span>
                    </button>
                    {notebooks.length > 1 && (
                      <>
                        <div style={{ height: 1, background: 'rgba(15,23,42,0.08)', margin: '2px 4px' }} />
                        <button
                          type="button"
                          onClick={() => {
                            setOpenMenu(null);
                            onDeleteNotebook(nb.id);
                          }}
                          style={{ display: 'flex', alignItems: 'center', gap: 8, textAlign: 'left', padding: '7px 9px', borderRadius: 8, border: 'none', background: 'transparent', color: '#DC2626', cursor: 'pointer', fontFamily: 'inherit' }}
                        >
                          <MenuIcon d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14" />
                          <span>Xóa</span>
                        </button>
                      </>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </main>

      {/* macOS Quick Look Modal for Sticky Note Lemma */}
      {quickLookLemma && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 1000010,
            background: 'rgba(15, 23, 42, 0.42)',
            backdropFilter: 'blur(10px)',
            WebkitBackdropFilter: 'blur(10px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 18,
          }}
          onClick={() => setQuickLookLemmaId(null)}
        >
          <div
            className="studio-popover"
            role="dialog"
            aria-label="Xem nhanh bổ đề"
            onClick={(e) => e.stopPropagation()}
            style={{
              width: 'min(540px, 94vw)',
              maxHeight: '88vh',
              borderRadius: 20,
              padding: 16,
              display: 'flex',
              flexDirection: 'column',
              gap: 12,
              fontFamily: "'JetBrains Mono', monospace",
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <input
                type="text"
                value={quickLookLemma.title}
                onChange={(e) => onRenameLemma?.(quickLookLemma.id, e.target.value)}
                style={{
                  flex: 1,
                  height: 32,
                  padding: '0 10px',
                  borderRadius: 8,
                  border: '1px solid rgba(128,128,128,0.2)',
                  background: 'rgba(128,128,128,0.06)',
                  color: 'inherit',
                  fontWeight: 700,
                  fontSize: '0.88rem',
                  fontFamily: 'inherit',
                  outline: 'none',
                }}
              />
              <button
                type="button"
                aria-label="Đóng"
                onClick={() => setQuickLookLemmaId(null)}
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: '50%',
                  border: '1px solid rgba(128,128,128,0.24)',
                  background: 'transparent',
                  color: 'inherit',
                  cursor: 'pointer',
                  fontSize: '1.05rem',
                }}
              >
                ×
              </button>
            </div>
            <div
              style={{
                background: '#fffdf7',
                borderRadius: 14,
                border: '1px solid rgba(15,23,42,0.08)',
                padding: 14,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                minHeight: 220,
                maxHeight: '56vh',
                overflow: 'auto',
              }}
            >
              {quickLookLemma.previewDataUrl ? (
                <img
                  src={quickLookLemma.previewDataUrl}
                  alt={quickLookLemma.title}
                  style={{ maxWidth: '100%', maxHeight: '50vh', objectFit: 'contain', borderRadius: 8 }}
                />
              ) : (
                <span style={{ fontSize: '0.8rem', color: '#94a3b8' }}>Không có ảnh xem trước</span>
              )}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
              <span style={{ fontSize: '0.72rem', opacity: 0.65 }}>
                {new Date(quickLookLemma.createdAt).toLocaleString('vi-VN')}
              </span>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  onClick={() => {
                    onDeleteLemma?.(quickLookLemma.id);
                    setQuickLookLemmaId(null);
                  }}
                  style={{
                    height: 32,
                    padding: '0 12px',
                    borderRadius: 10,
                    border: '1px solid rgba(239,68,68,0.3)',
                    background: 'transparent',
                    color: '#ef4444',
                    fontSize: '0.76rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    fontFamily: 'inherit',
                  }}
                >
                  Xóa
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const id = quickLookLemma.id;
                    setQuickLookLemmaId(null);
                    onOpenLemma?.(id);
                  }}
                  style={{
                    height: 32,
                    padding: '0 14px',
                    borderRadius: 10,
                    border: 'none',
                    background: darkUi ? '#5ce1e6' : '#009eb3',
                    color: darkUi ? '#0f172a' : '#fff',
                    fontSize: '0.76rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    fontFamily: 'inherit',
                  }}
                >
                  Mở vào sổ mới
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Global Studio Settings Modal (Appearance, Smart Ink defaults, Quick Guide) */}
      {showGlobalSettings && (
        <div
          onClick={() => setShowGlobalSettings(false)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 999995,
            background: 'rgba(15, 23, 42, 0.34)',
            backdropFilter: 'blur(6px)',
            WebkitBackdropFilter: 'blur(6px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
          }}
        >
          <div
            className="studio-popover"
            role="dialog"
            aria-label="Cài đặt Studio"
            onClick={(e) => e.stopPropagation()}
            style={{
              width: 'min(360px, 92vw)',
              borderRadius: 18,
              padding: '18px 20px',
              display: 'flex',
              flexDirection: 'column',
              gap: 14,
              fontFamily: "'JetBrains Mono', monospace",
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontWeight: 700, fontSize: '0.92rem' }}>Cài đặt Studio</span>
              <button
                type="button"
                aria-label="Đóng"
                onClick={() => setShowGlobalSettings(false)}
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: '50%',
                  border: '1px solid rgba(128,128,128,0.25)',
                  background: 'transparent',
                  color: 'inherit',
                  cursor: 'pointer',
                }}
              >
                ×
              </button>
            </div>

            <div className="studio-set-row">
              <span>Giao diện tối</span>
              <button
                type="button"
                role="switch"
                aria-checked={darkUi}
                className={`mac-switch ${darkUi ? 'on' : ''}`}
                onClick={onToggleDarkUi}
              />
            </div>

            <div className="studio-set-sep" />

            <div className="studio-set-row">
              <span>Tự đặt tên điểm</span>
              <button
                type="button"
                role="switch"
                aria-checked={smartInkAutoLabel}
                className={`mac-switch ${smartInkAutoLabel ? 'on' : ''}`}
                title="Bật: Smart Ink tự gán A, B, C... · Tắt: tự viết tay tên điểm cạnh điểm"
                onClick={onToggleSmartInkAutoLabel}
              />
            </div>

            <div className="studio-set-sep" />

            <div className="studio-set-row">
              <span>Mẹo nhanh</span>
              <button
                type="button"
                className="studio-btn"
                style={{ height: 26, minWidth: 32, padding: '0 10px', fontWeight: 700 }}
                onClick={() => {
                  setShowGlobalSettings(false);
                  onShowQuickGuide?.();
                }}
              >
                ?
              </button>
            </div>

            <div className="studio-set-sep" />

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div className="studio-set-row">
                <span>Phiên bản</span>
                <span style={{ fontSize: '0.72rem', color: 'var(--studio-muted, #64748b)' }}>
                  {updateVersion || 'smp-cache-v580'}
                </span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                <span style={{ fontSize: '0.72rem', color: updateStatus === 'available' ? '#009eb3' : updateStatus === 'error' ? '#dc2626' : 'var(--studio-muted, #64748b)' }}>
                  {updateStatus === 'checking'
                    ? 'Đang kiểm tra...'
                    : updateStatus === 'latest'
                    ? 'Bạn đang dùng bản mới nhất'
                    : updateStatus === 'available'
                    ? `Đã có bản mới (${updateVersion})`
                    : updateStatus === 'error'
                    ? 'Không kiểm tra được'
                    : 'Kiểm tra bản mới từ máy chủ'}
                </span>
                {updateStatus === 'available' ? (
                  <button
                    type="button"
                    onClick={handleApplyUpdate}
                    style={{
                      height: 28,
                      padding: '0 10px',
                      borderRadius: 8,
                      border: 'none',
                      background: '#009eb3',
                      color: '#ffffff',
                      fontSize: '0.72rem',
                      fontWeight: 700,
                      fontFamily: 'inherit',
                      cursor: 'pointer',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    Cập nhật ngay
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleCheckUpdate}
                    disabled={updateStatus === 'checking'}
                    style={{
                      height: 28,
                      padding: '0 10px',
                      borderRadius: 8,
                      border: '1px solid var(--studio-line, rgba(15,23,42,0.14))',
                      background: 'var(--studio-field, #f1f5f9)',
                      color: 'var(--studio-text, #0f172a)',
                      fontSize: '0.72rem',
                      fontWeight: 600,
                      fontFamily: 'inherit',
                      cursor: 'pointer',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    Kiểm tra
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
      {selectMode && (
        <div className="smp-ios-select-bar">
          <span className="smp-ios-select-count">
            {selectedIds.length > 0 ? `Đã chọn ${selectedIds.length}` : 'Chạm vào sổ để chọn'}
          </span>
          <div className="smp-ios-select-actions">
            <button
              type="button"
              className="smp-ios-bar-btn"
              onClick={() => {
                if (selectedIds.length === filtered.length) setSelectedIds([]);
                else setSelectedIds(filtered.map((n) => n.id));
              }}
            >
              {selectedIds.length === filtered.length && filtered.length > 0 ? 'Bỏ chọn tất cả' : 'Chọn tất cả'}
            </button>
            <button
              type="button"
              className="smp-ios-bar-btn"
              disabled={selectedIds.length === 0}
              onClick={() => {
                selectedIds.forEach((id) => onExportNotebookPdf?.(id));
              }}
            >
              Tải xuống PDF
            </button>
            <button
              type="button"
              className="smp-ios-bar-btn danger"
              disabled={selectedIds.length === 0}
              onClick={() => {
                selectedIds.forEach((id) => onDeleteNotebook(id));
                setSelectedIds([]);
                setSelectMode(false);
              }}
            >
              Xóa
            </button>
          </div>
        </div>
      )}
      {createModal?.kind === 'a4' && (
        <CreateA4NotebookModal
          defaultTitle={`Sổ mới ${notebooks.length + 1}`}
          onClose={() => setCreateModal(null)}
          onCreate={(opts) => {
            const folder = createModal.folder;
            setCreateModal(null);
            onCreateNotebook('a4', folder, opts);
          }}
        />
      )}
      {createModal?.kind === 'beamer' && (
        <CreateBeamerModal
          onClose={() => setCreateModal(null)}
          onCreate={(opts) => {
            const folder = createModal.folder;
            setCreateModal(null);
            onCreateNotebook('beamer', folder, opts);
          }}
        />
      )}
    </div>
  );
};
