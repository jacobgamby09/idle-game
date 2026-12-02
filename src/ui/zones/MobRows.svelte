<script lang="ts">
  // En zones mobs som rækker, der kan trykkes: navn og egenskaber, og så loot.
  // Sværhedsgrad, XP-effekt og "your hit" stod her til 23. nov. 2026, hvor Jacob ville have al hjælpetekst væk.
  // En mob, der ikke er åben endnu (Jacobs valg 24. nov. 2026: kills på én mob åbner den næste), står som en silhuet med sit drop
  // og kravet som en bjælke. Dens egenskaber vises først, når den er åben, som hos en låst boss.
  // Bruges i Zones (den åbne zone) og i mob-arket på Battle, så en mob står ens begge steder.
  import { RUNS, fmt, heroStats, mobDef, mobGate, mobOpen, type Hero, type MobDef, type ZoneDef } from '../../core/index';
  import EnemyTags from '../EnemyTags.svelte';
  import { game } from '../game.svelte';
  import Icon, { type IconName } from '../Icon.svelte';
  import { slotDef, tierClass } from '../labels';
  import SpriteIcon from '../SpriteIcon.svelte';

  let { hero, zone, sendLabel = 'Send ›', onsend }: {
    hero: Hero; zone: ZoneDef;
    /** Teksten på knappen i rækken, når helten ikke står der. */
    sendLabel?: string;
    onsend: (mobId: string, name: string) => void;
  } = $props();

  const hs = $derived(heroStats(game, hero));
  /** En helt, der hakker på årer i minen, kan sendes direkte til en mob (version 73). */
  const mining = $derived(hero.fight.mode === 'mine' && !hero.fight.boss);
  /** Midt i et bossforsøg, et forsøg mod en Mine Boss eller en Dungeon kan helten ikke flyttes. */
  const busy = $derived(hero.fight.mode !== 'farm' && !mining);

  const ICON: Record<string, IconName> = { weapon: 'sword', armor: 'chest', amulet: 'amulet', shield: 'shield' };
</script>

{#snippet drop(m: MobDef)}
  <span class="chip drop">
    <Icon name={ICON[m.drop.slot]!} size={13} />
    {slotDef(m.drop.slot).item} <span class="tier {tierClass(m.drop.tier)}">T{m.drop.tier}</span>
    <!-- Én decimal, så en lille bonus til gear drops (trofæer, Fortune) kan ses: 5% bliver til 5.1%. -->
    <span class="muted">{+(m.drop.chance * hs.lootMult * 100).toFixed(1)}%</span>
  </span>
{/snippet}

<div class="mobs">
  {#each zone.mobs as m (m.id)}
    {@const gate = mobOpen(game, m.id) ? null : mobGate(game, m.id)}
    {#if gate}
      <div class="mob shut">
        <span class="m-main">
          <span class="m-name"><SpriteIcon id={m.id} shape /> {m.name}</span>
        </span>
        <span class="m-drop">{@render drop(m)}</span>
        <span class="lk"><Icon name="lock" size={15} /></span>
        <span class="m-req">
          <span class="rname">{RUNS.on ? `${mobDef(gate.mob).name} ${RUNS.len}/${RUNS.len}` : `Kill ${mobDef(gate.mob).name}`}</span>
          <span class="meter"><i style="width:{Math.min(100, (gate.kills / gate.need) * 100)}%"></i></span>
          <span class="rnum">{fmt(gate.kills)}/{fmt(gate.need)}</span>
        </span>
      </div>
    {:else}
      {@const here = hero.target === m.id && !mining}
      {@const others = game.heroes.filter(h => h !== hero && h.target === m.id && h.fight.mode !== 'mine')}
      <button type="button" class="mob" class:here disabled={busy} onclick={() => onsend(m.id, m.name)}>
        <span class="m-main">
          <span class="m-name"><SpriteIcon id={m.id} /> {m.name}</span>
          <EnemyTags enemy={m} />
        </span>
        <span class="m-drop">
          {@render drop(m)}
          <!-- 20-mobs runs: det bedste trin, mobben er nået til i ét run, eller at den er klaret 20/20. -->
          {#if RUNS.on}
            {@const cleared = (game.runs.clears[m.id] ?? 0) > 0}
            <span class="chip best" class:ok={cleared}>{cleared ? 'Cleared' : `Best ${game.runs.best[m.id] ?? 0}/${RUNS.len}`}</span>
          {/if}
        </span>
        {#if others.length}<span class="m-info"><span class="muted">{others.map(h => h.name).join(', ')} here</span></span>{/if}
        <span class="go" class:on={here}>{here ? 'Here' : sendLabel}</span>
      </button>
    {/if}
  {/each}
</div>

<style>
  .mobs { display: flex; flex-direction: column; gap: 8px; }
  .mob { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 4px 10px; align-items: center; text-align: left; padding: 10px 12px; background: var(--bg); border: 1.5px solid var(--rule); border-radius: 12px; cursor: pointer; }
  .mob.here { border-color: var(--hero); }
  .mob:disabled { opacity: .5; cursor: not-allowed; }
  .mob.shut { border-style: dashed; background: none; cursor: default; }
  .mob.shut .m-name { color: var(--muted); }
  .m-main { grid-column: 1; display: flex; flex-wrap: wrap; gap: 6px 10px; align-items: center; }
  .m-name { font: 700 13px var(--f-mono); display: inline-flex; gap: 6px; align-items: center; }
  .m-drop { grid-column: 1; display: flex; flex-wrap: wrap; gap: 6px; }
  .best { font-weight: 700; font-variant-numeric: tabular-nums; }
  .best.ok { color: var(--hero); border-color: var(--hero); }
  .m-info { grid-column: 1; display: flex; flex-wrap: wrap; gap: 4px 6px; font: 500 11px var(--f-mono); }
  .go { grid-column: 2; grid-row: 1 / span 2; font: 700 12px var(--f-mono); color: var(--on-accent); background: var(--accent); border-radius: 8px; padding: 7px 10px; white-space: nowrap; }
  .go.on { background: none; color: var(--hero); padding-inline: 4px; }
  .lk { grid-column: 2; grid-row: 1 / span 2; display: grid; color: var(--muted); padding-inline: 4px; }
  .m-req { grid-column: 1 / -1; display: grid; grid-template-columns: auto minmax(0, 1fr) auto; gap: 10px; align-items: center; margin-top: 4px; }
  .m-req .meter { display: block; }
  .rname { font: 600 11px var(--f-mono); color: var(--muted); }
  .rnum { font: 700 11px var(--f-mono); font-variant-numeric: tabular-nums; }
  .drop { font-weight: 600; }
</style>
