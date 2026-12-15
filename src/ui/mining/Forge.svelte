<script lang="ts">
  import { tick } from 'svelte';
  import { FORGE, ORES, fmt, forge, gemDef, gemFloor, openSlots, type SlotId } from '../../core/index';
  import { game, go, save, ui } from '../game.svelte';
  import { hdGemUrl, hdOreUrl } from '../art/hd';
  import { FORGE_HINT, MERGE_CAP_HINT, gemLine } from '../labels';
  import { gearArt, stat } from '../gear/gear';
  import { showHint } from '../hint.svelte';
  import { toast } from '../toasts.svelte';
  import { pulse } from '../pulse';
  import Icon from '../Icon.svelte';
  import RollStat from '../RollStat.svelte';
  import Hearth from './Hearth.svelte';
  import OreStock from './OreStock.svelte';
  import Gems from './Gems.svelte';
  import Milestones from './Milestones.svelte';
  import { plan, type Plan } from './workshop';

  let { gems, showForge }: { gems: boolean; showForge: () => void } = $props();
  const slots = $derived(openSlots(game).map(s => plan(game,s)));
  const item = $derived(slots.find(s => s.id === ui.gearSlot) ?? slots[0]!);
  let strikes = $state(0);
  let picker: Gems;
  let details = $state<HTMLElement>();

  function lift(p: Plan, button: HTMLButtonElement) {
    if (!forge(game,p.id)) return;
    ui.gearSlot = p.id;
    save();
    strikes++;
    pulse(button.closest('article'),'forge',[{backgroundColor:'#715040'},{backgroundColor:'transparent'}],{duration:420});
    if (p.next && p.remaining === 1) {
      const reward = p.next.tier === null ? 'Gem socket unlocked' : 'Merge cap raised to T' + p.next.tier;
      toast('<b>' + p.name + ' · Forge ' + p.next.at + '</b> · ' + reward);
    }
  }
  async function jump(id: SlotId) {
    ui.gearSlot = id;
    showForge();
    await tick();
    details?.scrollIntoView({block:'nearest'});
  }
</script>

