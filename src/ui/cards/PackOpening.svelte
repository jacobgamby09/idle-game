<script lang="ts">
  // Åbningen af en Booster Pack (version 76 og 77). Kernen har allerede givet kortene (buyPack): her spilles det, der skete.
  //  1. Packen står stort midt på skærmen og vugger, til spilleren selv trykker på den. Så ryster den, og toppen rives af
  //     i et hvidgyldent glimt med gnister, og de tre kort flyver ned i rækken forneden med bagsiden op.
  //  2. Kortene vendes ét ad gangen midt på skærmen. Bagsiden gløder op langs kanten i kortets rarity-farve, FØR den vender,
  //     så man ved, hvad der er på vej. Selve vendingen er i to halvdele (bagsiden drejer væk, forsiden drejer frem), så den er 3D i alle browsere.
  //  3. Jo sjældnere kortet er, jo mere fylder det: Common er hurtigt, Rare får en lysbølge, Epic en pause, en ring og gnister,
  //     og Legendary lader op i guld, ryster skærmen og beholder sine stråler, stjerner og sin gyldne glød.
  //  4. Til sidst står alle tre kort i en række. Et tryk på et kort åbner dets ark (ui.card), og packen kan købes igen med ét tryk.
  import { onDestroy } from 'svelte';
  import { CARD_RARITIES, canUpgradeCard, cardDef, cardLevel, cardNeed, deck, fmt, type PackResult, type Pull } from '../../core/index';
  import { CARD_BACK, PACK_ART } from '../art/cards';
  import { game, ui } from '../game.svelte';
  import Icon from '../Icon.svelte';
  import { CARD_COLOR } from '../labels';
  import { pulse } from '../pulse';
  import CardView from './CardView.svelte';
  import { upgrade } from './open';

  let { result, name, again, left, onagain, onclose }: {
    result: PackResult;
    name: string;
    /** Prisen for den samme pack en gang til, eller null, når der ikke er råd (eller det var starter-packen). */
    again: number | null;
    /** Atlas: packs tilbage på lageret (så står antallet på knappen i stedet for en pris). */
    left?: number;
    onagain: () => void;
    onclose: () => void;
  } = $props();

  const calm = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Åbningen viser én pack fra start til slut (App skifter komponenten ud for den næste), så kortene læses én gang.
  // svelte-ignore state_referenced_locally
  const cards = result.cards;
  /** Optakten: packen vugger ('pack'), ryster ('shake') og rives op ('burst'). null, når kortene er på vej frem. */
  let intro = $state<'pack' | 'shake' | 'burst' | null>(calm ? null : 'pack');
  /** Kortet, der står på scenen (cards.length er oversigten til sidst), og hvor langt det er: bagside, kanten gløder, eller forside. */
  let at = $state(calm ? cards.length : -1);
  let phase = $state<'back' | 'glow' | 'front'>('back');
  /** Et glimt over hele skærmen: tælleren starter det forfra, og styrken følger kortets rarity (4 er packen, der rives op). */
  let flash = $state({ n: 0, kind: 0 });
  let timer: ReturnType<typeof setTimeout> | undefined;
  let shell: HTMLElement | undefined = $state();

  const tagOf = (p: Pull): { text: string; kind: 'new' | 'ready' | 'dupe' } =>
    p.isNew ? { text: 'NEW!', kind: 'new' } : p.copies >= cardNeed(p.level) ? { text: 'READY!', kind: 'ready' } : { text: '+1', kind: 'dupe' };
  const wait = (ms: number, fn: () => void) => { clearTimeout(timer); timer = setTimeout(fn, ms); };
  /** Tiderne pr. rarity (ms): hvor længe kanten gløder før vendingen, vendingens to halvdele, og hvor længe forsiden står, før det næste kort kommer. */
  const GLOW = [300, 520, 1050, 1500], OUT = [120, 140, 170, 200], IN = [230, 280, 360, 480], HOLD = [1150, 1400, 2400, 3200];

  /** Skærmen ryster: lidt for et Epic, mere for et Legendary og for packen, der rives op. */
  function quake(px: number, ms: number) {
    const f = (x: number, y: number): Keyframe => ({ transform: `translate(${x * px}px, ${y * px}px)` });
    pulse(shell, 'quake', [f(0, 0), f(-1, .6), f(1, -.8), f(-.8, -.5), f(.7, .8), f(-.5, .3), f(.3, -.2), f(0, 0)], { duration: ms, easing: 'linear' });
  }
  /** Gnister, der flyver ud fra midten: en fast, spredt vifte, så den samme åbning ser ens ud hver gang. */
  const sparks = (n: number, reach: number): { dx: number; dy: number; dl: number; s: number }[] =>
    Array.from({ length: n }, (_, i) => {
      const a = (i / n) * Math.PI * 2 + (i % 3) * 0.21, r = reach * (0.55 + 0.45 * Math.abs(Math.sin(i * 12.9898)));
      return { dx: Math.cos(a) * r, dy: Math.sin(a) * r, dl: (i % 4) * 28, s: 3 + (i % 3) * 2 };
    });
  const BURST = sparks(18, 190), SPARKS = [[], sparks(8, 120), sparks(14, 165), sparks(24, 205)];
  /** Stjernerne om et Legendary: faste pladser rundt om kortet. */
  const STARS = Array.from({ length: 14 }, (_, i) => ({ x: -4 + ((i * 37) % 108), y: -2 + ((i * 53) % 102), dl: (i * 190) % 1700, s: 10 + (i % 3) * 6 }));

  function show() {
    const r = cards[at]!.rarity;
    phase = 'front';
    if (r >= 2) {
      flash = { n: flash.n + 1, kind: r };
      quake(r === 3 ? 7 : 3.5, r === 3 ? 520 : 320);
    }
    wait(HOLD[r]!, next);
  }
  function enter() {
    phase = 'back';
    wait(260, () => { phase = 'glow'; wait(GLOW[cards[at]!.rarity]!, show); });
  }
  function next() {
    clearTimeout(timer);
    at++;
    if (at < cards.length) enter();
  }
  /** Packen rives op: den ryster, glimtet kommer, og kortene flyver ned i rækken. */
  function rip() {
    if (intro !== 'pack') return;
    intro = 'shake';
    wait(480, () => {
      intro = 'burst';
      flash = { n: flash.n + 1, kind: 4 };
      quake(5, 360);
      wait(760, () => { intro = null; at = 0; enter(); });
    });
  }
  /** Et tryk river packen op, vender kortet nu, eller går videre til det næste. */
  function tap() {
    if (intro) { rip(); return; }
    if (at < 0 || at >= cards.length) return;
    if (phase !== 'front') show(); else next();
  }
  function skip() {
    clearTimeout(timer);
    intro = null;
    at = cards.length;
  }
  onDestroy(() => clearTimeout(timer));

  const cur = $derived(at >= 0 && at < cards.length ? cards[at]! : null);
  const done = $derived(at >= cards.length);
  const inDeck = $derived(deck(game));
