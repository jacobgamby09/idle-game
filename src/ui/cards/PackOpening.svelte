<script lang="ts">
  // Åbningen af en Booster Pack. Kernen har allerede givet kortene (buyPack): her vendes de ét ad gangen midt på skærmen.
  // Kortet ligger med bagsiden op, vender sig af sig selv (eller ved et tryk) og lægger sig ned i rækken forneden, før det næste kommer.
  // Et Epic eller Legendary lader op først: bagsiden ryster i sin raritys farve, og forsiden kommer med et glimt, stråler og en ring.
  // Til sidst står alle tre kort i en række med NEW!, +1 eller READY!, og packen kan købes igen med ét tryk.
  import { onDestroy, onMount } from 'svelte';
  import { CARD_RARITIES, cardDef, cardNeed, fmt, type PackResult, type Pull } from '../../core/index';
  import { CARD_BACK, PACK_ART } from '../art/cards';
  import Icon from '../Icon.svelte';
  import { CARD_COLOR } from '../labels';
  import CardView from './CardView.svelte';

  let { result, name, again, onagain, onclose }: {
    result: PackResult;
    name: string;
    /** Prisen for den samme pack en gang til, eller null, når der ikke er råd (eller det var starter-packen). */
    again: number | null;
    onagain: () => void;
    onclose: () => void;
  } = $props();

  const calm = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Åbningen viser én pack fra start til slut (App skifter komponenten ud for den næste), så kortene læses én gang.
  // svelte-ignore state_referenced_locally
  const cards = result.cards;
  /** Kortet, der står på scenen (cards.length er oversigten til sidst), og hvor langt det er: bagside, lader op eller forside. */
  let at = $state(calm ? cards.length : 0);
  let phase = $state<'back' | 'charge' | 'front'>('back');
  let timer: ReturnType<typeof setTimeout> | undefined;

  const tagOf = (p: Pull): { text: string; kind: 'new' | 'ready' | 'dupe' } =>
    p.isNew ? { text: 'NEW!', kind: 'new' } : p.copies >= cardNeed(p.level) ? { text: 'READY!', kind: 'ready' } : { text: '+1', kind: 'dupe' };
  const wait = (ms: number, fn: () => void) => { clearTimeout(timer); timer = setTimeout(fn, ms); };
  /** Hvor længe forsiden står, før det næste kort kommer: de sjældne får lov at blive stående. */
  const HOLD = [1250, 1450, 2300, 3000], CHARGE = [0, 0, 750, 1250];

  function show() {
    phase = 'front';
    wait(HOLD[cards[at]!.rarity]!, next);
  }
  function enter() {
    phase = 'back';
    const r = cards[at]!.rarity;
    wait(420, () => {
      if (CHARGE[r]! > 0) { phase = 'charge'; wait(CHARGE[r]!, show); } else show();
    });
  }
  function next() {
    clearTimeout(timer);
    at++;
    if (at < cards.length) enter();
  }
  /** Et tryk vender kortet nu, eller går videre til det næste. */
  function tap() {
    if (at >= cards.length) return;
    if (phase !== 'front') show(); else next();
  }
  onMount(() => { if (at < cards.length) enter(); });
  onDestroy(() => clearTimeout(timer));

  const cur = $derived(at < cards.length ? cards[at]! : null);
  const done = $derived(at >= cards.length);
</script>

<svelte:window onkeydown={e => { if (e.key === 'Escape' && done) onclose(); else if (e.key === ' ' || e.key === 'Enter') tap(); }} />

