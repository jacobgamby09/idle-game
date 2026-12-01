<script lang="ts">
  // Mining (Permanent, Core Loop 2.0): en helt sendes i minen i stedet for i en zone og hakker på årer med kontoens Mining-tal.
  // Øverst Ore og kontoens tal. Derunder en vælger for dybde, og den valgte dybde: scenen, åren, hvem der står hvor (Send og Recall),
  // og dybdens Mine Boss med sit krav og Challenge. Nederst de ni opgraderinger, der koster Ore (dem for Gold står i shoppen).
  // Skærmen har ingen forklarende tekst (Jacobs ønske 23. nov. 2026): reglerne står i wikien.
  import {
    DEPTHS, LOOP2, MINE, MINE_UPS, ORES, RUNS, accountOpen, totalHeroLevels, buyMineUp, canBuyMineUp, canChallengeMineBoss, canMine, challengeMineBoss, depthOpen, fmt, isChestEnemy, isMountEnemy, leaveMine,
    mineBossClear, mineBossDef, mineBossStatus, mineCrit, mineDamage, mineSpeed, mineUpCost, mineUpMaxed, mobDef, oreYield, richChance, sendToMine, totalAscensions, veinHp, zoneDef,
    type Hero, type MineUpDef,
  } from '../core/index';
  import EnemyTags from './EnemyTags.svelte';
  import { game, save, ui } from './game.svelte';
  import Icon from './Icon.svelte';
  import { veinLook } from './art/hd';
  import { MINE_UP_DESC, ORE_COLOR, mineUpValue } from './labels';
  import { pulse } from './pulse';
  import SpriteIcon from './SpriteIcon.svelte';
  import { toast } from './toasts.svelte';
  import SceneStrip from './zones/SceneStrip.svelte';

  // Skærmen åbner på en dybde, der er åben.
  $effect(() => { if (!depthOpen(game, ui.depth)) ui.depth = game.mine.depth; });
  const d = $derived(DEPTHS[Math.max(1, Math.min(DEPTHS.length, ui.depth)) - 1]!);
  const status = $derived(mineBossStatus(game, d.depth));
  const veins = $derived(game.mine.veins[d.depth - 1] ?? 0);
  const fighter = $derived(game.heroes.find(h => h.fight.mode === 'mine' && h.fight.boss === d.boss.id));
  const crit = $derived(mineCrit(game));
  const total = $derived(totalAscensions(game));

  /** Hvor en helt er lige nu, i få ord. */
  function where(h: Hero): string {
    const f = h.fight;
    if (f.mode === 'mine') return f.boss ? mineBossDef(f.boss).name : `Mining ${DEPTHS[Math.max(1, h.mine) - 1]!.name}`;
    if (f.mode === 'boss') return 'Boss attempt';
    if (f.mode === 'dungeon') return 'In a Dungeon';
    const m = mobDef(h.target);
    return `${zoneDef(m.zone).name} · ${m.name}`;
  }
  /** Hvorfor helten ikke kan sendes i minen lige nu, eller null. */
  function blocked(h: Hero): string | null {
    const f = h.fight;
    if (f.mode === 'mine') return f.boss ? `${h.name} is fighting a Mine Boss.` : null;
    if (f.mode === 'boss') return `${h.name} is in a boss attempt.`;
    if (f.mode === 'dungeon') return `${h.name} is in a Dungeon.`;
    if (f.phase === 'dead') return `${h.name} is down and will be back in a moment.`;
    const special = f.enemy && (isMountEnemy(f.enemy.id) || isChestEnemy(f.enemy.id)) ? f.enemy.id : f.next;
    if (special && isMountEnemy(special)) return 'A mount is in the lane. Catch it first.';
    if (special && isChestEnemy(special)) return 'A chest is in the lane. Open it first.';
    return null;
  }
  function send(h: Hero) {
    if (sendToMine(game, h, d.depth)) save();
  }
  function recall(h: Hero) {
    if (leaveMine(game, h)) save();
  }

  /** Den helt, der står bedst mod dybdens boss: mest liv tilbage efter skønnet. */
  const champion = $derived.by(() => {
    const ready = game.heroes.filter(h => canChallengeMineBoss(game, h, d.depth));
    if (!ready.length) return null;
    return ready.map(h => ({ h, left: mineBossClear(game, h, d.depth).left })).sort((a, b) => b.left - a.left)[0]!;
  });
  function challenge() {
    const h = champion?.h;
    if (h && challengeMineBoss(game, h, d.depth)) { save(); toast(`<b>${h.name}</b> challenges ${d.boss.name}`); }
  }

  const oreUps = MINE_UPS.filter(u => u.pay === 'ore');
  function buy(u: MineUpDef, card: HTMLElement | null) {
    if (!buyMineUp(game, u.id)) return;
    save();
    pulse(card, 'buy', [{ transform: 'scale(1.025)' }, { transform: 'scale(1)' }], { duration: 260, easing: 'ease-out' });
  }
