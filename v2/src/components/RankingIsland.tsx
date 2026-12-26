import { useEffect, useState } from 'react';
import { BadgeAvatar } from '../lib/badgeIcons';

interface RankItem {
  rank: number;
  username: string;
  points: number;
  streak: number;
  avatar_badge?: string | null;
}

const API_BASE = (typeof window !== 'undefined' && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'))
  ? ''
  : 'https://smp-backend-kcwn.onrender.com';

export default function RankingIsland() {
  const [items, setItems] = useState<RankItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`${API_BASE}/api/users/leaderboard?limit=50`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const raw: RankItem[] = Array.isArray(data.items) ? data.items : [];
      const sorted = [...raw]
        .sort((a, b) => (b.points - a.points) || ((b.streak ?? 0) - (a.streak ?? 0)))
        .map((item, idx) => ({ ...item, rank: idx + 1 }));
      setItems(sorted);
    } catch {
      setError('Không thể kết nối máy chủ Ranking lúc này (CORS local hoặc máy chủ đang khởi động).');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  return (
    <div className="rk-wrap">
      <div className="rk-head">
        <h1 className="rk-title">Ranking</h1>
        <span className="rk-sub">
          {items.length ? `${items.length} thành viên cao nhất` : '50 thành viên cao nhất'}
        </span>
      </div>

      <div className="rk-list">
        {loading && <div className="rk-empty">Đang tải bảng xếp hạng...</div>}

        {!loading && error && (
          <div className="rk-empty">
            <p style={{ marginBottom: 12 }}>{error}</p>
            <button
              type="button"
              onClick={load}
              style={{
                padding: '6px 14px',
                borderRadius: 6,
                border: '1px solid var(--accent-cyan)',
                color: 'var(--accent-cyan)',
                fontSize: '0.8rem',
              }}
            >
              Thử lại
            </button>
          </div>
        )}

        {!loading && !error && items.length === 0 && (
          <div className="rk-empty">Chưa có dữ liệu xếp hạng.</div>
        )}

        {!loading && !error && items.map((u) => {
          const topClass = u.rank === 1 ? 'top1' : u.rank === 2 ? 'top2' : u.rank === 3 ? 'top3' : '';
          const initial = (u.username || '?')[0].toUpperCase();
          return (
            <a key={u.username} href={`/user?u=${encodeURIComponent(u.username)}`} className="rk-row">
              <div className={`rk-pos ${topClass}`}>#{u.rank}</div>
              <div className="rk-avatar"><BadgeAvatar badgeId={u.avatar_badge} username={u.username} size={36} /></div>
              <div className="rk-name-wrap">
                <span className="rk-name">{u.username}</span>
                <span className="rk-streak" title="Chuỗi ngày hoạt động">
                  <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    <path d="M12 2c.6 3.5-1.5 5.4-2.8 7.1-1.3 1.7-2.2 3.1-2.2 5.4a5 5 0 0 0 10 0c0-2.6-1.4-4.7-2.8-6.4-.3 1.4-1.2 2.2-2.2 2.5.7-2.2.8-5.4 0-8.6z" />
                  </svg>
                  {u.streak ?? 0}
                </span>
              </div>
              <div className="rk-pts">{u.points} điểm</div>
            </a>
          );
        })}
      </div>
    </div>
  );
}
