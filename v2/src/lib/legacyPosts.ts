import fs from 'node:fs';
import path from 'node:path';
import katex from 'katex';

export interface LegacyPost {
  slug: string;
  title: string;
  category: string;
  subcategory: string;
  renderedHtml: string;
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
  if (!startMatch || startMatch.index === undefined) return null;
  const startIdx = startMatch.index + startMatch[0].length;
  const bodyEnd = html.search(/<\/body>/i);
  let slice = bodyEnd > startIdx ? html.slice(startIdx, bodyEnd) : html.slice(startIdx);
  const lastDiv = slice.lastIndexOf('</div>');
  if (lastDiv !== -1) slice = slice.slice(0, lastDiv);
  slice = slice.replace(/<script[\s\S]*?<\/script>/gi, '');
  return slice.trim();
}

function prerenderKatex(html: string): string {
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

export function loadAllLegacyPosts(): LegacyPost[] {
  const postsRoot = path.resolve(process.cwd(), '../posts');
  const files = walkHtml(postsRoot, postsRoot);
  const posts: LegacyPost[] = [];

  for (const rel of files) {
    const fullPath = path.join(postsRoot, rel);
    const raw = fs.readFileSync(fullPath, 'utf-8');
    const body = extractPostBody(raw);
    if (!body) continue;

    const titleMatch = raw.match(/<title>([\s\S]*?)<\/title>/i);
    const catMatch = raw.match(/<meta\s+name=["']category-name["']\s+content=["']([^"']*)["']/i);
    const subMatch = raw.match(/<meta\s+name=["']subcategory-name["']\s+content=["']([^"']*)["']/i);
    const slug = rel.replace(/\.html$/i, '');

    posts.push({
      slug,
      title: titleMatch ? titleMatch[1].trim() : slug,
      category: catMatch ? catMatch[1].trim() : 'Toán học',
      subcategory: subMatch ? subMatch[1].trim() : '',
      renderedHtml: prerenderKatex(body),
    });
  }

  return posts;
}
