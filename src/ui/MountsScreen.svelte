<script lang="ts">
  // Mounts: worldens mount, dets level, hvad det giver, og hvem der rider det. Et mount findes som en sjælden mob i banen,
  // og hver gang man møder det igen, stiger det et level. Man ejer det i fællesskab, men kun én helt rider det ad gangen.
  // Skærmen viser sig, når det første mount er fundet.
  import { MOUNTS, WORLDS, canRide, mountChance, mountEffect, mountLevel, ride, rider, type Hero, type MountDef } from '../core/index';
  import Icon, { type IconName } from './Icon.svelte';
  import { G, LAYER_W, getScene } from './art/biomes';
  import { drawHdBg, hdBg, hdMountedHero } from './art/hd';
  import { mountArt } from './art/sprites';
  import { game, onFrame, save } from './game.svelte';
  import { toast } from './toasts.svelte';

  const pct = (v: number) => (Math.round(v * 1000) / 10).toString();
  const ROWS: { key: 'walk' | 'charge' | 'power'; name: string; desc: string; icon: IconName; show: (v: number) => string }[] = [
    { key: 'walk', name: 'Gallop', desc: 'Time between enemies', icon: 'boot', show: v => `−${pct(v)}%` },
    { key: 'charge', name: 'Charge', desc: 'The first hit of every fight', icon: 'sword', show: v => `×${v.toFixed(2)}` },
    { key: 'power', name: 'Bond', desc: 'Damage and Health', icon: 'heart', show: v => `+${pct(v)}%` },
  ];

  const odds = $derived(Math.round(1 / mountChance(game)).toLocaleString('en-US'));
  const found = $derived(MOUNTS.filter(m => mountLevel(game, m.id) > 0));
  const zone = (m: MountDef) => WORLDS.find(w => w.id === m.world)!.zones[0]!.id;
  const warden = (m: MountDef) => WORLDS.find(w => w.id === m.world)!.warden;

  /** Flytter mountet til en anden helt. Det kan ikke lade sig gøre midt i et bossforsøg. */
  function seat(h: Hero, m: MountDef) {
    if (!ride(game, h, m.id)) return;
    save();
    toast(`<b>${h.name}</b> now rides ${m.name}`);
  }

  const still = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const SCALE = 3, H = 50;
  /** Tegner mountet i spring foran sin world i High-Craft Pixel Art (med fallback). */
  function portrait(cv: HTMLCanvasElement, m: MountDef) {
    let t = 0;
    return onFrame((_dt, real) => {
      t += real;
      const cssW = cv.clientWidth, cssH = cv.clientHeight || H * SCALE;
      if (!cssW) return;
      const x = cv.getContext('2d');
      if (!x) return;
      const who = rider(game, m.id);
      const variant = who ? Math.max(0, game.heroes.indexOf(who)) : 0;
      const bgImg = hdBg(zone(m)), mountedImg = hdMountedHero(m.id, variant);
      if (bgImg && mountedImg) {
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        if (cv.width !== Math.round(cssW * dpr) || cv.height !== Math.round(cssH * dpr)) {
          cv.width = Math.round(cssW * dpr);
          cv.height = Math.round(cssH * dpr);
        }
        x.setTransform(dpr, 0, 0, dpr, 0, 0);
        x.imageSmoothingEnabled = false;
        const floorY = Math.round(cssH * 0.84);
        drawHdBg(x, bgImg, cssW, cssH, floorY, still ? 0 : t * 72);
        const gallop = still ? 0 : -Math.round(Math.abs(Math.sin(t * 10)) * 5);
        const mh = Math.round(cssH * 0.66);
        const mw = Math.round(mountedImg.naturalWidth * (mh / mountedImg.naturalHeight));
        x.drawImage(mountedImg, Math.round(cssW / 2 - mw / 2), floorY - mh + 3 + gallop, mw, mh);
        return;
      }
      const W = Math.ceil(cssW / SCALE);
      if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
      const sc = getScene(zone(m), W), art = mountArt(m.id, sc.sh, variant), gy = H - 6;
      x.imageSmoothingEnabled = false;
      x.drawImage(sc.sky, 0, gy - G);
      const off = still ? 0 : t * 60;
      for (const L of sc.layers) {
        let x0 = -(Math.floor(off * L.p) % LAYER_W);
        for (; x0 < W; x0 += LAYER_W) x.drawImage(L.c, x0, gy - G);
      }
      const fr = still ? 0 : Math.floor(t * 9) % 2;
      x.drawImage(art.ridden[fr]!, Math.round(W / 2 - art.rw / 2), gy - art.rh + (fr === 1 ? -1 : 0));
    });
  }
  function draw(cv: HTMLCanvasElement, m: MountDef) {
    const off = portrait(cv, m);
    return { destroy: off };
  }
</script>

