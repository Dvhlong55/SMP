import { useEffect, useState } from 'react';
import { BadgeAvatar } from '../lib/badgeIcons';

const API_BASE = (typeof window !== 'undefined' && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'))
  ? ''
  : 'https://smp-backend-kcwn.onrender.com';

const ALL_BADGES = [
  { id: 'founder', name: 'Sáng Lập' },
  { id: 'admin', name: 'Quản Trị' },
  { id: 'mod', name: 'Điều Hành' },
  { id: 'contributor', name: 'Đóng Góp' },
  { id: 'solver', name: 'Người Giải' },
  { id: 'vmo_master', name: 'VMO Master' },
  { id: 'streak_30', name: 'Bền Bỉ 30' },
  { id: 'streak_100', name: 'Huyền Thoại 100' },
  { id: 'geometry', name: 'Hình Học' },
  { id: 'number_theory', name: 'Số Học' },
  { id: 'combinatorics', name: 'Tổ Hợp' },
  { id: 'event_winner', name: 'Quán Quân' },
];

interface PublicUser {
  username: string;
  joined_at?: string;
  bio?: string;
  is_private?: boolean;
  show_stats?: boolean;
  show_streak?: boolean;
  show_threads?: boolean;
  points?: number;
  streak?: number;
  thread_count?: number;
  accepted_solutions?: number;
  comment_count?: number;
  badges?: string[];
  avatar_badge?: string | null;
  recent_threads?: Array<{ id: number; title: string }>;
}

export default function PublicProfileIsland() {
  const [user, setUser] = useState<PublicUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [chestOpen, setChestOpen] = useState(false);

  useEffect(() => {
    const u = new URLSearchParams(window.location.search).get('u') || '';
    if (!u) {
      setError('Không tìm thấy tên thành viên trong đường dẫn.');
      setLoading(false);
      return;
    }
    fetch(`${API_BASE}/api/users/public/${encodeURIComponent(u)}`)
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json();
      })
      .then((data) => setUser(data))
      .catch(() => setError('Không thể tải hồ sơ công khai lúc này.'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div style={{ maxWidth: 780, margin: '28px auto', textAlign: 'center', color: 'var(--text-muted)' }}>Đang tải trang cá nhân...</div>;
  if (error || !user) return <div style={{ maxWidth: 780, margin: '28px auto', textAlign: 'center', color: 'var(--text-muted)' }}>{error || 'Không tìm thấy thành viên.'}</div>;

  const owned = new Set(user.badges || []);

  return (
    <div style={{ maxWidth: 780, margin: '20px auto 56px', display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Card 1: Header */}
      <div style={{ background: 'var(--card-bg)', border: '1px solid var(--border-light)', borderRadius: 14, padding: '22px 26px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 14, flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <div style={{ width: 58, height: 58, borderRadius: '50%', border: '1.5px solid var(--accent-cyan)', background: 'var(--accent-cyan-dim)', color: 'var(--accent-cyan)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.4rem', fontWeight: 700, fontFamily: 'Playfair Display, serif' }}>
            <BadgeAvatar badgeId={user.avatar_badge} username={user.username} size={58} />
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <h1 style={{ fontSize: '1.35rem', margin: 0, color: 'var(--text-dark)' }}>{user.username}</h1>
              {user.show_streak !== false && (
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3, fontSize: '0.76rem', color: '#d97706', padding: '2px 8px', borderRadius: 999, background: 'rgba(217, 119, 6, 0.12)' }}>
                  🔥 {user.streak ?? 0}
                </span>
              )}
            </div>
            {user.joined_at && <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: 4 }}>Tham gia từ {user.joined_at}</div>}
            {user.bio && <p style={{ fontSize: '0.84rem', color: 'var(--text-dark)', marginTop: 6 }}>{user.bio}</p>}
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <button
            type="button"
            onClick={() => setChestOpen((s) => !s)}
            title="Rương huy hiệu"
            style={{ position: 'relative', width: 34, height: 34, borderRadius: 8, color: 'var(--text-dark)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="8" width="18" height="12" rx="2"/><path d="M3 12h18"/><path d="M12 12v3"/><path d="M5 8a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3"/></svg>
            {owned.size > 0 && (
              <span style={{ position: 'absolute', top: -2, right: -4, minWidth: 16, height: 16, padding: '0 4px', borderRadius: 999, background: 'var(--accent-cyan)', color: '#fff', fontSize: '0.64rem', fontWeight: 700, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
                {owned.size}
              </span>
            )}
          </button>
          <button
            type="button"
            title="Sao chép liên kết"
            onClick={() => navigator.clipboard?.writeText(window.location.href)}
            style={{ width: 34, height: 34, borderRadius: 8, color: 'var(--text-dark)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>
          </button>
        </div>
      </div>

      {/* 12-Badge Treasure Chest Drawer */}
      {chestOpen && (
        <div style={{ background: 'var(--card-bg)', border: '1px solid var(--border-light)', borderRadius: 14, padding: '18px 22px' }}>
          <div style={{ fontSize: '0.82rem', fontWeight: 700, marginBottom: 12 }}>Rương Huy Hiệu ({owned.size}/{ALL_BADGES.length})</div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(120px, 1fr))', gap: 10 }}>
            {ALL_BADGES.map((b) => {
              const has = owned.has(b.id);
              return (
                <div
                  key={b.id}
                  style={{
                    padding: '10px 8px',
                    borderRadius: 10,
                    textAlign: 'center',
                    fontSize: '0.76rem',
                    border: has ? '1px solid var(--accent-cyan)' : '1px dashed var(--border-light)',
                    background: has ? 'var(--accent-cyan-dim)' : 'transparent',
                    opacity: has ? 1 : 0.45,
                  }}
                >
                  {b.name}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {user.is_private ? (
        <div style={{ background: 'var(--card-bg)', border: '1px solid var(--border-light)', borderRadius: 14, padding: '32px 24px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.88rem' }}>
          Trang cá nhân này đang ở chế độ riêng tư.
        </div>
      ) : (
        <>
          {/* Card 2: Đóng góp */}
          {user.show_stats !== false && (
            <div style={{ background: 'var(--card-bg)', border: '1px solid var(--border-light)', borderRadius: 14, padding: '20px 26px' }}>
              <div style={{ fontSize: '0.84rem', fontWeight: 700, paddingBottom: 10, marginBottom: 14, borderBottom: '1px dashed var(--border-light)' }}>Đóng góp</div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(145px, 1fr))', gap: 12 }}>
                <a href="/ranking" style={{ padding: '14px 16px', borderRadius: 10, border: '1px solid var(--border-light)', background: 'var(--main-bg)', display: 'block' }}>
                  <div style={{ fontSize: '1.35rem', fontWeight: 700 }}>{user.points ?? 0}</div>
                  <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginTop: 4 }}>Điểm đóng góp →</div>
                </a>
                <div style={{ padding: '14px 16px', borderRadius: 10, border: '1px solid var(--border-light)', background: 'var(--main-bg)' }}>
                  <div style={{ fontSize: '1.35rem', fontWeight: 700 }}>{user.thread_count ?? 0}</div>
                  <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginTop: 4 }}>Chủ đề Forum</div>
                </div>
                <div style={{ padding: '14px 16px', borderRadius: 10, border: '1px solid var(--border-light)', background: 'var(--main-bg)' }}>
                  <div style={{ fontSize: '1.35rem', fontWeight: 700 }}>{user.accepted_solutions ?? 0}</div>
                  <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginTop: 4 }}>Lời giải duyệt</div>
                </div>
                <div style={{ padding: '14px 16px', borderRadius: 10, border: '1px solid var(--border-light)', background: 'var(--main-bg)' }}>
                  <div style={{ fontSize: '1.35rem', fontWeight: 700 }}>{user.comment_count ?? 0}</div>
                  <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginTop: 4 }}>Bình luận</div>
                </div>
              </div>
            </div>
          )}

          {/* Card 3: Chủ đề gần đây */}
          {user.show_threads !== false && user.recent_threads && user.recent_threads.length > 0 && (
            <div style={{ background: 'var(--card-bg)', border: '1px solid var(--border-light)', borderRadius: 14, padding: '20px 26px' }}>
              <div style={{ fontSize: '0.84rem', fontWeight: 700, paddingBottom: 10, marginBottom: 10, borderBottom: '1px dashed var(--border-light)' }}>Chủ đề gần đây</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {user.recent_threads.map((t) => (
                  <a key={t.id} href={`/forum?thread=${t.id}`} style={{ fontSize: '0.86rem', color: 'var(--text-dark)', padding: '7px 0', borderBottom: '1px solid rgba(128,128,128,0.1)' }}>
                    {t.title}
                  </a>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
