<script lang="ts">
  // Et kort som pixel art (Cards & Booster Packs). Rammen har et gennemsigtigt billedvindue, så illustrationen ligger BAG rammen
  // (målene står i docs/ASSET_MANIFEST.md, Batch 6B), og hjørnenitter, banner og Legendary-vingerne står foran motivet.
  // Kortet findes i tre størrelser (version 76):
  //  - fuldt: navnet i hvidt i banneret, level som en mørk pille i billedets hjørne, og de to lag af effekter på tekstpladen i hver sin zone:
  //    PASSIVE øverst (virker altid) og IN DECK nederst med lyn, en svag toning og en farvet streg (virker kun i decket: guld, og mint,
  //    når kortet sidder der). Det er kortet i detalje-arket og i åbningen af en pack.
  //  - mini: det kompakte kort til tre kolonner. Banneret er for smalt til et navn i den størrelse, så navnet står stort på tekstpladen og level i banneret.
  //  - bare: kun ramme og illustration (deckets slots).
  // Under rammen står kopierne som en bjælke, og når der er nok, en knap til den manuelle opgradering.
  // Alle mål på kortet er i cqw (andele af kortets bredde), så teksten følger kortet i alle størrelser.
  import { CARDS, CARD_RARITIES, cardDef, cardEffects, cardNeed, type CardId } from '../../core/index';
  import { CARD_ART, CARD_FRAMES } from '../art/cards';
  import { cardStatText } from '../labels';

  let { id, level = 0, copies = 0, mini = false, bare = false, inDeck = false, foot = false, ready = false, onpick, onupgrade, oninfo, label }: {
    id: CardId;
    /** Kortets level. 0 er et kort, der ikke er fundet: det vises som en mørk silhuet med tallene fra Lv 1. */
    level?: number;
    copies?: number;
    /** Det kompakte kort: navnet på tekstpladen og level i banneret. */
    mini?: boolean;
    /** Kun ramme og illustration. */
    bare?: boolean;
    inDeck?: boolean;
    /** Vis kopierne og opgraderingen under kortet. */
    foot?: boolean;
    ready?: boolean;
    onpick?: () => void;
    onupgrade?: () => void;
    /** Et lille "i" i kortets hjørne, som åbner kortets ark (når et tryk på selve kortet gør noget andet). */
    oninfo?: () => void;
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

<div class="cv r{d.rarity}" class:mini class:bare class:lost={!owned} class:in={inDeck} class:ready={ready && foot}>
  <div class="wrap">
    <svelte:element this={onpick ? 'button' : 'div'} class="face" type={onpick ? 'button' : undefined} onclick={onpick}
      aria-label={onpick ? label ?? d.name : undefined} role={onpick ? undefined : 'img'} aria-roledescription={onpick ? undefined : 'card'}>
      <img class="art" src={CARD_ART[id]} alt="" />
      <img class="frame" src={CARD_FRAMES[d.rarity]} alt="" />
      {#if bare}
        <!-- kun billedet -->
      {:else if mini}
        {#if owned}<span class="ban lvb">Lv {level}</span>{/if}
        <span class="plate nm"><b>{d.name}</b></span>
      {:else}
        <span class="ban" class:long={d.name.length > 13}><b>{d.name}</b></span>
        {#if owned}<span class="lv">Lv {level}</span>{/if}
        <span class="plate n{Math.min(5, Math.max(2, lines))}">
          <span class="zone zp">
            <span class="zh">Passive</span>
            {#each fx.passive as f (f.stat)}<span class="pas">{cardStatText(f.stat, f.value)}</span>{/each}
          </span>
          <span class="zone za">
            <span class="zh"><svg viewBox="0 0 10 14" aria-hidden="true"><path d="M6.4 0 0 8h4l-1 6 7-8.6H5.8z"/></svg>In Deck</span>
            {#each fx.active as f (f.stat)}<span class="act">{cardStatText(f.stat, f.value)}</span>{/each}
          </span>
        </span>
      {/if}
      {#if inDeck && !bare}<span class="tag">IN DECK</span>{/if}
    </svelte:element>
    {#if oninfo}<button type="button" class="info" onclick={oninfo} aria-label="{d.name}: details"><span aria-hidden="true">i</span></button>{/if}
  </div>
  {#if foot}
    <div class="foot">
      {#if !owned}
        <span class="rar">{CARD_RARITIES[d.rarity]}</span>
      {:else if maxed}
        <span class="rar max">MAX</span>
      {:else if ready && onupgrade}
        <button type="button" class="up" onclick={onupgrade} aria-label="Upgrade {d.name} to level {level + 1}">UPGRADE{#if !mini} <small>{copies}/{need}</small>{/if}</button>
      {:else}
        <span class="bar" class:full={ready} role="img" aria-label="{copies} of {need} copies"><i style:width="{Math.min(100, (copies / need) * 100)}%"></i></span>
        <span class="num" class:full={ready}>{copies}/{need}</span>
      {/if}
    </div>
  {/if}
</div>

<style>
  .cv { --rc: var(--r1); display: flex; flex-direction: column; gap: 4px; min-width: 0; }
  .cv.r1 { --rc: var(--r2); } .cv.r2 { --rc: var(--r3); } .cv.r3 { --rc: var(--r4); }
  .wrap { position: relative; }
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

  /* Banneret: navnet alene, centreret, i fed hvid tekst med en skarp mørk skygge på alle fire rarities (også det lyse grå og det gyldne). */
  .ban { position: absolute; left: 12.5%; right: 12.5%; top: 52.6%; height: 7.6%; display: flex; align-items: center; justify-content: center; color: #fff; white-space: nowrap; text-shadow: 0 1px 0 #181330, 0 0 3px #181330, 0 0 1px #181330; }
  .ban b { font: 800 7.2cqw/1 var(--f-ui); letter-spacing: -.01em; }
  .ban.long b { font-size: 6.4cqw; }
  /* På det kompakte kort står level i banneret. */
  .ban.lvb { font: 800 8cqw/1 var(--f-mono); letter-spacing: .02em; font-variant-numeric: tabular-nums; }

  /* Level på det fulde kort: en lille mørk pille i billedets nederste venstre hjørne, lige over banneret, så navnet har hele banneret. */
  .lv { position: absolute; left: 12.2%; top: 43.6%; font: 800 5.6cqw/1 var(--f-mono); font-variant-numeric: tabular-nums; color: #fff; background: #181330; border-radius: 1.5cqw; padding: 1.5cqw 2.3cqw; box-shadow: 0 0 0 max(1px, .5cqw) color-mix(in srgb, var(--rc) 75%, #181330); white-space: nowrap; }

  /* Tekstpladen har to zoner med hver sin lille overskrift: PASSIVE øverst i rolig lys tekst, og IN DECK nederst med lyn,
     en svag toning og en farvet streg til venstre (guld, og mint, når kortet sidder i decket). */
  .plate { position: absolute; left: 14.2%; right: 14.2%; top: 62.2%; height: 22.2%; display: flex; flex-direction: column; justify-content: center; gap: .9cqw; font: 600 5cqw/1.1 var(--f-ui); overflow: hidden; --zh: 3.4cqw; }
  /* Jo færre linjer, jo større tekst: to linjer fylder pladen lige så godt som fem. */
  .plate.n2 { font-size: 6.4cqw; gap: 1.6cqw; --zh: 3.9cqw; }
  .plate.n3 { font-size: 5.6cqw; gap: 1.2cqw; --zh: 3.7cqw; }
  .plate.n4 { font-size: 4.75cqw; gap: .8cqw; --zh: 3.6cqw; }
  .plate.n5 { font-size: 4.2cqw; line-height: 1.06; gap: .5cqw; --zh: 3.3cqw; }
  .plate span { white-space: nowrap; }
  .zone { display: flex; flex-direction: column; min-width: 0; padding-left: 1.7cqw; border-left: .6cqw solid transparent; }
  .za { border-left-color: var(--gold); background: linear-gradient(90deg, rgb(255 207 74 / .13), rgb(255 207 74 / .03)); border-radius: 0 1cqw 1cqw 0; padding-top: .35cqw; padding-bottom: .5cqw; }
  .in .za { border-left-color: var(--hero); background: linear-gradient(90deg, rgb(79 224 168 / .15), rgb(79 224 168 / .03)); }
  .zh { display: inline-flex; align-items: center; gap: .9cqw; font: 700 var(--zh)/1.15 var(--f-mono); letter-spacing: .1em; text-transform: uppercase; color: #a99fc8; }
  .za .zh { color: var(--gold); }
  .in .za .zh { color: var(--hero); }
  .zh svg { width: calc(var(--zh) * .62); height: calc(var(--zh) * .9); fill: currentColor; flex: none; }
  /* Legendary-rammens banner sidder en anelse lavere, så pladen starter lidt længere nede. */
  .r3 .plate { top: 63.1%; height: 21.4%; }
  /* Det kompakte kort: navnet stort på pladen, i op til to linjer. */
  .plate.nm { align-items: center; text-align: center; left: 13%; right: 13%; }
  .plate.nm b { font: 800 9.6cqw/1.06 var(--f-ui); letter-spacing: -.01em; color: #fff; text-wrap: balance; overflow-wrap: anywhere; }
  .pas { color: #d9d2f5; }
  .act { color: var(--gold); font-weight: 700; }
  .in .act { color: var(--hero); }
  .tag { position: absolute; left: 50%; top: 1%; transform: translateX(-50%); font: 700 max(7.5px, 4.4cqw)/1 var(--f-mono); letter-spacing: .08em; background: var(--hero); color: var(--on-accent); border-radius: max(3px, 1.6cqw); padding: max(2px, 1.3cqw) max(4px, 2.4cqw); white-space: nowrap; }

  /* "i" i hjørnet: åbner kortets ark. Feltet, der kan trykkes på, er større end mærket. */
  .info { position: absolute; right: 3%; top: 5%; width: 30px; height: 30px; display: grid; place-items: center; background: none; border: 0; padding: 0; cursor: pointer; }
  .info span { width: 17px; height: 17px; border-radius: 50%; display: grid; place-items: center; background: #181330; color: #fff; font: italic 700 11px/1 Georgia, 'Times New Roman', serif; box-shadow: 0 0 0 1px color-mix(in srgb, var(--rc) 75%, #181330); }

  /* Et kort, der ikke er fundet: en mørk silhuet i en dæmpet ramme. */
  /* Illustrationen har ingen gennemsigtighed, så silhuetten er motivet i mørke gråtoner. */
  .lost .art { filter: grayscale(1) brightness(.3) contrast(1.5); opacity: .8; }
  .lost .frame { filter: grayscale(.75) brightness(.55); }
  .lost .ban { color: rgb(240 234 255 / .62); text-shadow: 0 1px 0 #181330; }
  .lost .pas, .lost .act, .lost .plate.nm b, .lost .zh, .lost .za .zh { color: rgb(169 159 200 / .6); }
  .lost .za { border-left-color: rgb(169 159 200 / .35); background: none; }

  .foot { display: flex; align-items: center; gap: 6px; min-height: 22px; padding: 0 3%; }
  .mini .foot { min-height: 20px; gap: 5px; }
  .bar { flex: 1; height: 6px; background: var(--rule); border-radius: 3px; overflow: hidden; }
  .bar i { display: block; height: 100%; background: var(--rc); }
  .bar.full i { background: var(--gold); }
  .num { font: 700 10px var(--f-mono); color: var(--muted); font-variant-numeric: tabular-nums; }
  .num.full { color: var(--gold); }
  .rar { flex: 1; text-align: center; font: 700 9px var(--f-mono); letter-spacing: .12em; text-transform: uppercase; color: var(--muted); }
  .rar.max { color: var(--hero); }
  .up { flex: 1; height: 22px; border-radius: 7px; border: 0; background: var(--gold); color: #181330; font: 800 10px var(--f-mono); letter-spacing: .1em; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 6px; animation: glow 1.4s ease-in-out infinite; }
  .mini .up { height: 20px; border-radius: 6px; letter-spacing: .08em; }
  .up small { font: 700 9px var(--f-mono); letter-spacing: 0; opacity: .7; }
  @keyframes glow { 0%, 100% { box-shadow: 0 0 0 0 rgb(255 207 74 / .0), 0 0 6px rgb(255 207 74 / .35); } 50% { box-shadow: 0 0 0 2px rgb(255 207 74 / .25), 0 0 12px rgb(255 207 74 / .7); } }
  @media (prefers-reduced-motion: reduce) { .up { animation: none; box-shadow: 0 0 8px rgb(255 207 74 / .5); } }
</style>
