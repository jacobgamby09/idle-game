<script lang="ts">
  import {
    ATLAS, RELICS, SLOTS, abilitySlots, cardsOwned, cardsReady, forgeLevel,
    masteryTotals, nextUnlock, packsStored,
  } from '../core/index';
  import { game } from './game.svelte';
  import Icon, { type IconName } from './Icon.svelte';
  import { TITLES, type Screen } from './screens';
  import { hdBgUrl, hdHeroUrl, hdIconUrl } from './art/hd';
  import { CARD_ART } from './art/cards';
  import atlasArt from './art/assets/backgrounds/mode-atlas.webp';
  import portalArt from './art/assets/backgrounds/mode-portal.webp';

  let { onopen, badges = {}, locked = {}, hidden = [] }: {
    onopen: (screen: Screen) => void;
    /** Samme beslutninger som i bundbaren. */
    badges?: Partial<Record<Screen, string>>;
    /** Kravet vises også, før en aktivitet er åben. */
    locked?: Partial<Record<Screen, string>>;
    /** Skærme, der ikke findes i den aktuelle spilmodel. */
    hidden?: Screen[];
  } = $props();

  const modes: { id: Screen; art: string }[] = [
    { id: 'zones', art: hdBgUrl('meadow')! },
    { id: 'atlas', art: atlasArt },
    { id: 'dungeons', art: portalArt },
    { id: 'mining', art: hdBgUrl('mine')! },
  ];
  const upgrades: { id: Screen; icon: IconName; art?: string }[] = [
    { id: 'hero', icon: 'hero', art: hdHeroUrl(0) },
    { id: 'gear', icon: 'sword' },
    { id: 'cards', icon: 'cards' },
    { id: 'shop', icon: 'coin' },
    { id: 'abilities', icon: 'aflurry' },
    { id: 'relics', icon: 'relic', art: hdIconUrl('relic-bone')! },
    { id: 'forge', icon: 'anvil', art: CARD_ART.craft },
    { id: 'mastery', icon: 'mark' },
    { id: 'ascension', icon: 'star' },
    { id: 'bounties', icon: 'board' },
    { id: 'chests', icon: 'crate' },
    { id: 'mounts', icon: 'mount' },
  ];
  const tools: { id: Screen; icon: IconName }[] = [
    { id: 'wiki', icon: 'book' },
    { id: 'stats', icon: 'stats' },
    { id: 'options', icon: 'options' },
    { id: 'logs', icon: 'logs' },
  ];

  const next = $derived(nextUnlock(game));
  const count = (n: number, noun: string, plural = noun + 's') => `${n} ${n === 1 ? noun : plural}`;
  function status(id: Screen): string {
    const badge = badges[id];
    if (badge === 'NEW') return 'New';
    const hero = game.heroes[0]!;
    switch (id) {
      case 'hero':
        return game.heroes.length > 1 ? count(game.heroes.length, 'hero', 'heroes') : `${hero.name} · Lv ${hero.level}`;
      case 'gear': {
        if (badge) return count(Number(badge), 'merge') + ' ready';
        const best = Math.max(...SLOTS.map(s => game.gear[s.id].best));
        return best ? `Best tier ${best}` : 'No gear yet';
      }
      case 'cards': {
        if (badge === '!') return 'Starter Pack';
        const packs = ATLAS.on ? packsStored(game) : 0;
        const ready = cardsReady(game).length;
        return [packs && count(packs, 'pack'), ready && count(ready, 'upgrade')].filter(Boolean).join(' · ')
          || count(cardsOwned(game), 'card');
      }
      case 'abilities':
        if (badge === '!') return 'Empty slot';
        return badge ? count(Number(badge), 'upgrade') : count(abilitySlots(hero, game), 'slot');
      case 'relics':
        return `${RELICS.filter(r => (game.zd.relics[r.id] ?? 0) > 0).length} collected`;
      case 'forge':
        return badge ? count(Number(badge), 'upgrade') : `Best Lv ${Math.max(...SLOTS.map(s => forgeLevel(game, s.id)))}`;
      case 'mastery':
        return count(masteryTotals(game).earned, 'trophy', 'trophies');
      default:
        return badge ?? '';
    }
  }
