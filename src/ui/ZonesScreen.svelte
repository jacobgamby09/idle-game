<script lang="ts">
  // Zones: worlden som en liste med ét kort pr. zone (Jacobs valg 21. nov. 2026 blandt fire bud, se art/world-bud).
  // Et lukket kort viser det vigtigste: mobs som små felter (figur og drop), bossen og heltene.
  // Sværhedsgraden vises ikke (Jacobs ønske 24. nov. 2026): skærmene gætter ikke på udfaldet for spilleren.
  // Et tryk folder zonen ud med mobs, der kan sendes til, og bossen med krav og Challenge. Afløser overworld-kortet.
  import { tick } from 'svelte';
  import { WORLDS, bossDef, bossStatus, fmt, heroStats, mobDef, mobOpen, reqProgress, setTarget, zoneDef, zoneOpen, type BossDef, type ZoneDef } from '../core/index';
  import BossBlock from './BossBlock.svelte';
  import BountyStrip from './bounty/BountyStrip.svelte';
  import HeroSwitch from './HeroSwitch.svelte';
  import Icon, { type IconName } from './Icon.svelte';
  import SpriteIcon from './SpriteIcon.svelte';
  import { game, ui } from './game.svelte';
  import { tierClass } from './labels';
  import { toast } from './toasts.svelte';
  import MobRows from './zones/MobRows.svelte';
  import SceneStrip from './zones/SceneStrip.svelte';

  const world = WORLDS[0]!;
  const warden = world.warden;
  const hero = $derived(game.heroes[Math.min(ui.hero, game.heroes.length - 1)]!);
  const hs = $derived(heroStats(game, hero));
  const ICON: Record<string, IconName> = { weapon: 'sword', armor: 'chest', amulet: 'amulet', shield: 'shield' };
  /** Heltenes farver på prikkerne: de samme som fjeren på deres dragt i banen. */
  const HERO_COLORS = ['var(--hero)', '#7fb2ff'];

  /** Den zone, der er foldet ud. Fra start den, den valgte helt står i, eller den, et unlock-kort peger på (ui.zone). */
  const home = () => mobDef(game.heroes[Math.min(ui.hero, game.heroes.length - 1)]!.target).zone;
  let openId = $state<string | null>(ui.zone && zoneOpen(game, ui.zone) ? ui.zone : home());
  let seenHero = ui.hero;
  // Skifter man helt, åbner dens zone.
  $effect(() => {
    if (ui.hero === seenHero) return;
    seenHero = ui.hero;
    openId = home();
  });
  // Et unlock-kort, der åbnes, mens man står her, folder sin zone ud.
  $effect(() => {
    const want = ui.zone;
    if (!want) return;
    if (zoneOpen(game, want)) openId = want;
    ui.zone = null;
  });

  const cards: Record<string, HTMLElement> = {};
  async function toggle(id: string) {
    openId = openId === id ? null : id;
    await tick();
    cards[id]?.scrollIntoView({ block: 'nearest' });
  }

  function send(mobId: string, name: string) {
    // En helt i minen står ikke på sin mob: et tryk på den sender helten tilbage dertil.
    if (hero.target === mobId && hero.fight.mode !== 'mine') return;
    if (setTarget(game, hero, mobId)) toast(`<b>${hero.name}</b> is now hunting ${name}`);
  }

  /** Hvor langt bossens kill-krav er, som én andel. */
  const pct = (b: BossDef) => {
    const r = reqProgress(game, b.id);
    return Math.round((r.reduce((sum, x) => sum + Math.min(1, x.kills / x.need), 0) / Math.max(1, r.length)) * 100);
  };
  /** Bossens mærke i det lille felt: klaret, klar, i kamp eller andelen af kravet. */
  const mark = (b: BossDef) => {
    const st = bossStatus(game, b.id);
    return st === 'defeated' ? '✓' : st === 'ready' ? '!' : pct(b) + '%';
  };
  const fighting = (b: BossDef) => game.heroes.some(h => h.fight.mode === 'boss' && h.fight.boss === b.id);
  /** Heltene, der står i zonen. En helt i minen står ikke i nogen zone. */
  const heroesIn = (z: ZoneDef) => game.heroes.map((h, i) => ({ h, i })).filter(x => x.h.fight.mode !== 'mine' && mobDef(x.h.target).zone === z.id);
  const wardenSeen = $derived(zoneOpen(game, warden.zone));
