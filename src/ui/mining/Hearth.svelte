<script lang="ts">
  import { gearArt } from '../gear/gear';
  import { hdBgUrl } from '../art/hd';
  import type { Plan } from './workshop';
  let { item, strikes }: { item: Plan; strikes: number } = $props();
</script>

<div class="hearth" style:--hall={'url("' + hdBgUrl('vault') + '")'} aria-hidden="true">
  <svg class="smithy" viewBox="0 0 200 98" fill="none">
    <defs>
      <linearGradient id="forge-steel" x2="0" y2="1">
        <stop stop-color="#f6af65"/><stop offset=".18" stop-color="#995452"/>
        <stop offset=".35" stop-color="#4f3950"/><stop offset=".85" stop-color="#181a35"/><stop offset="1" stop-color="#37314c"/>
      </linearGradient>
      <linearGradient id="forge-lip">
        <stop stop-color="#a66041"/><stop offset=".24" stop-color="#ffc16b"/><stop offset=".5" stop-color="#fffbc0"/><stop offset=".72" stop-color="#ffcd75"/><stop offset="1" stop-color="#b35c43"/>
      </linearGradient>
      <radialGradient id="forge-flare">
        <stop stop-color="#fff6ae"/><stop offset=".18" stop-color="#ffbd50"/><stop offset=".42" stop-color="#ff6527" stop-opacity=".85"/><stop offset="1" stop-color="#ee3a15" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <g stroke="#ffc97e" stroke-width=".38">
      <path d="M56 59A44 44 0 1 1 144 59" opacity=".56"/>
      <path d="M60 59A40 40 0 1 1 140 59" stroke-dasharray=".7 2.5" opacity=".86"/>
      <path d="M63 59A37 37 0 1 1 137 59" opacity=".4"/>
      {#each [1,-1] as side}
        <g transform="translate(100 0) scale({side} 1)">
          <path d="M37 39L44 36 42 43 35 46Z M25 26L30 19 29 28 21 29Z" fill="#6b3542"/>
          <path d="M41 39L56 32M28 25L38 15" opacity=".6"/>
          <path d="M38 43L41 40M25 26L28 23" stroke="#ffe0a2" stroke-width="1.2"/>
          <path d="M61 47h13m-9 4h6M50 54h8" opacity=".5"/>
        </g>
      {/each}
      <path d="M100 4L105 15 100 23 95 15Z" fill="#482c38"/><path d="M100 9L102 15 100 19 98 15Z" fill="#ffe5a0"/>
    </g>
    <ellipse cx="100" cy="61" rx="72" ry="36" fill="url(#forge-flare)"/>
    <g shape-rendering="crispEdges">
      <path d="M69 62H48V65L56 71 65 74H76L83 79V85L73 89H69V95H134V88H128L119 84V79L125 74H141V60H69Z" fill="#0b0c1b" stroke="#140e21" stroke-width="2"/>
      <path d="M49 63H78V73H66L56 70Z" fill="url(#forge-steel)"/>
      <path d="M73 61H140V71H126L118 76 115 81 119 86 130 90H74L86 85V77L80 73H73Z" fill="url(#forge-steel)"/>
      <path d="M113 70H139V72H124L117 77V83L123 87H114L109 82Z" fill="#161126"/>
      <path d="M73 63H138V65H73ZM76 67H83V68H76ZM86 67H107V68H86Z" fill="#974239"/>
      <path d="M50 62H72V64H50ZM71 59H141V62H71Z" fill="url(#forge-lip)"/>
      <path d="M80 60H120V61H80Z" fill="#fffbd0"/>
      <path d="M71 89H131V94H71Z" fill="#413044"/>
      <path d="M71 89H131V90H71ZM76 71H80L87 77V85H85V78Z" fill="#b66042"/>
      <path d="M66 94H136V98H66Z" fill="#161428"/>
    </g>
    <path d="M100 71L106 78 100 85 94 78Z" stroke="#b17455" stroke-width=".8" fill="#2c1e35"/>
    <path d="M100 73L101 77 104 78 101 79 100 83 99 79 96 78 99 77Z" fill="#ffb356"/>
  </svg>
  {#each Array(28) as _,i}
    <i style:left={21 + (i*37)%59 + '%'} style:bottom={10 + (i*11)%34 + '%'} style:animation-delay={-i*.23+'s'} style:animation-duration={2+(i%7)*.38+'s'}></i>
  {/each}
  {#key item.id + '-' + strikes}
    <img alt="" src={gearArt(item.id)}/>
    {#if strikes}<span class="flash"></span>{/if}
  {/key}
</div>

<style>
  .hearth { height: clamp(140px,min(42cqw,19dvh),192px); position: relative; overflow: hidden; background: radial-gradient(ellipse at 50% 63%,#ff7b32ad 0%,#bf412051 27%,transparent 62%),linear-gradient(180deg,#0c102429,transparent 58%,#0e1227cc),var(--hall) center 55% / cover; box-shadow: inset 0 -12px 19px #0e142b; }
  .smithy { width: 100%; height: 100%; }
  img { position: absolute; width: 28%; height: 36%; left: 36%; top: 22%; filter: drop-shadow(0 1px 2px #200e2a) drop-shadow(0 0 8px #fbaa46); animation: temper .36s ease-out, hover 4s ease-in-out infinite .36s; }
  i { position: absolute; width: 2px; height: 2px; background: #ffe28c; box-shadow: 0 0 4px #ff7137; animation: ember 2.8s linear infinite; }
  i:nth-child(3n) { height: 4px; background: #ff9551; }
  .flash { position: absolute; inset: 0; background: radial-gradient(ellipse at 50% 58%,#ffefb5,transparent 61%); animation: flare .45s ease-out forwards; }
  @keyframes temper { from { opacity: .4; transform: translateY(9px) scale(.8); } }
  @keyframes hover { 50% { transform: translateY(-4px); } }
  @keyframes ember { 0%,100% { opacity: 0; } 20%,50% { opacity: .94; } 100% { transform: translate(11px,-87px); } }
  @keyframes flare { to { opacity: 0; } }
  @media(max-height:720px) { .hearth { height: 141px; } }
  @media(prefers-reduced-motion: reduce) { .flash { display: none; } }
</style>
