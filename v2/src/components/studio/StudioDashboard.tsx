// ========================================================
//   SMP Studio 2.0 — 2-Column Academic Editorial Dashboard
//   Sidebar (22%) + Quick Launch & Document Grid (78%)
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
  onCloseDashboard: () => void;
}

export const StudioDashboard: React.FC<StudioDashboardProps> = ({
  notebooks,
  trashCount,
  folders,
  onOpenNotebook,
  onCreateNotebook,
  onImportPdf,
  onDeleteNotebook,
  onCloseDashboard,
}) => {
  const [selectedFolder, setSelectedFolder] = useState<string>('ALL');
  const [search, setSearch] = useState('');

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
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 999990,
        display: 'grid',
        gridTemplateColumns: '240px 1fr',
        background: '#FAF8F2',
        color: '#0F172A',
        fontFamily: "'Inter', 'Plus Jakarta Sans', system-ui, sans-serif",
      }}
    >
      {/* Left Sidebar (~22%) */}
      <aside
        style={{
          background: '#0F172A',
          color: '#F8FAFC',
          padding: '18px 14px',
          display: 'flex',
          flexDirection: 'column',
          gap: 14,
          overflowY: 'auto',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 800, fontSize: '0.96rem', letterSpacing: '-0.01em' }}>
            <span style={{ display: 'inline-block', width: 10, height: 10, borderRadius: '50%', background: '#B91C1C' }} />
            <span>SMP Studio</span>
          </div>
          <button
            type="button"
            onClick={onCloseDashboard}
            title="Quay lại trang đang viết"
            style={{ border: 'none', background: 'rgba(255,255,255,0.1)', color: '#fff', borderRadius: 6, width: 26, height: 26, cursor: 'pointer' }}
          >
            ×
          </button>
        </div>

        <button
          type="button"
          onClick={() => onCreateNotebook('a4', selectedFolder !== 'ALL' && selectedFolder !== 'UNFILED' ? selectedFolder : undefined)}
          style={{
            width: '100%',
            padding: '10px 12px',
            borderRadius: 10,
            border: 'none',
            background: '#B91C1C',
            color: '#fff',
            fontWeight: 700,
            fontSize: '0.84rem',
            cursor: 'pointer',
            textAlign: 'center',
          }}
        >
          + Tạo sổ mới (A4)
        </button>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: '0.82rem' }}>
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
                padding: '8px 10px',
                borderRadius: 8,
                border: 'none',
                background: selectedFolder === sys.id ? 'rgba(185,28,28,0.22)' : 'transparent',
                color: selectedFolder === sys.id ? '#fff' : '#CBD5E1',
                fontWeight: selectedFolder === sys.id ? 600 : 400,
                cursor: 'pointer',
                textAlign: 'left',
              }}
            >
              <span>{sys.label}</span>
              <span style={{ opacity: 0.65 }}>{sys.count}</span>
            </button>
          ))}
        </div>

        <div style={{ fontSize: '0.7rem', fontWeight: 700, opacity: 0.5, letterSpacing: '0.06em', padding: '0 10px' }}>
          THƯ MỤC
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: '0.82rem', flex: 1 }}>
          {folders.map((f) => {
            const cnt = notebooks.filter((n) => (n.folder || '') === f).length;
            return (
              <button
                key={f}
                type="button"
                onClick={() => setSelectedFolder(f)}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  padding: '8px 10px',
                  borderRadius: 8,
                  border: 'none',
                  background: selectedFolder === f ? 'rgba(180,138,62,0.22)' : 'transparent',
                  color: selectedFolder === f ? '#FDE68A' : '#CBD5E1',
                  fontWeight: selectedFolder === f ? 600 : 400,
                  cursor: 'pointer',
                  textAlign: 'left',
                }}
              >
                <span>{f}</span>
                <span style={{ opacity: 0.65 }}>{cnt}</span>
              </button>
            );
          })}
        </div>

        <div style={{ fontSize: '0.74rem', opacity: 0.6, paddingTop: 10, borderTop: '1px solid rgba(255,255,255,0.1)' }}>
          Thùng rác: {trashCount} · Local IndexedDB
        </div>
      </aside>

      {/* Right Main Workspace (~78%) */}
      <main style={{ padding: '22px 28px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16 }}>
          <h2 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 700 }}>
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
              padding: '0 12px',
              borderRadius: 10,
              border: '1px solid rgba(15,23,42,0.14)',
              background: '#fff',
              fontSize: '0.84rem',
            }}
          />
        </div>

        {/* Quick Launch Strip (4 Cards) */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 12 }}>
          {[
            { title: 'Blank A4', sub: 'Giấy chấm bi Cream', badge: 'A4', onClick: () => onCreateNotebook('a4') },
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
                borderRadius: 12,
                border: '1px solid rgba(15,23,42,0.1)',
                background: '#fff',
                textAlign: 'left',
                cursor: 'pointer',
                display: 'flex',
                flexDirection: 'column',
                gap: 4,
                boxShadow: '0 2px 8px rgba(15,23,42,0.04)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontWeight: 700, fontSize: '0.88rem', color: '#0F172A' }}>{c.title}</span>
                <span style={{ fontSize: '0.66rem', fontWeight: 700, padding: '2px 6px', borderRadius: 6, background: 'rgba(180,138,62,0.16)', color: '#92400E' }}>{c.badge}</span>
              </div>
              <span style={{ fontSize: '0.75rem', color: '#64748B' }}>{c.sub}</span>
            </button>
          ))}
        </div>

        {/* Document Grid */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(190px, 1fr))', gap: 14 }}>
          {filtered.map((nb) => (
            <div
              key={nb.id}
              onClick={() => onOpenNotebook(nb.id)}
              style={{
                borderRadius: 12,
                border: '1px solid rgba(15,23,42,0.1)',
                background: '#fff',
                overflow: 'hidden',
                cursor: 'pointer',
                display: 'flex',
                flexDirection: 'column',
                boxShadow: '0 4px 12px rgba(15,23,42,0.05)',
              }}
            >
              <div style={{ height: 130, background: '#FAF8F2', display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative', borderBottom: '1px solid rgba(15,23,42,0.06)' }}>
                <span style={{ fontSize: '0.72rem', opacity: 0.35, fontWeight: 600 }}>SMP NOTE</span>
                {nb.folder && (
                  <span style={{ position: 'absolute', top: 8, right: 8, fontSize: '0.64rem', fontWeight: 700, padding: '2px 6px', borderRadius: 6, background: '#0F172A', color: '#fff' }}>
                    {nb.folder}
                  </span>
                )}
              </div>
              <div style={{ padding: '10px 12px', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 6 }}>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontWeight: 600, fontSize: '0.84rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{nb.title}</div>
                  <div style={{ fontSize: '0.7rem', color: '#64748B', marginTop: 2 }}>
                    {new Date(nb.updatedAt).toLocaleDateString('vi-VN')}
                  </div>
                </div>
                {notebooks.length > 1 && (
                  <button
                    type="button"
                    title="Chuyển vào Thùng rác"
                    onClick={(e) => { e.stopPropagation(); onDeleteNotebook(nb.id); }}
                    style={{ border: 'none', background: 'transparent', color: '#94A3B8', cursor: 'pointer', fontSize: '0.82rem' }}
                  >
                    ✕
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
};
