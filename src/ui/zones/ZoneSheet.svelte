<script lang="ts">
  // Zonens ark på Zones (version 79): et ark nedefra, som åbnes af et tryk på en zone på ruten (ui.zoneSheet).
  // Øverst zonens scene som banner med navn og fremgang, så heltevælgeren (når der er flere helte), zonens mobs som flade rækker
  // (zones/MobRows.svelte) og zonens boss nederst med egenskaber, krav og Challenge.
  // Et tryk på en mob sender den valgte helt derhen og lukker arket. Siden version 80 er det her, en helt sendes til en anden mob:
  // mob-arket på Overview er væk.
  import { WORLDS, setTarget, zoneOpen } from '../../core/index';
  import BossBlock from '../BossBlock.svelte';
  import { game, ui } from '../game.svelte';
  import HeroSwitch from '../HeroSwitch.svelte';
  import { toast } from '../toasts.svelte';
  import MobRows from './MobRows.svelte';
  import SceneStrip from './SceneStrip.svelte';
  import { zoneProgress } from './zone';

  const zones = WORLDS.flatMap(w => w.zones);
  const zone = $derived(zones.find(z => z.id === ui.zoneSheet && zoneOpen(game, z.id)) ?? zones[0]!);
  const index = $derived(zones.indexOf(zone));
  const hero = $derived(game.heroes[Math.min(ui.hero, game.heroes.length - 1)]!);
  const now = $derived(zoneProgress(zone));
  /** En helt, der hakker på årer i minen, kan sendes direkte herfra. Kun en boss, en Mine Boss og en Dungeon låser den. */
  const mining = $derived(hero.fight.mode === 'mine' && !hero.fight.boss);
  const busy = $derived(hero.fight.mode !== 'farm' && !mining);

  const close = () => { ui.zoneSheet = null; };
  function send(mobId: string, name: string) {
    if (hero.target === mobId && !mining) { close(); return; }
    if (setTarget(game, hero, mobId)) toast(`<b>${hero.name}</b> is now hunting ${name}`);
    close();
  }

  let first: HTMLElement | undefined = $state();
  $effect(() => { first?.focus(); });
</script>

<svelte:window onkeydown={e => { if (e.key === 'Escape') close(); }} />

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div class="scrim" onclick={e => { if (e.target === e.currentTarget) close(); }}>
  <div class="sheet" role="dialog" aria-modal="true" aria-labelledby="zone-title">
    <span class="grip" aria-hidden="true"></span>
    <div class="banner">
      <SceneStrip zone={zone.id} h={32} />
      <div class="cap">
        <b id="zone-title">{index + 1} · {zone.name}</b>
        <span class:ok={now.done}>{now.done ? '✓ Cleared' : `${now.text} cleared`}</span>
      </div>
      <button type="button" class="btn sm x" bind:this={first} onclick={close}>Close</button>
    </div>

    <HeroSwitch />
    {#if busy}<p class="sub">{hero.name} is {hero.fight.mode === 'dungeon' ? 'in a Dungeon' : hero.fight.mode === 'mine' ? 'fighting a Mine Boss' : 'fighting a boss'} and cannot move right now.</p>{/if}

    <div class="rows"><MobRows {hero} {zone} onsend={send} /></div>
    <div class="zb"><BossBlock bossId={zone.boss.id} flat /></div>
  </div>
</div>

<style>
  .scrim { position: absolute; inset: 0; padding-top: var(--safe-t); z-index: 35; display: flex; align-items: flex-end; background: var(--scrim); animation: fade .16s ease-out; }
  .sheet { width: 100%; max-height: 92%; overflow-y: auto; display: flex; flex-direction: column; gap: 10px; padding: 8px var(--gutter-r) calc(14px + var(--safe-b)) var(--gutter-l); background: var(--sheet); border-top: 1px solid var(--rim); box-shadow: 0 -6px 24px #04081b66; border-radius: 18px 18px 0 0; animation: rise .22s cubic-bezier(.2, .9, .3, 1); }
  @keyframes fade { from { opacity: 0; } }
  @keyframes rise { from { transform: translateY(60%); } }
  @media (prefers-reduced-motion: reduce) { .scrim, .sheet { animation: none; } }
  .grip { align-self: center; width: 40px; height: 4px; border-radius: 2px; background: var(--rule); }

  /* Zonens scene som banner, med navnet og fremgangen i den mørke fade forneden og Close i hjørnet. */
  .banner { position: relative; border-radius: 12px; overflow: hidden; }
  .banner::after { content: ''; position: absolute; inset: 0; background: linear-gradient(180deg, rgba(16, 12, 32, .15) 10%, rgba(16, 12, 32, .9)); pointer-events: none; }
  .cap { position: absolute; z-index: 1; left: 12px; right: 12px; bottom: 7px; display: flex; justify-content: space-between; align-items: baseline; gap: 10px; text-shadow: 0 1px 2px rgba(16, 12, 32, .9); }
  .cap b { font: 700 16px var(--f-mono); font-stretch: 112.5%; letter-spacing: .03em; color: #fff; }
  .cap span { font: 600 11px var(--f-mono); color: #d9d2f0; font-variant-numeric: tabular-nums; white-space: nowrap; }
  .cap span.ok { color: var(--hero); }
  .x { position: absolute; z-index: 2; right: 8px; top: 8px; background: rgba(16, 12, 32, .72); }

  .rows { border: 1px solid var(--rule); border-radius: 12px; overflow: hidden; background: color-mix(in srgb, var(--bg) 45%, transparent); }
  .zb { padding: 12px; border: 1px solid var(--rule); border-radius: 12px; background: color-mix(in srgb, var(--bg) 45%, transparent); }
</style>
