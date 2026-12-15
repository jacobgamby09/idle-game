<script lang="ts">
  import { tick } from 'svelte';
  import {
    ATLAS, atCap, atlasNode, bossDef, depthDef, dungeonFoe, fmt, mineBossDef, mobDef,
    runLen, runStart, xpToNext, zdDef, zdRoomCount, type Hero,
  } from '../../core/index';
  import { game, ui } from '../game.svelte';
  import { hdHeroUrl } from '../art/hd';
  import HeroCard from './HeroCard.svelte';

  const focused = $derived(game.heroes[ui.hero] ? ui.hero : 0);
  let stage: HTMLDivElement;

  async function follow(i: number) {
    ui.hero = i;
    await tick();
    stage.scrollIntoView({ block: 'start' });
  }

  function activity(h: Hero) {
    const f = h.fight;
    const hp = () => f.enemy ? `${Math.ceil(100 * f.enemy.hp / f.enemy.maxHp)}% HP` : 'Approaching';
    if (f.mode === 'mine') {
      const d = depthDef(h.mine);
      if (f.boss) return [mineBossDef(f.boss).name, f.wall ? 'Barricade' : hp(), 'Mine Boss'];
      const veins = game.mine.veins[d.depth - 1] ?? 0;
      const progress = veins >= d.veins && !game.defeated[d.boss.id] ? 'Boss ready' : `${fmt(veins)} veins`;
      return [d.name + ' Veins', progress, `Floor ${d.depth}`];
    }
    if (f.mode === 'dungeon') {
      const room = `Room ${f.room ?? 1}`;
      if (!f.delve) return ['The Spire', room, `Floor ${f.floor}`];
      return [zdDef(f.delve).name, dungeonFoe(f).guard ? 'Boss' : `${room}/${zdRoomCount(f.delve)}`, 'Dungeon'];
    }
    if (f.boss) return [bossDef(f.boss).name, hp(), 'Boss'];
    const n = ATLAS.on ? atlasNode(h.target) : null;
    const gauntlet = n?.size === 'notable';
    const value = gauntlet ? `Step ${f.run || runStart(game, h.target)}/${runLen(h.target)}` : atCap(h) ? 'Max level' : `${Math.floor(100 * h.xp / xpToNext(h.level))}% XP`;
    const best = game.runs.clears[h.target] ? 'Cleared' : `Best ${game.runs.best[h.target] ?? 0}`;
    const status = f.phase === 'dead' ? 'Reviving' : h.queue.length ? `${h.queue.length} queued` : gauntlet ? best : 'Farming';
    return [n?.name ?? mobDef(h.target).name, value, status];
  }
</script>

<div bind:this={stage}>
  {#key game.heroes[focused]!.id}
    <HeroCard index={focused} condensed />
  {/key}
</div>
<div class="party" role="group" aria-label="Choose a hero to follow">
  {#each game.heroes as h, i (h.id)}
    {@const [place, value, status] = activity(h)}
    <button type="button" class:miner={h.fight.mode === 'mine'} aria-pressed={i === focused} onclick={() => follow(i)}>
      <span class="hero-portrait" class:pixel={i >= 2}><img src={hdHeroUrl(i)} alt="" /></span>
      <span><b>{h.name} <small>Lv {h.level}</small></b><small>{place}</small></span>
      <span class="activity"><strong>{value}</strong><small>{status}</small></span>
    </button>
  {/each}
</div>

<style>
  .party { border-top: 1px solid var(--edge); }
  button { background: transparent; padding: 8px var(--gutter-r) 8px var(--gutter-l); display: flex; align-items: center; gap: 12px; width: 100%; min-height: 62px; border: 0; border-bottom: 1px solid var(--edge); cursor: pointer; text-align: left; }
  button[aria-pressed=true] { background: linear-gradient(100deg,#8c70462e,#202338); box-shadow: inset 3px 0 #f6cf83; color: var(--gold); }
  button[aria-pressed=false] .hero-portrait { box-shadow: 0 0 0 1px #7986a888; }
  .pixel img { width: 52px; left: -7px; top: -2px; image-rendering: pixelated; }
  .miner .hero-portrait { background: radial-gradient(ellipse at bottom,#9c4e3b,#1a2542); }
  span { display: grid; gap: 2px; }
  b { font: 600 19px/1.1 var(--f-title); }
  small { font: 500 12px/1.3 var(--f-ui); color: var(--muted); }
  .activity { margin-left: auto; text-align: right; white-space: nowrap; font-size: 13px; color: var(--teal); }
  .miner .activity { color: var(--gold); }
  @media (max-width: 360px) {
    button { gap: 9px; }
    small { font-size: 11px; }
    .activity { font-size: 12px; }
  }
</style>
