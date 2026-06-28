/** @typedef {{ id: string, src: string, type: string, u: string, t: string, d?: string, s?: string, a?: string, h?: string, lang?: string }} SearchEntry */

/** @typedef {{ v: number, entries: SearchEntry[], sources?: Record<string, { id: string, label: string }> }} SearchIndex */

/**
 * @param {string} text
 */
export function normalizeSearchText(text) {
  return text.toLocaleLowerCase('ru').replace(/\s+/g, ' ').trim();
}

/**
 * @param {SearchEntry} entry
 */
function haystack(entry) {
  return normalizeSearchText(
    [entry.t, entry.d, entry.s, entry.a, entry.h, entry.lang, entry.u].filter(Boolean).join(' '),
  );
}

/**
 * @param {SearchEntry[]} entries
 * @param {string} query
 * @param {{ limit?: number, sources?: string[] }} [options]
 * @returns {SearchEntry[]}
 */
export function searchEntries(entries, query, options = {}) {
  const {limit = 40, sources} = options;
  const q = normalizeSearchText(query);
  if (q.length < 2) {
    return [];
  }

  const tokens = q.split(' ').filter(Boolean);
  /** @type {{ entry: SearchEntry, score: number }[]} */
  const scored = [];

  for (const entry of entries) {
    if (sources?.length && !sources.includes(entry.src)) {
      continue;
    }

    const title = normalizeSearchText(entry.t);
    const text = haystack(entry);
    let score = 0;

    if (title.includes(q)) {
      score += 120;
    }
    if (text.includes(q)) {
      score += 40;
    }

    for (const token of tokens) {
      if (title.includes(token)) {
        score += 35;
      } else if (text.includes(token)) {
        score += 12;
      }
    }

    if (score > 0) {
      scored.push({entry, score});
    }
  }

  scored.sort((a, b) => b.score - a.score || a.entry.t.localeCompare(b.entry.t, 'ru'));
  return scored.slice(0, limit).map((row) => row.entry);
}

/**
 * @param {string} baseUrl
 * @returns {Promise<SearchIndex>}
 */
export async function loadSearchIndex(baseUrl) {
  const url = `${baseUrl.replace(/\/?$/, '/')}universe-search-index.json`;
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`universe-search-index: HTTP ${response.status}`);
  }
  const data = await response.json();
  if (!data || !Array.isArray(data.entries)) {
    throw new Error('universe-search-index: invalid payload');
  }
  return data;
}

export const SOURCE_ACCENTS = {
  kb: '#818cf8',
  code: '#22d3ee',
  play: '#4ade80',
  terms: '#a78bfa',
  lab: '#34d399',
  tools: '#a3e635',
  games: '#f472b6',
};
