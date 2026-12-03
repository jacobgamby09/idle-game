<script lang="ts">
  // Zones (version 79, efter Jacobs håndtegnede skitse 3. dec. 2026): hele worlden som én lodret rejse.
  //  - Hver zone er en række med to dele: zonens brede banner til venstre (navn, fremgang og heltene, der står der) og zonens Dungeon
  //    som en lille flise til højre, bundet til zonen med en kort streg. Et tryk på banneret åbner zonens ark (zones/ZoneSheet.svelte)
  //    med mobs og boss, og et tryk på flisen fører til Dungeons med den Dungeon valgt.
  //  - Mellem zonerne løber stien, og midt på den sidder zonens boss som en port: kravet, en Challenge-knap, eller et flueben på en mint sti.
  //  - Nederst står The Warden som rejsens slutkort.
  // Før var det faner øverst og ét kort for den valgte zone (version 74), og før det en liste, der blev foldet ud (21. nov. 2026).
  // Heltens tal står ikke her: de hører til på Heroes. Sværhedsgraden vises ikke (Jacobs ønske 24. nov. 2026).
  import {
    LOOP2, WORLDS, ZD, ZDUNGEONS, bossDef, bossStatus, mobDef, reqProgress, zdFree, zdGateName, zdOpen, zdWait, zoneDef, zoneOpen,
    type ZdId, type ZoneDef,
  } from '../core/index';
  import { DELVE_VISUALS } from './art/hd';
  import BossBlock from './BossBlock.svelte';
  import BountyStrip from './bounty/BountyStrip.svelte';
  import HeroSwitch from './HeroSwitch.svelte';
  import Icon from './Icon.svelte';
  import { game, go, ui } from './game.svelte';
  import { HERO_PIPS, clock } from './labels';
  import SpriteIcon from './SpriteIcon.svelte';
  import SceneStrip from './zones/SceneStrip.svelte';
  import { bossChampion, bossFighter, challengeBoss, zoneProgress } from './zones/zone';

  const world = WORLDS[0]!;
  const warden = world.warden;

  // Et unlock-kort for en ny zone åbner zonens ark.
  $effect(() => {
    const want = ui.zone;
    if (!want) return;
    if (zoneOpen(game, want)) ui.zoneSheet = want;
    ui.zone = null;
  });

  /** Heltene, der står i zonen. En helt i minen står ikke i nogen zone. */
  const heroesIn = (z: ZoneDef) => game.heroes.map((h, i) => ({ h, i })).filter(x => x.h.fight.mode !== 'mine' && mobDef(x.h.target).zone === z.id);

  /**
   * Zonens Dungeon-flise. Meadow viser Mossy Burrow, til Sunken Crypt åbner, og derefter Sunken Crypt:
   * er Mossy Burrow så klar igen, får flisen en prik, og et tryk fører til Mossy Burrow.
   */
  function tile(z: ZoneDef): { id: ZdId; go: ZdId; extra: boolean } | null {
    if (!ZD.on) return null;
    const main = ZDUNGEONS.find(d => d.zone === z.id && !d.free);
    const burrow = LOOP2.on && zoneDef('meadow').id === z.id ? ('burrow' as ZdId) : null;
    if (!main) return burrow ? { id: burrow, go: burrow, extra: false } : null;
    if (burrow && !zdOpen(game, main.id)) return { id: burrow, go: burrow, extra: false };
    const extra = !!burrow && zdOpen(game, burrow) && zdWait(game, burrow) === 0;
    return { id: main.id, go: extra ? burrow! : main.id, extra };
  }
  const zdName = (id: ZdId): string => (id === 'burrow' ? 'Mossy Burrow' : ZDUNGEONS.find(d => d.id === id)!.name);
  /** Klar til et run nu: en Key på hånden, eller Mossy Burrow uden pause. */
  const zdReady = (id: ZdId): boolean => zdOpen(game, id) && (zdFree(id) ? zdWait(game, id) === 0 : game.zd.keys > 0);
  function toDungeon(id: ZdId) {
    ui.dungeon = id;
    go('dungeons');
  }

  const wardenSeen = $derived(zoneOpen(game, warden.zone));
  const wardenStatus = $derived(bossStatus(game, warden.id));
</script>

