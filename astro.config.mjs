import {defineConfig} from 'astro/config';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import ituSitemap from './src/integrations/sitemap.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/** Прод: IT_SEARCH_SITE=https://search.spirzen.ru, IT_SEARCH_BASE=/ */
const site = process.env.IT_SEARCH_SITE ?? 'http://localhost:4335';
const base = process.env.IT_SEARCH_BASE ?? '/';

export default defineConfig({
  site,
  base,
  output: 'static',
  trailingSlash: 'never',
  integrations: [ituSitemap({ excludeRoot: false })],
  vite: {
    resolve: {
      alias: {
        '@': path.resolve(__dirname, 'src'),
      },
    },
  },
});
