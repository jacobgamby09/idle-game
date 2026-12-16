<script lang="ts">
  import { hdEnemyUrl } from '../art/hd';
  import { metal, type Trophy } from './collection';
  import Icon from '../Icon.svelte';
  let { t, size = 48 }: { t: Trophy; size?: number } = $props();
</script>

<span class="emblem" aria-hidden="true" style:width={size + 'px'} style:color={metal[t.tier]}>
  {#if !t.visible}
    <Icon name="lock" size={size * .45}/>
  {:else if t.def.art}
    <img alt="" src={hdEnemyUrl(t.def.art) ?? undefined}/>
  {:else if t.members.length}
    <svg viewBox="0 0 64 64" fill="none" stroke="currentColor">
      <circle cx="32" cy="32" r="22" stroke-width="1.5"/>
      <circle cx="32" cy="32" r="18" stroke-dasharray="2 3"/>
      {#each t.members as m,i}
        <g transform="rotate({360 * i/t.members.length} 32 32)">
          <path d="M32 5l4 5-4 5-4-5z" fill={m.tier > t.tier || t.done ? 'var(--teal)' : '#0c182b'}/>
        </g>
      {/each}
      <path d="M32 17l3.5 11.5L47 32l-11.5 3.5L32 47l-3.5-11.5L17 32l11.5-3.5z" fill="currentColor"/>
      {#if t.def.world}<path d="M19 19l13 7 13-7-7 13 7 13-13-7-13 7 7-13z"/>{/if}
    </svg>
  {:else}
    <Icon name={t.def.group === 'gear' ? 'sword' : 'star'} size={size * .68}/>
  {/if}
</span>

<style>
  .emblem { display: grid; place-items: center; flex: none; aspect-ratio: 1; position: relative; filter: drop-shadow(0 3px 1px #030816ab); }
  img,svg { display: block; width: 100%; height: 100%; }
</style>
