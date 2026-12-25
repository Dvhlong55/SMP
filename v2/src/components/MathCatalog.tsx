import { useMemo, useState } from 'react';

interface PostItem {
  title: string;
  url: string;
  category?: string;
  date?: string;
}

export default function MathCatalog({ posts }: { posts: PostItem[] }) {
  const [query, setQuery] = useState('');
  const [pageSize, setPageSize] = useState(24);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return posts;
    return posts.filter(
      (p) =>
        (p.title || '').toLowerCase().includes(q) ||
        (p.category || '').toLowerCase().includes(q)
    );
  }, [posts, query]);

  const shown = filtered.slice(0, pageSize);

  return (
    <div>
      <div style={{ display: 'flex', gap: 10, marginBottom: 18, alignItems: 'center', flexWrap: 'wrap' }}>
        <input
          type="search"
          value={query}
          onChange={(e) => { setQuery(e.target.value); setPageSize(24); }}
          placeholder={`Tìm trong ${posts.length} bài viết Toán học...`}
          style={{
            flex: 1,
            minWidth: 220,
            padding: '9px 14px',
            borderRadius: 10,
            border: '1px solid var(--border-color)',
            background: 'var(--bg-surface)',
            color: 'var(--text-primary)',
            fontFamily: 'var(--font-mono)',
            fontSize: '0.84rem',
          }}
        />
        <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
          Hiển thị {shown.length} / {filtered.length} bài
        </span>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(270px, 1fr))', gap: 14 }}>
        {shown.map((p) => (
          <a
            key={p.url}
            href={`https://smp-math.com${p.url}`}
            target="_blank"
            rel="noopener noreferrer"
            className="smp-card is-interactive"
            style={{ textDecoration: 'none', color: 'inherit', display: 'block', padding: '16px 18px' }}
          >
            <div style={{ fontSize: '0.7rem', color: 'var(--accent)', textTransform: 'uppercase', marginBottom: 6 }}>
              {p.category || 'Toán học'} {p.date ? `· ${p.date}` : ''}
            </div>
            <div style={{ fontFamily: 'var(--font-serif)', fontSize: '1.05rem', fontWeight: 700, lineHeight: 1.4 }}>
              {p.title}
            </div>
          </a>
        ))}
      </div>

      {shown.length < filtered.length && (
        <div style={{ textAlign: 'center', marginTop: 22 }}>
          <button
            type="button"
            onClick={() => setPageSize((s) => s + 24)}
            className="smp-nav-link is-active"
            style={{ border: '1px solid var(--accent)', cursor: 'pointer', padding: '9px 18px' }}
          >
            Tải thêm 24 bài ({filtered.length - shown.length} bài còn lại)
          </button>
        </div>
      )}
    </div>
  );
}
