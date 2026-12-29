import React, { useState } from 'react';
import type { CreateNotebookOptions, PaperStyle } from './types';

export const NOTEBOOK_COVERS = [
  { id: 'white', label: 'Trắng', bg: '#f1f5f9', spine: '#e2e8f0', text: '#009eb3', border: 'rgba(15,23,42,0.12)' },
  { id: 'teal', label: 'Xanh ngọc', bg: '#008ea1', spine: '#007382', text: '#ffffff', border: 'transparent' },
  { id: 'navy', label: 'Xanh đêm', bg: '#1e293b', spine: '#0f172a', text: '#e2e8f0', border: 'transparent' },
  { id: 'crimson', label: 'Đỏ đô', bg: '#992222', spine: '#7c1a1a', text: '#ffffff', border: 'transparent' },
  { id: 'forest', label: 'Xanh rêu', bg: '#266146', spine: '#1c4a35', text: '#ffffff', border: 'transparent' },
  { id: 'sand', label: 'Vàng cát', bg: '#d4b47c', spine: '#be9c63', text: '#1e293b', border: 'transparent' },
] as const;

export const PAPER_TEMPLATES: { id: PaperStyle; label: string }[] = [
  { id: 'dot', label: 'Chấm bi' },
  { id: 'blank', label: 'Trơn' },
  { id: 'ruled', label: 'Kẻ ngang' },
  { id: 'grid', label: 'Ô vuông' },
  { id: 'graph', label: 'Ô li' },
  { id: 'margin-left', label: 'Lề trái' },
  { id: 'margin-right', label: 'Lề phải' },
  { id: 'margin-both', label: 'Lề hai bên' },
  { id: 'cornell', label: 'Cornell' },
  { id: 'isometric', label: 'Đẳng cự' },
];

export const BEAMER_THEMES = [
  { id: 'madrid' as const, label: 'Madrid', bar: '#2b2fa8', accent: '#3b42c4', boxBg: '#eef0ff', barText: '#ffffff' },
  { id: 'berlin' as const, label: 'Berlin', bar: '#1e235c', accent: '#2b328a', boxBg: '#eef0f8', barText: '#ffffff' },
  { id: 'metropolis' as const, label: 'Metropolis', bar: '#23373b', accent: '#eb811b', boxBg: '#f6f4f0', barText: '#ffffff' },
  { id: 'cambridge' as const, label: 'CambridgeUS', bar: '#8c1515', accent: '#a81d1d', boxBg: '#fdf2f2', barText: '#ffffff' },
  { id: 'smp' as const, label: 'SMP', bar: '#0f172a', accent: '#009eb3', boxBg: '#f1f5f9', barText: '#ffffff' },
];

export const BEAMER_OUTLINES = [
  {
    id: 'lecture' as const,
    label: 'Bài giảng chuyên đề',
    desc: '1. Trang bìa · 2. Mục lục · 3. Định nghĩa · 4. Định lý & chứng minh · 5. Ví dụ · 6. Bài tập',
  },
  {
    id: 'solutions' as const,
    label: 'Chữa đề',
    desc: '1. Trang bìa · 2. Đề bài · 3. Phân tích ý tưởng · 4. Lời giải chi tiết · 5. Mở rộng',
  },
  {
    id: 'report' as const,
    label: 'Báo cáo',
    desc: '1. Trang bìa · 2. Đặt vấn đề · 3. Kết quả chính · 4. Chứng minh · 5. Kết luận',
  },
];

