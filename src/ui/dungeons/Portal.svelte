<script lang="ts">
  import { ZDUNGEONS, zdCollected, zdOpen, zdRing, zdUniques, zdWins, type ZdId } from '../../core/index';
  import { game } from '../game.svelte';
  import { DELVE_VISUALS, hdBgUrl, hdEnemyUrl } from '../art/hd';
  import Icon from '../Icon.svelte';
  import { worlds } from './dungeons';

  let { id, select }: { id: ZdId; select: (id: ZdId) => void } = $props();
  const index = $derived(ZDUNGEONS.findIndex(x => x.id === id));
  const d = $derived(ZDUNGEONS[index]!);
  const look = $derived(DELVE_VISUALS[d.id]);
  const open = $derived(zdOpen(game,d.id));
  const wins = $derived(zdWins(game,d.id));
  const move = (offset: number) => select(ZDUNGEONS[(index + offset + ZDUNGEONS.length) % ZDUNGEONS.length]!.id);
</script>

<section style:--tint={worlds[d.id].tone}>
  {#key d.id}
    <div class="scene" class:closed={!open} style:--art={'url("' + hdBgUrl(look.bg) + '")'}>
      <div class="sky"></div>
      <svg class="arch" viewBox="0 0 360 172" fill="none" stroke="currentColor" aria-hidden="true">
        <defs>
          <linearGradient id="pass" x1="0" x2="0" y1="0" y2="1">
            <stop stop-color="currentColor" stop-opacity=".36"/>
            <stop offset=".45" stop-color="#081326" stop-opacity=".51"/>
            <stop offset="1" stop-color="currentColor" stop-opacity=".2"/>
          </linearGradient>
          <path id="door" d="M104 146V91C104 52 151 35 180 12C209 35 256 52 256 91V146"/>
          <path id="jewel" d="M0 -7L2 -2 7 0 2 2 0 7 -2 2 -7 0 -2 -2Z"/>
        </defs>
        <use href="#door" fill="url(#pass)" stroke-width="1.5"/>
        <use href="#door" transform="translate(-9 -6) scale(1.05)" opacity=".8" stroke-width=".8"/>
        <use href="#door" transform="translate(9 5) scale(.95)" stroke-dasharray="1 3" stroke-width="2"/>
        <g opacity=".65" stroke-width=".7">
          <circle cx="180" cy="96" r="67" stroke-dasharray="1 4"/>
          <circle cx="180" cy="96" r="62"/>
          {#each [1,-1] as side}
            <g transform="translate(180 0) scale({side} 1)">
              <path d="M-145 24Q-90 36 -82 92V145 M-121 13Q-115 40 -56 42 M-82 92H-135L-121 85H-82M-83 60V112M-76 71V108"/>
              <use href="#jewel" x="-83" y="85" fill="#141e36"/>
              <use href="#jewel" x="-121" y="31" fill="currentColor" stroke="none"/>
            </g>
          {/each}
        </g>
        <path d="M180 2L189 13 180 24 171 13Z" fill="#14223e" stroke="#ffe2a5"/>
        <use href="#jewel" x="180" y="13" fill="#fff1c6" stroke="none"/>
        <ellipse cx="180" cy="144" rx="90" ry="7" stroke-width="1.5"/>
        <ellipse cx="180" cy="144" rx="97" ry="10" stroke-opacity=".6"/>
      </svg>
      {#each Array(20) as _,i}
        <i class="mote" style:left={8 + i*31%85 + '%'} style:bottom={24+i*29%68 + '%'} style:animation-delay={-i*.37+'s'}></i>
      {/each}
      <img class="guard dg-pixel" src={hdEnemyUrl(look.boss)} alt="" />
      <div class="title">
        <div class="dg-kicker"><i class="north-star"></i> Ring {zdRing(d.id)} · {open ? wins ? wins + (wins === 1 ? ' clear' : ' clears') : 'Uncleared' : 'Locked'} <i class="north-star"></i></div>
        <h2>{d.name}</h2>
      </div>
    </div>
  {/key}
  <button type="button" class="prev" aria-label="Previous dungeon" onclick={() => move(-1)}><Icon name="chevron" size={22}/></button>
  <button type="button" class="next" aria-label="Next dungeon" onclick={() => move(1)}><Icon name="chevron" size={22}/></button>
</section>
<nav class="dg-in" aria-label="Choose dungeon">
  {#each ZDUNGEONS as x (x.id)}
    {@const known = zdOpen(game,x.id)}
    {@const got = zdCollected(game,x.id)}
    {@const outOf = zdUniques(x.id)}
    <button type="button" style:--tint={worlds[x.id].tone} aria-pressed={x.id === d.id}
      aria-label="{x.name}, {known ? got + ' of ' + outOf + ' drops found' : 'locked'}" onclick={() => select(x.id)}>
      {worlds[x.id].short}
      <span class="pips">{#if known}
        {#each Array(outOf) as _,i}<i class:found={i < got}></i>{/each}
      {:else}<Icon name="lock" size={12}/>{/if}</span>
    </button>
  {/each}
</nav>

<style>
  section { position: relative; }
  .scene { position: relative; isolation: isolate; overflow: hidden; height: clamp(196px,min(59cqw,29dvh),254px); }
  .sky { position: absolute; inset: 0; background: linear-gradient(#1018316e,transparent 36%,#1019301f 53%,#0d162ef5 86%,var(--base)),radial-gradient(ellipse at 50% 62%,color-mix(in srgb,var(--tint) 48%,transparent),transparent 61%),var(--art) center 52% / cover; }
  .arch { position: absolute; width: 100%; height: calc(100% - 39px); top: 0; color: var(--tint); filter: drop-shadow(0 0 4px var(--tint)); }
  .guard { position: absolute; inset: auto 0 calc(12% + 33px); height: calc(68% - 24px); width: 45%; margin-inline: auto; filter: drop-shadow(0 3px 1px #050819) drop-shadow(0 0 9px color-mix(in srgb,var(--tint) 65%,transparent)); transform-origin: 50% 100%; }
  .closed .sky { filter: grayscale(.85) brightness(.65); }
  .closed .guard { filter: brightness(.15) drop-shadow(0 0 7px var(--tint)); }
  .mote { position: absolute; width: 2px; height: 2px; background: #ffe8ad; box-shadow: 0 0 6px 1px var(--tint); }
  .title { position: absolute; bottom: 1%; width: 100%; text-align: center; text-shadow: 0 2px 6px #050a19,0 1px 3px #010410; }
  .title h2 { font-size: clamp(30px,8.7cqw,39px); }
  .dg-kicker { display: flex; align-items: center; justify-content: center; gap: 8px; margin-bottom: 3px; }
  .north-star { --size: 9px; color: var(--gold); }
  .prev,.next { position: absolute; top: 31%; width: 44px; height: 60px; color: var(--gold); background: #070d21a6; border: 1px solid #e8c48340; border-radius: 6px; }
  .prev { left: calc(var(--gutter-l) - 5px); transform: rotate(180deg); }
  .next { right: calc(var(--gutter-r) - 5px); }
  nav { display: grid; grid-auto-columns: minmax(0,1fr); grid-auto-flow: column; padding-top: 6px; }
  nav button { flex-direction: column; font-size: clamp(12px,3.55cqw,14px); gap: 3px; min-height: 48px; color: var(--muted); border-bottom: 1px solid var(--rule); }
  nav [aria-pressed=true] { border-color: var(--tint); color: var(--tint); background: linear-gradient(transparent,color-mix(in srgb,var(--tint) 10%,transparent)); box-shadow: 0 1px var(--tint); }
  .pips { display: flex; align-items: center; height: 12px; gap: 6px; }
  .pips i { display: block; width: 6px; height: 6px; transform: rotate(45deg); border: 1px solid #8293af; }
  .pips i.found { background: var(--tint); box-shadow: 0 0 4px color-mix(in srgb,var(--tint) 60%,transparent); border-color: var(--tint); }
  @media (max-height: 720px) {
    .scene { height: max(154px,25dvh); }
    .title h2 { font-size: 27px; }
    nav { padding-top: 0; }
  }
  @media (prefers-reduced-motion: no-preference) {
    .scene { animation: bloom .3s ease-out; }
    .mote { animation: drift 4s infinite linear; }
    .guard { animation: breathe 3s ease-in-out infinite; }
    @keyframes bloom { from { opacity: .6; } }
    @keyframes drift { from { transform: translateY(10px); opacity: 0; } 45% { opacity: 1; } to { transform: translateY(-30px); opacity: 0; } }
    @keyframes breathe { 50% { transform: translateY(-2px); } }
  }
</style>
