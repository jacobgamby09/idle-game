import { defineConfig } from 'vitest/config';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { viteSingleFile } from 'vite-plugin-singlefile';

// Build giver én selvstændig dist/index.html, så spillet kan lægges op som artifact.
export default defineConfig({
  plugins: [svelte(), viteSingleFile()],
  test: {
    include: ['src/**/*.test.ts'],
    environment: 'node',
  },
});
