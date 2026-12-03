<script lang="ts">
  // Et kort som pixel art (Cards & Booster Packs, version 75). Rammen har et gennemsigtigt billedvindue, så illustrationen ligger BAG rammen
  // (målene står i docs/ASSET_MANIFEST.md, Batch 6B), og hjørnenitter, banner og Legendary-vingerne står foran motivet.
  // På selve kortet står navn og level i banneret og de to lag af effekter på tekstpladen: den passive (altid) og den aktive (⚡, kun i decket).
  // Under rammen står kopierne som en bjælke, og når der er nok, en knap til den manuelle opgradering.
  // Alle mål på kortet er i cqw (andele af kortets bredde), så teksten følger kortet i alle størrelser.
  import { CARDS, CARD_RARITIES, cardDef, cardEffects, cardNeed, type CardId } from '../../core/index';
  import { CARD_ART, CARD_FRAMES } from '../art/cards';
  import { cardStatText } from '../labels';

  let { id, level = 0, copies = 0, mini = false, inDeck = false, foot = false, ready = false, onpick, onupgrade, label }: {
    id: CardId;
    /** Kortets level. 0 er et kort, der ikke er fundet: det vises som en mørk silhuet med tallene fra Lv 1. */
    level?: number;
    copies?: number;
    /** Kun ramme og illustration (deckets slots og åbningen af en pack). */
    mini?: boolean;
    inDeck?: boolean;
    /** Vis kopierne og opgraderingen under kortet. */
    foot?: boolean;
    ready?: boolean;
    onpick?: () => void;
    onupgrade?: () => void;
    /** Hvad et tryk på kortet gør, til skærmlæsere. */
    label?: string;
  } = $props();

  const d = $derived(cardDef(id));
  const owned = $derived(level > 0);
  const fx = $derived(cardEffects(d, Math.max(1, level)));
  const need = $derived(cardNeed(level));
  const maxed = $derived(level >= CARDS.maxLevel);
  const lines = $derived(fx.passive.length + fx.active.length);
</script>

