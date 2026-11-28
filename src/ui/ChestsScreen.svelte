<script lang="ts">
  // Chests (Permanent): The Chest & Shards, Fase 1 (bygget 25. nov. 2026 efter skitsen art/chest-bud.html).
  // Kister kommer på en timer, lægges på lageret med en rarity og åbnes her. Øverst står Chest Level, så man ser sin Chest XP vokse,
  // derunder kisten på sin scene, lageret som fem rarity-faner, kistens slots (hver rarity husker sine egne Shards), Open og Open All,
  // og Shard-gitteret. Et tryk på en Shard åbner dens ark (chest/ShardSheet.svelte).
  // Kernen afgør og giver alt, i det øjeblik der trykkes Open. Tallene på skærmen (Gold, Scrolls og Chest XP) følger først med, når låget springer.
  import { onDestroy, onMount } from 'svelte';
  import {
    CHEST, RARITIES, SHARDS, abilitiesUnlocked, atCap, chestCapAt, chestHero, chestSlotsAt, chestXpNeed, chestsStored, fmt, openAllChests, openChest, rarityOdds, shardSlot,
    unlockFloor, type ChestLoot, type GameEvent, type ShardId,
  } from '../core/index';
  import { createStage, RARITY_ART, SHARD_ART, STAGE_H, STAGE_W, type ChestStage, type StageResult } from './chest/art';
  import { hdChestUrl, hdShardUrl } from './art/hd';
  import { emit, game, onEvent, onFrame, save, ui } from './game.svelte';
  import { RARITY_COLOR, clock, itemName } from './labels';

  const c = $derived(game.chests);
  const sel = $derived(ui.chest.sel);
  const rar = $derived(RARITIES[sel]!);
  const have = $derived(c.stock[sel]!);
  const total = $derived(chestsStored(game));

  /** Chest Level og Chest XP, som skærmen viser dem: de følger kernen, undtagen midt i en åbning, hvor de først vokser, når låget springer. */
  let shown = $state({ level: game.chests.level, xp: game.chests.xp });
  let busy = $state(false);
  $effect(() => { if (!busy) shown = { level: c.level, xp: c.xp }; });
  const need = $derived(chestXpNeed(shown.level));
  const cap = $derived(chestCapAt(shown.level));
  const slotsOpen = $derived(chestSlotsAt(c.level));
  const load = $derived(c.load[sel]!);

  /** Hvorfor en Shard i et slot ikke bliver brugt lige nu, eller null. */
  function waits(id: ShardId): string | null {
    if (id === 'hero' && atCap(chestHero(game))) return 'Lv cap';
    if (id === 'scroll' && !abilitiesUnlocked(game)) return `Floor ${unlockFloor('abilities')}`;
    return null;
  }

  // ---------- scenen og dens bannere ----------
  let cv: HTMLCanvasElement | undefined = $state();
  let stage: ChestStage | null = null;
  let b1 = $state({ text: '', color: '', big: false, n: 0 }), b2 = $state({ text: '', color: '', big: false, n: 0 });
  let count = $state('');
  /** Udbyttet fra den seneste åbning, i bunden af scenen. */
  let loot: { title: string; color: string; notes: string[]; rows: { text: string; color: string }[]; n: number } | null = $state(null);
  /** Fanen, der lige har fået en kiste eller er blevet valgt af skærmen selv. */
  let bump = $state({ at: -1, n: 0 });
  /** Open er låst et øjeblik, lige efter skærmen selv har skiftet rarity, så et hurtigt tryk mere ikke åbner en sjælden kiste ved et uheld. */
  let locked = $state(false);
  let lvflash = $state(0);
  let info = $state(false);
  let hint = $state(0);
  /** Hændelser fra en åbning (et level til helten, en ny bedste tier), som sendes videre, når låget er sprunget. */
  let pending: GameEvent[] = [];
  let unlock: ReturnType<typeof setTimeout> | undefined;

  const banner = (line: 1 | 2, text: string, color: string, big = false): void => {
    if (line === 1) b1 = { text, color, big, n: b1.n + 1 }; else b2 = { text, color, big, n: b2.n + 1 };
  };
  /** Vælger den højeste rarity, der er mindst én kiste af. Giver true, hvis valget flyttede sig. */
  function pickBest(): boolean {
    for (let i = RARITIES.length - 1; i >= 0; i--) if (game.chests.stock[i]! > 0) {
      if (ui.chest.sel === i) return false;
      ui.chest.sel = i;
      bump = { at: i, n: bump.n + 1 };
      return true;
    }
    return false;
  }
  /** Efter den sidste kiste i en rarity skifter skærmen selv til den højeste, der er kister i. */
  function autoSwitch(): void {
    if (game.chests.stock[ui.chest.sel]! > 0 || !pickBest()) return;
    stage?.lock(.7);
    locked = true;
    clearTimeout(unlock);
    unlock = setTimeout(() => { locked = false; }, 750);
    stage?.land();
  }
  function pop(l: ChestLoot): void {
    ui.hold.gold = Math.max(0, ui.hold.gold - l.gold);
    ui.hold.scrolls = Math.max(0, ui.hold.scrolls - l.scrolls);
    let { level, xp } = shown;
    xp += l.cxp;
    for (let n = chestXpNeed(level); xp >= n; n = chestXpNeed(level)) { xp -= n; level++; lvflash++; }
    shown = { level, xp };
  }
  function done(r: StageResult, skipped: boolean): void {
    const list = r.kind === 'one' ? [r.res] : r.list, pops = list.flatMap(o => o.pops);
    const sum = (k: 'gold' | 'cxp' | 'scrolls' | 'items' | 'xp'): number => pops.reduce((n, p) => n + p[k], 0);
    const gear = pops.find(p => p.items > 0), echoes = pops.length - list.length;
    const rows = [
      { v: sum('gold'), text: 'Gold', color: 'var(--gold)' },
      { v: sum('cxp'), text: 'Chest XP', color: 'var(--accent)' },
      { v: sum('scrolls'), text: 'Scrolls', color: 'var(--scroll)' },
      { v: sum('items'), text: gear ? itemName(gear.slot!, gear.tier!) : 'gear', color: 'var(--t1)' },
      { v: sum('xp'), text: 'Hero XP', color: 'var(--hero)' },
    ].filter(x => x.v > 0).map(x => ({ text: `+${fmt(x.v)} ${x.text}`, color: x.color }));
    if (r.kind === 'one') {
      const q = RARITIES[r.res.rarity]!;
      loot = {
        title: `${q.name} ×${q.mult}`, color: RARITY_COLOR[r.res.rarity]!, rows, n: (loot?.n ?? 0) + 1,
        notes: [r.res.rarity > r.res.from ? `upgraded from ${RARITIES[r.res.from]!.name}` : '', echoes ? `Echo ×${echoes + 1}` : ''].filter(Boolean),
      };
    } else {
      const ups = list.filter(o => o.rarity > o.from).length;
      loot = {
        title: `${list.length} ${RARITIES[r.from]!.name} ${list.length === 1 ? 'Chest' : 'Chests'}`, color: RARITY_COLOR[r.from]!, rows, n: (loot?.n ?? 0) + 1,
        notes: [ups ? `${ups} upgraded to ${RARITIES[r.from + 1]!.name}` : '', echoes ? `${echoes} ${echoes === 1 ? 'Echo' : 'Echoes'}` : ''].filter(Boolean),
      };
    }
    const was = list[0]!.level.from;
    busy = false;
    ui.hold = { gold: 0, scrolls: 0 };
    shown = { level: game.chests.level, xp: game.chests.xp };
    for (const e of pending.splice(0)) emit(e);
    if (game.chests.level > was && !skipped) {
      const slots = CHEST.slots.filter(l => l > was && l <= game.chests.level).length;
      banner(1, `CHEST LEVEL ${game.chests.level}`, 'var(--accent)');
      banner(2, [slots ? `SLOT ${chestSlotsAt(game.chests.level)}` : '', `STORAGE ${chestCapAt(game.chests.level)}`, 'RARER CHESTS'].filter(Boolean).join(' · '), '#ffffff');
      stage?.levelFx();
    }
    autoSwitch();
  }

  /** Starter en åbning: kernen åbner kisten (eller dem alle) nu, og scenen viser det. */
  function start(all: boolean): void {
    if (!stage || stage.guarded()) return;
    if (stage.busy) {
      // Et tryk midt i en åbning hopper straks videre til den næste kiste i samme rarity. Det åbner aldrig den næste rarity i samme tryk.
      const was = ui.chest.sel;
      stage.skip();
      if (ui.chest.sel !== was || !(game.chests.stock[was]! > 0)) return;
    }
    const from = ui.chest.sel, slots = game.chests.load[from]!.slice(0, chestSlotsAt(game.chests.level));
    const ev: GameEvent[] = [];
    const list = all ? openAllChests(game, from, ev) : [openChest(game, from, ev)].filter(o => o !== null);
    if (!list.length) return;
    for (const p of list.flatMap(o => o.pops)) { ui.hold.gold += p.gold; ui.hold.scrolls += p.scrolls; }
    pending = ev;
    busy = true;
    loot = null;
    info = false;
    if (all) stage.openAll(list, from, slots); else stage.open(list[0]!, slots);
    save();
  }
  function pick(i: number): void {
    if (stage?.busy) stage.skip();
    ui.chest.sel = i;
    locked = false;
    stage?.reset();
  }

  onMount(() => {
    if (!cv) return;
    stage = createStage(cv, () => {
      const g = game.chests, at = ui.chest.sel;
      return { sel: at, stock: g.stock[at]!, slots: g.load[at]!.slice(0, chestSlotsAt(g.level)).map(id => ({ id, on: !!id && g.shards[id] > 0 })) };
    }, { banner, count: t => { count = t; }, pop, done });
    const mq = matchMedia('(prefers-reduced-motion: reduce)');
    const motion = () => { if (stage) stage.reduced = mq.matches; };
    motion();
    mq.addEventListener('change', motion);
    // Skærmen åbner på den højeste rarity, der er kister i.
    pickBest();
    const offs = [
      onFrame((_, real) => stage?.frame(real)),
      // En kiste, der findes, mens skærmen er åben: dens fane hopper, og står man på en tom rarity, følger skærmen med.
      onEvent(e => {
        if (e.t !== 'chest') return;
        if (!e.stored) { banner(2, 'STORAGE FULL', 'var(--muted)'); return; }
        bump = { at: e.rarity, n: bump.n + 1 };
        if (!stage?.busy && !(game.chests.stock[ui.chest.sel]! > 0)) pickBest();
        banner(2, `${RARITIES[e.rarity]!.name.toUpperCase()} CHEST FOUND`, RARITY_ART[e.rarity]!.col);
      }),
    ];
    return () => { offs.forEach(off => off()); mq.removeEventListener('change', motion); };
  });
  onDestroy(() => {
    // Forlades skærmen midt i en åbning, er alt allerede givet: tallene i HUD'en følger bare med nu.
    clearTimeout(unlock);
    ui.hold = { gold: 0, scrolls: 0 };
    ui.chest.shard = null;
    for (const e of pending.splice(0)) emit(e);
  });

  const pct = (p: number): string => (p * 100 < 10 ? (p * 100).toFixed(1).replace(/\.0$/, '') : String(Math.round(p * 100))) + '%';
  const nextSlot = $derived(CHEST.slots.findIndex(l => l > shown.level));
  const found = $derived(SHARDS.filter(d => c.found[d.id] > 0).length);
  const wide = $derived(have <= 1);