<div class="view-in">
  <div class="shead"><h1>Zones</h1><span class="sub">{world.name}</span></div>
  <BountyStrip screen="zones" />

  <HeroSwitch />

  <div class="route">
    {#each world.zones as z, i (z.id)}
      {@const open = zoneOpen(game, z.id)}
      {@const p = zoneProgress(z)}
      {@const t = tile(z)}
      <div class="zrow" class:solo={!t}>
        {#if open}
          <button type="button" class="zone" onclick={() => (ui.zoneSheet = z.id)} aria-label="{z.name}: {p.done ? 'cleared' : `${p.text} cleared`}. Open">
            <SceneStrip zone={z.id} h={40} />
            <span class="pips">
              {#each heroesIn(z) as x (x.h.id)}
                <i style="background:{HERO_PIPS[x.i % HERO_PIPS.length]}" title={x.h.name}>{x.h.name[0]}</i>
              {/each}
            </span>
            <span class="prog" class:ok={p.done}>{p.done ? '✓ Cleared' : p.text}</span>
            <span class="cap"><b>{i + 1} · {z.name}</b><i aria-hidden="true">›</i></span>
          </button>
        {:else}
          <div class="zone shut" role="img" aria-label="{z.name}: locked. Defeat {bossDef(z.unlockedBy!).name}.">
            <SceneStrip zone={z.id} h={40} dim />
            <span class="prog"><Icon name="lock" size={12} /></span>
            <span class="cap"><b>{i + 1} · {z.name}</b></span>
          </div>
        {/if}

        {#if t}
          {@const dOpen = zdOpen(game, t.id)}
          {@const ready = zdReady(t.id)}
          {@const wait = zdWait(game, t.id)}
          {@const inside = game.heroes.map((h, k) => ({ h, k })).filter(x => x.h.fight.delve === t.id)}
          <span class="link" class:on={dOpen} aria-hidden="true"></span>
          {#if dOpen}
            <button type="button" class="dz {t.id}" class:ready onclick={() => toDungeon(t.go)}
              aria-label="{zdName(t.id)}{ready ? ': ready' : ''}{t.extra ? '. Mossy Burrow is ready' : ''}. Open Dungeons">
              <SceneStrip zone={DELVE_VISUALS[t.id].bg} h={40} />
              {#if t.extra}<i class="dot" title="Mossy Burrow is ready"></i>{/if}
              <span class="dst">
                {#if inside.length}
                  {#each inside as x (x.h.id)}<i class="pip" style="background:{HERO_PIPS[x.k % HERO_PIPS.length]}" title="{x.h.name} is inside">{x.h.name[0]}</i>{/each}
                {:else if zdFree(t.id)}
                  {#if wait > 0}{clock(wait)}{:else}Ready{/if}
                {:else}
                  <Icon name="key" size={11} />{game.zd.keys}
                {/if}
              </span>
              <b>{zdName(t.id)}</b>
            </button>
          {:else}
            <div class="dz shut" role="img" aria-label="{zdName(t.id)}: locked. {zdGateName(t.id)}.">
              <SceneStrip zone={DELVE_VISUALS[t.id].bg} h={40} dim />
              <span class="dst"><Icon name="lock" size={11} /></span>
              <b>{zdName(t.id)}</b>
            </div>
          {/if}
        {/if}
      </div>

      <!-- Stien til det næste stop, med zonens boss som port midt på. -->
      {@const st = bossStatus(game, z.boss.id)}
      {@const fighter = bossFighter(z.boss.id)}
      <div class="gate {st}" class:fight={!!fighter}>
        <span class="path" aria-hidden="true"></span>
        {#if st === 'defeated'}
          <span class="pill done"><span class="fig"><SpriteIcon id={z.boss.id} scale={1} /></span>{z.boss.name}<i aria-hidden="true">✓</i><span class="sr">defeated</span></span>
        {:else if fighter}
          <span class="pill go still"><span class="fig"><SpriteIcon id={z.boss.id} scale={1} /></span>{fighter.name} is fighting…</span>
        {:else if st === 'ready'}
          <button type="button" class="pill go" disabled={!bossChampion(z.boss.id)} onclick={() => challengeBoss(z.boss.id)}>
            <span class="fig"><SpriteIcon id={z.boss.id} scale={1} /></span>Challenge {z.boss.name}
          </button>
        {:else if st === 'requirements'}
          {@const r = reqProgress(game, z.boss.id).find(x => !x.done)}
          <button type="button" class="pill req" onclick={() => (ui.zoneSheet = z.id)} aria-label="{z.boss.name}: {r ? `${mobDef(r.mob).name} ${r.kills} of ${r.need}` : ''}. Open {z.name}">
            <span class="fig"><SpriteIcon id={z.boss.id} scale={1} /></span>{z.boss.name}{#if r}<em>{mobDef(r.mob).name} {r.kills}/{r.need}</em>{/if}
          </button>
        {:else}
          <span class="pill shut"><span class="fig"><SpriteIcon id={z.boss.id} scale={1} shape /></span>{z.boss.name}<Icon name="lock" size={11} /></span>
        {/if}
      </div>
    {/each}

    <!-- The Warden er rejsens slutkort: en dæmpet linje, til dens zone er åben, og et kort med krav og Challenge derfra. -->
    {#if wardenSeen}
      <section class="wd" class:live={wardenStatus === 'ready' || wardenStatus === 'requirements'} class:won={wardenStatus === 'defeated'} aria-label={warden.name}>
        <BossBlock bossId={warden.id} flat />
      </section>
    {:else}
      <div class="wd shut" role="img" aria-label="{warden.name}: locked">
        <span class="fig"><SpriteIcon id={warden.id} scale={1} shape /></span><b>{warden.name}</b><Icon name="lock" size={13} />
      </div>
    {/if}
  </div>
  {#if game.defeated[warden.id]}<p class="next"><Icon name="lock" size={11} />World {world.id + 1} · Coming later</p>{/if}
</div>

<style>
  .route { display: flex; flex-direction: column; }

  /* En zone-række: banneret, den korte streg og Dungeon-flisen. */
  .zrow { display: grid; grid-template-columns: minmax(0, 1fr) 10px 84px; align-items: stretch; }
  .zrow.solo { grid-template-columns: minmax(0, 1fr); }
  .zone { position: relative; display: block; min-width: 0; height: 80px; padding: 0; border: 0; border-radius: 12px; overflow: hidden; background: #110c20; color: #fff; text-align: left; cursor: pointer; box-shadow: 0 0 0 1px rgb(65 54 106 / .55); }
  /* Billedet falmer ned i mørket, så teksten står roligt, og der er ingen lys ramme om det. */
  .zone::after { content: ''; position: absolute; inset: 0; background: linear-gradient(180deg, rgba(16, 12, 32, .05) 12%, rgba(16, 12, 32, .55) 58%, rgba(16, 12, 32, .92)); pointer-events: none; }
  .zone:active { filter: brightness(1.12); }
  .zone.shut { cursor: default; box-shadow: none; outline: 1.5px dashed var(--rule); outline-offset: -1.5px; }
  .zone.shut::after { background: rgba(16, 12, 32, .5); }
  .cap { position: absolute; z-index: 1; left: 12px; right: 10px; bottom: 8px; display: flex; justify-content: space-between; align-items: baseline; gap: 8px; text-shadow: 0 1px 2px rgba(16, 12, 32, .9); }
  .cap b { font: 700 16px var(--f-mono); font-stretch: 112.5%; letter-spacing: .03em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; min-width: 0; }
  .shut .cap b { color: var(--muted); }
  .cap > i { font: 400 18px/1 var(--f-mono); font-style: normal; opacity: .65; }
  /* Fremgangen står i banners øverste højre hjørne på en mørk bund, så den kan læses mod himlen. */
  .prog { position: absolute; z-index: 1; right: 8px; top: 8px; display: inline-flex; align-items: center; min-height: 20px; padding: 0 8px; border-radius: 10px; background: rgba(16, 12, 32, .72); font: 700 11.5px var(--f-mono); color: #e6e0f8; font-variant-numeric: tabular-nums; white-space: nowrap; }
  .prog.ok { color: var(--hero); }
  .shut .prog { color: var(--muted); background: rgba(16, 12, 32, .5); }
  .pips { position: absolute; z-index: 1; left: 10px; top: 8px; display: inline-flex; }
  .pips i, .pip { width: 18px; height: 18px; border-radius: 50%; display: grid; place-items: center; font: 700 10px var(--f-mono); font-style: normal; color: var(--on-accent); box-shadow: 0 0 0 1.5px rgba(16, 12, 32, .85); }
  .pips i + i { margin-left: -3px; }

  /* Den korte streg og Dungeon-flisen. */
  .link { align-self: center; height: 0; border-top: 2px dashed var(--rule); }
  .link.on { border-top: 2px solid color-mix(in srgb, var(--key) 55%, var(--rule)); }
  .dz { position: relative; display: flex; flex-direction: column; justify-content: space-between; min-width: 0; height: 80px; padding: 6px 6px 7px; border: 0; border-radius: 12px; overflow: hidden; background: #110c20; color: #fff; text-align: left; cursor: pointer; box-shadow: 0 0 0 1px rgb(65 54 106 / .55); }
  .dz :global(canvas) { position: absolute; inset: 0; height: 100% !important; object-fit: cover; }
  .dz::after { content: ''; position: absolute; inset: 0; background: linear-gradient(180deg, rgba(16, 12, 32, .35), rgba(16, 12, 32, .86)); pointer-events: none; }
  /* Mossy Burrow låner Meadows billede, så den er mørkere og køligere end zonen ved siden af. */
  .dz.burrow :global(canvas) { filter: saturate(.55) brightness(.6) hue-rotate(18deg); }
  .dz > b, .dst, .dot { position: relative; z-index: 1; }
  .dz > b { font: 700 10px/1.12 var(--f-mono); letter-spacing: .01em; text-shadow: 0 1px 2px rgba(16, 12, 32, .9); }
  .dst { align-self: flex-end; display: inline-flex; align-items: center; gap: 3px; min-height: 18px; padding: 0 5px; border-radius: 9px; background: rgba(16, 12, 32, .7); font: 700 10px var(--f-mono); color: var(--muted); font-variant-numeric: tabular-nums; }
  .dz.ready { box-shadow: 0 0 0 1.5px var(--key), 0 0 10px color-mix(in srgb, var(--key) 45%, transparent); }
  .dz.ready .dst { color: var(--key); }
  .dz.shut { cursor: default; box-shadow: none; outline: 1.5px dashed var(--rule); outline-offset: -1.5px; }
  .dz.shut::after { background: rgba(16, 12, 32, .55); }
  .dz.shut > b { color: var(--muted); }
  .dz .pip { width: 16px; height: 16px; font-size: 9px; }
  .dot { position: absolute; left: 7px; top: 7px; width: 9px; height: 9px; border-radius: 50%; background: var(--hero); box-shadow: 0 0 0 2px rgba(16, 12, 32, .8), 0 0 7px var(--hero); }

  /* Stien og boss-porten. Stien er stiplet, til bossen er faldet, og mint derfra. */
  .gate { position: relative; height: 46px; display: flex; align-items: center; padding-left: 12px; }
  .path { position: absolute; left: 30px; top: 0; bottom: 0; border-left: 2px dashed var(--rule); }
  .gate.defeated .path { border-left: 2px solid var(--hero); }
  .gate.ready .path { border-left: 2px solid color-mix(in srgb, var(--enemy) 70%, var(--rule)); }
  .pill { position: relative; z-index: 1; display: inline-flex; align-items: center; gap: 7px; min-height: 30px; max-width: 100%; padding: 2px 12px 2px 5px; border-radius: 999px; border: 1.5px solid var(--rule); background: var(--bg); color: var(--muted); font: 700 11.5px var(--f-mono); white-space: nowrap; }
  .fig { display: grid; place-items: center; width: 26px; height: 24px; flex: none; }
  .pill em { font-style: normal; font-weight: 600; color: var(--ink); font-variant-numeric: tabular-nums; }
  button.pill { cursor: pointer; }
  .pill.req { color: var(--muted); }
  .pill.shut { border-style: dashed; opacity: .8; }
  .pill.go { border-color: var(--enemy); background: var(--enemy); color: #1a0d12; font-size: 12.5px; padding-right: 14px; min-height: 34px; box-shadow: 0 0 12px color-mix(in srgb, var(--enemy) 55%, transparent); }
  .pill.go:disabled { opacity: .55; cursor: not-allowed; box-shadow: none; }
  .pill.go.still { background: var(--bg); color: var(--enemy); box-shadow: none; }
  /* En boss, der er faldet, fylder ikke: navnet og et flueben på den mint sti. */
  .pill.done { min-height: 24px; border-color: color-mix(in srgb, var(--hero) 45%, var(--rule)); color: var(--muted); font-weight: 600; font-size: 11px; }
  .pill.done i { font-style: normal; color: var(--hero); font-weight: 700; }
  .pill.done .fig { height: 20px; }
  .sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }

  /* The Warden: rejsens slutkort. */
  .wd { padding: 10px 12px; border: 1px solid var(--rule); border-radius: 12px; }
  .wd.live { background: var(--surface); border-color: color-mix(in srgb, var(--enemy) 55%, var(--rule)); }
  .wd.won { border-color: color-mix(in srgb, var(--hero) 45%, var(--rule)); }
  .wd.shut { display: flex; align-items: center; gap: 10px; border-style: dashed; color: var(--muted); }
  .wd.shut b { flex: 1; font: 700 13px var(--f-mono); }
  .next { display: flex; align-items: center; justify-content: center; gap: 6px; margin: 0; font: 600 11px var(--f-mono); color: var(--muted); }
</style>
