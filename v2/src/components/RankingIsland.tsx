import { useEffect, useState } from 'react';

interface RankItem {
  rank: number;
  username: string;
  points: number;
  streak: number | null;
}

const API_BASE = 'https://smp-backend-kcwn.onrender.com';

export default function RankingIsland() {
  const [items, setItems] = useState<RankItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadRanking = () => {
    setLoading(true);
    setError('');
    fetch(`${API_BASE}/api/users/leaderboard?limit=50`)
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json();
      })
      .then((data) => {
        if (Array.isArray(data.items)) setItems(data.items);
      })
      .catch(() => {
        setError('Không thể tải bảng xếp hạng (kiểm tra mạng hoặc CORS local).');
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadRanking();
  }, []);

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 16 }}>
        <h1 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.8rem', margin: 0 }}>Ranking</h1>
        <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
          {items.length > 0 ? `${items.length} thành viên cao nhất` : 'Bảng xếp hạng đóng góp'}
        </span>
      </div>

      <div className="smp-card" style={{ padding: 0, overflow: 'hidden' }}>
        {loading ? (
          <div style={{ padding: 24, color: 'var(--text-muted)', fontSize: '0.84rem' }}>Đang tải bảng xếp hạng...</div>
        ) : error ? (
          <div style={{ padding: 20, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap', fontSize: '0.84rem' }}>
            <span style={{ color: 'var(--text-muted)' }}>{error}</span>
            <button type="button" onClick={loadRanking} className="smp-nav-link is-active" style={{ border: '1px solid var(--accent)', cursor: 'pointer' }}>Thử lại</button>
          </div>
        ) : items.length === 0 ? (
          <div style={{ padding: 24, color: 'var(--text-muted)', fontSize: '0.84rem' }}>Chưa có dữ liệu.</div>
        ) : (
          items.map((u) => (
            <div
              key={u.username}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 14,
                padding: '12px 18px',
                borderBottom: '1px solid var(--border-color)',
              }}
            >
              <span style={{ width: 32, fontWeight: 700, color: u.rank <= 3 ? 'var(--accent)' : 'var(--text-muted)' }}>
                #{u.rank}
              </span>
              <span style={{ flex: 1, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 8 }}>
                {u.username}
                {u.streak !== null && u.streak !== undefined && (
                  <span style={{ fontSize: '0.72rem', color: '#d97706', background: 'rgba(217,119,6,0.1)', padding: '2px 7px', borderRadius: 999 }}>
                    🔥 {u.streak}
                  </span>
                )}
              </span>
              <span style={{ fontWeight: 700 }}>{u.points}</span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
