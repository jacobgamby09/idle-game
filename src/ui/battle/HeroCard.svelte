<script lang="ts">
  // Heltens kort på Overview. Siden version 80 er det skåret ind til benet: én linje øverst med navn, level, de små mærker for det, der venter,
  // og hvor helten er som ren tekst ("Meadow · Slime"), så banen, runnets linje og 20 trin, XP-bjælken og heltens abilities.
  // Feltet med zone og mob er ikke længere en knap: helten sendes fra Zones (zonens ark), Mining og Dungeons.
  import { onMount } from 'svelte';
  import { ABILITIES, ABILITY, ATLAS, RUNS, runLen, runStart, abilitiesUnlocked, abilityLevel, abilitySlots, activeSet, cooldownSpeed, slotsOf, type AbilityId, ascensionUnlocked, atCap, bossDef, canAscend, dungeonFoe, fmt, leaveDelve, leaveDungeon, zdDef, zdRoomCount, abilityMaxLevel, DEPTHS, MINE, leaveMine, mineBossDef, levelCap, pointsToPlace, starsFree, isChestEnemy, isMountEnemy, isRareKind, mobDef, mountDef, xpToNext, zoneDef, type GameEvent } from '../../core/index';
  import { emit, game, go, onFrame, save } from '../game.svelte';
  import Icon from '../Icon.svelte';
  import { ABILITY_DESC, ABILITY_ICON, abilityText } from '../labels';
  import { pulse } from '../pulse';
  import { drawLane } from './lane';
  import { signals } from './signals.svelte';

  let { index }: { index: number } = $props();

  const hero = $derived(game.heroes[index]!);
  const inBoss = $derived(hero.fight.mode === 'boss' && !!hero.fight.boss);
  /** Det floor, helten står på i Endless Dungeon, eller null uden for den. */
  const floor = $derived(hero.fight.mode === 'dungeon' && (hero.fight.floor > 0 || hero.fight.delve) ? dungeonFoe(hero.fight) : null);
  /** Zone Dungeonen, helten er i (et run på Auto-Repeat kører her på kortet), eller null. */
  const delve = $derived(hero.fight.delve ? zdDef(hero.fight.delve) : null);
  const mob = $derived(mobDef(hero.target));
  /**
   * Minen (Core Loop 2.0): helten hakker på årer på en dybde, eller er i gang med et forsøg mod dybdens Mine Boss
   * (først barrikadens årer, så bossen selv).
   */
  const mining = $derived(hero.fight.mode === 'mine');
  const mineBoss = $derived(mining && hero.fight.boss ? mineBossDef(hero.fight.boss) : null);
  const depth = $derived(mining ? DEPTHS[Math.max(1, mineBoss ? mineBoss.depth : hero.mine) - 1]! : null);
  /** Et særligt møde (et vildt mount eller en kiste), der er på vej ind i banen eller står foran helten. */
  const wild = $derived.by(() => {
    const f = hero.fight, id = f.enemy && (isMountEnemy(f.enemy.id) || isChestEnemy(f.enemy.id)) ? f.enemy.id : f.mode === 'farm' ? f.next : null;
    if (!id || isRareKind(id)) return null;
    return isMountEnemy(id) ? `${mountDef(id).name} · rare` : 'Chest';
  });
  const zone = $derived(zoneDef(inBoss ? bossDef(hero.fight.boss!).zone : mob.zone));
  /** Ved loftet for level stiger helten ikke mere: bjælken står fuld, til den ascender. */
  const capped = $derived(atCap(hero));
  const xpPct = $derived(capped ? 100 : Math.min(100, (hero.xp / xpToNext(hero.level)) * 100));
  /**
   * Hvor helten er, som to korte led: "Meadow · Slime", "Mine · Copper", "Sunken Crypt · Room 2/5" eller "Boss · Meadow Brute".
   * Mobbens level står ikke her: "Lv 4 Slime" står over fjenden i banen.
   */
  const where = $derived.by((): { place: string; detail: string } => {
    const f = hero.fight;
    if (mineBoss) return (f.wall ?? 0) > 0 ? { place: 'Mine', detail: `Barricade ${MINE.wall.veins - (f.wall ?? 0) + 1}/${MINE.wall.veins}` } : { place: 'Boss', detail: mineBoss.name };
    if (mining && depth) return { place: 'Mine', detail: `Floor ${depth.depth}` };
    if (delve && floor) return { place: delve.name, detail: floor.guard ? 'Boss' : `Room ${f.room ?? 1}/${zdRoomCount(delve.id)}` };
    if (floor) return { place: 'The Spire', detail: `Floor ${floor.floor}` };
    if (inBoss) return { place: 'Boss', detail: bossDef(f.boss!).name };
    // Atlas: helten står på en node på kortet.
    if (ATLAS.on) return { place: 'Atlas', detail: mob.name };
    return { place: zone.name, detail: wild ?? mob.name };
  });
  /**
   * 20-mobs runs: trinnet i runnet (1 til 20), det bedste trin, helten er nået til på mobben, og Vanguards skjold.
   * null, når helten ikke farmer en mob (boss, Dungeon eller mine).
   */
  const run = $derived.by(() => {
    const f = hero.fight;
    if (!RUNS.on || f.mode !== 'farm') return null;
    // Et run er 20 møder, eller 10 på en lille node i Atlas.
    const step = f.run || runStart(game, hero.target), cleared = (game.runs.clears[hero.target] ?? 0) > 0, len = runLen(hero.target);
    return { step, len, cleared, best: cleared ? len : game.runs.best[hero.target] ?? 0, shield: f.phase === 'dead' ? 0 : f.shield ?? 0 };
  });
  const cap = $derived(levelCap(hero.ascensions));
  /** Beslutninger, der venter på helten: points at sætte, og om den kan ascende. Vises som små mærker ved navnet. */
  const toPlace = $derived(pointsToPlace(hero));
  const canAsc = $derived(ascensionUnlocked(game) && canAscend(hero));
  /** Stjerner, der venter på at blive sat. */
  const stars = $derived(starsFree(hero));
  /**
   * Heltens abilities står i en bjælke under XP-bjælken (Jacobs ønske 28. nov. 2026: den afløser tællerne Kills, XP/min, Gold/min og Last drop).
   * Bjælken er skjult, til Abilities er låst op. Der er ét felt pr. åbent slot i det opsæt, helten bruger lige nu, og stregen i feltet viser,
   * hvor tæt abilityen er på at virke igen (Bloodlust: hvor højt den står). Et tryk folder feltets info ud: abilities ændres kun på deres egen skærm.
   */
  const slots = $derived.by(() => {
    if (!abilitiesUnlocked(game)) return [];
    const f = hero.fight, r = f.ab;
    return slotsOf(hero, activeSet(hero)).slice(0, abilitySlots(hero, game)).map((raw, i) => {
      const id = raw && abilityLevel(game, raw) > 0 ? raw : null;
      if (!id) return { i, id: null, name: 'Empty', p: 0 };
      let p: number;
      if (id === 'power') p = (r?.hits ?? 0) / ABILITY.power.every;
      else if (id === 'flurry') p = (r?.flurry ?? 0) / ABILITY.flurry.cd;
      else if (id === 'bash') p = (r?.bash ?? 0) / ABILITY.bash.cd;
      else if (id === 'lust') p = f.phase === 'fight' ? Math.min(ABILITY.lust.max, Math.floor((r?.lust ?? 0) / ABILITY.lust.every)) / ABILITY.lust.max : 0;
      // Iron Skin: fuld, mens den virker, og ellers på vej mod den næste. Execute, Rush og Plunder virker hele tiden.
      else if (id === 'skin') p = (r?.skinOn ?? 0) > 0 ? 1 : (r?.skin ?? 0) / ABILITY.skin.cd;
      else if (id === 'execute' || id === 'rush' || id === 'plunder') p = 1;
      else p = f.mode === 'farm' ? 1 - Math.max(0, r?.wind ?? 0) / ABILITY.wind.cd : r?.windUsed ? 0 : 1;
      return { i, id, name: ABILITIES.find(a => a.id === id)!.name, p: Math.max(0, Math.min(1, p)) };
    });
  });
  /** Det slot, hvis info er foldet ud, eller null. */
  let open: number | null = $state(null);
  const shown = $derived(open !== null ? slots.find(x => x.i === open && x.id) ?? null : null);
  /** Hvor abilityen står lige nu, i ord: det, stregen i feltet viser. */
  function status(id: AbilityId): string {
    const f = hero.fight, r = f.ab, cds = cooldownSpeed(game);
    const left = (at: number, cd: number) => { const t = Math.max(0, cd - at) / cds; return t < 0.05 ? 'Ready' : `Ready in ${t.toFixed(1)} s`; };
    if (id === 'power') { const n = ABILITY.power.every - (r?.hits ?? 0); return n <= 1 ? 'Next hit' : `In ${n} hits`; }
    if (id === 'flurry') return left(r?.flurry ?? 0, ABILITY.flurry.cd);
    if (id === 'bash') return left(r?.bash ?? 0, ABILITY.bash.cd);
    if (id === 'lust') return `${f.phase === 'fight' ? Math.min(ABILITY.lust.max, Math.floor((r?.lust ?? 0) / ABILITY.lust.every)) : 0}/${ABILITY.lust.max} built up`;
    if (id === 'skin') return (r?.skinOn ?? 0) > 0 ? `Active ${Math.max(0, r!.skinOn).toFixed(1)} s` : left(r?.skin ?? 0, ABILITY.skin.cd);
    if (id === 'execute' || id === 'rush' || id === 'plunder') return 'Always on';
    if (f.mode !== 'farm') return r?.windUsed ? 'Used' : 'Ready';
    const t = Math.max(0, r?.wind ?? 0) / cds;
    return t < 0.05 ? 'Ready' : `Ready in ${t.toFixed(0)} s`;
  }

  /** Kalder helten tilbage fra minen til sin mob. */
  function recall() {
    if (leaveMine(game, hero)) save();
  }
  /** Trækker helten ud af dungeonen, før den dør. */
  function retreat() {
    const ev: GameEvent[] = [];
    if (hero.fight.delve ? leaveDelve(game, hero, ev) : leaveDungeon(game, hero, ev)) ev.forEach(emit);
  }

  let canvas: HTMLCanvasElement;
  let card: HTMLElement;
  let xpBar: HTMLElement;
  onMount(() => onFrame(() => drawLane(canvas, game, hero)));

  // Små blink, når en belønning lander (se signals.svelte.ts og pulse.ts).
  $effect(() => {
    if (!signals.xp[hero.id]) return;
    pulse(xpBar, 'xp', [{ filter: 'brightness(1.35)' }, { filter: 'brightness(1)' }], { duration: 180 });
  });
  $effect(() => {
    if (!signals.level[hero.id]) return;
    pulse(card, 'level', [{ boxShadow: '0 0 0 4px var(--hero)' }, { boxShadow: '0 0 0 12px transparent' }], { duration: 650, easing: 'ease-out' });
  });
