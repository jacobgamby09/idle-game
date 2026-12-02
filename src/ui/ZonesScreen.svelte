<script lang="ts">
  // Zones: worldens zoner som faner øverst og ét samlet kort for den valgte zone (Jacobs valg 2. dec. 2026, version 74:
  // samme opbygning som Dungeons og Mining). Før var det en liste med ét kort pr. zone, som blev foldet ud (21. nov. 2026).
  // Kortet har zonens scene som banner, mobs som flade rækker (zones/MobRows.svelte) og bossen nederst.
  // Heltens tal står ikke her længere: de hører til på Heroes. Sværhedsgraden vises ikke (Jacobs ønske 24. nov. 2026).
  import { RUNS, WORLDS, bossDef, bossStatus, mobDef, reqProgress, setTarget, zoneDef, zoneOpen, type ZoneDef } from '../core/index';
  import BossBlock from './BossBlock.svelte';
  import BountyStrip from './bounty/BountyStrip.svelte';
  import HeroSwitch from './HeroSwitch.svelte';
  import Icon from './Icon.svelte';
  import { game, ui } from './game.svelte';
  import { HERO_PIPS } from './labels';
  import { toast } from './toasts.svelte';
  import MobRows from './zones/MobRows.svelte';
  import SceneStrip from './zones/SceneStrip.svelte';

  const world = WORLDS[0]!;
  const warden = world.warden;
  const hero = $derived(game.heroes[Math.min(ui.hero, game.heroes.length - 1)]!);

  /** Den valgte zone. Fra start den, den valgte helt står i, eller den, et unlock-kort peger på (ui.zone). */
  const home = () => mobDef(game.heroes[Math.min(ui.hero, game.heroes.length - 1)]!.target).zone;
  let pickId = $state<string>(ui.zone && zoneOpen(game, ui.zone) ? ui.zone : home());
  let seenHero = ui.hero;
  // Skifter man helt, vælges dens zone.
  $effect(() => {
    if (ui.hero === seenHero) return;
    seenHero = ui.hero;
    pickId = home();
  });
  // Et unlock-kort, der åbnes, mens man står her, vælger sin zone.
  $effect(() => {
    const want = ui.zone;
    if (!want) return;
    if (zoneOpen(game, want)) pickId = want;
    ui.zone = null;
  });
  const zone = $derived(world.zones.find(z => z.id === pickId && zoneOpen(game, z.id)) ?? world.zones[0]!);
  const index = $derived(world.zones.indexOf(zone));

  function send(mobId: string, name: string) {
    // En helt i minen står ikke på sin mob: et tryk på den sender helten tilbage dertil.
    if (hero.target === mobId && hero.fight.mode !== 'mine') return;
    if (setTarget(game, hero, mobId)) toast(`<b>${hero.name}</b> is now hunting ${name}`);
  }

  const fighting = (z: ZoneDef) => game.heroes.some(h => h.fight.mode === 'boss' && h.fight.boss === z.boss.id);
  /** Heltene, der står i zonen. En helt i minen står ikke i nogen zone. */
  const heroesIn = (z: ZoneDef) => game.heroes.map((h, i) => ({ h, i })).filter(x => x.h.fight.mode !== 'mine' && mobDef(x.h.target).zone === z.id);
  /**
   * Zonens fremgang i ét ord eller tal: klaret, boss i kamp, boss klar, eller hvor mange af zonens mobs der er klaret 20/20 ("1/3").
   * Uden 20-mobs runs (de ældre modeller) er det andelen af bossens kill-krav.
   */
  function progress(z: ZoneDef): { kind: '' | 'ok' | 'ready' | 'fight'; text: string } {
    const st = bossStatus(game, z.boss.id);
    if (st === 'defeated') return { kind: 'ok', text: '✓ Cleared' };
    if (fighting(z)) return { kind: 'fight', text: 'Boss fight' };
    if (st === 'ready') return { kind: 'ready', text: 'Boss ready' };
    if (RUNS.on) return { kind: '', text: `${z.mobs.filter(m => (game.runs.clears[m.id] ?? 0) > 0).length}/${z.mobs.length}` };
    const r = reqProgress(game, z.boss.id);
    return { kind: '', text: Math.round((r.reduce((sum, x) => sum + Math.min(1, x.kills / x.need), 0) / Math.max(1, r.length)) * 100) + '%' };
  }
  const now = $derived(progress(zone));

  const wardenSeen = $derived(zoneOpen(game, warden.zone));
  const wardenStatus = $derived(bossStatus(game, warden.id));
</script>

