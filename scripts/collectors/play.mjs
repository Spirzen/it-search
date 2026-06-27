import fs from 'node:fs';
import path from 'node:path';
import {repoExists, repoPath} from '../lib/paths.mjs';
import {tagsToString, truncate} from '../lib/normalize.mjs';

const PLAY_BASE = 'https://play.spirzen.ru';

function readMeta(dir) {
  const metaPath = path.join(dir, 'meta.json');
  if (!fs.existsSync(metaPath)) {
    return {};
  }
  try {
    return JSON.parse(fs.readFileSync(metaPath, 'utf8'));
  } catch {
    return {};
  }
}

function humanizeSlug(part) {
  return part
    .split('-')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

function walkPlays(root, prefix = '') {
  /** @type {import('../lib/normalize.mjs').UniverseSearchEntry[]} */
  const entries = [];

  if (!fs.existsSync(root)) {
    return entries;
  }

  for (const entry of fs.readdirSync(root, {withFileTypes: true})) {
    if (!entry.isDirectory()) {
      continue;
    }

    const dir = path.join(root, entry.name);
    const slugPart = prefix ? `${prefix}/${entry.name}` : entry.name;
    const metaPath = path.join(dir, 'meta.json');

    if (fs.existsSync(metaPath)) {
      const meta = readMeta(dir);
      const categoryTitle =
        meta.categoryTitle ?? humanizeSlug(meta.category ?? (prefix || entry.name));
      entries.push({
        id: `play:${slugPart}`,
        src: 'play',
        type: 'demo',
        u: `${PLAY_BASE}/p/${slugPart}`,
        t: meta.title ?? humanizeSlug(entry.name),
        d: truncate(meta.description ?? '', 220),
        s: categoryTitle,
        a: tagsToString(meta.tags ?? []),
        h: meta.component ?? '',
      });
    } else {
      entries.push(...walkPlays(dir, slugPart));
    }
  }

  return entries;
}

/**
 * @returns {{ entries: import('../lib/normalize.mjs').UniverseSearchEntry[], warnings: string[] }}
 */
export function collectPlayEntries() {
  const warnings = [];

  if (!repoExists('it-play')) {
    warnings.push('it-play: repo not found');
    return {entries: [], warnings};
  }

  const playsRoot = repoPath('it-play', 'plays');
  if (!fs.existsSync(playsRoot)) {
    warnings.push('it-play: plays/ not found');
    return {entries: [], warnings};
  }

  return {entries: walkPlays(playsRoot), warnings};
}
