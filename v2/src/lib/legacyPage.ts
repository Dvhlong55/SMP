import fs from 'node:fs';
import path from 'node:path';
import { prerenderKatex, rewriteHtmlLinks } from './legacyPosts';

export interface LegacyPageData {
  title: string;
  inlineStyle: string;
  extraCss: string[];
  mainHtml: string;
}

export function loadLegacyPage(relPathFromRepoRoot: string, renderMath = true): LegacyPageData {
  const fullPath = path.resolve(process.cwd(), '..', relPathFromRepoRoot);
  const raw = fs.readFileSync(fullPath, 'utf-8');

  const titleRaw = raw.match(/<title>([\s\S]*?)<\/title>/i)?.[1]?.trim() || 'SMP';
  const head = raw.match(/<head[^>]*>([\s\S]*?)<\/head>/i)?.[1] || '';

  const styles = Array.from(head.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi));
  const inlineStyle = styles.map((m) => m[1]).join('\n');

  const cssLinks = Array.from(head.matchAll(/<link[^>]*href=["']([^"']*\/core\/css\/[^"'?]+)(?:\?[^"']*)?["'][^>]*>/gi));
  const skip = new Set(['shared.css']);
  const extraCss: string[] = [];
  for (const m of cssLinks) {
    const base = path.basename(m[1]);
    const norm = `/core/css/${base}`;
    if (!skip.has(base) && !extraCss.includes(norm)) extraCss.push(norm);
  }

  const mainMatch = raw.match(/<main[^>]*>([\s\S]*?)<\/main>/i);
  let mainHtml = mainMatch ? mainMatch[1].trim() : '';
  mainHtml = mainHtml.replace(/<script[\s\S]*?<\/script>/gi, '');
  mainHtml = rewriteHtmlLinks(mainHtml);
  if (renderMath) mainHtml = prerenderKatex(mainHtml);

  return {
    title: titleRaw,
    inlineStyle,
    extraCss,
    mainHtml,
  };
}
