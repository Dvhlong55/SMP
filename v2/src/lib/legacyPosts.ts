import fs from 'node:fs';
import path from 'node:path';
import katex from 'katex';

export interface LegacyPost {
  slug: string;
  postId: string;
  title: string;
  category: string;
  categoryUrl: string;
  subcategory: string;
  subcategoryFilter: string;
  youtubeUrl: string;
  extraCss: string[];
  inlineStyle: string;
  renderedHtml: string;
}

export function rewriteLegacyUrl(url: string): string {
  if (!url) return '/';
  let out = url.trim();
  out = out.replace(/^(?:\.\.\/|\.\/|\/)*home\.html/i, '/');
  out = out.replace(/^(?:\.\.\/|\.\/|\/)*pages\/(toanhoc|khampha|nonmath|forum|ranking|roadmap|roadmap-to-hop|roadmap-chuyen-toan|profile|user|saved|notifications|vetoi|road2vmo-exam)\.html/i, '/$1');
  out = out.replace(/^(?:\.\.\/|\.\/|\/)*(posts|challenges)\/([^?#]+?)\.html/i, '/$1/$2');
  return out;
}

export function rewriteHtmlLinks(html: string, baseDir = '/'): string {
  let out = html.replace(/href=(["'])([^"'#?]+\.html)([^"']*)\1/gi, (match, quote: string, rawHref: string, suffix: string) => {
    if (/^(?:https?:|mailto:|tel:|javascript:)/i.test(rawHref)) return match;
    if (rawHref === '/demo.html' || rawHref.startsWith('/tools/')) return match;
    let resolved = rawHref;
    if (!rawHref.startsWith('/')) {
      resolved = path.posix.normalize(path.posix.join(baseDir, rawHref));
      if (!resolved.startsWith('/')) resolved = '/' + resolved;
    }
    const rewritten = rewriteLegacyUrl(resolved);
    return `href=${quote}${rewritten}${suffix}${quote}`;
  });
  out = out.replace(/src=(["'])([^"']+)\1/gi, (match, quote: string, rawSrc: string) => {
    if (/^(?:https?:|data:|blob:|\/\/)/i.test(rawSrc) || rawSrc.startsWith('/')) return match;
    let resolved = path.posix.normalize(path.posix.join(baseDir, rawSrc));
    if (!resolved.startsWith('/')) resolved = '/' + resolved;
    return `src=${quote}${resolved}${quote}`;
  });
  return out;
}

function walkHtml(dir: string, baseDir: string, out: string[] = []): string[] {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === 'love') continue;
      walkHtml(full, baseDir, out);
    } else if (entry.isFile() && entry.name.endsWith('.html')) {
      const rel = path.relative(baseDir, full).replace(/\\/g, '/');
      out.push(rel);
    }
  }
  return out;
}

function extractPostBody(html: string): string | null {
  const startMatch = html.match(/<div[^>]*id=["']smp-post-content["'][^>]*>/i);
  if (startMatch && startMatch.index !== undefined) {
    const startIdx = startMatch.index + startMatch[0].length;
    const bodyEnd = html.search(/<\/body>/i);
    let slice = bodyEnd > startIdx ? html.slice(startIdx, bodyEnd) : html.slice(startIdx);
    const lastDiv = slice.lastIndexOf('</div>');
    if (lastDiv !== -1) slice = slice.slice(0, lastDiv);
    slice = slice.replace(/<script[\s\S]*?<\/script>/gi, '');
    return slice.trim();
  }
  const examMatch = html.match(/<div[^>]*class=["'][^"']*exam-paper[^"']*["'][^>]*>/i);
  if (examMatch && examMatch.index !== undefined) {
    const startIdx = examMatch.index + examMatch[0].length;
    const mainEnd = html.search(/<\/main>/i);
    let slice = mainEnd > startIdx ? html.slice(startIdx, mainEnd) : html.slice(startIdx);
    const lastDiv = slice.lastIndexOf('</div>');
    if (lastDiv !== -1) slice = slice.slice(0, lastDiv);
    slice = slice.replace(/<script[\s\S]*?<\/script>/gi, '');
    return slice.trim();
  }
  return null;
}

export function prerenderKatex(html: string): string {
  const renderTex = (tex: string, displayMode: boolean) => {
    try {
      return katex.renderToString(tex.trim(), {
        displayMode,
        throwOnError: false,
        strict: 'ignore',
        trust: false,
      });
    } catch {
      return tex;
    }
  };

  let out = html
    .replace(/\$\$([\s\S]+?)\$\$/g, (_, tex) => renderTex(tex, true))
    .replace(/\\\[([\s\S]+?)\\\]/g, (_, tex) => renderTex(tex, true));

  out = out
    .split(/(<[^>]+>)/g)
    .map((part) => {
      if (part.startsWith('<')) return part;
      return part
        .replace(/\\\(([\s\S]+?)\\\)/g, (_, tex) => renderTex(tex, false))
        .replace(/(?<!\\)\$(?!\$)([^$\n]+?)(?<!\\)\$/g, (_, tex) => renderTex(tex, false));
    })
    .join('');

  return out;
}

function getMeta(raw: string, name: string): string {
  const m = raw.match(new RegExp(`<meta\\s+name=["']${name}["']\\s+content=["']([^"']*)["']`, 'i'));
  return m ? m[1].trim() : '';
}

function extractExtraCss(raw: string): string[] {
  const head = raw.match(/<head[^>]*>([\s\S]*?)<\/head>/i)?.[1] || '';
  const links = Array.from(head.matchAll(/<link[^>]*href=["']([^"']*\/core\/css\/[^"'?]+)(?:\?[^"']*)?["'][^>]*>/gi));
  const skip = new Set(['shared.css', 'post.css', 'smp-template.css', 'home.css']);
  const out: string[] = [];
  for (const m of links) {
    const href = m[1];
    const base = path.basename(href);
    if (!skip.has(base) && !out.includes(href)) {
      out.push(href.startsWith('/') ? href : `/core/css/${base}`);
    }
  }
  return out;
}

function extractInlineStyle(raw: string): string {
  const head = raw.match(/<head[^>]*>([\s\S]*?)<\/head>/i)?.[1] || '';
  const styles = Array.from(head.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi));
  return styles.map((m) => m[1]).join('\n');
}

function loadFromDir(dirName: string): LegacyPost[] {
  const root = path.resolve(process.cwd(), `../${dirName}`);
  const files = walkHtml(root, root);
  const posts: LegacyPost[] = [];

  for (const rel of files) {
    const fullPath = path.join(root, rel);
    const raw = fs.readFileSync(fullPath, 'utf-8');
    const body = extractPostBody(raw);
    if (!body) continue;

    const titleRaw = raw.match(/<title>([\s\S]*?)<\/title>/i)?.[1]?.trim() || rel;
    const title = titleRaw.replace(/^SMP\s*[—–-]\s*/, '').replace(/\s*[—–-]\s*SMP$/, '').trim();
    const slug = rel.replace(/\.html$/i, '');
    const postId = getMeta(raw, 'post-id') || slug.replace(/[^a-zA-Z0-9]/g, '');
    const category = getMeta(raw, 'category-name') || (dirName === 'challenges' ? 'THÁCH THỨC' : 'MATH');
    const categoryUrl = rewriteLegacyUrl(getMeta(raw, 'category-url') || (dirName === 'challenges' ? '/khampha?filter=phieu-luu' : '/toanhoc'));
    const subcategory = getMeta(raw, 'subcategory-name');
    const subcategoryFilter = getMeta(raw, 'subcategory-filter');
    const youtubeUrl = getMeta(raw, 'youtube-url');
    const extraCss = extractExtraCss(raw);
    const inlineStyle = extractInlineStyle(raw);

    posts.push({
      slug,
      postId,
      title,
      category,
      categoryUrl,
      subcategory,
      subcategoryFilter,
      youtubeUrl,
      extraCss,
      inlineStyle,
      renderedHtml: rewriteHtmlLinks(body, path.posix.dirname(`/${dirName}/${slug}`)),
    });
  }

  return posts;
}

export function loadAllLegacyPosts(): LegacyPost[] {
  return loadFromDir('posts');
}

export function loadAllLegacyChallenges(): LegacyPost[] {
  return loadFromDir('challenges');
}
