import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, '..', '..');

export const BUNDLED_INDEX_FILE = path.join(root, 'data', 'bundled', 'universe-search-index.json');

/**
 * @returns {import('./normalize.mjs').UniverseSearchEntry[] | null}
 */
export function loadBundledEntries() {
  if (!fs.existsSync(BUNDLED_INDEX_FILE)) {
    return null;
  }

  try {
    const payload = JSON.parse(fs.readFileSync(BUNDLED_INDEX_FILE, 'utf8'));
    return Array.isArray(payload.entries) ? payload.entries : null;
  } catch {
    return null;
  }
}

/**
 * Live entries override bundled entries with the same id.
 * @param {import('./normalize.mjs').UniverseSearchEntry[]} live
 * @param {import('./normalize.mjs').UniverseSearchEntry[]} bundled
 */
export function mergeSearchEntries(live, bundled) {
  const map = new Map();
  for (const entry of bundled) {
    map.set(entry.id, entry);
  }
  for (const entry of live) {
    map.set(entry.id, entry);
  }
  return [...map.values()];
}
