import { useEffect, useMemo, useState } from 'react';

interface Thread {
  id: string;
  title: string;
  author_name: string;
  replyCount: number;
  viewCount: number;
  createdAt: string;
}

const API_BASE = 'https://smp-backend-kcwn.onrender.com';

export default function ForumIsland() {
  const [threads, setThreads] = useState<Thread[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState<'all' | 'unanswered'>('all');
  const [query, setQuery] = useState('');

  const loadThreads = () => {
    setLoading(true);
    setError('');
    fetch(`${API_BASE}/api/forum/threads?limit=40`)
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json();
      })
      .then((data) => {
        if (Array.isArray(data)) setThreads(data);
      })
      .catch(() => {
        setError('Không thể kết nối máy chủ Diễn đàn (kiểm tra mạng hoặc CORS local).');
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadThreads();
  }, []);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return threads.filter((t) => {
      if (filter === 'unanswered' && (t.replyCount || 0) !== 0) return false;
      if (q && !t.title.toLowerCase().includes(q) && !(t.author_name || '').toLowerCase().includes(q)) return false;
      return true;
    });
  }, [threads, filter, query]);

  return (
    <div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 16, alignItems: 'center' }}>
        <button
          type="button"
          onClick={() => setFilter('all')}
          className={`smp-nav-link ${filter === 'all' ? 'is-active' : ''}`}
          style={{ border: '1px solid var(--border-color)', cursor: 'pointer' }}
        >
          Tất Cả ({threads.length})
        </button>
        <button
          type="button"
          onClick={() => setFilter('unanswered')}
          className={`smp-nav-link ${filter === 'unanswered' ? 'is-active' : ''}`}
          style={{ border: '1px solid var(--border-color)', cursor: 'pointer' }}
        >
          Chưa thảo luận ({threads.filter((t) => (t.replyCount || 0) === 0).length})
        </button>
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Tìm chủ đề hoặc tác giả..."
          style={{
            flex: 1,
            minWidth: 200,
            padding: '8px 12px',
            borderRadius: 10,
            border: '1px solid var(--border-color)',
            background: 'var(--bg-surface)',
            color: 'var(--text-primary)',
            fontFamily: 'var(--font-mono)',
            fontSize: '0.82rem',
          }}
        />
      </div>

      {loading ? (
        <div className="smp-card" style={{ color: 'var(--text-muted)', fontSize: '0.84rem' }}>
          Đang tải danh sách chủ đề từ smp-backend...
        </div>
      ) : error ? (
        <div className="smp-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap', fontSize: '0.84rem' }}>
          <span style={{ color: 'var(--text-muted)' }}>{error}</span>
          <button type="button" onClick={loadThreads} className="smp-nav-link is-active" style={{ border: '1px solid var(--accent)', cursor: 'pointer' }}>Thử lại</button>
        </div>
      ) : visible.length === 0 ? (
        <div className="smp-card" style={{ color: 'var(--text-muted)', fontSize: '0.84rem' }}>
          Không tìm thấy chủ đề phù hợp.
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {visible.map((t) => (
            <div key={t.id} className="smp-card is-interactive" style={{ padding: '16px 20px' }}>
              <div style={{ fontFamily: 'var(--font-serif)', fontSize: '1.12rem', fontWeight: 700, marginBottom: 6 }}>
                {t.title}
              </div>
              <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', display: 'flex', gap: 14, flexWrap: 'wrap' }}>
                <span style={{ color: 'var(--accent-gold)', fontWeight: 600 }}>{t.author_name}</span>
                <span>{t.viewCount || 0} lượt xem</span>
                <span>{t.replyCount || 0} bình luận</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
