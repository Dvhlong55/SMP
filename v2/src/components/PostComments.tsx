import { useEffect, useState } from 'react';
import { renderMathAndLinks } from '../lib/mathText';

interface CommentRow {
  id: number | string;
  author_username?: string;
  content?: string;
  created_at?: string;
  likes?: number;
}

const API_BASE = (typeof window !== 'undefined' && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'))
  ? ''
  : 'https://smp-backend-kcwn.onrender.com';

export default function PostComments({ postId }: { postId: string }) {
  const [comments, setComments] = useState<CommentRow[]>([]);
  const [text, setText] = useState('');
  const [msg, setMsg] = useState('');
  const [loading, setLoading] = useState(true);
  const [preview, setPreview] = useState(false);
  const [editingId, setEditingId] = useState<string | number | null>(null);
  const [editingText, setEditingText] = useState('');
  const currentUsername = typeof window !== 'undefined' ? (localStorage.getItem('smp_username') || '') : '';

  const load = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/comments/${encodeURIComponent(postId)}`);
      if (res.ok) {
        const data = await res.json();
        setComments(Array.isArray(data) ? data : (data.comments || []));
      }
    } catch {}
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, [postId]);

  useEffect(() => {
    if (typeof window !== 'undefined' && (window as any).smpTypesetMath) {
      setTimeout(() => (window as any).smpTypesetMath(), 30);
    }
  }, [comments, preview]);

  const insertSmartLink = () => {
    const rawUrl = window.prompt('Nhập đường dẫn (https://...):', 'https://');
    if (!rawUrl || !rawUrl.trim()) return;
    const url = rawUrl.trim();
    const label = window.prompt('Tên hiển thị của liên kết (để trống sẽ giữ URL):', '') || '';
    const token = label.trim() ? `[${label.trim()}](${url})` : url;
    setText((prev) => (prev ? `${prev} ${token}` : token));
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const tk = localStorage.getItem('smp_access_token');
    if (!tk) {
      setMsg('Vui lòng đăng nhập tại trang Hồ sơ để bình luận.');
      return;
    }
    if (!text.trim()) return;
    try {
      const res = await fetch(`${API_BASE}/api/comments/${encodeURIComponent(postId)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tk}` },
        body: JSON.stringify({ content: text.trim() }),
      });
      if (!res.ok) throw new Error();
      setText('');
      setPreview(false);
      setMsg('');
      load();
    } catch {
      setMsg('Không thể gửi bình luận lúc này.');
    }
  };

  const likeComment = async (cid: string | number) => {
    const tk = localStorage.getItem('smp_access_token');
    if (!tk) { setMsg('Vui lòng đăng nhập tại trang Hồ sơ để thích bình luận.'); return; }
    const res = await fetch(`${API_BASE}/api/comments/${encodeURIComponent(postId)}/${cid}/like`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${tk}` },
    }).catch(() => null);
    if (res && res.ok) load();
  };

  const saveEdit = async (cid: string | number) => {
    const tk = localStorage.getItem('smp_access_token');
    if (!tk || !editingText.trim()) return;
    const res = await fetch(`${API_BASE}/api/comments/${encodeURIComponent(postId)}/${cid}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tk}` },
      body: JSON.stringify({ content: editingText.trim() }),
    }).catch(() => null);
    if (res && res.ok) {
      setEditingId(null);
      setEditingText('');
      load();
    }
  };

  const deleteComment = async (cid: string | number) => {
    const tk = localStorage.getItem('smp_access_token');
    if (!tk) return;
    const res = await fetch(`${API_BASE}/api/comments/${encodeURIComponent(postId)}/${cid}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${tk}` },
    }).catch(() => null);
    if (res && res.ok) load();
  };

  return (
    <section className="comment-section">
      <h3>Thảo Luận ({comments.length})</h3>
      <form onSubmit={submit} className="comment-form">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
          <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>Hỗ trợ LaTeX <code>$...$</code> và <code>[Tên](url)</code></span>
          <div style={{ display: 'inline-flex', gap: 8 }}>
            <button type="button" onClick={insertSmartLink} style={{ padding: '4px 10px', borderRadius: 6, border: '1px solid var(--border-light)', color: 'var(--text-muted)', fontSize: '0.74rem' }}>
              Chèn link
            </button>
            <button type="button" onClick={() => setPreview((s) => !s)} style={{ padding: '4px 10px', borderRadius: 6, border: '1px solid var(--border-light)', color: preview ? 'var(--accent-cyan)' : 'var(--text-muted)', fontSize: '0.74rem' }}>
              {preview ? 'Soạn thảo' : 'Xem trước'}
            </button>
          </div>
        </div>
        {preview ? (
          <div
            className="comment-text"
            style={{ minHeight: 74, padding: 10, borderRadius: 6, border: '1px dashed var(--border-light)', background: 'var(--main-bg)', marginBottom: 8 }}
            dangerouslySetInnerHTML={{ __html: renderMathAndLinks(text || '*(Chưa có nội dung)*') }}
          />
        ) : (
          <textarea
            className="comment-textarea"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Chia sẻ lời giải hoặc câu hỏi của bạn (hỗ trợ LaTeX $...$ và Smart Link [Tên](url))..."
          />
        )}
        {msg && <div style={{ fontSize: '0.8rem', color: 'var(--accent-cyan)', margin: '8px 0' }}>{msg}</div>}
        <div style={{ marginTop: 10 }}>
          <button type="submit" className="comment-submit">Gửi bình luận</button>
        </div>
      </form>

      {loading ? (
        <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>Đang tải bình luận...</div>
      ) : (
        <div className="comment-list">
          {comments.map((c) => (
            <div key={c.id} className="comment-item">
              <div className="comment-meta" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                <div>
                  <a href={`/user?u=${encodeURIComponent(c.author_username || '')}`} className="comment-author">
                    @{c.author_username || 'Thành viên'}
                  </a>
                  <span className="comment-date" style={{ marginLeft: 8 }}>{c.created_at || ''}</span>
                </div>
                <div style={{ display: 'inline-flex', gap: 10, alignItems: 'center', fontSize: '0.74rem' }}>
                  <button type="button" onClick={() => likeComment(c.id)} style={{ color: 'var(--text-muted)' }}>♥ {c.likes ?? 0}</button>
                  <button type="button" onClick={() => setText((prev) => `@${c.author_username || 'user'} ${prev}`)} style={{ color: 'var(--text-muted)' }}>↳ Trả lời</button>
                  {currentUsername && c.author_username === currentUsername && (
                    <>
                      <button type="button" onClick={() => { setEditingId(c.id); setEditingText(c.content || ''); }} style={{ color: 'var(--text-muted)' }}>Sửa</button>
                      <button type="button" onClick={() => deleteComment(c.id)} style={{ color: '#e74c3c' }}>Xóa</button>
                    </>
                  )}
                </div>
              </div>
              {editingId === c.id ? (
                <div style={{ marginTop: 8 }}>
                  <textarea rows={3} value={editingText} onChange={(e) => setEditingText(e.target.value)} className="comment-textarea" />
                  <div style={{ display: 'flex', gap: 8, marginTop: 6 }}>
                    <button type="button" onClick={() => saveEdit(c.id)} className="comment-submit">Lưu</button>
                    <button type="button" onClick={() => setEditingId(null)} style={{ padding: '6px 12px', borderRadius: 6, border: '1px solid var(--border-light)', color: 'var(--text-muted)', fontSize: '0.76rem' }}>Hủy</button>
                  </div>
                </div>
              ) : (
                <div
                  className="comment-text"
                  dangerouslySetInnerHTML={{ __html: renderMathAndLinks(c.content || '') }}
                />
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