</script>

<article class="card hcard" class:boss={inBoss || !!mineBoss} class:dungeon={!!floor} class:mine={mining && !mineBoss} bind:this={card}>
  <!-- Én linje: navn og level, de små mærker for det, der venter (og Recall eller Retreat), og til højre hvor helten er som ren tekst. -->
  <div class="hc-head">
    <span class="hc-name">
      {hero.name} <span class="lv" class:capped>Lv {hero.level}{Number.isFinite(cap) ? `/${cap}` : ''}</span>
      {#if hero.ascensions > 0 && !RUNS.on}<span class="stars" title="Ascension level">★{hero.ascensions}</span>{/if}
    </span>
    {#if floor}<button type="button" class="flag out" onclick={retreat}>Retreat</button>{/if}
    {#if mining && !mineBoss}<button type="button" class="flag out" onclick={recall}>Recall</button>{/if}
    {#if toPlace > 0}<button type="button" class="flag" aria-label="{toPlace} skill points to place" onclick={() => go('hero', index)}>{toPlace} {toPlace === 1 ? 'point' : 'points'}</button>{/if}
    {#if stars > 0}<button type="button" class="flag star" aria-label="{stars} {stars === 1 ? 'star' : 'stars'} to place" onclick={() => go('hero', index)}>{stars} ★</button>{/if}
    {#if canAsc}<button type="button" class="flag ready" aria-label="At the level cap. Ready to ascend" onclick={() => go('ascension', index)}>Ascend</button>{/if}
    <span class="hc-where"><b>{where.place}</b> · {where.detail}</span>
  </div>

  <canvas bind:this={canvas} aria-label="{hero.name} {mining ? 'in the mine' : `fighting in ${delve ? delve.name : floor ? `the Spire, floor ${floor.floor}` : ATLAS.on ? `the Atlas, ${inBoss ? bossDef(hero.fight.boss!).name : mob.name}` : zone.name}`}"></canvas>

  {#if run}
    <!-- Runnet: en linje med trinnet lige nu og det bedste forsøg (og Vanguards skjold, mens det holder), og under den de 20 trin:
         de klarede i mint, det nuværende lyst, og en guldstreg ved det bedste trin, mobben er nået til.
         Mini-milestones (5, 10 og 15) har en lille rude under deres trin: tom, til den er hentet, og derefter guld. -->
    <div class="run">
      <div class="rs">
        <b class="step" aria-label="Step {run.step} of {run.len}">{run.step}/{run.len}</b>
        <span class="rr">
          {#if run.shield > 0}<span class="shield" title="Vanguard shield">Shield {fmt(run.shield)}</span>{/if}
          <span class="best" class:ok={run.cleared}>{run.cleared ? 'Cleared' : `Best ${run.best}/${run.len}`}</span>
          {#if hero.queue.length}<span class="queued" title="Route Queue">+{hero.queue.length} queued</span>{/if}
        </span>
      </div>
      <span class="pips" aria-hidden="true" style:grid-template-columns="repeat({run.len}, minmax(0, 1fr))">
        {#each { length: run.len } as _, i (i)}
          <i class:done={i + 1 < run.step} class:now={i + 1 === run.step} class:best={!run.cleared && run.best > 0 && i + 1 === run.best}
            class:mark={i + 1 < run.len && RUNS.milestones.at.includes(i + 1)} class:got={RUNS.milestones.at.includes(i + 1) && run.best >= i + 1}></i>
        {/each}
      </span>
    </div>
  {/if}

  <!-- XP: en linje som runnets ("XP" til venstre og "142 / 320" til højre) og bjælken under den, så den kan kendes som XP med ét blik (version 87). -->
  <div class="xp" class:capped class:after={!!run} bind:this={xpBar}>
    <div class="xs">
      <b>XP</b>
      <span>{capped ? 'Max level' : `${fmt(Math.floor(hero.xp))} / ${fmt(Math.ceil(xpToNext(hero.level)))}`}</span>
    </div>
    <span class="xbar" role="progressbar" aria-label="XP towards the next level" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(xpPct)}><i style="width:{xpPct}%"></i></span>
  </div>

  {#if slots.length}
    <div class="abil" style="grid-template-columns:repeat({slots.length}, minmax(0, 1fr))">
      {#each slots as c (c.i)}
        {#if c.id}
          <button type="button" class="ab" class:full={c.p >= 1} class:sel={open === c.i} aria-expanded={open === c.i} aria-label="{c.name}. Show what it does" onclick={() => (open = open === c.i ? null : c.i)}>
            <span class="ab-top"><Icon name={ABILITY_ICON[c.id]} size={16} /><b>{c.name}</b></span>
            <span class="ab-bar"><i style="width:{c.p * 100}%"></i></span>
          </button>
        {:else}
          <div class="ab none"><span class="ab-top"><b>Empty</b></span><span class="ab-bar"></span></div>
        {/if}
      {/each}
    </div>
    {#if shown && shown.id}
      {@const lv = abilityLevel(game, shown.id)}
      <div class="ab-info">
        <div class="ai-head"><b>{shown.name}</b><span>Lv {lv}/{abilityMaxLevel()}</span><em>{status(shown.id)}</em></div>
        <p>{ABILITY_DESC[shown.id]}. <span>{abilityText(shown.id, lv)}.</span></p>
      </div>
    {/if}
  {/if}
</article>

<style>
  .hcard { overflow: hidden; }
  .hcard.boss { border-color: var(--enemy); }
  .hcard.dungeon { border-color: var(--accent); }
  .hcard.mine { border-color: var(--key); }
  /* Hovedet er én linje. Er der ikke plads til det hele (mange mærker og et langt sted), rykker stedet ned på sin egen linje. */
  .hc-head { display: flex; align-items: center; flex-wrap: wrap; gap: 5px 6px; padding: 9px 11px 8px; }
  /* Små mærker i samme form som tier-mærkerne, så de ikke fylder en række for sig. */
  .flag { font: 700 9px var(--f-mono); letter-spacing: .1em; text-transform: uppercase; line-height: 1; border-radius: 5px; padding: 3px 6px; border: 1.5px solid var(--accent); background: none; color: var(--accent); cursor: pointer; white-space: nowrap; }
  .flag.ready { color: var(--essence); border-color: var(--essence); }
  .flag.out { color: var(--muted); border-color: var(--rule); }
  .flag.star { color: var(--gold); border-color: var(--gold); }
  .lv.capped { color: var(--essence); }
  .xp.capped .xbar i { background: var(--essence); }
  .hc-name { font: 700 14px var(--f-mono); display: inline-flex; align-items: baseline; gap: 7px; white-space: nowrap; }
  .lv { font-weight: 600; color: var(--muted); font-size: 12px; }
  .stars { font-size: 12px; color: var(--gold); }
  /* Hvor helten er: flad, rolig tekst uden ramme. Den er ikke en knap. */
  .hc-where { margin-left: auto; font: 500 11px var(--f-mono); color: var(--muted); white-space: nowrap; text-align: right; }
  .hc-where b { font-weight: 700; color: var(--ink); }
  .boss .hc-where b { color: var(--enemy); }
  /* Runnet: tallene og de 20 trin hører sammen lige under banen. */
  .run { display: flex; flex-direction: column; gap: 5px; padding: 7px 10px 4px; border-top: 1.5px solid var(--ink); background: var(--bg); }
  .rs { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
  .step { font: 700 13px/1 var(--f-mono); color: var(--hero); font-variant-numeric: tabular-nums; }
  .rr { display: inline-flex; align-items: center; gap: 8px; }
  .best { font: 600 11px/1 var(--f-mono); color: var(--muted); font-variant-numeric: tabular-nums; white-space: nowrap; }
  .best.ok { color: var(--hero); font-weight: 700; }
  .queued { font: 700 9px var(--f-mono); letter-spacing: .06em; text-transform: uppercase; color: var(--accent); border: 1.5px solid currentColor; border-radius: 5px; padding: 2px 5px; line-height: 1; white-space: nowrap; }
  .pips { display: grid; grid-template-columns: repeat(20, minmax(0, 1fr)); gap: 2px; padding-bottom: 8px; }
  .pips i { height: 6px; border-radius: 1.5px; background: var(--rule); }
  .pips i.done { background: var(--hero); }
  .pips i.now { background: var(--ink); }
  .pips i.best { box-shadow: 0 -2px 0 var(--gold); }
  .pips i.mark { position: relative; }
  .pips i.mark::after { content: ''; position: absolute; left: 50%; top: 8px; width: 5px; height: 5px; margin-left: -2.5px; box-sizing: border-box; border: 1px solid var(--muted); transform: rotate(45deg); }
  .pips i.mark.got::after { border-color: var(--gold); background: var(--gold); }
  .shield { flex: none; font: 700 9px var(--f-mono); letter-spacing: .08em; text-transform: uppercase; color: var(--essence); border: 1.5px solid var(--essence); border-radius: 5px; padding: 2px 5px; line-height: 1; font-variant-numeric: tabular-nums; }
  canvas { display: block; width: 100%; height: 136px; border-top: 1.5px solid var(--ink); }
  /* XP: samme opbygning som runnets linje og trin, så de to læses ens. Efter et run er skillelinjen blød, ellers er den kortets streg under banen. */
  .xp { display: flex; flex-direction: column; gap: 5px; padding: 7px 10px 9px; border-top: 1.5px solid var(--ink); background: var(--bg); }
  .xp.after { border-top: 1px solid var(--rule); padding-top: 6px; }
  .xs { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; }
  .xs b { font: 700 11px/1 var(--f-mono); letter-spacing: .1em; color: var(--xp); }
  .xs span { font: 600 11px/1 var(--f-mono); color: var(--muted); font-variant-numeric: tabular-nums; white-space: nowrap; }
  .xbar { display: block; height: 6px; border-radius: 3px; background: var(--rule); overflow: hidden; }
  .xbar i { display: block; height: 100%; border-radius: 3px; background: var(--xp); transition: width .15s linear; }
  .xp.capped .xs b { color: var(--essence); }
  /* Heltens abilities: ét felt pr. åbent slot, med en streg for, hvor tæt den er på at virke igen. Et tryk folder info ud. */
  .abil { display: grid; border-top: 1px solid var(--rule); }
  .ab { display: flex; flex-direction: column; gap: 6px; min-width: 0; padding: 9px 10px 8px; background: none; border: 0; border-right: 1px solid var(--rule); color: var(--muted); text-align: left; cursor: pointer; }
  .ab:last-child { border-right: 0; }
  .ab-top { display: flex; align-items: center; gap: 6px; min-width: 0; }
  .ab-top b { font: 700 12px var(--f-mono); color: var(--ink); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .ab-bar { display: block; height: 4px; border-radius: 2px; background: var(--rule); overflow: hidden; }
  .ab-bar i { display: block; height: 100%; background: var(--scroll); }
  .ab.full { color: var(--scroll); }
  .ab.sel { background: var(--bg); }
  .ab.none { cursor: default; }
  .ab.none .ab-top b { color: var(--muted); font-weight: 600; }
  .ab-info { padding: 9px 12px 11px; border-top: 1px solid var(--rule); background: var(--bg); }
  .ai-head { display: flex; align-items: baseline; gap: 8px; }
  .ai-head b { font: 700 13px var(--f-mono); }
  .ai-head span { font: 600 11px var(--f-mono); color: var(--scroll); }
  .ai-head em { margin-left: auto; font: 600 11px var(--f-mono); font-style: normal; color: var(--muted); font-variant-numeric: tabular-nums; white-space: nowrap; }
  .ab-info p { margin: 4px 0 0; font-size: 12px; color: var(--muted); text-wrap: pretty; }
  .ab-info p span { color: var(--ink); }
</style>
