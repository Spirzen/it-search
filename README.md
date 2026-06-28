# it-search

Поиск по экосистеме [«Вселенная IT»](https://spirzen.ru) — **search.spirzen.ru**.

Статический портал на Astro 5: при сборке скрипт агрегирует компактные метаданные из соседних репозиториев, клиентский поиск выполняется в браузере (без Algolia и backend).

## Источники индекса

| Источник | Репозиторий | Что индексируется |
|----------|-------------|-------------------|
| `kb` | it-knowledge-base | `static/doc-search-index.json` |
| `code` | it-code-examples | `examples/**/meta.json` |
| `play` | it-play | `plays/**/meta.json` |
| `terms` | it-terms | `content/glossary/**/*.md` |
| `lab` | it-lab | `content/lab/**/*.md` |
| `tools` | it-tools | `content/tools/**/*.md` |
| `games` | it-games | `content/games/**/*.md` |

Результат сборки: `public/universe-search-index.json` (генерируется, в git не коммитится).

**Снимок для автономного деплоя:** `data/bundled/universe-search-index.json` — закоммиченный индекс (~5.5 MiB). Если соседние репозитории недоступны, сборка подставляет этот файл. При полной локальной сборке снимок обновляется автоматически.

## Локальная разработка

Ожидается layout как в `ITUniverse/`:

```
ITUniverse/
  it-search/
  it-knowledge-base/
  it-code-examples/
  it-play/
  it-terms/
  it-lab/
  it-tools/
  it-games/
```

```bash
cd it-search

# один раз — индекс KB (если ещё нет doc-search-index.json)
cd ../it-knowledge-base && npm run docs:search-index && cd ../it-search

npm install
npm run dev
# → http://localhost:4335
```

Без соседних репозиториев `npm run dev` тоже работает — подставится bundled-снимок.

Переменные:

| Переменная | Назначение |
|------------|------------|
| `UNIVERSE_ROOT` | Путь к папке с соседними репо (по умолчанию родитель `it-search`) |
| `IT_SEARCH_SITE` | Canonical URL (`https://search.spirzen.ru`) |
| `IT_SEARCH_BASE` | Base path (`/`) |

## Скрипты

```bash
npm run search:index    # universe-search-index.json (+ обновление bundled при полной сборке)
npm run search:rebundle # то же — пересобрать снимок из всех соседних репо
npm run build           # index + astro build → dist/
npm run preview         # локальный просмотр dist/
```

Обновить закоммиченный снимок после изменений в экосистеме:

```bash
# из ITUniverse/ с полным набором репозиториев
cd it-knowledge-base && npm run docs:search-index && cd ../it-search
npm run search:rebundle
git add data/bundled/universe-search-index.json
```

## Деплой

GitHub Actions (`.github/workflows/deploy.yml`):

1. Checkout `it-search` (достаточно bundled-снимка) **или** все source-репозитории для свежего индекса
2. При полном checkout: `npm run docs:search-index` в it-knowledge-base
3. `npm run build` в it-search
4. GitHub Pages → **search.spirzen.ru** (`public/CNAME`)

## URL-параметры

- `?q=dns` — начальный запрос (можно шарить ссылку)

## Дальнейшие шаги

- Синонимы в поле `k` (WoW → Warcraft)
- Ссылка «Искать везде» в navbar spirzen.ru / code / play
- Подключение itu-mobile-app к `universe-search-index.json`
