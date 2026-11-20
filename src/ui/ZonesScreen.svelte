<script lang="ts">
  // Zones: et overworld-kort som indgang. Et tryk på en zone åbner dens mobs og boss, og "Map" fører tilbage til kortet.
  import { WORLDS, ZONES, bossDef, estimate, fmt, heroStats, setTarget, soak, xpMult, zoneLevels, zoneOpen, type Difficulty } from '../core/index';
  import BossBlock from './BossBlock.svelte';
  import BountyStrip from './bounty/BountyStrip.svelte';
  import EnemyTags from './EnemyTags.svelte';
  import HeroSwitch from './HeroSwitch.svelte';
  import Icon, { type IconName } from './Icon.svelte';
  import SpriteIcon from './SpriteIcon.svelte';
  import WorldMap from './WorldMap.svelte';
  import { game, ui } from './game.svelte';
  import { slotDef, tierClass, xpEffect } from './labels';
  import { toast } from './toasts.svelte';

  const hero = $derived(game.heroes[Math.min(ui.hero, game.heroes.length - 1)]!);
  const hs = $derived(heroStats(game, hero));
  const ICON: Record<string, IconName> = { weapon: 'sword', armor: 'chest', amulet: 'amulet', shield: 'shield' };
  const warden = WORLDS[0]!.warden;

  /** Den zone, der er åben som detalje: en zones id, 'warden', eller null for kortet. */
  let picked = $state<string | null>(null);
  const zone = $derived(ZONES.find(z => z.id === picked) ?? null);
  let detail = $state<HTMLElement>();

  /** Et tryk på kortet. En låst zone kan ikke åbnes, men siger, hvad der skal til. */
  function pick(id: string) {
    if (id === 'warden') {
      if (zoneOpen(game, warden.zone)) picked = id;
      else toast(`<b>${warden.name}</b> waits beyond Caves`);
      return;
    }
    const z = ZONES.find(x => x.id === id);
    if (!z) return;
    if (zoneOpen(game, id)) picked = id;
    else toast(`<b>${z.name}</b> is locked · Defeat ${bossDef(z.unlockedBy!).name}`);
  }
  // Detaljen starter fra toppen.
  $effect(() => { if (picked) detail?.closest('.view')?.scrollTo({ top: 0 }); });

  /** Egenskaberne hos fjenderne i den valgte zone. Forklaringen vises kun for dem, zonen har. */
  const seen = $derived.by(() => {
    const all = zone ? [...zone.mobs, zone.boss] : picked === 'warden' ? [warden] : [];
    return { armor: all.some(e => e.armor > 0), swift: all.some(e => e.swift), regen: all.some(e => e.regen > 0), enrage: all.some(e => e.enrage) };
  });
  const DIFF: Record<Difficulty, string> = { easy: 'Easy', fair: 'Fair', hard: 'Hard', deadly: 'Deadly' };

  function send(mobId: string, name: string) {
    if (setTarget(game, hero, mobId)) toast(`<b>${hero.name}</b> is now hunting ${name}`);
  }
</script>