</script>

<div class="view-in">
  <div class="shead"><h1>Zones</h1><span class="sub">{world.name}</span></div>
  <BountyStrip screen="zones" />

  <HeroSwitch />
  <div class="you">
    <span>{hero.name}</span>
    <span>Hit <b>{fmt(hs.damage)}</b></span>
    <span><b>{hs.speed.toFixed(2)}</b>/s</span>
    <span>Health <b>{fmt(hs.maxHp)}</b></span>
    {#if hs.block > 0}<span>Armor <b>{fmt(hs.block)}</b></span>{/if}
    {#if hs.critChance > 0}<span>Crit <b>{Math.round(hs.critChance * 100)}%</b> ×<b>{hs.critMult.toFixed(1)}</b></span>{/if}
    {#if hs.pierce > 0}<span>Pierce <b>{Math.round(hs.pierce * 100)}%</b></span>{/if}
  </div>

  <div class="list">
    {#each world.zones as z, i (z.id)}
      {@const open = zoneOpen(game, z.id)}
      {@const out = open && openId === z.id}
      {@const st = bossStatus(game, z.boss.id)}
      <section class="z" class:locked={!open} class:out bind:this={cards[z.id]}>
        <button type="button" class="head" disabled={!open} aria-expanded={open ? out : undefined} onclick={() => toggle(z.id)}>
          <span class="top">
            <span class="thumb"><SceneStrip zone={z.id} dim={!open} /></span>
            <span class="ttl">
              <b>{i + 1} · {z.name}</b>
              {#if !open}<small>Defeat {bossDef(z.unlockedBy!).name}</small>
              {:else if st === 'defeated'}<small class="ok">Cleared</small>
              {:else if fighting(z.boss)}<small class="ready">Boss fight</small>
              {:else if st === 'ready'}<small class="ready">Boss ready</small>
              {:else}<small>Boss {pct(z.boss)}%</small>{/if}
            </span>
            {#if open}
              <span class="pips">
                {#each heroesIn(z) as x (x.h.id)}
                  <i style="background:{HERO_COLORS[x.i % HERO_COLORS.length]}" class:me={x.i === ui.hero} title={x.h.name}>{x.h.name[0]}</i>
                {/each}
              </span>
              <svg class="chev" class:up={out} viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>
            {:else}
              <span class="lk"><Icon name="lock" size={16} /></span>
            {/if}
          </span>

          {#if open && !out}
            <!-- Lukket: zonens mobs som små felter (figur og drop) og bossen på én linje. -->
            <span class="minis">
              {#each z.mobs as m (m.id)}
                {@const shut = !mobOpen(game, m.id)}
                <!-- En mob, der ikke er åben endnu, er en silhuet i et stiplet felt. -->
                <span class="mini" class:shut class:here={game.heroes.some(h => h.target === m.id && h.fight.mode !== 'mine')}>
                  <SpriteIcon id={m.id} scale={1} shape={shut} />
                  <span class="dp {shut ? 'off' : tierClass(m.drop.tier)}"><Icon name={ICON[m.drop.slot]!} size={12} /><b>T{m.drop.tier}</b></span>
                </span>
              {/each}
              <span class="mini bossm" class:done={st === 'defeated'} class:ready={st === 'ready'}>
                <SpriteIcon id={z.boss.id} scale={1} />
                <b>{mark(z.boss)}</b>
              </span>
            </span>
          {/if}
        </button>

        {#if out}
          <div class="body">
            <MobRows {hero} zone={z} sendLabel="Send {hero.name} ›" onsend={send} />
            <div class="bossbox"><BossBlock bossId={z.boss.id} compact /></div>
          </div>
        {/if}
      </section>
    {/each}

    <!-- The Warden står sidst: worldens port. Den viser sig først, når dens zone er åben. -->
    <section class="z warden" class:locked={!wardenSeen}>
      {#if wardenSeen}
        <div class="body">
          <span class="eyebrow">{world.name} Warden</span>
          <BossBlock bossId={warden.id} compact />
        </div>
      {:else}
        <div class="head static">
          <span class="top">
            <span class="ttl"><b>{warden.name}</b><small>Waits beyond {zoneDef(warden.zone).name}</small></span>
            <span class="lk"><Icon name="lock" size={16} /></span>
          </span>
        </div>
      {/if}
    </section>

    <section class="z locked">
      <div class="head static">
        <span class="top">
          <span class="ttl"><b>World {world.id + 1}</b><small>{game.defeated[warden.id] ? 'Coming later' : `Defeat ${warden.name}`}</small></span>
          <span class="lk"><Icon name="lock" size={16} /></span>
        </span>
      </div>
    </section>
  </div>
</div>

<style>
  .you { display: flex; flex-wrap: wrap; gap: 4px 12px; font: 500 11px var(--f-mono); color: var(--muted); }
  .you span:first-child { font-weight: 700; color: var(--hero); }
  .you b { color: var(--ink); font-variant-numeric: tabular-nums; }

  .list { display: flex; flex-direction: column; gap: 10px; }
  .z { background: var(--surface); border: 1.5px solid var(--ink); border-radius: 12px; overflow: hidden; scroll-margin: 12px; }
  .z.locked { border: 1.5px dashed var(--rule); background: transparent; }
  .head { width: 100%; display: flex; flex-direction: column; gap: 9px; padding: 9px 10px 10px; background: none; border: 0; color: inherit; text-align: left; cursor: pointer; }
  .head:disabled, .head.static { cursor: default; }
  .top { display: flex; align-items: center; gap: 10px; }
  .thumb { flex: none; width: 80px; border-radius: 7px; overflow: hidden; border: 1.5px solid var(--ink); }
  .locked .thumb { border-color: var(--rule); }
  .ttl { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 1px; }
  .ttl b { font: 700 14px var(--f-mono); }
  .locked .ttl b { color: var(--muted); }
  .ttl small { font: 600 10px var(--f-mono); letter-spacing: .06em; text-transform: uppercase; color: var(--muted); }
  .ttl small.ok { color: var(--hero); }
  .ttl small.ready { color: var(--accent); }
  .lk { flex: none; display: grid; color: var(--muted); }
  .chev { flex: none; color: var(--accent); transition: transform .15s; }
  .chev.up { transform: rotate(180deg); }
  @media (prefers-reduced-motion: reduce) { .chev { transition: none; } }

  .pips { display: inline-flex; gap: 2px; }
  .pips i { width: 16px; height: 16px; border-radius: 50%; display: grid; place-items: center; font: 700 9px var(--f-mono); font-style: normal; color: var(--on-accent); border: 1.5px solid var(--surface); box-sizing: content-box; }
  .pips i.me { border-color: var(--ink); }

  .minis { display: flex; gap: 6px; }
  .mini { flex: 1; min-width: 0; display: flex; align-items: center; justify-content: center; gap: 5px; padding: 5px 4px; background: var(--bg); border-radius: 8px; }
  .mini.here { outline: 1.5px solid var(--hero); outline-offset: -1.5px; }
  .mini.shut { background: none; outline: 1.5px dashed var(--rule); outline-offset: -1.5px; }
  .dp.off { color: var(--muted); }
  .dp { display: inline-flex; align-items: center; gap: 2px; font: 700 10px var(--f-mono); white-space: nowrap; }
  .bossm { color: var(--enemy); }
  .bossm b { font: 700 10px var(--f-mono); }
  .bossm.done { color: var(--hero); }
  .bossm.ready { background: var(--accent); color: var(--on-accent); }

  .body { padding: 0 10px 12px; display: flex; flex-direction: column; gap: 10px; }
  .warden .body { padding-top: 10px; }
  .eyebrow { font: 700 10px var(--f-mono); letter-spacing: .14em; text-transform: uppercase; color: var(--enemy); }
  .bossbox { border-top: 1.5px solid var(--rule); padding-top: 10px; }
</style>
