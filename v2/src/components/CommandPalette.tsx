import { useEffect, useMemo, useRef, useState } from 'react';

interface SearchEntry {
  title: string;
  url: string;
  category?: string;
}

export default function CommandPalette({ entries }: { entries: SearchEntry[] }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen((v) => !v);
      } else if (e.key === 'Escape') {
        setOpen(false);
      }
    };
    const onOpenEvt = () => setOpen(true);
    window.addEventListener('keydown', onKey);
    window.addEventListener('smp-open-cmdk', onOpenEvt);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('smp-open-cmdk', onOpenEvt);
    };
  }, []);

  useEffect(() => {
    if (open) {
      setQ('');
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  const results = useMemo(() => {
    const kw = q.trim().toLowerCase();
    if (!kw) return entries.slice(0, 8);
    return entries.filter((it) => it.title.toLowerCase().includes(kw)).slice(0, 12);
  }, [entries, q]);

  if (!open) return null;

  return (
    <div
      onClick={(e) => { if (e.target === e.currentTarget) setOpen(false); }}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 99999,
        background: 'rgba(0, 0, 0, 0.55)',
        display: 'flex',
        alignItems: 'flex-start',
        justifyContent: 'center',
        padding: '12vh 16px 24px',
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: 580,
          padding: 18,
          borderRadius: 12,
          background: 'var(--card-bg)',
          border: '1px solid var(--border-light)',
          boxShadow: '0 24px 60px rgba(0,0,0,0.38)',
          opacity: 1,
        }}
      >
        <input
          ref={inputRef}
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Tìm nhanh bài viết Toán học, Diễn đàn, Ranking... (Esc để đóng)"
          style={{
            width: '100%',
            padding: '11px 14px',
            borderRadius: 8,
            border: '1px solid var(--border-light)',
            background: 'var(--main-bg)',
            color: 'var(--text-dark)',
            fontFamily: "'JetBrains Mono', monospace",
            fontSize: '0.86rem',
            outline: 'none',
            marginBottom: 12,
            boxSizing: 'border-box',
          }}
        />
        <div style={{ display: 'flex', flexDirection: 'column', gap: 2, maxHeight: '52vh', overflowY: 'auto' }}>
          {results.length === 0 ? (
            <div style={{ padding: '18px 10px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.84rem' }}>
              Không tìm thấy kết quả phù hợp.
            </div>
          ) : results.map((it) => (
            <a
              key={it.url}
              href={it.url.replace(/\.html$/i, '')}
              onClick={() => setOpen(false)}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
                padding: '10px 12px',
                borderRadius: 8,
                color: 'var(--text-dark)',
                textDecoration: 'none',
                fontSize: '0.85rem',
                fontFamily: "'JetBrains Mono', monospace",
              }}
              onMouseEnter={(e) => { e.currentTarget.style.background = 'var(--accent-cyan-dim)'; }}
              onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; }}
            >
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {it.title}
              </span>
              <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', flexShrink: 0 }}>
                {it.category || 'SMP'}
              </span>
            </a>
          ))}
        </div>
      </div>
    </div>
  );
}
