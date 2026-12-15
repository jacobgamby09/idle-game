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
  import { levels, plan, type Plan } from './workshop';

  let { blueprint, gems, showForge }: { blueprint: boolean; gems: boolean; showForge: () => void } = $props();
  const slots = $derived(openSlots(game).map(s => plan(game,s)));
  const item = $derived(slots.find(s => s.id === ui.gearSlot) ?? slots[0]!);
  let strikes = $state(0);
  let picker: Gems;
  let board: HTMLElement;

  function lift(p: Plan, button: HTMLButtonElement) {
    if (!forge(game,p.id)) return;
    ui.gearSlot = p.id;
    save();
    strikes++;
    pulse(button.closest('article'),'forge',[{backgroundColor:'#715040'},{backgroundColor:'transparent'}],{duration:420});
    if (p.next) toast('<b>' + p.name + ' · Forge ' + p.next.at + '</b> · ' + (p.next.at === FORGE.socket ? 'Gem Socket open' : p.next.label + ' unlocked'));
  }
  async function jump(id: SlotId) {
    ui.gearSlot = id;
    showForge();
    await tick();
    board.querySelector('article.selected')?.scrollIntoView({block:'nearest'});
  }
</script>

{#snippet upgrade(p: Plan)}
  {@const price = p.cost}
  {#if !price}
    <strong class="status wm-row"><i class="north-star"></i>Max level</strong>
  {:else if p.shut}
    <button type="button" class="status" onclick={() => { ui.depth = game.mine.depth; go('mining'); }}>
      <Icon name="lock" size={14}/>Ore from Floor {price.ore+1}{#if !blueprint}<Icon name="chevron" size={14}/>{/if}
    </button>
  {:else}
    <button class="lift wm-go" type="button" disabled={!p.can} onclick={e => lift(p,e.currentTarget)}
      aria-label="Forge {p.name} to level {p.level+1} for {fmt(price.amount)} {ORES[price.ore]!.name} and {fmt(price.gold)} Gold">
      <span class="lv wm-row"><Icon name="anvil" size={18}/>Forge {p.level+1}</span>
      <span class="prices wm-row">
        <span class:short={(game.mine.ores[price.ore] ?? 0) < price.amount}><img src={hdOreUrl(price.ore)} alt=""/>{fmt(price.amount)}{#if !blueprint}<span class="material">{ORES[price.ore]!.name}</span>{/if}</span>
        <span class:short={game.gold.lt(price.gold)}><Icon name="coin" size={16}/>{fmt(price.gold)}</span>
      </span>
    </button>
  {/if}
{/snippet}

{#snippet details(p: Plan)}
  {@const best = game.gear[p.id].best}
  <article class:selected={item.id === p.id} aria-label="{p.name} Forge level {p.level}">
    <div class="summary wm-split">
      <div class="wm-row">
        {#if blueprint}<span class="draft"><img alt="" src={gearArt(p.id)}/></span>{/if}
        <div>
          <div class="wm-row"><h2>{p.name}</h2><b class="level">Lv {p.level}<span>/{FORGE.max}</span></b></div>
          <button type="button" class="cap" onclick={e => showHint(e,'Merge cap',MERGE_CAP_HINT)} aria-label="{p.name} merge cap T{p.cap}. What is it?">Merge cap <b>T{p.cap}</b><i>?</i></button>
        </div>
      </div>
      {#if blueprint}{@render upgrade(p)}
      {:else}
        <button class="gear" type="button" onclick={() => go('gear')}>Gear <Icon name="chevron" size={15}/></button>
      {/if}
    </div>
    <button class="bonus" type="button" onclick={e => showHint(e,'Forge bonus',FORGE_HINT)}>
      <span>{p.all}</span>
      <span><b>+{p.bonus}%</b>{#if p.cost}<span class="arrow">→</span><strong>+{p.after}%</strong>{/if} {p.effect}</span><i>?</i>
    </button>
    {#if !blueprint && best}
      <div class="equipped wm-split"><span>{p.item} T{best}</span><span>{stat(game,p.id,best)}{#if p.cost}<span class="arrow">→</span><b>{stat(game,p.id,best,p.level+1)}</b>{/if} {p.effect}</span></div>
    {/if}
    <div class="progress" role="img" aria-label="Forge level {p.level} of {FORGE.max}">
      {#each Array(FORGE.max) as _,i}
        <span class:reached={i < p.level} class:mile={levels.some(m => m.at === i + 1)}></span>
      {/each}
    </div>
    <div class="milestones">
      {#each levels as m}
        <span class:got={p.level >= m.at} class:up={p.next === m}>
          {#if p.level >= m.at}✓{:else}<Icon name="lock" size={11}/>{/if} {m.at} · {m.label}
        </span>
      {/each}
    </div>
    {#if !blueprint}{@render upgrade(p)}{/if}
    {#if p.socket}
      <button class="socket" type="button" aria-label="{p.name} Gem Socket. {p.gem ? gemDef(p.gem.id).name : 'Empty'}" onclick={() => picker.open(p.id)}>
        {#if p.gem}
          <img alt="" src={hdGemUrl(p.gem.id)}/>
          <span><b>{gemDef(p.gem.id).name} T{p.gem.tier}</b> <span class="roll"><RollStat line={gemLine(p.gem,gemFloor(game))}/></span></span>
        {:else}
          <Icon name="gem" size={22}/>Empty socket <strong>Choose gem</strong>
        {/if}
        <Icon name="chevron" size={15}/>
      </button>
    {:else}
      <div class="locked wm-row"><Icon name="lock" size={14}/>Gem Socket · Forge {FORGE.socket}</div>
    {/if}
  </article>
{/snippet}

<div class="board" class:blueprint bind:this={board}>
  {#if !gems}
    <OreStock/>
    {#if blueprint}
      <div class="legend wm-in wm-split">
        <span class="wm-label wm-row"><Icon name="anvil" size={17}/>Shared upgrades</span>
        <button type="button" class="gear" onclick={() => go('gear')}>Gear <Icon name="chevron" size={14}/></button>
      </div>
      <div class="plans">{#each slots as p (p.id)}{@render details(p)}{/each}</div>
    {:else}
      <Hearth {item} {strikes}/>
      <div class="slots wm-in" role="group" aria-label="Choose equipment">
        {#each slots as p (p.id)}
          <button type="button" aria-pressed={p.id === item.id} onclick={() => ui.gearSlot = p.id}>
            <img src={gearArt(p.id)} alt=""/><span>{p.name}<small>Lv {p.level}</small></span>
            {#if p.can}<i aria-label="Affordable"></i>{/if}
          </button>
        {/each}
      </div>
      {@render details(item)}
    {/if}
  {/if}
  <Gems bind:this={picker} {slots} {gems} {jump}/>
</div>

<style>
  .board { --hot: var(--gold); }
  .blueprint { --hot: var(--ice); }
  .plans { background: linear-gradient(90deg,#4275b415 1px,transparent 1px) 50% 50% / 18px 18px,linear-gradient(#4275b415 1px,transparent 1px) 50% 50% / 18px 18px; }
  .slots { display: flex; padding-block: 4px; border-block: 1px solid var(--hair); gap: 4px; background: #101932; }
  .slots button { position: relative; flex: 1; min-height: 60px; font-size: clamp(11px,3.2cqw,14px); gap: 4px; color: var(--mist); border-radius: 6px; }
  .slots button[aria-pressed=true] { color: var(--gold); background: linear-gradient(145deg,#453340,#21253e); box-shadow: inset 0 0 0 1px var(--rim); }
  .slots img { width: clamp(19px,6.6cqw,29px); }
  .slots small { display: block; font-size: 11px; color: var(--muted); margin-top: 3px; }
  .slots i { position: absolute; right: 4px; top: 5px; background: var(--teal); box-shadow: 0 0 6px #4cdacb66; height: 5px; width: 5px; border-radius: 50%; }
  article { padding: 14px var(--gutter-r) 7px var(--gutter-l); }
  .blueprint article { border-block: 1px solid #3c597e; background: linear-gradient(105deg,#21467369,#0a1429a1); margin: 0 0 10px; padding-block: 11px 0; }
  .legend span { color: var(--ice); }
  .gear { color: var(--gold); gap: 4px; font-size: 13px; }
  .summary h2 { font-size: clamp(26px,8cqw,34px); }
  .level { color: var(--hot); font-size: 14px; }
  .level span { color: var(--muted); font-weight: 500; }
  .cap,.bonus { min-height: 34px; font-size: 13px; color: var(--mist); font-weight: 550; justify-content: flex-start; }
  .cap b,.bonus b { color: var(--hot); }
  .cap i,.bonus i { font: 600 10px var(--f-ui); width: 15px; height: 15px; display: inline-grid; place-items: center; border-radius: 50%; border: 1px solid #7790b4a1; color: var(--muted); }
  .bonus { width: 100%; font-size: clamp(12px,3.6cqw,15px); }
  .bonus span:first-child { margin-right: auto; }
  .arrow { padding-inline: 4px; }
  strong,.equipped b { color: var(--teal); }
  .equipped { font-size: 12px; color: var(--muted); padding-right: 21px; }
  .progress { display: flex; gap: 5px; margin: 17px 0 9px; }
  .progress span { flex: 1; height: 6px; background: #304161; position: relative; border-radius: 2px; }
  .progress .reached { background: var(--hot); box-shadow: inset 0 1px #fffa; }
  .progress .mile::after { content: ''; width: 9px; height: 9px; background: #182440; border: 1px solid var(--hot); position: absolute; inset: 50% 0 auto auto; transform: translate(-45%,-50%) rotate(45deg); }
  .progress .mile.reached::after { background: var(--hot); box-shadow: 0 0 6px #ffdc9454; }
  .milestones { display: flex; justify-content: space-between; gap: 4px; margin-bottom: 15px; }
  .milestones span { display: flex; align-items: center; gap: 3px; font-weight: 600; font-size: clamp(11px,3.2cqw,13px); color: var(--muted); }
  .milestones .got { color: var(--teal); } .milestones .up { color: var(--hot); }
  .lift,.status { display: flex; width: 100%; min-height: 49px; justify-content: space-between; }
  .lift { font-size: 15px; padding-inline: 14px; }
  .lv { white-space: nowrap; gap: 5px; }
  .prices { gap: 11px; font-size: 13px; }
  .prices > span { display: inline-flex; gap: 4px; align-items: center; }
  .prices img { width: 18px; height: 18px; }
  .short { color: #ffb6a8; }
  .status { justify-content: center; border: 1px solid var(--rule); border-radius: 7px; color: var(--mist); }
  strong.status { color: var(--teal); }
  .socket,.locked { width: 100%; gap: 10px; text-align: left; min-height: 58px; margin-top: 11px; border-top: 1px solid var(--hair); color: var(--mist); font-size: 13px; justify-content: flex-start; }
  .locked { justify-content: center; color: var(--muted); }
  .socket img { width: 31px; }
  .socket > span { flex: 1; } .socket strong { margin-left: auto; }
  .socket .roll { font-weight: 500; display: block; font-size: 12px; margin-top: 3px; }
  .draft { display: grid; place-items: center; width: 46px; height: 46px; background: #132642; box-shadow: inset 0 0 0 1px #577fa7; border-radius: 7px; }
  .draft img { width: 34px; }
  .blueprint h2 { font-size: clamp(22px,6cqw,27px); }
  .blueprint .level,.blueprint .cap { font-size: 12px; }
  .blueprint .cap { min-height: 28px; }
  .blueprint .lift,.blueprint .status { flex-direction: column; width: max(37%,121px); min-height: 53px; gap: 3px; padding: 6px 3px; justify-content: center; font-size: 13px; }
  .blueprint .status { color: var(--ice); font-size: 12px; }
  .blueprint .lift:enabled { color: #11233d; background: linear-gradient(#b8e4ff,#82b9e8); box-shadow: inset 0 1px #fff,0 2px #436993; }
  .blueprint .prices { font-size: 12px; gap: 6px; } .blueprint .prices span { gap: 2px; } .blueprint .prices img { width: 15px; }
  .blueprint .progress { margin: 7px 0; } .blueprint .milestones { margin-bottom: 8px; }
  .blueprint .socket,.blueprint .locked { min-height: 45px; margin-top: 0; }
  .blueprint .socket .roll { display: inline; margin-left: 5px; }
  .blueprint .socket img { width: 23px; }
  @container(max-width: 375px) {
    .lift { padding-inline: 10px; font-size: 14px; }
    .prices { gap: 7px; font-size: 12px; }
    .prices > span { gap: 3px; }
  }
  @container(max-width:355px) {
    .slots button { flex-direction: column; gap: 2px; } .slots small { margin-top: 0; }
    .prices .material { display: none; }
    .arrow { padding-inline: 2px; }
    .draft { width: 34px; height: 40px; } .draft img { width: 29px; }
    .blueprint .level span { display: none; } .blueprint .prices { font-size: 11px; }
    .blueprint .lift,.blueprint .status { width: 116px; }
    .blueprint .socket .roll { display: block; margin-left: 0; }
  }
  @media(max-height:720px) { article { padding-top: 9px; } .progress { margin-top: 11px; } .milestones { margin-bottom: 10px; } }
</style>
