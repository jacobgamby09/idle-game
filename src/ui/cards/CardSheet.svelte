<script lang="ts">
  // Kortets detalje-ark (version 76): et ark nedefra med det store, fulde kort, det næste levels tal og kortets handlinger.
  // Det åbnes fra Collection (et tryk på et kort), fra Deck (et tryk på et slot eller på kortets "i") og fra oversigten efter en pack (ui.card).
  // Arket ligger over åbningen af en pack, så man kan læse, hvad man lige har trukket, uden at forlade oversigten.
  import { CARDS, CARD_RARITIES, canUpgradeCard, cardDef, cardEffects, cardLevel, cardNeed, cardSetDef, deck, deckLocked, deckSlots, type CardId } from '../../core/index';
  import { game, ui } from '../game.svelte';
  import { CARD_COLOR, STAT_HINT, cardStatText, statTitle } from '../labels';
  import { pulse } from '../pulse';
  import CardView from './CardView.svelte';
  import { toggleDeck, upgrade } from './open';

  let { id }: { id: CardId } = $props();

  const d = $derived(cardDef(id));
  const level = $derived(cardLevel(game, id));
  const owned = $derived(level > 0);
  const copies = $derived(game.cards.copies[id] ?? 0);
  const need = $derived(cardNeed(level));
  const maxed = $derived(level >= CARDS.maxLevel);
  const ready = $derived(canUpgradeCard(game, id));
  const active = $derived(deck(game));
  const inDeck = $derived(active.includes(id));
  const locked = $derived(deckLocked(game));
  const full = $derived(!inDeck && active.length >= deckSlots(game));
  /** Tallene nu og på næste level, linje for linje: først de passive, så de aktive. */
  const rows = $derived.by(() => {
    if (!owned || maxed) return [];
    const now = cardEffects(d, level), then = cardEffects(d, level + 1);
    return [
      ...now.passive.map((f, i) => ({ act: false, now: cardStatText(f.stat, f.value), then: cardStatText(f.stat, then.passive[i]!.value) })),
      ...now.active.map((f, i) => ({ act: true, now: cardStatText(f.stat, f.value), then: cardStatText(f.stat, then.active[i]!.value) })),
    ];
  });

  /** Hvad kortets stats gør, én linje pr. stat (version 85): først de passive, så de aktive, og hver stat kun én gang. */
  const hints = $derived.by(() => {
    const fx = cardEffects(d, Math.max(1, level));
    return [...new Set([...fx.passive, ...fx.active].map(f => f.stat))].map(k => ({ stat: k, name: statTitle(k), text: STAT_HINT[k] }));
  });

  const close = () => { ui.card = null; };
  let big: HTMLElement | undefined = $state();
  const pop = () => pulse(big, 'pop', [{ transform: 'scale(1)' }, { transform: 'scale(1.07)' }, { transform: 'scale(1)' }], { duration: 260, easing: 'ease-out' });
  function up() { if (upgrade(id)) pop(); }
  function equip() { if (toggleDeck(id) === 'in') pop(); }

  let first: HTMLElement | undefined = $state();
  $effect(() => { first?.focus(); });
</script>

