/** @typedef {'kb' | 'code' | 'play' | 'terms' | 'lab' | 'tools' | 'games'} SearchSource */

/**
 * @typedef {Object} UniverseSearchEntry
 * @property {string} id
 * @property {SearchSource} src
 * @property {string} type
 * @property {string} u
 * @property {string} t
 * @property {string} [d]
 * @property {string} [s]
 * @property {string} [a]
 * @property {string} [h]
 * @property {string} [lang]
 */

export const SOURCE_LABELS = {
  kb: 'Энциклопедия',
  code: 'Код',
  play: 'Play',
  terms: 'Глоссарий',
  lab: 'Лаборатория',
  tools: 'Инструменты',
  games: 'Игры',
};

export function truncate(text, max) {
  if (!text || text.length <= max) {
    return text || '';
  }
  return `${text.slice(0, max - 1).trim()}…`;
}

export function tagsToString(tags) {
  if (!Array.isArray(tags)) {
    return '';
  }
  return tags
    .map((tag) => (typeof tag === 'string' ? tag.trim() : ''))
    .filter(Boolean)
    .join(' ');
}

export function stripQuotes(value) {
  if (typeof value !== 'string') {
    return value;
  }
  const trimmed = value.trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1);
  }
  return trimmed;
}

export function extractHeadings(content, maxLength = 260) {
  const headings = [...content.matchAll(/^#{2,3}\s+(.+?)\s*$/gm)]
    .map((match) => (match[1] ?? '').trim())
    .filter(Boolean);
  return truncate(headings.join(' '), maxLength);
}

export function resolvePortalUrl(domain, slugPath) {
  const base = domain.replace(/\/$/, '');
  const route = slugPath.startsWith('/') ? slugPath : `/${slugPath}`;
  return `${base}${route}`;
}
