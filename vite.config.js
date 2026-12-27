import { defineConfig } from 'vite';

// Hasil build berupa skrip biasa (bukan modul) supaya dist/index.html tetap bisa dibuka langsung dari file.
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
  // PORT harus sama dengan yang dipakai server.js (bawaan 3000).
  server: { proxy: { '/api': `http://localhost:${process.env.PORT || 3000}` } },
  build: {
    assetsInlineLimit: () => true, // gambar dan font ditanam: file:// tidak bisa memuatnya lewat XHR
    modulePreload: false,
    chunkSizeWarningLimit: 8000,
    rolldownOptions: { output: { format: 'iife' } },
  },
});
