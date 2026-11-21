// Bygger QoL-skitsen til én selvstændig fil, der kan lægges op som artifact:
//   npx vite build --config art/qol-bud/vite.config.ts
// Filen havner i dist-bud/qol-bud.html (mappen er ikke med i git).
import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { viteSingleFile } from 'vite-plugin-singlefile';

export default defineConfig({
  root: 'art',
  plugins: [svelte(), viteSingleFile()],
  build: { outDir: '../dist-bud', emptyOutDir: false, rollupOptions: { input: 'art/qol-bud.html' } },
});
