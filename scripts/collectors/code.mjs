import fs from 'node:fs';
import path from 'node:path';
import {repoExists, repoPath} from '../lib/paths.mjs';
import {tagsToString, truncate} from '../lib/normalize.mjs';

const CODE_BASE = 'https://code.spirzen.ru';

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

function countCodeFiles(dir, skipDirs = new Set()) {
  let count = 0;
  for (const entry of fs.readdirSync(dir, {withFileTypes: true})) {
    if (entry.name === 'meta.json' || entry.name.startsWith('.')) {
      continue;
    }
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (skipDirs.has(entry.name)) {
        continue;
      }
      count += countCodeFiles(full, skipDirs);
      continue;
    }
    count++;
  }
  return count;
}

function walkCatalog(root, language, acc = []) {
  if (!fs.existsSync(root)) {
    return acc;
  }

  for (const entry of fs.readdirSync(root, {withFileTypes: true})) {
    if (!entry.isDirectory() || entry.name.startsWith('.')) {
      continue;
    }

    const dir = path.join(root, entry.name);
    const meta = readMeta(dir);
    const versionDirs = new Set((meta.versions ?? []).map((version) => version.dir));
    const hasMeta = fs.existsSync(path.join(dir, 'meta.json'));
    const hasCode = fs
      .readdirSync(dir)
      .some((file) => file !== 'meta.json' && !file.startsWith('.') && !versionDirs.has(file));

    if (hasCode || hasMeta) {
      const fileCount = countCodeFiles(dir, versionDirs);
      const versionCount =
        meta.versions?.filter((version) => fs.existsSync(path.join(dir, version.dir))).length ?? 0;
      if (fileCount === 0 && versionCount === 0) {
        continue;
      }

      const slug = `${language}/${entry.name}`;
      const tags = meta.tags ?? [];
      acc.push({
        id: `code:${slug}`,
        src: 'code',
        type: 'example',
        lang: language,
        u: `${CODE_BASE}/e/${slug}`,
        t: meta.title ?? humanizeSlug(entry.name),
        d: truncate(meta.description ?? '', 220),
        s: meta.seriesTitle ?? language,
        a: tagsToString(tags),
        h: meta.series ?? '',
      });
    } else {
      walkCatalog(dir, language, acc);
    }
  }

  return acc;
}

/**
 * @returns {{ entries: import('../lib/normalize.mjs').UniverseSearchEntry[], warnings: string[] }}
 */
export function collectCodeEntries() {
  const warnings = [];

  if (!repoExists('it-code-examples')) {
    warnings.push('it-code-examples: repo not found');
    return {entries: [], warnings};
  }

  const examplesRoot = repoPath('it-code-examples', 'examples');
  if (!fs.existsSync(examplesRoot)) {
    warnings.push('it-code-examples: examples/ not found');
    return {entries: [], warnings};
  }

  /** @type {import('../lib/normalize.mjs').UniverseSearchEntry[]} */
  const entries = [];

  for (const entry of fs.readdirSync(examplesRoot, {withFileTypes: true})) {
    if (!entry.isDirectory() || entry.name.startsWith('.')) {
      continue;
    }
    walkCatalog(path.join(examplesRoot, entry.name), entry.name, entries);
  }

  return {entries, warnings};
}
