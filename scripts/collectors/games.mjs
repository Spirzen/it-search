import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';
import {repoExists, repoPath} from '../lib/paths.mjs';
import {
  extractHeadings,
  resolvePortalUrl,
  stripQuotes,
  tagsToString,
  truncate,
} from '../lib/normalize.mjs';

const GAMES_BASE = 'https://games.spirzen.ru';
const CONTENT_SUBDIR = 'content/games';
const SKIP_NAMES = new Set(['_category_.json']);

function pageRoute(relPath) {
  const parts = relPath.replace(/\.mdx?$/i, '').split('/');
  const id = parts.at(-1) ?? 'intro';
  if (parts.length === 1) {
    return id === 'intro' ? '/games/intro' : `/games/${id}`;
  }
  return `/games/${parts.join('/')}`;
}

/**
 * @returns {{ entries: import('../lib/normalize.mjs').UniverseSearchEntry[], warnings: string[] }}
 */
export function collectGamesEntries() {
  /** @type {import('../lib/normalize.mjs').UniverseSearchEntry[]} */
  const entries = [];
  const warnings = [];

  if (!repoExists('it-games')) {
    warnings.push('it-games: repo not found');
    return {entries, warnings};
  }

  const contentDir = repoPath('it-games', CONTENT_SUBDIR);
  if (!fs.existsSync(contentDir)) {
    warnings.push(`it-games: missing ${CONTENT_SUBDIR}`);
    return {entries, warnings};
  }

  function walk(dir) {
    for (const entry of fs.readdirSync(dir, {withFileTypes: true})) {
      const fullPath = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(fullPath);
        continue;
      }
      if (SKIP_NAMES.has(entry.name) || !/\.mdx?$/i.test(entry.name)) {
        continue;
      }

      const raw = fs.readFileSync(fullPath, 'utf8');
      let data;
      let content;
      try {
        ({data, content} = matter(raw));
      } catch {
        continue;
      }

      if (data.draft === true || data.unlisted === true) {
        continue;
      }

      const rel = path.relative(contentDir, fullPath).replace(/\\/g, '/');
      const sidebarLabel = stripQuotes(data.sidebar_label);
      const title = stripQuotes(data.title);
      const h1 = content.match(/^#\s+(.+?)\s*$/m)?.[1]?.trim();
      const displayTitle =
        sidebarLabel || title || h1 || path.basename(entry.name, path.extname(entry.name));

      let description = stripQuotes(data.description);
      if (typeof description !== 'string') {
        description = '';
      }
      description = truncate(description.replace(/\s+/g, ' ').trim(), 220);

      const slugPath = pageRoute(rel);
      const url = resolvePortalUrl(GAMES_BASE, slugPath);
      const headings = extractHeadings(content);
      const section = path.dirname(rel).split('/').filter((part) => part !== '.').pop() ?? 'Игры';

      entries.push({
        id: `games:${slugPath}`,
        src: 'games',
        type: 'article',
        u: url,
        t: displayTitle,
        d: description,
        s: section,
        a: tagsToString(data.tags),
        h: headings,
      });
    }
  }

  walk(contentDir);
  return {entries, warnings};
}
