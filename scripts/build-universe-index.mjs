/**
 * Собирает universe-search-index.json из соседних репозиториев ITUniverse.
 * При отсутствии соседних репо использует закоммиченный снимок data/bundled/.
 * Запуск: npm run search:index
 */
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {collectKbEntries} from './collectors/kb.mjs';
import {collectCodeEntries} from './collectors/code.mjs';
import {collectPlayEntries} from './collectors/play.mjs';
import {collectPortalEntries} from './collectors/portal.mjs';
import {collectGamesEntries} from './collectors/games.mjs';
import {BUNDLED_INDEX_FILE, loadBundledEntries, mergeSearchEntries} from './lib/bundled.mjs';
import {SOURCE_LABELS} from './lib/normalize.mjs';
import {resolveUniverseRoot} from './lib/paths.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, '..');
const outFile = path.join(root, 'public', 'universe-search-index.json');

function countBySource(entries) {
  /** @type {Record<string, number>} */
  const counts = {};
  for (const entry of entries) {
    counts[entry.src] = (counts[entry.src] ?? 0) + 1;
  }
  return counts;
}

function main() {
  const warnings = [];
  const collectors = [
    collectKbEntries,
    collectCodeEntries,
    collectPlayEntries,
    collectPortalEntries,
    collectGamesEntries,
  ];

  /** @type {import('./lib/normalize.mjs').UniverseSearchEntry[]} */
  let liveEntries = [];

  for (const collect of collectors) {
    const result = collect();
    liveEntries = liveEntries.concat(result.entries);
    warnings.push(...result.warnings);
  }

  const bundledEntries = loadBundledEntries();
  let entries = liveEntries;
  let indexMode = 'live';

  if (bundledEntries?.length) {
    if (liveEntries.length === 0) {
      entries = bundledEntries;
      indexMode = 'bundled';
      console.log(`universe-search-index: using bundled snapshot (${bundledEntries.length} entries)`);
    } else if (warnings.some((warning) => warning.includes('not found'))) {
      entries = mergeSearchEntries(liveEntries, bundledEntries);
      indexMode = 'merged';
      console.log(
        `universe-search-index: merged live (${liveEntries.length}) + bundled (${bundledEntries.length}) → ${entries.length}`,
      );
    }
  } else if (liveEntries.length === 0) {
    warnings.push(`missing bundled snapshot at ${path.relative(root, BUNDLED_INDEX_FILE)}`);
  }

  entries.sort((a, b) => a.t.localeCompare(b.t, 'ru'));

  const payload = {
    v: 1,
    generatedAt: new Date().toISOString(),
    indexMode,
    universeRoot: resolveUniverseRoot(),
    count: entries.length,
    sources: Object.fromEntries(
      Object.entries(SOURCE_LABELS).map(([id, label]) => [id, {id, label}]),
    ),
    stats: countBySource(entries),
    entries,
  };

  fs.mkdirSync(path.dirname(outFile), {recursive: true});
  fs.writeFileSync(outFile, `${JSON.stringify(payload)}\n`, 'utf8');

  if (indexMode === 'live' && liveEntries.length > 0) {
    fs.mkdirSync(path.dirname(BUNDLED_INDEX_FILE), {recursive: true});
    fs.writeFileSync(BUNDLED_INDEX_FILE, `${JSON.stringify(payload)}\n`, 'utf8');
    console.log(`universe-search-index: updated bundled snapshot → ${path.relative(root, BUNDLED_INDEX_FILE)}`);
  }

  const bytes = fs.statSync(outFile).size;
  console.log(
    `universe-search-index: ${entries.length} entries (${indexMode}) → ${path.relative(root, outFile)} (${(bytes / 1024).toFixed(1)} KiB)`,
  );

  for (const [src, count] of Object.entries(payload.stats)) {
    console.log(`  ${src}: ${count}`);
  }

  if (warnings.length > 0) {
    console.warn('Warnings:');
    for (const warning of warnings) {
      console.warn(`  - ${warning}`);
    }
  }
}

main();
