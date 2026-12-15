<script lang="ts">
  // Abilities (Permanent): Scrolls og level pr. ability er fælles for kontoen, og hver helt har sine egne slots.
  // Øverst vælges helt og slot. Derunder står alle abilities: Equip sætter en i det valgte slot, og Scrolls køber det næste level.
  // En ability virker kun, mens den sidder i et slot. De kan skiftes frit, bare ikke midt i et bossforsøg eller i dungeonen.
  // Helten har to opsæt (26. nov. 2026): ét til zoner og bosser og ét til The Spire og Dungeons, valgt i vælgeren over dens slots (ui.abilitySet).
  // Dungeon-opsættet følger det til zonerne, til spilleren ændrer det for sig (28. nov. 2026): fanen viser "Follows zones" eller "Own setup".
  import { untrack } from 'svelte';
  import { ATLAS, ATLAS_NODES, RUNS, BOSSES,
    ABILITIES, ABILITY, LOOP2, abilityGate, zdRing, abilityList, abilityMaxLevel, abilityCost, abilityEquipped, abilityLevel, abilitySlots, canUpgradeAbility, equipAbility, fmt, linkSets, setsLinked, slotWaiting, slotsOf, upgradeAbility,
    type AbilityDef, type AbilityId,
  } from '../core/index';
  import { game, save, ui } from './game.svelte';
  import AbilityGem from './AbilityGem.svelte';
  import HeroSwitch from './HeroSwitch.svelte';
  import Icon from './Icon.svelte';
  import { ABILITY_DESC, ABILITY_ICON, abilityShort, abilitySource, abilityText } from './labels';
  import { pulse } from './pulse';

  const hero = $derived(game.heroes[ui.hero] ?? game.heroes[0]!);
  const open = $derived(abilitySlots(hero, game));
  /** Midt i et bossforsøg eller i dungeonen kan helten ikke skifte. */
  const busy = $derived(hero.fight.mode !== 'farm');

  /** Det slot, Equip sætter en ability i. Det følger det første tomme, til spilleren selv vælger et. */
  let picked: number | null = $state(null);
  const set = $derived(ui.abilitySet);
  const slots = $derived(slotsOf(hero, set));
  const firstEmpty = $derived(slots.slice(0, open).findIndex(x => !x));
  const slot = $derived(picked !== null && picked < open ? picked : firstEmpty >= 0 ? firstEmpty : 0);
  $effect(() => {
    void ui.hero;
    void ui.abilitySet;
    picked = untrack(() => ui.abilitySlot);
    ui.abilitySlot = null;
  });

  const nameOf = (id: AbilityId) => ABILITIES.find(a => a.id === id)!.name;

  function equip(id: AbilityId) {
    if (!equipAbility(game, hero, slot, id, set)) return;
    picked = null;
    save();
  }
  /** Om dungeon-opsættet følger det til zonerne (de to er ens), og knappen, der lader det følge igen. */
  const linked = $derived(setsLinked(hero));
  function relink() {
    if (linkSets(game, hero)) { picked = null; save(); }
  }
  function clear(id: AbilityId) {
    const at = slots.indexOf(id);
    if (at >= 0 && equipAbility(game, hero, at, null, set)) { picked = at; save(); }
  }
  function buy(a: AbilityDef, card: HTMLElement | null) {
    if (!upgradeAbility(game, a.id)) return;
    save();
    pulse(card, 'buy', [{ transform: 'scale(1.025)', borderColor: 'var(--scroll)' }, { transform: 'scale(1)' }], { duration: 260, easing: 'ease-out' });
  }
</script>

