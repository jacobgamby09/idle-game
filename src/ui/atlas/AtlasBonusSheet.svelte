<script lang="ts">
  // Atlas Bonuses (version 85): et ark nedefra med summen af alle talenter fra de erobrede noder, lagt sammen pr. slags og delt i tre grupper.
  // Det åbnes fra tælleren "8/71" øverst på Atlas (ui.atlasBonuses), som arket Total Card Bonuses på Cards. Et tryk på en linje forklarer, hvad tallet gør.
  import { ATLAS_NODES, atlasConquered, atlasSteps, fxList, talentFx, type CardStat } from '../../core/index';
  import AtlasPanel from './AtlasPanel.svelte';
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
</script>

<AtlasPanel title="atlas-bonus-title" {close}>
  <header>
    <h2 id="atlas-bonus-title">Atlas Bonuses</h2>
    <div class="summary">
      <span><i>{done}</i>/{ATLAS_NODES.length} nodes</span>
      <span><i>{steps.bought}</i>/{steps.open} upgrades</span>
    </div>
    <div class="progress" aria-hidden="true"><i style:width="{100 * done / ATLAS_NODES.length}%"></i></div>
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
</AtlasPanel>

<style>
  header { padding-right: 32px; }
  h2 { margin: 0; font: 600 26px/1.1 var(--f-title); color: var(--ink); letter-spacing: -.02em; text-transform: none; }
  .summary { display: flex; flex-wrap: wrap; gap: 5px 16px; margin: 6px 0; font: 600 13px var(--f-ui); color: var(--muted); font-variant-numeric: tabular-nums; }
  .summary i { font-style: normal; font-weight: 700; color: var(--teal); }
  .summary span + span i { color: var(--gold); }
  .progress { background: #394562; height: 4px; border-radius: 2px; margin-right: -32px; }
  .progress i { display: block; height: 100%; background: var(--teal); border-radius: inherit; }
  .sec { --c: var(--teal); }
  .sec.loot { --c: var(--gold); }
  .sec.mine { --c: var(--key); }
  h3 { margin: 0 0 3px; display: flex; align-items: center; gap: 9px; font: 700 11px var(--f-ui); letter-spacing: .13em; text-transform: uppercase; color: var(--c); }
  h3::after { content: ''; height: 1px; background: var(--edge); flex: 1; }
  ul { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0 12px; }
  li button { width: 100%; min-height: 36px; text-align: left; padding: 6px 0; border: 0; background: none; cursor: pointer; font: 600 13px var(--f-ui); color: var(--ink); font-variant-numeric: tabular-nums;
    text-decoration: underline dotted color-mix(in srgb, var(--c) 45%, transparent); text-underline-offset: 3px; }
  p { margin: 0; font-size: 13px; color: var(--muted); }
  .tip { font-size: 12px; text-align: center; }
</style>
