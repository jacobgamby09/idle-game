<script lang="ts">
  // Rammen om world-buddene: vælgere for bud og tilstand, en telefon med oversigten, arket nederst og noter om hvert bud.
  import Icon from '../../src/ui/Icon.svelte';
  import Detail from './Detail.svelte';
  import Kort from './Kort.svelte';
  import Liste from './Liste.svelte';
  import Rute from './Rute.svelte';
  import Tavle from './Tavle.svelte';
  import { STATES, findBoss, findZone, load, model, world, zoneOfMob, type StateId } from './model.svelte';

  const BIDS = [
    { id: 'liste', label: '1 · Liste' },
    { id: 'rute', label: '2 · Rute' },
    { id: 'tavle', label: '3 · Tavle' },
    { id: 'kort', label: '4 · Kort og liste' },
  ] as const;
  type BidId = (typeof BIDS)[number]['id'];
  let bid = $state<BidId>('liste');
  let st = $state<StateId>('caves');
  load('caves');
  function pick(id: StateId) { st = id; load(id); }

  const w = $derived(world());
  const sheetZone = $derived(model.sheet?.zone ? findZone(model.sheet.zone) : model.sheet?.mob ? zoneOfMob(model.sheet.mob) : undefined);
  const sheetBoss = $derived(model.sheet?.boss ? findBoss(model.sheet.boss) : undefined);
</script>

