<script lang="ts">
  import {
    ZD, autoOpen, canEnterDelve, cardsUnlocked, enterDelve, keystoneDef, keystoneSlot, packChance, setAuto,
    zdCollected, zdDef, zdEnemy, zdEnemyId, zdOpen, zdRing, zdRoomCount, zdUniques, zdWait, zdWins, zoneDef,
  } from '../../core/index';
  import { game, go, save, ui } from '../game.svelte';
  import { DELVE_VISUALS, hdEnemyUrl, hdIconUrl } from '../art/hd';
  import { clock, enemyTags, gradeColor, rollMax, slotDef } from '../labels';
  import { entryBlock, landmark, pct, trophies } from './dungeons';
  import Icon from '../Icon.svelte';

  let { hunt = false }: { hunt?: boolean } = $props();
  const d = $derived(zdDef(ui.dungeon));
  const hero = $derived(game.heroes[ui.hero] ?? game.heroes[0]!);
  const look = $derived(DELVE_VISUALS[d.id]);
  const rooms = $derived(zdRoomCount(d.id));
  const found = $derived(zdCollected(game,d.id));
  const total = $derived(zdUniques(d.id));
  const slots = $derived([...new Set(zoneDef(d.zone).mobs.map(m => slotDef(m.drop.slot).name))]);
  const wait = $derived(Math.ceil(zdWait(game,d.id)));
  const repeat = $derived(hero.auto === d.id);
  const ready = $derived(autoOpen(game,d.id));
  const block = $derived(entryBlock(game,hero,d.id));
  function start() {
    if (!enterDelve(game,hero,d.id)) return;
    save();
    ui.delve = { hero: hero.id, id: d.id };
  }
  function toggle() {
    if (setAuto(game,hero,repeat ? null : d.id)) save();
  }
  function atlas() {
    go('atlas');
    ui.atlasNode = landmark(d.id).id;
  }
</script>

