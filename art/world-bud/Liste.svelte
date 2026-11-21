<script lang="ts">
  // Bud 1 · Liste: ét kort pr. zone, det vigtigste på kortet, og et tryk folder zonen ud med mobs og boss.
  import SpriteIcon from '../../src/ui/SpriteIcon.svelte';
  import Bits from './Bits.svelte';
  import Detail from './Detail.svelte';
  import { bossPct, heroesAt, heroesIn, model, zoneOfMob, type WorldVM } from './model.svelte';

  let { w }: { w: WorldVM } = $props();
  /** Den zone, der er foldet ud. Fra start den, den valgte helt står i. */
  let openId = $state<string | null>(zoneOfMob(model.heroes[model.hero]!.at)?.id ?? null);
  const toggle = (id: string) => { openId = openId === id ? null : id; };
</script>

<div class="list">
  {#each w.zones as z, i (z.id)}
    {@const out = openId === z.id}
    <section class="z" class:locked={!z.open} class:out>
      <button type="button" class="head" disabled={!z.open} aria-expanded={out} onclick={() => toggle(z.id)}>
        <span class="thumb"><Bits kind="scene" biome={z.biome} h={20} dim={!z.open} /></span>
        <span class="ttl">
          <b>{i + 1} · {z.name}</b>
          {#if !z.open}<small class="lock">{z.lock}</small>
          {:else if z.boss.status === 'defeated'}<small class="ok">Cleared</small>
          {:else if z.boss.status === 'ready'}<small class="ready">Boss ready</small>
          {:else}<small>Boss {Math.round(bossPct(z.boss) * 100)}%</small>{/if}
        </span>
        <Bits kind="pips" heroes={heroesIn(z)} />
        {#if z.open}<svg class="chev" class:up={out} viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>{/if}
      </button>

      {#if z.open && !out}
        <!-- Lukket: zonens mobs som små felter (figur, drop og sværhedsgrad) og bossen på én linje. -->
        <div class="minis">
          {#each z.mobs as m (m.id)}
            <span class="mini {m.diff[model.hero]}" class:here={heroesAt(m.id).length > 0}>
              <SpriteIcon id={m.art} scale={1} />
              <Bits kind="drop" slot={m.slot} tier={m.tier} />
            </span>
          {/each}
          <span class="mini bossm" class:done={z.boss.status === 'defeated'} class:ready={z.boss.status === 'ready'}>
            <SpriteIcon id={z.boss.art} scale={1} />
            <b>{z.boss.status === 'defeated' ? '✓' : z.boss.status === 'ready' ? '!' : Math.round(bossPct(z.boss) * 100) + '%'}</b>
          </span>
        </div>
      {:else if out}
        <div class="body"><Detail zone={z} /></div>
      {/if}
    </section>
  {/each}

  <section class="z warden" class:locked={w.warden.status === 'locked'}>
    <div class="body"><Detail boss={w.warden} /></div>
  </section>
</div>

<style>
  .list { display: flex; flex-direction: column; gap: 10px; }
  .z { background: var(--surface); border: 1.5px solid var(--ink); border-radius: 12px; overflow: hidden; }
  .z.locked { border: 1.5px dashed var(--rule); background: transparent; }
  .head { width: 100%; display: flex; align-items: center; gap: 10px; padding: 8px 10px; background: none; border: 0; text-align: left; cursor: pointer; }
  .head:disabled { cursor: default; }
  .thumb { flex: none; width: 64px; border-radius: 7px; overflow: hidden; border: 1.5px solid var(--ink); }
  .locked .thumb { border-color: var(--rule); }
  .ttl { flex: 1; min-width: 0; display: flex; flex-direction: column; }
  .ttl b { font: 700 14px var(--f-mono); }
  .locked .ttl b { color: var(--muted); }
  .ttl small { font: 600 10px var(--f-mono); letter-spacing: .06em; text-transform: uppercase; color: var(--muted); }
  .ttl small.ok { color: var(--hero); }
  .ttl small.ready { color: var(--accent); }
  .chev { flex: none; color: var(--accent); transition: transform .15s; }
  .chev.up { transform: rotate(180deg); }

  .minis { display: flex; gap: 6px; padding: 0 10px 10px; }
  .mini { flex: 1; min-width: 0; display: flex; align-items: center; justify-content: center; gap: 5px; padding: 5px 4px; background: var(--bg); border-radius: 8px; border-bottom: 3px solid var(--rule); }
  .mini.easy { border-bottom-color: var(--hero); } .mini.fair { border-bottom-color: var(--ink); } .mini.hard { border-bottom-color: var(--gold); } .mini.deadly { border-bottom-color: var(--enemy); }
  .mini.here { outline: 1.5px solid var(--hero); outline-offset: -1.5px; }
  .bossm { border-bottom-color: var(--enemy); color: var(--enemy); }
  .bossm b { font: 700 10px var(--f-mono); }
  .bossm.done { border-bottom-color: var(--hero); color: var(--hero); }
  .bossm.ready { background: var(--accent); color: var(--on-accent); border-bottom-color: var(--accent); }
  .body { padding: 0 10px 10px; display: flex; flex-direction: column; gap: 8px; }
  .warden .body { padding-top: 10px; }
</style>
