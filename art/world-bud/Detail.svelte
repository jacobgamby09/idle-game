<script lang="ts">
  // Zonens detalje, som den vises i alle fire bud: mobs med Send og bossen med krav og Challenge.
  // `only` viser en enkelt mob (Tavlens celler) eller kun bossen (Rutens porte).
  import SpriteIcon from '../../src/ui/SpriteIcon.svelte';
  import { xpEffect } from '../../src/ui/labels';
  import Bits, { DIFF } from './Bits.svelte';
  import { challenge, fill, heroesAt, model, send, type BossVM, type ZoneVM } from './model.svelte';

  let { zone = undefined, boss = undefined, only = undefined }: { zone?: ZoneVM; boss?: BossVM; only?: string } = $props();
  const hero = $derived(model.heroes[model.hero]!);
  const mobs = $derived(zone ? zone.mobs.filter(m => !only || m.id === only) : []);
  const b = $derived(boss ?? (only ? undefined : zone?.boss));
</script>

{#if mobs.length}
  <div class="mobs">
    {#each mobs as m (m.id)}
      {@const here = hero.at === m.id}
      {@const d = m.diff[model.hero] ?? 'deadly'}
      {@const xm = m.xm[model.hero] ?? 1}
      <button type="button" class="mob" class:here disabled={!zone?.open} onclick={() => send(m.id)}>
        <span class="m-main">
          <span class="m-name"><SpriteIcon id={m.art} /> {m.name}</span>
          {#each m.tags as t (t)}<span class="tag">{t}</span>{/each}
        </span>
        <span class="m-info">
          <span class="chip"><Bits kind="drop" slot={m.slot} tier={m.tier} /> <span class="muted">5%</span></span>
          <span class="diff {d}">{DIFF[d]}</span>
          {#if xm !== 1}<span class="xpm" class:up={xm > 1}>{xpEffect(xm)}</span>{/if}
          <Bits kind="pips" heroes={heroesAt(m.id).filter(i => i !== model.hero)} />
        </span>
        <span class="go" class:on={here}>{here ? 'Here' : `Send ${hero.name} ›`}</span>
      </button>
    {/each}
  </div>
{/if}

{#if b}
  <div class="boss" class:done={b.status === 'defeated'}>
    <div class="b-top">
      <span class="b-name"><SpriteIcon id={b.art} scale={1} /> {b.name}</span>
      {#if b.status === 'defeated'}<span class="chip ok">Defeated</span>
      {:else if b.status === 'locked'}<span class="chip">Locked</span>
      {:else}<span class="chip boss">{b.kind === 'warden' ? 'Warden' : 'Boss'}</span>{/if}
    </div>
    {#if b.status !== 'defeated'}
      {#if b.tags.length}<div class="tags">{#each b.tags as t (t)}<span class="tag">{t}</span>{/each}</div>{/if}
      <div class="reqs">
        {#each b.reqs as r (r.name)}
          <span class="rname">Kill {r.name}</span>
          <div class="meter" class:done={r.kills >= r.need}><i style="width:{Math.min(100, (r.kills / r.need) * 100)}%"></i></div>
          <span class="rnum" class:ok={r.kills >= r.need}>{r.kills}/{r.need}</span>
        {/each}
      </div>
      {#if b.status === 'ready'}
        <button type="button" class="btn primary block" onclick={() => challenge(b.id)}>Challenge with {hero.name}</button>
      {:else if b.status === 'requirements'}
        <button type="button" class="demo" onclick={() => fill(b.id)}>Mockup: fyld kravene, så bossen er klar</button>
      {/if}
    {/if}
  </div>
{/if}

<style>
  .mobs { display: flex; flex-direction: column; gap: 6px; }
  .mob { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 4px 10px; align-items: center; text-align: left; padding: 8px 10px; background: var(--bg); border: 1.5px solid var(--rule); border-radius: 10px; cursor: pointer; }
  .mob.here { border-color: var(--hero); }
  .mob:disabled { opacity: .5; cursor: not-allowed; }
  .m-main { grid-column: 1; display: flex; flex-wrap: wrap; gap: 4px 8px; align-items: center; }
  .m-name { font: 700 13px var(--f-mono); display: inline-flex; gap: 6px; align-items: center; }
  .m-info { grid-column: 1; display: flex; flex-wrap: wrap; gap: 4px 8px; align-items: center; font: 500 11px var(--f-mono); }
  .go { grid-column: 2; grid-row: 1 / span 2; font: 700 11px var(--f-mono); color: var(--on-accent); background: var(--accent); border-radius: 8px; padding: 7px 9px; white-space: nowrap; }
  .go.on { background: none; color: var(--hero); padding-inline: 4px; }
  .tag { font: 700 9px var(--f-mono); letter-spacing: .06em; text-transform: uppercase; color: var(--enemy); border: 1px solid currentColor; border-radius: 5px; padding: 1px 5px; white-space: nowrap; }
  .tags { display: flex; flex-wrap: wrap; gap: 4px; }
  .diff { font-weight: 700; }
  .diff.easy { color: var(--hero); } .diff.fair { color: var(--ink); } .diff.hard { color: var(--gold); } .diff.deadly { color: var(--enemy); }
  .xpm { font-weight: 700; color: var(--enemy); }
  .xpm.up { color: var(--hero); }

  .boss { display: flex; flex-direction: column; gap: 8px; padding: 10px; border: 1.5px solid var(--enemy); border-radius: 10px; background: var(--bg); }
  .boss.done { border-color: var(--rule); }
  .b-top { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
  .b-name { font: 700 13px var(--f-mono); display: inline-flex; gap: 6px; align-items: center; }
  .reqs { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; gap: 5px 8px; align-items: center; font: 500 11px var(--f-mono); }
  .rname { color: var(--muted); }
  .rnum { font-variant-numeric: tabular-nums; }
  .rnum.ok { color: var(--hero); }
  .meter { height: 5px; background: var(--rule); border-radius: 3px; overflow: hidden; }
  .meter i { display: block; height: 100%; background: var(--enemy); }
  .meter.done i { background: var(--hero); }
  .demo { align-self: flex-start; background: none; border: 1px dashed var(--gold); color: var(--gold); border-radius: 7px; padding: 4px 8px; font: 600 10px var(--f-mono); cursor: pointer; }
</style>
