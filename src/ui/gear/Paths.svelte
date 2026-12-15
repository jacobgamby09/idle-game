<script lang="ts">
  import type { SlotId } from '../../core/index';
  import { game, go } from '../game.svelte';
  import { hdHeroUrl } from '../art/hd';
  import Icon from '../Icon.svelte';
  import { gearArt, hall, hue, type Track } from './gear';

  let { tracks, inspect }: { tracks: Track[]; inspect: (id: SlotId, tier: number) => void } = $props();
</script>

<section aria-label="Tier paths">
  <div class="shared">
    <div class="portraits" aria-hidden="true">
      {#each game.heroes.slice(0, 2) as h, i (h.id)}
        <span class="hero-portrait"><img alt="" src={hdHeroUrl(i)} /></span>
      {/each}
    </div>
    Shared by all heroes
    <button type="button" class="forge" onclick={() => go('forge')}>The Forge <Icon name="chevron" size={14}/></button>
  </div>
  {#each tracks as item (item.id)}
    <article style:--tone={hue(item.best)} style:--hall={`url("${hall(item.id)}")`}>
      <button type="button" class="item" aria-label="{item.name}, best T{item.best}. View details" onclick={() => inspect(item.id,item.best || 1)}>
        {#key item.best}
          <span class="art"><img src={gearArt(item.id)} alt="" /></span>
        {/key}
        <span class="details">
          <strong>{item.name} <b style:color={hue(item.best)}>{item.best ? 'T' + item.best : '—'}</b></strong>
          {#if item.best}<span>{item.value} {item.label}</span>{:else}<span>Find on Atlas</span>{/if}
        </span>
        <span class="forecast">
          {#if item.after > item.best}
            <b class="ready"><i class="north-star"></i> T{item.after} ready</b>
          {:else if item.best >= item.cap}
            <b class="cap">{#if item.lift}<Icon name="lock" size={13}/> Forge Lv {item.lift}{:else}Max tier{/if}</b>
          {:else}
            <b>Next · T{item.best + 1}</b>
          {/if}
          <small>{#if item.best >= item.cap}Merge cap T{item.cap}{:else}{item.next} {item.label}{/if}</small>
        </span>
      </button>
      <div class="path" role="group" aria-label="{item.name} tiers">
        {#each item.tiers as row, i (row.t)}
          {@const active = row.t <= item.best}
          <button type="button" class="node" class:active class:available={row.available} class:chain={row.chain} class:best={item.best === row.t}
            class:connected={i % 5 !== 0} style:--tint={hue(row.t)} aria-label="{item.name} T{row.t}, {row.owned} owned{row.available ? ', merge ready' : ''}"
            onclick={() => inspect(item.id,row.t)}>
            <span class="gem">
              <svg viewBox="0 0 52 42" aria-hidden="true">
                <path d="M26 1 43 8 50 21 43 34 26 41 9 34 2 21 9 8Z" stroke="currentColor" stroke-width="1.25" fill="var(--stone)"/>
                <path d="M6 21 12 10 26 4 40 10 46 21M6 21 12 32 26 38 40 32 46 21" fill="none" stroke="currentColor" stroke-width=".8" opacity=".44"/>
              </svg>
              <b>T{row.t}</b>
              {#if row.available}
                <svg class="up" viewBox="0 0 14 12" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m2 6 5-4 5 4M2 10l5-4 5 4"/></svg>
              {/if}
            </span>
            <span class="count">
              {#if row.blocked}
                {#if item.lift}<Icon name="lock" size={11}/>{/if} ×{row.owned}
              {:else}
                {row.owned}<span>/{row.cost}</span>
              {/if}
            </span>
          </button>
        {/each}
      </div>
    </article>
  {/each}
</section>

<style>
  section { padding: 0 var(--gutter-r) 4px var(--gutter-l); }
  button { padding: 0; border: 0; cursor: pointer; background: none; }
  .shared, .forge, .item, strong, .count, .forecast b, .portraits { display: flex; align-items: center; }
  .shared { color: #c4cfeb; font-size: 13px; gap: 10px; padding: 0 0 6px; margin-top: -6px; }
  .forge { color: var(--gold); margin-left: auto; font-size: 13px; font-weight: 700; min-height: 42px; gap: 5px; }
  .portraits { padding-left: 2px; }
  .hero-portrait { width: 25px; height: 25px; box-shadow: 0 0 0 1px var(--rim),0 0 0 2px #0f172d; }
  .hero-portrait + .hero-portrait { margin-left: -5px; }
  .hero-portrait img { width: 41px; top: -1px; left: -9px; }
  article { background: linear-gradient(112deg,#172441,#111a33 75%); border-radius: 7px; margin-bottom: 8px; box-shadow: inset 0 0 0 1px #344361; overflow: hidden; }
  .item { position: relative; width: 100%; padding: 4px 12px 4px 8px; gap: 10px; text-align: left; min-height: 56px; isolation: isolate; }
  .item::before { content: ''; position: absolute; inset: 1px 0 0 1px; z-index: -1; background: linear-gradient(95deg,transparent 5%,#141e38ed 28%,#141e38 56%,#192541), var(--hall) left center / 56% auto no-repeat; border-radius: 6px 6px 0 0; }
  .art { width: 56px; height: 48px; display: grid; place-items: center; position: relative; flex: none; }
  .art::before { position: absolute; content: ''; inset: -5px; background: radial-gradient(color-mix(in srgb,var(--tone) 55%,transparent),transparent 70%); }
  .art img { height: 45px; width: 45px; object-fit: contain; filter: drop-shadow(0 2px 2px #05091a); }
  .details, .forecast { display: grid; gap: 3px; }
  strong { font: 600 23px/1 var(--f-title); gap: 7px; color: #fff3dc; }
  strong b { font: 800 13px var(--f-ui); }
  .details > span { font-size: 13px; font-weight: 600; }
  .forecast { margin-left: auto; justify-items: end; color: #c7d6ef; font-size: 12px; }
  .forecast b { gap: 5px; }
  .forecast .ready { color: var(--teal); }
  .forecast .cap { color: var(--gold); }
  .forecast small { color: var(--muted); font-size: 12px; text-align: right; }
  .path { padding: 2px 7px 7px; display: grid; grid-template-columns: repeat(5,minmax(0,1fr)); gap: 8px 0; background: linear-gradient(#0d142ca0,#111a3000); border-top: 1px solid #36456877; }
  .node { display: grid; position: relative; justify-items: center; gap: 2px; font-size: 12px; color: #93a2c2; isolation: isolate; padding: 3px 0 0; }
  .node.connected::before { content: ''; position: absolute; left: calc(-50% + 20px); width: calc(100% - 40px); height: 2px; top: 21px; background: #394763; z-index: -2; }
  .node.active::before { background: linear-gradient(90deg, #7185a7, var(--tint)); }
  .node.chain + .connected::before { background: var(--teal); box-shadow: 0 0 6px #62dabb65; }
  .gem { --stone: #111a31; width: 44px; height: 37px; display: grid; place-items: center; position: relative; }
  .gem > svg:first-child { position: absolute; inset: 0; width: 100%; height: 100%; color: #526284; }
  .gem b { position: relative; font-weight: 800; font-size: 12px; }
  .active .gem { color: var(--tint); --stone: color-mix(in srgb,var(--tint) 15%,#0a142d); }
  .active .gem > svg:first-child { color: var(--tint); }
  .best .gem { filter: drop-shadow(0 0 5px color-mix(in srgb,var(--tint) 40%,transparent)); }
  .available .gem { --stone: var(--teal); color: #10293a; filter: drop-shadow(0 0 5px #5feec647); }
  .available .gem > svg:first-child { color: #befff0; }
  .up { width: 13px; height: 11px; position: absolute; top: -6px; right: 0; color: var(--teal); filter: drop-shadow(0 1px 1px #061124); }
  .count { color: var(--muted); font-weight: 600; line-height: 1.25; }
  .active .count { color: #ebeffb; }
  .count span { color: var(--muted); }
  .available .count, .available .count span { color: var(--teal); }
  .count :global(svg) { margin-right: 3px; color: var(--gold); }
  @container (max-width: 364px) {
    .item { padding: 7px; gap: 7px; }
    .art, .art img { width: 40px; height: 40px; }
    strong { font-size: 21px; gap: 4px; }
    .details > span, .forecast, .forecast small { font-size: 11px; }
    .gem { width: 40px; }
    .shared, .forge { font-size: 12px; }
  }
  @media (prefers-reduced-motion: no-preference) {
    .art { animation: rise .4s ease-out; }
    @keyframes rise { from { transform: translateY(3px) scale(.8); } 55% { transform: scale(1.09); } }
  }
</style>