<div class="page">
  <div class="wrap">
    <header class="head">
      <h1>World-oversigt: fire bud</h1>
      <p>Fire måder at vise en world på, så den er nem at overskue og tager flere zoner. Alt kan trykkes: send en helt, åbn en zone, slå en boss. World 1 er spillets egne tal. World 2 er en pladsholder med seks zoner.</p>
    </header>

    <div class="ctl">
      <div class="pick"><span>Bud</span><div>
        {#each BIDS as b (b.id)}<button type="button" aria-pressed={bid === b.id} onclick={() => (bid = b.id)}>{b.label}</button>{/each}
      </div></div>
      <div class="pick"><span>Tilstand</span><div>
        {#each STATES as s (s.id)}<button type="button" aria-pressed={st === s.id} onclick={() => pick(s.id)}>{s.label}</button>{/each}
      </div></div>
    </div>

    <div class="cols">
      <div class="phone">
        <div class="hud"><span class="cur"><Icon name="coin" size={18} /><b>21.2k</b></span><span class="cur mark"><Icon name="mark" size={18} /><b>40</b></span></div>
        <div class="view">
          <div class="view-in">
            <div class="shead"><h1>Zones</h1><span class="sub">This Prestige</span></div>
            <div class="seg" role="group" aria-label="Choose world">
              {#each model.worlds as x, i (x.id)}
                <button type="button" aria-pressed={model.world === i} onclick={() => (model.world = i)}>{x.name}{#if !x.open}<Icon name="lock" size={13} />{/if}</button>
              {/each}
            </div>
            {#if model.heroes.length > 1}
              <div class="seg small" role="group" aria-label="Choose hero">
                {#each model.heroes as h, i (h.name)}
                  <button type="button" aria-pressed={model.hero === i} onclick={() => (model.hero = i)}>{h.name} · Lv {h.level}</button>
                {/each}
              </div>
            {/if}

            {#if !w.open}
              <div class="ph"><b>{w.name}</b><br>{w.lock} to open it.</div>
            {:else}
              {#key st + w.id}
                {#if bid === 'liste'}<Liste {w} />
                {:else if bid === 'rute'}<Rute {w} />
                {:else if bid === 'tavle'}<Tavle {w} />
                {:else}<Kort {w} />{/if}
              {/key}
            {/if}
          </div>
        </div>

        {#if model.note}<div class="toast-box"><div class="toast">{model.note}</div></div>{/if}

        {#if model.sheet && (sheetZone || sheetBoss)}
          <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
          <div class="scrim" onclick={e => { if (e.target === e.currentTarget) model.sheet = null; }}>
            <div class="sheet" role="dialog" aria-modal="true">
              <span class="grip" aria-hidden="true"></span>
              <div class="s-head">
                <b>{sheetBoss ? sheetBoss.name : sheetZone!.name}</b>
                <button type="button" class="btn sm" onclick={() => (model.sheet = null)}>Close</button>
              </div>
              {#if sheetBoss}<Detail boss={sheetBoss} />
              {:else}<Detail zone={sheetZone} only={model.sheet.mob} />{/if}
            </div>
          </div>
        {/if}

        <div class="bar">
          <span class="navbtn"><Icon name="battle" size={22} /><span>Battle</span></span>
          <span class="navbtn on"><Icon name="grid" size={22} /><span>Menu</span></span>
        </div>
      </div>

      <div class="notes">
        {#if bid === 'liste'}
          <h2>1 · Liste</h2>
          <p>Ét kort pr. zone. Lukket viser kortet zonens mobs som små felter (figur, drop og sværhedsgrad som farvet kant), hvor heltene står, og bossen. Et tryk folder zonen ud med mobs og boss.</p>
          <ul>
            <li><b>Godt:</b> det mest velkendte og det nemmeste at læse. Tager lige så mange zoner, det skal være.</li>
            <li><b>Skidt:</b> ligner en indstillingsside. Der er ingen fornemmelse af en rejse eller et sted.</li>
          </ul>
        {:else if bid === 'rute'}
          <h2>2 · Rute</h2>
          <p>Worlden som én rejse ned ad skærmen. Zonerne er stop, og bosserne er portene imellem dem, så man ser, hvor langt man er, og hvad der står i vejen. Mint er klaret, stiplet er låst. Et tryk på et stop eller en port åbner et ark.</p>
          <ul>
            <li><b>Godt:</b> viser fremskridt og den næste mur på ét blik, og bosserne får deres egen plads. Det er det, kortet skulle give, uden at man skal trække rundt.</li>
            <li><b>Skidt:</b> fylder mere pr. zone end listen, så seks zoner kræver, at man scroller.</li>
          </ul>
        {:else if bid === 'tavle'}
          <h2>3 · Tavle</h2>
          <p>Hele worlden som ét skema: en række pr. zone og en celle pr. mob og boss. Kanten er sværhedsgraden for den valgte helt. "Find gear" fremhæver de mobs, der dropper et bestemt slot. Et tryk på en celle åbner den mob.</p>
          <ul>
            <li><b>Godt:</b> mest overblik pr. skærm, og det eneste bud, der svarer på "hvor får jeg et Shield?" uden at åbne noget.</li>
            <li><b>Skidt:</b> ingen navne på mobs, før man trykker, så man skal kende figurerne. Det tørreste af de fire.</li>
          </ul>
        {:else}
          <h2>4 · Kort og liste</h2>
          <p>Kortet bliver til et billede, der kan være på skærmen, med nummererede nåle i stedet for mærker. Listen under kortet har samme numre og det vigtigste om hver zone.</p>
          <ul>
            <li><b>Godt:</b> beholder øen og stemningen, og det er den mindste ændring fra i dag.</li>
            <li><b>Skidt:</b> hver world skal have sit eget tegnede kort (se World 2), og kortet bliver trangt med seks zoner. Overblikket ligger reelt i listen.</li>
          </ul>
        {/if}
        <h2>Prøv</h2>
        <ul>
          <li>Skift <b>Tilstand</b> for at se buddet tidligt, midt i og med seks zoner.</li>
          <li>Skift helt i telefonen: sværhedsgraden følger helten.</li>
          <li>Åbn en boss og tryk <b>Mockup: fyld kravene</b>, og slå den, for at se den næste zone åbne.</li>
        </ul>
      </div>
    </div>
  </div>
</div>

<style>
  .page { width: 100%; height: 100%; overflow-y: auto; }
  .wrap { max-width: 900px; margin: 0 auto; padding-block: 20px 40px; padding-left: var(--gutter-l); padding-right: var(--gutter-r); display: flex; flex-direction: column; gap: 14px; }
  .head h1 { font: 700 20px/1.2 var(--f-mono); font-stretch: 112.5%; letter-spacing: .03em; margin: 0 0 6px; text-wrap: balance; }
  .head p, .notes p, .notes li { font-size: 14px; color: var(--muted); margin: 0; max-width: 62ch; text-wrap: pretty; }
  .ctl { display: flex; flex-direction: column; gap: 8px; }
  .pick { display: flex; align-items: center; gap: 8px; min-width: 0; }
  .pick > span { flex: none; width: 62px; font: 600 10px var(--f-mono); letter-spacing: .1em; text-transform: uppercase; color: var(--muted); }
  .pick > div { display: flex; flex-wrap: wrap; gap: 6px; min-width: 0; }
  .pick button { font: 700 12px var(--f-mono); background: var(--surface); border: 1.5px solid var(--rule); border-radius: 9px; padding: 7px 10px; cursor: pointer; }
  .pick button[aria-pressed="true"] { background: var(--gold); border-color: var(--gold); color: var(--on-accent); }

  .cols { display: grid; grid-template-columns: minmax(0, 1fr); gap: 18px; align-items: start; }
  @media (min-width: 800px) { .cols { grid-template-columns: 400px minmax(0, 1fr); } }
  .notes { display: flex; flex-direction: column; gap: 10px; }
  .notes h2 { font: 700 11px var(--f-mono); letter-spacing: .14em; text-transform: uppercase; color: var(--ink); margin: 6px 0 0; }
  .notes ul { margin: 0; padding-left: 20px; display: flex; flex-direction: column; gap: 5px; }
  .notes b { color: var(--ink); font-weight: 600; }

  /* Telefonen: spillets skal med HUD, skærm og bundbar. */
  .phone { position: relative; width: 100%; max-width: 400px; height: 700px; margin: 0 auto; display: flex; flex-direction: column; background: var(--bg); border: 1.5px solid var(--rule); border-radius: 18px; overflow: hidden; }
  .hud { flex: none; background: var(--surface); border-bottom: 1.5px solid var(--ink); padding: 10px 16px; display: flex; align-items: center; gap: 14px; }
  .cur { display: inline-flex; align-items: center; gap: 6px; font: 700 14px var(--f-mono); color: var(--gold); }
  .cur.mark { color: var(--mark); }
  .cur b { color: var(--ink); }
  .view { flex: 1; overflow-y: auto; overscroll-behavior: contain; }
  .view :global(.view-in) { padding: 14px 16px 24px; }
  .seg :global(button) { display: inline-flex; align-items: center; justify-content: center; gap: 6px; }
  .seg.small :global(button) { padding: 6px 8px; font-size: 11px; }
  .ph b { color: var(--ink); }
  .bar { flex: none; background: var(--surface); border-top: 1.5px solid var(--ink); padding: 8px 16px 10px; display: flex; justify-content: center; gap: 12px; }
  .navbtn { flex: 1; max-width: 170px; height: 52px; border-radius: 12px; border: 1.5px solid var(--ink); display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px; font: 600 11px var(--f-mono); letter-spacing: .04em; }
  .navbtn.on { background: var(--ink); color: var(--surface); }
  .toast-box { position: absolute; left: 0; right: 0; bottom: 84px; z-index: 30; display: flex; justify-content: center; padding: 0 16px; pointer-events: none; }
  .toast { background: var(--ink); color: var(--surface); border-radius: 10px; padding: 9px 12px; font: 600 12px var(--f-mono); }

  .scrim { position: absolute; inset: 0; z-index: 20; display: flex; align-items: flex-end; background: rgba(17, 12, 32, .6); animation: fade .16s ease-out; }
  .sheet { width: 100%; max-height: 86%; overflow-y: auto; display: flex; flex-direction: column; gap: 10px; padding: 8px 16px 16px; background: var(--surface); border-top: 1.5px solid var(--ink); border-radius: 18px 18px 0 0; animation: rise .22s cubic-bezier(.2, .9, .3, 1); }
  @keyframes fade { from { opacity: 0; } }
  @keyframes rise { from { transform: translateY(60%); } }
  @media (prefers-reduced-motion: reduce) { .scrim, .sheet { animation: none; } }
  .grip { align-self: center; width: 40px; height: 4px; border-radius: 2px; background: var(--rule); }
  .s-head { display: flex; justify-content: space-between; align-items: center; gap: 10px; }
  .s-head b { font: 700 17px var(--f-mono); font-stretch: 112.5%; letter-spacing: .03em; }
</style>
