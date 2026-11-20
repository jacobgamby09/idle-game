// Bygger bounty-buddet til én selvstændig fil, der kan lægges op som artifact:
//   npx vite build --config art/bounty-bud/vite.config.ts
// Filen havner i dist-bud/bounty-bud.html (mappen er ikke med i git).
// Svelte-pluginet er med, fordi banen (src/ui/battle/lane.ts) bruger signals.svelte.ts.
import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { viteSingleFile } from 'vite-plugin-singlefile';

export default defineConfig({
  root: 'art',
  plugins: [svelte(), viteSingleFile()],
  build: { outDir: '../dist-bud', emptyOutDir: false, rollupOptions: { input: 'art/bounty-bud.html' } },
});
