// npm exec -- vite build --config art/stjerneatlas/vite.config.ts
// Selvstændig prøve med testdata. Hold den adskilt fra spillets dist/index.html.
import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { viteSingleFile } from 'vite-plugin-singlefile';

export default defineConfig({
  root: 'art',
  plugins: [svelte(), viteSingleFile()],
  build: { outDir: '../dist-bud', emptyOutDir: false, rollupOptions: { input: 'art/stjerneatlas.html' } },
});