{#snippet upgrade(p: Plan)}
  {@const price = p.cost}
  {#if !price}
    <strong class="status wm-row"><i class="north-star"></i>Max level</strong>
  {:else if p.shut}
    <button type="button" class="status" onclick={() => { ui.depth = game.mine.depth; go('mining'); }}>
      <Icon name="lock" size={14}/>Ore from Floor {price.ore+1}<Icon name="chevron" size={14}/>
    </button>
  {:else}
    <button class="lift wm-go" type="button" disabled={!p.can} onclick={e => lift(p,e.currentTarget)}
      aria-label="Forge {p.name} to level {p.level+1} for {fmt(price.amount)} {ORES[price.ore]!.name} and {fmt(price.gold)} Gold">
      <span class="lv wm-row"><Icon name="anvil" size={18}/>Forge to Lv {p.level+1}</span>
      <span class="prices wm-row">
        <span class:short={(game.mine.ores[price.ore] ?? 0) < price.amount}><img src={hdOreUrl(price.ore)} alt=""/>{fmt(price.amount)}<span class="material">{ORES[price.ore]!.name}</span></span>
        <span class:short={game.gold.lt(price.gold)}><Icon name="coin" size={16}/>{fmt(price.gold)}</span>
      </span>
    </button>
  {/if}
{/snippet}

{#if !gems}
  {@const best = game.gear[item.id].best}
  <OreStock/>
  <Hearth {item} {strikes}/>
  <div class="slots wm-in" role="group" aria-label="Choose equipment">
    {#each slots as p (p.id)}
      <button type="button" aria-pressed={p.id === item.id} onclick={() => ui.gearSlot = p.id}>
        <img src={gearArt(p.id)} alt=""/><span>{p.name}<small>Lv {p.level}</small></span>
        {#if p.can}<i aria-label="Affordable"></i>{/if}
      </button>
    {/each}
  </div>
  <article bind:this={details} aria-label="{item.name} Forge level {item.level}">
    <div class="summary wm-split">
      <div class="wm-row"><h2>{item.name}</h2><b class="level">Lv {item.level}<span>/{FORGE.max}</span></b></div>
      <button type="button" class="cap" onclick={e => showHint(e,'Merge cap',MERGE_CAP_HINT)} aria-label="{item.name} merge cap T{item.cap}. What is it?">Merge cap <b>T{item.cap}</b><i>?</i></button>
    </div>
    <button class="bonus" type="button" onclick={e => showHint(e,'Forge bonus',FORGE_HINT)}>
      <span>{item.all}</span>
      <span><b>+{item.bonus}%</b>{#if item.cost}<span class="arrow">→</span><strong>+{item.after}%</strong>{/if} {item.effect}</span><i>?</i>
    </button>
    {#if best}
      <div class="equipped wm-split"><span>{item.item} T{best}</span><span>{stat(game,item.id,best)}{#if item.cost}<span class="arrow">→</span><b>{stat(game,item.id,best,item.level+1)}</b>{/if} {item.effect}</span></div>
    {/if}
    <Milestones {item}/>
    {@render upgrade(item)}
    {#if item.socket}
      <button class="socket" type="button" aria-label="{item.name} Gem Socket. {item.gem ? gemDef(item.gem.id).name : 'Empty'}" onclick={() => picker.open(item.id)}>
        {#if item.gem}
          <img alt="" src={hdGemUrl(item.gem.id)}/>
          <span><b>{gemDef(item.gem.id).name} T{item.gem.tier}</b> <span class="roll"><RollStat line={gemLine(item.gem,gemFloor(game))}/></span></span>
        {:else}
          <Icon name="gem" size={22}/>Empty socket <strong>Choose gem</strong>
        {/if}
        <Icon name="chevron" size={15}/>
      </button>
    {/if}
  </article>
{/if}
<Gems bind:this={picker} {slots} {gems} {jump}/>

<style>
  .slots { display: flex; padding-block: 4px; border-block: 1px solid var(--hair); gap: 4px; background: #101932; }
  .slots button { position: relative; flex: 1; min-height: 60px; font-size: clamp(11px,3.2cqw,14px); gap: 4px; color: var(--mist); border-radius: 6px; }
  .slots button[aria-pressed=true] { color: var(--gold); background: linear-gradient(145deg,#453340,#21253e); box-shadow: inset 0 0 0 1px var(--rim); }
  .slots img { width: clamp(19px,6.6cqw,29px); }
  .slots small { display: block; font-size: 11px; color: var(--muted); margin-top: 3px; }
  .slots i { position: absolute; right: 4px; top: 5px; background: var(--teal); box-shadow: 0 0 6px #4cdacb66; height: 5px; width: 5px; border-radius: 50%; }
  article { padding: 6px var(--gutter-r) 7px var(--gutter-l); }
  .summary h2 { font-size: clamp(26px,8cqw,34px); }
  .level { color: var(--gold); font-size: 14px; }
  .level span { color: var(--muted); font-weight: 500; }
  .cap,.bonus { min-height: 34px; font-size: 13px; color: var(--mist); font-weight: 550; justify-content: flex-start; }
  .cap { min-height: 44px; }
  .cap b,.bonus b { color: var(--gold); }
  .cap i,.bonus i { font: 600 10px var(--f-ui); width: 15px; height: 15px; display: inline-grid; place-items: center; border-radius: 50%; border: 1px solid #7790b4a1; color: var(--muted); }
  .bonus { width: 100%; font-size: clamp(12px,3.6cqw,15px); }
  .bonus span:first-child { margin-right: auto; }
  .arrow { padding-inline: 4px; }
  strong,.equipped b { color: var(--teal); }
  .equipped { font-size: 12px; color: var(--muted); padding-right: 21px; }
  .lift,.status { display: flex; width: 100%; min-height: 49px; justify-content: space-between; }
  .lift { font-size: 15px; padding-inline: 14px; }
  .lv { white-space: nowrap; gap: 5px; }
  .prices { gap: 11px; font-size: 13px; }
  .prices > span { display: inline-flex; gap: 4px; align-items: center; white-space: nowrap; }
  .prices img { width: 18px; height: 18px; }
  .short { color: #ffb6a8; }
  .status { justify-content: center; border: 1px solid var(--rule); border-radius: 7px; color: var(--mist); }
  strong.status { color: var(--teal); }
  .socket { width: 100%; gap: 10px; text-align: left; min-height: 58px; margin-top: 11px; border-top: 1px solid var(--hair); color: var(--mist); font-size: 13px; justify-content: flex-start; }
  .socket img { width: 31px; }
  .socket > span { flex: 1; } .socket strong { margin-left: auto; }
  .socket .roll { font-weight: 500; display: block; font-size: 12px; margin-top: 3px; }
  @container(max-width: 410px) {
    .lift { padding-inline: 9px; font-size: 14px; }
    .prices { gap: 7px; font-size: 12px; }
    .prices > span { gap: 3px; }
  }
  @container(max-width:355px) {
    .slots button { flex-direction: column; gap: 2px; } .slots small { margin-top: 0; }
    .prices .material { display: none; }
    .arrow { padding-inline: 2px; }
    .summary .wm-row { gap: 5px; }
    .level,.cap { font-size: 12px; }
    .cap { gap: 4px; }
  }
</style>
