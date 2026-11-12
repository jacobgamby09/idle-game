<script lang="ts">
  // En fjendes egenskaber som små mærker: "Armor 12", "Swift" og "Regen 3%/s". Forklaringen ligger i title.
  import type { EnemyStats } from '../core/index';
  import { enemyTags } from './labels';

  let { enemy }: { enemy: EnemyStats } = $props();
  const tags = $derived(enemyTags(enemy));
</script>

{#if tags.length}
  <span class="tags">
    {#each tags as t (t.id)}<span class="tag" title={t.hint}>{t.text}</span>{/each}
  </span>
{/if}

<style>
  .tags { display: inline-flex; flex-wrap: wrap; gap: 4px; }
  .tag { font: 700 9px var(--f-mono); letter-spacing: .06em; text-transform: uppercase; color: var(--enemy); border: 1px solid currentColor; border-radius: 5px; padding: 1px 5px; white-space: nowrap; }
</style>
