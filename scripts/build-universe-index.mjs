/**
 * Собирает universe-search-index.json из соседних репозиториев ITUniverse.
 * Запуск: npm run search:index
 */
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {collectKbEntries} from './collectors/kb.mjs';
import {collectCodeEntries} from './collectors/code.mjs';
import {collectPlayEntries} from './collectors/play.mjs';
import {collectPortalEntries} from './collectors/portal.mjs';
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
  const collectors = [collectKbEntries, collectCodeEntries, collectPlayEntries, collectPortalEntries];

  /** @type {import('./lib/normalize.mjs').UniverseSearchEntry[]} */
  let entries = [];

  for (const collect of collectors) {
    const result = collect();
    entries = entries.concat(result.entries);
    warnings.push(...result.warnings);
  }

  entries.sort((a, b) => a.t.localeCompare(b.t, 'ru'));

  const payload = {
    v: 1,
    generatedAt: new Date().toISOString(),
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

  const bytes = fs.statSync(outFile).size;
  console.log(
    `universe-search-index: ${entries.length} entries → ${path.relative(root, outFile)} (${(bytes / 1024).toFixed(1)} KiB)`,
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
