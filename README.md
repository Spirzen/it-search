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

Результат: `public/universe-search-index.json` (в git не коммитится, генерируется при сборке).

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
```

```bash
cd it-search

# один раз — индекс KB (если ещё нет doc-search-index.json)
cd ../it-knowledge-base && npm run docs:search-index && cd ../it-search

npm install
npm run dev
# → http://localhost:4335
```

Переменные:

| Переменная | Назначение |
|------------|------------|
| `UNIVERSE_ROOT` | Путь к папке с соседними репо (по умолчанию родитель `it-search`) |
| `IT_SEARCH_SITE` | Canonical URL (`https://search.spirzen.ru`) |
| `IT_SEARCH_BASE` | Base path (`/`) |

## Скрипты

```bash
npm run search:index   # только universe-search-index.json
npm run build          # index + astro build → dist/
npm run preview        # локальный просмотр dist/
```

## Деплой

GitHub Actions (`.github/workflows/deploy.yml`):

1. Checkout `it-search` и все source-репозитории в один workspace
2. `npm run docs:search-index` в it-knowledge-base
3. `npm run build` в it-search с `UNIVERSE_ROOT=$GITHUB_WORKSPACE`
4. GitHub Pages → **search.spirzen.ru** (`public/CNAME`)

## URL-параметры

- `?q=dns` — начальный запрос (можно шарить ссылку)

## Дальнейшие шаги

- Публикация `/.well-known/search-chunk.json` из каждого репо (сборка без checkout всех репозиториев)
- Ссылка «Искать везде» в navbar spirzen.ru / code / play
- Подключение itu-mobile-app к `universe-search-index.json`
