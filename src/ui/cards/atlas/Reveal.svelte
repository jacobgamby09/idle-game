<script lang="ts">
  import { CARD_RARITIES, cardsOwned, CARD_LIST, type CardId, type PackId, type PackResult } from '../../../core/index';
  import { CARD_ART, CARD_BACK, PACK_ART } from '../../art/cards';
  import { hdBgUrl } from '../../art/hd';
  import { game, ui } from '../../game.svelte';
  import Icon from '../../Icon.svelte';
  import { CARD_COLOR, cardStatText } from '../../labels';
  import { PACK_NAME, nextStocked, upgrade } from '../open';
  import { cardInfo, scene, short } from './cards';
  import Modal from './Modal.svelte';
  import Sky from './Sky.svelte';
  import Tile from './Tile.svelte';

  let { result, inspect, draw }: { result: PackResult; inspect: (id: CardId) => void; draw: (p: PackId) => void } = $props();
  // Hver pack har et unikt nummer i Packs. Her vendes kun de allerede tildelte kort.
  // svelte-ignore state_referenced_locally
  const pulls = result.cards;
  const best = pulls.reduce((a,p,i) => p.rarity > pulls[a]!.rarity || (p.rarity === pulls[a]!.rarity && p.isNew && !pulls[a]!.isNew) ? i : a,0);
  let shown = $state(pulls.map(() => false));
  let focus = $state(-1);
  const featured = $derived(pulls[focus]);
  const c = $derived(featured ? cardInfo(game, featured.id) : null);
  const done = $derived(shown.every(Boolean));
  const next = $derived(nextStocked(result.pack));
  const fresh = pulls.filter(p => p.isNew).length;
  const dupes = pulls.length - fresh;
  const summary = [
    fresh && fresh + (fresh === 1 ? ' new card' : ' new cards'),
    dupes && dupes + (dupes === 1 ? ' copy' : ' copies'),
  ].filter(Boolean).join(' · ');
  function flip(i: number) { shown[i] = true; focus = i; }
  function all() {
    focus = best;
    shown = pulls.map(() => true);
  }
  function up(id: CardId) {
    if (upgrade(id)) focus = pulls.findIndex(p => p.id === id);
  }
  function close() { ui.pack = null; }
</script>

