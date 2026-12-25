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

  useEffect(() => {
    let alive = true;
    fetch(`${API_BASE}/api/users/leaderboard?limit=50`)
      .then((r) => (r.ok ? r.json() : { items: [] }))
      .then((data) => {
        if (alive && Array.isArray(data.items)) setItems(data.items);
      })
      .catch(() => {})
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => { alive = false; };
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