{#if picked === null}
  <div class="mapview">
    <div class="maphead">
      <div class="shead"><h1>Zones</h1><span class="sub">World 1 · This Prestige</span></div>
      <p class="sub">Drag the map to look around. Tap <b>Open</b> on a zone to see its mobs and send a hero there.</p>
      <BountyStrip screen="zones" />
    </div>
    <WorldMap onpick={pick} />
  </div>
{:else}
  <div class="view-in" bind:this={detail}>
    <div class="shead">
      <button type="button" class="back" onclick={() => (picked = null)}>‹ Map</button>
      <span class="sub">World 1 · This Prestige</span>
    </div>
    <BountyStrip screen="zones" />
    {#if seen.armor || seen.swift || seen.regen || seen.enrage}
      <p class="sub">
        {#if seen.armor}<b class="prop">Armor</b> is taken off each of your hits, so hit harder. {/if}
        {#if seen.swift}<b class="prop">Swift</b> enemies strike often, and Block softens every hit. {/if}
        {#if seen.regen}<b class="prop">Regen</b> enemies heal while you fight, so kill them fast. {/if}
        {#if seen.enrage}<b class="prop">Enrage</b> bosses hit harder the longer the fight lasts.{/if}
      </p>
    {/if}

    {#if zone}
      {@const z = zone}
      {@const lv = zoneLevels(z)}
      <HeroSwitch />
      <div class="you">
        <span>{hero.name}</span>
        <span>Hit <b>{fmt(hs.damage)}</b></span>
        <span><b>{hs.speed.toFixed(2)}</b>/s</span>
        <span>Health <b>{fmt(hs.maxHp)}</b></span>
        {#if hs.block > 0}<span>Block <b>{fmt(hs.block)}</b></span>{/if}
        {#if hs.critChance > 0}<span>Crit <b>{Math.round(hs.critChance * 100)}%</b> ×<b>{hs.critMult.toFixed(1)}</b></span>{/if}
        {#if hs.pierce > 0}<span>Pierce <b>{Math.round(hs.pierce * 100)}%</b></span>{/if}
      </div>

      <section class="card zone">
        <div class="zhead">
          <span class="zname">{z.name} <span class="zlv">Lv {lv.min}–{lv.max}</span></span>
          {#if game.defeated[z.boss.id]}<span class="chip ok">Cleared</span>{/if}
        </div>

        <div class="mobs">
          {#each z.mobs as m (m.id)}
            {@const e = estimate(game, hero, m.id, hs)}
            {@const here = hero.target === m.id}
            {@const others = game.heroes.filter(h => h !== hero && h.target === m.id)}
            {@const xm = xpMult(hero.level, m.level)}
            {@const hit = soak(hs.damage, m.armor * (1 - hs.pierce))}
            <div class="mob" class:here>
              <!-- Hver mob står ens: navn og egenskaber, så loot, så sværhedsgrad og XP. -->
              <div class="m-main">
                <span class="m-name"><SpriteIcon id={m.id} /> {m.name} <span class="mlv">Lv {m.level}</span></span>
                <EnemyTags enemy={m} />
              </div>
              <div class="m-drop">
                <span class="chip drop">
                  <Icon name={ICON[m.drop.slot]!} size={13} />
                  {slotDef(m.drop.slot).item} <span class="tier {tierClass(m.drop.tier)}">T{m.drop.tier}</span>
                  <!-- Én decimal, så en lille bonus til gear drops (trofæer, Fortune) kan ses: 5% bliver til 5.1%. -->
                  <span class="muted">{+(m.drop.chance * hs.lootMult * 100).toFixed(1)}%</span>
                </span>
              </div>
              <div class="m-info">
                <span class="diff {e.difficulty}">{DIFF[e.difficulty]}</span>
                {#if xm !== 1}<span class="xpm" class:up={xm > 1}>{xpEffect(xm)}</span>{/if}
                <!-- Heltens slag mod Armor vises kun, når Armor tager en mærkbar del af det. -->
                {#if hit < hs.damage * 0.75}<span class="muted">· your hit {fmt(hs.damage)} → {fmt(hit)}</span>{/if}
                {#if others.length}<span class="muted">· {others.map(h => h.name).join(', ')} here</span>{/if}
              </div>
              <button type="button" class="btn sm" class:primary={!here} disabled={here || hero.fight.mode === 'boss'}
                onclick={() => send(m.id, m.name)}>{here ? 'Here' : 'Send ' + hero.name}</button>
            </div>
          {/each}
        </div>

        <div class="bossbox"><BossBlock bossId={z.boss.id} compact /></div>
      </section>
    {:else}
      <section class="card zone warden">
        <div class="zhead"><span class="zname">World 1 Warden</span></div>
        <BossBlock bossId={warden.id} compact />
      </section>
    {/if}
  </div>
{/if}

<style>
  /* Kortet fylder hele skærmen under overskriften og ruller selv i begge retninger. */
  .mapview { height: 100%; display: flex; flex-direction: column; }
  .maphead { padding: 14px var(--gutter-r) 10px var(--gutter-l); display: flex; flex-direction: column; gap: 6px; }
  .back { background: none; border: 1.5px solid var(--ink); border-radius: 9px; padding: 5px 12px 5px 9px; font: 700 12px var(--f-mono); cursor: pointer; }
  .zone { padding: 12px; display: flex; flex-direction: column; gap: 10px; }
  .zhead { display: flex; justify-content: space-between; align-items: center; gap: 10px; }
  .prop { color: var(--enemy); font-weight: 700; }
  .you { display: flex; flex-wrap: wrap; gap: 4px 12px; font: 500 11px var(--f-mono); color: var(--muted); }
  .you span:first-child { font-weight: 700; color: var(--hero); }
  .you b { color: var(--ink); font-variant-numeric: tabular-nums; }
  .zname { font: 700 16px var(--f-mono); }
  .zlv, .mlv { font: 600 11px var(--f-mono); color: var(--muted); white-space: nowrap; }
  /* Understregningen af den mob, helten står på, skal kun gælde navnet. */
  .mlv { display: inline-block; }
  .xpm { font-weight: 700; color: var(--enemy); }
  .xpm.up { color: var(--hero); }
  .mobs { display: flex; flex-direction: column; }
  .mob { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 4px 10px; align-items: center; padding: 10px 0; border-top: 1px solid var(--rule); }
  .mob:first-child { border-top: 0; padding-top: 2px; }
  .m-main { grid-column: 1; display: flex; flex-wrap: wrap; gap: 6px 10px; align-items: center; }
  .m-name { font: 700 13px var(--f-mono); display: inline-flex; gap: 6px; align-items: center; }
  .m-drop { grid-column: 1; display: flex; }
  .m-info { grid-column: 1; display: flex; flex-wrap: wrap; gap: 4px 6px; font: 500 11px var(--f-mono); }
  .mob .btn { grid-column: 2; grid-row: 1 / span 3; }
  .mob.here .m-name { text-decoration: underline; text-underline-offset: 4px; text-decoration-thickness: 2px; }
  .drop { font-weight: 600; }
  .diff { font-weight: 700; }
  .diff.easy { color: var(--hero); }
  .diff.fair { color: var(--ink); }
  .diff.hard { color: var(--gold); }
  .diff.deadly { color: var(--enemy); }
  .bossbox { border-top: 1.5px solid var(--ink); padding-top: 10px; }
</style>