</script>

<div class="menu">
  <header><h1>Menu</h1><span>World 1</span></header>

  {#if !hidden.includes('dungeon')}
    <button type="button" class="spire" onclick={() => onopen('dungeon')}>
      <Icon name="stairs" size={26} />
      <span>
        <b>The Spire · {game.dungeon.record ? `Floor ${game.dungeon.record}` : 'No floor yet'}</b>
        {#if next}<small>Next unlock · Floor {next.floor}</small>{/if}
      </span>
      {#if badges.dungeon}<strong>{badges.dungeon}</strong>{/if}
    </button>
  {/if}

  <section class="modes" aria-label="Modes">
    {#each modes.filter(m => !hidden.includes(m.id)) as { id, art } (id)}
      <button type="button" class="mode" disabled={!!locked[id]} onclick={() => onopen(id)}
        aria-label={locked[id] ? `${TITLES[id]}. Unlock at ${locked[id]}.` : undefined}>
        <img class="scene" class:atlas={id === 'atlas'} src={art} alt="" />
        {#if id === 'mining'}<span class="pick"><Icon name="pick" size={47} /></span>{/if}
        {#if locked[id]}
          <span class="lock"><Icon name="lock" size={14} /></span>
        {:else if badges[id]}
          <span class="badge">{badges[id]}</span>
        {/if}
        <span class="mode-label">
          {TITLES[id]}
          {#if locked[id]}<small>{locked[id]}</small>{/if}
        </span>
      </button>
    {/each}
  </section>

  <h2>Upgrades</h2>
  {#each upgrades.filter(t => !hidden.includes(t.id)) as { id, icon, art } (id)}
    <button type="button" class="upgrade" disabled={!!locked[id]} onclick={() => onopen(id)}
      aria-label={locked[id] ? `${TITLES[id]}. Unlock at ${locked[id]}.` : undefined}>
      <span class="art">
        {#if art}<img src={art} width="32" height="32" alt="" />{:else}<Icon name={icon} size={32} />{/if}
      </span>
      <b>{id === 'forge' ? 'Forge' : TITLES[id]}</b>
      {#if locked[id]}
        <span class="status">{locked[id]}<Icon name="lock" size={15} /></span>
      {:else}
        <span class="status" class:ready={!!badges[id]}>
          {status(id)}
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>
        </span>
      {/if}
    </button>
  {/each}

  <section class="tools" aria-label="Miscellaneous">
    {#each tools.filter(t => !hidden.includes(t.id)) as { id, icon } (id)}
      <button type="button" onclick={() => onopen(id)}>
        <Icon name={icon} size={20} />{TITLES[id]}
      </button>
    {/each}
  </section>
</div>

<style>
  .menu {
    display: flex;
    flex-direction: column;
    min-height: 100%;
    padding: 0 var(--gutter-r) 10px var(--gutter-l);
    background: linear-gradient(#111c37, #0a1021 58%);
    font: 500 14px/1.26 var(--f-ui);
    font-variant-numeric: tabular-nums;
  }
  header, h2, button { display: flex; align-items: center; }
  header { min-height: 58px; justify-content: space-between; }
  h1 { margin: 0; font: 600 33px/1 var(--f-title); letter-spacing: -.3px; }
  h2, header span { margin: 0; color: var(--gold); font: 700 11px/1.2 var(--f-ui); text-transform: uppercase; letter-spacing: 1.65px; }
  button { position: relative; justify-content: center; border: 0; background: none; padding: 0; }
  button:disabled { opacity: 1; }
  button:enabled { cursor: pointer; }
  button:enabled:active { filter: brightness(.88); }
  @media (hover: hover) {
    button:enabled:hover { filter: brightness(1.14); }
    .upgrade:enabled:hover { background: #88a6ff0b; }
  }

  .spire { padding: 10px 12px; gap: 12px; text-align: left; background: var(--panel); border: 1px solid var(--edge); border-radius: 6px; margin-bottom: 10px; }
  .spire span { flex: 1; }
  .spire small { display: block; color: var(--muted); }
  .spire strong { color: var(--teal); }
  .modes { display: grid; grid-auto-columns: minmax(0, 1fr); grid-auto-flow: column; gap: 8px; }
  .mode {
    height: 122px;
    border-radius: 6px;
    overflow: hidden;
    background: #101932;
    box-shadow: 0 2px 6px #05091c66;
    isolation: isolate;
    align-items: flex-end;
  }
  .mode::before, .mode::after { content: ''; position: absolute; inset: 0; }
  .mode::before { border-radius: inherit; z-index: 1; box-shadow: inset 0 0 0 1px #e8c98470; }
  .mode::after { z-index: -1; background: linear-gradient(transparent 30%, #0e122620 52%, #090f23fa 88%); }
  .mode:disabled::after { background: linear-gradient(transparent 23%, #0e122635 46%, #090f23fa 76%); }
  .scene { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; object-position: 25% center; z-index: -3; }
  .scene.atlas { object-position: center; }
  .pick { position: absolute; top: 26px; z-index: -2; filter: drop-shadow(0 2px 2px #0b0b21) drop-shadow(0 0 9px #ffa95788); }
  .mode-label { padding: 0 2px 11px; color: #fff4db; font: 600 20px/1 var(--f-title); text-shadow: 0 1px 4px #000; }
  .mode:disabled .mode-label { padding-bottom: 7px; }
  .mode small { display: block; margin-top: 3px; color: #d3ddf3; font: 500 11px/1.15 var(--f-ui); text-wrap: balance; }
  .lock, .badge { position: absolute; top: 8px; right: 8px; display: grid; place-items: center; min-width: 23px; height: 23px; border-radius: 20px; }
  .lock { background: #0a1023df; color: #e4e6f4; }
  .badge { padding: 0 5px; background: var(--teal); color: #090f23; font: 800 11px/1 var(--f-ui); box-shadow: 0 1px 4px #02061b90; }

  h2 { min-height: 38px; gap: 9px; }
  h2::before { content: ''; width: 10px; height: 10px; background: currentColor; clip-path: polygon(50% 0,61% 36%,100% 50%,61% 62%,50% 100%,38% 62%,0 50%,38% 36%); }
  h2::after { content: ''; height: 1px; flex: 1; background: linear-gradient(90deg, #c7a56870, transparent); }
  .upgrade { gap: 11px; min-height: 45px; padding: 4px 1px; flex: 1; border-bottom: 1px solid var(--edge); justify-content: flex-start; }
  .art { display: grid; place-items: center; flex: none; filter: drop-shadow(0 2px 2px #06081b); }
  .art :global(img) { object-fit: contain; image-rendering: auto; }
  .upgrade:disabled { color: var(--muted); }
  .upgrade:disabled .art { filter: grayscale(.8); opacity: .67; }
  .status { display: flex; align-items: center; gap: 7px; text-align: right; margin-left: auto; font-size: 13px; color: var(--muted); }
  .status :global(svg) { flex: none; color: #8e9abb; }
  .ready { color: var(--teal); }
  .ready::before { content: ''; width: 5px; height: 5px; border-radius: 50%; background: currentColor; box-shadow: 0 0 7px currentColor; flex: none; }
  .tools { padding-top: 8px; display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; }
  .tools button { flex-direction: column; gap: 4px; min-height: 47px; font-size: 12px; color: #c8d3ec; }
  .tools :global(svg) { color: #a8b7d2; }

  @media (max-width: 360px) {
    .mode-label { font-size: 18px; }
    .status { font-size: 12px; }
    .upgrade { gap: 8px; }
  }
</style>
