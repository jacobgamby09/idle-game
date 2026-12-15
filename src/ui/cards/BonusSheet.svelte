<script lang="ts">
  // Total Card Bonuses (version 82): et ark nedefra med alt, kortene giver lige nu, lagt sammen pr. slags i tre dele:
  // de aktive effekter fra det valgte deck, de passive fra alle kort, man ejer, og sættenes bonus.
  // Det åbnes fra knappen Bonuses i Cards' hoved og fra de samlede effekter i Deck (ui.cardBonuses).
  import { CARDS, cardBreakdown, cardSetDef, cardsOwned, deck, fxList } from '../../core/index';
  import { game, ui } from '../game.svelte';
  import { showHint } from '../hint.svelte';
  import { STAT_HINT, cardStatText, statTitle } from '../labels';

  const b = $derived(cardBreakdown(game));
  const active = $derived(fxList(b.active));
  const passive = $derived(fxList(b.passive));

  const close = () => { ui.cardBonuses = false; };
  let first: HTMLElement | undefined = $state();
  $effect(() => { first?.focus(); });
</script>

<svelte:window onkeydown={e => { if (e.key === 'Escape') close(); }} />

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div class="scrim" onclick={e => { if (e.target === e.currentTarget) close(); }}>
  <div class="sheet" role="dialog" aria-modal="true" aria-labelledby="bonus-title">
    <span class="grip" aria-hidden="true"></span>
    <header>
      <div>
        <span class="eyebrow">Cards</span>
        <b id="bonus-title">Total Card Bonuses</b>
      </div>
      <button type="button" class="btn sm" bind:this={first} onclick={close}>Close</button>
    </header>

    <section class="sec act">
      <h3><svg viewBox="0 0 10 14" aria-hidden="true"><path d="M6.4 0 0 8h4l-1 6 7-8.6H5.8z"/></svg>Active Deck<span>Deck {game.cards.preset + 1} · {deck(game).length} {deck(game).length === 1 ? 'card' : 'cards'}</span></h3>
      {#if active.length}
        <ul>{#each active as f (f.stat)}<li><button type="button" class="q" onclick={e => showHint(e, statTitle(f.stat), STAT_HINT[f.stat])}>{cardStatText(f.stat, f.value)}</button></li>{/each}</ul>
      {:else}
        <p>No active cards</p>
      {/if}
    </section>

    <section class="sec pas">
      <h3>Collection Passives<span>{cardsOwned(game)} {cardsOwned(game) === 1 ? 'card' : 'cards'}</span></h3>
      {#if passive.length}
        <ul>{#each passive as f (f.stat)}<li><button type="button" class="q" onclick={e => showHint(e, statTitle(f.stat), STAT_HINT[f.stat])}>{cardStatText(f.stat, f.value)}</button></li>{/each}</ul>
      {:else}
        <p>No cards yet</p>
      {/if}
    </section>

    <section class="sec set">
      <h3>Set Bonuses<span>{b.sets.length} {b.sets.length === 1 ? 'set' : 'sets'}</span></h3>
      {#if b.sets.length}
        <ul class="one">
          {#each b.sets as x (x.id)}
            <li><span>{cardSetDef(x.id).name}{#if x.tier > 1}<i>×{CARDS.setTiers[x.tier - 1]}</i>{/if}</span><button type="button" class="q" onclick={e => showHint(e, statTitle(x.stat), STAT_HINT[x.stat])}>{cardStatText(x.stat, x.value)}</button></li>
          {/each}
        </ul>
      {:else}
        <p>No set completed yet</p>
      {/if}
    </section>
  </div>
</div>

<style>
  .scrim { position: absolute; inset: 0; padding-top: var(--safe-t); z-index: 40; display: flex; align-items: flex-end; background: var(--scrim); animation: fade .16s ease-out; }
  .sheet { width: 100%; max-height: 92%; overflow-y: auto; display: flex; flex-direction: column; gap: 10px; padding: 8px var(--gutter-r) calc(16px + var(--safe-b)) var(--gutter-l); background: var(--sheet); border-top: 1px solid var(--rim); box-shadow: 0 -6px 24px #04081b66; border-radius: 18px 18px 0 0; animation: rise .22s cubic-bezier(.2, .9, .3, 1); }
  @keyframes fade { from { opacity: 0; } }
  @keyframes rise { from { transform: translateY(60%); } }
  @media (prefers-reduced-motion: reduce) { .scrim, .sheet { animation: none; } }
  .grip { align-self: center; width: 40px; height: 4px; border-radius: 2px; background: var(--rule); }
  header { display: flex; justify-content: space-between; align-items: center; gap: 10px; }
  header div { display: flex; flex-direction: column; gap: 1px; min-width: 0; }
  .eyebrow { font: 750 11px var(--f-ui); letter-spacing: .12em; text-transform: uppercase; color: var(--gold); }
  header b { font: 600 clamp(22px,6.6vw,29px)/1.1 var(--f-title); letter-spacing: -.02em; }
  header button { min-height: 44px; }

  /* Tre dele med samme form: en overskrift i delens farve og tallene i to kolonner. */
  .sec { --c: var(--ink); border: 1px solid var(--rule); border-radius: 12px; background: color-mix(in srgb, var(--bg) 45%, transparent); padding: 9px 12px 10px; }
  .sec.act { --c: var(--hero); border-color: color-mix(in srgb, var(--hero) 40%, var(--rule)); }
  .sec.pas { --c: #d9d2f5; }
  .sec.set { --c: var(--gold); }
  h3 { display: flex; align-items: baseline; gap: 6px; margin: 0 0 7px; font: 700 11px var(--f-ui); letter-spacing: .12em; text-transform: uppercase; color: var(--c); }
  h3 svg { width: 7px; height: 10px; fill: var(--gold); align-self: center; }
  h3 span { margin-left: auto; font: 600 10px var(--f-ui); letter-spacing: .02em; text-transform: none; color: var(--muted); white-space: nowrap; }
  ul { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0 12px; }
  li { font: 600 12.5px var(--f-ui); color: var(--c); font-variant-numeric: tabular-nums; }
  ul.one { grid-template-columns: minmax(0, 1fr); }
  ul.one li { display: flex; justify-content: space-between; align-items: baseline; gap: 10px; color: var(--muted); }
  ul.one li .q { width: auto; color: var(--gold); font-weight: 700; white-space: nowrap; }
  /* Hver linje er en knap: et tryk viser, hvad tallet gør (version 85). */
  .q { width: 100%; min-height: 35px; text-align: left; padding: 4px 0; border: 0; background: none; cursor: pointer; font: inherit; color: inherit; font-variant-numeric: tabular-nums;
    text-decoration: underline dotted color-mix(in srgb, currentColor 45%, transparent); text-underline-offset: 3px; }
  ul.one li i { margin-left: 6px; font: 700 10px var(--f-ui); font-style: normal; color: var(--gold); }
  p { margin: 0; font-size: 12px; color: var(--muted); }
</style>
