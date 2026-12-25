function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function renderMathAndLinks(input: string): string {
  if (!input) return '';
  let out = escapeHtml(input);

  // Auto Smart Link for URLs (outside LaTeX)
  out = out.replace(/(https?:\/\/[^\s<]+)/g, (url) => {
    const safe = escapeHtml(url);
    let label = url;
    try {
      const u = new URL(url);
      label = u.hostname.replace(/^www\./, '') + (u.pathname.length > 18 ? u.pathname.slice(0, 18) + '…' : u.pathname);
    } catch {}
    return `<a href="${safe}" target="_blank" rel="noopener noreferrer" style="color:var(--accent-cyan);text-decoration:underline;">${escapeHtml(label)}</a>`;
  });

  return out.replace(/\n/g, '<br />');
}