<div class="view-in">
  <div class="shead"><h1>Zones</h1><span class="sub">{world.name}</span></div>
  <BountyStrip screen="zones" />

  <HeroSwitch />

  <!-- Worldens zoner: navn, heltene, der står der, og fremgangen. En zone, der ikke er åben, viser bossen, der åbner den. -->
  <div class="pick" role="group" aria-label="Choose zone">
    {#each world.zones as z, i (z.id)}
      {#if zoneOpen(game, z.id)}
        {@const p = progress(z)}
        <button type="button" class="zt" aria-pressed={zone.id === z.id} onclick={() => (pickId = z.id)}>
          <b>{i + 1} · {z.name}</b>
          <span class="zl">
            <span class="stt {p.kind}">{p.text}</span>
            <span class="pips">
              {#each heroesIn(z) as x (x.h.id)}
                <i style="background:{HERO_PIPS[x.i % HERO_PIPS.length]}" title={x.h.name}>{x.h.name[0]}</i>
              {/each}
            </span>
          </span>
        </button>
      {:else}
        <div class="zt locked" role="img" aria-label="{z.name}: locked. Defeat {bossDef(z.unlockedBy!).name}.">
          <span class="zh"><b>{i + 1} · {z.name}</b><Icon name="lock" size={12} /></span>
          <span class="zl"><span class="stt one">{bossDef(z.unlockedBy!).name}</span></span>
        </div>
      {/if}
    {/each}
  </div>

  <!-- Den valgte zone som ét kort: scenen som banner, mobs som flade rækker og bossen nederst. -->
  <section class="zc" aria-label={zone.name}>
    <div class="banner">
      <SceneStrip zone={zone.id} h={30} />
      <div class="cap">
        <b>{index + 1} · {zone.name}</b>
        <span class={now.kind}>{now.kind === '' && RUNS.on ? `${now.text} cleared` : now.text}</span>
      </div>
    </div>
    <MobRows {hero} {zone} onsend={send} />
    <div class="zb"><BossBlock bossId={zone.boss.id} flat /></div>
  </section>

  <!-- The Warden er worldens port. Den er en rolig linje, til dens zone er åben, og et kort for sig derfra. -->
  {#if wardenSeen}
    <section class="wd" class:live={wardenStatus !== 'locked' && wardenStatus !== 'defeated'} aria-label={warden.name}>
      <BossBlock bossId={warden.id} flat />
    </section>
    <p class="next"><Icon name="lock" size={11} />World {world.id + 1} · {game.defeated[warden.id] ? 'Coming later' : `Defeat ${warden.name}`}</p>
  {:else}
    <p class="next"><Icon name="lock" size={11} />{warden.name} · Beyond {zoneDef(warden.zone).name}</p>
  {/if}
</div>

<style>
  /* Zonerne som faner: samme mønster som dybderne på Mining og de tre Dungeons. */
  .pick { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; }
  .zt { display: flex; flex-direction: column; gap: 4px; align-items: stretch; min-width: 0; padding: 8px 9px; border: 1.5px solid var(--rule); border-radius: 10px; background: var(--surface); color: var(--ink); text-align: left; cursor: pointer; }
  .zt b { font: 700 12px var(--f-mono); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .zh { display: flex; align-items: center; justify-content: space-between; gap: 4px; min-width: 0; }
  .zh b { min-width: 0; }
  .stt.one { display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .zl { display: flex; align-items: center; justify-content: space-between; gap: 4px; min-height: 15px; }
  .stt { display: inline-flex; align-items: center; gap: 4px; font: 600 10px var(--f-mono); color: var(--muted); font-variant-numeric: tabular-nums; min-width: 0; overflow-wrap: anywhere; }
  .stt.ok { color: var(--hero); }
  .stt.ready { color: var(--accent); }
  .stt.fight { color: var(--enemy); }
  .zt[aria-pressed="true"] { border-color: var(--accent); background: var(--accent-soft); }
  .zt.locked { border-style: dashed; background: transparent; color: var(--muted); cursor: default; }
  .pips { display: inline-flex; flex: none; }
  .pips i { width: 15px; height: 15px; border-radius: 50%; display: grid; place-items: center; font: 700 9px var(--f-mono); font-style: normal; color: var(--on-accent); }
  .pips i + i { margin-left: -3px; box-shadow: -1.5px 0 0 var(--surface); }

  /* Zonens kort: blød kant, og alt indeni er flade rækker med tynde skillelinjer. */
  .zc { background: var(--surface); border: 1px solid var(--rule); border-radius: 12px; overflow: hidden; }
  .banner { position: relative; }
  .banner::after { content: ''; position: absolute; inset: 0; background: linear-gradient(180deg, rgba(16, 12, 32, .1) 15%, rgba(16, 12, 32, .9)); pointer-events: none; }
  .cap { position: absolute; z-index: 1; left: 12px; right: 12px; bottom: 7px; display: flex; justify-content: space-between; align-items: baseline; gap: 10px; text-shadow: 0 1px 2px rgba(16, 12, 32, .9); }
  .cap b { font: 700 15px var(--f-mono); font-stretch: 112.5%; letter-spacing: .03em; color: #fff; }
  .cap span { font: 600 11px var(--f-mono); color: #d9d2f0; font-variant-numeric: tabular-nums; white-space: nowrap; }
  .cap span.ok { color: var(--hero); }
  .cap span.ready { color: #fff; }
  .cap span.fight { color: var(--enemy); }
  .zc :global(.mobs) { border-top: 1px solid var(--rule); }
  .zb { padding: 12px; border-top: 1.5px solid var(--rule); background: color-mix(in srgb, var(--bg) 45%, transparent); }

  .wd { padding: 10px 12px; border: 1px solid var(--rule); border-radius: 12px; }
  .wd.live { background: var(--surface); border-color: color-mix(in srgb, var(--enemy) 55%, var(--rule)); }
  .next { display: flex; align-items: center; justify-content: center; gap: 6px; margin: 0; font: 600 11px var(--f-mono); color: var(--muted); }
</style>
