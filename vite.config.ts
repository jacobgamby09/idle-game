import { defineConfig } from 'vitest/config';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { viteSingleFile } from 'vite-plugin-singlefile';

// Build giver én selvstændig dist/index.html, så spillet kan lægges op som artifact.
// `base: './'` gør stierne til ikon og manifest relative, så samme build virker på GitHub Pages (https://jacobgamby09.github.io/idle-game/),
// som artifact og åbnet direkte fra disken. Selve spillet (kode, stil og billeder) ligger inde i index.html.
export default defineConfig({
  base: './',
  plugins: [svelte(), viteSingleFile()],
  test: {
    include: ['src/**/*.test.ts'],
    environment: 'node',
  },
});
