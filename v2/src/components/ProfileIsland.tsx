import { useEffect, useState } from 'react';
import { BadgeAvatar } from '../lib/badgeIcons';

const API_BASE = (typeof window !== 'undefined' && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'))
  ? ''
  : 'https://smp-backend-kcwn.onrender.com';

const THEMES = [
  { id: 'parchment', label: 'Hàn Lâm', desc: 'Sách giấy kem & Đỏ son', swatches: ['#fbf5e6', '#ab3334', '#c9933e'] },
  { id: 'light', label: 'Sáng (Cyan)', desc: 'Trắng sạch & Xanh ngọc', swatches: ['#fafaf8', '#009eb3', '#c9a96e'] },
  { id: 'dark', label: 'Tối (Dark)', desc: 'Đen dịu & Cyan sáng', swatches: ['#141414', '#5ce1e6', '#c9a96e'] },
  { id: 'oxford', label: 'Oxford Navy', desc: 'Xanh hải quân & Vàng đồng', swatches: ['#f5f7fa', '#1d4ed8', '#b48a3e'] },
  { id: 'midnight', label: 'Midnight Editorial', desc: 'Xanh đen & Vàng hổ phách', swatches: ['#0f172a', '#f0c040', '#5ce1e6'] },
  { id: 'botanical', label: 'Botanical Ink', desc: 'Kem ngà & Xanh rừng trầm', swatches: ['#f6f6f0', '#1f6e52', '#b98b45'] },
  { id: 'espresso', label: 'Espresso Charcoal', desc: 'Cà phê đậm & Đỏ đô ấm', swatches: ['#191411', '#d45b5c', '#d4a359'] },
  { id: 'monochrome', label: 'Monochrome Ink', desc: 'Đen trắng thuần khiết', swatches: ['#fafafa', '#111111', '#8b6b3e'] },
];

const BG_MODES = [
  { id: 'constellation', label: 'Chòm sao' },
  { id: 'grid', label: 'Sóng & Lưới' },
  { id: 'orbit', label: 'Quỹ đạo' },
  { id: 'dots', label: 'Chấm sóng' },
  { id: 'horizon', label: 'Chân trời' },
  { id: 'formulas', label: 'Công thức' },
  { id: 'off', label: 'Tắt hiệu ứng' },
];

export default function ProfileIsland() {
  const [tab, setTab] = useState<'overview' | 'public' | 'settings' | 'admin'>('overview');
  const [theme, setTheme] = useState('parchment');
  const [bgMode, setBgMode] = useState('constellation');
  const [token, setToken] = useState('');
  const [username, setUsername] = useState('');
  const [joinedAt, setJoinedAt] = useState('');
  const [isAdmin, setIsAdmin] = useState(false);
  const [adminStats, setAdminStats] = useState<any>(null);
  const [adminTraffic, setAdminTraffic] = useState<any>(null);
  const [adminUsers, setAdminUsers] = useState<any[]>([]);
  const [adminQuery, setAdminQuery] = useState('');
  const [savedPosts, setSavedPosts] = useState<Array<{ id: string; title: string; url: string }>>([]);

  // Auth form state
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [uInput, setUInput] = useState('');
  const [pInput, setPInput] = useState('');
  const [eInput, setEInput] = useState('');
  const [authMsg, setAuthMsg] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  // Public profile toggles & badge avatar
  const [isPrivate, setIsPrivate] = useState(false);
  const [showStats, setShowStats] = useState(true);
  const [showStreak, setShowStreak] = useState(true);
  const [showThreads, setShowThreads] = useState(true);
  const [bio, setBio] = useState('');
  const [avatarBadge, setAvatarBadge] = useState<string>('');
  const [ownedBadges, setOwnedBadges] = useState<string[]>([]);
  const [pubMsg, setPubMsg] = useState('');
  const [showPointsModal, setShowPointsModal] = useState(false);

  // Activity stats & 12-month heatmap
  const [stats, setStats] = useState({ points: 0, streak: 0, longest: 0, visits: 0, days: {} as Record<string, number> });

  useEffect(() => {
    setTheme(localStorage.getItem('smp-theme') || 'parchment');
    setBgMode(localStorage.getItem('smp-math-bg') === 'false' ? 'off' : (localStorage.getItem('smp-math-bg-style') || 'constellation'));
    const tk = localStorage.getItem('smp_access_token') || '';
    const un = localStorage.getItem('smp_username') || '';
    setToken(tk);
    setUsername(un);
    try {
      setSavedPosts(JSON.parse(localStorage.getItem('smp_saved_posts') || '[]'));
    } catch {
      setSavedPosts([]);
    }
    if (tk) {
      fetch(`${API_BASE}/api/auth/me`, { headers: { Authorization: `Bearer ${tk}` } })
        .then((r) => (r.ok ? r.json() : null))
        .then((me) => {
          if (!me) return;
          if (me.created_at) setJoinedAt(String(me.created_at).slice(0, 7));
          const adm = !!(me.is_admin || me.role === 'admin' || me.role === 'owner');
          setIsAdmin(adm);
          if (adm) {
            Promise.all([
              fetch(`${API_BASE}/api/admin/stats`, { headers: { Authorization: `Bearer ${tk}` } }).then((r) => (r.ok ? r.json() : null)).catch(() => null),
              fetch(`${API_BASE}/api/admin/traffic`, { headers: { Authorization: `Bearer ${tk}` } }).then((r) => (r.ok ? r.json() : null)).catch(() => null),
              fetch(`${API_BASE}/api/admin/users`, { headers: { Authorization: `Bearer ${tk}` } }).then((r) => (r.ok ? r.json() : null)).catch(() => null),
            ]).then(([st, tr, us]) => {
              if (st) setAdminStats(st);
              if (tr) setAdminTraffic(tr);
              if (us) setAdminUsers(Array.isArray(us) ? us : (us.users || []));
            });
          }
        })
        .catch(() => {});
      fetch(`${API_BASE}/api/activity/summary`, { headers: { Authorization: `Bearer ${tk}` } })
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          if (!d) return;
          setStats({
            points: d.points ?? 0,
            streak: d.current_streak ?? d.streak ?? 0,
            longest: d.longest_streak ?? 0,
            visits: d.total_visits ?? d.total_active_days ?? 0,
            days: d.activity_map || d.days || {},
          });
        })
        .catch(() => {});
      fetch(`${API_BASE}/api/users/me/privacy`, { headers: { Authorization: `Bearer ${tk}` } })
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          if (!d) return;
          setIsPrivate(!!d.is_private);
          if (typeof d.show_stats === 'boolean') setShowStats(d.show_stats);
          if (typeof d.show_streak === 'boolean') setShowStreak(d.show_streak);
          if (typeof d.show_threads === 'boolean') setShowThreads(d.show_threads);
          if (typeof d.bio === 'string') setBio(d.bio);
          if (typeof d.avatar_badge === 'string') setAvatarBadge(d.avatar_badge);
          if (Array.isArray(d.badges)) setOwnedBadges(d.badges);
        })
        .catch(() => {});
    }
  }, []);

  const pickTheme = (id: string, evt: React.MouseEvent) => {
    setTheme(id);
    (window as any).setSmpV2Theme?.(id, evt.nativeEvent);
  };

  const pickBg = (id: string) => {
    setBgMode(id);
    (window as any).setSmpV2Bg?.(id);
  };

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthBusy(true);
    setAuthMsg('');
    try {
      const endpoint = authMode === 'login' ? '/api/auth/login' : '/api/auth/register';
      const payload = authMode === 'login'
        ? { username: uInput.trim(), password: pInput }
        : { username: uInput.trim(), email: eInput.trim(), password: pInput };
      const res = await fetch(`${API_BASE}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.detail || `HTTP ${res.status}`);
      if (data.access_token) {
        localStorage.setItem('smp_access_token', data.access_token);
        localStorage.setItem('smp_username', data.username || uInput.trim());
        setToken(data.access_token);
        setUsername(data.username || uInput.trim());
        setAuthMsg('Đăng nhập thành công!');
      } else {
        setAuthMsg('Đăng ký thành công! Vui lòng đăng nhập.');
        setAuthMode('login');
      }
    } catch (err: any) {
      setAuthMsg(err?.message || 'Không thể kết nối máy chủ đăng nhập lúc này.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('smp_access_token');
    localStorage.removeItem('smp_username');
    setToken('');
    setUsername('');
  };

  const savePublicSettings = async () => {
    if (!token) {
      setPubMsg('Vui lòng đăng nhập để lưu cài đặt công khai.');
      return;
    }
    try {
      const res = await fetch(`${API_BASE}/api/users/me/privacy`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          is_private: isPrivate,
          show_stats: showStats,
          show_streak: showStreak,
          show_threads: showThreads,
          bio: bio.slice(0, 140),
          avatar_badge: avatarBadge || null,
        }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      setPubMsg('Đã lưu cài đặt trang cá nhân công khai.');
    } catch {
      setPubMsg('Không thể đồng bộ lên máy chủ lúc này.');
    }
  };

  if (!token) {
    return (
      <div style={{ maxWidth: 440, margin: '48px auto 64px', background: 'var(--card-bg)', border: '1px solid var(--border-light)', borderRadius: 12, padding: '28px 30px', fontFamily: "'JetBrains Mono', monospace" }}>
        <div style={{ display: 'flex', gap: 18, borderBottom: '1px solid var(--border-light)', marginBottom: 20 }}>
          <button
            type="button"
            onClick={() => { setAuthMode('login'); setAuthMsg(''); }}
            style={{ padding: '10px 4px', fontFamily: "'JetBrains Mono', monospace", fontSize: '0.86rem', letterSpacing: '0.5px', fontWeight: authMode === 'login' ? 700 : 400, color: authMode === 'login' ? 'var(--accent-cyan)' : 'var(--text-muted)', borderBottom: authMode === 'login' ? '2px solid var(--accent-cyan)' : '2px solid transparent', marginBottom: -1 }}
          >
            ĐĂNG NHẬP
          </button>
          <button
            type="button"
            onClick={() => { setAuthMode('register'); setAuthMsg(''); }}
            style={{ padding: '10px 4px', fontFamily: "'JetBrains Mono', monospace", fontSize: '0.86rem', letterSpacing: '0.5px', fontWeight: authMode === 'register' ? 700 : 400, color: authMode === 'register' ? 'var(--accent-cyan)' : 'var(--text-muted)', borderBottom: authMode === 'register' ? '2px solid var(--accent-cyan)' : '2px solid transparent', marginBottom: -1 }}
          >
            ĐĂNG KÝ
          </button>
        </div>

        <form onSubmit={handleAuth} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <input type="text" required placeholder="Tên đăng nhập" value={uInput} onChange={(e) => setUInput(e.target.value)} style={{ padding: '10px 12px', borderRadius: 6, border: '1px solid var(--border-light)', background: 'var(--main-bg)', color: 'var(--text-dark)', fontFamily: "'JetBrains Mono', monospace", fontSize: '0.86rem' }} />
          {authMode === 'register' && (
            <input type="email" required placeholder="Email" value={eInput} onChange={(e) => setEInput(e.target.value)} style={{ padding: '10px 12px', borderRadius: 6, border: '1px solid var(--border-light)', background: 'var(--main-bg)', color: 'var(--text-dark)', fontFamily: "'JetBrains Mono', monospace", fontSize: '0.86rem' }} />
          )}
          <input type="password" required placeholder="Mật khẩu" value={pInput} onChange={(e) => setPInput(e.target.value)} style={{ padding: '10px 12px', borderRadius: 6, border: '1px solid var(--border-light)', background: 'var(--main-bg)', color: 'var(--text-dark)', fontFamily: "'JetBrains Mono', monospace", fontSize: '0.86rem' }} />
          {authMsg && <div style={{ fontSize: '0.8rem', color: 'var(--accent-cyan)', fontFamily: "'JetBrains Mono', monospace" }}>{authMsg}</div>}
          <button type="submit" disabled={authBusy} style={{ marginTop: 4, padding: '10px 16px', borderRadius: 6, background: 'var(--accent-cyan)', color: '#fff', fontFamily: "'JetBrains Mono', monospace", fontWeight: 700, fontSize: '0.84rem', letterSpacing: '0.5px', textTransform: 'uppercase' }}>
            {authBusy ? 'Đang xử lý...' : (authMode === 'login' ? 'ĐĂNG NHẬP' : 'TẠO TÀI KHOẢN')}
          </button>
        </form>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: 860, margin: '0 auto', background: 'var(--card-bg)', border: '1px solid var(--border-light)', borderRadius: 12, padding: '28px 32px' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 16, marginBottom: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <div style={{ width: 56, height: 56, borderRadius: '50%', border: '1.5px solid var(--accent-cyan)', background: 'var(--accent-cyan-dim)', color: 'var(--accent-cyan)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'Playfair Display, serif', fontSize: '1.4rem', fontWeight: 700, overflow: 'hidden' }}>
            <BadgeAvatar badgeId={avatarBadge || null} username={username || 'S'} size={56} />
          </div>
          <div>
            <h1 style={{ fontFamily: 'Playfair Display, serif', fontSize: '1.5rem', margin: 0, color: 'var(--text-dark)' }}>
              {username || 'Khách SMP'}
            </h1>
            <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: 2 }}>
              {username ? `@${username}${joinedAt ? ` · tham gia ${joinedAt}` : ''}` : 'Chưa đăng nhập · Cài đặt giao diện vẫn được lưu cục bộ'}
            </div>
          </div>
        </div>
        {token && (
          <div style={{ display: 'flex', gap: 10 }}>
            <a href={`/user?u=${encodeURIComponent(username)}`} className="btn-secondary" style={{ padding: '7px 14px', borderRadius: 6, border: '1px solid var(--border-light)', fontSize: '0.78rem' }}>
              Xem trang công khai
            </a>
            <button type="button" onClick={handleLogout} style={{ padding: '7px 14px', borderRadius: 6, border: '1px solid var(--border-light)', color: 'var(--text-muted)', fontSize: '0.78rem' }}>
              Đăng xuất
            </button>
          </div>
        )}
      </div>

      {/* Tabs (no vertical scroll) */}
      <div style={{ display: 'flex', gap: 20, borderBottom: '1px solid var(--border-light)', marginBottom: 24, overflowX: 'auto', overflowY: 'hidden' }}>
        {[
          { id: 'overview', label: 'Tổng quan' },
          { id: 'public', label: 'Trang công khai' },
          { id: 'settings', label: 'Cài đặt' },
          ...(isAdmin ? [{ id: 'admin', label: 'Quản trị' }] : []),
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id as any)}
            style={{
              padding: '10px 4px',
              fontSize: '0.86rem',
              fontWeight: tab === t.id ? 700 : 500,
              color: tab === t.id ? 'var(--accent-cyan)' : 'var(--text-muted)',
              borderBottom: tab === t.id ? '2px solid var(--accent-cyan)' : '2px solid transparent',
              marginBottom: -1,
              whiteSpace: 'nowrap',
            }}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* TAB 1: OVERVIEW (4 Stat Cards + 12-Month Heatmap + Saved Posts) */}
      {tab === 'overview' && (
        <div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 14, marginBottom: 26 }}>
            <div style={{ padding: '16px 18px', borderRadius: 10, border: '1px solid var(--border-light)', background: 'var(--main-bg)' }}>
              <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>điểm</div>
              <div style={{ fontSize: '1.6rem', fontWeight: 700, margin: '6px 0 4px' }}>{stats.points}</div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{stats.points} điểm tích lũy</div>
            </div>
            <div style={{ padding: '16px 18px', borderRadius: 10, border: '1px solid var(--border-light)', background: 'var(--main-bg)' }}>
              <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>chuỗi ngày</div>
              <div style={{ fontSize: '1.6rem', fontWeight: 700, margin: '6px 0 4px' }}>{stats.streak}</div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Kỷ lục: {stats.longest} ngày</div>
            </div>
            <div style={{ padding: '16px 18px', borderRadius: 10, border: '1px solid var(--border-light)', background: 'var(--main-bg)' }}>
              <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>lượt truy cập</div>
              <div style={{ fontSize: '1.6rem', fontWeight: 700, margin: '6px 0 4px' }}>{stats.visits}</div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Đã hoàn thành</div>
            </div>
            <div style={{ padding: '16px 18px', borderRadius: 10, border: '1px solid var(--border-light)', background: 'var(--main-bg)' }}>
              <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>chuỗi dài nhất</div>
              <div style={{ fontSize: '1.6rem', fontWeight: 700, margin: '6px 0 4px' }}>{stats.longest}</div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Phong độ ổn định</div>
            </div>
          </div>

          {/* 12-Month Activity Heatmap */}
          <div style={{ marginBottom: 28, paddingBottom: 22, borderBottom: '1px solid var(--border-light)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, flexWrap: 'wrap', gap: 8 }}>
              <span style={{ fontSize: '0.86rem', fontWeight: 700 }}>{stats.visits} lượt truy cập trong 12 tháng qua</span>
              <div style={{ display: 'inline-flex', gap: 14, alignItems: 'center' }}>
                <button type="button" onClick={() => setShowPointsModal(true)} style={{ fontSize: '0.76rem', color: 'var(--accent-cyan)' }}>
                  Hệ thống điểm ?
                </button>
                <a href="/ranking" style={{ fontSize: '0.76rem', color: 'var(--accent-cyan)' }}>Bảng xếp hạng →</a>
              </div>
            </div>
            {showPointsModal && (
              <div
                onClick={(e) => { if (e.target === e.currentTarget) setShowPointsModal(false); }}
                style={{ position: 'fixed', inset: 0, zIndex: 99999, background: 'rgba(0,0,0,0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}
              >
                <div style={{ width: '100%', maxWidth: 460, background: 'var(--card-bg)', border: '1px solid var(--border-light)', borderRadius: 12, padding: '22px 24px', fontFamily: "'JetBrains Mono', monospace" }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                    <strong style={{ fontSize: '0.96rem' }}>Hệ thống điểm đóng góp SMP</strong>
                    <button type="button" onClick={() => setShowPointsModal(false)} style={{ color: 'var(--text-muted)', fontSize: '1.1rem' }}>✕</button>
                  </div>
                  <ul style={{ paddingLeft: 18, fontSize: '0.82rem', lineHeight: 1.85, color: 'var(--text-dark)' }}>
                    <li>Đăng chủ đề mới trên Diễn đàn Toán học: <b>+5 điểm</b></li>
                    <li>Lời giải được duyệt chính thức: <b>+10 điểm</b> (tối thiểu, tùy độ khó bài)</li>
                    <li>Bình luận thảo luận &amp; duy trì chuỗi ngày hoạt động liên tục</li>
                    <li>Xếp hạng Ranking ưu tiên <b>Điểm cao hơn</b>, bằng điểm sẽ xét <b>Chuỗi ngày dài hơn</b>.</li>
                  </ul>
                </div>
              </div>
            )}
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.68rem', color: 'var(--text-muted)', paddingLeft: 24, marginBottom: 4 }}>
              {['Th1', 'Th2', 'Th3', 'Th4', 'Th5', 'Th6', 'Th7', 'Th8', 'Th9', 'Th10', 'Th11', 'Th12'].map((m) => (
                <span key={m}>{m}</span>
              ))}
            </div>
            <div style={{ display: 'flex', gap: 6, alignItems: 'stretch' }}>
              <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', fontSize: '0.66rem', color: 'var(--text-muted)', padding: '2px 0', width: 18, flexShrink: 0 }}>
                <span>T2</span>
                <span>T4</span>
                <span>T6</span>
              </div>
              <div style={{ flex: 1, display: 'grid', gridTemplateColumns: 'repeat(52, minmax(8px, 1fr))', gridTemplateRows: 'repeat(7, 10px)', gridAutoFlow: 'column', gap: 3, overflowX: 'auto', paddingBottom: 4 }}>
                {Array.from({ length: 364 }).map((_, idx) => {
                  const d = new Date();
                  d.setDate(d.getDate() - (363 - idx));
                  const key = d.toISOString().slice(0, 10);
                  const cnt = stats.days[key] || 0;
                  const op = cnt === 0 ? 0.1 : cnt === 1 ? 0.35 : cnt <= 3 ? 0.65 : 1;
                  return (
                    <span
                      key={key}
                      title={`${key}: ${cnt} hoạt động`}
                      style={{ width: '100%', height: 10, borderRadius: 2, background: 'var(--accent-cyan)', opacity: op }}
                    />
                  );
                })}
              </div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: 5, marginTop: 8, fontSize: '0.7rem', color: 'var(--text-muted)' }}>
              <span>Ít</span>
              {[0.1, 0.3, 0.55, 0.8, 1].map((op) => (
                <span key={op} style={{ width: 10, height: 10, borderRadius: 2, background: 'var(--accent-cyan)', opacity: op, display: 'inline-block' }} />
              ))}
              <span>Nhiều</span>
            </div>
          </div>

          <h3 style={{ fontFamily: 'Playfair Display, serif', fontSize: '1.05rem', marginBottom: 12 }}>Lưu Trữ &amp; Khám Phá</h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12, marginBottom: 22 }}>
            <a href="/saved" style={{ padding: '14px 16px', borderRadius: 10, border: '1px solid var(--border-light)', background: 'var(--main-bg)', display: 'block' }}>
              <div style={{ fontWeight: 700, fontSize: '0.86rem', color: 'var(--text-dark)' }}>★ Bài Viết Đã Lưu ({savedPosts.length})</div>
              <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginTop: 4 }}>Xem lại các bài toán bạn đã đánh dấu</div>
            </a>
            <a href="/nonmath" style={{ padding: '14px 16px', borderRadius: 10, border: '1px solid var(--border-light)', background: 'var(--main-bg)', display: 'block' }}>
              <div style={{ fontWeight: 700, fontSize: '0.86rem', color: 'var(--text-dark)' }}>✦ Chuyên Mục Non Math</div>
              <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginTop: 4 }}>Góc chia sẻ ngoài toán học của SMP</div>
            </a>
          </div>

          {savedPosts.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {savedPosts.map((p) => (
                <a key={p.id} href={p.url} style={{ padding: '10px 14px', borderRadius: 8, border: '1px solid var(--border-light)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.86rem' }}>
                  <span>{p.title}</span>
                  <span style={{ color: 'var(--accent-cyan)', fontSize: '0.76rem' }}>Đọc →</span>
                </a>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: PUBLIC PROFILE SETTINGS */}
      {tab === 'public' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16, maxWidth: 520 }}>
          {ownedBadges.length > 0 && (
            <div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: 8 }}>Ảnh đại diện huy hiệu</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                <button
                  type="button"
                  onClick={() => setAvatarBadge('')}
                  style={{ padding: '6px 12px', borderRadius: 8, fontSize: '0.78rem', border: !avatarBadge ? '1.5px solid var(--accent-cyan)' : '1px solid var(--border-light)', color: !avatarBadge ? 'var(--accent-cyan)' : 'var(--text-dark)' }}
                >
                  Chữ cái mặc định
                </button>
                {ownedBadges.map((b) => (
                  <button
                    key={b}
                    type="button"
                    onClick={() => setAvatarBadge(b)}
                    style={{ padding: '6px 12px', borderRadius: 8, fontSize: '0.78rem', border: avatarBadge === b ? '1.5px solid var(--accent-cyan)' : '1px solid var(--border-light)', color: avatarBadge === b ? 'var(--accent-cyan)' : 'var(--text-dark)' }}
                  >
                    {b}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: 6 }}>Giới thiệu ngắn (tối đa 2 dòng)</label>
            <textarea
              rows={2}
              maxLength={140}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Đôi dòng giới thiệu về bạn..."
              style={{ width: '100%', padding: '9px 12px', borderRadius: 8, border: '1px solid var(--border-light)', background: 'var(--main-bg)', color: 'var(--text-dark)', fontFamily: 'inherit', fontSize: '0.84rem', resize: 'none' }}
            />
          </div>

          {[
            { label: 'Trang cá nhân riêng tư', val: isPrivate, set: setIsPrivate },
            { label: 'Hiển thị Điểm đóng góp', val: showStats, set: setShowStats },
            { label: 'Hiển thị Chuỗi ngày', val: showStreak, set: setShowStreak },
            { label: 'Hiển thị Chủ đề gần đây', val: showThreads, set: setShowThreads },
          ].map((row) => (
            <div
              key={row.label}
              onClick={() => row.set(!row.val)}
              style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '11px 14px', borderRadius: 10, border: '1px solid var(--border-light)', cursor: 'pointer', fontSize: '0.84rem' }}
            >
              <span>{row.label}</span>
              <span
                style={{
                  position: 'relative',
                  width: 40,
                  height: 22,
                  borderRadius: 999,
                  background: row.val ? 'var(--accent-cyan)' : 'rgba(128,128,128,0.28)',
                  transition: 'background 0.2s',
                  flexShrink: 0,
                }}
              >
                <span
                  style={{
                    position: 'absolute',
                    top: 3,
                    left: row.val ? 21 : 3,
                    width: 16,
                    height: 16,
                    borderRadius: '50%',
                    background: '#fff',
                    transition: 'left 0.2s',
                  }}
                />
              </span>
            </div>
          ))}

          {pubMsg && <div style={{ fontSize: '0.8rem', color: 'var(--accent-cyan)' }}>{pubMsg}</div>}
          <div>
            <button type="button" onClick={savePublicSettings} style={{ padding: '9px 18px', borderRadius: 8, background: 'var(--accent-cyan)', color: '#fff', fontWeight: 600, fontSize: '0.82rem' }}>
              Lưu thay đổi
            </button>
          </div>
        </div>
      )}

      {/* TAB 3: SETTINGS (ALL 8 THEMES + ALL 6 BACKGROUND WAVE MODES) */}
      {tab === 'settings' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
          <div>
            <h3 style={{ fontFamily: 'Playfair Display, serif', fontSize: '1.1rem', marginBottom: 12 }}>Phông màu giao diện (8 tông SMP)</h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 10 }}>
              {THEMES.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={(e) => pickTheme(t.id, e)}
                  className={`smp-theme-option ${theme === t.id ? 'active' : ''}`}
                  style={{ border: theme === t.id ? '1.5px solid var(--accent-cyan)' : '1px solid var(--border-light)', padding: '10px 12px', borderRadius: 8 }}
                >
                  <span className="smp-swatch-group">
                    {t.swatches.map((hex) => <span key={hex} className="smp-swatch-dot" style={{ background: hex }} />)}
                  </span>
                  <span className="smp-theme-opt-text">
                    <span className="smp-theme-opt-name">{t.label}</span>
                    <span className="smp-theme-opt-desc">{t.desc}</span>
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <h3 style={{ fontFamily: 'Playfair Display, serif', fontSize: '1.1rem', marginBottom: 12 }}>Hiệu ứng nền Toán học (Web Worker)</h3>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {BG_MODES.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => pickBg(m.id)}
                  style={{
                    padding: '8px 14px',
                    borderRadius: 8,
                    fontSize: '0.8rem',
                    border: bgMode === m.id ? '1.5px solid var(--accent-cyan)' : '1px solid var(--border-light)',
                    background: bgMode === m.id ? 'var(--accent-cyan-dim)' : 'transparent',
                    color: bgMode === m.id ? 'var(--accent-cyan)' : 'var(--text-dark)',
                    fontWeight: bgMode === m.id ? 700 : 400,
                  }}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
      {/* TAB 4: ADMIN DASHBOARD (visible only for admins) */}
      {tab === 'admin' && isAdmin && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 12 }}>
            <div style={{ padding: '14px 16px', borderRadius: 10, border: '1px solid var(--border-light)', background: 'var(--main-bg)' }}>
              <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>Tổng Người Dùng</div>
              <div style={{ fontSize: '1.5rem', fontWeight: 700, marginTop: 6 }}>{adminStats?.total_users ?? '—'}</div>
            </div>
            <div style={{ padding: '14px 16px', borderRadius: 10, border: '1px solid var(--border-light)', background: 'var(--main-bg)' }}>
              <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>Tổng Bình Luận</div>
              <div style={{ fontSize: '1.5rem', fontWeight: 700, marginTop: 6 }}>{adminStats?.total_comments ?? '—'}</div>
            </div>
            <div style={{ padding: '14px 16px', borderRadius: 10, border: '1px solid var(--border-light)', background: 'var(--main-bg)' }}>
              <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>Tài Khoản Cảnh Báo</div>
              <div style={{ fontSize: '1.5rem', fontWeight: 700, marginTop: 6, color: '#d97706' }}>{adminStats?.flagged_users ?? 0}</div>
            </div>
            <div style={{ padding: '14px 16px', borderRadius: 10, border: '1px solid var(--border-light)', background: 'var(--main-bg)' }}>
              <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>Đang Online</div>
              <div style={{ fontSize: '1.5rem', fontWeight: 700, marginTop: 6, color: 'var(--accent-cyan)' }}>{adminTraffic?.online_now ?? adminTraffic?.online ?? '—'}</div>
            </div>
          </div>

          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10, gap: 10, flexWrap: 'wrap' }}>
              <h3 style={{ fontFamily: 'Playfair Display, serif', fontSize: '1.05rem', margin: 0 }}>Danh Sách Thành Viên ({adminUsers.length})</h3>
              <input
                type="search"
                value={adminQuery}
                onChange={(e) => setAdminQuery(e.target.value)}
                placeholder="Lọc thành viên..."
                style={{ padding: '6px 10px', borderRadius: 6, border: '1px solid var(--border-light)', background: 'var(--main-bg)', color: 'var(--text-dark)', fontSize: '0.8rem' }}
              />
            </div>
            <div style={{ maxHeight: 340, overflowY: 'auto', border: '1px solid var(--border-light)', borderRadius: 8 }}>
              {adminUsers
                .filter((u) => !adminQuery.trim() || String(u.username || '').toLowerCase().includes(adminQuery.trim().toLowerCase()))
                .slice(0, 80)
                .map((u) => (
                  <a
                    key={u.id || u.username}
                    href={`/user?u=${encodeURIComponent(u.username || '')}`}
                    style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 14px', borderBottom: '1px solid rgba(128,128,128,0.1)', fontSize: '0.82rem', color: 'var(--text-dark)' }}
                  >
                    <span><strong>@{u.username}</strong> {u.role ? <span style={{ color: 'var(--text-muted)', fontSize: '0.72rem' }}>({u.role})</span> : null}</span>
                    <span style={{ color: 'var(--accent-cyan)', fontSize: '0.76rem' }}>{u.points ?? 0} điểm · 🔥 {u.streak ?? 0}</span>
                  </a>
                ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
