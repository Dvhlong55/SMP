import { useEffect, useState } from 'react';

interface ThreadItem {
  id: number | string;
  title: string;
  author_username?: string;
  reply_count?: number;
  views?: number;
  category?: string;
  created_at?: string;
}

const API_BASE = 'https://smp-backend-kcwn.onrender.com';

const FILTERS = [
  { id: 'all', label: 'Tất Cả' },
  { id: 'unanswered', label: 'Chưa thảo luận' },
  { id: 'vmo', label: 'VMO' },
  { id: 'thcs', label: 'THCS' },
  { id: 'thpt', label: 'THPT' },
];

export default function ForumIsland() {
  const [threads, setThreads] = useState<ThreadItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('all');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`${API_BASE}/api/forum/threads`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      setThreads(Array.isArray(data) ? data : (data.threads || []));
    } catch {
      setError('Không thể kết nối máy chủ Diễn đàn lúc này (CORS local hoặc máy chủ đang khởi động).');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const filtered = threads.filter((t) => {
    if (filter === 'unanswered') return (t.reply_count || 0) === 0;
    if (filter === 'all') return true;
    return (t.category || '').toLowerCase().includes(filter);
  });

  return (
    <div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 20 }}>
        {FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            className={`forum-chip ${filter === f.id ? 'active' : ''}`}
            onClick={() => setFilter(f.id)}
          >
            {f.label}
          </button>
        ))}
      </div>

      {loading && (
        <div style={{ padding: '28px 0', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
          Đang tải danh sách chủ đề...
        </div>
      )}

      {!loading && error && (
        <div className="card" style={{ textAlign: 'center', padding: 28 }}>
          <p style={{ marginBottom: 14 }}>{error}</p>
          <button
            type="button"
            onClick={load}
            style={{
              padding: '7px 16px',
              borderRadius: 6,
              border: '1px solid var(--accent-cyan)',
              color: 'var(--accent-cyan)',
              fontSize: '0.8rem',
              margin: '0 auto',
            }}
          >
            Thử lại
          </button>
        </div>
      )}

      {!loading && !error && (
        <div className="thread-list">
          {filtered.map((t) => (
            <div key={t.id} className="thread-item">
              <div className="thread-item-title">{t.title}</div>
              <div className="thread-item-meta">
                <span>@{t.author_username || 'Ẩn danh'}</span>
                <span>{t.reply_count ?? 0} bình luận</span>
                {t.category && <span>{t.category}</span>}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