</script>

<svelte:window onclick={e => { if (info && !(e.target as Element).closest?.('.lvwrap')) info = false; }} />

<div class="view-in">
  <div class="shead">
    <h1>Chests</h1>
    <span class="store" class:full={total >= cap}><b>{total}/{cap}</b> stored<span class="next" title="Time until the next chest">{' · '}{c.timer > 0 ? clock(c.timer) : 'now'}</span></span>
  </div>

  <div class="lvwrap">
    {#key lvflash}
      <button type="button" class="lvbtn" class:lvflash={lvflash > 0} aria-expanded={info} aria-controls="lvpop"
        aria-label="Chest level {shown.level}, {fmt(shown.xp)} of {fmt(need)} Chest XP. Show what the level gives" onclick={() => (info = !info)}>
        <b>Chest Lv {shown.level}</b>
        <span class="meter"><i style:width="{Math.min(100, (shown.xp / need) * 100)}%"></i></span>
        <span class="xp">{fmt(shown.xp)}/{fmt(need)}</span>
        <span class="info" aria-hidden="true">i</span>
      </button>
    {/key}
    {#if info}
      {@const o = rarityOdds(shown.level)}
      {@const o2 = rarityOdds(shown.level + 1)}
      <div class="card soft lvpop" id="lvpop">
        <div class="perks">
          <span>Slots <b>{chestSlotsAt(shown.level)}</b></span><span>Storage <b>{cap}</b></span>
          {#if nextSlot >= 0}<span class="nextslot">Slot {nextSlot + 1} · Lv {CHEST.slots[nextSlot]}</span>{/if}
        </div>
        <div class="odds">
          <span class="lab">Chests found</span><span class="lab">Now</span><span class="lab">Lv {shown.level + 1}</span>
          {#each RARITIES as r, i (r.id)}
            <span style:color={RARITY_COLOR[i]}>{r.name}</span><b>{pct(o[i]!)}</b><span class="nx">{pct(o2[i]!)}</span>
          {/each}
        </div>
      </div>
    {/if}
  </div>

  <div class="stage">
    <canvas bind:this={cv} width={STAGE_W} height={STAGE_H} aria-label="The selected chest with Shards in its sockets"></canvas>
    {#key b1.n}<div class="banner" class:show={!!b1.text} class:big={b1.big} style:color={b1.color}>{b1.text}</div>{/key}
    {#key b2.n}<div class="banner sub2" class:show={!!b2.text} class:big={b2.big} style:color={b2.color}>{b2.text}</div>{/key}
    {#if count}<div class="count">{count}</div>{/if}
    {#if loot}
      {#key loot.n}
        <div class="lootbar" aria-live="polite">
          <div class="sum"><b style:color={loot.color}>{loot.title}</b>{#each loot.notes as n (n)}{' · '}{n}{/each}</div>
          <div class="rows">{#each loot.rows as r (r.text)}<span style:color={r.color}>{r.text}</span>{/each}</div>
        </div>
      {/key}
    {/if}
  </div>

  <!-- Lageret: én fane pr. rarity. -->
  <div class="tabs" role="tablist" aria-label="Stored chests by rarity">
    {#each RARITIES as r, i (r.id)}
      {@const n = c.stock[i]!}
      {#key bump.at === i ? bump.n : 0}
        <button type="button" class="tab" class:none={!n} class:bump={bump.at === i && bump.n > 0} role="tab" aria-selected={sel === i}
          aria-label="{r.name} chests: {n}" style:--c={RARITY_COLOR[i]} onclick={() => pick(i)}>
          <span class="top"><img class="hd-chest" class:empty={!n} src={hdChestUrl(i)} alt="" />×{n}</span>
          <span class="nm">{r.name}</span>
        </button>
      {/key}
    {/each}
  </div>

  <!-- Kistens slots, som den valgte rarity husker dem. Boksen har fanens farve, så det er tydeligt, hvis slots det er. -->
  <div class="slotbox" style:--c={RARITY_COLOR[sel]}>
    <div class="slothead"><span class="lab">{rar.name} slots</span><span class="lab">Loot ×{rar.mult}</span></div>
    <div class="slots">
      {#each CHEST.slots as lv, i (i)}
        {@const id = i < slotsOpen ? load[i] : null}
        {#if i >= slotsOpen}
          <div class="slot locked" role="img" aria-label="Slot {i + 1} opens at Chest Level {lv}"><b>Slot {i + 1}</b><small>Lv {lv}</small></div>
        {:else if !id}
          <!-- Et tomt slot fyldes fra gitteret: et tryk viser bare, hvor Shards ligger. -->
          <button type="button" class="slot empty" aria-label="Slot {i + 1} is empty. Pick a Shard below." onclick={() => hint++}><b>Slot {i + 1}</b><small>empty</small></button>
        {:else}
          {@const n = c.shards[id]}
          {@const why = waits(id)}
          <button type="button" class="slot" class:out={!n || !!why} aria-label="Slot {i + 1} of the {rar.name} chest: {SHARDS.find(d => d.id === id)!.name} Shard, {n} left"
            onclick={() => (ui.chest.shard = id)}>
            <img class="hd-shard sm" src={hdShardUrl(id)} alt="" />
            <b>{SHARDS.find(d => d.id === id)!.name}</b>
            <small>{why && n ? why : `×${n}`}</small>
          </button>
        {/if}
      {/each}
    </div>
  </div>

  <div class="btns" class:one={wide}>
    <button type="button" class="btn primary" disabled={(!have && !busy) || locked} onclick={() => start(false)}>
      {have ? (wide ? `Open ${rar.name} Chest` : `Open ${rar.name}`) : busy ? 'Skip' : total ? `No ${rar.name} chests` : 'No chests'}
    </button>
    {#if !wide}<button type="button" class="btn" disabled={locked} onclick={() => start(true)}>Open All · {have}</button>{/if}
  </div>

  <div class="sec"><h2>Shards</h2><span>{found}/{SHARDS.length} found</span></div>
  {#key hint}
    <div class="grid" class:hint={hint > 0}>
      {#each SHARDS as d (d.id)}
        {#if !(c.found[d.id] > 0)}
          <div class="cell unk" role="img" aria-label="A Shard you have not found yet"><img class="hd-shard sil" src={hdShardUrl(d.id)} alt="" /><b>???</b></div>
        {:else}
          {@const n = c.shards[d.id]}
          {@const at = shardSlot(game, sel, d.id)}
          <button type="button" class="cell" class:on={at >= 0} class:zero={!n} style:--gem={SHARD_ART[d.id].col}
            aria-label="{d.name} Shard, {n} in stock{at >= 0 ? `, in slot ${at + 1}` : ''}" onclick={() => (ui.chest.shard = d.id)}>
            <img class="hd-shard" src={hdShardUrl(d.id)} alt="" />
            <b>{d.name}</b>
            <small>×{fmt(n)}</small>
            {#if at >= 0}<span class="pin">SLOT {at + 1}</span>{/if}
          </button>
        {/if}
      {/each}
    </div>
  {/key}
</div>

<style>
  .store { font: 600 12px var(--f-mono); color: var(--muted); font-variant-numeric: tabular-nums; }
  .store b { color: var(--ink); font-size: 14px; }
  .store.full b { color: var(--enemy); }
  .store .next { color: var(--muted); }
  .hd-chest { width: 24px; height: 22px; object-fit: contain; image-rendering: pixelated; }
  .hd-chest.empty { filter: grayscale(1) brightness(.45); opacity: .65; }
  .hd-shard { width: 32px; height: 34px; object-fit: contain; image-rendering: pixelated; }
  .hd-shard.sm { width: 22px; height: 24px; }
  .hd-shard.sil { filter: brightness(0) saturate(100%) invert(18%) sepia(26%) saturate(1200%) hue-rotate(218deg) brightness(86%); opacity: .85; }

  /* Chest Level står øverst, så man ser sin Chest XP vokse, mens man åbner. Et tryk viser, hvad level giver. */
  .lvwrap { position: relative; }
  .lvbtn { width: 100%; display: flex; align-items: center; gap: 9px; padding: 7px 10px; border-radius: 10px; border: 1px solid var(--rule); background: var(--surface); color: var(--ink); cursor: pointer;
    font: 700 12px var(--f-mono); font-variant-numeric: tabular-nums; }
  .lvbtn .meter { flex: 1; min-width: 0; display: block; height: 8px; background: var(--bg); border: 1px solid var(--rule); border-radius: 5px; }
  .lvbtn .meter i { background: var(--accent); transition: width .2s ease-out; }
  .lvbtn .xp { color: var(--muted); font-weight: 600; }
  .lvbtn .info { flex: none; width: 18px; height: 18px; border-radius: 50%; border: 1.5px solid var(--muted); color: var(--muted); font: 700 10px/15px var(--f-mono); text-align: center; }
  .lvbtn[aria-expanded="true"] { border-color: var(--accent); }
  .lvbtn[aria-expanded="true"] .info { border-color: var(--accent); color: var(--accent); }
  .lvbtn.lvflash { animation: lvup .7s ease-out; }
  @keyframes lvup { 0% { box-shadow: 0 0 0 0 var(--accent); background: var(--accent-soft); } 100% { box-shadow: 0 0 0 10px transparent; } }
  .lvpop { position: absolute; left: 0; right: 0; top: calc(100% + 6px); z-index: 20; display: flex; flex-direction: column; gap: 9px; padding: 10px 12px; border-color: var(--accent); box-shadow: 0 10px 28px rgba(0, 0, 0, .6); }
  .perks { display: flex; flex-wrap: wrap; gap: 4px 14px; font: 600 11px var(--f-mono); color: var(--muted); font-variant-numeric: tabular-nums; }
  .perks b { color: var(--ink); }
  .perks .nextslot { margin-left: auto; color: var(--accent); }
  .odds { display: grid; grid-template-columns: 1fr auto auto; gap: 4px 18px; font: 600 12px var(--f-mono); font-variant-numeric: tabular-nums; }
  .odds b { text-align: right; }
  .odds .nx { text-align: right; color: var(--muted); }
  .lab { font: 700 9px var(--f-mono); letter-spacing: .12em; text-transform: uppercase; color: var(--muted); }
  .odds .lab { text-align: right; }
  .odds .lab:first-child { text-align: left; }

  .stage { position: relative; border: 1.5px solid var(--ink); border-radius: 14px; overflow: hidden; background: #0d0920; }
  .stage canvas { display: block; width: 100%; height: auto; image-rendering: pixelated; image-rendering: crisp-edges; }
  .banner { position: absolute; left: 0; right: 0; top: 13%; text-align: center; pointer-events: none; font: 700 22px var(--f-mono); font-stretch: 112.5%; letter-spacing: .04em;
    text-shadow: 0 2px 0 #0d0920, 0 0 14px currentColor; opacity: 0; }
  .banner.show { animation: pop .9s cubic-bezier(.2, 1.4, .3, 1) forwards; }
  .banner.show.big { font-size: 27px; animation: pop-big 1.5s cubic-bezier(.2, 1.4, .3, 1) forwards; }
  .banner.sub2 { top: 29%; font-size: 14px; }
  .banner.sub2.big { top: 32%; font-size: 15px; }
  @keyframes pop { 0% { opacity: 0; transform: scale(.4); } 14% { opacity: 1; transform: scale(1.18); } 28% { transform: scale(1); } 78% { opacity: 1; } 100% { opacity: 0; transform: translateY(-8px); } }
  @keyframes pop-big { 0% { opacity: 0; transform: scale(.2); } 10% { opacity: 1; transform: scale(1.35); } 20% { transform: scale(.96); } 28% { transform: scale(1.04); } 36% { transform: scale(1); } 84% { opacity: 1; } 100% { opacity: 0; transform: translateY(-8px); } }
  .count { position: absolute; right: 10px; top: 7px; font: 700 12px var(--f-mono); color: var(--muted); font-variant-numeric: tabular-nums; pointer-events: none; }
  /* Udbyttet fra den seneste åbning står i bunden af scenen. */
  .lootbar { position: absolute; left: 0; right: 0; bottom: 0; padding: 12px 10px 6px; display: flex; flex-direction: column; gap: 1px; pointer-events: none;
    background: linear-gradient(to top, rgba(13, 9, 32, .94) 62%, rgba(13, 9, 32, 0)); font-variant-numeric: tabular-nums; animation: lootin .28s cubic-bezier(.2, 1.3, .3, 1); }
  .lootbar .sum { font: 600 10px var(--f-mono); color: var(--muted); }
  .lootbar .rows { display: flex; flex-wrap: wrap; gap: 1px 11px; font: 700 12px var(--f-mono); }
  @keyframes lootin { from { opacity: 0; transform: translateY(8px); } }
  /* Uden bevægelse står et banner stille et øjeblik og forsvinder så. */
  @keyframes seen { 0%, 85% { opacity: 1; } 100% { opacity: 0; } }

  /* Lageret: fem rarity-faner. */
  .tabs { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 6px; }
  .tab { --c: var(--r1); min-width: 0; border: 1.5px solid var(--rule); border-radius: 10px; background: var(--surface); color: var(--ink); cursor: pointer; padding: 7px 2px 6px;
    display: flex; flex-direction: column; align-items: center; gap: 4px; }
  .tab .top { display: flex; align-items: center; gap: 5px; font: 700 13px var(--f-mono); font-variant-numeric: tabular-nums; }
  .tab .nm { font: 700 8.5px var(--f-mono); font-stretch: 75%; letter-spacing: .07em; text-transform: uppercase; color: var(--c); }
  .tab[aria-selected="true"] { border-color: var(--c); background: color-mix(in srgb, var(--c) 15%, var(--surface)); box-shadow: inset 0 -3px 0 var(--c); }
  .tab.none .top { color: var(--muted); }
  .tab.none .nm { opacity: .6; }
  .tab.bump { animation: bump .5s cubic-bezier(.2, 1.4, .3, 1); }
  @keyframes bump { 0% { transform: scale(1); } 30% { transform: scale(1.14) translateY(-3px); box-shadow: 0 0 0 2px var(--c, var(--accent)); } 100% { transform: scale(1); } }

  /* Slottene hører til den valgte rarity: boksen har fanens farve og siger det med et mærke. */
  .slotbox { --c: var(--r1); border: 1.5px solid color-mix(in srgb, var(--c) 60%, var(--rule)); border-radius: 12px; background: color-mix(in srgb, var(--c) 9%, var(--bg)); padding: 6px 8px 8px; display: flex; flex-direction: column; gap: 6px; }
  .slotbox .lab { color: var(--c); }
  .slothead { display: flex; justify-content: space-between; gap: 8px; }
  .slots { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px; }
  .slot { min-height: 58px; border-radius: 10px; border: 1.5px solid var(--rule); background: var(--surface); color: var(--ink); padding: 6px 4px 5px;
    display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 3px; font: 600 10px var(--f-mono); min-width: 0; }
  button.slot { cursor: pointer; }
  .slot b { font: 700 10px var(--f-mono); text-align: center; line-height: 1.15; overflow-wrap: anywhere; }
  .slot small { color: var(--muted); font: 600 10px var(--f-mono); font-variant-numeric: tabular-nums; }
  .slot.empty { border-style: dashed; color: var(--muted); background: transparent; }
  .slot.locked { border-style: dashed; color: var(--muted); background: transparent; opacity: .7; }
  .slot.out small { color: var(--enemy); }

  .btns { display: grid; grid-template-columns: 1.4fr 1fr; gap: 10px; }
  .btns.one { grid-template-columns: 1fr; }
  .btns .btn { height: 52px; border-radius: 12px; font: 700 13px var(--f-mono); white-space: nowrap; }
  .btns .btn:active:not(:disabled) { transform: translateY(1px); }

  /* Shard-gitteret. */
  .sec { display: flex; align-items: baseline; justify-content: space-between; margin-top: 4px; }
  .sec h2 { margin: 0; }
  .sec span { font: 600 11px var(--f-mono); color: var(--muted); font-variant-numeric: tabular-nums; }
  .grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 9px 8px; }
  .cell { position: relative; min-width: 0; min-height: 88px; border: 2px solid #544a7e; border-radius: 12px; background: var(--surface); color: var(--ink); cursor: pointer;
    padding: 13px 3px 6px; display: flex; flex-direction: column; align-items: center; gap: 3px; }
  .cell b { font: 700 10px var(--f-mono); text-align: center; line-height: 1.15; }
  .cell small { font: 600 11px var(--f-mono); color: var(--muted); font-variant-numeric: tabular-nums; }
  .cell.zero small { color: var(--enemy); }
  /* Sidder Sharden i et slot, er den markeret i mint. */
  .cell.on { background: color-mix(in srgb, var(--hero) 13%, var(--surface)); box-shadow: 0 0 0 2px var(--bg), 0 0 0 4px var(--hero); }
  .cell .pin { position: absolute; top: -8px; right: -4px; height: 17px; border-radius: 9px; background: var(--hero); color: var(--on-accent); font: 700 8.5px var(--f-mono); letter-spacing: .06em;
    display: grid; place-items: center; padding: 0 6px; border: 1.5px solid var(--bg); }
  .grid.hint .cell:not(.unk) { animation: bump .5s cubic-bezier(.2, 1.4, .3, 1); }
  .cell.unk { border: 1.5px dashed var(--rule); background: transparent; color: var(--muted); cursor: default; }
  .cell.unk b { color: var(--muted); }

  @media (prefers-reduced-motion: reduce) {
    .banner.show, .banner.show.big { animation: seen 1.6s linear forwards; }
    .lvbtn .meter i { transition: none; }
    .tab.bump, .lvbtn.lvflash, .lootbar, .grid.hint .cell { animation: none; }
  }
</style>
