<script lang="ts">
  // Mining (Modes, Core Loop 2.0): en helt sendes i minen i stedet for i en zone og hakker på årer med kontoens Mining-tal.
  // Skærmen har to faner (Jacobs ønske, version 73: den var for lang og gentog sig selv på en telefon):
  //   Mine: de tre dybder som én række kort (åre, navn, Ore på lager og status), og den valgte dybde: scenen, åren, hvem der står hvor
  //         (Send og Recall) og dybdens Mine Boss med sit krav og Challenge. Det hele kan ses uden at scrolle.
  //   Upgrades: Ore på lager, kontoens fire Mining-tal, bonuslinjen og de ni opgraderinger, der koster Ore (dem for Gold står i shoppen).
  //         Hver række har Orens farve som kant og på prisen, så man kan se, hvilken Ore den koster.
  // Skærmen har ingen forklarende tekst (Jacobs ønske 23. nov. 2026): reglerne står i wikien.
  import {
    ATLAS, DEPTHS, LOOP2, MINE, MINE_UPS, ORES, RUNS, accountOpen, totalHeroLevels, buyMineUp, canBuyMineUp, canChallengeMineBoss, canMine, challengeMineBoss, depthOpen, fmt, isChestEnemy, isMountEnemy, leaveMine,
    mineBossClear, mineBossDef, mineBossStatus, mineCrit, mineDamage, mineSpeed, mineUpCost, mineUpMaxed, mobDef, oreYield, richChance, sendToMine, totalAscensions, veinHp, zoneDef,
    type Hero, type MineUpDef,
  } from '../core/index';
  import BossTag from './BossTag.svelte';
  import EnemyTags from './EnemyTags.svelte';
  import { game, save, ui } from './game.svelte';
  import Icon from './Icon.svelte';
  import { veinLook } from './art/hd';
  import { MINE_UP_DESC, ORE_COLOR, mineUpValue } from './labels';
  import { pulse } from './pulse';
  import SpriteIcon from './SpriteIcon.svelte';
  import { toast } from './toasts.svelte';
  import SceneStrip from './zones/SceneStrip.svelte';

  /** Fanen, der vises. Skærmen åbner altid på Mine. */
  let tab = $state<'mine' | 'upgrades'>('mine');

  // Skærmen åbner på en dybde, der er åben.
  $effect(() => { if (!depthOpen(game, ui.depth)) ui.depth = game.mine.depth; });
  const d = $derived(DEPTHS[Math.max(1, Math.min(DEPTHS.length, ui.depth)) - 1]!);
  const status = $derived(mineBossStatus(game, d.depth));
  const veins = $derived(game.mine.veins[d.depth - 1] ?? 0);
  const fighter = $derived(game.heroes.find(h => h.fight.mode === 'mine' && h.fight.boss === d.boss.id));
  const crit = $derived(mineCrit(game));
  const total = $derived(totalAscensions(game));

  /** Dybdens status på sit kort: klaret, bossen klar, eller hvor langt kravet til bossen er. */
  function depthStatus(depth: number): { text: string; kind: 'ok' | 'ready' | '' } {
    const st = mineBossStatus(game, depth), x = DEPTHS[depth - 1]!, n = game.mine.veins[depth - 1] ?? 0;
    if (st === 'defeated') return { text: 'Cleared', kind: 'ok' };
    if (st === 'ready') return { text: 'Boss ready', kind: 'ready' };
    return { text: `${fmt(Math.min(n, x.veins))}/${fmt(x.veins)} veins`, kind: '' };
  }

  /** Hvor en helt er lige nu, i få ord. */
  function where(h: Hero): string {
    const f = h.fight;
    if (f.mode === 'mine') return f.boss ? mineBossDef(f.boss).name : `Mining ${DEPTHS[Math.max(1, h.mine) - 1]!.name}`;
    if (f.mode === 'boss') return 'Boss attempt';
    if (f.mode === 'dungeon') return 'In a Dungeon';
    const m = mobDef(h.target);
    return `${ATLAS.on ? 'Atlas' : zoneDef(m.zone).name} · ${m.name}`;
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
  /** Opgraderinger, der er råd til lige nu: tallet på fanen Upgrades. */
  const buys = $derived(oreUps.filter(u => canBuyMineUp(game, u.id)).length);
  function buy(u: MineUpDef, row: HTMLElement | null) {
    if (!buyMineUp(game, u.id)) return;
    save();
    pulse(row, 'buy', [{ background: 'var(--accent-soft)' }, { background: 'transparent' }], { duration: 320, easing: 'ease-out' });
  }
</script>

<div class="view-in">
  <div class="shead"><h1>Mining</h1><span class="sub">Modes</span></div>

  <div class="seg" role="group" aria-label="Mining">
    <button type="button" aria-pressed={tab === 'mine'} onclick={() => (tab = 'mine')}>Mine</button>
    <button type="button" aria-pressed={tab === 'upgrades'} onclick={() => (tab = 'upgrades')}>
      Upgrades{#if buys > 0}<span class="n" aria-label="{buys} to buy">{buys}</span>{/if}
    </button>
  </div>

  {#if tab === 'mine'}
    <!-- De tre dybder: åre, navn, Ore på lager og status. Et tryk vælger dybden. En dybde, der ikke er åben, viser bossen, der åbner den. -->
    <div class="pick" role="group" aria-label="Choose depth">
      {#each DEPTHS as x (x.depth)}
        {#if depthOpen(game, x.depth)}
          {@const st = depthStatus(x.depth)}
          <button type="button" class="dp" aria-pressed={ui.depth === x.depth} style="--ore:{ORE_COLOR[x.depth - 1]}" onclick={() => (ui.depth = x.depth)}>
            <span class="dph"><SpriteIcon id={veinLook(x.depth)} scale={1.2} /><b>{x.name}</b></span>
            <span class="amt" aria-label="{fmt(game.mine.ores[x.depth - 1] ?? 0)} {ORES[x.depth - 1]!.name}">{fmt(game.mine.ores[x.depth - 1] ?? 0)}</span>
            <span class="stt {st.kind}">{st.text}</span>
          </button>
        {:else}
          <div class="dp locked" role="img" aria-label="{x.name}: locked. Defeat {DEPTHS[x.depth - 2]!.boss.name}.">
            <span class="dph"><Icon name="lock" size={14} /><b>{x.name}</b></span>
            <span class="amt">—</span>
            <span class="stt">{DEPTHS[x.depth - 2]!.boss.name}</span>
          </div>
        {/if}
      {/each}
    </div>

    <section class="card dn" aria-label="{d.name} depth" style="--ore:{ORE_COLOR[d.depth - 1]}">
      <div class="scene"><SceneStrip zone="mine" h={36} /></div>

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
          {#if status === 'defeated'}<span class="chip ok">Defeated</span>{:else}<BossTag />{/if}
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
  {:else}
    <!-- Ore på lager, så prisen herunder kan holdes op mod det, man har. -->
    <div class="wallet" aria-label="Ore in stock">
      {#each ORES as o, i (o.id)}
        {#if i < game.mine.depth}
          <span style="--ore:{ORE_COLOR[i]}"><i class="pip"></i>{o.name}<b>{fmt(game.mine.ores[i] ?? 0)}</b></span>
        {:else}
          <span class="off"><Icon name="lock" size={11} />{o.name}</span>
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
    {#if (RUNS.on ? accountOpen(game) : total > 0) || crit.chance > 0}
      <div class="more">
        {#if RUNS.on}
          {#if accountOpen(game)}<span>Total Hero Levels <b>{totalHeroLevels(game)}</b> · Damage <b>+{Math.round(totalHeroLevels(game) * RUNS.thl.mining * 100)}%</b></span>{/if}
        {:else if total > 0}<span>Total Ascensions <b>{total}</b> · Damage <b>+{Math.round(total * LOOP2.ta.mining * 100)}%</b></span>{/if}
        {#if crit.chance > 0}<span>Crit <b>{Math.round(crit.chance * 100)}%</b> ×<b>{crit.mult.toFixed(1)}</b></span>{/if}
      </div>
    {/if}

    <!-- De ni opgraderinger for Ore, som rækker i ét kort. Kanten til venstre og prisen har farven på den Ore, det næste level koster. -->
    <section class="card ups" aria-label="Ore upgrades">
      {#each oreUps as u (u.id)}
        {@const n = game.mine.up[u.id] ?? 0}
        {@const maxed = mineUpMaxed(game, u.id)}
        {@const cost = mineUpCost(game, u.id)}
        {@const can = canBuyMineUp(game, u.id)}
        {@const shut = !maxed && cost.ore >= game.mine.depth}
        <div class="up" class:maxed style="--ore:{maxed ? 'var(--hero)' : ORE_COLOR[cost.ore]}">
          <div class="body">
            <div class="top"><b>{u.name}</b><span class="lv">{n}/{u.max}</span></div>
            <div class="line">
              <span class="val">{mineUpValue(u, n)}{#if !maxed}<span class="arrow">→</span><em>{mineUpValue(u, n + 1)}</em>{/if}</span>
              <span class="desc">{MINE_UP_DESC[u.stat]}</span>
            </div>
          </div>
          {#if maxed}
            <span class="max">MAX</span>
          {:else if shut}
            <span class="need"><Icon name="lock" size={12} /><span>{ORES[cost.ore]!.name}</span></span>
          {:else}
            <button type="button" class="buy" class:can disabled={!can} aria-label="Buy {u.name} level {n + 1} for {fmt(cost.amount)} {ORES[cost.ore]!.name}"
              onclick={e => buy(u, (e.currentTarget as HTMLElement).closest('.up') as HTMLElement | null)}>
              <span class="amt"><i class="pip"></i>{fmt(cost.amount)}</span>
              <span class="ore">{ORES[cost.ore]!.name}</span>
            </button>
          {/if}
        </div>
      {/each}
    </section>
  {/if}
</div>

<style>
  small { display: block; font: 600 10px var(--f-mono); letter-spacing: .14em; text-transform: uppercase; color: var(--muted); }
  .pip { width: 8px; height: 8px; border-radius: 2px; background: var(--ore); transform: rotate(45deg); flex: none; }

  /* Fanerne: tallet på Upgrades er køb, der er råd til. */
  .seg button { display: inline-flex; align-items: center; justify-content: center; gap: 7px; }
  .n { min-width: 18px; height: 18px; padding: 0 5px; border-radius: 999px; background: var(--accent); color: var(--on-accent); font: 700 10px/18px var(--f-mono); text-align: center; }

  /* Dybderne: Ore på lager og status på samme kort. */
  .pick { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; }
  .dp { display: flex; flex-direction: column; gap: 2px; align-items: flex-start; min-width: 0; padding: 8px 9px; border: 1.5px solid var(--rule); border-radius: 10px; background: var(--surface); color: var(--ink); text-align: left; cursor: pointer; }
  .dph { display: inline-flex; align-items: center; gap: 6px; min-width: 0; max-width: 100%; }
  .dph b { font: 700 12px var(--f-mono); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .amt { font: 700 17px var(--f-mono); font-variant-numeric: tabular-nums; color: var(--ore); line-height: 1.25; }
  .stt { font: 600 10px var(--f-mono); color: var(--muted); font-variant-numeric: tabular-nums; overflow-wrap: anywhere; }
  .stt.ok { color: var(--hero); }
  .stt.ready { color: var(--enemy); }
  .dp[aria-pressed="true"] { border-color: var(--ore); background: var(--accent-soft); }
  .dp.locked { border-style: dashed; background: transparent; color: var(--muted); cursor: default; }
  .dp.locked .amt { color: var(--muted); }

  .dn { padding: 12px; display: flex; flex-direction: column; gap: 10px; overflow: hidden; }
  .scene { position: relative; margin: -12px -12px 0; }
  .scene :global(canvas) { display: block; width: 100%; image-rendering: pixelated; }
  .foe { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; align-items: center; gap: 10px; }
  .foe b { font: 700 14px var(--f-mono); color: var(--ore); }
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

  .boss { border-top: 1px solid var(--rule); padding-top: 10px; display: flex; flex-direction: column; gap: 8px; }
  .brow { display: flex; justify-content: space-between; align-items: center; gap: 10px; }
  .name { display: inline-flex; align-items: center; gap: 8px; font: 700 14px var(--f-mono); min-width: 0; }
  .btags { display: flex; flex-wrap: wrap; gap: 4px; }
  .wall { font: 700 9px var(--f-mono); letter-spacing: .06em; text-transform: uppercase; color: var(--ore); border: 1px solid currentColor; border-radius: 5px; padding: 1px 5px; white-space: nowrap; }
  .req { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 4px 10px; align-items: baseline; }
  .rname { font-size: 13px; }
  .rnum { font: 600 11px var(--f-mono); color: var(--muted); font-variant-numeric: tabular-nums; }
  .req .meter { grid-column: 1 / -1; }
  .req .meter > i { background: var(--ore); }

  /* Upgrades: Ore på lager som én linje, tallene, og rækkerne. */
  .wallet { display: flex; flex-wrap: wrap; gap: 4px 16px; font: 600 11px var(--f-mono); color: var(--muted); }
  .wallet span { display: inline-flex; align-items: center; gap: 6px; }
  .wallet b { font: 700 13px var(--f-mono); font-variant-numeric: tabular-nums; color: var(--ore); }
  .wallet .off { opacity: .7; }
  .stats { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px; }
  .st { background: var(--surface); border: 1px solid var(--rule); border-radius: 10px; padding: 7px 8px; min-width: 0; }
  .st small { letter-spacing: .06em; font-size: 9px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .st b { font: 700 14px var(--f-mono); font-variant-numeric: tabular-nums; }
  .more { display: flex; flex-wrap: wrap; gap: 4px 14px; font: 600 11px var(--f-mono); color: var(--muted); }
  .more b { color: var(--ink); }

  .ups { overflow: hidden; border: 1px solid var(--rule); }
  .up { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 12px; align-items: center; padding: 10px 12px 10px 11px; border-left: 4px solid var(--ore); }
  .up + .up { border-top: 1px solid var(--rule); }
  .body { display: flex; flex-direction: column; gap: 3px; min-width: 0; }
  .top { display: flex; align-items: baseline; gap: 8px; }
  .top b { font: 700 13px var(--f-mono); }
  .lv { font: 600 10px var(--f-mono); color: var(--muted); font-variant-numeric: tabular-nums; }
  .line { display: flex; flex-wrap: wrap; align-items: baseline; gap: 2px 10px; }
  .val { font: 600 12px var(--f-mono); font-variant-numeric: tabular-nums; white-space: nowrap; }
  .arrow { color: var(--muted); margin: 0 5px; }
  .val em { font-style: normal; color: var(--hero); }
  .desc { font-size: 11px; color: var(--muted); }
  .buy { display: flex; flex-direction: column; align-items: center; gap: 1px; min-width: 86px; padding: 5px 10px 4px; border: 1.5px solid var(--rule); border-radius: 8px; background: transparent; color: var(--muted); cursor: not-allowed; }
  .buy .amt { display: inline-flex; align-items: center; gap: 6px; font: 700 13px var(--f-mono); font-variant-numeric: tabular-nums; color: inherit; line-height: 1.3; }
  .buy .ore { font: 700 9px var(--f-mono); letter-spacing: .1em; text-transform: uppercase; color: var(--ore); }
  .buy.can { border-color: var(--accent); background: var(--accent); color: var(--on-accent); cursor: pointer; }
  .buy.can .ore { color: var(--on-accent); opacity: .85; }
  .buy.can .pip { box-shadow: 0 0 0 1.5px var(--on-accent); }
  .need { display: inline-flex; flex-direction: column; align-items: center; gap: 2px; min-width: 86px; color: var(--muted); }
  .need span { font: 700 9px var(--f-mono); letter-spacing: .1em; text-transform: uppercase; color: var(--ore); }
  .max { min-width: 86px; text-align: center; font: 700 10px var(--f-mono); letter-spacing: .1em; color: var(--hero); }
</style>