</script>

<svelte:window onkeydown={e => {
  if (ui.card) return;
  if (e.key === 'Escape' && done) onclose(); else if ((e.key === ' ' || e.key === 'Enter') && !done) { e.preventDefault(); tap(); }
}} />

<div class="po" role="dialog" aria-modal="true" aria-label="{name} opened">
  <div class="shell" bind:this={shell}>
    <div class="head"><img src={PACK_ART[result.pack]} alt="" /><b>{name}</b></div>

    {#if intro}
      <button type="button" class="stage intro i-{intro}" onclick={tap} aria-label="Open the {name}">
        <span class="prays" aria-hidden="true"></span>
        <span class="phalo" aria-hidden="true"></span>
        <span class="pk">
          <!-- Packen som to stykker af samme billede: toppen rives af, og resten falder væk. -->
          <img class="ptop" src={PACK_ART[result.pack]} alt="" />
          <img class="pbot" src={PACK_ART[result.pack]} alt="" />
        </span>
        {#if intro === 'burst'}
          <span class="bring" aria-hidden="true"></span>
          {#each BURST as s, i (i)}<span class="spark gold" aria-hidden="true" style:--dx="{s.dx}px" style:--dy="{s.dy}px" style:--dl="{s.dl}ms" style:--s="{s.s}px"></span>{/each}
        {/if}
      </button>
    {:else if cur}
      <button type="button" class="stage r{cur.rarity} p-{phase}" style:--rc={CARD_COLOR[cur.rarity]}
        style:--gl="{GLOW[cur.rarity]}ms" style:--fo="{OUT[cur.rarity]}ms" style:--fi="{IN[cur.rarity]}ms" onclick={tap}
        aria-label={phase === 'front' ? `${cardDef(cur.id).name}, ${CARD_RARITIES[cur.rarity]}. Next card` : 'Turn the card'}>
        <!-- Alt på scenen hører til ét kort og laves forfra for det næste, så intet fra det forrige kort hænger ved. -->
        {#key at}
          <span class="pcard">
            <span class="halo" aria-hidden="true"></span>
            {#if phase === 'front' && cur.rarity >= 2}<span class="rays" aria-hidden="true"></span>{/if}
            {#if phase === 'glow' && cur.rarity === 3}<span class="gather" aria-hidden="true"></span>{/if}
            {#if phase === 'front' && cur.rarity >= 1}
              <span class="ring" aria-hidden="true"></span>
              {#if cur.rarity >= 2}<span class="ring two" aria-hidden="true"></span>{/if}
              {#each SPARKS[cur.rarity]! as s, i (i)}<span class="spark" aria-hidden="true" style:--dx="{s.dx}px" style:--dy="{s.dy}px" style:--dl="{s.dl}ms" style:--s="{s.s}px"></span>{/each}
            {/if}
            {#if phase === 'front' && cur.rarity === 3}
              {#each STARS as s, i (i)}<span class="star" aria-hidden="true" style:left="{s.x}%" style:top="{s.y}%" style:--dl="{s.dl}ms" style:--s="{s.s}px"></span>{/each}
            {/if}
            <span class="side back"><img src={CARD_BACK} alt="" /></span>
            <span class="side front">
              <CardView id={cur.id} level={cur.level} copies={cur.copies} />
              {#if cur.rarity >= 1}<span class="shine" aria-hidden="true"></span>{/if}
              {#if phase === 'front'}<span class="tag {tagOf(cur).kind}">{tagOf(cur).text}</span>{/if}
            </span>
          </span>
          <span class="rname" class:show={phase === 'front'}>{CARD_RARITIES[cur.rarity]}</span>
        {/key}
      </button>
    {/if}

    <div class="row" class:done class:pre={intro === 'pack' || intro === 'shake'} class:fly={intro === 'burst'}>
      {#each cards as p, i (i)}
        <!-- I oversigten følger mærket med, hvis kortet bliver opgraderet dér. -->
        {@const t = done && !p.isNew ? (canUpgradeCard(game, p.id) ? { text: 'READY!', kind: 'ready' } : { text: '+1', kind: 'dupe' }) : tagOf(p)}
        <div class="cell r{p.rarity}" class:in={i < at} style:--rc={CARD_COLOR[p.rarity]} style:--i={i}>
          {#if i < at}
            <span class="tag {t.kind}">{t.text}</span>
            {#if done}
              <CardView id={p.id} level={cardLevel(game, p.id)} copies={game.cards.copies[p.id]} mini foot inDeck={inDeck.includes(p.id)} ready={canUpgradeCard(game, p.id)}
                onpick={() => (ui.card = p.id)} onupgrade={() => upgrade(p.id)} label="{cardDef(p.id).name}: details" />
            {:else}
              <CardView id={p.id} level={p.level} mini />
            {/if}
          {:else}
            <img class="bk" class:cur={i === at} src={CARD_BACK} alt="" />
          {/if}
        </div>
      {/each}
    </div>

    {#if done}
      <div class="btns">
        {#if again !== null}
          <button type="button" class="btn" onclick={onagain}>Open another{#if left !== undefined}<span class="pr">×{left}</span>{:else}<span class="pr"><Icon name="coin" size={14} />{fmt(again)}</span>{/if}</button>
        {/if}
        <button type="button" class="btn primary" onclick={onclose}>Done</button>
      </div>
    {:else}
      <button type="button" class="skip" onclick={skip}>Skip</button>
    {/if}
  </div>
  {#if flash.n}{#key flash.n}<span class="flash f{flash.kind}" aria-hidden="true"></span>{/key}{/if}
</div>

<style>
  .po { position: absolute; inset: 0; z-index: 35; background: radial-gradient(120% 70% at 50% 38%, #2c2352 0%, #150f29 62%, #0d0919 100%); overflow: hidden; animation: in .18s ease-out; }
  @keyframes in { from { opacity: 0; } to { opacity: 1; } }
  .shell { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; gap: 14px; padding: calc(18px + var(--safe-t)) var(--gutter-r) calc(20px + var(--safe-b)) var(--gutter-l); }
  .head { display: flex; align-items: center; gap: 8px; font: 700 13px var(--f-mono); letter-spacing: .06em; }
  .head img { width: 22px; height: auto; image-rendering: pixelated; }

  .stage { position: relative; flex: 1; min-height: 0; width: 100%; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 14px; background: none; border: 0; padding: 0; cursor: pointer; -webkit-tap-highlight-color: transparent; }
  .stage:focus-visible { outline: none; }

  /* ---------- 1. Packen ---------- */
  .pk { position: relative; width: min(50%, 200px); aspect-ratio: 96 / 134; animation: bob 1.5s ease-in-out infinite; filter: drop-shadow(0 10px 18px rgb(0 0 0 / .5)); }
  .pk img { position: absolute; inset: 0; width: 100%; height: 100%; max-width: none; image-rendering: pixelated; }
  .ptop { clip-path: inset(0 0 81% 0); }
  .pbot { clip-path: inset(19% 0 0 0); }
  @keyframes bob { 0%, 100% { transform: translateY(0) rotate(-2deg) scale(1); } 50% { transform: translateY(-9px) rotate(2deg) scale(1.035); } }
  .phalo { position: absolute; left: 50%; top: 50%; width: min(96%, 380px); aspect-ratio: 1; translate: -50% -50%; border-radius: 50%; background: radial-gradient(closest-side, rgb(255 228 150 / .62), rgb(255 207 74 / .2) 55%, transparent 72%); animation: breathe 1.5s ease-in-out infinite; pointer-events: none; }
  /* Svage stråler, der drejer langsomt bag packen, mens den venter. */
  .prays { position: absolute; left: 50%; top: 50%; width: 150%; aspect-ratio: 1; translate: -50% -50%; border-radius: 50%; background: repeating-conic-gradient(from 0deg, rgb(255 215 110 / .2) 0 8deg, transparent 8deg 24deg); -webkit-mask: radial-gradient(closest-side, #000 18%, transparent 74%); mask: radial-gradient(closest-side, #000 18%, transparent 74%); animation: spin 18s linear infinite; pointer-events: none; }
  .i-shake .prays { animation: spin 18s linear infinite, raysup .48s ease-in forwards; }
  .i-burst .prays { animation: flareout .5s ease-out forwards; }
  @keyframes raysup { to { opacity: 1; scale: 1.15; filter: brightness(2.2); } }
  @keyframes breathe { 0%, 100% { scale: .82; opacity: .55; } 50% { scale: 1; opacity: 1; } }
  /* Den ryster kraftigere og kraftigere, og lyset bag den vokser. */
  .i-shake .pk { animation: rattle .48s linear forwards; }
  @keyframes rattle {
    0% { transform: rotate(0) scale(1); } 10% { transform: translate(-3px, 1px) rotate(-4deg) scale(1.03); } 20% { transform: translate(4px, -1px) rotate(5deg) scale(1.05); }
    30% { transform: translate(-5px, 2px) rotate(-7deg) scale(1.07); } 40% { transform: translate(6px, -2px) rotate(8deg) scale(1.09); } 50% { transform: translate(-7px, 1px) rotate(-9deg) scale(1.11); }
    60% { transform: translate(7px, -2px) rotate(10deg) scale(1.13); } 70% { transform: translate(-8px, 2px) rotate(-11deg) scale(1.15); } 80% { transform: translate(8px, -1px) rotate(11deg) scale(1.17); }
    90% { transform: translate(-6px, 1px) rotate(-8deg) scale(1.19); } 100% { transform: rotate(0) scale(1.22); }
  }
  .i-shake .phalo { animation: flare .48s ease-in forwards; }
  @keyframes flare { from { scale: .9; opacity: .8; } to { scale: 1.5; opacity: 1; } }
  /* Og så rives den op: toppen flyver af, resten falder væk, og en ring og gnister slår ud. */
  .i-burst .pk { animation: none; transform: scale(1.22); filter: none; }
  .i-burst .ptop { animation: tear .5s cubic-bezier(.2, .7, .3, 1) forwards; }
  .i-burst .pbot { animation: fall .46s ease-in forwards; }
  @keyframes tear { to { transform: translate(-46px, -150px) rotate(-38deg); opacity: 0; } }
  @keyframes fall { 0% { transform: none; opacity: 1; } 30% { transform: scale(1.08); opacity: 1; } 100% { transform: translateY(70px) scale(.9); opacity: 0; } }
  .i-burst .phalo { animation: flareout .7s ease-out forwards; }
  @keyframes flareout { from { scale: 1.5; opacity: 1; } to { scale: 2.4; opacity: 0; } }
  .bring { position: absolute; left: 50%; top: 50%; width: 46%; aspect-ratio: 1; translate: -50% -50%; border-radius: 50%; border: 4px solid #ffe9a8; animation: ring .6s ease-out forwards; pointer-events: none; }

  /* ---------- 2. Kortet på scenen ---------- */
  /* Klassen hedder ikke .card: det er temaets panel med ramme, og den gav kortet en firkantet hvid streg i version 76. */
  .pcard { position: relative; width: min(58%, 232px); animation: deal .26s cubic-bezier(.2, .9, .3, 1.2); }
  @keyframes deal { from { transform: translateY(150px) scale(.5); opacity: 0; } to { transform: none; opacity: 1; } }
  .side { display: block; }
  .back { position: absolute; inset: 0; z-index: 1; }
  .back img { width: 100%; height: 100%; max-width: none; image-rendering: pixelated; }
  .front { position: relative; z-index: 1; visibility: hidden; }
  /* Vendingen: bagsiden drejer væk til kanten, og forsiden drejer frem fra den anden side med et lille overslag. */
  .p-front .back { animation: away var(--fo) ease-in forwards; }
  .p-front .front { visibility: visible; animation: come var(--fi) cubic-bezier(.2, .8, .3, 1) var(--fo) both; }
  @keyframes away { to { transform: perspective(700px) rotateY(90deg) scale(1.05); } }
  @keyframes come { 0% { transform: perspective(700px) rotateY(-90deg) scale(1.05); } 62% { transform: perspective(700px) rotateY(9deg) scale(1.07); } 100% { transform: perspective(700px) rotateY(0) scale(1); } }
  .r2.p-front .front { animation-name: comebig; }
  .r3.p-front .front { animation-name: comehuge; }
  @keyframes comebig { 0% { transform: perspective(700px) rotateY(-90deg) scale(1.08); } 60% { transform: perspective(700px) rotateY(11deg) scale(1.13); } 100% { transform: perspective(700px) rotateY(0) scale(1); } }
  @keyframes comehuge { 0% { transform: perspective(700px) rotateY(-90deg) scale(1.1); } 55% { transform: perspective(700px) rotateY(14deg) scale(1.2); } 80% { transform: perspective(700px) rotateY(-4deg) scale(1.04); } 100% { transform: perspective(700px) rotateY(0) scale(1); } }

  /* Kanten: en glød i kortets rarity-farve, FØR kortet vender. Den er en drop-shadow på selve billedet (som i CardView), så den følger kortets
     silhuet pixel for pixel, også Legendary-vingerne, og der er ingen firkantet ramme om kortet. Forsiden beholder gløden på sin ramme. */
  .stage { --g0: drop-shadow(0 0 0 transparent) drop-shadow(0 0 0 transparent); --g1: drop-shadow(0 0 3px var(--rc)) drop-shadow(0 0 12px var(--rc)); }
  .stage.r0 { --g1: drop-shadow(0 0 2px var(--rc)) drop-shadow(0 0 7px color-mix(in srgb, var(--rc) 60%, transparent)); }
  .stage.r2 { --g1: drop-shadow(0 0 4px var(--rc)) drop-shadow(0 0 18px var(--rc)); }
  .stage.r3 { --g1: drop-shadow(0 0 5px var(--gold)) drop-shadow(0 0 24px rgb(255 190 60 / .95)); --g2: drop-shadow(0 0 3px var(--gold)) drop-shadow(0 0 13px rgb(255 190 60 / .7)); }
  .back img { filter: var(--g0); }
  .p-glow .back img { animation: edge var(--gl) ease-in forwards; }
  @keyframes edge { from { filter: var(--g0); } to { filter: var(--g1); } }
  .p-front .back img { filter: var(--g1); }
  .p-front .front :global(.frame) { filter: var(--g1); }
  /* Et Legendary beholder sin gyldne glød, så længe det står på scenen. */
  .r3.p-front .front :global(.frame) { animation: gold 1.5s ease-in-out infinite; }
  @keyframes gold { 0%, 100% { filter: var(--g2); } 50% { filter: var(--g1); } }

  /* Mens kanten gløder: et Rare løfter sig, et Epic sitrer i sin pause, og et Legendary lader op og ryster det sidste halve sekund. */
  .r1.p-glow .back { animation: lift var(--gl) ease-out forwards; }
  .r2.p-glow .back { animation: lift var(--gl) ease-out forwards, tremble .09s linear infinite; }
  .r3.p-glow .back { animation: lift var(--gl) ease-in forwards, tremble .07s linear 1s infinite; }
  @keyframes lift { to { scale: 1.05; } }
  @keyframes tremble { 0% { translate: -2px 1px; rotate: -.9deg; } 50% { translate: 2px -1px; rotate: .9deg; } 100% { translate: -1px -1px; rotate: -.4deg; } }
  .p-front .back { scale: 1.05; }
  .r0.p-front .back { scale: 1; }

  .halo { position: absolute; left: 50%; top: 50%; width: 210%; aspect-ratio: 1; translate: -50% -50%; scale: .5; border-radius: 50%; background: radial-gradient(closest-side, color-mix(in srgb, var(--rc) 60%, transparent), transparent 70%); opacity: 0; transition: opacity .3s, scale .5s; pointer-events: none; }
  .p-glow .halo { animation: swell var(--gl) ease-in forwards; }
  @keyframes swell { from { scale: .35; opacity: 0; } to { scale: .8; opacity: .6; } }
  .r0.p-glow .halo { animation: none; }
  .p-front .halo { opacity: .3; scale: .7; }
  .r1.p-front .halo { opacity: .5; scale: .8; }
  .r2.p-front .halo, .r3.p-front .halo { opacity: .8; scale: 1; }
  /* Opladningen: en gylden ring, der trækker sig sammen om kortet det sidste halve sekund. */
  .gather { position: absolute; left: 50%; top: 50%; width: 130%; aspect-ratio: 1; translate: -50% -50%; border-radius: 50%; border: 3px solid var(--gold); box-shadow: 0 0 22px var(--gold), inset 0 0 22px rgb(255 207 74 / .6); opacity: 0; animation: gather .5s ease-in 1s forwards; pointer-events: none; }
  @keyframes gather { from { scale: 2.3; opacity: 0; } 70% { opacity: 1; } to { scale: .45; opacity: 1; } }
  .rays { position: absolute; left: 50%; top: 50%; width: 300%; aspect-ratio: 1; translate: -50% -50%; border-radius: 50%; background: repeating-conic-gradient(from 0deg, color-mix(in srgb, var(--rc) 55%, transparent) 0 7deg, transparent 7deg 22deg); -webkit-mask: radial-gradient(closest-side, #000 20%, transparent 78%); mask: radial-gradient(closest-side, #000 20%, transparent 78%); animation: spin 14s linear infinite, fadein .5s ease-out; opacity: .5; pointer-events: none; }
  .r3 .rays { --rc: var(--gold); opacity: .85; }
  @keyframes spin { to { rotate: 360deg; } }
  @keyframes fadein { from { opacity: 0; } }
  .ring { position: absolute; left: 50%; top: 50%; width: 100%; aspect-ratio: 1; translate: -50% -50%; border-radius: 50%; border: 3px solid var(--rc); opacity: 0; animation: ring .6s ease-out var(--fo) forwards; pointer-events: none; }
  .ring.two { border-width: 2px; animation-duration: .85s; animation-delay: calc(var(--fo) + .14s); }
  .r3 .ring { border-color: #ffe9a8; border-width: 4px; }
  @keyframes ring { from { scale: .4; opacity: .95; } to { scale: 2.5; opacity: 0; } }
  /* Gnister: små firkanter, der flyver ud fra midten og dør. */
  .spark { position: absolute; left: 50%; top: 50%; width: var(--s); height: var(--s); margin: calc(var(--s) / -2) 0 0 calc(var(--s) / -2); background: var(--rc); box-shadow: 0 0 6px var(--rc); opacity: 0; animation: spark .7s cubic-bezier(.1, .7, .3, 1) calc(var(--fo, 0ms) + var(--dl)) forwards; pointer-events: none; }
  .spark.gold { background: #ffe9a8; box-shadow: 0 0 8px var(--gold); }
  .r3 .spark { background: #fff1c2; box-shadow: 0 0 8px var(--gold); animation-duration: .95s; }
  @keyframes spark { from { transform: translate(0, 0) scale(1.2); opacity: 1; } 70% { opacity: 1; } to { transform: translate(var(--dx), var(--dy)) scale(.2) rotate(140deg); opacity: 0; } }
  /* Stjerner: firtakkede, som tændes og slukkes rundt om et Legendary. */
  .star { position: absolute; z-index: 2; width: var(--s); height: var(--s); margin: calc(var(--s) / -2) 0 0 calc(var(--s) / -2); background: #fff6d6; clip-path: polygon(50% 0, 61% 39%, 100% 50%, 61% 61%, 50% 100%, 39% 61%, 0 50%, 39% 39%); opacity: 0; animation: twinkle 1.7s ease-in-out calc(.3s + var(--dl)) infinite; pointer-events: none; filter: drop-shadow(0 0 3px var(--gold)); }
  @keyframes twinkle { 0%, 100% { scale: 0; opacity: 0; translate: 0 6px; } 45% { scale: 1; opacity: 1; translate: 0 -4px; } 70% { scale: .6; opacity: .7; translate: 0 -9px; } }
  /* Lysbølgen over forsiden af et Rare og op. Et Legendary får den igen og igen. */
  .shine { position: absolute; inset: 4.6% 1.4% 2% 1.4%; border-radius: 5%; overflow: hidden; pointer-events: none; }
  .shine::before { content: ''; position: absolute; inset: 0; background: linear-gradient(105deg, transparent 36%, rgb(255 255 255 / .6) 50%, transparent 64%); transform: translateX(-120%); }
  .p-front .shine::before { animation: sweep .55s ease-out calc(var(--fo) + var(--fi) - .08s) forwards; }
  .r3.p-front .shine::before { animation: sweep 2.2s ease-in-out calc(var(--fo) + var(--fi) - .08s) infinite; }
  @keyframes sweep { 0% { transform: translateX(-120%); } 30%, 100% { transform: translateX(120%); } }
  .r1 .shine::before { animation-timing-function: linear; }

  .rname { position: relative; font: 800 12px var(--f-mono); letter-spacing: .22em; text-transform: uppercase; color: var(--rc); opacity: 0; transition: opacity .25s .25s; }
  .rname.show { opacity: 1; }
  .r3 .rname { color: var(--gold); text-shadow: 0 0 12px rgb(255 207 74 / .7); }

  /* Glimtet over hele skærmen: hvidt for et Epic, hvidgyldent og længere for et Legendary og for packen. */
  .flash { position: absolute; inset: 0; z-index: 3; background: #fff; opacity: 0; animation: flash .45s ease-out forwards; pointer-events: none; }
  .flash.f2 { animation-delay: .12s; }
  .flash.f3 { background: radial-gradient(circle at 50% 42%, #fff 0%, #ffe9a8 45%, #ffcf4a 100%); animation: flash .85s ease-out .14s forwards; }
  .flash.f4 { background: radial-gradient(circle at 50% 46%, #fff 0%, #fff3c9 40%, #ffd76a 100%); animation: flash .6s ease-out forwards; }
  @keyframes flash { from { opacity: .9; } to { opacity: 0; } }

  .tag { position: absolute; z-index: 3; font: 800 10px/1 var(--f-mono); letter-spacing: .06em; border-radius: 6px; padding: 4px 6px; white-space: nowrap; animation: pop .28s cubic-bezier(.3, 1.6, .5, 1) both; }
  @keyframes pop { from { transform: scale(.3); opacity: 0; } }
  .front .tag { right: -10px; top: 8px; font-size: 12px; padding: 5px 8px; animation-delay: calc(var(--fo) + var(--fi)); }
  .tag.new { background: var(--hero); color: var(--on-accent); }
  .tag.ready { background: var(--gold); color: #181330; }
  .tag.dupe { background: var(--surface); color: var(--ink); border: 1px solid var(--rule); }

  /* ---------- Rækken forneden, som bliver til oversigten ---------- */
  .row { flex: none; width: 100%; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; align-items: start; padding: 0 14%; transition: padding .3s ease; }
  .row.done { flex: 1; align-content: center; padding: 0; gap: 8px; }
  .row.pre .cell { visibility: hidden; }
  .cell { position: relative; display: flex; flex-direction: column; align-items: center; gap: 3px; min-width: 0; text-align: center; }
  .cell.in { animation: drop .3s ease-out; }
  @keyframes drop { from { transform: translateY(-14px) scale(1.12); opacity: .2; } }
  .cell :global(.cv) { width: 100%; }
  .cell .tag { left: 50%; top: -6px; translate: -50% 0; }
  .row:not(.done) .cell .tag { font-size: 8px; padding: 3px 4px; }
  .bk { width: 100%; height: auto; image-rendering: pixelated; opacity: .5; }
  .bk.cur { opacity: .12; }
  /* De tre kort flyver ud af packen og ned på deres pladser. */
  .row.fly .bk { opacity: 1; animation: fly .52s cubic-bezier(.2, .8, .3, 1) calc(.1s + var(--i) * 80ms) both; }
  @keyframes fly { from { transform: translate(calc((1 - var(--i)) * 108%), -300px) scale(1.7) rotate(calc((var(--i) - 1) * 24deg)); opacity: 0; } 25% { opacity: 1; } to { transform: none; opacity: 1; } }
  /* I oversigten beholder et Legendary sin glød. */
  .row.done .cell.r3 :global(.frame) { animation: keep 1.8s ease-in-out infinite; }
  @keyframes keep { 0%, 100% { filter: drop-shadow(0 0 3px rgb(255 207 74 / .55)); } 50% { filter: drop-shadow(0 0 9px rgb(255 207 74 / .95)); } }

  .btns { flex: none; width: 100%; display: flex; gap: 10px; }
  .btns .btn { flex: 1; display: inline-flex; align-items: center; justify-content: center; gap: 8px; }
  .pr { display: inline-flex; align-items: center; gap: 4px; font: 700 12px var(--f-mono); font-variant-numeric: tabular-nums; color: var(--gold); }
  .skip { flex: none; background: none; border: 0; color: var(--muted); font: 600 11px var(--f-mono); letter-spacing: .1em; text-transform: uppercase; padding: 8px 14px; cursor: pointer; }
  @media (prefers-reduced-motion: reduce) { .po, .pcard, .cell.in, .tag, .row.done .cell.r3 :global(.frame) { animation: none; } }
</style>
