import {loadSearchIndex, searchEntries, SOURCE_ACCENTS} from '../lib/searchEngine.js';

/** @type {import('../lib/searchEngine.js').SearchIndex | null} */
let index = null;

/** @type {Set<string>} */
let activeSources = new Set();

const root = document.querySelector('[data-universe-search]');
if (!root) {
  throw new Error('search root not found');
}

const form = root.querySelector('[data-search-form]');
const input = root.querySelector('[data-search-input]');
const filtersEl = root.querySelector('[data-search-filters]');
const statusEl = root.querySelector('[data-search-status]');
const countEl = root.querySelector('[data-search-count]');
const resultsEl = root.querySelector('[data-search-results]');
const emptyEl = root.querySelector('[data-search-empty]');

if (!(form instanceof HTMLFormElement) || !(input instanceof HTMLInputElement)) {
  throw new Error('search controls not found');
}

const baseUrl = root.getAttribute('data-base-url') || '/';

function readQueryParam() {
  return new URLSearchParams(window.location.search).get('q')?.trim() ?? '';
}

function writeQueryParam(value) {
  const url = new URL(window.location.href);
  const trimmed = value.trim();
  if (trimmed.length >= 2) {
    url.searchParams.set('q', trimmed);
  } else {
    url.searchParams.delete('q');
  }
  window.history.replaceState({}, '', url);
}

function sourceLabel(src) {
  return index?.sources?.[src]?.label ?? src;
}

function renderFilters() {
  if (!(filtersEl instanceof HTMLElement) || !index?.sources) {
    return;
  }

  filtersEl.innerHTML = '';

  const allBtn = document.createElement('button');
  allBtn.type = 'button';
  allBtn.className = 'search-filter is-active';
  allBtn.dataset.source = 'all';
  allBtn.textContent = 'Везде';
  filtersEl.appendChild(allBtn);

  for (const [src, meta] of Object.entries(index.sources)) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'search-filter';
    btn.dataset.source = src;
    btn.style.setProperty('--filter-accent', SOURCE_ACCENTS[src] ?? 'var(--itu-accent)');
    btn.textContent = meta.label;
    filtersEl.appendChild(btn);
  }
}

function setStatus(state, text) {
  if (!(statusEl instanceof HTMLElement)) {
    return;
  }
  statusEl.dataset.state = state;
  statusEl.textContent = text;
}

function renderResults(query) {
  if (!index) {
    return;
  }

  const sources = activeSources.size > 0 ? [...activeSources] : undefined;
  const results = searchEntries(index.entries, query, {limit: 50, sources});

  if (countEl instanceof HTMLElement) {
    countEl.textContent =
      query.length >= 2 ? `Найдено: ${results.length}` : `В индексе: ${index.count.toLocaleString('ru')}`;
  }

  if (!(resultsEl instanceof HTMLElement) || !(emptyEl instanceof HTMLElement)) {
    return;
  }

  resultsEl.innerHTML = '';

  if (query.length >= 2 && results.length === 0) {
    emptyEl.hidden = false;
    emptyEl.textContent = `По запросу «${query}» ничего не найдено. Попробуйте другие слова или снимите фильтр.`;
    return;
  }

  emptyEl.hidden = true;

  if (query.length < 2) {
    return;
  }

  for (const entry of results) {
    const accent = SOURCE_ACCENTS[entry.src] ?? 'var(--itu-accent)';
    const li = document.createElement('li');
    li.className = 'search-result';
    li.style.setProperty('--result-accent', accent);

    const link = document.createElement('a');
    link.href = entry.u;
    link.innerHTML = `
      <div class="search-result__head">
        <h2 class="search-result__title">${escapeHtml(entry.t)}</h2>
        <span class="search-result__badge">${escapeHtml(sourceLabel(entry.src))}</span>
      </div>
      ${entry.d ? `<p class="search-result__desc">${escapeHtml(entry.d)}</p>` : ''}
      ${entry.s ? `<p class="search-result__meta">${escapeHtml(entry.s)}</p>` : ''}
    `;

    li.appendChild(link);
    resultsEl.appendChild(li);
  }
}

function escapeHtml(value) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function applySearch({updateUrl = true} = {}) {
  const query = input.value.trim();
  if (updateUrl) {
    writeQueryParam(query);
  }
  renderResults(query);
}

async function boot() {
  setStatus('loading', 'Загрузка индекса…');

  try {
    index = await loadSearchIndex(baseUrl);
    renderFilters();
    setStatus('ready', '');

    const initial = readQueryParam();
    if (initial) {
      input.value = initial;
    }
    applySearch({updateUrl: false});
  } catch (error) {
    setStatus('error', error instanceof Error ? error.message : 'Ошибка загрузки индекса');
  }
}

form.addEventListener('submit', (event) => {
  event.preventDefault();
  applySearch();
});

input.addEventListener('input', () => {
  window.clearTimeout(/** @type {any} */ (input)._debounce);
  input._debounce = window.setTimeout(() => applySearch(), 180);
});

filtersEl?.addEventListener('click', (event) => {
  const target = event.target;
  if (!(target instanceof Element)) {
    return;
  }
  const btn = target.closest('[data-source]');
  if (!(btn instanceof HTMLButtonElement) || !(filtersEl instanceof HTMLElement)) {
    return;
  }

  const source = btn.dataset.source;
  if (!source) {
    return;
  }

  for (const chip of filtersEl.querySelectorAll('.search-filter')) {
    chip.classList.remove('is-active');
  }
  btn.classList.add('is-active');

  activeSources = source === 'all' ? new Set() : new Set([source]);
  applySearch({updateUrl: false});
});

document.addEventListener('keydown', (event) => {
  if (event.key === '/' && document.activeElement !== input) {
    event.preventDefault();
    input.focus();
    input.select();
  }
});

boot();
