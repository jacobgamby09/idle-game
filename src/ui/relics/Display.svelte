<script lang="ts">
  import { DELVE_VISUALS, hdBgUrl, hdIconUrl } from '../art/hd';
  import { worlds } from '../dungeons/dungeons';
  import type { Find } from './collection';
  let { item, feature = false }: { item: Find; feature?: boolean } = $props();
</script>

<span class="chamber" class:missing={!item.owned} class:feature aria-hidden="true"
  style:--aura={worlds[item.source].tone} style:--scene={'url("' + hdBgUrl(DELVE_VISUALS[item.source].bg) + '")'}>
  <span class="halo"></span>
  <svg class="frame" viewBox="0 0 184 90" fill="none" stroke="currentColor">
    <g stroke-width=".8">
      <path d="M4 86h176M12 82V39L39 8H77l8-5h14l8 5h38l27 31v43M17 81V41L41 13h25m52 0h25l24 28v40" opacity=".5"/>
      <path d="M43 81V56C43 29 66 8 92 8s49 21 49 48v25M48 81V56C48 32 68 13 92 13s44 19 44 43v25" opacity=".65"/>
      <path d="M33 53h21m76 0h21M31 57h22m78 0h22M92 1l5 7-5 7-5-7zM38 52l5-6 5 6-5 6zm98 0 5-6 5 6-5 6z" fill="#19253c"/>
      <path d="M50 86l12-5h60l12 5M65 81l5-4h44l5 4M73 77l5-2h28l5 2" fill="#201f33"/>
      <ellipse cx="92" cy="75" rx="20" ry="3" fill="currentColor" opacity=".3"/>
    </g>
    <g fill="currentColor" stroke="none">
      <path d="M29 22l1 5 4 1-4 1-1 5-1-5-4-1 4-1zm126 0 1 5 4 1-4 1-1 5-1-5-4-1 4-1z"/>
      <circle cx="92" cy="8" r="1.7"/><circle cx="58" cy="34" r="1.2"/><circle cx="126" cy="61" r="1.2"/>
    </g>
  </svg>
  <img alt="" src={hdIconUrl(item.icon)}/>
</span>

<style>
  .chamber { position: relative; display: grid; place-items: center; width: 100%; height: clamp(72px,21cqw,97px); isolation: isolate; overflow: hidden; color: #e7c384; }
  .chamber::before,.chamber::after { content: ''; position: absolute; inset: 0; z-index: -2; }
  .chamber::before { background: var(--scene) center 53% / cover; }
  .chamber::after { background: linear-gradient(90deg,#0910227a,transparent 30%,transparent 70%,#0910227a),linear-gradient(#0e152d55,#10192f66 58%,#0d162d); }
  .frame { position: absolute; width: 100%; height: 100%; opacity: .84; }
  .halo { position: absolute; height: 126%; aspect-ratio: 1; background: radial-gradient(circle,var(--aura),color-mix(in srgb,var(--aura) 38%,transparent) 32%,transparent 65%); }
  img { position: absolute; inset: 0 0 3%; margin: auto; width: 65%; height: 61%; filter: drop-shadow(0 3px 4px #05091c) drop-shadow(0 0 7px var(--aura)); }
  .missing { color: #7187ad; }
  .missing::before { filter: grayscale(.85); opacity: .36; }
  .missing img { filter: brightness(0) invert(.48) sepia(.35) hue-rotate(174deg); }
  .missing .halo { opacity: .17; }
  .feature { height: clamp(118px,20dvh,165px); }
  .feature:not(.missing) img { animation: float 4s ease-in-out infinite; }
  @keyframes float { 0%,100% { transform: translateY(1px); } 50% { transform: translateY(-4px); } }
</style>
