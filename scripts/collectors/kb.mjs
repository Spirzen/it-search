import fs from 'node:fs';
import {repoExists, repoPath, readJsonFile} from '../lib/paths.mjs';
import {resolvePortalUrl} from '../lib/normalize.mjs';

const KB_INDEX = 'static/doc-search-index.json';
const SPIRZEN_BASE = 'https://spirzen.ru';

/**
 * @param {import('../lib/normalize.mjs').UniverseSearchEntry[]} entries
 * @returns {{ entries: import('../lib/normalize.mjs').UniverseSearchEntry[], warnings: string[] }}
 */
export function collectKbEntries() {
  /** @type {import('../lib/normalize.mjs').UniverseSearchEntry[]} */
  const entries = [];
  const warnings = [];

  if (!repoExists('it-knowledge-base')) {
    warnings.push('it-knowledge-base: repo not found');
    return {entries, warnings};
  }

  const indexPath = repoPath('it-knowledge-base', KB_INDEX);
  if (!fs.existsSync(indexPath)) {
    warnings.push(`it-knowledge-base: missing ${KB_INDEX} (run npm run docs:search-index)`);
    return {entries, warnings};
  }

  const payload = readJsonFile(indexPath);
  const docs = Array.isArray(payload.docs) ? payload.docs : [];

  for (const doc of docs) {
    if (!doc?.u || !doc?.t) {
      continue;
    }
    const href = typeof doc.u === 'string' && doc.u.startsWith('http') ? doc.u : resolvePortalUrl(SPIRZEN_BASE, doc.u);
    entries.push({
      id: `kb:${doc.u}`,
      src: 'kb',
      type: 'article',
      u: href,
      t: doc.t,
      d: doc.d ?? '',
      s: doc.s ?? '',
      a: doc.a ?? '',
      h: doc.h ?? '',
    });
  }

  return {entries, warnings};
}
