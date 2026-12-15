// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// §2: static output, sitemap integration. No other integrations without a DECISIONS.md entry.
export default defineConfig({
  site: 'https://ialabsofficial.org',
  output: 'static',
  integrations: [sitemap()],
});
