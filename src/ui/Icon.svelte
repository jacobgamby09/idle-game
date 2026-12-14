<script lang="ts" module>
  // Tegnede navigationsikoner. Udstyr og valuta bruger spillets illustrationer fra hd.ts.
  const PATHS = {
    grid: '<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>',
    battle: '<path d="M4 4l11 11M12 18l6-6M16 16l3.5 3.5"/><path d="M20 4L9 15M6 12l6 6M8 16l-3.5 3.5"/>',
    overview: '<path d="M3 3l4 1 11 12-2 2L4 7zM14 20l6-6m-2.5 3.5L21 21M14.4 8.3 17 4l4-1-1 4-4.1 3.6M9 15l-2.5 2.5M4 14l6 6M3 21l3.5-3.5"/>',
    orbit: '<circle cx="12" cy="12" r="3"/><circle cx="5" cy="6" r="2"/><circle cx="19" cy="18" r="2"/><path d="M7 4.3A9.2 9.2 0 0 1 20.5 15M17 19.7A9.2 9.2 0 0 1 3.5 9"/>',
    arrow: '<path d="M4 12h16m-7-7 7 7-7 7"/>',
    chevron: '<path d="m9 5 7 7-7 7"/>',
    rows: '<rect x="3" y="3" width="18" height="7" rx="1.5"/><rect x="3" y="14" width="18" height="7" rx="1.5"/>',
    roster: '<rect x="3" y="3" width="18" height="9" rx="1.5"/><path d="M3 16h2m4 0h12M3 20h2m4 0h12"/>',
    coin: '<circle cx="12" cy="12" r="8"/><path d="M12 8v8M9.5 10.5h4a1.5 1.5 0 0 1 0 3h-3"/>',
    lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
    key: '<circle cx="8" cy="8" r="4"/><path d="M11 11l9 9M16 16l2.5-2.5M13.5 13.5l2-2"/>',
    relic: '<path d="M12 3l6 5-6 13-6-13z"/><path d="M6 8h12M12 3v18"/>',
    keystone: '<path d="M12 3l8 5v8l-8 5-8-5V8z"/><path d="M12 8l4 2.5v3L12 16l-4-2.5v-3z"/>',
    sword: '<path d="M14.5 4.5h5v5L9 20l-5-5z"/><path d="M6 13l5 5M3.5 20.5l2-2"/>',
    chest: '<path d="M7 4l5 2 5-2 3 3-2 3v10H6V10L4 7z"/>',
    amulet: '<path d="M6 3c0 6 3 8 6 8s6-2 6-8"/><path d="M12 11l4 5-4 5-4-5z"/>',
    shield: '<path d="M12 3l7 3v5c0 4.6-3 8-7 10-4-2-7-5.4-7-10V6z"/><path d="M12 7v9"/>',
    map: '<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z"/><path d="M9 4v14M15 6v14"/>',
    stats: '<path d="M5 20V11M12 20V5M19 20v-7"/>',
    options: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2"/>',
    logs: '<path d="M6 3h9l3 3v15H6z"/><path d="M9 10h6M9 14h6M9 18h4"/>',
    hero: '<circle cx="12" cy="7.5" r="3.5"/><path d="M5 21a7 7 0 0 1 14 0"/>',
    trophy: '<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M9 20h6"/>',
    boot: '<path d="M8 3h5v9l5 2a3 3 0 0 1 2 2.8V20H5v-4l3-2z"/><path d="M5 17h15"/>',
    heart: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
    flame: '<path d="M12 3c.6 3 4 4.6 4 8.6a4 4 0 0 1-8 0c0-1.6.7-2.7 1.5-3.4.4 1.2 1 1.8 1.6 1.8-.1-2.4-.4-4.6.9-7z"/><path d="M5 20h14"/>',
    mount: '<path d="M7 20v-8a5 5 0 0 1 10 0v8"/><path d="M4.5 20h5M14.5 20h5M7 15h2M15 15h2"/>',
    mark: '<path d="M12 3l8 9-8 9-8-9z"/><path d="M12 8.5l3 3.5-3 3.5-3-3.5z"/>',
    scroll: '<path d="M7 4h11v13a3 3 0 0 1-3 3H6a2 2 0 0 1-2-2v-1h10v1a2 2 0 0 0 2 2"/><path d="M7 4v12M10 8h5M10 12h5"/>',
    swap: '<path d="M5 9h13l-3-3M19 15H6l3 3"/>',
    skull: '<path d="M6 11a6 6 0 0 1 12 0v3l-2 1v3H8v-3l-2-1z"/><circle cx="9.5" cy="11.5" r="1.2"/><circle cx="14.5" cy="11.5" r="1.2"/>',
    clock: '<circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/>',
    double: '<rect x="4" y="9" width="9" height="9" rx="1.5"/><rect x="11" y="5" width="9" height="9" rx="1.5"/>',
    plus: '<rect x="5" y="5" width="14" height="14" rx="2"/><path d="M12 9v6M9 12h6"/>',
    wind: '<path d="M4 9h10a2.5 2.5 0 1 0-2.5-2.5M4 13h14a2.5 2.5 0 1 1-2.5 2.5M4 17h7"/>',
    book: '<path d="M5 5.5A2.5 2.5 0 0 1 7.5 3H19v15H7.5A2.5 2.5 0 0 0 5 20.5z"/><path d="M5 20.5A2.5 2.5 0 0 0 7.5 21H19v-3M9 7.5h6M9 11h4"/>',
    stairs: '<path d="M3 5h5v5h5v5h5v4h3"/><path d="M3 5v14"/>',
    // Bounties (en opgave på en tavle), Abilities (et lyn) og de fem abilities.
    board: '<rect x="5" y="6" width="14" height="14" rx="2"/><path d="M12 3v5M9 12h6M9 16h4"/>',
    ability: '<path d="M13 3L5 13.5h6L10 21l9-11.5h-6z"/>',
    apower: '<path d="M12 3l2.4 6.6L21 12l-6.6 2.4L12 21l-2.4-6.6L3 12l6.6-2.4z"/>',
    aflurry: '<path d="M4.5 19.5L10 5M10 19.5L15.5 5M15.5 19.5L19.5 9"/>',
    awind: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/><path d="M12 9.5v5M9.5 12h5"/>',
    abash: '<path d="M10 4l6 2.6V11c0 3.9-2.5 6.8-6 8.6-3.5-1.8-6-4.7-6-8.6V6.6z"/><path d="M19 8.5l2.2-1M19.5 12H22M19 15.5l2.2 1"/>',
    alust: '<path d="M12 3c3 4.5 6 7.6 6 11a6 6 0 0 1-12 0c0-3.4 3-6.5 6-11z"/><path d="M9.5 14a2.5 2.5 0 0 0 2.5 2.5"/>',
    // Chests: en kiste med låg og lås (ikonet 'chest' er en Chestplate).
    crate: '<path d="M4 10a4 4 0 0 1 4-4h8a4 4 0 0 1 4 4v8.5H4z"/><path d="M4 12h16M12 10.5v3.5"/>',
    star: '<path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9-4.3-4.1 5.9-.8z"/>',
    // Core Loop 2.0: de fire nye abilities, Mining (en hakke), The Forge (en ambolt) og en Gem.
    aexecute: '<path d="M5 5l14 14M19 5L5 19"/><circle cx="12" cy="12" r="3"/>',
    arush: '<path d="M4 12h9M4 7h6M4 17h6"/><path d="M13 6l6 6-6 6"/>',
    askin: '<path d="M12 3l7 3v5c0 4.6-3 8-7 10-4-2-7-5.4-7-10V6z"/><path d="M9 9h6M9 12.5h6M10.5 16h3"/>',
    aplunder: '<path d="M6 9h12l-1.5 10h-9z"/><path d="M9 9a3 3 0 0 1 6 0"/><circle cx="12" cy="14" r="1.6"/>',
    pick: '<path d="M4 9c4-4.5 12-4.5 16 0"/><path d="M12 6.5V21"/>',
    anvil: '<path d="M4 8h13a3 3 0 0 0 3-2v3a4 4 0 0 1-4 4h-1l1 5H8l1-5a5 5 0 0 1-5-5z"/><path d="M7 21h10"/>',
    // Cards & Booster Packs: to kort oven på hinanden.
    cards: '<rect x="3.5" y="6" width="10" height="14" rx="1.5" transform="rotate(-8 8.5 13)"/><rect x="10.5" y="4" width="10" height="14" rx="1.5" transform="rotate(8 15.5 11)"/>',
    gem: '<path d="M7 4h10l4 5-9 11L3 9z"/><path d="M3 9h18M9 4l-2 5 5 11 5-11-2-5"/>',
  } as const;
  export type IconName = keyof typeof PATHS;
</script>

<script lang="ts">
  import { hdIconUrl } from './art/hd';
  let { name, size = 22 }: { name: IconName; size?: number } = $props();
  const hd = $derived(hdIconUrl(name));
</script>

{#if hd}
  <img class="hd" src={hd} width={size} height={size} alt="" aria-hidden="true" />
{:else}
  <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" stroke-width="1.7"
    stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{@html PATHS[name]}</svg>
{/if}

<style>
  .hd { display: inline-block; flex: none; object-fit: contain; vertical-align: middle; }
</style>
