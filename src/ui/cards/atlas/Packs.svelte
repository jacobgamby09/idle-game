<script lang="ts">
  import { CARDS, CARD_RARITIES, canOpenPack, packsStored, type CardId, type PackId } from '../../../core/index';
  import { CARD_ART, CARD_BACK, PACK_ART } from '../../art/cards';
  import { hdBgUrl } from '../../art/hd';
  import { game, ui } from '../../game.svelte';
  import Icon from '../../Icon.svelte';
  import { CARD_COLOR } from '../../labels';
  import { PACK_NAME, nextStocked, openPack } from '../open';
  import { color, gate, odds, pct, pool, scene, shelf, short } from './cards';
  import Modal from './Modal.svelte';
  import Reveal from './Reveal.svelte';
  import Sky from './Sky.svelte';

  let { vault, inspect }: { vault: boolean; inspect: (id: CardId) => void } = $props();
  const packs = $derived(shelf(game));
  const stock = $derived(game.cards.stock);
  let picked = $state<PackId | null>(null);
  const selected = $derived(picked && packs.includes(picked) ? picked : nextStocked('standard') ?? 'standard');
  const guarantee = $derived(game.cards.dry >= CARDS.pity && stock.starter === 0);
  let info = $state<PackId | null>(null);
  function choose(step: number) {
    picked = packs[(packs.indexOf(selected) + packs.length + step) % packs.length]!;
  }
  function description(id: PackId) {
    if (gate(game,id)) return 'Unlock at ' + gate(game,id);
    if (id === 'starter') return 'Three fixed cards to start your deck';
    return CARDS.size + ' cards · ' + (id === 'standard' ? 'All open sets' : short(id) + ' only');
  }
  function action(p: PackId) {
    if (stock.starter && p !== 'starter') return 'Open your Starter Pack first';
    if (gate(game,p)) return 'Locked';
    return stock[p] ? 'Open pack' : 'None in storage';
  }
  function draw(p: PackId) {
    if (openPack(p)) picked = nextStocked(p);
  }
  const story = 'Earn packs from Notable clears, Dungeons and Landmark victories.';
</script>

