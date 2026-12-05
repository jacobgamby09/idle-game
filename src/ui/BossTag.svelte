<script lang="ts">
  // BOSS-mærket (version 89): ét ens mærke på alle fjender, hvor Boss Damage virker: Atlas' Landmarks (bosser og vogtere), Dungeons' bosser og Mine Bosserne.
  // Et tryk forklarer det. I banen står det samme ord over fjenden (battle/lane.ts).
  // Version 90: teksten står snorlige i midten af boksen. Bogstavafstanden lægger luft efter det sidste bogstav, så den er lagt til foran også
  // (padding-left), og højden er fast med teksten centreret, så store bogstaver ikke hænger højt i boksen.
  import { showHint } from './hint.svelte';
  import { BOSS_HINT } from './labels';

  /** Teksten i mærket: "Boss", og "Mine Boss" i minen. */
  let { label = 'Boss' }: { label?: string } = $props();
</script>

<button type="button" class="bosstag" onclick={e => { e.stopPropagation(); showHint(e, label, BOSS_HINT); }} aria-label="{label}. Boss Damage works here"><span>{label}</span></button>

<style>
  .bosstag { flex: none; display: inline-flex; align-items: center; justify-content: center; box-sizing: border-box; height: 18px; padding: 0 6px 0 calc(6px + .12em);
    font: 700 9px/1 var(--f-mono); letter-spacing: .12em; text-transform: uppercase; color: var(--enemy); background: color-mix(in srgb, var(--enemy) 14%, transparent);
    border: 1.5px solid var(--enemy); border-radius: 5px; cursor: pointer; white-space: nowrap; }
  .bosstag span { display: block; line-height: 1; }
</style>
