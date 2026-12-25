import { useEffect, useState } from 'react';

const API_BASE = 'https://smp-backend-kcwn.onrender.com';

interface PublicUser {
  username: string;
  joined_at?: string;
  bio?: string;
  is_private?: boolean;
  points?: number;
  streak?: number;
  thread_count?: number;
  accepted_solutions?: number;
  comment_count?: number;
  badges?: string[];
  recent_threads?: Array<{ id: number; title: string }>;
}

export default function PublicProfileIsland() {
  const [user, setUser] = useState<PublicUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showChest, setShowChest] = useState(false);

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

  return (
    <div style={{ maxWidth: 780, margin: '20px auto 56px', background: 'var(--card-bg)', border: '1px solid var(--border-light)', borderRadius: 14, padding: '26px 28px' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 14, flexWrap: 'wrap', paddingBottom: 18, borderBottom: '1px dashed var(--border-light)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <div style={{ width: 58, height: 58, borderRadius: '50%', border: '1.5px solid var(--accent-cyan)', background: 'var(--accent-cyan-dim)', color: 'var(--accent-cyan)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.4rem', fontWeight: 700, fontFamily: 'Playfair Display, serif' }}>
            {user.username[0].toUpperCase()}
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <h1 style={{ fontSize: '1.35rem', margin: 0, color: 'var(--text-dark)' }}>{user.username}</h1>
              {typeof user.streak === 'number' && (
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3, fontSize: '0.76rem', color: '#d97706', padding: '2px 8px', borderRadius: 999, background: 'rgba(217, 119, 6, 0.12)' }}>
                  🔥 {user.streak}
                </span>
              )}
            </div>
            {user.joined_at && <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: 4 }}>Tham gia từ {user.joined_at}</div>}
            {user.bio && <p style={{ fontSize: '0.84rem', color: 'var(--text-dark)', marginTop: 6 }}>{user.bio}</p>}
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button type="button" onClick={() => setShowChest((s) => !s)} title="Kho huy hiệu" style={{ padding: '6px 10px', borderRadius: 8, border: '1px solid var(--border-light)', color: 'var(--text-dark)', fontSize: '0.78rem' }}>
            Huy hiệu ({user.badges?.length || 0})
          </button>
          <button
            type="button"
            title="Sao chép liên kết"
            onClick={() => navigator.clipboard?.writeText(window.location.href)}
            style={{ padding: '6px 10px', borderRadius: 8, border: '1px solid var(--border-light)', color: 'var(--text-dark)', fontSize: '0.78rem' }}
          >
            Copy link
          </button>
        </div>
      </div>

      {showChest && (
        <div style={{ padding: '14px 0', borderBottom: '1px dashed var(--border-light)', display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {(user.badges && user.badges.length > 0)
            ? user.badges.map((b) => <span key={b} style={{ padding: '4px 10px', borderRadius: 6, border: '1px solid var(--border-light)', fontSize: '0.76rem' }}>{b}</span>)
            : <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Chưa có huy hiệu nào.</span>}
        </div>
      )}

      {user.is_private ? (
        <div style={{ padding: '28px 0', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.88rem' }}>
          Trang cá nhân này đang ở chế độ riêng tư.
        </div>
      ) : (
        <>
          <div style={{ marginTop: 20 }}>
            <div style={{ fontSize: '0.82rem', fontWeight: 700, marginBottom: 12 }}>Đóng góp</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 12 }}>
              <a href="/ranking" style={{ padding: '14px 16px', borderRadius: 10, border: '1px solid var(--border-light)', background: 'var(--main-bg)', display: 'block' }}>
                <div style={{ fontSize: '1.35rem', fontWeight: 700 }}>{user.points ?? 0}</div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: 4 }}>Điểm đóng góp →</div>
              </a>
              <div style={{ padding: '14px 16px', borderRadius: 10, border: '1px solid var(--border-light)', background: 'var(--main-bg)' }}>
                <div style={{ fontSize: '1.35rem', fontWeight: 700 }}>{user.thread_count ?? 0}</div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: 4 }}>Chủ đề Forum</div>
              </div>
              <div style={{ padding: '14px 16px', borderRadius: 10, border: '1px solid var(--border-light)', background: 'var(--main-bg)' }}>
                <div style={{ fontSize: '1.35rem', fontWeight: 700 }}>{user.accepted_solutions ?? 0}</div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: 4 }}>Lời giải duyệt</div>
              </div>
              <div style={{ padding: '14px 16px', borderRadius: 10, border: '1px solid var(--border-light)', background: 'var(--main-bg)' }}>
                <div style={{ fontSize: '1.35rem', fontWeight: 700 }}>{user.comment_count ?? 0}</div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: 4 }}>Bình luận</div>
              </div>
            </div>
          </div>

          {user.recent_threads && user.recent_threads.length > 0 && (
            <div style={{ marginTop: 22, paddingTop: 18, borderTop: '1px dashed var(--border-light)' }}>
              <div style={{ fontSize: '0.82rem', fontWeight: 700, marginBottom: 10 }}>Chủ đề gần đây</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {user.recent_threads.map((t) => (
                  <a key={t.id} href={`/forum?thread=${t.id}`} style={{ fontSize: '0.86rem', color: 'var(--text-dark)', padding: '6px 0', borderBottom: '1px solid rgba(128,128,128,0.1)' }}>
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