export function PaperPatternSvg({ style, idPrefix }: { style: PaperStyle; idPrefix: string }) {
  const pid = `${idPrefix}_${style}`;
  return (
    <svg viewBox="0 0 100 120" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" style={{ display: 'block' }}>
      <defs>
        {style === 'dot' && (
          <pattern id={pid} width="10" height="10" patternUnits="userSpaceOnUse">
            <circle cx="5" cy="5" r="0.9" fill="#94a3b8" />
          </pattern>
        )}
        {style === 'ruled' && (
          <pattern id={pid} width="100" height="14" patternUnits="userSpaceOnUse">
            <line x1="0" y1="14" x2="100" y2="14" stroke="#cbd5e1" strokeWidth="0.9" />
          </pattern>
        )}
        {style === 'grid' && (
          <pattern id={pid} width="14" height="14" patternUnits="userSpaceOnUse">
            <path d="M 14 0 L 0 0 0 14" fill="none" stroke="#cbd5e1" strokeWidth="0.8" />
          </pattern>
        )}
        {style === 'graph' && (
          <pattern id={pid} width="24" height="24" patternUnits="userSpaceOnUse">
            <path d="M 6 0 L 6 24 M 12 0 L 12 24 M 18 0 L 18 24 M 0 6 L 24 6 M 0 12 L 24 12 M 0 18 L 24 18" fill="none" stroke="rgba(59,130,246,0.22)" strokeWidth="0.5" />
            <path d="M 24 0 L 0 0 0 24" fill="none" stroke="rgba(59,130,246,0.52)" strokeWidth="0.9" />
          </pattern>
        )}
        {style === 'isometric' && (
          <pattern id={pid} width="20" height="17.32" patternUnits="userSpaceOnUse">
            <path d="M0 0 L20 0 M0 17.32 L20 17.32 M0 0 L10 17.32 L20 0 M10 0 L0 17.32 M10 0 L20 17.32" fill="none" stroke="#cbd5e1" strokeWidth="0.6" />
          </pattern>
        )}
      </defs>
      <rect width="100" height="120" fill="#ffffff" />
      {(style === 'dot' || style === 'ruled' || style === 'grid' || style === 'graph' || style === 'isometric') && (
        <rect width="100" height="120" fill={`url(#${pid})`} />
      )}
      {(style === 'margin-left' || style === 'margin-right' || style === 'margin-both' || style === 'cornell') && (
        <>
          {Array.from({ length: 8 }, (_, i) => (
            <line key={i} x1="0" y1={18 + i * 13} x2="100" y2={18 + i * 13} stroke="#cbd5e1" strokeWidth="0.85" />
          ))}
          {(style === 'margin-left' || style === 'margin-both') && (
            <line x1="18" y1="0" x2="18" y2="120" stroke="#ef4444" strokeWidth="1" opacity="0.7" />
          )}
          {(style === 'margin-right' || style === 'margin-both') && (
            <line x1="82" y1="0" x2="82" y2="120" stroke="#ef4444" strokeWidth="1" opacity="0.7" />
          )}
          {style === 'cornell' && (
            <>
              <line x1="28" y1="0" x2="28" y2="120" stroke="#ef4444" strokeWidth="1" opacity="0.75" />
              <line x1="0" y1="96" x2="100" y2="96" stroke="#ef4444" strokeWidth="1" opacity="0.75" />
            </>
          )}
        </>
      )}
    </svg>
  );
}

