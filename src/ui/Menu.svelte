<script lang="ts">
  import { nextUnlock } from '../core/index';
  import { game } from './game.svelte';
  import Icon, { type IconName } from './Icon.svelte';
  import type { Screen } from './screens';

  let { onopen, badges = {}, locked = {}, hidden = [] }: {
    onopen: (screen: Screen) => void;
    /** Mærker for beslutninger, der venter, fx "2" eller "NEW". */
    badges?: Partial<Record<Screen, string>>;
    /** Felter, der ikke er låst op endnu, med deres krav, fx "Hero Lv 14". De står tomme, så nye mekanikker kommer løbende. */
    locked?: Partial<Record<Screen, string>>;
    /** Felter, der ikke findes i den model, spillet kører (fx The Spire og Bounties i Core Loop 2.0). */
    hidden?: Screen[];
  } = $props();

  const GROUPS: { title: string; tiles: { id: Screen; label: string; icon: IconName }[] }[] = [
    // Modes er det, en helt kan sendes ud i (Jacobs gruppering, version 73: før lå de spredt på Permanent og This Prestige). Nye modes, fx Fishing, kommer her.
    { title: 'Modes', tiles: [
      { id: 'zones', label: 'Zones', icon: 'map' },
      { id: 'atlas', label: 'Atlas', icon: 'map' },
      { id: 'dungeons', label: 'Dungeons', icon: 'key' },
      { id: 'mining', label: 'Mining', icon: 'pick' },
    ] },
    // Upgrades er det, der gør heltene og kontoen stærkere. De fire sidste er sat på pause i 20-mobs runs og står kun i de ældre modeller.
    { title: 'Upgrades', tiles: [
      { id: 'hero', label: 'Heroes', icon: 'hero' },
      { id: 'gear', label: 'Gear', icon: 'sword' },
      { id: 'forge', label: 'Forge', icon: 'anvil' },
      { id: 'abilities', label: 'Abilities', icon: 'ability' },
      // Relics (version 90): hovedhjemmet for Relics og Keystones. Feltet følger Dungeons.
      { id: 'relics', label: 'Relics', icon: 'relic' },
      { id: 'cards', label: 'Cards', icon: 'cards' },
      { id: 'shop', label: 'Shop', icon: 'coin' },
      { id: 'mastery', label: 'Mastery', icon: 'trophy' },
      { id: 'ascension', label: 'Ascension', icon: 'star' },
      { id: 'bounties', label: 'Bounties', icon: 'board' },
      { id: 'chests', label: 'Chests', icon: 'crate' },
      { id: 'mounts', label: 'Mounts', icon: 'mount' },
    ] },
    { title: 'Miscellaneous', tiles: [
      { id: 'wiki', label: 'Wiki', icon: 'book' },
      { id: 'stats', label: 'Stats', icon: 'stats' },
      { id: 'options', label: 'Options', icon: 'options' },
      { id: 'logs', label: 'Logs', icon: 'logs' },
    ] },
  ];
  const next = $derived(nextUnlock(game));
</script>

<div class="view-in">
  <!-- The Spire står øverst for sig selv: rekorden er målestokken for, hvor langt man er, og dens Floors åbner felterne herunder. -->
  {#if !hidden.includes('dungeon')}
  <button type="button" class="dng" onclick={() => onopen('dungeon')}>
    <span class="ic">
      <Icon name="stairs" size={26} />
      {#if badges.dungeon}<span class="badge">{badges.dungeon}</span>{/if}
    </span>
    <span class="dtxt">
      <small>The Spire</small>
      <b>{game.dungeon.record ? `Floor ${game.dungeon.record}` : 'No floor yet'}</b>
      {#if next}<span>Next unlock · Floor {next.floor}</span>{/if}
    </span>
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>
  </button>
  {/if}

  {#each GROUPS as g (g.title)}
    <section class="grp">
      <div class="grp-title">{g.title}</div>
      <div class="tiles">
        {#each g.tiles.filter(x => !hidden.includes(x.id)) as t (t.id)}
          {#if locked[t.id]}
            <div class="tile locked" role="img" aria-label="Locked. Unlocks at {locked[t.id]}.">
              <span class="ic"><Icon name="lock" size={22} /></span>
              <span class="lbl">{locked[t.id]}</span>
            </div>
          {:else}
            <button type="button" class="tile" onclick={() => onopen(t.id)}>
              <span class="ic">
                <Icon name={t.icon} size={26} />
                {#if badges[t.id]}<span class="badge">{badges[t.id]}</span>{/if}
              </span>
              <span class="lbl">{t.label}</span>
            </button>
          {/if}
        {/each}
      </div>
    </section>
  {/each}
</div>

<style>
  .dng { display: flex; align-items: center; gap: 12px; width: 100%; padding: 10px 12px; background: var(--surface); border: 1.5px solid var(--ink); border-radius: 14px; cursor: pointer; text-align: left; color: var(--ink); }
  .dng .ic { flex: none; background: var(--bg); color: var(--accent); }
  .dng svg:last-child { flex: none; color: var(--muted); }
  .dtxt { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 1px; }
  .dtxt small { font: 700 10px var(--f-mono); letter-spacing: .14em; text-transform: uppercase; color: var(--muted); }
  .dtxt b { font: 700 18px var(--f-mono); font-stretch: 112.5%; font-variant-numeric: tabular-nums; line-height: 1.2; }
  .dtxt span { font: 600 11px var(--f-mono); color: var(--accent); }
  .grp { display: flex; flex-direction: column; gap: 10px; }
  .grp-title { font: 700 11px var(--f-mono); letter-spacing: .14em; text-transform: uppercase; color: var(--muted); border-bottom: 1px solid var(--rule); padding-bottom: 6px; }
  .tiles { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px 8px; }
  .tile { display: flex; flex-direction: column; align-items: center; gap: 6px; background: none; border: 0; padding: 0; cursor: pointer; min-width: 0; }
  .ic { position: relative; width: 58px; height: 58px; border: 1.5px solid var(--ink); border-radius: 14px; background: var(--surface); display: grid; place-items: center; }
  .badge { position: absolute; top: -7px; right: -7px; min-width: 20px; height: 20px; padding: 0 5px; border-radius: 999px; background: var(--accent); color: var(--on-accent); font: 700 10px/20px var(--f-mono); text-align: center; border: 2px solid var(--bg); box-sizing: content-box; }
  .lbl { font: 600 11px var(--f-mono); text-align: center; overflow-wrap: anywhere; }
  .tile.locked { cursor: default; color: var(--muted); }
  .tile.locked .ic { border: 1.5px dashed var(--rule); background: transparent; }
</style>