<div class="view-in">
  <div class="shead"><h1>Abilities</h1><span class="bal"><Icon name="scroll" size={20} />{fmt(game.abilities.scrolls)} Scrolls</span></div>
  <HeroSwitch mark={h => slotWaiting(game, h)} />

  <section class="card slots" aria-label="{hero.name}'s ability slots">
    <div class="shd"><b>{hero.name}</b><span>{busy ? (hero.fight.mode === 'boss' ? 'In a boss fight' : hero.fight.mode === 'mine' ? 'In the mine' : hero.fight.delve ? 'In a Dungeon' : 'In the Spire') : 'Slots'}</span></div>
    <div class="seg" role="group" aria-label="Which setup to change">
      <button type="button" aria-pressed={set === 'zones'} onclick={() => (ui.abilitySet = 'zones')}>{ATLAS.on ? 'Atlas & Bosses' : 'Zones and bosses'}</button>
      <button type="button" aria-pressed={set === 'dungeon'} onclick={() => (ui.abilitySet = 'dungeon')}>{LOOP2.on ? 'Dungeons' : 'Spire and Dungeons'}</button>
    </div>
    {#if set === 'dungeon'}
      <div class="link">
        <span class:own={!linked}>{linked ? (ATLAS.on ? 'Follows Atlas' : 'Follows zones') : 'Own setup'}</span>
        {#if !linked}<button type="button" class="btn sm" disabled={busy} onclick={relink}>{ATLAS.on ? 'Follow Atlas again' : 'Follow zones again'}</button>{/if}
      </div>
    {/if}
    <div class="row">
      {#each ABILITY.slots as need, i (i)}
        {@const id = slots[i]}
        {#if i < open}
          <button type="button" class="slot" class:sel={slot === i} class:empty={!id} aria-pressed={slot === i}
            aria-label="Slot {i + 1}: {id ? nameOf(id) : 'empty'}" onclick={() => (picked = i)}>
            <span class="num">{i + 1}</span>
            {#if id}
              <AbilityGem {id} />
              <span class="nm">{nameOf(id)}</span>
            {:else}
              <span class="plus" aria-hidden="true">+</span>
              <span class="nm">Empty</span>
            {/if}
          </button>
        {:else}
          <!-- 20-mobs runs: zonernes bosser åbner slot 2 og 3 for alle helte. Før var det heltens ascensions. -->
          {@const gate = ATLAS.on ? ATLAS_NODES.filter(n => n.opens === 'slot')[i - 1]?.name ?? 'Atlas' : RUNS.on ? BOSSES[RUNS.slots[i - 1] ?? 0]!.name : `Ascension ${need}`}
          <div class="slot locked" role="img" aria-label="Slot {i + 1} opens at {gate}">
            <span class="num">{i + 1}</span>
            <Icon name="lock" size={20} />
            <span class="nm">{gate}</span>
          </div>
        {/if}
      {/each}
    </div>
  </section>

  <div class="sec"><h2>Ability library</h2></div>
  {#each abilityList() as a (a.id)}
    {@const lv = abilityLevel(game, a.id)}
    {@const cost = abilityCost(game, a.id)}
    {@const can = canUpgradeAbility(game, a.id)}
    {#if lv > 0}
      {@const on = abilityEquipped(game, hero, a.id, set)}
      {@const maxed = lv >= abilityMaxLevel()}
      <section class="card ab">
        <AbilityGem id={a.id} />
        <div class="body">
          <div class="top"><b>{a.name}</b><span class="lv">Lv {lv}/{abilityMaxLevel()}</span></div>
          <span class="desc">{ABILITY_DESC[a.id]}</span>
          <span class="val">
            {abilityText(a.id, lv, true)}
            {#if !maxed}<span class="nx"><span class="arrow">→</span><em>{abilityShort(a.id, lv + 1)}</em></span>{/if}
          </span>
        </div>
        <div class="acts">
          {#if on}
            <button type="button" class="btn sm eq is" disabled={busy} aria-label="{a.name} is equipped. Take it out" onclick={() => clear(a.id)}>Equipped</button>
          {:else}
            <button type="button" class="btn sm eq" disabled={busy} aria-label="Equip {a.name} in slot {slot + 1}" onclick={() => equip(a.id)}>Equip</button>
          {/if}
          {#if maxed}
            <span class="max">MAX</span>
          {:else}
            <button type="button" class="btn sm buy" class:primary={can} disabled={!can} aria-label="Upgrade {a.name} to level {lv + 1} for {cost} Scrolls"
              onclick={e => buy(a, (e.currentTarget as HTMLElement).closest('.ab') as HTMLElement | null)}>
              <Icon name="scroll" size={14} />{fmt(cost)}
            </button>
          {/if}
        </div>
      </section>
    {:else if Number.isFinite(cost)}
      <section class="card ab">
        <AbilityGem id={a.id} />
        <div class="body">
          <div class="top"><b>{a.name}</b></div>
          <span class="desc">{ABILITY_DESC[a.id]}</span>
          <span class="val">{abilityText(a.id, 1, true)}</span>
        </div>
        <div class="acts">
          <button type="button" class="btn sm buy" class:primary={can} disabled={!can} aria-label="Buy {a.name} for {cost} Scrolls"
            onclick={e => buy(a, (e.currentTarget as HTMLElement).closest('.ab') as HTMLElement | null)}>
            <Icon name="scroll" size={14} />{fmt(cost)}
          </button>
        </div>
      </section>
    {:else}
      <!-- En låst ability siger, hvor den kommer fra. På Atlas er det den Dungeon, der åbner den, og dens ring (version 89). -->
      {@const gate = abilityGate(a.id)}
      <div class="lockrow">
        <span class="lk"><Icon name="lock" size={16} /></span>
        <span class="lic"><Icon name={ABILITY_ICON[a.id]} size={20} /></span>
        <div class="lt"><b>{a.name}</b><small>{abilitySource(game, a.id)}</small></div>
        {#if gate}<span class="ring">Ring {zdRing(gate)}</span>{/if}
      </div>
    {/if}
  {/each}
</div>

<style>
  .link { display: flex; justify-content: space-between; align-items: center; gap: 10px; min-height: 28px; }
  .link span { font: 700 10px var(--f-ui); letter-spacing: .12em; text-transform: uppercase; color: var(--hero); }
  .link span.own { color: var(--scroll); }
  .slots {
    padding: 12px; display: flex; flex-direction: column; gap: 10px;
    background: linear-gradient(120deg,#1d2c50,#151d37 55%,#29213a);
    border-color: var(--rim); border-radius: 8px;
  }
  .shd { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; }
  .shd b { font: 600 23px/1 var(--f-title); color: #fff2d6; }
  .shd span { font: 700 11px var(--f-ui); color: var(--muted); }
  .row { display: grid; grid-template-columns: repeat(3,minmax(0,1fr)); gap: 5px; }
  .slot { position: relative; min-height: 87px; padding: 11px 2px 9px; border-radius: 6px; border: 1px solid transparent; background: none;
    display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 7px; cursor: pointer; min-width: 0; }
  .slot.sel { border-color: var(--gold); background: linear-gradient(#d7b16908,#f4c77821); }
  .slot.empty, .slot.locked { border-style: dashed; color: var(--muted); }
  .slot.locked { border-color: var(--edge); cursor: default; }
  .num { position: absolute; top: 4px; left: 6px; font-size: 10px; color: var(--muted); }
  .sel .num { color: var(--gold); }
  .plus { font: 600 24px/42px var(--f-ui); }
  .nm { font: 700 12px/1.2 var(--f-ui); text-align: center; }
  .sec { display: flex; gap: 12px; align-items: center; margin: 6px 0 0; }
  .sec::after { content: ''; height: 1px; flex: 1; background: linear-gradient(90deg, var(--rim), transparent); }
  .sec h2 { margin: 0; color: var(--gold); font: 700 11px/1.2 var(--f-ui); letter-spacing: 1.65px; text-transform: uppercase; }
  .bal { display: inline-flex; align-items: center; gap: 5px; font: 700 13px var(--f-ui); color: var(--gold); font-variant-numeric: tabular-nums; }
  .ab { display: grid; grid-template-columns: auto minmax(0,1fr) auto; gap: 10px; align-items: center; padding: 2px 0 13px; border: 0; border-bottom: 1px solid var(--edge); border-radius: 0; background: transparent; }
  .body { display: flex; flex-direction: column; gap: 3px; min-width: 0; }
  .top { display: flex; align-items: baseline; gap: 6px; flex-wrap: wrap; }
  .top b { font: 700 14px var(--f-ui); }
  .lv { font: 600 11px var(--f-ui); color: var(--muted); font-variant-numeric: tabular-nums; }
  .desc { font-size: 12px; color: var(--muted); }
  .val { font: 600 12px var(--f-ui); font-variant-numeric: tabular-nums; }
  .acts button { min-height: 36px; }
  @media (max-width: 365px) {
    .row { --gem-size: 34px; }
    .nm { font-size: 11px; }
    .ab { --gem-size: 35px; gap: 7px; }
  }
  .nx { white-space: nowrap; }
  .arrow { color: var(--muted); margin: 0 4px 0 0; }
  .val em { font-style: normal; color: var(--hero); }
  .acts { display: flex; flex-direction: column; gap: 6px; align-items: stretch; }
  .eq { min-width: 78px; font: 700 11px var(--f-ui); border-color: var(--rule); color: var(--ink); background: none; }
  .eq.is { border-color: var(--hero); color: var(--hero); }
  .eq:disabled { opacity: .5; }
  .buy { display: inline-flex; align-items: center; gap: 5px; min-width: 78px; justify-content: center; font: 700 12px var(--f-ui); font-variant-numeric: tabular-nums; }
  .buy.primary { background: var(--action); border-color: var(--gold); color: var(--on-accent); }
  .buy:not(.primary) { border-color: var(--rule); color: var(--muted); opacity: 1; }
  .max { font: 700 10px var(--f-ui); letter-spacing: .1em; color: var(--hero); border: 1.5px solid currentColor; border-radius: 6px; padding: 3px 8px; text-align: center; }
  .lockrow { border-bottom: 1px solid var(--edge); padding: 4px 0 12px; display: flex; align-items: center; gap: 10px; color: var(--muted); font-size: 13px; }
  .lockrow .lk, .lockrow .lic { flex: none; display: inline-grid; }
  .lockrow .lic { opacity: .6; }
  .lt { display: flex; flex-direction: column; gap: 2px; min-width: 0; flex: 1; }
  .lt b { font: 700 12px var(--f-ui); color: var(--ink); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  /* Dungeonens navn skal kunne læses helt ved 360 px ("Opens with Wyrm's Vault"), så linjen er UI-skrift og må brydes. */
  .lt small { font: 600 12px/1.25 var(--f-ui); color: var(--muted); }
  .ring { flex: none; font: 700 10px var(--f-ui); letter-spacing: .1em; text-transform: uppercase; color: var(--key); border: 1px solid color-mix(in srgb, var(--key) 55%, transparent); border-radius: 5px; padding: 2px 6px; white-space: nowrap; }
</style>