<div class="po" role="dialog" aria-modal="true" aria-label="{name} opened">
  <div class="head"><img src={PACK_ART[result.pack]} alt="" /><b>{name}</b></div>

  {#if cur}
    <button type="button" class="stage r{cur.rarity} p-{phase}" style:--rc={CARD_COLOR[cur.rarity]} onclick={tap}
      aria-label={phase === 'front' ? `${cardDef(cur.id).name}, ${CARD_RARITIES[cur.rarity]}. Next card` : 'Turn the card'}>
      <!-- Alt på scenen hører til ét kort og laves forfra for det næste, så hverken lyset eller raritys navn kan røbe kortet, før det er vendt. -->
      {#key at}
        <span class="halo" aria-hidden="true"></span>
        {#if phase === 'front' && cur.rarity >= 2}<span class="rays" aria-hidden="true"></span><span class="ring" aria-hidden="true"></span>{/if}
        <span class="flip" class:on={phase === 'front'}>
          <span class="side back"><img src={CARD_BACK} alt="" /></span>
          <span class="side front">
            <CardView id={cur.id} level={cur.level} copies={cur.copies} />
            {#if phase === 'front'}<span class="tag {tagOf(cur).kind}">{tagOf(cur).text}</span>{/if}
          </span>
        </span>
        <span class="rname" class:show={phase === 'front'}>{CARD_RARITIES[cur.rarity]}</span>
        {#if phase === 'front' && cur.rarity >= 2}<span class="flash" aria-hidden="true"></span>{/if}
      {/key}
    </button>
  {/if}

  <div class="row" class:done>
    {#each cards as p, i (i)}
      {@const d = cardDef(p.id)}
      {@const t = tagOf(p)}
      <div class="cell" class:in={i < at} style:--rc={CARD_COLOR[p.rarity]}>
        {#if i < at}
          <span class="tag {t.kind}">{t.text}</span>
          <CardView id={p.id} level={p.level} mini />
          <b>{d.name}</b>
          <small>Lv {p.level}{#if cardNeed(p.level) !== Infinity} · {p.copies}/{cardNeed(p.level)}{/if}</small>
        {:else}
          <img class="bk" class:cur={i === at} src={CARD_BACK} alt="" />
        {/if}
      </div>
    {/each}
  </div>

  {#if done}
    <div class="btns">
      {#if again !== null}
        <button type="button" class="btn" onclick={onagain}>Open another<span class="pr"><Icon name="coin" size={14} />{fmt(again)}</span></button>
      {/if}
      <button type="button" class="btn primary" onclick={onclose}>Done</button>
    </div>
  {:else}
    <button type="button" class="skip" onclick={() => { clearTimeout(timer); at = cards.length; }}>Skip</button>
  {/if}
</div>

<style>
  .po { position: absolute; inset: 0; z-index: 35; display: flex; flex-direction: column; align-items: center; gap: 14px; padding: 18px var(--gutter-r) 20px var(--gutter-l); background: radial-gradient(120% 70% at 50% 38%, #2c2352 0%, #150f29 62%, #0d0919 100%); overflow: hidden; animation: in .18s ease-out; }
  @keyframes in { from { opacity: 0; } to { opacity: 1; } }
  .head { display: flex; align-items: center; gap: 8px; font: 700 13px var(--f-mono); letter-spacing: .06em; }
  .head img { width: 22px; height: auto; image-rendering: pixelated; }

  .stage { position: relative; flex: 1; min-height: 0; width: 100%; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 14px; background: none; border: 0; padding: 0; cursor: pointer; perspective: 900px; }
  .stage:focus-visible { outline: none; }
  .flip { position: relative; width: min(58%, 232px); transform-style: preserve-3d; transition: transform .42s cubic-bezier(.3, 1.35, .5, 1); animation: deal .3s ease-out; }
  @keyframes deal { from { transform: translateY(26px) scale(.86); opacity: 0; } to { transform: none; opacity: 1; } }
  .flip.on { transform: rotateY(180deg); }
  .side { display: block; backface-visibility: hidden; -webkit-backface-visibility: hidden; }
  .back { position: absolute; inset: 0; }
  .back img { width: 100%; height: 100%; max-width: none; image-rendering: pixelated; }
  .front { position: relative; transform: rotateY(180deg); }
  /* Mens et sjældent kort lader op, ryster bagsiden, og lyset bag den vokser i raritys farve. */
  .p-charge .flip { animation: shake .09s linear infinite; }
  @keyframes shake { 0% { transform: translate(-2px, 1px) rotate(-.8deg); } 50% { transform: translate(2px, -1px) rotate(.8deg); } 100% { transform: translate(-1px, -1px) rotate(-.4deg); } }
  .halo { position: absolute; left: 50%; top: 50%; width: 120%; aspect-ratio: 1; transform: translate(-50%, -50%) scale(.5); border-radius: 50%; background: radial-gradient(closest-side, color-mix(in srgb, var(--rc) 60%, transparent), transparent 70%); opacity: 0; transition: opacity .3s, transform .5s; pointer-events: none; }
  .p-front .halo { opacity: .38; transform: translate(-50%, -50%) scale(.7); }
  .r2.p-front .halo, .r3.p-front .halo { opacity: .75; transform: translate(-50%, -50%) scale(1); }
  .p-charge .halo { opacity: .7; animation: swell 1.2s ease-in forwards; }
  @keyframes swell { from { transform: translate(-50%, -50%) scale(.35); } to { transform: translate(-50%, -50%) scale(.95); } }
  .rays { position: absolute; left: 50%; top: 50%; width: 170%; aspect-ratio: 1; translate: -50% -50%; border-radius: 50%; background: repeating-conic-gradient(from 0deg, color-mix(in srgb, var(--rc) 55%, transparent) 0 7deg, transparent 7deg 22deg); -webkit-mask: radial-gradient(closest-side, #000 20%, transparent 78%); mask: radial-gradient(closest-side, #000 20%, transparent 78%); animation: spin 14s linear infinite, fadein .5s ease-out; opacity: .55; pointer-events: none; }
  .r3 .rays { opacity: .8; }
  @keyframes spin { to { rotate: 360deg; } }
  @keyframes fadein { from { opacity: 0; } }
  .ring { position: absolute; left: 50%; top: 50%; width: 60%; aspect-ratio: 1; translate: -50% -50%; border-radius: 50%; border: 3px solid var(--rc); animation: ring .7s ease-out forwards; pointer-events: none; }
  @keyframes ring { from { scale: .4; opacity: .9; } to { scale: 2.4; opacity: 0; } }
  .flash { position: absolute; inset: -20%; background: #fff; animation: flash .5s ease-out forwards; pointer-events: none; }
  .r3 .flash { animation-duration: .8s; }
  @keyframes flash { from { opacity: .85; } to { opacity: 0; } }
  .rname { position: relative; font: 800 12px var(--f-mono); letter-spacing: .22em; text-transform: uppercase; color: var(--rc); opacity: 0; transition: opacity .25s .2s; }
  .rname.show { opacity: 1; }

  .tag { position: absolute; z-index: 2; font: 800 10px/1 var(--f-mono); letter-spacing: .06em; border-radius: 6px; padding: 4px 6px; white-space: nowrap; animation: pop .28s cubic-bezier(.3, 1.6, .5, 1); }
  @keyframes pop { from { transform: scale(.3); opacity: 0; } }
  .front .tag { right: -10px; top: 8px; font-size: 12px; padding: 5px 8px; }
  .tag.new { background: var(--hero); color: var(--on-accent); }
  .tag.ready { background: var(--gold); color: #181330; }
  .tag.dupe { background: var(--surface); color: var(--ink); border: 1px solid var(--rule); }

  .row { flex: none; width: 100%; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; align-items: start; padding: 0 12%; transition: padding .3s ease; }
  .row.done { flex: 1; align-content: center; padding: 0; }
  .cell { position: relative; display: flex; flex-direction: column; align-items: center; gap: 3px; min-width: 0; text-align: center; }
  .cell.in { animation: drop .3s ease-out; }
  @keyframes drop { from { transform: translateY(-14px) scale(1.12); opacity: .2; } }
  .cell :global(.cv) { width: 100%; }
  .cell .tag { left: 50%; top: -4px; translate: -50% 0; }
  .cell b { font: 700 10px/1.2 var(--f-mono); color: var(--rc); overflow-wrap: anywhere; }
  .row:not(.done) .cell b, .row:not(.done) .cell small { display: none; }
  .cell small { font: 600 10px var(--f-mono); color: var(--muted); font-variant-numeric: tabular-nums; }
  .bk { width: 100%; height: auto; image-rendering: pixelated; opacity: .45; }
  .bk.cur { opacity: .12; }

  .btns { flex: none; width: 100%; display: flex; gap: 10px; }
  .btns .btn { flex: 1; display: inline-flex; align-items: center; justify-content: center; gap: 8px; }
  .pr { display: inline-flex; align-items: center; gap: 4px; font: 700 12px var(--f-mono); font-variant-numeric: tabular-nums; color: var(--gold); }
  .skip { flex: none; background: none; border: 0; color: var(--muted); font: 600 11px var(--f-mono); letter-spacing: .1em; text-transform: uppercase; padding: 8px 14px; cursor: pointer; }
  @media (prefers-reduced-motion: reduce) { .po, .flip, .cell.in, .tag { animation: none; } .flip { transition: none; } }
</style>
