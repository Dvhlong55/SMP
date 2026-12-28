// ========================================================
//   SMP Studio — 2-Column Academic Library Hub (Mono SMP)
//   Sidebar (Folder Icons + ⋮ Menu) + Document Grid
// ========================================================
import React, { useMemo, useState } from 'react';
import type { PageMode, StudioMeta } from './types';

interface StudioDashboardProps {
  notebooks: StudioMeta[];
  trashCount: number;
  folders: string[];
  onOpenNotebook: (id: string) => void;
  onCreateNotebook: (mode: PageMode, folder?: string) => void;
  onImportPdf: () => void;
  onDeleteNotebook: (id: string) => void;
  onRenameNotebook: (id: string, nextTitle: string) => void;
  onCreateFolder: (name: string) => void;
  onRenameFolder: (oldName: string, newName: string) => void;
  onDeleteFolder: (name: string) => void;
  folderColors: Record<string, string>;
  onChangeFolderColor: (name: string, color: string) => void;
  onCloseDashboard: () => void;
}

const FOLDER_SWATCHES = ['#0284C7', '#0F172A', '#2563EB', '#15803D', '#7E22CE', '#0891B2'];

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

export const StudioDashboard: React.FC<StudioDashboardProps> = ({
  notebooks,
  trashCount,
  folders,
  onOpenNotebook,
  onCreateNotebook,
  onImportPdf,
  onDeleteNotebook,
  onRenameNotebook,
  onCreateFolder,
  onRenameFolder,
  onDeleteFolder,
  folderColors,
  onChangeFolderColor,
  onCloseDashboard,
}) => {
  const [selectedFolder, setSelectedFolder] = useState<string>('ALL');
  const [search, setSearch] = useState('');
  const [openMenu, setOpenMenu] = useState<{ kind: 'folder' | 'doc'; id: string } | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase().replace(/^#/, '');
    return notebooks.filter((nb) => {
      if (selectedFolder === 'UNFILED' && nb.folder) return false;
      if (selectedFolder !== 'ALL' && selectedFolder !== 'UNFILED' && (nb.folder || '') !== selectedFolder) return false;
      if (!q) return true;
      return (
        nb.title.toLowerCase().includes(q) ||
        (nb.folder || '').toLowerCase().includes(q) ||
        (nb.tags || []).some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [notebooks, selectedFolder, search]);

  return (
    <div
      onClick={() => openMenu && setOpenMenu(null)}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 999990,
        display: 'grid',
        gridTemplateColumns: '252px 1fr',
        background: '#F4F6F9',
        color: '#0F172A',
        fontFamily: "'JetBrains Mono', monospace",
      }}
    >
      {/* Left Sidebar (macOS Light Frosted) */}
      <aside
        style={{
          background: 'rgba(255, 255, 255, 0.86)',
          backdropFilter: 'blur(24px) saturate(180%)',
          WebkitBackdropFilter: 'blur(24px) saturate(180%)',
          borderRight: '1px solid rgba(15, 23, 42, 0.08)',
          color: '#0F172A',
          padding: '18px 14px',
          display: 'flex',
          flexDirection: 'column',
          gap: 12,
          overflowY: 'auto',
          fontFamily: "'JetBrains Mono', monospace",
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, fontSize: '0.94rem', letterSpacing: '0.01em', color: '#0F172A' }}>
            <span style={{ display: 'inline-block', width: 9, height: 9, borderRadius: '50%', background: '#0284C7', boxShadow: '0 0 0 3px rgba(2,132,199,0.16)' }} />
            <span>SMP Studio</span>
          </div>
          <button
            type="button"
            onClick={onCloseDashboard}
            title="Quay lại trang đang viết"
            style={{ border: '1px solid rgba(15,23,42,0.08)', background: 'rgba(15,23,42,0.05)', color: '#334155', borderRadius: 999, width: 26, height: 26, cursor: 'pointer', fontFamily: 'inherit', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
          >
            ×
          </button>
        </div>

        <button
          type="button"
          onClick={() => onCreateNotebook('a4', selectedFolder !== 'ALL' && selectedFolder !== 'UNFILED' ? selectedFolder : undefined)}
          style={{
            width: '100%',
            padding: '10px 14px',
            borderRadius: 999,
            border: 'none',
            background: '#0284C7',
            color: '#fff',
            fontWeight: 700,
            fontSize: '0.8rem',
            cursor: 'pointer',
            textAlign: 'center',
            fontFamily: 'inherit',
            boxShadow: '0 4px 12px rgba(2, 132, 199, 0.28)',
          }}
        >
          + Tạo sổ mới (A4)
        </button>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: '0.78rem' }}>
          {[
            { id: 'ALL', label: 'Tất cả tài liệu', count: notebooks.length },
            { id: 'UNFILED', label: 'Chưa phân loại', count: notebooks.filter((n) => !n.folder).length },
          ].map((sys) => (
            <button
              key={sys.id}
              type="button"
              onClick={() => setSelectedFolder(sys.id)}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '8px 10px',
                borderRadius: 10,
                border: 'none',
                background: selectedFolder === sys.id ? 'rgba(2, 132, 199, 0.12)' : 'transparent',
                color: selectedFolder === sys.id ? '#0284C7' : '#334155',
                fontWeight: selectedFolder === sys.id ? 600 : 400,
                cursor: 'pointer',
                textAlign: 'left',
                fontFamily: 'inherit',
              }}
            >
              <span>{sys.label}</span>
              <span style={{ opacity: 0.65 }}>{sys.count}</span>
            </button>
          ))}
        </div>

        <div style={{ fontSize: '0.68rem', fontWeight: 700, color: '#64748B', letterSpacing: '0.08em', padding: '4px 10px 0' }}>
          THƯ MỤC
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: '0.78rem', flex: 1 }}>
          {folders.map((f) => {
            const cnt = notebooks.filter((n) => (n.folder || '') === f).length;
            const isMenuOpen = openMenu?.kind === 'folder' && openMenu.id === f;
            return (
              <div key={f} style={{ position: 'relative' }}>
                <div
                  onClick={() => setSelectedFolder(f)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    padding: '7px 8px 7px 10px',
                    borderRadius: 10,
                    background: selectedFolder === f ? 'rgba(2, 132, 199, 0.12)' : 'transparent',
                    color: selectedFolder === f ? '#0284C7' : '#334155',
                    fontWeight: selectedFolder === f ? 600 : 400,
                    cursor: 'pointer',
                  }}
                >
                  <FolderIcon color={folderColors[f]} />
                  <span style={{ flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{f}</span>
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
                    onClick={(e) => e.stopPropagation()}
                    style={{
                      position: 'absolute',
                      top: 'calc(100% + 2px)',
                      right: 6,
                      minWidth: 184,
                      background: 'rgba(255, 255, 255, 0.94)',
                      backdropFilter: 'blur(24px) saturate(180%)',
                      WebkitBackdropFilter: 'blur(24px) saturate(180%)',
                      border: '1px solid rgba(15,23,42,0.1)',
                      borderRadius: 14,
                      padding: 5,
                      boxShadow: '0 14px 32px rgba(15,23,42,0.14)',
                      zIndex: 50,
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 2,
                      fontSize: '0.74rem',
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setOpenMenu(null);
                        onCreateNotebook('a4', f);
                      }}
                      style={{ display: 'flex', alignItems: 'center', gap: 8, textAlign: 'left', padding: '7px 9px', borderRadius: 8, border: 'none', background: 'transparent', color: '#0F172A', cursor: 'pointer', fontFamily: 'inherit' }}
                    >
                      <MenuIcon d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM12 11v6M9 14h6" />
                      <span>Tạo trang mới</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setOpenMenu(null);
                        const name = prompt('Tên thư mục mới:');
                        if (name && name.trim()) onCreateFolder(name.trim());
                      }}
                      style={{ display: 'flex', alignItems: 'center', gap: 8, textAlign: 'left', padding: '7px 9px', borderRadius: 8, border: 'none', background: 'transparent', color: '#0F172A', cursor: 'pointer', fontFamily: 'inherit' }}
                    >
                      <MenuIcon d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2zM12 11v6M9 14h6" />
                      <span>Tạo thư mục</span>
                    </button>
                    <div style={{ height: 1, background: 'rgba(15,23,42,0.08)', margin: '3px 4px' }} />
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '5px 9px' }}>
                      {FOLDER_SWATCHES.map((sw) => (
                        <button
                          key={sw}
                          type="button"
                          title="Đổi màu thư mục"
                          onClick={() => onChangeFolderColor(f, sw)}
                          style={{
                            width: 15,
                            height: 15,
                            borderRadius: '50%',
                            border: folderColors[f] === sw ? '2px solid #0284C7' : '1px solid rgba(15,23,42,0.18)',
                            background: sw,
                            cursor: 'pointer',
                            padding: 0,
                          }}
                        />
                      ))}
                    </div>
                    <div style={{ height: 1, background: 'rgba(15,23,42,0.08)', margin: '3px 4px' }} />
                    <button
                      type="button"
                      onClick={() => {
                        setOpenMenu(null);
                        const next = prompt('Đổi tên thư mục:', f);
                        if (next && next.trim() && next.trim() !== f) {
                          onRenameFolder(f, next.trim());
                          if (selectedFolder === f) setSelectedFolder(next.trim());
                        }
                      }}
                      style={{ display: 'flex', alignItems: 'center', gap: 8, textAlign: 'left', padding: '7px 9px', borderRadius: 8, border: 'none', background: 'transparent', color: '#0F172A', cursor: 'pointer', fontFamily: 'inherit' }}
                    >
                      <MenuIcon d="M12 20h9M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" />
                      <span>Đổi tên</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setOpenMenu(null);
                        if (confirm(`Xóa thư mục "${f}"? Các trang bên trong sẽ chuyển về Chưa phân loại.`)) {
                          onDeleteFolder(f);
                          if (selectedFolder === f) setSelectedFolder('ALL');
                        }
                      }}
                      style={{ display: 'flex', alignItems: 'center', gap: 8, textAlign: 'left', padding: '7px 9px', borderRadius: 8, border: 'none', background: 'transparent', color: '#DC2626', cursor: 'pointer', fontFamily: 'inherit' }}
                    >
                      <MenuIcon d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14" />
                      <span>Xóa thư mục</span>
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Clean Footer: Trash + Back to Home */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4, paddingTop: 10, borderTop: '1px solid rgba(15,23,42,0.08)', fontSize: '0.76rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '6px 10px', color: '#64748B' }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14" />
            </svg>
            <span>Thùng rác ({trashCount})</span>
          </div>
          <a
            href="/"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              padding: '7px 10px',
              borderRadius: 10,
              color: '#0F172A',
              textDecoration: 'none',
              background: 'rgba(15,23,42,0.05)',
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
      <main style={{ padding: '22px 28px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 20, fontFamily: "'JetBrains Mono', monospace" }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16 }}>
          <h2 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 700 }}>
            {selectedFolder === 'ALL' ? 'Tất cả tài liệu' : selectedFolder === 'UNFILED' ? 'Chưa phân loại' : selectedFolder}
          </h2>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="⌕ Tìm tên tài liệu, #thẻ..."
            style={{
              width: 280,
              height: 36,
              padding: '0 14px',
              borderRadius: 999,
              border: '1px solid rgba(15,23,42,0.1)',
              background: 'rgba(255,255,255,0.9)',
              fontSize: '0.8rem',
              fontFamily: 'inherit',
            }}
          />
        </div>

        {/* Quick Launch Strip (4 Cards) */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 12 }}>
          {[
            { title: 'Blank A4', sub: 'Giấy chấm bi Trắng', badge: 'A4', onClick: () => onCreateNotebook('a4') },
            { title: 'Beamer 16:9', sub: 'Slide giảng dạy', badge: '16:9', onClick: () => onCreateNotebook('beamer') },
            { title: 'Whiteboard', sub: 'Bảng vẽ vô hạn', badge: 'WB', onClick: () => onCreateNotebook('infinite') },
            { title: 'Import PDF', sub: 'Giải đề trực tiếp', badge: 'PDF', onClick: onImportPdf },
          ].map((c) => (
            <button
              key={c.title}
              type="button"
              onClick={c.onClick}
              style={{
                padding: '14px 16px',
                borderRadius: 14,
                border: '1px solid rgba(15,23,42,0.08)',
                background: '#fff',
                textAlign: 'left',
                cursor: 'pointer',
                display: 'flex',
                flexDirection: 'column',
                gap: 4,
                fontFamily: 'inherit',
                boxShadow: '0 2px 8px rgba(15,23,42,0.04)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontWeight: 700, fontSize: '0.84rem', color: '#0F172A' }}>{c.title}</span>
                <span style={{ fontSize: '0.64rem', fontWeight: 700, padding: '2px 7px', borderRadius: 999, background: 'rgba(2,132,199,0.1)', color: '#0284C7' }}>{c.badge}</span>
              </div>
              <span style={{ fontSize: '0.72rem', color: '#64748B' }}>{c.sub}</span>
            </button>
          ))}
        </div>

        {/* Document Grid */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(195px, 1fr))', gap: 14 }}>
          {filtered.map((nb) => {
            const isDocMenu = openMenu?.kind === 'doc' && openMenu.id === nb.id;
            return (
              <div
                key={nb.id}
                onClick={() => onOpenNotebook(nb.id)}
                style={{
                  position: 'relative',
                  borderRadius: 14,
                  border: '1px solid rgba(15,23,42,0.08)',
                  background: '#fff',
                  overflow: 'visible',
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  boxShadow: '0 4px 12px rgba(15,23,42,0.04)',
                }}
              >
                <div style={{ height: 124, background: '#FFFFFF', backgroundImage: 'radial-gradient(rgba(15,23,42,0.09) 1px, transparent 1px)', backgroundSize: '14px 14px', borderRadius: '14px 14px 0 0', display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative', borderBottom: '1px solid rgba(15,23,42,0.06)' }}>
                  <span style={{ fontSize: '0.68rem', color: '#94A3B8', fontWeight: 600 }}>SMP NOTE</span>
                  {nb.folder && (
                    <span style={{ position: 'absolute', top: 8, right: 8, fontSize: '0.62rem', fontWeight: 700, padding: '2px 7px', borderRadius: 999, background: 'rgba(2,132,199,0.12)', color: '#0284C7' }}>
                      {nb.folder}
                    </span>
                  )}
                </div>
                <div style={{ padding: '10px 10px 10px 12px', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 6 }}>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 600, fontSize: '0.8rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{nb.title}</div>
                    <div style={{ fontSize: '0.68rem', color: '#64748B', marginTop: 2 }}>
                      {new Date(nb.updatedAt).toLocaleDateString('vi-VN')}
                    </div>
                  </div>
                  <button
                    type="button"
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
                      background: isDocMenu ? 'rgba(15,23,42,0.08)' : 'transparent',
                      color: '#64748B',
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
                    onClick={(e) => e.stopPropagation()}
                    style={{
                      position: 'absolute',
                      right: 8,
                      bottom: 40,
                      minWidth: 140,
                      background: '#fff',
                      border: '1px solid rgba(15,23,42,0.14)',
                      borderRadius: 9,
                      padding: 4,
                      boxShadow: '0 12px 30px rgba(15,23,42,0.18)',
                      zIndex: 50,
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 2,
                      fontSize: '0.74rem',
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setOpenMenu(null);
                        const next = prompt('Đổi tên sổ tay:', nb.title);
                        if (next && next.trim() && next.trim() !== nb.title) {
                          onRenameNotebook(nb.id, next.trim());
                        }
                      }}
                      style={{ display: 'flex', alignItems: 'center', gap: 8, textAlign: 'left', padding: '7px 9px', borderRadius: 6, border: 'none', background: 'transparent', color: '#0F172A', cursor: 'pointer', fontFamily: 'inherit' }}
                    >
                      <MenuIcon d="M12 20h9M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" />
                      <span>Đổi tên</span>
                    </button>
                    {notebooks.length > 1 && (
                      <>
                        <div style={{ height: 1, background: 'rgba(15,23,42,0.1)', margin: '2px 4px' }} />
                        <button
                          type="button"
                          onClick={() => {
                            setOpenMenu(null);
                            onDeleteNotebook(nb.id);
                          }}
                          style={{ display: 'flex', alignItems: 'center', gap: 8, textAlign: 'left', padding: '7px 9px', borderRadius: 6, border: 'none', background: 'transparent', color: '#DC2626', cursor: 'pointer', fontFamily: 'inherit' }}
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
    </div>
  );
};
