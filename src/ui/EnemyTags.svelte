<script lang="ts">
  // En fjendes egenskaber som små mærker: "Armor 12", "Swift" og "Regen 3%/s". Forklaringen ligger i title.
  // `plain` er mærkerne som let, farvet tekst uden rammer, adskilt af prikker (zonens ark på Zones, siden version 74).
  // `tips` gør hvert mærke til en knap: et tryk viser, hvad egenskaben gør (version 85, se hint.svelte.ts).
  import type { EnemyStats } from '../core/index';
  import { showHint } from './hint.svelte';
  import { enemyTags } from './labels';

  let { enemy, plain = false, tips = false }: { enemy: EnemyStats; plain?: boolean; tips?: boolean } = $props();
  const tags = $derived(enemyTags(enemy));
</script>

{#if tags.length}
  <span class="tags" class:plain>
    {#each tags as t (t.id)}
      {#if tips}
        <button type="button" class="tag tip" aria-label="{t.text}. What does it do?" onclick={e => showHint(e, t.name, t.hint)}>{t.text}<i aria-hidden="true">?</i></button>
      {:else}
        <span class="tag" title={t.hint}>{t.text}</span>
      {/if}
    {/each}
  </span>
{/if}

<style>
  .tags { display: inline-flex; flex-wrap: wrap; gap: 4px; }
  .tag { font: 700 9px var(--f-mono); letter-spacing: .06em; text-transform: uppercase; color: var(--enemy); border: 1px solid currentColor; border-radius: 5px; padding: 1px 5px; white-space: nowrap; }
  .tip { display: inline-flex; align-items: center; gap: 4px; background: color-mix(in srgb, var(--enemy) 10%, transparent); cursor: pointer; padding: 2px 4px 2px 6px; line-height: 1.2; }
  .tip i { display: grid; place-items: center; width: 11px; height: 11px; border-radius: 50%; background: color-mix(in srgb, var(--enemy) 30%, transparent); font: 700 8px var(--f-mono); font-style: normal; letter-spacing: 0; }
  .plain { gap: 0; }
  .plain .tag:not(.tip) { border: 0; padding: 0; border-radius: 0; opacity: .9; }
  .plain .tag:not(.tip) + .tag::before { content: '·'; margin: 0 5px; opacity: .6; }
</style>
