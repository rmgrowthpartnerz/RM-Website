// @ts-check
import { defineConfig } from 'astro/config';
import vercel from '@astrojs/vercel';
import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';

// Public marketing pages are prerendered (static, minimal JS).
// The private /portal application and /api endpoints opt out with
// `export const prerender = false` and run as Vercel serverless functions.
export default defineConfig({
  site: 'https://rmgrowthpartners.com',
  trailingSlash: 'never',
  build: { format: 'file' },
  adapter: vercel({
    imageService: false,
  }),
  integrations: [
    react(),
    sitemap({
      // The private portal, API routes and post-conversion pages are never listed.
      filter: (page) => !/\/(portal|api|thank-you)(\/|$)/.test(new URL(page).pathname),
    }),
  ],
  vite: {
    plugins: [tailwindcss()],
  },
  security: {
    checkOrigin: true,
  },
});
