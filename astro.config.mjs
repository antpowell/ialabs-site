// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// §2: static output, sitemap integration. No other integrations without a DECISIONS.md entry.
// UAT host: static checks and canonicals use ialabshtx.org until the cutover to
// ialabsofficial.org (WP account) — revert site + public/robots.txt + e2e host at cutover.
export default defineConfig({
  site: 'https://ialabshtx.org',
  output: 'static',
  integrations: [sitemap()],
});
