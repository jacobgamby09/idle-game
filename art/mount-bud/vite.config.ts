// Bygger mount-buddet til én selvstændig fil, der kan lægges op som artifact:
//   npx vite build --config art/mount-bud/vite.config.ts
// Filen havner i dist-bud/mount-bud.html (mappen er ikke med i git).
import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

export default defineConfig({
  root: 'art',
  plugins: [viteSingleFile()],
  build: { outDir: '../dist-bud', emptyOutDir: true, rollupOptions: { input: 'art/mount-bud.html' } },
});
