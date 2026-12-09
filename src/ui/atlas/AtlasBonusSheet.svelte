<script lang="ts">
  // Atlas Bonuses (version 85): et ark nedefra med summen af alle talenter fra de erobrede noder, lagt sammen pr. slags og delt i tre grupper.
  // Det åbnes fra pillen "8/71" øverst på Atlas (ui.atlasBonuses), som arket Total Card Bonuses på Cards. Et tryk på en linje forklarer, hvad tallet gør.
  import { ATLAS_NODES, atlasConquered, atlasSteps, fxList, talentFx, type CardStat } from '../../core/index';
  import { game, ui } from '../game.svelte';
  import { showHint } from '../hint.svelte';
  import { STAT_HINT, cardStatText, statTitle } from '../labels';

  const GROUPS: { id: string; name: string; stats: CardStat[] }[] = [
    { id: 'battle', name: 'Battle', stats: ['dmg', 'hp', 'aspd', 'armor', 'crit', 'critDmg', 'pierce', 'boss', 'ap', 'cdr', 'rest', 'shield', 'walk', 'respawn', 'fast'] },
    { id: 'loot', name: 'Gold & Loot', stats: ['gold', 'xp', 'spoils', 'keys', 'pack', 'ddrop', 'scrolls', 'scav', 'tempo', 'polish', 'freeRun'] },
    { id: 'mine', name: 'Mining', stats: ['ore', 'mdmg', 'swing', 'pcrit', 'dblOre', 'rich', 'geode', 'gemFind', 'gemFloor', 'wall', 'veinWalk', 'forgeOre', 'forgeGold'] },
  ];
  const all = $derived(fxList(talentFx(game)));
  const groups = $derived(GROUPS.map(g => ({ ...g, list: g.stats.map(k => all.find(f => f.stat === k)).filter((f): f is { stat: CardStat; value: number } => !!f) })).filter(g => g.list.length));
  const done = $derived(atlasConquered(game));
  const steps = $derived(atlasSteps(game));

  const close = () => { ui.atlasBonuses = false; };
  let first: HTMLElement | undefined = $state();
  $effect(() => { first?.focus(); });
</script>

<svelte:window onkeydown={e => { if (e.key === 'Escape') close(); }} />

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div class="scrim" onclick={e => { if (e.target === e.currentTarget) close(); }}>
  <div class="sheet" role="dialog" aria-modal="true" aria-labelledby="atlas-bonus-title">
    <span class="grip" aria-hidden="true"></span>
    <header>
      <div>
        <b id="atlas-bonus-title">Atlas Bonuses</b>
        <span class="sum"><i>{done}</i>/{ATLAS_NODES.length} nodes · <i class="g">{steps.bought}</i>/{steps.open} upgrades</span>
      </div>
      <button type="button" class="x" bind:this={first} onclick={close} aria-label="Close">
        <svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2 2l8 8M10 2l-8 8" /></svg>
      </button>
    </header>

    {#each groups as g (g.id)}
      <section class="sec {g.id}">
        <h3>{g.name}</h3>
        <ul>
          {#each g.list as f (f.stat)}
            <li><button type="button" onclick={e => showHint(e, statTitle(f.stat), STAT_HINT[f.stat])}>{cardStatText(f.stat, f.value)}</button></li>
          {/each}
        </ul>
      </section>
    {:else}
      <p>No talents yet. Conquer a node to earn its talent.</p>
    {/each}
    {#if groups.length}<p class="tip">Tap a bonus to see what it does.</p>{/if}
  </div>
</div>

<style>
  .scrim { position: absolute; inset: 0; padding-top: var(--safe-t); z-index: 36; display: flex; align-items: flex-end; background: rgba(8, 7, 18, .55); animation: fade .16s ease-out; }
  .sheet { width: 100%; max-height: 86%; overflow-y: auto; display: flex; flex-direction: column; gap: 9px; padding: 7px var(--gutter-r) calc(14px + var(--safe-b)) var(--gutter-l); background: var(--surface); border-top: 1.5px solid var(--ink); border-radius: 18px 18px 0 0; animation: rise .22s cubic-bezier(.2, .9, .3, 1); }
  @keyframes fade { from { opacity: 0; } }
  @keyframes rise { from { transform: translateY(60%); } }
  @media (prefers-reduced-motion: reduce) { .scrim, .sheet { animation: none; } }
  .grip { align-self: center; width: 40px; height: 4px; border-radius: 2px; background: var(--rule); }
  header { display: flex; justify-content: space-between; align-items: center; gap: 10px; }
  header div { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
  header b { font: 700 16px var(--f-mono); font-stretch: 112.5%; letter-spacing: .03em; }
  .sum { font: 600 11px var(--f-mono); color: var(--muted); font-variant-numeric: tabular-nums; }
  .sum i { font-style: normal; font-weight: 700; color: var(--hero); }
  .sum i.g { color: var(--gold); }
  .x { flex: none; width: 30px; height: 30px; display: grid; place-items: center; border-radius: 50%; border: 1px solid var(--rule); background: color-mix(in srgb, var(--bg) 60%, transparent); color: var(--ink); cursor: pointer; }
  .x svg { width: 11px; height: 11px; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; }

  /* Tre grupper med samme form: en overskrift i gruppens farve og tallene i to kolonner. Hver linje er en knap, der forklarer tallet. */
  .sec { --c: var(--hero); border: 1px solid var(--rule); border-radius: 12px; background: color-mix(in srgb, var(--bg) 45%, transparent); padding: 8px 8px 7px 12px; }
  .sec.battle { border-color: color-mix(in srgb, var(--hero) 40%, var(--rule)); }
  .sec.loot { --c: var(--gold); }
  .sec.mine { --c: var(--key); }
  h3 { margin: 0 0 4px; font: 700 10.5px var(--f-mono); letter-spacing: .12em; text-transform: uppercase; color: var(--c); }
  ul { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0 8px; }
  li button { width: 100%; text-align: left; padding: 5px 0; border: 0; background: none; cursor: pointer; font: 600 12.5px var(--f-ui); color: var(--c); font-variant-numeric: tabular-nums; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
    text-decoration: underline dotted color-mix(in srgb, var(--c) 45%, transparent); text-underline-offset: 3px; }
  p { margin: 0; font-size: 12px; color: var(--muted); }
  .tip { font-size: 11px; text-align: center; }
</style>