<div class="cv r{d.rarity}" class:mini class:lost={!owned} class:in={inDeck} class:ready={ready && foot}>
  <svelte:element this={onpick ? 'button' : 'div'} class="face" type={onpick ? 'button' : undefined} onclick={onpick}
    aria-label={onpick ? label ?? d.name : undefined} role={onpick ? undefined : 'img'} aria-roledescription={onpick ? undefined : 'card'}>
    <img class="art" src={CARD_ART[id]} alt="" />
    <img class="frame" src={CARD_FRAMES[d.rarity]} alt="" />
    {#if !mini}
      <span class="ban" class:long={d.name.length > 14}><b>{d.name}</b>{#if owned}<i>Lv {level}</i>{/if}</span>
      <span class="plate n{Math.min(5, Math.max(2, lines))}">
        {#each fx.passive as f (f.stat)}<span class="pas">{cardStatText(f.stat, f.value)}</span>{/each}
        <span class="rule" aria-hidden="true"></span>
        {#each fx.active as f (f.stat)}<span class="act"><svg viewBox="0 0 10 14" aria-hidden="true"><path d="M6.4 0 0 8h4l-1 6 7-8.6H5.8z"/></svg>{cardStatText(f.stat, f.value)}</span>{/each}
      </span>
    {:else if owned}
      <span class="plate lvl">Lv {level}</span>
    {/if}
    {#if inDeck && !mini}<span class="tag">IN DECK</span>{/if}
  </svelte:element>
  {#if foot}
    <div class="foot">
      {#if !owned}
        <span class="rar">{CARD_RARITIES[d.rarity]}</span>
      {:else if maxed}
        <span class="rar max">MAX</span>
      {:else if ready}
        <button type="button" class="up" onclick={onupgrade} aria-label="Upgrade {d.name} to level {level + 1}">UPGRADE <small>{copies}/{need}</small></button>
      {:else}
        <span class="bar" role="img" aria-label="{copies} of {need} copies"><i style:width="{Math.min(100, (copies / need) * 100)}%"></i></span>
        <span class="num">{copies}/{need}</span>
      {/if}
    </div>
  {/if}
</div>

<style>
  .cv { --rc: var(--r1); display: flex; flex-direction: column; gap: 4px; min-width: 0; }
  .cv.r1 { --rc: var(--r2); } .cv.r2 { --rc: var(--r3); } .cv.r3 { --rc: var(--r4); }
  .face { position: relative; display: block; width: 100%; aspect-ratio: 215 / 320; container-type: inline-size; background: none; border: 0; padding: 0; margin: 0; color: inherit; text-align: left; }
  button.face { cursor: pointer; }
  button.face:focus-visible { outline-offset: 0; border-radius: 6px; }
  .art, .frame { position: absolute; image-rendering: pixelated; user-select: none; -webkit-user-drag: none; pointer-events: none; }
  /* Billedvinduet: målene fra Asset Manifest. Illustrationen fylder vinduet, og rammen ligger ovenpå. */
  .art { left: 9.8%; top: 11.6%; width: 79.5%; height: 41.6%; max-width: none; object-fit: cover; }
  .frame { inset: 0; width: 100%; height: 100%; max-width: none; }
  .r2 .frame { filter: drop-shadow(0 0 2.5cqw color-mix(in srgb, var(--r3) 45%, transparent)); }
  .r3 .frame { filter: drop-shadow(0 0 3cqw color-mix(in srgb, var(--gold) 55%, transparent)); }
  .in .frame { filter: drop-shadow(0 0 .8cqw var(--hero)) drop-shadow(0 0 2.2cqw var(--hero)); }

  /* Banneret: navnet til venstre og level til højre. Teksten er mørk på det lyse grå og gyldne banner og lys på det blå og lilla. */
  .ban { position: absolute; left: 14%; right: 14%; top: 52.9%; height: 7.3%; display: flex; align-items: center; justify-content: space-between; gap: 2cqw; color: #181330; white-space: nowrap; }
  .r1 .ban, .r2 .ban { color: #fff; text-shadow: 0 .5cqw 0 rgb(24 19 48 / .55); }
  .ban b { font: 800 5.5cqw/1 var(--f-ui); letter-spacing: -.01em; min-width: 0; }
  .ban.long b { font-size: 5.1cqw; }
  .ban i { flex: none; font: 700 4.5cqw/1 var(--f-mono); font-style: normal; font-variant-numeric: tabular-nums; }

  /* Tekstpladen: de passive linjer øverst i rolig lys tekst, en tynd streg, og de aktive med lyn i guld (mint, når kortet sidder i decket). */
  .plate { position: absolute; left: 14.6%; right: 14.6%; top: 62.4%; height: 21.6%; display: flex; flex-direction: column; justify-content: center; gap: .5cqw; font: 600 5.2cqw/1.14 var(--f-ui); overflow: hidden; }
  /* Jo færre linjer, jo større tekst: to linjer fylder pladen lige så godt som fem. */
  .plate.n2 { font-size: 6.5cqw; gap: 1cqw; }
  .plate.n3 { font-size: 5.9cqw; gap: .7cqw; }
  .plate.n4 { font-size: 5.3cqw; }
  .plate.n5 { font-size: 4.75cqw; gap: .2cqw; }
  .plate span { white-space: nowrap; }
  /* Legendary-rammens banner sidder en anelse lavere, så pladen starter lidt længere nede. */
  .r3 .plate { top: 63.3%; height: 20.8%; }
  .plate.lvl { align-items: center; font: 700 11.5cqw/1 var(--f-mono); color: #d9d2f5; }
  .pas { color: #d9d2f5; }
  .rule { flex: none; height: 1px; background: rgb(169 159 200 / .32); margin: .5cqw 0; }
  .n5 .rule { margin: .2cqw 0; }
  .act { color: var(--gold); font-weight: 700; }
  .act svg { width: 3.4cqw; height: 4.8cqw; margin-right: 1.2cqw; vertical-align: -0.7cqw; fill: currentColor; }
  .in .act { color: var(--hero); }
  .tag { position: absolute; left: 50%; top: 1%; transform: translateX(-50%); font: 700 4.4cqw/1 var(--f-mono); letter-spacing: .08em; background: var(--hero); color: var(--on-accent); border-radius: 1.6cqw; padding: 1.3cqw 2.4cqw; white-space: nowrap; }

  /* Et kort, der ikke er fundet: en mørk silhuet i en dæmpet ramme. */
  /* Illustrationen har ingen gennemsigtighed, så silhuetten er motivet i mørke gråtoner. */
  .lost .art { filter: grayscale(1) brightness(.3) contrast(1.5); opacity: .8; }
  .lost .frame { filter: grayscale(.75) brightness(.55); }
  .lost .ban { color: rgb(240 234 255 / .6); text-shadow: none; }
  .lost .pas, .lost .act { color: rgb(169 159 200 / .6); }

  .foot { display: flex; align-items: center; gap: 6px; min-height: 22px; padding: 0 3%; }
  .bar { flex: 1; height: 6px; background: var(--rule); border-radius: 3px; overflow: hidden; }
  .bar i { display: block; height: 100%; background: var(--rc); }
  .num { font: 700 10px var(--f-mono); color: var(--muted); font-variant-numeric: tabular-nums; }
  .rar { flex: 1; text-align: center; font: 700 9px var(--f-mono); letter-spacing: .12em; text-transform: uppercase; color: var(--muted); }
  .rar.max { color: var(--hero); }
  .up { flex: 1; height: 22px; border-radius: 7px; border: 0; background: var(--gold); color: #181330; font: 800 10px var(--f-mono); letter-spacing: .1em; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 6px; animation: glow 1.4s ease-in-out infinite; }
  .up small { font: 700 9px var(--f-mono); letter-spacing: 0; opacity: .7; }
  @keyframes glow { 0%, 100% { box-shadow: 0 0 0 0 rgb(255 207 74 / .0), 0 0 6px rgb(255 207 74 / .35); } 50% { box-shadow: 0 0 0 2px rgb(255 207 74 / .25), 0 0 12px rgb(255 207 74 / .7); } }
  @media (prefers-reduced-motion: reduce) { .up { animation: none; box-shadow: 0 0 8px rgb(255 207 74 / .5); } }
</style>
