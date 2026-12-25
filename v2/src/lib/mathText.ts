import katex from 'katex';

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function linkifyText(html: string): string {
  return html.split(/(<[^>]+>)/g).map((part) => {
    if (part.startsWith('<')) return part;
    return part.replace(/(https?:\/\/[^\s<]+)/g, (url) => {
      const safe = escapeHtml(url);
      let label = url;
      try {
        const u = new URL(url);
        label = u.hostname.replace(/^www\./, '') + (u.pathname.length > 18 ? u.pathname.slice(0, 18) + '…' : u.pathname);
      } catch {}
      return `<a href="${safe}" target="_blank" rel="noopener noreferrer" style="color:var(--accent-cyan);text-decoration:underline;">${escapeHtml(label)}</a>`;
    });
  }).join('');
}

export function renderMathAndLinks(input: string): string {
  if (!input) return '';
  let out = escapeHtml(input);

  const renderTex = (tex: string, displayMode: boolean) => {
    try {
      const unescaped = tex
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&amp;/g, '&')
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'");
      return katex.renderToString(unescaped.trim(), {
        displayMode,
        throwOnError: false,
        strict: 'ignore',
        trust: false,
      });
    } catch {
      return tex;
    }
  };

  // Display math first
  out = out
    .replace(/\$\$([\s\S]+?)\$\$/g, (_, tex) => renderTex(tex, true))
    .replace(/\\\[([\s\S]+?)\\\]/g, (_, tex) => renderTex(tex, true));

  // Inline math outside HTML tags
  out = out.split(/(<[^>]+>)/g).map((part) => {
    if (part.startsWith('<')) return part;
    return part
      .replace(/\\\(([\s\S]+?)\\\)/g, (_, tex) => renderTex(tex, false))
      .replace(/(?<!\\)\$(?!\$)([^$\n]+?)(?<!\\)\$/g, (_, tex) => renderTex(tex, false));
  }).join('');

  // Auto Smart Link for URLs
  out = linkifyText(out);

  // Preserve line breaks outside block tags
  out = out.replace(/\n/g, '<br />');
  return out;
}
