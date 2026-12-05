<script lang="ts">
  // "Roll 74%" (version 90, Jacobs ønske): kvaliteten af et fund (en Relic, en Keystone eller en Gem) står altid med ordet Roll foran, i perfektionens farve
  // (grå, blå, lilla, guld), så ingen læser tallet som XP eller level. Et tryk forklarer det. `plain` er til steder, hvor mærket står inde i en knap.
  import { showHint } from './hint.svelte';
  import { ROLL_HINT, gradeColor, rollPct } from './labels';

  let { q, plain = false }: { q: number; plain?: boolean } = $props();
  const text = $derived(`Roll ${rollPct(q)}`);
</script>

{#if plain}
  <span class="rolltag" style="--g:{gradeColor(q)}">{text}</span>
{:else}
  <button type="button" class="rolltag tap" style="--g:{gradeColor(q)}" onclick={e => showHint(e, text, ROLL_HINT)} aria-label="{text}. What is a roll?">{text}<i aria-hidden="true">?</i></button>
{/if}

<style>
  .rolltag { flex: none; display: inline-flex; align-items: center; gap: 4px; font: 700 11px/1 var(--f-mono); font-variant-numeric: tabular-nums; letter-spacing: 0; text-transform: none; color: var(--g); white-space: nowrap; }
  .tap { height: 20px; padding: 0 6px; border: 1px solid color-mix(in srgb, var(--g) 50%, transparent); border-radius: 6px; background: color-mix(in srgb, var(--g) 10%, transparent); cursor: pointer; }
  .tap i { font: 700 9px/1 var(--f-mono); font-style: normal; opacity: .7; }
</style>
