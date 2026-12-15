<script lang="ts">
  import { ZDUNGEONS, zdOpen, type ZdId } from '../../core/index';
  import { DELVE_VISUALS, hdBgUrl, hdIconUrl } from '../art/hd';
  import { game } from '../game.svelte';
  import { gradeColor, rollMax } from '../labels';
  import { worlds, pct } from '../dungeons/dungeons';
  import Icon from '../Icon.svelte';
  import { wearer, type Find } from './collection';
  let { items, inspect, visit }: { items: Find[]; inspect: (item: Find) => void; visit: (id: ZdId) => void } = $props();
</script>

<div class="rc-in" class:stones={items[0]?.stone}>
  {#each ZDUNGEONS as d (d.id)}
    {@const rows = items.filter(item => item.source === d.id)}
    {#if rows.length}
      <section style:--tone={worlds[d.id].tone} aria-label={d.name}>
        <button class="source rc-split" type="button" disabled={!zdOpen(game,d.id)} onclick={() => visit(d.id)}
          style:--scene={'url("' + hdBgUrl(DELVE_VISUALS[d.id].bg) + '")'} aria-label="Open {d.name}">
          <span>{d.name}</span><span class="rc-row">Dungeon <Icon name="chevron" size={15}/></span>
        </button>
        {#each rows as item (item.id)}
          {@const hero = item.stone && wearer(game,item.stone)}
          <button type="button" class="entry" class:missing={!item.owned} onclick={() => inspect(item)}>
            <span class="icon"><img src={hdIconUrl(item.icon)} alt=""/></span>
            <span class="text">
              <b>{item.stone ? item.name : item.title}</b>
              <small>{item.stone ? item.title : item.name}</small>
              {#if item.stone && item.owned}<span class="carrier">{hero ? 'Equipped by ' + hero.name : 'Available'}</span>{/if}
            </span>
            <span class="score">
              {#if item.owned}
                <strong style:color={gradeColor(item.line.q)}>{item.line.val}</strong>
                {#if rollMax(item.line.q)}<span class="rc-max">MAX</span>
                {:else}<small>{item.line.range}</small>{/if}
              {:else}
                <b>Missing</b><small>{pct(item.chance)} drop</small>
              {/if}
            </span>
            <Icon name="chevron" size={15}/>
          </button>
        {/each}
      </section>
    {/if}
  {/each}
</div>

<style>
  section { margin-bottom: 8px; }
  .source { width: 100%; background: linear-gradient(90deg,#0b132bd9 0%,#09132794 61%,#0d162dc9),var(--scene) center 52% / cover; border-radius: 7px; padding: 0 10px 0 12px; border: 1px solid color-mix(in srgb,var(--tone) 28%,#172136); }
  .source > span:first-child { font: 600 clamp(20px,5.8cqw,26px)/1 var(--f-title); color: var(--tone); text-shadow: 0 2px 3px #000; }
  .source .rc-row { gap: 3px; font-size: 12px; }
  .entry { width: 100%; min-height: 59px; padding: 7px 3px; text-align: left; gap: 10px; }
  .entry + .entry { border-top: 1px solid var(--hair); }
  .icon { width: 40px; height: 40px; flex: none; display: grid; place-items: center; border-radius: 8px; background: linear-gradient(145deg,#243452,#131c35); border: 1px solid #43567a; }
  img { width: 34px; height: 34px; filter: drop-shadow(0 2px 2px #071028); }
  .missing .icon { background: #141d34; border-style: dashed; }
  .missing img { filter: brightness(0) invert(.56) sepia(.35) hue-rotate(174deg); }
  .text { flex: 1; }
  .text b { font-size: clamp(13px,3.7cqw,16px); }
  .entry :global(svg) { color: var(--muted); flex: none; }
  .score { text-align: right; }
  .score strong { display: block; font-size: 17px; }
  small,.carrier { display: block; font-size: 12px; color: var(--muted); font-weight: 550; margin-top: 2px; }
  .missing b { color: var(--mist); }
  .score b { font-size: 12px; font-weight: 650; }
  .carrier { color: var(--teal); }
  .stones .entry { min-height: 79px; }
  .stones .icon { border-color: var(--rim); width: 48px; height: 48px; }
  .stones img { width: 40px; height: 40px; }
  @container(max-width:355px) { .entry { gap: 6px; padding-inline: 0; } .icon { width: 35px; height: 35px; } img { width: 29px; height: 29px; } }
</style>