export function CreateA4NotebookModal({
  defaultTitle,
  onClose,
  onCreate,
}: {
  defaultTitle: string;
  onClose: () => void;
  onCreate: (opts: CreateNotebookOptions) => void;
}) {
  const [title, setTitle] = useState(defaultTitle);
  const [coverId, setCoverId] = useState<(typeof NOTEBOOK_COVERS)[number]['id']>('white');
  const [paperStyle, setPaperStyle] = useState<PaperStyle>('dot');

  const cover = NOTEBOOK_COVERS.find((c) => c.id === coverId) || NOTEBOOK_COVERS[0];
  const paper = PAPER_TEMPLATES.find((p) => p.id === paperStyle) || PAPER_TEMPLATES[0];

  return (
    <div className="smp-create-overlay" onClick={onClose}>
      <div className="smp-create-modal" onClick={(e) => e.stopPropagation()}>
        <div className="smp-create-left">
          <div
            className="smp-create-cover-preview"
            style={{ background: cover.bg, borderColor: cover.border, color: cover.text }}
          >
            <div className="smp-create-cover-spine" style={{ background: cover.spine }} />
            <div className="smp-create-cover-title">{title.trim() || defaultTitle}</div>
          </div>

          <div className="smp-create-paper-preview">
            <PaperPatternSvg style={paperStyle} idPrefix="a4_big" />
          </div>

          <div className="smp-create-caption">
            A4 · {paper.label} · bìa {cover.label}
          </div>
        </div>

        <div className="smp-create-right">
          <h3 className="smp-create-heading">Tạo sổ mới</h3>
          <input
            type="text"
            className="smp-create-input"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={defaultTitle}
            autoFocus
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                onCreate({ title: title.trim() || defaultTitle, paperStyle, coverColor: cover.bg });
              }
            }}
          />

          <div className="smp-create-section-label">TRANG BÌA</div>
          <div className="smp-cover-grid">
            {NOTEBOOK_COVERS.map((c) => (
              <button
                key={c.id}
                type="button"
                className={`smp-cover-opt ${coverId === c.id ? 'active' : ''}`}
                onClick={() => setCoverId(c.id)}
              >
                <span className="smp-cover-swatch" style={{ background: c.bg, borderColor: c.border }}>
                  <span className="smp-cover-swatch-spine" style={{ background: c.spine }} />
                </span>
                <span className="smp-cover-opt-label">{c.label}</span>
              </button>
            ))}
          </div>

          <div className="smp-create-section-label">MẪU GIẤY</div>
          <div className="smp-paper-grid">
            {PAPER_TEMPLATES.map((p) => (
              <button
                key={p.id}
                type="button"
                className={`smp-paper-opt ${paperStyle === p.id ? 'active' : ''}`}
                onClick={() => setPaperStyle(p.id)}
              >
                <span className="smp-paper-thumb">
                  <PaperPatternSvg style={p.id} idPrefix="a4_th" />
                </span>
                <span className="smp-paper-opt-label">{p.label}</span>
              </button>
            ))}
          </div>

          <div className="smp-create-footer">
            <button type="button" className="smp-create-btn-cancel" onClick={onClose}>
              Hủy
            </button>
            <button
              type="button"
              className="smp-create-btn-primary"
              onClick={() => onCreate({ title: title.trim() || defaultTitle, paperStyle, coverColor: cover.bg })}
            >
              Tạo sổ
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function CreateBeamerModal({
  onClose,
  onCreate,
}: {
  onClose: () => void;
  onCreate: (opts: CreateNotebookOptions) => void;
}) {
  const today = new Date();
  const defaultDate = `${String(today.getDate()).padStart(2, '0')}/${String(today.getMonth() + 1).padStart(2, '0')}/${today.getFullYear()}`;
  const [themeId, setThemeId] = useState<(typeof BEAMER_THEMES)[number]['id']>('smp');
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('SMP Author');
  const [org, setOrg] = useState('SMP');
  const [date, setDate] = useState(defaultDate);
  const [outlineId, setOutlineId] = useState<(typeof BEAMER_OUTLINES)[number]['id']>('lecture');

  const theme = BEAMER_THEMES.find((t) => t.id === themeId) || BEAMER_THEMES[4];
  const outline = BEAMER_OUTLINES.find((o) => o.id === outlineId) || BEAMER_OUTLINES[0];

  return (
    <div className="smp-create-overlay" onClick={onClose}>
      <div className="smp-create-modal" onClick={(e) => e.stopPropagation()}>
        <div className="smp-create-left smp-create-left-beamer">
          <div className="smp-beamer-preview-label">TRANG BÌA</div>
          <div className="smp-beamer-slide-card">
            <div className="smp-beamer-top-stripe" style={{ background: theme.bar }} />
            <div className="smp-beamer-title-box" style={{ background: theme.accent, color: theme.barText }}>
              {title.trim() || 'Bài giảng mới'}
            </div>
            <div className="smp-beamer-meta">
              <div style={{ fontWeight: 700 }}>{author || 'SMP Author'}</div>
              <div>{org || 'SMP'}</div>
              <div style={{ opacity: 0.75 }}>{date}</div>
            </div>
          </div>

          <div className="smp-beamer-preview-label" style={{ marginTop: 14 }}>SLIDE NỘI DUNG</div>
          <div className="smp-beamer-slide-card">
            <div className="smp-beamer-top-stripe" style={{ background: theme.bar }} />
            <div className="smp-beamer-content-hdr" style={{ background: theme.accent, color: theme.barText }}>
              Định lý Fermat nhỏ
            </div>
            <div className="smp-beamer-thm-box" style={{ background: theme.boxBg }}>
              <div className="smp-beamer-thm-hdr" style={{ background: theme.accent, color: theme.barText }}>
                Định lý
              </div>
              <div className="smp-beamer-thm-body">
                Cho <em>p</em> nguyên tố và <em>a</em> nguyên. Khi đó
                <div style={{ textAlign: 'center', marginTop: 4, fontStyle: 'italic' }}>
                  a<sup>p</sup> ≡ a (mod p).
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="smp-create-right">
          <h3 className="smp-create-heading">Tạo slide Beamer</h3>

          <div className="smp-create-section-label">THEME</div>
          <div className="smp-beamer-themes">
            {BEAMER_THEMES.map((t) => (
              <button
                key={t.id}
                type="button"
                className={`smp-beamer-theme-opt ${themeId === t.id ? 'active' : ''}`}
                onClick={() => setThemeId(t.id)}
              >
                <span className="smp-beamer-theme-thumb">
                  <span style={{ display: 'block', height: 6, background: t.bar }} />
                  <span style={{ display: 'block', height: 3, width: '74%', margin: '6px auto 4px', borderRadius: 2, background: t.accent }} />
                  <span style={{ display: 'block', height: 3, width: '54%', margin: '0 auto', borderRadius: 2, background: '#cbd5e1' }} />
                </span>
                <span className="smp-paper-opt-label">{t.label}</span>
              </button>
            ))}
          </div>

          <div className="smp-create-section-label">THÔNG TIN</div>
          <input
            type="text"
            className="smp-create-input"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Tiêu đề bài giảng"
            autoFocus
          />
          <div className="smp-beamer-meta-row">
            <input type="text" className="smp-create-input" value={author} onChange={(e) => setAuthor(e.target.value)} placeholder="Tác giả" />
            <input type="text" className="smp-create-input" value={org} onChange={(e) => setOrg(e.target.value)} placeholder="Đơn vị" />
            <input type="text" className="smp-create-input" value={date} onChange={(e) => setDate(e.target.value)} placeholder="Ngày" />
          </div>

          <div className="smp-create-section-label">KHUNG BÀI</div>
          <div className="smp-beamer-outlines">
            {BEAMER_OUTLINES.map((o) => (
              <button
                key={o.id}
                type="button"
                className={`smp-beamer-outline-pill ${outlineId === o.id ? 'active' : ''}`}
                onClick={() => setOutlineId(o.id)}
              >
                {o.label}
              </button>
            ))}
          </div>
          <div className="smp-beamer-outline-desc">{outline.desc}</div>

          <div className="smp-create-footer">
            <button type="button" className="smp-create-btn-cancel" onClick={onClose}>
              Hủy
            </button>
            <button
              type="button"
              className="smp-create-btn-primary"
              onClick={() =>
                onCreate({
                  title: title.trim() || 'Bài giảng mới',
                  paperStyle: 'blank',
                  coverColor: theme.accent,
                  beamerTheme: themeId,
                  beamerAuthor: author,
                  beamerOrg: org,
                  beamerDate: date,
                  beamerOutline: outlineId,
                })
              }
            >
              Tạo slide
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
