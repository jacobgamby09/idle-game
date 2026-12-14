<script lang="ts">
  import {
    ATLAS, atlasNode, bossDef, conquered, depthDef, fmt, mineBossDef, mobDef, runLen, zdDef, type Hero,
  } from '../../core/index';
  import { game, ui } from '../game.svelte';
  import { hdHeroUrl } from '../art/hd';
  import { rates } from './stats.svelte';
  import HeroCard from './HeroCard.svelte';

  const focused = $derived(game.heroes[ui.hero] ? ui.hero : 0);

  function activity(h: Hero) {
    const f = h.fight, rate = rates[h.id];
    const perMin = (n = 0) => fmt(Math.round(n));
    const hp = () => f.enemy ? `${Math.ceil(100 * f.enemy.hp / f.enemy.maxHp)}% HP` : 'Approaching';
    if (f.mode === 'mine') {
      const d = depthDef(h.mine);
      if (f.boss) return [mineBossDef(f.boss).name, f.wall ? 'Barricade' : hp(), 'Mine Boss'];
      return [d.name + ' Veins', `${perMin(rate?.ore)} Ore / min`, `Floor ${d.depth}`];
    }
    if (f.mode === 'dungeon') {
      return [f.delve ? zdDef(f.delve).name : 'The Spire', `Room ${f.room ?? 1}`, f.delve ? 'Dungeon' : `Floor ${f.floor}`];
    }
    if (f.boss) return [bossDef(f.boss).name, hp(), 'Boss'];
    const n = ATLAS.on ? atlasNode(h.target) : null;
    const best = n?.size === 'notable' && !conquered(game, h.target) ? `Best ${game.runs.best[h.target] ?? 0}/${runLen(h.target)}` : null;
    const status = best ?? (f.phase === 'dead' ? 'Reviving' : h.queue.length ? `${h.queue.length} queued` : 'Farming');
    return [n?.name ?? mobDef(h.target).name, `${perMin(rate?.kills)} kills / min`, status];
  }
</script>

{#key game.heroes[focused]!.id}
  <HeroCard index={focused} condensed />
{/key}
<div class="party" role="group" aria-label="Choose a hero to follow">
  {#each game.heroes as h, i (h.id)}
    {@const [place, value, status] = activity(h)}
    <button type="button" class:miner={h.fight.mode === 'mine'} aria-pressed={i === focused} onclick={() => ui.hero = i}>
      <span class="hero-portrait" class:pixel={i >= 2}><img src={hdHeroUrl(i)} alt="" /></span>
      <span><b>{h.name} <small>Lv {h.level}</small></b><small>{place}</small></span>
      <span class="rate"><strong>{value}</strong><small>{status}</small></span>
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
  .rate { margin-left: auto; text-align: right; white-space: nowrap; font-size: 13px; color: var(--teal); }
  .miner .rate { color: var(--gold); }
  @media (max-width: 360px) {
    button { gap: 9px; }
    small { font-size: 11px; }
    .rate { font-size: 12px; }
  }
</style>
