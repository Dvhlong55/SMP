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
    return entries.filter((it) => it.title.toLowerCase().includes(kw)).slice(0, 10);
  }, [entries, q]);

  if (!open) return null;

  return (
    <div
      onClick={(e) => { if (e.target === e.currentTarget) setOpen(false); }}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 9999,
        background: 'rgba(0, 0, 0, 0.45)',
        display: 'flex',
        alignItems: 'flex-start',
        justifyContent: 'center',
        padding: '12vh 16px 24px',
      }}
    >
      <div
        className="smp-card"
        style={{ width: '100%', maxWidth: 560, padding: 16, boxShadow: '0 20px 50px rgba(0,0,0,0.28)' }}
      >
        <input
          ref={inputRef}
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Tìm nhanh bài viết Toán học, Diễn đàn, Ranking... (Esc để đóng)"
          style={{
            width: '100%',
            padding: '10px 12px',
            borderRadius: 10,
            border: '1px solid var(--border-color)',
            background: 'var(--bg-page)',
            color: 'var(--text-primary)',
            fontFamily: 'var(--font-mono)',
            fontSize: '0.86rem',
            marginBottom: 10,
          }}
        />
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4, maxHeight: '52vh', overflowY: 'auto' }}>
          {results.map((it) => (
            <a
              key={it.url}
              href={it.url.replace(/\.html$/i, '')}
              onClick={() => setOpen(false)}
              className="smp-nav-link"
              style={{ justifyContent: 'space-between', padding: '9px 10px' }}
            >
              <span style={{ color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {it.title}
              </span>
              <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', flexShrink: 0 }}>
                {it.category || 'SMP'}
              </span>
            </a>
          ))}
        </div>
      </div>
    </div>
  );
}
