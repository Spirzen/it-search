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

/** @typedef {{ id: import('../lib/normalize.mjs').SearchSource, repo: string, contentSubdir: string, domain: string, type: string }} PortalSource */

/** @type {PortalSource[]} */
export const PORTAL_SOURCES = [
  {
    id: 'terms',
    repo: 'it-terms',
    contentSubdir: 'content/glossary',
    domain: 'https://terms.spirzen.ru',
    type: 'glossary',
  },
  {
    id: 'lab',
    repo: 'it-lab',
    contentSubdir: 'content/lab',
    domain: 'https://lab.spirzen.ru',
    type: 'lab',
  },
  {
    id: 'tools',
    repo: 'it-tools',
    contentSubdir: 'content/tools',
    domain: 'https://tools.spirzen.ru',
    type: 'tool',
  },
];

const SKIP_NAMES = new Set(['_category_.json']);

function pageRoute(source, relPath) {
  const withoutExt = relPath.replace(/\.mdx?$/i, '');
  if (source.id === 'terms') {
    return `/glossary/${path.basename(withoutExt)}`;
  }
  if (source.id === 'lab') {
    return `/lab/${withoutExt.replace(/^lab\//, '')}`;
  }
  return `/tools/${withoutExt.replace(/^tools\//, '')}`;
}

function collectPortalSource(source) {
  /** @type {import('../lib/normalize.mjs').UniverseSearchEntry[]} */
  const entries = [];
  const warnings = [];

  if (!repoExists(source.repo)) {
    warnings.push(`${source.repo}: repo not found`);
    return {entries, warnings};
  }

  const contentDir = repoPath(source.repo, source.contentSubdir);
  if (!fs.existsSync(contentDir)) {
    warnings.push(`${source.repo}: missing ${source.contentSubdir}`);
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

      const slugPath = stripQuotes(data.slug) || pageRoute(source, rel);
      const url = resolvePortalUrl(source.domain, slugPath);
      const headings = extractHeadings(content);

      entries.push({
        id: `${source.id}:${slugPath}`,
        src: source.id,
        type: source.type,
        u: url,
        t: displayTitle,
        d: description,
        s: source.id === 'terms' ? 'Глоссарий' : path.dirname(rel).split('/').pop() ?? '',
        a: tagsToString(data.tags),
        h: headings,
      });
    }
  }

  walk(contentDir);
  return {entries, warnings};
}

/**
 * @returns {{ entries: import('../lib/normalize.mjs').UniverseSearchEntry[], warnings: string[] }}
 */
export function collectPortalEntries() {
  /** @type {import('../lib/normalize.mjs').UniverseSearchEntry[]} */
  const entries = [];
  const warnings = [];

  for (const source of PORTAL_SOURCES) {
    const result = collectPortalSource(source);
    entries.push(...result.entries);
    warnings.push(...result.warnings);
  }

  return {entries, warnings};
}
