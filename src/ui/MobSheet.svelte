<script lang="ts">
  // Mob-arket: et ark nedefra på Overview, hvor en helt kan sendes til en anden mob uden om Zones (Jacobs ønske 21. nov. 2026).
  // Det åbnes fra feltet med zone og mob på heltens kort (ui.mobSheet). Bossen står ikke her, kun i Zones.
  // Rækkerne er de samme som i den åbne zone i Zones (zones/MobRows.svelte).
  import { mobDef, openZones, setTarget } from '../core/index';
  import { game, go, ui } from './game.svelte';
  import { toast } from './toasts.svelte';
  import MobRows from './zones/MobRows.svelte';

  const index = $derived(Math.min(ui.mobSheet ?? 0, game.heroes.length - 1));
  const hero = $derived(game.heroes[index]!);
  const zones = $derived(openZones(game));
  /** Zonen, arket viser. Det åbner i den zone, helten står i. */
  let zoneId = $state(mobDef(game.heroes[Math.min(ui.mobSheet ?? 0, game.heroes.length - 1)]!.target).zone);
  const zone = $derived(zones.find(z => z.id === zoneId) ?? zones[0]!);
  /** En helt, der hakker på årer i minen, kan sendes direkte herfra. Kun en boss, en Mine Boss og en Dungeon låser den. */
  const mining = $derived(hero.fight.mode === 'mine' && !hero.fight.boss);
  const busy = $derived(hero.fight.mode !== 'farm' && !mining);

  const close = () => { ui.mobSheet = null; };
  function send(mobId: string, name: string) {
    if (hero.target === mobId && !mining) { close(); return; }
    if (setTarget(game, hero, mobId)) toast(`<b>${hero.name}</b> is now hunting ${name}`);
    close();
  }
  function zonesScreen() {
    close();
    go('zones', index);
  }

  let first: HTMLElement | undefined = $state();
  $effect(() => { first?.focus(); });
</script>

<svelte:window onkeydown={e => { if (e.key === 'Escape') close(); }} />

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div class="scrim" onclick={e => { if (e.target === e.currentTarget) close(); }}>
  <div class="sheet" role="dialog" aria-modal="true" aria-labelledby="mob-title">
    <span class="grip" aria-hidden="true"></span>
    <header>
      <div>
        <span class="eyebrow">Send {hero.name}</span>
        <b id="mob-title">Where to hunt</b>
      </div>
      <button type="button" class="btn sm" bind:this={first} onclick={close}>Close</button>
    </header>

    {#if zones.length > 1}
      <div class="seg" role="group" aria-label="Choose zone">
        {#each zones as z (z.id)}
          <button type="button" aria-pressed={zone.id === z.id} onclick={() => (zoneId = z.id)}>{z.name}</button>
        {/each}
      </div>
    {/if}

    {#if busy}<p class="sub">{hero.name} is {hero.fight.mode === 'dungeon' ? (hero.fight.delve ? 'in a Dungeon' : 'in the Spire') : hero.fight.mode === 'mine' ? 'fighting a Mine Boss' : 'fighting a boss'} and cannot move right now.</p>{/if}

    <!-- De samme flade rækker som i Zones, samlet i ét kort med blød kant. -->
    <div class="rows"><MobRows {hero} {zone} onsend={send} /></div>

    <button type="button" class="maplink" onclick={zonesScreen}>All zones and bosses ›</button>
  </div>
</div>

<style>
  .scrim { position: absolute; inset: 0; z-index: 35; display: flex; align-items: flex-end; background: rgba(17, 12, 32, .6); animation: fade .16s ease-out; }
  .sheet { width: 100%; max-height: 88%; overflow-y: auto; display: flex; flex-direction: column; gap: 10px; padding: 8px var(--gutter-r) 14px var(--gutter-l); background: var(--surface); border-top: 1.5px solid var(--ink); border-radius: 18px 18px 0 0; animation: rise .22s cubic-bezier(.2, .9, .3, 1); }
  @keyframes fade { from { opacity: 0; } }
  @keyframes rise { from { transform: translateY(60%); } }
  @media (prefers-reduced-motion: reduce) { .scrim, .sheet { animation: none; } }
  .grip { align-self: center; width: 40px; height: 4px; border-radius: 2px; background: var(--rule); }
  header { display: flex; justify-content: space-between; align-items: center; gap: 10px; }
  header div { display: flex; flex-direction: column; gap: 1px; }
  .eyebrow { font: 700 10px var(--f-mono); letter-spacing: .14em; text-transform: uppercase; color: var(--hero); }
  header b { font: 700 17px var(--f-mono); font-stretch: 112.5%; letter-spacing: .03em; }

  .rows { border: 1px solid var(--rule); border-radius: 12px; overflow: hidden; background: color-mix(in srgb, var(--bg) 45%, transparent); }
  .maplink { align-self: center; background: none; border: 0; padding: 6px 8px; font: 600 12px var(--f-mono); color: var(--accent); cursor: pointer; text-decoration: underline; text-underline-offset: 3px; }
</style>
