<script lang="ts">
  // En fjendes egenskaber som små mærker: "Armor 12", "Swift" og "Regen 3%/s". Forklaringen ligger i title.
  // `plain` er mærkerne som let, farvet tekst uden rammer, adskilt af prikker (zonens ark på Zones, siden version 74).
  import type { EnemyStats } from '../core/index';
  import { enemyTags } from './labels';

  let { enemy, plain = false }: { enemy: EnemyStats; plain?: boolean } = $props();
  const tags = $derived(enemyTags(enemy));
</script>

{#if tags.length}
  <span class="tags" class:plain>
    {#each tags as t (t.id)}<span class="tag" title={t.hint}>{t.text}</span>{/each}
  </span>
{/if}

<style>
  .tags { display: inline-flex; flex-wrap: wrap; gap: 4px; }
  .tag { font: 700 9px var(--f-mono); letter-spacing: .06em; text-transform: uppercase; color: var(--enemy); border: 1px solid currentColor; border-radius: 5px; padding: 1px 5px; white-space: nowrap; }
  .plain { gap: 0; }
  .plain .tag { border: 0; padding: 0; border-radius: 0; opacity: .9; }
  .plain .tag + .tag::before { content: '·'; margin: 0 5px; opacity: .6; }
</style>