</script>

<div class="view-in">
  <div class="shead"><h1>Mining</h1><span class="sub">Permanent</span></div>

  <!-- Ore på lager. En Ore fra en dybde, der ikke er åben, er en lås. -->
  <div class="ores">
    {#each ORES as o, i (o.id)}
      {#if i < game.mine.depth}
        <div class="ore" style="--ore:{ORE_COLOR[i]}"><SpriteIcon id={veinLook(i + 1)} scale={1.2} /><span><small>{o.name}</small><b>{fmt(game.mine.ores[i] ?? 0)}</b></span></div>
      {:else}
        <div class="ore locked" role="img" aria-label="{o.name}: locked"><Icon name="lock" size={16} /><span><small>{o.name}</small><b>—</b></span></div>
      {/if}
    {/each}
  </div>

  <!-- Kontoens Mining-tal: de er de samme, uanset hvilken helt der hakker. -->
  <div class="stats">
    <div class="st"><small>Damage</small><b>{fmt(mineDamage(game))}</b></div>
    <div class="st"><small>Speed</small><b>{mineSpeed(game).toFixed(2)}/s</b></div>
    <div class="st"><small>Ore</small><b>×{oreYield(game).toFixed(1)}</b></div>
    <div class="st"><small>Rich Vein</small><b>{Math.round(richChance(game) * 100)}%</b></div>
  </div>
  {#if total > 0 || crit.chance > 0}
    <div class="more">
      {#if RUNS.on}
        {#if accountOpen(game)}<span>Total Hero Levels <b>{totalHeroLevels(game)}</b> · Damage <b>+{Math.round(totalHeroLevels(game) * RUNS.thl.mining * 100)}%</b></span>{/if}
      {:else if total > 0}<span>Total Ascensions <b>{total}</b> · Damage <b>+{Math.round(total * LOOP2.ta.mining * 100)}%</b></span>{/if}
      {#if crit.chance > 0}<span>Crit <b>{Math.round(crit.chance * 100)}%</b> ×<b>{crit.mult.toFixed(1)}</b></span>{/if}
    </div>
  {/if}

  <div class="pick" role="group" aria-label="Choose depth">
    {#each DEPTHS as x (x.depth)}
      {#if depthOpen(game, x.depth)}
        <button type="button" class="dp" aria-pressed={ui.depth === x.depth} style="--ore:{ORE_COLOR[x.depth - 1]}" onclick={() => (ui.depth = x.depth)}>
          <b>{x.name}</b>
          <span>{mineBossStatus(game, x.depth) === 'defeated' ? 'Cleared' : `${fmt(game.mine.veins[x.depth - 1] ?? 0)} veins`}</span>
        </button>
      {:else}
        <div class="dp locked" role="img" aria-label="Locked. Defeat {DEPTHS[x.depth - 2]!.boss.name}.">
          <b><Icon name="lock" size={12} /> {x.name}</b>
          <span>{DEPTHS[x.depth - 2]!.boss.name}</span>
        </div>
      {/if}
    {/each}
  </div>

  <section class="card dn" aria-label="{d.name} depth" style="--ore:{ORE_COLOR[d.depth - 1]}">
    <div class="scene"><SceneStrip zone="mine" h={36} /></div>
    <div class="dnh">
      <div><small>Depth {d.depth}</small><b>{d.name}</b></div>
      <span class="runs">{fmt(veins)} veins mined</span>
    </div>

    <div class="foe">
      <span class="figs" aria-hidden="true"><SpriteIcon id={veinLook(d.depth)} scale={2} /></span>
      <b>{d.name} vein<small>{fmt(veinHp(d.depth))} Health</small></b>
      <span class="swings">{Math.ceil(veinHp(d.depth) / mineDamage(game))} swings</span>
    </div>

    <!-- Hvem står hvor: en helt sendes herned eller kaldes tilbage til sin mob. -->
    <ul class="crew">
      {#each game.heroes as h (h.id)}
        {@const here = h.fight.mode === 'mine' && !h.fight.boss && h.mine === d.depth}
        {@const stop = blocked(h)}
        <li>
          <span class="who"><b>{h.name}</b><span>{where(h)}</span></span>
          {#if here}
            <button type="button" class="btn sm" onclick={() => recall(h)}>Recall</button>
          {:else}
            <button type="button" class="btn sm primary" disabled={!canMine(game, h, d.depth)} onclick={() => send(h)}>{h.fight.mode === 'mine' && !h.fight.boss ? 'Move here' : 'Send'}</button>
          {/if}
          {#if stop && !here}<p class="sub">{stop}</p>{/if}
        </li>
      {/each}
    </ul>

    <!-- Dybdens Mine Boss: først barrikaden (hakken), så bossen selv (sværdet). -->
    <div class="boss">
      <div class="brow">
        <span class="name"><SpriteIcon id={d.boss.id} scale={2} /> {d.boss.name}</span>
        {#if status === 'defeated'}<span class="chip ok">Defeated</span>{:else}<span class="chip boss">Mine Boss</span>{/if}
      </div>
      {#if status !== 'defeated'}
        <div class="btags">
          <span class="wall">Barricade · {MINE.wall.veins} veins</span>
          <EnemyTags enemy={d.boss} />
        </div>
        <div class="req">
          <span class="rname">Mine {d.name} veins</span>
          <span class="rnum">{fmt(Math.min(veins, d.veins))}/{fmt(d.veins)}</span>
          <div class="meter" class:done={veins >= d.veins}><i style="width:{Math.min(100, (veins / d.veins) * 100)}%"></i></div>
        </div>
        {#if fighter}
          <p class="sub">{fighter.name} is fighting {d.boss.name}.</p>
        {:else}
          <button type="button" class="btn primary block" disabled={!champion} onclick={challenge}>Challenge{champion ? ` with ${champion.h.name}` : ''}</button>
        {/if}
      {/if}
    </div>
  </section>

  <div class="sec"><h2>Upgrades</h2></div>
  {#each oreUps as u (u.id)}
    {@const n = game.mine.up[u.id] ?? 0}
    {@const maxed = mineUpMaxed(game, u.id)}
    {@const cost = mineUpCost(game, u.id)}
    {@const can = canBuyMineUp(game, u.id)}
    {@const shut = !maxed && cost.ore >= game.mine.depth}
    <section class="card up" class:can class:maxed>
      <span class="ic"><Icon name="pick" size={22} /></span>
      <div class="body">
        <div class="top"><b>{u.name}</b><span class="lv">{n}/{u.max}</span></div>
        <span class="desc">{MINE_UP_DESC[u.stat]}</span>
        <span class="val">{mineUpValue(u, n)}{#if !maxed}<span class="arrow">→</span><em>{mineUpValue(u, n + 1)}</em>{/if}</span>
      </div>
      {#if maxed}
        <span class="max">MAX</span>
      {:else if shut}
        <span class="need"><Icon name="lock" size={12} /> {ORES[cost.ore]!.name}</span>
      {:else}
        <button type="button" class="btn sm buy" class:primary={can} disabled={!can} style="--ore:{ORE_COLOR[cost.ore]}" aria-label="Buy {u.name} level {n + 1} for {fmt(cost.amount)} {ORES[cost.ore]!.name}"
          onclick={e => buy(u, (e.currentTarget as HTMLElement).closest('.up') as HTMLElement | null)}>
          <i class="pip"></i>{fmt(cost.amount)}
        </button>
      {/if}
    </section>
  {/each}
</div>

<style>
  small { display: block; font: 600 10px var(--f-mono); letter-spacing: .14em; text-transform: uppercase; color: var(--muted); }
  .ores { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; }
  .ore { display: flex; align-items: center; gap: 8px; min-width: 0; padding: 6px 8px; border: 1px solid var(--rule); border-radius: 10px; background: var(--surface); }
  .ore span { min-width: 0; }
  .ore b { font: 700 15px var(--f-mono); font-variant-numeric: tabular-nums; color: var(--ore); }
  .ore.locked { border-style: dashed; background: transparent; color: var(--muted); }
  .ore.locked b { color: var(--muted); }
  .stats { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px; }
  .st { background: var(--surface); border: 1px solid var(--rule); border-radius: 10px; padding: 7px 8px; min-width: 0; }
  .st small { letter-spacing: .06em; font-size: 9px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .st b { font: 700 14px var(--f-mono); font-variant-numeric: tabular-nums; }
  .more { display: flex; flex-wrap: wrap; gap: 4px 14px; font: 600 11px var(--f-mono); color: var(--muted); }
  .more b { color: var(--ink); }

  .pick { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; }
  .dp { display: flex; flex-direction: column; gap: 3px; align-items: flex-start; min-width: 0; padding: 8px 10px; border: 1.5px solid var(--rule); border-radius: 10px; background: var(--surface); color: var(--ink); text-align: left; cursor: pointer; }
  .dp b { font: 700 12px var(--f-mono); overflow-wrap: anywhere; display: inline-flex; align-items: center; gap: 5px; }
  .dp span { font: 600 11px var(--f-mono); color: var(--muted); font-variant-numeric: tabular-nums; }
  .dp[aria-pressed="true"] { border-color: var(--ore); background: var(--accent-soft); }
  .dp.locked { border-style: dashed; background: transparent; color: var(--muted); cursor: default; }

  .dn { padding: 12px; display: flex; flex-direction: column; gap: 12px; overflow: hidden; }
  .scene { position: relative; margin: -12px -12px 0; }
  .scene :global(canvas) { display: block; width: 100%; image-rendering: pixelated; }
  .dnh { display: flex; justify-content: space-between; align-items: flex-end; gap: 10px; }
  .dnh b { font: 700 17px var(--f-mono); font-stretch: 112.5%; color: var(--ore); }
  .runs { font: 600 11px var(--f-mono); color: var(--muted); font-variant-numeric: tabular-nums; white-space: nowrap; }
  .foe { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; align-items: center; gap: 10px; border-top: 1px solid var(--rule); padding-top: 10px; }
  .foe b { font: 700 13px var(--f-mono); }
  .foe b small { letter-spacing: .06em; margin-top: 2px; }
  .swings { font: 600 11px var(--f-mono); color: var(--muted); white-space: nowrap; }
  .figs { display: inline-flex; align-items: flex-end; }

  .crew { list-style: none; margin: 0; padding: 10px 0 0; border-top: 1px solid var(--rule); display: flex; flex-direction: column; gap: 8px; }
  .crew li { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; gap: 4px 10px; }
  .crew .sub { grid-column: 1 / -1; font-size: 12px; }
  .who { display: flex; flex-direction: column; min-width: 0; }
  .who b { font: 700 13px var(--f-mono); }
  .who span { font: 600 11px var(--f-mono); color: var(--muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .crew .btn { min-width: 84px; }

  .boss { border-top: 1px solid var(--rule); padding-top: 10px; display: flex; flex-direction: column; gap: 9px; }
  .brow { display: flex; justify-content: space-between; align-items: center; gap: 10px; }
  .name { display: inline-flex; align-items: center; gap: 8px; font: 700 14px var(--f-mono); min-width: 0; }
  .btags { display: flex; flex-wrap: wrap; gap: 4px; }
  .wall { font: 700 9px var(--f-mono); letter-spacing: .06em; text-transform: uppercase; color: var(--ore); border: 1px solid currentColor; border-radius: 5px; padding: 1px 5px; white-space: nowrap; }
  .req { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 4px 10px; align-items: baseline; }
  .rname { font-size: 13px; }
  .rnum { font: 600 11px var(--f-mono); color: var(--muted); font-variant-numeric: tabular-nums; }
  .req .meter { grid-column: 1 / -1; }
  .req .meter > i { background: var(--ore); }

  .sec { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; border-bottom: 1px solid var(--rule); padding-bottom: 6px; }
  .sec h2 { margin: 0; }
  .up { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; gap: 12px; align-items: center; padding: 10px 12px; border: 1px solid var(--rule); }
  .up.can { border: 1.5px solid var(--accent); }
  .ic { width: 42px; height: 42px; display: grid; place-items: center; border-radius: 10px; background: var(--bg); border: 1px solid var(--rule); color: var(--muted); }
  .maxed .ic { color: var(--hero); }
  .body { display: flex; flex-direction: column; gap: 1px; min-width: 0; }
  .top { display: flex; align-items: baseline; gap: 8px; flex-wrap: wrap; }
  .top b { font: 700 13px var(--f-mono); }
  .lv { font: 600 10px var(--f-mono); color: var(--muted); font-variant-numeric: tabular-nums; }
  .desc { font-size: 12px; color: var(--muted); }
  .val { font: 600 12px var(--f-mono); font-variant-numeric: tabular-nums; }
  .arrow { color: var(--muted); margin: 0 5px; }
  .val em { font-style: normal; color: var(--hero); }
  .buy { display: inline-flex; align-items: center; gap: 6px; min-width: 76px; justify-content: center; font: 700 12px var(--f-mono); font-variant-numeric: tabular-nums; }
  .buy:not(.primary) { border-color: var(--rule); color: var(--muted); opacity: 1; }
  .pip { width: 9px; height: 9px; border-radius: 2px; background: var(--ore); transform: rotate(45deg); flex: none; }
  .need { display: inline-flex; align-items: center; gap: 5px; font: 600 10px var(--f-mono); letter-spacing: .06em; text-transform: uppercase; color: var(--muted); white-space: nowrap; }
  .max { font: 700 10px var(--f-mono); letter-spacing: .1em; color: var(--hero); border: 1.5px solid currentColor; border-radius: 6px; padding: 3px 8px; }
</style>
