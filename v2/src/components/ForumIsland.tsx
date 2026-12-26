import { useEffect, useState } from 'react';
import { renderMathAndLinks } from '../lib/mathText';

interface ThreadItem {
  id: number | string;
  title: string;
  content?: string;
  author_username?: string;
  reply_count?: number;
  views?: number;
  likes?: number;
  category?: string;
  topic?: string;
  created_at?: string;
}

interface ReplyItem {
  id: number | string;
  author_username?: string;
  content?: string;
  created_at?: string;
  likes?: number;
}

const API_BASE = (typeof window !== 'undefined' && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'))
  ? ''
  : 'https://smp-backend-kcwn.onrender.com';

const LEVEL_FILTERS = [
  { id: 'all', label: 'Tất Cả' },
  { id: 'unanswered', label: 'Chưa thảo luận' },
  { id: 'thcs', label: 'THCS' },
  { id: 'thpt', label: 'THPT' },
  { id: 'vmo', label: 'VMO' },
];

const TOPIC_FILTERS = [
  { id: 'so-hoc', label: 'Số Học' },
  { id: 'hinh-hoc', label: 'Hình Học' },
  { id: 'dai-so', label: 'Đại Số' },
  { id: 'to-hop', label: 'Tổ Hợp' },
  { id: 'khac', label: 'Khác' },
];

const TAG_LABELS: Record<string, string> = {
  thcs: 'THCS',
  thpt: 'THPT',
  vmo: 'VMO',
  'so-hoc': 'Số Học',
  'hinh-hoc': 'Hình Học',
  'dai-so': 'Đại Số',
  'to-hop': 'Tổ Hợp',
  'da-thuc': 'Đa Thức',
  'day-so': 'Dãy Số',
  'giai-tich': 'Giải Tích',
  'bat-dang-thuc': 'Bất Đẳng Thức',
  'phuong-trinh-ham': 'Phương Trình Hàm',
  khac: 'Khác',
};

function normalizeTagSlug(s: string): string {
  return s
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function parseThreadTags(t: ThreadItem): { tags: string[]; cleanContent: string } {
  const raw = t.content || '';
  const m = raw.match(/^\s*\[TAGS:\s*([^\]]+)\]\s*/i);
  const found: string[] = [];
  let cleanContent = raw;
  if (m) {
    cleanContent = raw.slice(m[0].length);
    m[1].split(',').forEach((part) => {
      const slug = normalizeTagSlug(part);
      if (slug && !found.includes(slug)) found.push(slug);
    });
  }
  if (t.category) {
    const slug = normalizeTagSlug(t.category);
    if (slug && !found.includes(slug)) found.push(slug);
  }
  if (t.topic) {
    const slug = normalizeTagSlug(t.topic);
    if (slug && !found.includes(slug)) found.push(slug);
  }
  return { tags: found, cleanContent };
}

function formatTagLabel(slug: string): string {
  return TAG_LABELS[slug] || slug.toUpperCase();
}

export default function ForumIsland() {
  const [threads, setThreads] = useState<ThreadItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [level, setLevel] = useState('all');
  const [topic, setTopic] = useState('');
  const [query, setQuery] = useState('');
  const [activeThread, setActiveThread] = useState<ThreadItem | null>(null);
  const [replies, setReplies] = useState<ReplyItem[]>([]);
  const [replyText, setReplyText] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newContent, setNewContent] = useState('');
  const [newLevel, setNewLevel] = useState('VMO');
  const [newTopic, setNewTopic] = useState('Số Học');
  const [previewReply, setPreviewReply] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [copied, setCopied] = useState(false);
  const [editingReplyId, setEditingReplyId] = useState<string | number | null>(null);
  const [editingReplyText, setEditingReplyText] = useState('');
  const currentUsername = typeof window !== 'undefined' ? (localStorage.getItem('smp_username') || '') : '';

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`${API_BASE}/api/forum/threads`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const list: ThreadItem[] = Array.isArray(data) ? data : (data.threads || []);
      setThreads(list);
      const qThread = new URLSearchParams(window.location.search).get('thread');
      if (qThread) {
        const found = list.find((item) => String(item.id) === qThread);
        if (found) openThread(found);
      } else if (window.innerWidth >= 960 && list.length > 0 && !activeThread) {
        openThread(list[0]);
      }
    } catch {
      setError('Không thể kết nối máy chủ Diễn đàn lúc này (CORS local hoặc máy chủ đang khởi động).');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  useEffect(() => {
    if (typeof window !== 'undefined' && (window as any).smpTypesetMath) {
      setTimeout(() => (window as any).smpTypesetMath(), 30);
    }
  }, [activeThread, replies]);

  const openThread = async (t: ThreadItem) => {
    setActiveThread(t);
    setReplies([]);
    try {
      const res = await fetch(`${API_BASE}/api/forum/threads/${t.id}`);
      if (res.ok) {
        const data = await res.json();
        setReplies(Array.isArray(data.replies) ? data.replies : []);
        if (data.thread) setActiveThread(data.thread);
      }
    } catch {}
  };

  const submitReply = async (e: React.FormEvent) => {
    e.preventDefault();
    const tk = localStorage.getItem('smp_access_token');
    if (!tk) { setStatusMsg('Vui lòng đăng nhập tại trang Hồ sơ để trả lời.'); return; }
    if (!activeThread || !replyText.trim()) return;
    try {
      const res = await fetch(`${API_BASE}/api/forum/threads/${activeThread.id}/replies`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tk}` },
        body: JSON.stringify({ content: replyText.trim() }),
      });
      if (!res.ok) throw new Error();
      setReplyText('');
      setStatusMsg('');
      openThread(activeThread);
    } catch {
      setStatusMsg('Không thể gửi bình luận lúc này.');
    }
  };

  const submitThread = async (e: React.FormEvent) => {
    e.preventDefault();
    const tk = localStorage.getItem('smp_access_token');
    if (!tk) { setStatusMsg('Vui lòng đăng nhập tại trang Hồ sơ để tạo chủ đề mới.'); return; }
    if (!newTitle.trim() || !newContent.trim()) return;
    try {
      const topicSlug = normalizeTagSlug(newTopic);
      const taggedContent = `[TAGS: ${newLevel}, ${topicSlug}]\n\n${newContent.trim()}`;
      const res = await fetch(`${API_BASE}/api/forum/threads`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tk}` },
        body: JSON.stringify({ title: newTitle.trim(), content: taggedContent, category: newLevel, topic: newTopic }),
      });
      if (!res.ok) throw new Error();
      setShowCreate(false);
      setNewTitle('');
      setNewContent('');
      setStatusMsg('');
      load();
    } catch {
      setStatusMsg('Không thể tạo chủ đề lúc này.');
    }
  };

  const insertSmartLink = (setter: React.Dispatch<React.SetStateAction<string>>) => {
    const rawUrl = window.prompt('Nhập đường dẫn (https://...):', 'https://');
    if (!rawUrl || !rawUrl.trim()) return;
    const url = rawUrl.trim();
    const label = window.prompt('Tên hiển thị của liên kết (để trống sẽ giữ URL):', '') || '';
    const token = label.trim() ? `[${label.trim()}](${url})` : url;
    setter((prev) => (prev ? `${prev} ${token}` : token));
  };

  const copyShare = () => {
    if (!activeThread) return;
    const url = `${window.location.origin}/forum?thread=${activeThread.id}`;
    navigator.clipboard?.writeText(url).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1400);
    }).catch(() => {});
  };

  const likeThread = async () => {
    const tk = localStorage.getItem('smp_access_token');
    if (!tk || !activeThread) { setStatusMsg('Vui lòng đăng nhập tại Hồ sơ để thích bài viết.'); return; }
    const res = await fetch(`${API_BASE}/api/forum/threads/${activeThread.id}/like`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${tk}` },
    }).catch(() => null);
    if (res && res.ok) openThread(activeThread);
  };

  const likeReply = async (rid: string | number) => {
    const tk = localStorage.getItem('smp_access_token');
    if (!tk || !activeThread) { setStatusMsg('Vui lòng đăng nhập tại Hồ sơ để thích bình luận.'); return; }
    const res = await fetch(`${API_BASE}/api/forum/threads/${activeThread.id}/replies/${rid}/like`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${tk}` },
    }).catch(() => null);
    if (res && res.ok) openThread(activeThread);
  };

  const saveEditReply = async (rid: string | number) => {
    const tk = localStorage.getItem('smp_access_token');
    if (!tk || !activeThread || !editingReplyText.trim()) return;
    const res = await fetch(`${API_BASE}/api/forum/threads/${activeThread.id}/replies/${rid}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tk}` },
      body: JSON.stringify({ content: editingReplyText.trim() }),
    }).catch(() => null);
    if (res && res.ok) {
      setEditingReplyId(null);
      setEditingReplyText('');
      openThread(activeThread);
    }
  };

  const deleteReply = async (rid: string | number) => {
    const tk = localStorage.getItem('smp_access_token');
    if (!tk || !activeThread) return;
    const res = await fetch(`${API_BASE}/api/forum/threads/${activeThread.id}/replies/${rid}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${tk}` },
    }).catch(() => null);
    if (res && res.ok) openThread(activeThread);
  };

  const filtered = threads.filter((t) => {
    const { tags } = parseThreadTags(t);
    if (level === 'unanswered' && (t.reply_count || 0) > 0) return false;
    if (level !== 'all' && level !== 'unanswered' && !tags.includes(level)) return false;
    if (topic && !tags.includes(topic)) return false;
    if (query.trim() && !(t.title || '').toLowerCase().includes(query.trim().toLowerCase())) return false;
    return true;
  });

  return (
    <div style={{ display: 'grid', gridTemplateColumns: activeThread ? 'minmax(270px, 340px) minmax(0, 1fr)' : '1fr', gap: 20, alignItems: 'start' }}>
      {/* LEFT COLUMN: Filters + Search + Thread List */}
      <div style={{ minWidth: 0 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 10 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {LEVEL_FILTERS.map((f) => (
              <button key={f.id} type="button" className={`forum-chip ${level === f.id ? 'active' : ''}`} onClick={() => setLevel(f.id)}>
                {f.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setShowCreate((s) => !s)}
            title="Tạo chủ đề mới"
            style={{ width: 34, height: 34, borderRadius: 8, background: 'var(--accent-cyan)', color: '#fff', fontSize: '1.3rem', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}
          >
            +
          </button>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 12 }}>
          {TOPIC_FILTERS.map((tf) => (
            <button key={tf.id} type="button" className={`forum-chip ${topic === tf.id ? 'active' : ''}`} onClick={() => setTopic(topic === tf.id ? '' : tf.id)}>
              {tf.label}
            </button>
          ))}
        </div>

        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Tìm kiếm chủ đề..."
          style={{ width: '100%', marginBottom: 14, padding: '8px 12px', borderRadius: 8, border: '1px solid var(--border-light)', background: 'var(--card-bg)', color: 'var(--text-dark)', fontFamily: 'inherit', fontSize: '0.82rem' }}
        />

        {showCreate && (
          <form onSubmit={submitThread} className="card" style={{ marginBottom: 14, padding: 16 }}>
            <input type="text" required placeholder="Tiêu đề bài toán..." value={newTitle} onChange={(e) => setNewTitle(e.target.value)} style={{ width: '100%', padding: '8px 10px', borderRadius: 6, border: '1px solid var(--border-light)', background: 'var(--main-bg)', color: 'var(--text-dark)', marginBottom: 8, fontFamily: 'inherit', fontSize: '0.82rem' }} />
            <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
              <select value={newLevel} onChange={(e) => setNewLevel(e.target.value)} style={{ flex: 1, padding: '6px 8px', borderRadius: 6, border: '1px solid var(--border-light)', background: 'var(--main-bg)', color: 'var(--text-dark)', fontFamily: 'inherit', fontSize: '0.78rem' }}>
                <option value="THCS">THCS</option>
                <option value="THPT">THPT</option>
                <option value="VMO">VMO</option>
              </select>
              <select value={newTopic} onChange={(e) => setNewTopic(e.target.value)} style={{ flex: 1, padding: '6px 8px', borderRadius: 6, border: '1px solid var(--border-light)', background: 'var(--main-bg)', color: 'var(--text-dark)', fontFamily: 'inherit', fontSize: '0.78rem' }}>
                <option value="Số Học">Số Học</option>
                <option value="Hình Học">Hình Học</option>
                <option value="Đại Số">Đại Số</option>
                <option value="Tổ Hợp">Tổ Hợp</option>
                <option value="Khác">Khác</option>
              </select>
            </div>
            <textarea rows={3} required placeholder="Nội dung (hỗ trợ LaTeX $...$ và Smart Link [Tên](url))..." value={newContent} onChange={(e) => setNewContent(e.target.value)} style={{ width: '100%', padding: '8px 10px', borderRadius: 6, border: '1px solid var(--border-light)', background: 'var(--main-bg)', color: 'var(--text-dark)', marginBottom: 8, fontFamily: 'inherit', fontSize: '0.82rem' }} />
            {statusMsg && <div style={{ fontSize: '0.76rem', color: 'var(--accent-cyan)', marginBottom: 6 }}>{statusMsg}</div>}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
              <div style={{ display: 'flex', gap: 8 }}>
                <button type="submit" style={{ padding: '6px 14px', borderRadius: 6, background: 'var(--accent-cyan)', color: '#fff', fontWeight: 700, fontSize: '0.78rem' }}>Đăng bài</button>
                <button type="button" onClick={() => setShowCreate(false)} style={{ padding: '6px 12px', borderRadius: 6, border: '1px solid var(--border-light)', color: 'var(--text-muted)', fontSize: '0.78rem' }}>Hủy</button>
              </div>
              <button type="button" onClick={() => insertSmartLink(setNewContent)} title="Chèn liên kết có tên hiển thị" style={{ padding: '5px 10px', borderRadius: 6, border: '1px solid var(--border-light)', color: 'var(--text-muted)', fontSize: '0.74rem' }}>
                Chèn link
              </button>
            </div>
          </form>
        )}

        {loading && <div style={{ padding: '20px 0', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.84rem' }}>Đang tải danh sách chủ đề...</div>}
        {!loading && error && (
          <div className="card" style={{ textAlign: 'center', padding: 20 }}>
            <p style={{ marginBottom: 12, fontSize: '0.82rem' }}>{error}</p>
            <button type="button" onClick={load} style={{ padding: '6px 14px', borderRadius: 6, border: '1px solid var(--accent-cyan)', color: 'var(--accent-cyan)', fontSize: '0.78rem' }}>Thử lại</button>
          </div>
        )}

        {!loading && !error && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {filtered.map((t) => {
              const isAct = activeThread?.id === t.id;
              const { tags } = parseThreadTags(t);
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => openThread(t)}
                  className="thread-item"
                  style={{
                    textAlign: 'left',
                    borderColor: isAct ? 'var(--accent-cyan)' : 'var(--border-light)',
                    background: isAct ? 'var(--accent-cyan-dim)' : 'var(--card-bg)',
                  }}
                >
                  <div className="thread-item-title">{t.title}</div>
                  <div className="thread-item-meta" style={{ marginBottom: tags.length ? 8 : 0 }}>
                    <span>@{t.author_username || 'Ẩn danh'}</span>
                    {typeof t.views === 'number' && <span>{t.views} xem</span>}
                    <span>{t.reply_count ?? 0} cmt</span>
                  </div>
                  {tags.length > 0 && (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                      {tags.slice(0, 3).map((tg) => (
                        <span key={tg} style={{ fontSize: '0.7rem', padding: '2px 7px', borderRadius: 5, border: '1px solid var(--border-light)', color: 'var(--text-muted)', background: 'var(--main-bg)' }}>
                          {formatTagLabel(tg)}
                        </span>
                      ))}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* RIGHT COLUMN: Active Thread Detail + MathJax + Replies */}
      {activeThread && (() => {
        const parsedActive = parseThreadTags(activeThread);
        return (
        <div style={{ minWidth: 0 }}>
          <div className="card" style={{ borderLeft: '3px solid var(--accent-gold)', marginBottom: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10, marginBottom: 8 }}>
              <div>
                <h2 style={{ fontFamily: 'Playfair Display, serif', fontSize: '1.38rem', margin: 0 }}>{activeThread.title}</h2>
                {parsedActive.tags.length > 0 && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
                    {parsedActive.tags.map((tg) => (
                      <span key={tg} style={{ fontSize: '0.72rem', padding: '2px 8px', borderRadius: 6, border: '1px solid var(--border-light)', color: 'var(--text-muted)', background: 'var(--main-bg)' }}>
                        {formatTagLabel(tg)}
                      </span>
                    ))}
                  </div>
                )}
              </div>
              <div style={{ display: 'inline-flex', gap: 6, flexShrink: 0 }}>
                <button type="button" onClick={likeThread} title="Thích chủ đề" style={{ padding: '4px 10px', borderRadius: 6, border: '1px solid var(--border-light)', fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                  ♥ {activeThread.likes ?? 0}
                </button>
                <button type="button" onClick={copyShare} style={{ padding: '4px 10px', borderRadius: 6, border: '1px solid var(--border-light)', fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                  {copied ? 'Đã copy' : 'Chia sẻ'}
                </button>
              </div>
            </div>
            <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: 14, paddingBottom: 10, borderBottom: '1px dashed var(--border-light)' }}>
              <a href={`/user?u=${encodeURIComponent(activeThread.author_username || '')}`} style={{ color: 'var(--accent-gold)', fontWeight: 700 }}>
                @{activeThread.author_username || 'Ẩn danh'}
              </a>
              {activeThread.created_at && <span> · {activeThread.created_at}</span>}
              {typeof activeThread.views === 'number' && <span> · {activeThread.views} lượt xem</span>}
            </div>
            <div
              className="post-content"
              style={{ fontFamily: '"Times New Roman", Times, serif', fontSize: '1.12rem', lineHeight: 1.85 }}
              dangerouslySetInnerHTML={{ __html: renderMathAndLinks(parsedActive.cleanContent) }}
            />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 16 }}>
            {replies.map((r) => (
              <div key={r.id} className="card" style={{ borderLeft: '3px solid var(--accent-cyan)', padding: '18px 22px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: 8 }}>
                  <div>
                    <a href={`/user?u=${encodeURIComponent(r.author_username || '')}`} style={{ color: 'var(--accent-cyan)', fontWeight: 700 }}>
                      @{r.author_username || 'Ẩn danh'}
                    </a>
                    {r.created_at && <span> · {r.created_at}</span>}
                  </div>
                  <div style={{ display: 'inline-flex', gap: 10, alignItems: 'center' }}>
                    <button type="button" title="Thích" onClick={() => likeReply(r.id)} style={{ color: 'var(--text-muted)', fontSize: '0.76rem' }}>
                      ♥ {r.likes ?? 0}
                    </button>
                    <button
                      type="button"
                      title="Trả lời"
                      onClick={() => setReplyText((prev) => `@${r.author_username || 'user'} ${prev}`)}
                      style={{ color: 'var(--text-muted)', fontSize: '0.76rem' }}
                    >
                      ↳ Trả lời
                    </button>
                    {currentUsername && r.author_username === currentUsername && (
                      <>
                        <button type="button" onClick={() => { setEditingReplyId(r.id); setEditingReplyText(r.content || ''); }} style={{ color: 'var(--text-muted)', fontSize: '0.74rem' }}>
                          Sửa
                        </button>
                        <button type="button" onClick={() => deleteReply(r.id)} style={{ color: '#e74c3c', fontSize: '0.74rem' }}>
                          Xóa
                        </button>
                      </>
                    )}
                  </div>
                </div>
                {editingReplyId === r.id ? (
                  <div>
                    <textarea rows={3} value={editingReplyText} onChange={(e) => setEditingReplyText(e.target.value)} style={{ width: '100%', padding: 8, borderRadius: 6, border: '1px solid var(--border-light)', background: 'var(--main-bg)', color: 'var(--text-dark)', fontFamily: 'inherit', fontSize: '0.84rem', marginBottom: 8 }} />
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button type="button" onClick={() => saveEditReply(r.id)} style={{ padding: '5px 12px', borderRadius: 6, background: 'var(--accent-cyan)', color: '#fff', fontSize: '0.76rem', fontWeight: 700 }}>Lưu</button>
                      <button type="button" onClick={() => setEditingReplyId(null)} style={{ padding: '5px 10px', borderRadius: 6, border: '1px solid var(--border-light)', color: 'var(--text-muted)', fontSize: '0.76rem' }}>Hủy</button>
                    </div>
                  </div>
                ) : (
                  <div
                    className="post-content"
                    style={{ fontFamily: '"Times New Roman", Times, serif', fontSize: '1.1rem', lineHeight: 1.8 }}
                    dangerouslySetInnerHTML={{ __html: renderMathAndLinks(r.content || '') }}
                  />
                )}
              </div>
            ))}
          </div>

          <form onSubmit={submitReply} className="card" style={{ padding: 18 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>Hỗ trợ LaTeX <code>$...$</code> và <code>[Tên](url)</code></span>
              <div style={{ display: 'inline-flex', gap: 8 }}>
                <button type="button" onClick={() => insertSmartLink(setReplyText)} style={{ padding: '4px 10px', borderRadius: 6, border: '1px solid var(--border-light)', color: 'var(--text-muted)', fontSize: '0.74rem' }}>
                  Chèn link
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPreviewReply((s) => !s);
                    setTimeout(() => (window as any).smpTypesetMath?.(), 30);
                  }}
                  style={{ padding: '4px 10px', borderRadius: 6, border: '1px solid var(--border-light)', color: previewReply ? 'var(--accent-cyan)' : 'var(--text-muted)', fontSize: '0.74rem' }}
                >
                  {previewReply ? 'Soạn thảo' : 'Xem trước'}
                </button>
              </div>
            </div>
            {previewReply ? (
              <div
                className="post-content"
                style={{ minHeight: 74, padding: 10, borderRadius: 6, border: '1px dashed var(--border-light)', background: 'var(--main-bg)', fontFamily: '"Times New Roman", Times, serif', fontSize: '1.1rem', lineHeight: 1.8, marginBottom: 10 }}
                dangerouslySetInnerHTML={{ __html: renderMathAndLinks(replyText || '*(Chưa có nội dung)*') }}
              />
            ) : (
              <textarea
                rows={3}
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                placeholder="Viết lời giải hoặc bình luận (hỗ trợ LaTeX $...$ và tự nhận diện link)..."
                style={{ width: '100%', padding: 10, borderRadius: 6, border: '1px solid var(--border-light)', background: 'var(--main-bg)', color: 'var(--text-dark)', fontFamily: 'inherit', fontSize: '0.84rem', marginBottom: 10 }}
              />
            )}
            {statusMsg && <div style={{ fontSize: '0.76rem', color: 'var(--accent-cyan)', marginBottom: 8 }}>{statusMsg}</div>}
            <button type="submit" style={{ padding: '8px 16px', borderRadius: 6, background: 'var(--accent-cyan)', color: '#fff', fontWeight: 700, fontSize: '0.8rem' }}>
              Gửi bình luận
            </button>
          </form>
        </div>
        );
      })()}
    </div>
  );
}
