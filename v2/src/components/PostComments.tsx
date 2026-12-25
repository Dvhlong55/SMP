import { useEffect, useState } from 'react';
import { renderMathAndLinks } from '../lib/mathText';

interface CommentRow {
  id: number | string;
  author_username?: string;
  content?: string;
  created_at?: string;
}

const API_BASE = (typeof window !== 'undefined' && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'))
  ? ''
  : 'https://smp-backend-kcwn.onrender.com';

export default function PostComments({ postId }: { postId: string }) {
  const [comments, setComments] = useState<CommentRow[]>([]);
  const [text, setText] = useState('');
  const [msg, setMsg] = useState('');
  const [loading, setLoading] = useState(true);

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
  }, [comments]);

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
      setMsg('');
      load();
    } catch {
      setMsg('Không thể gửi bình luận lúc này.');
    }
  };

  return (
    <section className="comment-section">
      <h3>Thảo Luận ({comments.length})</h3>
      <form onSubmit={submit} className="comment-form">
        <textarea
          className="comment-textarea"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Chia sẻ lời giải hoặc câu hỏi của bạn (hỗ trợ LaTeX $...$ và tự nhận diện link)..."
        />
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
              <div className="comment-meta">
                <a href={`/user?u=${encodeURIComponent(c.author_username || '')}`} className="comment-author">
                  @{c.author_username || 'Thành viên'}
                </a>
                <span className="comment-date">{c.created_at || ''}</span>
              </div>
              <div
                className="comment-text"
                dangerouslySetInnerHTML={{ __html: renderMathAndLinks(c.content || '') }}
              />
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
