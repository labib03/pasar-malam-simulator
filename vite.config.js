import { defineConfig } from 'vite';

// Hasil build berupa satu skrip biasa (bukan modul). Gambar tetap berkas terpisah: Cloudflare membatasi 25 MiB per berkas.
const classicScript = {
  name: 'classic-script',
  transformIndexHtml: {
    order: 'post',
    handler: (html, ctx) => (ctx.server ? html : html
      .replace(/\s*<!-- Hanya untuk file sumber[^>]*-->/, '')
      .replace(/\s*<script data-dev>[\s\S]*?<\/script>/, '')
      .replace(/<script type="module" crossorigin/g, '<script defer')
      .replace(/<link rel="stylesheet" crossorigin/g, '<link rel="stylesheet"')),
  },
};

export default defineConfig({
  base: './',
  plugins: [classicScript],
  // PORT harus sama dengan port `wrangler dev` (bawaan 8787).
  server: { proxy: { '/api': `http://localhost:${process.env.PORT || 8787}` } },
  build: {
    modulePreload: false,
    chunkSizeWarningLimit: 8000,
    rolldownOptions: { output: { format: 'iife' } },
  },
});
