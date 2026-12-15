<script lang="ts">
  import { ATLAS, MOBS, atlasNode, fmt, mineOpen, zoneOpen, type SlotId } from '../../core/index';
  import { dropSource, gearArt, hall, hue, type Track } from './gear';
  import Icon from '../Icon.svelte';
  import { game, go, ui } from '../game.svelte';

  let { tracks, chosen, select, one, inspect, burst }: {
    tracks: Track[]; chosen: SlotId; select: (id: SlotId) => void; burst: number;
    one: (id: SlotId, tier: number) => void; inspect: (id: SlotId, tier: number) => void;
  } = $props();
  const item = $derived(tracks.find(t => t.id === chosen) ?? tracks[0]!);
  const source = $derived(!item.best && ATLAS.on ? dropSource(game, item.id) : undefined);
  const forgeOpen = $derived(mineOpen(game));

  function showNode(id: string) {
    go('atlas');
    ui.atlasNode = id;
  }
</script>

<section class="armory" style:--tone={hue(item.best)} aria-label="Armory">
  <div class="hall" style:--hall={`url("${hall(item.id)}")`}>
    <div class="orb">
      <svg viewBox="-80 -80 160 160" fill="none" stroke="currentColor" aria-hidden="true">
        <circle r="65" opacity=".5" stroke-width=".8"/>
        <circle r="59" stroke-width=".8" opacity=".72"/>
        <circle r="53" stroke-width=".65" opacity=".34" stroke-dasharray="2 4"/>
        {#each Array(48) as _, i}
          <path d={i % 6 === 0 ? 'M0 -52V-70' : i % 2 ? 'M0 -60V-62' : 'M0 -60V-65'} transform="rotate({i * 7.5})" stroke-width=".9" opacity=".8"/>
        {/each}
        {#each Array(8) as _, i}
          <g transform="rotate({i*45})">
            <path d="M0 -71 3.5 -65 0 -59 -3.5 -65Z" fill="#192344" stroke-width="1.2"/>
            {#if i % 2 === 0}<path d="M0 -78 1.8 -67 10 -65 1.8 -63 0 -52 -1.8 -63 -10 -65 -1.8 -67Z" fill="#fff1bc" stroke="none"/>{/if}
          </g>
        {/each}
      </svg>
      {#key item.id + '-' + burst}
        <img class:empty={!item.best} alt="" src={gearArt(item.id)} />
      {/key}
      {#key burst}
        {#if burst}
          <div class="sparks" aria-hidden="true">
            {#each Array(12) as _, i}<i style:--angle={i * 30 + 'deg'}><span class="north-star"></span></i>{/each}
          </div>
        {/if}
      {/key}
    </div>
    <div class="hero">
      <h2>{item.item} {#if item.best}<em>T{item.best}</em>{/if}</h2>
      <div class="stats">
        {#if item.best}
          <b>{item.value} {item.label}</b>
          {#if item.next && item.best < item.cap}
            <Icon name="arrow" size={15}/><span>T{item.best + 1} · {item.next}</span>
          {:else if item.lift}
            <Icon name="lock" size={13}/><span>Needs Forge Lv {item.lift}</span>
          {:else}
            <span>Highest tier</span>
          {/if}
        {:else}
          <span>T1 · {item.next} {item.label}</span>
        {/if}
      </div>
    </div>
  </div>

  <div class="rack" role="group" aria-label="Shared gear slots">
    {#each tracks as slot (slot.id)}
      <button type="button" class="slot" aria-pressed={slot.id === item.id}
        aria-label="{slot.name} {slot.best ? 'T' + slot.best : 'empty'}, {slot.ready} {slot.ready === 1 ? 'merge' : 'merges'} ready" onclick={() => select(slot.id)}>
        {#if slot.ready}<i class="dot"></i>{/if}
        <img src={gearArt(slot.id)} alt="" class:empty={!slot.best} />
        <span>{slot.name} <b style:color={hue(slot.best)}>{slot.best ? 'T' + slot.best : '—'}</b></span>
      </button>
    {/each}
  </div>
  <div class="stash">
    <div class="cap">
      <h3><i class="north-star"></i> {item.best ? 'Tier stash' : 'First drop'}</h3>
      {#if forgeOpen}
        <button type="button" class="forge" onclick={() => go('forge')}>
          Forge Lv {item.forge}{item.boost ? ' · +' + item.boost + '%' : ''} <Icon name="chevron" size={14} />
        </button>
      {:else if ATLAS.on}
        <button type="button" class="forge" aria-label="Unlock The Forge at {atlasNode('mine').name}" onclick={() => showNode('mine')}>
          <Icon name="lock" size={13} /> The Forge <Icon name="chevron" size={14} />
        </button>
      {/if}
    </div>
    {#each item.tiers.slice(0, item.best) as row (row.t)}
      {@const { t, owned, cost, available, blocked } = row}
      <div class="row" class:available style:--color={hue(t)}>
        <button type="button" class="peek" aria-label="{item.name} T{t}, {owned} owned. View details" onclick={() => inspect(item.id, t)}>
          <b class="tier">T{t}</b>
          <span class="qty">{fmt(owned)}{#if !blocked}<small> / {cost}</small>{/if}</span>
          {#if blocked}
            <span class="hint">{row.needsForge ? 'Forge Lv ' + row.needsForge : 'Max tier'}</span>
          {:else}
            <span class="rail" class:solid={cost > 18} style:--steps={cost}>
              <i style:width={row.progress * 100 + '%'}></i>
            </span>
          {/if}
        </button>
        {#if available}
          <button type="button" class="act" aria-label="Merge {item.name} T{t} into T{t+1}" onclick={() => one(item.id,t)}>Merge <Icon name="arrow" size={14}/> T{t+1}</button>
        {:else}
          <button type="button" class="more" onclick={() => inspect(item.id,t)}>
            {#if blocked}
              {#if row.needsForge}<Icon name="lock" size={13}/> Capped{:else}Max{/if}
            {:else}
              {cost - owned} more <Icon name="chevron" size={13}/>
            {/if}
          </button>
        {/if}
      </div>
    {:else}
      {#if source}
        <button type="button" class="source" onclick={() => source && showNode(source.id)}>
          <Icon name="map" size={22} />
          <span>Find {item.item} at <b>{source.name}</b></span>
          <Icon name="chevron" size={16} />
        </button>
      {:else if ATLAS.on}
        <p>Conquer {atlasNode(ATLAS.start).name} to reveal more gear drops.</p>
      {:else}
        <p>Dropped by {MOBS.filter(m => m.drop.slot === item.id && zoneOpen(game, m.zone)).map(m => m.name).join(', ') || 'enemies in later zones'}.</p>
      {/if}
    {/each}
    {#if item.best}
      {#if !forgeOpen && ATLAS.on}
        <p>Conquer {atlasNode('mine').name} to unlock The Forge.</p>
      {:else}
        <p>{item.lift ? 'Merge up to T' + item.cap + ' · Forge Lv ' + item.lift + ' raises the cap' : 'All tiers unlocked'}</p>
      {/if}
    {/if}
  </div>
</section>

<style>
  .armory { margin-bottom: 5px; }
  button { background: none; padding: 0; border: 0; cursor: pointer; }
  .hall { height: clamp(204px,56cqw,246px); position: relative; display: flex; flex-direction: column; align-items: center; justify-content: flex-end; isolation: isolate; overflow: hidden; background: var(--hall) center 42% / cover no-repeat; }
  .hall::before { content: ''; position: absolute; inset: 0; background: linear-gradient(#10193391,transparent 15% 48%, #080f24eb 89%, #0c142b), radial-gradient(ellipse at 50% 40%,#101934 0 15%,#0a0e2661 36%,transparent 60%); z-index: -1; }
  .orb { position: relative; height: calc(100% - 66px); aspect-ratio: 1; display: grid; place-items: center; color: var(--tone); }
  .orb::before { content: ''; position: absolute; inset: -18%; background: radial-gradient(circle, color-mix(in srgb,var(--tone) 38%, transparent), transparent 68%); }
  .orb svg { position: absolute; width: 100%; height: 100%; filter: drop-shadow(0 0 4px currentColor); }
  .orb img { width: 58%; height: 58%; object-fit: contain; image-rendering: pixelated; position: relative; filter: drop-shadow(0 4px 3px #02061b) drop-shadow(0 0 9px color-mix(in srgb,var(--tone) 53%,transparent)); }
  .empty { opacity: .4; filter: grayscale(1); }
  .sparks, .sparks i { inset: 0; position: absolute; pointer-events: none; }
  .sparks i { display: flex; justify-content: center; transform: rotate(var(--angle)); }
  .sparks span { opacity: 0; color: #ffeda3; }
  .hero { z-index: 1; text-align: center; min-height: 63px; }
  h2 { display: flex; gap: 9px; align-items: center; justify-content: center; font: 600 clamp(28px,8cqw,34px)/1 var(--f-title); letter-spacing: -.5px; color: #fff3d8; margin: 0; text-transform: none; }
  em { font: 800 13px/1.35 var(--f-ui); border: 1px solid color-mix(in srgb,var(--tone) 64%, transparent); border-radius: 5px; padding: 1px 5px; color: var(--tone); background: color-mix(in srgb,var(--tone) 9%,#10172d); }
  .stats { margin-top: 5px; display: flex; align-items: center; justify-content: center; gap: 9px; font-size: 13px; color: var(--muted); }
  .stats b { color: var(--ink); }
  .stats span { color: var(--teal); font-weight: 700; }
  .rack { display: grid; grid-auto-flow: column; grid-auto-columns: minmax(0,1fr); gap: 7px; padding: 7px var(--gutter-r) 4px var(--gutter-l); }
  .slot { position: relative; min-height: 76px; border-radius: 7px; border: 1px solid #354467; background: linear-gradient(140deg,#1d2b4a,#141d35); display: grid; place-items: center; align-content: center; gap: 6px; font: 600 12px var(--f-ui); }
  .slot img { height: 37px; width: 40px; object-fit: contain; filter: drop-shadow(0 2px 3px #070d21); }
  .slot[aria-pressed=true] { border-color: var(--gold); box-shadow: inset 0 0 15px #f4c9850f,0 0 0 1px #ffda9060; background: linear-gradient(145deg,#38334a,#1e2539); }
  .slot[aria-pressed=true]::before { content: ''; position: absolute; top: -4px; width: 7px; height: 7px; background: var(--gold); transform: rotate(45deg); }
  .dot { position: absolute; width: 6px; height: 6px; top: 7px; right: 7px; background: var(--teal); box-shadow: 0 0 7px #64f6d5aa; border-radius: 50%; }
  .stash { padding: 0 var(--gutter-r) 0 var(--gutter-l); }
  .cap, .row, .peek, .act, .more, .forge, h3 { display: flex; align-items: center; }
  .cap { justify-content: space-between; min-height: 44px; }
  .cap::before { order: 1; content: ''; flex: 1; height: 1px; margin: 0 11px; background: linear-gradient(90deg, var(--rim),transparent); }
  h3 { margin: 0; font: 700 11px var(--f-ui); letter-spacing: 1.5px; gap: 8px; color: var(--gold); text-transform: uppercase; }
  .forge { order: 2; min-height: 44px; font-size: 12px; color: #d3ddf2; font-weight: 600; gap: 5px; }
  .source { width: 100%; display: flex; align-items: center; gap: 12px; min-height: 62px; padding: 8px 14px; border: 1px solid var(--rim); border-radius: 7px; color: var(--gold); background: linear-gradient(120deg,#202f52,#141d35); }
  .source span { flex: 1; text-align: left; font-size: 13px; color: var(--muted); }
  .source b { display: block; color: var(--ink); font-size: 15px; }
  .row { border-top: 1px solid var(--edge); min-height: 49px; gap: 13px; }
  .peek { flex: 1; min-height: 47px; gap: 10px; text-align: left; }
  .tier { color: var(--color); text-align: center; font-size: 13px; background: color-mix(in srgb,var(--color) 12%,transparent); border: 1px solid color-mix(in srgb,var(--color) 38%,transparent); min-width: 33px; border-radius: 5px; padding: 4px 1px; }
  .qty { min-width: 49px; font-weight: 700; white-space: nowrap; }
  small, .hint { font: 500 12px var(--f-ui); color: var(--muted); }
  .rail { flex: 1; height: 7px; background: var(--edge); border-radius: 2px; overflow: hidden; }
  .rail:not(.solid) { mask-image: repeating-linear-gradient(90deg,black 0 calc(100% / var(--steps) - 2px),transparent calc(100% / var(--steps) - 2px) calc(100% / var(--steps))); }
  .rail i { display: block; height: 100%; background: var(--color); }
  .available .rail i { background: var(--teal); }
  .act, .more { font-size: 12px; width: 102px; gap: 5px; }
  .act { font-weight: 800; border: 1px solid #70ebca72; color: #96fbe0; background: linear-gradient(#1b4147,#17313e); min-height: 44px; justify-content: center; border-radius: 6px; }
  .more { min-height: 45px; color: var(--muted); justify-content: flex-end; }
  p { color: var(--muted); font-size: 12px; text-align: center; margin: 6px 0 10px; }
  @container (max-width: 355px) {
    .slot { min-height: 70px; font-size: clamp(10px,3.35cqw,11px); letter-spacing: -.3px; }
    .rack { gap: 4px; }
    .stats { gap: 5px; font-size: 12px; }
    .row, .peek { gap: 7px; }
    .act, .more { width: 88px; gap: 2px; }
    .hint { font-size: 11px; }
  }
  @media (max-height: 740px) {
    .hall { height: clamp(148px,26dvh,188px); }
    .hero { min-height: 54px; }
    .orb { height: calc(100% - 55px); }
    h2 { font-size: 26px; }
    .slot { min-height: 64px; gap: 3px; }
    .slot img { height: 33px; }
  }
  @media (prefers-reduced-motion: no-preference) {
    .orb img { animation: materialize .4s ease-out, hover 4s ease-in-out infinite .4s; }
    .sparks span { animation: scatter .8s ease-out both; }
    @keyframes materialize { from { opacity: .2; transform: scale(.72); } 55% { transform: scale(1.09); } }
    @keyframes hover { 50% { transform: translateY(-4px); } }
    @keyframes scatter { 0% { opacity: 0; transform: translateY(28px) scale(.5); } 42% { opacity: 1; } 100% { transform: translateY(-18px) scale(.1); opacity: 0; } }
  }
</style>
