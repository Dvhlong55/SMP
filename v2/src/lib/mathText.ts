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

  // 1. Smart Markdown Links [label](https://...)
  out = out.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, (_, label, url) => {
    return `<a href="${url}" target="_blank" rel="noopener noreferrer" style="color:var(--accent-cyan);text-decoration:underline;">${label}</a>`;
  });

  // 2. Bare URLs outside existing <a> tags
  out = out.split(/(<a\b[^>]*>[\s\S]*?<\/a>)/gi).map((part) => {
    if (part.toLowerCase().startsWith('<a')) return part;
    return part.replace(/(https?:\/\/[^\s<]+)/g, (url) => {
      let label = url;
      try {
        const u = new URL(url);
        label = u.hostname.replace(/^www\./, '') + (u.pathname.length > 18 ? u.pathname.slice(0, 18) + '…' : u.pathname);
      } catch {}
      return `<a href="${url}" target="_blank" rel="noopener noreferrer" style="color:var(--accent-cyan);text-decoration:underline;">${escapeHtml(label)}</a>`;
    });
  }).join('');

  return out.replace(/\n/g, '<br />');
}