{#snippet luck()}
  {#if guarantee}
    <span class="luck"><i class="north-star"></i> Rare or better guaranteed</span>
  {:else if stock.starter}
    <span class="luck starter"><i class="north-star"></i> First pack</span>
  {:else}
    <span class="cs-dim">Rare guarantee
      {#each Array(CARDS.pity) as _, i}<i class="pip" class:lit={game.cards.dry > i}></i>{/each}
    </span>
  {/if}
{/snippet}

{#if vault}
  <section class="vault" style:--tone={color[selected]}>
    <div class="stage" style:--scene={'url("' + hdBgUrl(scene[selected]) + '")'}>
      <Sky/>
      {#key selected}
        <div class="fan" class:empty={!stock[selected]}>
          <img alt="" class="back left" src={CARD_BACK} />
          <img alt="" class="back right" src={CARD_BACK} />
          <img class="foil" alt="" src={PACK_ART[selected]} />
        </div>
      {/key}
      <button type="button" class="prev" aria-label="Previous pack" onclick={() => choose(-1)}><Icon name="chevron" size={23}/></button>
      <button type="button" class="next" aria-label="Next pack" onclick={() => choose(1)}><Icon name="chevron" size={23}/></button>
    </div>
    <div class="caption cs-pad" aria-live="polite">
      <h2>{PACK_NAME[selected]} <small>×{stock[selected]}</small></h2>
      <p>{description(selected)}</p>
    </div>
    <div class="cs-pad">
      <div class="cs-split details">
        {@render luck()}
        <button type="button" onclick={() => info = selected}>{selected === 'starter' ? 'Contents' : 'View odds'} <Icon name="chevron" size={14}/></button>
      </div>
      <button type="button" class="cs-primary draw" disabled={!canOpenPack(game,selected)} aria-label="Open {PACK_NAME[selected]}" onclick={() => draw(selected)}>
        {action(selected)} {#if canOpenPack(game,selected)}<Icon name="arrow" size={19}/>{/if}
      </button>
      <h3 class="cs-label"><i class="north-star"></i> Your packs</h3>
      <div class="shelf" role="group" aria-label="Pack selection">
        {#each packs as p}
          <button type="button" class:empty={!stock[p]} aria-pressed={p === selected}
            aria-label="{PACK_NAME[p]}, {stock[p]} in storage" onclick={() => picked = p}>
            <span class="thumb">
              <img src={PACK_ART[p]} alt=""/>
              <b>{#if gate(game,p)}<Icon name="lock" size={12}/>{:else}×{stock[p]}{/if}</b>
            </span>
            <span>{short(p)}</span>
          </button>
        {/each}
      </div>
    </div>
  </section>
{:else}
  <section class="ledger cs-pad">
    <div class="banner cs-split">
      {@render luck()}
      <button type="button" onclick={() => info = selected}>Pack guide <Icon name="chevron" size={14}/></button>
    </div>
    {#each packs as p}
      {@const locked = gate(game,p)}
      <div class="line" class:empty={!stock[p]} style:--scene={'url("' + hdBgUrl(scene[p]) + '")'} style:--tone={color[p]}>
        <button type="button" class="guide" aria-label="{PACK_NAME[p]} contents and odds" onclick={() => info = p}>
          <img src={PACK_ART[p]} alt=""/>
          <span>
            <strong>{PACK_NAME[p]} {#if !locked}<b>×{stock[p]}</b>{/if}</strong>
            <span>{description(p)}</span>
          </span>
        </button>
        {#if locked}
          <span class="cs-dim lock"><Icon name="lock" size={17}/></span>
        {:else}
          <button type="button" class="cs-primary small" disabled={!canOpenPack(game,p)} aria-label="Open {PACK_NAME[p]}" onclick={() => draw(p)}>Open</button>
        {/if}
      </div>
    {/each}
  </section>
{/if}
{#if !packsStored(game)}<p class="cs-pad cs-text">{story}</p>{/if}

{#if ui.pack}
  {#key ui.pack.n}<Reveal result={ui.pack.result} {inspect} {draw}/>{/key}
{/if}

{#if info}
  {@const p = info}
  <Modal label={PACK_NAME[p] + ' contents and odds'} close={() => info = null}>
    <div class="guidebook cs-pad">
      <div class="cs-row"><img src={PACK_ART[p]} alt=""/><div><h2>{PACK_NAME[p]}</h2><p>{description(p)}</p></div></div>
      {#if p !== 'starter'}
        <h3 class="cs-label">Odds per card</h3>
        <div class="odds">
          {#each odds(p) as chance,i}
            <span>{CARD_RARITIES[i]}<strong style:color={CARD_COLOR[i]}>{pct(chance)}</strong></span>
          {/each}
        </div>
        <p>After {CARDS.pity} packs with only Common cards, the last card of the next pack is Rare or better. Epic and Legendary odds stay the same.</p>
      {/if}
      <h3 class="cs-label">{p === 'starter' ? 'Guaranteed cards' : 'Possible cards'}</h3>
      <div class="pool">
        {#each pool(game,p) as d}
          <span><img class="cs-portrait" style:--rc={CARD_COLOR[d.rarity]} src={CARD_ART[d.id]} alt="" />{d.name}</span>
        {/each}
      </div>
      <p>{story}</p>
    </div>
  </Modal>
{/if}

<style>
  .stage { position: relative; height: clamp(174px,min(56cqw,26dvh),244px); isolation: isolate; display: grid; place-items: center; overflow: hidden; background: var(--scene) center 45% / cover; }
  .stage::before { content: ''; position: absolute; inset: 0; background: radial-gradient(ellipse at 50% 50%,color-mix(in srgb,var(--tone) 38%, transparent),transparent 58%),linear-gradient(#0e1730d9,transparent 20% 65%,#0b1227); }
  .fan { position: absolute; height: 75%; aspect-ratio: 96/134; filter: drop-shadow(0 6px 6px #03071dd1); }
  .fan img { position: absolute; image-rendering: pixelated; }
  .back { width: 73%; top: 16%; }
  .left { left: -29%; transform: rotate(-22deg); }
  .right { right: -29%; transform: rotate(22deg); }
  .foil { width: 100%; filter: drop-shadow(0 0 7px color-mix(in srgb,var(--tone) 55%,transparent)); }
  .prev,.next { position: absolute; width: 46px; height: 68px; color: var(--gold); background: #070d21a6; border: 1px solid #e8c48340; border-radius: 6px; }
  .prev { left: calc(var(--gutter-l) - 6px); transform: rotate(180deg); }
  .next { right: calc(var(--gutter-r) - 6px); }
  .caption { text-align: center; margin-top: 5px; }
  .caption h2 { display: flex; justify-content: center; align-items: center; gap: 9px; font-size: clamp(27px,8cqw,34px); }
  .caption small { font: 750 14px var(--f-ui); color: var(--tone); border: 1px solid color-mix(in srgb,var(--tone) 48%,transparent); padding: 2px 6px; border-radius: 6px; }
  .caption p { font-size: 13px; margin: 4px 0 9px; color: var(--light); }
  .luck,.details span,.banner span { display: flex; gap: 7px; align-items: center; font-size: 13px; }
  .luck { color: #a4d5ff; font-weight: 650; }
  .starter { color: var(--gold); }
  .pip { width: 9px; height: 9px; background: #293653; border: 1px solid var(--blue); transform: rotate(45deg); }
  .pip.lit { background: var(--blue); }
  .details, .banner { border-top: 1px solid var(--edge); }
  .details button,.banner button { color: var(--light); font-size: 13px; }
  .draw { width: 100%; }
  h3 { margin: 23px 0 11px; }
  .shelf { display: grid; grid-auto-columns: minmax(0,1fr); grid-auto-flow: column; gap: 6px; }
  .shelf button { flex-direction: column; gap: 5px; font-size: clamp(10px,3cqw,12px); border-radius: 7px; min-height: 90px; padding: 7px 0; background: var(--field); box-shadow: inset 0 0 0 1px var(--rule); }
  .shelf [aria-pressed=true] { box-shadow: inset 0 0 0 1.5px var(--gold),inset 0 0 18px #ffda9024; color: var(--gold); background: linear-gradient(140deg,#373450,#191f38); }
  .thumb { position: relative; display: grid; place-items: center; width: 76%; max-width: 46px; }
  .thumb img { width: 100%; image-rendering: pixelated; }
  .thumb b { position: absolute; bottom: -1px; right: -4px; background: #0c152b; border: 1px solid #536489; padding: 1px 3px; border-radius: 4px; font-size: 11px; }
  .empty img { filter: grayscale(.85); opacity: .48; }
  .empty { color: var(--muted); }
  .line { display: flex; justify-content: space-between; align-items: center; background: linear-gradient(94deg,#131d333b,#131c35e8 41%,#101930),var(--scene) center / cover; border: 1px solid var(--rule); border-left: 2px solid var(--tone); padding-right: 10px; border-radius: 7px; margin-bottom: 8px; }
  .guide { flex: 1; text-align: left; justify-content: flex-start; padding: 7px 6px; gap: 10px; }
  .guide img { width: clamp(42px,14cqw,57px); image-rendering: pixelated; filter: drop-shadow(0 2px 3px #040818); }
  .guide strong { display: block; font-size: clamp(13px,3.8cqw,16px); }
  .guide b { color: var(--tone); font-size: 13px; margin-left: 3px; }
  .guide span span,.guidebook p { color: var(--muted); font-size: 12px; font-weight: 500; }
  .small,.lock { width: clamp(60px,19cqw,78px); font-size: 14px; min-height: 44px; margin-left: auto; }
  .lock { text-align: center; }
  .guidebook { padding-block: 18px calc(var(--safe-b) + 22px); }
  .guidebook h2 { font-size: clamp(24px,6.6cqw,29px); }
  .guidebook .cs-row { padding-right: 32px; }
  .guidebook .cs-row img { width: 50px; }
  .odds { display: grid; grid-template-columns: repeat(4,1fr); gap: 4px; margin-bottom: 10px; }
  .odds span { font-size: 12px; text-align: center; padding: 8px 0; background: #0c142b; border-radius: 5px; }
  .odds strong { display: block; font-size: 17px; }
  .pool { display: grid; grid-template-columns: 1fr 1fr; gap: 7px; margin-bottom: 14px; }
  .pool span { display: flex; gap: 6px; align-items: center; font-size: 12px; }
  .pool img { width: 32px; }
  @container (max-width: 355px) {
    .shelf { gap: 3px; }
    .shelf button { font-size: 10px; letter-spacing: -.3px; }
    .guide { gap: 5px; }
    .luck,.details span,.banner span,.details button,.banner button { font-size: 11.5px; }
  }
  @media (max-height: 720px) { .stage { height: min(45cqw,22dvh); } h3 { margin-block: 15px 8px; } }
  @media (prefers-reduced-motion: no-preference) {
    .fan { animation: lift .28s ease-out, drift 4s infinite ease-in-out .28s; }
    @keyframes lift { from { opacity: .25; transform: translateY(10px) scale(.9); } }
    @keyframes drift { 50% { transform: translateY(-4px); } }
  }
</style>
