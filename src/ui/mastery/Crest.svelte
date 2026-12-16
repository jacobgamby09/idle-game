<script lang="ts">
  import { hdBgUrl, hdHeroUrl } from '../art/hd';
  import { game } from '../game.svelte';
  import { metal, type MedalBook } from './collection';
  let { book }: { book: MedalBook } = $props();
</script>

<div class="landscape" style:background-image={'url(' + hdBgUrl('twilight-wide') + ')'}>
  {#each game.heroes.slice(0,2) as hero,i (hero.id)}
    <div class="guardian" class:right={i === 1}>
      <img src={hdHeroUrl(i)} alt=""/>
    </div>
  {/each}
  <svg aria-hidden="true" class="dial" viewBox="0 0 300 180" fill="none">
    <defs>
      <radialGradient id="mx-sky">
        <stop stop-color="#29345b"/><stop offset="1" stop-color="#0b1329"/>
      </radialGradient>
      <linearGradient id="mx-sun" x1="0" x2="0.6" y1="0" y2="1">
        <stop stop-color="#bd8241"/><stop offset=".47" stop-color="#fff0b7"/><stop offset="1" stop-color="#cf8b45"/>
      </linearGradient>
    </defs>
    <g transform="translate(150,90)">
      <g stroke="#ffdfa1" opacity=".52">
        <circle r="78" stroke-dasharray="1 5"/>
        <circle r="72" stroke-width=".6"/>
        {#each Array(24) as _,i}
          <path d="M0 -72V-76" transform="rotate({i*15})"/>
        {/each}
      </g>
      <circle r="66" fill="url(#mx-sky)" stroke="#d09c55"/>
      <circle r="55" stroke="#907654" stroke-width=".8"/>
      <!-- Et lys pr. optjent trin. -->
      {#each Array(book.total) as _,i}
        <path d="M0 -63L1.8 -61 0 -57 -1.8 -61Z" transform="rotate({360*i/book.total})" fill={i < book.earned ? '#ffe19b' : '#405271'}/>
      {/each}
      {#each [1,-1] as side}
        <g transform="scale({side},1)" fill="url(#mx-sun)">
          <path d="M9 74Q68 67 83 11Q70 71 9 76"/>
          {#each Array(7) as _,i}
            <g transform="rotate({-i*10-8})">
              <path d="M18 77Q26 77 34 66Q25 67 18 77M18 78Q27 85 43 78Q33 74 18 78"/>
            </g>
          {/each}
          <path d="M63 0H110M51 0H75" stroke="#fdd58b"/>
          <path d="M69 0L76 -5 83 0 76 5ZM94 0L97 -3 100 0 97 3Z"/>
        </g>
      {/each}
      <path d="M0 -89L4 -77 16 -73 4 -70 0 -59 -4 -70 -16 -73 -4 -77Z" fill="#ffefbc"/>
      <path d="M0 65L7 74 0 83 -7 74Z" fill="url(#mx-sun)"/>
      <path d="M0 -48L3 -39 13 -36 3 -33 0 -24 -3 -33 -13 -36 -3 -39Z" fill="#ffda90"/>
      {#each [-1,1] as side}<path d="M15 -36L18 -39 21 -36 18 -33Z" transform="scale({side},1)" fill="#b79766"/>{/each}
    </g>
  </svg>
  <div class="score">
    <b>{book.earned}<span> / {book.total}</span></b>
    <div class="mx-label">Tiers earned</div>
  </div>
</div>

<div class="medals mx-in" aria-label="Trophies at each tier or higher">
  {#each book.counts as c,i}
    <div class="metal" style:color={metal[i+1]}>
      <span class="mx-row">
        <svg width="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M6 3H18V9Q18 14 13 15V18L17 19V21H7V19L11 18V15Q6 14 6 9Z"/>
          <path d="M7 5H3Q3 12 8 12M17 5H21Q21 12 16 12" stroke="currentColor" stroke-width="2" fill="none"/>
          <path d="M12 5L13 8 16 9 13 10 12 13 11 10 8 9 11 8Z" fill="#543721"/>
        </svg>
        {c.name}
      </span>
      <b>{c.count}<small> / {book.size}</small></b>
    </div>
  {/each}
</div>

<style>
  .landscape { display: grid; place-items: center; height: 184px; position: relative; overflow: hidden; background-size: cover; background-position: center; isolation: isolate; border-block: 1px solid var(--rim); }
  .landscape::before { content: ''; position: absolute; inset: 0; background: linear-gradient(180deg,#07112a75,transparent 58%,#070d20dc), radial-gradient(ellipse at center,#fbbe563d,transparent 65%); }
  .guardian { position: absolute; left: 13%; bottom: 8px; width: min(33cqw,136px); transform: translateX(-50%); }
  .guardian.right { left: 87%; transform: translateX(-50%) scaleX(-1); }
  .guardian::before { content:''; position:absolute; bottom:3%; left:18%; width:64%; height:9%; border-radius:50%; background:#010310cd; box-shadow:0 0 12px #fbcb8085; border: 1px solid #dfb670aa; }
  .guardian img { position:relative; display:block; width:100%; filter:drop-shadow(0 1px 5px #11102a); }
  .dial { position: absolute; height: 100%; filter: drop-shadow(0 2px 6px #15102c); }
  .score { position:relative; padding-top: 6px; color: var(--gold); text-align: center; }
  .score b { font: 650 43px/1 var(--f-title); letter-spacing:-1px; }
  .score b span { font: 600 19px var(--f-title); color:var(--pale); letter-spacing:0; }
  .score .mx-label { font-size:10px; letter-spacing:1.3px; margin-top:4px; color:var(--ink); }
  .medals { display:grid; grid-template-columns: repeat(4,1fr); padding-block: 12px; background:linear-gradient(180deg,#192844,#131d36); box-shadow: inset 0 -1px var(--line); }
  .metal { text-align:center; font-size:13px; font-weight:750; }
  .metal + .metal { border-left:1px solid var(--line); }
  .metal span { justify-content:center; gap:4px; }
  .metal b { color:var(--ink); font-size:18px; }
  .metal small { color:var(--muted); font:600 12px var(--f-ui); }
  @container(max-width:355px) {
    .landscape { height:160px; }
    .score b { font-size:36px; }
    .score .mx-label { font-size:9px; }
    .metal { font-size:12px; }
    .metal span { gap:2px; }
  }
</style>