<div class="view-in">
  <div class="shead"><h1>Mounts</h1><span class="sub">Permanent</span></div>
  <p class="sub">A mount is a rare find in battle. One hero rides it, and every time you meet it again it gains a level.</p>

  {#each found as m (m.id)}
    {@const level = mountLevel(game, m.id)}
    {@const now = mountEffect(m, level)}
    {@const next = level < m.maxLevel ? mountEffect(m, level + 1) : null}
    {@const claimed = (game.mastery.bosses[warden(m).id] ?? 0) > 0}
    {@const who = rider(game, m.id)}
    <section class="card mount">
      <canvas class="por" use:draw={m} aria-label="{m.name} with a hero riding"></canvas>
      <div class="head">
        <span class="name">{m.name}</span>
        <span class="chip lvl" class:max={!next}>{next ? `Lv ${level} / ${m.maxLevel}` : 'MAX'}</span>
      </div>
      <div class="pips" aria-hidden="true">
        {#each { length: m.maxLevel } as _, i (i)}<i class:on={i < level}></i>{/each}
      </div>

      {#if game.heroes.length > 1}
        <div class="ride">
          <span class="lab">Ridden by</span>
          <div class="seg" role="group" aria-label="Choose who rides {m.name}">
            {#each game.heroes as h (h.id)}
              <button type="button" aria-pressed={h.mount === m.id} disabled={h.mount !== m.id && !canRide(game, h, m.id)} onclick={() => seat(h, m)}>{h.name}</button>
            {/each}
          </div>
        </div>
        <p class="sub note">
          {#if game.heroes.some(h => h.fight.mode !== 'farm' && (h === who || !h.mount))}{m.name} can't change riders during a boss attempt or a dungeon attempt.
          {:else}Only the rider gets Gallop, Charge and Bond. Move {m.name} whenever you like.{/if}
        </p>
      {/if}

      <div class="rows">
        {#each ROWS as r (r.key)}
          <div class="row">
            <span class="ic"><Icon name={r.icon} size={20} /></span>
            <div class="body">
              <b>{r.name}</b>
              <span class="desc">{r.desc}</span>
            </div>
            <span class="val">
              {r.show(now[r.key])}
              {#if next}<span class="arrow">→</span><em>{r.show(next[r.key])}</em>{/if}
            </span>
          </div>
        {/each}
      </div>

      <ul class="src">
        <li class:done={!next}>
          <Icon name="map" size={14} />
          {#if next}
            <span>Roams World {m.world}. 1 in {odds} encounters is a {m.name}, and one hit catches it.</span>
          {:else}
            <span>At its highest level. It no longer shows up in battle.</span>
          {/if}
        </li>
        <li class:done={claimed}>
          <Icon name={claimed ? 'trophy' : 'lock'} size={14} />
          <span>{warden(m).name} gives a level the first time it falls{claimed ? ' · claimed' : ''}.</span>
        </li>
      </ul>
    </section>
  {/each}

  <p class="sub">Mounts are permanent. Each world has its own.</p>
</div>

<style>
  .mount { padding: 12px; display: flex; flex-direction: column; gap: 10px; border: 1.5px solid var(--gold); }
  .por { display: block; width: 100%; height: 150px; border-radius: 10px; border: 1px solid var(--rule); image-rendering: crisp-edges; image-rendering: pixelated; }
  .head { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; }
  .name { font: 700 18px var(--f-mono); }
  .lvl { font-variant-numeric: tabular-nums; }
  .lvl.max { color: var(--hero); border-color: var(--hero); }
  .pips { display: flex; gap: 4px; }
  .pips i { flex: 1 1 0; height: 6px; border-radius: 3px; background: var(--rule); }
  .pips i.on { background: var(--gold); }
  .ride { display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 12px; align-items: center; }
  .lab { font: 600 10px var(--f-mono); letter-spacing: .12em; text-transform: uppercase; color: var(--muted); white-space: nowrap; }
  .ride .seg button:disabled { color: var(--muted); cursor: not-allowed; }
  .note { margin: -4px 0 0; }
  .rows { display: flex; flex-direction: column; gap: 8px; }
  .row { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; gap: 12px; align-items: center; }
  .ic { width: 38px; height: 38px; display: grid; place-items: center; border-radius: 10px; background: var(--bg); border: 1px solid var(--rule); color: var(--gold); }
  .body { display: flex; flex-direction: column; gap: 1px; min-width: 0; }
  .body b { font: 700 13px var(--f-mono); }
  .desc { font-size: 12px; color: var(--muted); }
  .val { font: 600 12px var(--f-mono); font-variant-numeric: tabular-nums; white-space: nowrap; }
  .arrow { color: var(--muted); margin: 0 5px; }
  .val em { font-style: normal; color: var(--hero); }
  .src { list-style: none; margin: 0; padding: 10px 0 0; border-top: 1px solid var(--rule); display: flex; flex-direction: column; gap: 6px; font-size: 12px; color: var(--muted); }
  .src li { display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 8px; align-items: start; }
  .src li :global(svg) { margin-top: 2px; }
  .src li.done { color: var(--hero); }
</style>
