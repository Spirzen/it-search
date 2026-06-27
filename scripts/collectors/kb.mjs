import fs from 'node:fs';
import {repoExists, repoPath, readJsonFile} from '../lib/paths.mjs';

const KB_INDEX = 'static/doc-search-index.json';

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
    entries.push({
      id: `kb:${doc.u}`,
      src: 'kb',
      type: 'article',
      u: doc.u,
      t: doc.t,
      d: doc.d ?? '',
      s: doc.s ?? '',
      a: doc.a ?? '',
      h: doc.h ?? '',
    });
  }

  return {entries, warnings};
}