<Modal label={PACK_NAME[result.pack] + ' opened'} full close={close}>
  <div class="opening" style:--scene={'url("' + hdBgUrl(scene[result.pack]) + '")'} style:--rc={c ? CARD_COLOR[c.rarity] : 'var(--gold)'}>
    <header class="cs-pad cs-split">
      <b class="cs-row"><img src={PACK_ART[result.pack]} alt=""/>{PACK_NAME[result.pack]}</b>
      <span>{done ? cardsOwned(game) + '/' + CARD_LIST.length + ' collected' : shown.filter(Boolean).length + ' of ' + pulls.length}</span>
    </header>
    <div class="spot">
      <Sky/>
      {#key focus}
        {#if c}
          <button type="button" class="prize" aria-label="Inspect {c.name}" onclick={() => c && inspect(c.id)}>
            <img class="cs-portrait" src={CARD_ART[c.id]} alt="" />
          </button>
          {#each Array(12) as _, i}<i class="spark" style:--a={i * 30 + 'deg'}><span class="north-star"></span></i>{/each}
        {:else}
          <div class="wrapper" aria-hidden="true">
            <img class="top" src={PACK_ART[result.pack]} alt=""/>
            <img class="bottom" src={PACK_ART[result.pack]} alt=""/>
            <span></span>
          </div>
        {/if}
      {/key}
    </div>
    <div class="copy cs-pad" aria-live="polite">
      {#if c}
        <span>{CARD_RARITIES[c.rarity]} · {short(c.set)} · Lv {c.level}</span>
        <h2>{c.name}</h2>
        <p>Passive · {c.effects.passive.map(f => cardStatText(f.stat,f.value)).join(' · ')}</p>
      {:else}
        <span>{result.pity ? 'Rare or better guaranteed' : 'Pack opened'}</span>
        <h2>Turn over your cards</h2>
        <p>Tap any card to reveal it.</p>
      {/if}
    </div>
    <div class="cards cs-pad">
      {#each pulls as pull,i}
        {#if shown[i]}
          <div class="turned">
            <Tile id={pull.id} {inspect} onup={up} tag={pull.isNew ? 'New' : '+1 copy'} />
          </div>
        {:else}
          <button type="button" class="back" aria-label="Reveal card {i+1}" onclick={() => flip(i)}>
            <img src={CARD_BACK} alt="" />
          </button>
        {/if}
      {/each}
    </div>
    <div class="status cs-pad">
      {#if done}
        <i class="north-star"></i> {summary} <i class="north-star"></i>
      {:else}Cards added to your collection{/if}
    </div>
    <footer class="cs-row cs-pad">
      {#if done}
        <button type="button" class="cs-secondary" onclick={close}>Done</button>
        {#if next}
          {@const p = next}
          <button type="button" class="cs-primary next" onclick={() => draw(p)}>
            <img src={PACK_ART[p]} alt=""/> Open {short(p)} · ×{game.cards.stock[p]}
          </button>
        {:else}
          <button type="button" class="cs-primary next" onclick={() => {close(); ui.cards.set = 'all'; ui.cards.tab = 'collection';}}>Collection <Icon name="arrow" size={16}/></button>
        {/if}
      {:else}
        <button type="button" class="cs-primary" onclick={all}>Reveal all <Icon name="arrow" size={17}/></button>
      {/if}
    </footer>
  </div>
</Modal>

<style>
  .opening { min-height: 100%; padding-block: var(--safe-t) calc(var(--safe-b) + 18px); display: flex; flex-direction: column; justify-content: space-between; background: radial-gradient(ellipse at 50% 32%,#243660,transparent 58%),linear-gradient(#121a36,#080e21); }
  header { min-height: 59px; color: var(--light); }
  header > span { font-size: 13px; color: var(--muted); }
  header img,.next img { width: 23px; }
  .spot { isolation: isolate; overflow: clip; position: relative; display: grid; place-items: center; height: clamp(162px,min(64cqw,31dvh),285px); }
  .spot::before { content: ''; position: absolute; inset: 0; z-index: -1; background: radial-gradient(ellipse at 50% 50%,color-mix(in srgb,var(--rc) 57%,transparent),transparent 65%),var(--scene) center 40% / cover; mask-image: linear-gradient(transparent,#000 25% 72%,transparent); }
  .prize,.wrapper { position: relative; height: 66%; aspect-ratio: 1; background: transparent; filter: drop-shadow(0 0 14px color-mix(in srgb,var(--rc) 40%,transparent)); }
  .prize img { width: 100%; height: 100%; position: absolute; inset: 0; border: 2px solid var(--rc); box-shadow: 0 0 0 3px #10172b,0 0 0 4px var(--rc); border-radius: 9px; }
  .wrapper { aspect-ratio: 96/134; transform: translateY(6%); }
  .wrapper img { width: 100%; position: absolute; inset: 0; image-rendering: pixelated; }
  .top { clip-path: inset(0 0 80%); transform-origin: center 20%; transform: translate(-5%,-12%) rotate(-12deg); }
  .bottom { clip-path: inset(20% 0 0); }
  .wrapper span { position: absolute; inset: 18% -28% auto; height: 5px; background: linear-gradient(90deg,transparent,#fff6c6 35% 65%,transparent); filter: drop-shadow(0 0 5px #ffbf5d); }
  .copy { display: grid; place-items: center; gap: 5px; text-align: center; }
  .copy > span { font-size: 11px; font-weight: 800; letter-spacing: 1.15px; text-transform: uppercase; color: var(--rc); }
  .copy h2 { font-size: clamp(29px,8cqw,35px); }
  .copy p { color: var(--light); font-size: 13px; }
  .cards { display: grid; grid-template-columns: repeat(3,minmax(0,1fr)); gap: 10px; align-items: start; padding-block: 10px 0; perspective: 700px; }
  .back { padding: 21px 5px 25px; }
  .back img { width: 100%; filter: drop-shadow(0 6px 6px #03081e); }
  .status { padding-block: 12px; color: var(--light); display: flex; gap: 10px; align-items: center; justify-content: center; font-size: 13px; }
  .status i { color: var(--gold); }
  footer button { flex: 1; }
  footer .next { flex: 2; padding-inline: 5px; font-size: clamp(13px,3.8cqw,15px); }
  .spark { position: absolute; inset: 0; display: flex; justify-content: center; transform: rotate(var(--a)); pointer-events: none; }
  .spark span { opacity: 0; color: var(--gold); }
  @media (max-height: 650px) {
    .spot { height: 24dvh; }
    header { min-height: 48px; }
    .copy h2 { font-size: 26px; }
    .status { padding-block: 5px; }
  }
  @media (prefers-reduced-motion: no-preference) {
    .turned,.prize { animation: turn .36s cubic-bezier(.15,.83,.3,1); }
    .top { animation: tear .48s ease-out; }
    .wrapper span { animation: flare .6s ease-out; }
    .spark span { animation: scatter .73s ease-out both; }
    @keyframes turn { from { transform: perspective(580px) rotateY(-100deg) scale(.8); opacity: .3; } 70% { transform: perspective(580px) rotateY(8deg) scale(1.05); } }
    @keyframes tear { from { transform: none; } 60% { transform: translate(-7%,-17%) rotate(-16deg); } }
    @keyframes flare { from { transform: scaleX(.1); } 50% { transform: scale(1.5,2.4); } }
    @keyframes scatter { 0% { opacity: 0; transform: translateY(28px) scale(.5); } 42% { opacity: 1; } 100% { transform: translateY(-18px) scale(.1); } }
  }
</style>