{#snippet enemies()}
  <div class="foes dg-in">
    {#each [false,true] as boss}
      {@const foe = zdEnemy(zdEnemyId(d.id,boss ? rooms + 1 : 1))}
      <div class="enemy">
        <span class="faces" class:boss>
          {#each boss ? [look.boss] : look.mobs as id}<img src={hdEnemyUrl(id)} alt="" />{/each}
        </span>
        <div>
          <b>{boss ? d.bossName : rooms + ' rooms'}</b>
          {#if boss}<small>Boss</small>{/if}
          <div class="traits">{enemyTags(foe).map(t => t.text).join(' · ') || 'No modifiers'}</div>
        </div>
      </div>
    {/each}
  </div>
{/snippet}

{#snippet controls()}
  <div class="controls dg-in" class:dock={hunt}>
    <button class="auto dg-split" type="button" role="switch" aria-label="Auto-Repeat {d.name} with {hero.name}" aria-checked={repeat} disabled={!ready} onclick={toggle}>
      <span>Auto-Repeat</span>
      <span class="dg-row">
        {#if !ready}<Icon name="lock" size={13}/> Win once
        {:else if hero.auto && !repeat}{hero.name} · {zdDef(hero.auto).name}
        {:else}{hero.name} · {repeat ? 'On' : 'Off'}{/if}
        <i></i>
      </span>
    </button>
    <button type="button" class="enter dg-primary" disabled={!canEnterDelve(game,hero,d.id)} onclick={start}>
      <span>{block || 'Enter ' + d.name}</span>
      <span class="cost dg-row">{#if wait}<Icon name="clock" size={16}/>{clock(wait)}{:else if d.free}Free{:else}<Icon name="key" size={17}/>1{/if}</span>
    </button>
  </div>
{/snippet}

{#snippet loot()}
  <div class="drops dg-in">
    <div class="dg-split">
      <h3>Drop Table <small class:complete={found === total}>{found}/{total}</small></h3>
      {#if d.keystone}
        <span class="goal" class:complete={found === total}>
          {#if found === total}✓{:else}<Icon name="lock" size={12}/>{/if}
          +{pct(ZD.collection)} Ring {zdRing(d.id)} Keys
        </span>
      {/if}
    </div>
    {#each trophies(game,d.id) as item (item.icon)}
      <div class="drop" class:missing={!item.owned}>
        <span class="gem dg-center" class:stone={item.stone}><img src={hdIconUrl(item.icon)} alt=""/></span>
        <div>
          <div class="identity"><b>{item.name}</b>
            {#if item.owned}
              <small style:color={gradeColor(item.q)}>Owned {item.line}{rollMax(item.q) ? ' MAX' : ''}</small>
            {:else if item.stone}<small>Keystone</small>{/if}
          </div>
          <p>{item.range}</p>
        </div>
        <b class="chance">{pct(item.chance)}</b>
      </div>
    {/each}
    {#if cardsUnlocked(game)}
      <div class="pack dg-row"><Icon name="cards" size={17}/>Booster Pack <b>{pct(Math.min(1,packChance(game,'dungeon')))}</b></div>
    {/if}
    <div class="base">
      <h4>Clear rewards</h4>
      <div class="rewards dg-row">
        <span><Icon name="coin" size={15}/>Gold</span>
        {#if d.scrolls}<span><Icon name="scroll" size={16}/>+{d.scrolls} base Scrolls</span>{/if}
        {#if d.bonus && !zdWins(game,d.id)}<span><Icon name="scroll" size={16}/>+{d.bonus} first clear</span>{/if}
        <span><b style:color={'var(--t' + d.gear + ')'}>T{d.gear}</b> {slots.join(' / ')}</span>
      </div>
    </div>
    {#if keystoneSlot(game)}
      <button class="kit dg-row" type="button" onclick={() => go('relics')}>
        <Icon name="keystone" size={19}/>
        <span>{hero.name} · {hero.keystone ? keystoneDef(hero.keystone).name : 'No Keystone'}</span>
        Relics <Icon name="chevron" size={14}/>
      </button>
    {/if}
  </div>
{/snippet}

{#if !zdOpen(game,d.id)}
  <div class="gate dg-in">
    <p>Conquer {landmark(d.id).name} in Ring {zdRing(d.id)}</p>
    <button type="button" class="dg-primary" onclick={atlas}>Find on Atlas <Icon name="arrow" size={18}/></button>
  </div>
{:else if hunt}
  {@render loot()}
  {@render enemies()}
  {@render controls()}
{:else}
  <div class="portal-body">
    {@render enemies()}
    {@render controls()}
  </div>
  {@render loot()}
{/if}

<style>
  .foes { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; padding-block: 14px 10px; }
  .enemy { display: flex; align-items: center; gap: 7px; }
  .enemy b { font-size: clamp(12px,3.55cqw,14px); }
  .enemy small { margin-left: 5px; font-size: 10px; color: var(--enemy); }
  .faces { display: flex; width: clamp(37px,11cqw,50px); flex: none; }
  .faces img { width: 70%; object-fit: contain; }
  .faces img + img { margin: 8px 0 0 -40%; }
  .faces img:first-child:not(:last-child) { margin-top: -6px; }
  .faces.boss img { width: 100%; }
  .traits { font-size: clamp(11px,3cqw,12px); color: var(--muted); line-height: 1.4; margin-top: 2px; text-wrap: pretty; }
  .controls { padding-bottom: 14px; }
  .dock { position: sticky; bottom: 0; background: linear-gradient(#101932fa,#0c142b 60%); padding-bottom: calc(15px + var(--safe-b)); box-shadow: 0 -8px 14px #08112255; }
  .auto { border-top: 1px solid var(--edge); font-size: 14px; width: 100%; min-height: 49px; text-align: left; }
  .auto span:last-child { color: var(--muted); font: 600 12px var(--f-ui); text-align: right; }
  .auto i { width: 38px; height: 23px; flex: none; padding: 3px; border-radius: 20px; background: #394561; transition: background .2s; }
  .auto i::before { content: ''; display: block; width: 17px; height: 17px; border-radius: 50%; background: #f2f5ff; transition: transform .18s; }
  .auto[aria-checked=true] i { background: var(--teal); }
  .auto[aria-checked=true] i::before { background: #103237; transform: translateX(15px); }
  .auto[aria-checked=true] span:last-child { color: var(--teal); }
  .auto:disabled i { opacity: .46; }
  .enter,.gate button { width: 100%; }
  .cost { border-left: 1px solid #6d552c61; padding-left: 12px; margin-left: 6px; gap: 5px; font-size: 14px; }
  .enter:not(:disabled) .cost :global(img) { filter: drop-shadow(0 1px #684320); }
  .drops { padding-block: 9px; }
  h3 { font-size: clamp(22px,6.6cqw,26px); display: flex; align-items: baseline; gap: 7px; }
  h3 small,.goal { font: 650 12px var(--f-ui); color: var(--muted); letter-spacing: 0; }
  .goal { display: flex; align-items: center; gap: 4px; font-size: clamp(11px,3cqw,12px); }
  .complete { color: var(--gold); }
  .drop { display: grid; align-items: center; gap: 10px; grid-template-columns: 39px minmax(0,1fr) auto; border-bottom: 1px solid var(--edge); padding: 10px 0; }
  .gem { width: 39px; height: 39px; background: linear-gradient(140deg,#1d374d,#121d37); border: 1px solid #527389; border-radius: 7px; }
  .gem img { width: 82%; height: 82%; object-fit: contain; }
  .gem.stone { border-color: var(--rim); background: linear-gradient(135deg,#4c3933,#1b2039); }
  .missing img { filter: grayscale(1) brightness(.7); }
  .missing .gem { border: 1px dashed #647291; background: #111a31; }
  .identity { display: flex; align-items: baseline; flex-wrap: wrap; gap: 1px 7px; }
  .identity small { font-size: 11px; font-weight: 700; color: var(--gold); }
  .drop p { font-size: 12px; color: var(--muted); margin-top: 2px; }
  .chance { font-size: 14px; font-weight: 750; color: var(--gold); }
  .pack { font-size: 13px; padding-block: 10px; color: var(--mist); }
  .pack b { margin-left: auto; }
  .base { padding-block: 12px; border-block: 1px solid var(--edge); }
  h4 { font: 750 11px var(--f-ui); text-transform: uppercase; letter-spacing: 1.3px; color: var(--mist); margin: 0 0 6px; }
  .rewards { gap: 7px 12px; flex-wrap: wrap; font-size: 13px; }
  .rewards span { display: inline-flex; gap: 5px; align-items: center; }
  .kit { width: 100%; font-size: 13px; color: var(--gold); }
  .kit span { flex: 1; text-align: left; color: var(--mist); }
  .gate { padding-block: 22px; text-align: center; color: var(--mist); }
  .gate p { margin-bottom: 14px; }
  @container (max-width: 355px) {
    .enemy { align-items: flex-start; gap: 4px; }
    .enemy small { display: block; margin: 0; }
    .faces { width: 31px; }
    .auto { font-size: 13px; }
    .auto span:last-child { font-size: 11px; }
    .goal { font-size: 10px; }
    .drop { gap: 7px; }
  }
  @media (max-height: 720px) { .foes { padding-block: 10px; } .auto { min-height: 44px; } }
  @media (max-height: 740px) {
    .portal-body { display: flex; flex-direction: column; }
    .portal-body .controls { order: -1; padding-bottom: 4px; }
    .portal-body .auto { border-top: 0; }
  }
</style>
