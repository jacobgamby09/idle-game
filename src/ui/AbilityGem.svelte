<script lang="ts">
  import type { AbilityId } from '../core/index';
  import { abilityColor } from './battle/abilityState';
  import Icon from './Icon.svelte';
  import { ABILITY_ICON } from './labels';

  let { id, fill = 1, muted = false }: { id: AbilityId; fill?: number; muted?: boolean } = $props();
</script>

<span class="gem" class:muted class:full={fill >= 1} style:--tint={abilityColor[id]} aria-hidden="true">
  <svg viewBox="0 0 44 44" fill="none" stroke-width="2">
    <circle cx="22" cy="22" r="20" stroke="#394361"/>
    <circle cx="22" cy="22" r="20" stroke="currentColor" stroke-linecap="round" pathLength="100"
      stroke-dasharray="{fill * 100} 100" transform="rotate(-90 22 22)"/>
    {#if fill > 0}
      <path d="M22 -1 23.2 1 25 2 23.2 3 22 5 20.8 3 19 2 20.8 1Z" fill="#fff5dc" transform="rotate({fill * 360} 22 22)"/>
    {/if}
  </svg>
  <Icon name={ABILITY_ICON[id]} size={28} />
</span>

<style>
  .gem {
    color: var(--tint); position: relative; flex: none; display: inline-grid; place-items: center;
    width: var(--gem-size, 42px); aspect-ratio: 1; border-radius: 50%;
    background: radial-gradient(circle, color-mix(in srgb, currentColor 24%, #121a31), #080e22 70%);
    box-shadow: inset 0 0 0 4px #0a1021, inset 0 0 0 5px color-mix(in srgb, currentColor 27%, transparent);
  }
  .full { box-shadow: 0 0 13px color-mix(in srgb, currentColor 22%, transparent), inset 0 0 0 4px #0a1021; }
  .muted { filter: saturate(.38); opacity: .8; }
  svg { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; }
  .gem :global(img) { object-fit: contain; width: 66%; height: auto; filter: drop-shadow(0 1px 2px #030620); }
</style>
