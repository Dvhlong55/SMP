import { useMemo, useState } from 'react';

interface PostItem {
  title: string;
  url: string;
  category?: string;
  date?: string;
}

const CATS = [
  { id: 'all', label: 'Tất Cả' },
  { id: 'vmo', label: 'VMO' },
  { id: 'thcs', label: 'THCS' },
  { id: 'thpt', label: 'THPT' },
  { id: 'uni', label: 'Đại Học' },
];

function detectBucket(p: PostItem): string {
  const u = (p.url || '').toLowerCase();
  const c = (p.category || '').toLowerCase();
  if (u.includes('/vmo/') || c.includes('vmo')) return 'vmo';
  if (u.includes('/thcs/') || u.includes('chuyen') || c.includes('thcs')) return 'thcs';
  if (u.includes('/thpt/') || c.includes('thpt')) return 'thpt';
  if (u.includes('/uni/') || u.includes('/dai-hoc/') || c.includes('đại học') || c.includes('uni')) return 'uni';
  if (u.includes('/life/') || c.includes('life')) return 'life';
  return 'other';
}

function toV2Href(url: string): string {
  if (!url) return '/toanhoc';
  return url.replace(/\.html$/i, '');
}

export default function MathCatalog({ posts }: { posts: PostItem[] }) {
  const [query, setQuery] = useState('');
  const [cat, setCat] = useState('all');
  const [pageSize, setPageSize] = useState(24);

  const mathPosts = useMemo(() => posts.filter((p) => detectBucket(p) !== 'life'), [posts]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return mathPosts.filter((p) => {
      if (cat !== 'all' && detectBucket(p) !== cat) return false;
      if (q && !(p.title || '').toLowerCase().includes(q) && !(p.category || '').toLowerCase().includes(q)) return false;
      return true;
    });
  }, [mathPosts, cat, query]);

  const shown = filtered.slice(0, pageSize);

  return (
    <div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 14 }}>
        {CATS.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => { setCat(c.id); setPageSize(24); }}
            className={`smp-nav-link ${cat === c.id ? 'is-active' : ''}`}
            style={{ border: '1px solid var(--border-color)', cursor: 'pointer' }}
          >
            {c.label}
          </button>
        ))}
      </div>

      <div style={{ display: 'flex', gap: 10, marginBottom: 18, alignItems: 'center', flexWrap: 'wrap' }}>
        <input
          type="search"
          value={query}
          onChange={(e) => { setQuery(e.target.value); setPageSize(24); }}
          placeholder={`Tìm trong ${mathPosts.length} bài viết Toán học...`}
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
            href={toV2Href(p.url)}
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