<svelte:window onkeydown={e => { if (e.key === 'Escape') close(); }} />

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div class="scrim" onclick={e => { if (e.target === e.currentTarget) close(); }}>
  <div class="sheet" role="dialog" aria-modal="true" aria-labelledby="card-title" style:--rc={CARD_COLOR[d.rarity]}>
    <span class="grip" aria-hidden="true"></span>
    <header>
      <div>
        <span class="eyebrow">{CARD_RARITIES[d.rarity]} · {cardSetDef(d.set).name}</span>
        <b id="card-title">{d.name}</b>
      </div>
      <button type="button" class="btn sm" bind:this={first} onclick={close}>Close</button>
    </header>

    <div class="big" bind:this={big}><CardView {id} {level} {copies} {inDeck} /></div>

    <!-- Hvad kortets tal gør, så ingen stat skal gættes. -->
    <dl class="hints">
      {#each hints as x (x.stat)}<div><dt>{x.name}</dt><dd>{x.text}</dd></div>{/each}
    </dl>

    {#if !owned}
      <span class="state">Not found yet</span>
    {:else if maxed}
      <span class="state max">Lv {level} · Max level</span>
    {:else}
      <div class="next">
        <div class="nh">
          <b>Lv {level} <span aria-hidden="true">→</span><span class="sr">to</span> Lv {level + 1}</b>
          <span class="bar" class:full={ready} role="img" aria-label="{copies} of {need} copies"><i style:width="{Math.min(100, (copies / need) * 100)}%"></i></span>
          <span class="num" class:full={ready}>{copies}/{need}</span>
        </div>
        <!-- De samme to zoner som på kortet: Passive (virker altid) og In Deck (virker kun i decket). -->
        {#each rows as r, i (i)}
          {#if i === 0 || rows[i - 1]!.act !== r.act}
            <div class="zh" class:act={r.act} class:in={inDeck}>{#if r.act}<svg viewBox="0 0 10 14" aria-hidden="true"><path d="M6.4 0 0 8h4l-1 6 7-8.6H5.8z"/></svg>In Deck{:else}Passive{/if}</div>
          {/if}
          <div class="row" class:act={r.act} class:in={inDeck}>
            <span class="now">{r.now}</span>
            <span class="arr" aria-hidden="true">→</span>
            <span class="then">{r.then}</span>
          </div>
        {/each}
      </div>
    {/if}

    {#if owned}
      <div class="acts">
        {#if inDeck}
          <button type="button" class="btn" disabled={locked} onclick={equip}>Remove from Deck</button>
        {:else}
          <button type="button" class="btn primary" disabled={locked || full} onclick={equip}>Equip to Deck</button>
        {/if}
        {#if ready}<button type="button" class="btn up" onclick={up}>Upgrade</button>{/if}
      </div>
      {#if locked}<p class="why">A boss fight is on. The deck is locked until it ends.</p>
      {:else if full}<p class="why">The deck is full.</p>{/if}
    {/if}
  </div>
</div>

<style>
  .scrim { position: absolute; inset: 0; padding-top: var(--safe-t); z-index: 40; display: flex; align-items: flex-end; background: var(--scrim); animation: fade .16s ease-out; }
  .sheet { width: 100%; max-height: 94%; overflow-y: auto; display: flex; flex-direction: column; gap: 10px; padding: 8px var(--gutter-r) calc(16px + var(--safe-b)) var(--gutter-l); background: var(--sheet); border-top: 1px solid var(--rc); box-shadow: 0 -6px 24px #04081b66; border-radius: 18px 18px 0 0; animation: rise .22s cubic-bezier(.2, .9, .3, 1); }
  @keyframes fade { from { opacity: 0; } }
  @keyframes rise { from { transform: translateY(60%); } }
  @media (prefers-reduced-motion: reduce) { .scrim, .sheet { animation: none; } }
  .grip { align-self: center; width: 40px; height: 4px; border-radius: 2px; background: var(--rule); }
  .hints { margin: 0; display: flex; flex-direction: column; gap: 3px; }
  .hints div { display: flex; align-items: baseline; gap: 8px; }
  .hints dt { flex: none; font: 700 10px var(--f-mono); letter-spacing: .08em; text-transform: uppercase; color: var(--ink); white-space: nowrap; }
  .hints dd { margin: 0; font: 500 11.5px/1.35 var(--f-ui); color: var(--muted); text-wrap: pretty; }
  header { display: flex; justify-content: space-between; align-items: center; gap: 10px; }
  header div { display: flex; flex-direction: column; gap: 1px; min-width: 0; }
  .eyebrow { font: 700 10px var(--f-mono); letter-spacing: .14em; text-transform: uppercase; color: var(--rc); }
  header b { font: 700 17px var(--f-mono); font-stretch: 112.5%; letter-spacing: .03em; }

  .big { align-self: center; width: min(62%, 232px); margin: 2px 0; }

  .state { align-self: center; font: 700 11px var(--f-mono); letter-spacing: .14em; text-transform: uppercase; color: var(--muted); }
  .state.max { color: var(--hero); }

  /* Det næste level: kopierne mod kravet, og hvert tal nu og bagefter. */
  .next { display: flex; flex-direction: column; border: 1px solid var(--rule); border-radius: 12px; background: color-mix(in srgb, var(--bg) 45%, transparent); padding: 2px 12px; }
  .nh { display: flex; align-items: center; gap: 10px; padding: 8px 0; }
  .nh b { font: 700 12px var(--f-mono); white-space: nowrap; }
  .bar { flex: 1; height: 6px; background: var(--rule); border-radius: 3px; overflow: hidden; }
  .bar i { display: block; height: 100%; background: var(--rc); }
  .bar.full i { background: var(--gold); }
  .num { font: 700 11px var(--f-mono); color: var(--muted); font-variant-numeric: tabular-nums; }
  .num.full { color: var(--gold); }
  .zh { display: flex; align-items: center; gap: 5px; padding: 7px 0 1px; border-top: 1px solid var(--rule); font: 700 9px var(--f-mono); letter-spacing: .12em; text-transform: uppercase; color: var(--muted); }
  .zh.act { color: var(--gold); }
  .zh.act.in { color: var(--hero); }
  .zh svg { width: 6px; height: 9px; fill: currentColor; }
  .row { display: grid; grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr); gap: 8px; align-items: baseline; padding: 4px 0; font: 600 12.5px var(--f-ui); }
  .now { color: var(--muted); }
  .arr { color: var(--muted); font-size: 11px; }
  .then { color: var(--hero); font-weight: 700; text-align: right; }
  .row.act .now { color: var(--gold); }
  .row.act.in .now { color: var(--hero); }
  .row:last-child { padding-bottom: 7px; }
  .sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }

  .acts { display: flex; gap: 10px; }
  .acts .btn { flex: 1; }
  .btn.up { background: var(--gold); border-color: var(--gold); color: #181330; font-weight: 800; box-shadow: 0 0 12px rgb(255 207 74 / .45); }
  .why { margin: 0; font-size: 12px; color: var(--muted); text-align: center; }
</style>
