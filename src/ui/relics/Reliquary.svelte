<script lang="ts">
  import { zdDef } from '../../core/index';
  import { game } from '../game.svelte';
  import { gradeColor, rollMax } from '../labels';
  import { pct } from '../dungeons/dungeons';
  import { wearer, type Find } from './collection';
  import Display from './Display.svelte';
  import Icon from '../Icon.svelte';
  let { items, inspect, missingOnly }: { items: Find[]; inspect: (item: Find) => void; missingOnly: boolean } = $props();
</script>

<section class="rc-in" class:single={items.length === 1} class:stones={items[0]?.stone} aria-label="Reliquary">
  {#each items as item (item.id)}
    {@const hero = item.stone && wearer(game,item.stone)}
    <button type="button" class:missing={!item.owned} onclick={() => inspect(item)}>
      <Display {item} feature={items.length === 1}/>
      <span class="caption">
        <b>{item.name}</b>
        <span class="value">{#if item.owned}<strong style:color={gradeColor(item.line.q)}>{item.line.val}</strong>{/if} {item.title}</span>
        {#if item.stone || items.length === 1 || missingOnly}
          <span class="source">{zdDef(item.source).name}<Icon name="chevron" size={14}/></span>
          {#if missingOnly}<span class="drop">{pct(item.chance)} drop chance</span>{/if}
        {/if}
      </span>
      {#if !item.owned}
        <span class="flag">Missing</span>
      {:else if item.stone}
        <span class="flag equipped">{hero ? hero.name : 'Available'}</span>
      {:else if rollMax(item.line.q)}
        <span class="flag rc-max">MAX</span>
      {/if}
    </button>
  {/each}
</section>

<style>
  section { display: grid; grid-template-columns: repeat(2,minmax(0,1fr)); gap: 10px; padding-top: 3px; }
  button { position: relative; flex-direction: column; border-radius: 9px; gap: 0; overflow: hidden; box-shadow: inset 0 0 0 1px var(--rim); background: linear-gradient(165deg,#212e50,#10182e); }
  button::after { content: ''; pointer-events: none; position: absolute; inset: 0; border-radius: inherit; border: 1px solid var(--rim); }
  .missing { box-shadow: none; background: #101b32; }
  .missing::after { border-color: var(--rule); }
  .caption { flex: 1; display: flex; flex-direction: column; gap: 4px; padding: 4px 4px 11px; }
  .caption b { font: 600 clamp(17px,4.9cqw,22px)/1.07 var(--f-title); letter-spacing: -.3px; text-wrap: balance; }
  .value { font-size: clamp(12px,3.2cqw,14px); font-weight: 550; color: var(--mist); text-wrap: balance; }
  .value strong { font-weight: 800; }
  .missing .caption { color: var(--mist); }
  .missing .value { color: var(--muted); }
  .flag { position: absolute; left: 7px; top: 7px; background: #0a1329f2; border-radius: 4px; border: 1px solid currentColor; padding: 2px 6px; font-size: 11px; }
  .missing .flag { color: var(--mist); border-color: #506084; }
  .equipped { color: var(--teal); }
  .drop { color: var(--mist); font-size: 12px; font-weight: 500; }
  .source { color: var(--gold); display: inline-flex; gap: 3px; align-items: center; justify-content: center; font-size: 12px; margin-top: 3px; }
  .stones,.single { grid-template-columns: 1fr; }
  .stones:not(.single) button { flex-direction: row; text-align: left; }
  .stones:not(.single) button :global(.chamber) { width: 40%; height: 126px; }
  .stones:not(.single) .caption { padding: 13px 10px; gap: 7px; }
  .stones:not(.single) .source { justify-content: flex-start; }
  .stones .caption b { font-size: clamp(20px,5.7cqw,25px); }
  .single .caption b { font-size: 26px; }
  .single .value { font-size: 15px; }
  .single .caption { gap: 7px; padding-bottom: 16px; }
  @container(max-width:355px) { section { gap: 7px; } .flag { left: 5px; top: 5px; font-size: 10px; padding-inline: 4px; } }
</style>
