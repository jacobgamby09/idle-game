<script lang="ts">
  import {
    ATLAS, RELICS, SLOTS, abilitySlots, cardsOwned, cardsReady, forgeLevel,
    masteryTotals, nextUnlock, packsStored,
  } from '../core/index';
  import { game, ui } from './game.svelte';
  import Icon, { type IconName } from './Icon.svelte';
  import { TITLES, type Screen } from './screens';
  import { hdHeroUrl, hdIconUrl } from './art/hd';
  import { modes, orderModes, type Mode } from './modes';
  import { preferences, setFavorites } from './preferences.svelte';
  import { CARD_ART } from './art/cards';

  let { onopen, badges = {}, locked = {}, hidden = [] }: {
    onopen: (screen: Screen) => void;
    /** Samme beslutninger som i bundbaren. */
    badges?: Partial<Record<Screen, string>>;
    /** Kravet vises også, før en aktivitet er åben. */
    locked?: Partial<Record<Screen, string>>;
    /** Skærme, der ikke findes i den aktuelle spilmodel. */
    hidden?: Screen[];
  } = $props();

  const available = $derived(modes.filter(m => !hidden.includes(m.id)));
  const ordered = $derived(orderModes(available, preferences.favorites));
  const pending = $derived(ordered.slice(3).filter(m => !locked[m.id] && badges[m.id]).length);
  let draft = $state<Mode[] | null>(null);
  let chosen = $state<number | null>(null);
  const visible = $derived(draft ?? (ui.allActivities ? ordered : ordered.slice(0, 3)));

  function choose(i: number) {
    if (!draft) return;
    if (chosen === null || (i >= 3 && chosen >= 3)) {
      chosen = chosen === i ? null : i;
      return;
    }
    [draft[chosen], draft[i]] = [draft[i]!, draft[chosen]!];
    chosen = null;
  }
  function finish(save: boolean) {
    if (draft && save) setFavorites(draft.slice(0, 3).map(m => m.id));
    draft = null;
    chosen = null;
    if (save) ui.allActivities = false;
  }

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
        return count(masteryTotals(game).earned, 'tier', 'tiers') + ' earned';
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

  {#if draft}
    <div class="editbar">
      <button type="button" onclick={() => finish(false)}>Cancel</button>
      <b>Edit favorites</b>
      <button type="button" class="save" onclick={() => finish(true)}>Done</button>
    </div>
    <p role="status">{chosen === null ? 'Tap two cards to swap. The top three stay visible.' : chosen >= 3 ? 'Choose a favorite to replace.' : 'Choose a card to swap with ' + TITLES[draft[chosen]!.id] + '.'}</p>
  {/if}
  <section class="modes" class:editing={!!draft} aria-label="Activities">
    {#each visible as { id, art, icon }, i (id)}
      <button type="button" class="mode" class:selected={chosen === i} class:favorite={!!draft && i < 3}
        disabled={!draft && !!locked[id]} onclick={() => draft ? choose(i) : onopen(id)}
        aria-pressed={draft ? chosen === i : undefined}
        aria-label={draft ? (i < 3 ? `Favorite ${i + 1}, ` : '') + TITLES[id]
          : locked[id] ? `${TITLES[id]}. Unlock at ${locked[id]}.` : undefined}>
        <img class="scene" class:atlas={id === 'atlas'} src={art} alt="" />
        {#if icon}<span class="symbol"><Icon name={icon} size={47} /></span>{/if}
        {#if draft && i < 3}
          <span class="rank">{i + 1}</span>
        {:else if locked[id]}
          <span class="lock"><Icon name="lock" size={14} /></span>
        {:else if !draft && badges[id]}
          <span class="badge">{badges[id]}</span>
        {/if}
        <span class="mode-label">
          {TITLES[id]}
          {#if locked[id]}<small>{locked[id]}</small>{/if}
        </span>
      </button>
    {/each}
  </section>
  {#if ordered.length > 3 && !draft}
    <div class="manage">
      <button type="button" aria-expanded={ui.allActivities} onclick={() => ui.allActivities = !ui.allActivities}>
        {ui.allActivities ? 'Favorites only' : 'All activities (' + ordered.length + ')'}
        {#if !ui.allActivities && pending}<span class="dot" role="img" aria-label="{pending} more with updates"></span>{/if}
        <Icon name="chevron" size={15} />
      </button>
      <button type="button" onclick={() => draft = ordered.slice()}>Edit favorites</button>
    </div>
  {/if}

  <h2>Upgrades</h2>
  {#each upgrades.filter(t => !hidden.includes(t.id) && !available.some(m => m.id === t.id)) as { id, icon, art } (id)}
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
  .modes { display: grid; grid-template-columns: repeat(3,minmax(0,1fr)); gap: 8px; }
  .modes:has(> :nth-child(2):last-child) { grid-template-columns: repeat(2,minmax(0,1fr)); }
  .manage, .editbar { display: flex; justify-content: space-between; align-items: center; }
  .manage { border-bottom: 1px solid var(--edge); }
  .manage button, .editbar button { gap: 6px; min-height: 44px; font-size: 13px; font-weight: 700; color: var(--muted); }
  .manage button:first-child, .editbar .save { color: var(--gold); }
  .manage :global(svg) { transform: rotate(90deg); }
  .manage [aria-expanded=true] :global(svg) { transform: rotate(-90deg); }
  .dot { width: 7px; height: 7px; background: var(--teal); border-radius: 50%; }
  .editing .mode:not(.favorite)::before { box-shadow: inset 0 0 0 1px var(--edge); }
  .editing .favorite::before { box-shadow: inset 0 0 0 2px var(--gold); }
  .editing .mode.selected::before { box-shadow: inset 0 0 0 3px var(--teal), inset 0 0 24px #57ffce66; }
  .rank { position: absolute; top: 8px; left: 8px; width: 24px; height: 24px; display: grid; place-items: center; border-radius: 50%; background: var(--gold); color: var(--on-accent); font-weight: 800; }
  .selected .rank { background: var(--teal); }
  .editbar { border-top: 1px solid var(--edge); }
  p { color: var(--muted); margin: 0 0 12px; font-size: 13px; text-align: center; text-wrap: balance; }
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
  .symbol { position: absolute; top: 26px; z-index: -2; filter: drop-shadow(0 2px 2px #0b0b21) drop-shadow(0 0 9px #ffa95788); }
  .mode-label { padding: 0 2px 11px; color: #fff4db; font: 600 20px/1 var(--f-title); text-shadow: 0 1px 4px #000; }
  .mode:disabled .mode-label { padding-bottom: 7px; }
  .mode small { display: block; margin-top: 3px; color: #d3ddf3; font: 500 11px/1.15 var(--f-ui); text-wrap: balance; }
  .lock, .badge { position: absolute; top: 8px; right: 8px; display: grid; place-items: center; min-width: 23px; height: 23px; border-radius: 20px; }
  .lock { background: #0a1023df; color: #e4e6f4; }
  .badge { padding: 0 5px; background: var(--teal); color: #090f23; font: 800 11px/1 var(--f-ui); box-shadow: 0 1px 4px #02061b90; }

  h2 { min-height: 38px; gap: 9px; }
  h2::before { content: ''; width: 10px; height: 10px; background: currentColor; clip-path: polygon(50% 0,61% 36%,100% 50%,61% 62%,50% 100%,38% 62%,0 50%,38% 36%); }
  h2::after { content: ''; height: 1px; flex: 1; background: linear-gradient(90deg, #c7a56870, transparent); }
  .upgrade { gap: 11px; min-height: 45px; max-height: 72px; padding: 4px 1px; flex: 1; border-bottom: 1px solid var(--edge); justify-content: flex-start; }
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
