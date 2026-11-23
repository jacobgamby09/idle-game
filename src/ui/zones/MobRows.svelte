<script lang="ts">
  // En zones mobs som rækker, der kan trykkes: navn og egenskaber, så loot, så sværhedsgrad og XP-effekt.
  // Bruges i Zones (den åbne zone) og i mob-arket på Battle, så en mob står ens begge steder.
  import { estimate, fmt, heroStats, soak, xpMult, type Difficulty, type Hero, type ZoneDef } from '../../core/index';
  import EnemyTags from '../EnemyTags.svelte';
  import { game } from '../game.svelte';
  import Icon, { type IconName } from '../Icon.svelte';
  import { slotDef, tierClass, xpEffect } from '../labels';
  import SpriteIcon from '../SpriteIcon.svelte';

  let { hero, zone, sendLabel = 'Send ›', onsend }: {
    hero: Hero; zone: ZoneDef;
    /** Teksten på knappen i rækken, når helten ikke står der. */
    sendLabel?: string;
    onsend: (mobId: string, name: string) => void;
  } = $props();

  const hs = $derived(heroStats(game, hero));
  /** Under et bossforsøg kan helten ikke flyttes. */
  const busy = $derived(hero.fight.mode !== 'farm');

  const ICON: Record<string, IconName> = { weapon: 'sword', armor: 'chest', amulet: 'amulet', shield: 'shield' };
  const DIFF: Record<Difficulty, string> = { easy: 'Easy', fair: 'Fair', hard: 'Hard', deadly: 'Deadly' };
</script>

<div class="mobs">
  {#each zone.mobs as m (m.id)}
    {@const e = estimate(game, hero, m.id, hs)}
    {@const here = hero.target === m.id}
    {@const others = game.heroes.filter(h => h !== hero && h.target === m.id)}
    {@const xm = xpMult(hero.level, m.level)}
    {@const hit = soak(hs.damage, m.armor * (1 - hs.pierce))}
    <button type="button" class="mob" class:here disabled={busy} onclick={() => onsend(m.id, m.name)}>
      <span class="m-main">
        <span class="m-name"><SpriteIcon id={m.id} /> {m.name}</span>
        <EnemyTags enemy={m} />
      </span>
      <span class="m-drop">
        <span class="chip drop">
          <Icon name={ICON[m.drop.slot]!} size={13} />
          {slotDef(m.drop.slot).item} <span class="tier {tierClass(m.drop.tier)}">T{m.drop.tier}</span>
          <!-- Én decimal, så en lille bonus til gear drops (trofæer, Fortune) kan ses: 5% bliver til 5.1%. -->
          <span class="muted">{+(m.drop.chance * hs.lootMult * 100).toFixed(1)}%</span>
        </span>
      </span>
      <span class="m-info">
        <span class="diff {e.difficulty}">{DIFF[e.difficulty]}</span>
        {#if xm !== 1}<span class="xpm" class:up={xm > 1}>{xpEffect(xm)}</span>{/if}
        <!-- Heltens slag mod Armor vises kun, når Armor tager en mærkbar del af det. -->
        {#if hit < hs.damage * 0.75}<span class="muted">· your hit {fmt(hs.damage)} → {fmt(hit)}</span>{/if}
        {#if others.length}<span class="muted">· {others.map(h => h.name).join(', ')} here</span>{/if}
      </span>
      <span class="go" class:on={here}>{here ? 'Here' : sendLabel}</span>
    </button>
  {/each}
</div>

<style>
  .mobs { display: flex; flex-direction: column; gap: 8px; }
  .mob { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 4px 10px; align-items: center; text-align: left; padding: 10px 12px; background: var(--bg); border: 1.5px solid var(--rule); border-radius: 12px; cursor: pointer; }
  .mob.here { border-color: var(--hero); }
  .mob:disabled { opacity: .5; cursor: not-allowed; }
  .m-main { grid-column: 1; display: flex; flex-wrap: wrap; gap: 6px 10px; align-items: center; }
  .m-name { font: 700 13px var(--f-mono); display: inline-flex; gap: 6px; align-items: center; }
  .m-drop { grid-column: 1; display: flex; }
  .m-info { grid-column: 1; display: flex; flex-wrap: wrap; gap: 4px 6px; font: 500 11px var(--f-mono); }
  .go { grid-column: 2; grid-row: 1 / span 3; font: 700 12px var(--f-mono); color: var(--on-accent); background: var(--accent); border-radius: 8px; padding: 7px 10px; white-space: nowrap; }
  .go.on { background: none; color: var(--hero); padding-inline: 4px; }
  .drop { font-weight: 600; }
  .diff { font-weight: 700; }
  .diff.easy { color: var(--hero); }
  .diff.fair { color: var(--ink); }
  .diff.hard { color: var(--gold); }
  .diff.deadly { color: var(--enemy); }
  .xpm { font-weight: 700; color: var(--enemy); }
  .xpm.up { color: var(--hero); }
</style>
