import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/** Корень с соседними репозиториями (ITUniverse). */
export function resolveUniverseRoot() {
  if (process.env.UNIVERSE_ROOT) {
    return path.resolve(process.env.UNIVERSE_ROOT);
  }
  // scripts/lib → ITUniverse
  return path.resolve(__dirname, '..', '..', '..');
}

export function repoPath(...segments) {
  return path.join(resolveUniverseRoot(), ...segments);
}

export function repoExists(name) {
  return fs.existsSync(repoPath(name));
}

export function readJsonFile(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}
