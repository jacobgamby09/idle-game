<script lang="ts">
  // Cards & Booster Packs (version 75, strammet op i version 76): skærmen, der afløser Gold-shoppen. Tre faner:
  //  - Packs: lageret af Booster Packs (siden version 84, Atlas): packs dropper, mens man spiller, og ligger her pr. slags, til man selv åbner dem.
  //    Open åbner packen på hele skærmen (cards/PackOpening.svelte). Før Atlas blev de købt for Gold (den udgave ligger stadig i koden).
  //  - Deck: kontoens deck med sine slots og de tre gemte decks, som bliver stående øverst, mens man scroller, og under dem de kort, man ejer.
  //    Et tryk på et kort sætter det i eller tager det ud, og et tryk på et slot (eller på kortets "i") åbner kortets ark.
  //  - Collection: de fire sæt med sættets bonus og alle kort, også dem, der mangler (som mørke silhuetter). Et tryk på et kort åbner dets ark.
  // Deck og Collection har de samme piller øverst, som viser ét sæt ad gangen, og kortene står i tre kolonner, så et helt sæt kan være på skærmen.
  // Et kort stiger aldrig af sig selv: når der er kopier nok, lyser UPGRADE under kortet, både i Deck og i Collection.
  // Siden version 82 står kortenes samlede bonusser også som tal: de aktive effekter fra det valgte deck lige under deckets slots,
  // de passive fra alle ejede kort som en linje øverst på Collection, og det hele i arket Total Card Bonuses (cards/BonusSheet.svelte),
  // som åbnes fra knappen Bonuses i hovedet og fra linjen på Collection.
  import {
    ATLAS, atlasNode, canOpenPack, packsStored, BOSSES, CARDS, CARD_LIST, CARD_SETS, PACKS, canBuyPack, canUpgradeCard, cardBreakdown, cardDef, cardLevel, cardsOwned, cardsReady, deck, fxList, deckLocked, deckSlots, fmt,
    packOpen, packPrice, setBonus, setDeckPreset, setOpen, setOwned, setTier, zdDef,
    type CardId, type CardSetDef, type PackId,
  } from '../core/index';
  import { CARD_ART, PACK_ART } from './art/cards';
  import CardView from './cards/CardView.svelte';
  import { PACK_NAME, openPack, toggleDeck, upgrade } from './cards/open';
  import Icon from './Icon.svelte';
  import { game, save, ui } from './game.svelte';
  import { CARD_COLOR, cardStatName, cardStatText, cardStatValue } from './labels';
  import { pulse } from './pulse';

  const TABS = [['packs', 'Packs'], ['deck', 'Deck'], ['collection', 'Collection']] as const;
  const ready = $derived(cardsReady(game));
  const owned = $derived(CARD_LIST.filter(d => cardLevel(game, d.id) > 0));
  const active = $derived(deck(game));
  const slots = $derived(deckSlots(game));
  const locked = $derived(deckLocked(game));
  const started = $derived(game.cards.packs.starter > 0);
  /** Packs i butikken: først kun Starter Pack, og derefter Standard og de fire sæts egne (dem, der ikke er åbne endnu, står med deres krav). */
  const shelf = $derived<PackId[]>(started ? PACKS.filter(p => p !== 'starter') : ['starter']);
  /** Det, der åbner et sæt (og dets pack). */
  // Atlas: Mining-sættet åbner med minen (The Deep Mine), ikke med en boss.
  const gate = (d: CardSetDef): string => ('dungeon' in d.opens ? zdDef(d.opens.dungeon).name : 'boss' in d.opens ? (ATLAS.on ? atlasNode('mine').name : BOSSES[d.opens.boss]!.name) : '');
  /** Atlas: lageret. Starter Pack står der kun, mens den venter, og derefter Standard og de fire sæts egne. */
  const stock = $derived(packsStored(game));
  const stockShelf = $derived<PackId[]>([...(game.cards.stock.starter > 0 ? ['starter' as PackId] : []), ...PACKS.filter(p => p !== 'starter')]);
  const setOf = (p: PackId): CardSetDef | undefined => CARD_SETS.find(d => d.id === p);
  const odds = (p: PackId): readonly number[] => (p === 'standard' ? CARDS.odds.standard : CARDS.odds.focused);
  const pct = (v: number): string => `${+(v * 100).toFixed(1)}%`;
  /** Rare eller bedre er sikret i den næste pack (pity). */
  const pity = $derived(started && game.cards.dry >= CARDS.pity);

  /** Sættene, der er åbne, og det, pillerne viser lige nu ('all' er dem alle). Pillerne er fælles for Deck og Collection. */
  const openSets = $derived(CARD_SETS.filter(d => setOpen(game, d.id)));
  const sel = $derived(ui.cards.set !== 'all' && openSets.some(d => d.id === ui.cards.set) ? ui.cards.set : 'all');
  const inSet = (d: { set: string }): boolean => sel === 'all' || d.set === sel;
  const setSize = (set: CardSetDef): number => CARD_LIST.filter(d => d.set === set.id).length;
  const readyIn = (set: CardSetDef): number => ready.filter(id => cardDef(id).set === set.id).length;

  let slotsEl: HTMLElement | undefined = $state();
  /** Et tryk på et kort i Deck: sidder det i decket, tages det ud, og ellers sættes det i det første tomme slot. Er decket fuldt, ryster slottene. */
  function toggle(id: CardId) {
    if (toggleDeck(id) === 'full') pulse(slotsEl, 'full', [{ transform: 'translateX(-4px)' }, { transform: 'translateX(4px)' }, { transform: 'translateX(-2px)' }, { transform: 'none' }], { duration: 220 });
  }
  const info = (id: CardId) => { ui.card = id; };

  /** Kortenes bonusser lagt sammen pr. slags: de aktive fra det valgte deck og de passive fra alle kort, man ejer. */
  const sums = $derived(cardBreakdown(game));
  const activeSum = $derived(fxList(sums.active));
  const passiveSum = $derived(fxList(sums.passive));
  function preset(i: number) {
    if (setDeckPreset(game, i)) save();
  }
  // Atlas: deckets fjerde og femte slot åbner på deres egne Landmark-noder.
  const bossFor = (i: number): string => (ATLAS.on ? `Deck Slot ${i + 1}` : BOSSES[CARDS.deck.bosses[i - CARDS.deck.base] ?? 0]!.name);
  const deckSize = CARDS.deck.base + CARDS.deck.bosses.length;
  /** Hvor mange af sættets kort der står på mindst `lv`. */
  const atLevel = (set: CardSetDef, lv: number): number => CARD_LIST.filter(d => d.set === set.id && cardLevel(game, d.id) >= lv).length;
</script>

<!-- Pillerne, som viser ét sæt ad gangen i Deck og Collection: sættets navn, hvor mange af dets kort man ejer, og en prik, når et af dem kan opgraderes. -->
{#snippet pills()}
  {#if openSets.length > 1}
    <div class="pills" role="group" aria-label="Show set">
      <button type="button" aria-pressed={sel === 'all'} onclick={() => (ui.cards.set = 'all')}><b>All</b><small>{cardsOwned(game)}/{openSets.reduce((n, d) => n + setSize(d), 0)}</small></button>
      {#each openSets as set (set.id)}
        <button type="button" aria-pressed={sel === set.id} onclick={() => (ui.cards.set = set.id)}>
          <b>{set.name.split(' ')[0]}</b><small>{setOwned(game, set.id)}/{setSize(set)}</small>
          {#if readyIn(set) > 0}<i class="dot" aria-label="{readyIn(set)} ready to upgrade"></i>{/if}
        </button>
      {/each}
    </div>
  {/if}
{/snippet}

<div class="view-in">
  <div class="shead">
    <h1>Cards</h1>
    <span class="hr"><span class="sub">{cardsOwned(game)}/{CARD_LIST.length} cards</span><button type="button" class="btn sm bon" onclick={() => (ui.cardBonuses = true)}>Bonuses</button></span>
  </div>

  <div class="seg tabs" role="group" aria-label="Cards">
    {#each TABS as [id, title] (id)}
      <button type="button" aria-pressed={ui.cards.tab === id} onclick={() => (ui.cards.tab = id)}>
        {title}{#if id === 'collection' && ready.length > 0}<span class="n" aria-label="{ready.length} ready to upgrade">{ready.length}</span>{/if}
      </button>
    {/each}
  </div>

  {#if ui.cards.tab === 'packs' && ATLAS.on}
    <!-- Lageret: uåbnede packs pr. slags. Starter Pack åbnes først. En slags uden packs står dæmpet, og et sæt, der ikke er åbent, med sit krav. -->
    <div class="stock"><b>{stock}</b> unopened<span>{game.cards.found} found</span></div>
    {#if pity}<div class="pity"><i></i>Next pack holds a Rare or better</div>{/if}
    {#each stockShelf as p (p)}
      {@const set = setOf(p)}
      {@const n = game.cards.stock[p]}
      {@const can = canOpenPack(game, p)}
      {#if !set || setOpen(game, set.id)}
        <section class="card soft pack" class:can class:none={n === 0}>
          <span class="pwrap"><img class="pimg" src={PACK_ART[p]} alt="" />{#if n > 0}<i class="cnt" aria-label="{n} in storage">×{n}</i>{/if}</span>
          <div class="pbody">
            <b>{PACK_NAME[p]}</b>
            {#if p === 'starter'}
              <span class="what">{CARDS.starter.cards.map(id => cardDef(id).name).join(' · ')}</span>
            {:else}
              <span class="what">{CARDS.size} cards · {set ? `${set.name} only` : 'all open sets'}</span>
              <span class="odds" aria-label="Odds per card">
                {#each odds(p) as o, i (i)}<span style:color={CARD_COLOR[i]}>{pct(o)}</span>{/each}
              </span>
            {/if}
          </div>
          <button type="button" class="btn sm buy open" class:primary={can} disabled={!can} aria-label="Open {PACK_NAME[p]}" onclick={() => openPack(p)}>Open</button>
        </section>
      {:else}
        <section class="card dashed pack shut">
          <img class="pimg" src={PACK_ART[p]} alt="" />
          <div class="pbody"><b>{PACK_NAME[p]}</b><span class="what"><Icon name="lock" size={12} /> {gate(set)}</span></div>
        </section>
      {/if}
    {/each}
  {:else if ui.cards.tab === 'packs'}
    {#if pity}<div class="pity"><i></i>Next pack holds a Rare or better</div>{/if}
    {#each shelf as p (p)}
      {@const set = setOf(p)}
      {@const open = packOpen(game, p)}
      {@const can = canBuyPack(game, p)}
      {#if open}
        <section class="card soft pack" class:can>
          <img class="pimg" src={PACK_ART[p]} alt="" />
          <div class="pbody">
            <b>{PACK_NAME[p]}</b>
            {#if p === 'starter'}
              <span class="what">{CARDS.starter.cards.map(id => cardDef(id).name).join(' · ')}</span>
            {:else}
              <span class="what">{CARDS.size} cards · {set ? `${set.name} only` : 'all open sets'}</span>
              <span class="odds" aria-label="Odds per card">
                {#each odds(p) as o, i (i)}<span style:color={CARD_COLOR[i]}>{pct(o)}</span>{/each}
              </span>
            {/if}
          </div>
          <button type="button" class="btn sm buy" class:primary={can} disabled={!can} aria-label="Buy {PACK_NAME[p]} for {fmt(packPrice(game, p))} Gold" onclick={() => openPack(p)}>
            <Icon name="coin" size={14} />{fmt(packPrice(game, p))}
          </button>
        </section>
      {:else if set}
        <section class="card dashed pack shut">
          <img class="pimg" src={PACK_ART[p]} alt="" />
          <div class="pbody"><b>{PACK_NAME[p]}</b><span class="what"><Icon name="lock" size={12} /> {gate(set)}</span></div>
        </section>
      {/if}
    {/each}
  {:else if ui.cards.tab === 'deck'}
    <!-- Decket bliver stående øverst, mens kortene under det scroller. -->
    <div class="dock">
      <div class="seg presets" role="group" aria-label="Saved decks">
        {#each game.cards.presets as _, i (i)}
          <button type="button" aria-pressed={game.cards.preset === i} disabled={locked} onclick={() => preset(i)}>Deck {i + 1}</button>
        {/each}
      </div>
      <div class="slots" bind:this={slotsEl}>
        {#each { length: deckSize } as _, i (i)}
          {@const id = i < slots ? game.cards.presets[game.cards.preset]![i] ?? null : null}
          {#if i >= slots}
            <div class="slot shut"><Icon name="lock" size={14} /><small>{bossFor(i)}</small></div>
          {:else if id && active.includes(id)}
            <div class="slot full">
              <CardView {id} level={cardLevel(game, id)} bare onpick={() => info(id)} label="{cardDef(id).name}: details" />
              <small style:color={CARD_COLOR[cardDef(id).rarity]}>{cardDef(id).name}</small>
            </div>
          {:else}
            <div class="slot empty" aria-label="Empty slot"><span>{i + 1}</span></div>
          {/if}
        {/each}
      </div>
      <!-- Deckets aktive effekter lagt sammen: de skifter med det samme, når et kort sættes i eller tages ud, eller et andet deck vælges. -->
      {#if activeSum.length}
        <ul class="acts" aria-label="Active effects of this deck">
          {#each activeSum as f (f.stat)}<li><svg viewBox="0 0 10 14" aria-hidden="true"><path d="M6.4 0 0 8h4l-1 6 7-8.6H5.8z"/></svg>{cardStatText(f.stat, f.value)}</li>{/each}
        </ul>
      {:else}
        <p class="noact">No active cards</p>
      {/if}
      {#if locked}<p class="sub">A boss fight is on. The deck is locked until it ends.</p>{/if}
    </div>
    {#if owned.length === 0}
      <button type="button" class="ph" onclick={() => (ui.cards.tab = 'packs')}>No cards yet · open a pack</button>
    {:else}
      {@render pills()}
      <div class="grid">
        {#each owned.filter(inSet) as d (d.id)}
          <CardView id={d.id} level={cardLevel(game, d.id)} copies={game.cards.copies[d.id]} inDeck={active.includes(d.id)} mini foot ready={canUpgradeCard(game, d.id)}
            onpick={locked ? undefined : () => toggle(d.id)} oninfo={() => info(d.id)} onupgrade={() => upgrade(d.id)}
            label={active.includes(d.id) ? `Take ${d.name} out of the deck` : `Put ${d.name} in the deck`} />
        {:else}
          <div class="ph none">No cards from this set yet</div>
        {/each}
      </div>
    {/if}
  {:else}
    <!-- De passive effekter fra alle ejede kort, lagt sammen, på højst to linjer. Et tryk åbner arket med det hele. -->
    {#if passiveSum.length}
      <button type="button" class="psum" onclick={() => (ui.cardBonuses = true)} aria-label="Collection passives: {passiveSum.map(f => cardStatText(f.stat, f.value)).join(', ')}. Open all card bonuses">
        <span class="pl">Passives</span>
        <span class="pt">{passiveSum.map(f => cardStatText(f.stat, f.value)).join(' · ')}</span>
        <span class="pc" aria-hidden="true">›</span>
      </button>
    {/if}
    {@render pills()}
    {#each CARD_SETS as set (set.id)}
      {#if setOpen(game, set.id)}
        {#if sel === 'all' || sel === set.id}
          {@const have = setOwned(game, set.id)}
          {@const tier = setTier(game, set.id)}
          {@const n = setSize(set)}
          <section class="set" class:on={tier > 0}>
            <!-- Sættets bonus: til højre står det, den giver lige nu (lysende), eller kun hvad den handler om (dæmpet), til sættet er samlet.
                 Under den står de tre trin som bokse med det udregnede tal: eje alle seks, alle på Lv 3 og alle på Lv 5. -->
            <div class="sethead">
              <h2>{set.name}</h2>
              {#if tier > 0}
                <b class="sb on">{cardStatText(set.bonus.stat, setBonus(game, set.id))}</b>
              {:else}
                <span class="sb">Set Bonus · {cardStatName(set.bonus.stat)}</span>
              {/if}
            </div>
            <div class="steps">
              {#each CARDS.setLevels as lv, k (k)}
                {@const got = k === 0 ? have : atLevel(set, lv)}
                {@const done = tier > k}
                {@const open = tier === k}
                {@const what = k === 0 ? `Own ${n}/${n}` : `All Lv ${lv}`}
                {@const gives = cardStatValue(set.bonus.stat, set.bonus.value * CARDS.setTiers[k]!)}
                <div class="step" class:done class:open class:now={tier === k + 1} role="img"
                  aria-label="{what}: {gives} {cardStatName(set.bonus.stat)}. {done ? 'Reached' : open ? `${got} of ${n}` : 'Locked'}">
                  <span class="st"><span>{what}</span><i>{done ? '✓' : open ? `${got}/${n}` : ''}</i></span>
                  <b>{gives}</b>
                  <span class="sbar"><i style:width="{done ? 100 : open ? (got / n) * 100 : 0}%"></i></span>
                </div>
              {/each}
            </div>
            <div class="grid">
              {#each CARD_LIST.filter(d => d.set === set.id) as d (d.id)}
                <CardView id={d.id} level={cardLevel(game, d.id)} copies={game.cards.copies[d.id]} inDeck={active.includes(d.id)} mini foot ready={canUpgradeCard(game, d.id)}
                  onpick={() => info(d.id)} onupgrade={() => upgrade(d.id)} label="{d.name}: details" />
              {/each}
            </div>
          </section>
        {/if}
      {:else if sel === 'all'}
        <section class="card dashed setshut">
          <img src={CARD_ART[CARD_LIST.find(d => d.set === set.id)!.id]} alt="" />
          <b>{set.name}</b>
          <span><Icon name="lock" size={12} /> {gate(set)}</span>
        </section>
      {/if}
    {/each}
  {/if}
</div>

<style>
  .tabs button { padding: 8px 4px; white-space: nowrap; font-size: 11.5px; }
  .n { margin-left: 5px; display: inline-block; min-width: 18px; height: 18px; padding: 0 5px; border-radius: 999px; background: var(--gold); color: #181330; font: 700 10px/18px var(--f-mono); text-align: center; vertical-align: 1px; }
  .hr { display: inline-flex; align-items: center; gap: 10px; }
  .bon { border-color: var(--rule); font: 700 11px var(--f-mono); letter-spacing: .04em; padding: 5px 10px; }

  /* Deckets aktive effekter: en flad række med lyn, uden rammer. */
  .acts { list-style: none; margin: 0; padding: 0; display: flex; flex-wrap: wrap; gap: 3px 11px; }
  .acts li { display: inline-flex; align-items: center; gap: 4px; font: 700 11.5px var(--f-ui); color: var(--hero); white-space: nowrap; font-variant-numeric: tabular-nums; }
  .acts svg { width: 7px; height: 10px; fill: var(--gold); flex: none; }
  .noact { margin: 0; font: 600 11px var(--f-mono); color: var(--muted); }

  /* De passive effekter øverst på Collection: en rolig linje på højst to linjer, som åbner arket. */
  .psum { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; align-items: center; gap: 10px; width: 100%; padding: 5px 10px; border: 1px solid var(--rule); border-radius: 10px; background: transparent; color: var(--ink); text-align: left; cursor: pointer; }
  .pl { font: 700 9px var(--f-mono); letter-spacing: .12em; text-transform: uppercase; color: var(--muted); }
  .pt { font: 600 11.5px/1.3 var(--f-ui); color: #d9d2f5; display: -webkit-box; -webkit-line-clamp: 2; line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
  .pc { font: 400 17px/1 var(--f-mono); color: var(--muted); }

  /* Tre kolonner: et helt sæt på seks kort er to rækker. */
  .grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px 8px; }
  .ph.none { grid-column: 1 / -1; padding: 22px 16px; }

  /* Sæt-pillerne */
  .pills { display: flex; gap: 6px; }
  .pills button { position: relative; flex: 1 1 0; min-width: 0; display: flex; flex-direction: column; align-items: center; gap: 1px; padding: 5px 2px 4px; border: 1px solid var(--rule); border-radius: 9px; background: transparent; color: var(--muted); cursor: pointer; }
  .pills b { font: 700 10.5px var(--f-mono); letter-spacing: .02em; color: var(--ink); white-space: nowrap; }
  .pills small { font: 600 9.5px var(--f-mono); font-variant-numeric: tabular-nums; }
  .pills button[aria-pressed='true'] { background: var(--ink); border-color: var(--ink); color: var(--surface); }
  .pills button[aria-pressed='true'] b { color: var(--surface); }
  .dot { position: absolute; right: -2px; top: -3px; width: 8px; height: 8px; border-radius: 50%; background: var(--gold); box-shadow: 0 0 5px var(--gold); }

  /* Packs */
  .pity { display: flex; align-items: center; gap: 8px; font: 600 11px var(--f-mono); color: var(--r2); border: 1px solid currentColor; border-radius: 9px; padding: 7px 10px; }
  .pity i { width: 8px; height: 8px; border-radius: 2px; background: currentColor; rotate: 45deg; }
  .pack { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; gap: 12px; align-items: center; padding: 10px 12px; }
  .pack.can { border: 1.5px solid var(--gold); }
  .pimg { width: 52px; height: auto; image-rendering: pixelated; }
  .pbody { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
  .pbody b { font: 700 13px var(--f-mono); }
  .what { font-size: 12px; color: var(--muted); display: inline-flex; align-items: center; gap: 4px; flex-wrap: wrap; }
  .odds { display: flex; gap: 9px; font: 700 11px var(--f-mono); font-variant-numeric: tabular-nums; flex-wrap: wrap; }
  .buy { display: inline-flex; align-items: center; gap: 5px; min-width: 76px; justify-content: center; font: 700 12px var(--f-mono); font-variant-numeric: tabular-nums; }
  .buy:not(.primary) { border-color: var(--rule); color: var(--muted); opacity: 1; }
  .buy.primary { background: var(--gold); border-color: var(--gold); color: #181330; }
  .shut .pimg { filter: grayscale(1) brightness(.6); opacity: .7; }
  /* Lageret (Atlas): antallet står på packen, og en slags uden packs er dæmpet. */
  .stock { display: flex; align-items: baseline; gap: 6px; font: 600 12px var(--f-mono); color: var(--muted); }
  .stock b { font: 700 18px var(--f-mono); color: var(--gold); font-variant-numeric: tabular-nums; }
  .stock span { margin-left: auto; font-variant-numeric: tabular-nums; }
  .pwrap { position: relative; display: block; }
  .cnt { position: absolute; right: -8px; bottom: -4px; min-width: 24px; padding: 2px 5px; border-radius: 999px; background: var(--gold); color: #181330; font: 700 11px/1.2 var(--f-mono); font-style: normal; text-align: center; font-variant-numeric: tabular-nums; border: 2px solid var(--surface); }
  .pack.none .pimg { filter: grayscale(.85) brightness(.7); opacity: .6; }
  .pack.none b { color: var(--muted); }
  .buy.open { min-width: 68px; }
  .shut b { color: var(--muted); }

  /* Deck */
  .dock { position: sticky; top: 0; z-index: 4; display: flex; flex-direction: column; gap: 8px; margin: -6px calc(-1 * var(--gutter-r)) 0 calc(-1 * var(--gutter-l)); padding: 6px var(--gutter-r) 8px var(--gutter-l); background: var(--bg); border-bottom: 1px solid var(--rule); }
  .presets button { padding: 6px 10px; }
  .presets button:disabled { opacity: .5; cursor: not-allowed; }
  .slots { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 6px; align-items: start; }
  .slot { display: flex; flex-direction: column; align-items: center; gap: 3px; min-width: 0; }
  .slot small { font: 600 8.5px/1.15 var(--f-mono); text-align: center; overflow-wrap: anywhere; min-height: 2.3em; }
  .slot.empty, .slot.shut { aspect-ratio: 215 / 320; justify-content: center; border: 1.5px dashed var(--rule); border-radius: 8px; color: var(--muted); }
  .slot.empty span { font: 700 14px var(--f-mono); opacity: .6; }
  .slot.shut { gap: 4px; padding: 0 2px; }
  .slot :global(.cv) { width: 100%; }
  button.ph { background: none; cursor: pointer; font-family: inherit; width: 100%; }

  /* Collection */
  .set { display: flex; flex-direction: column; gap: 5px; }
  .set + .set, .setshut + .set, .set + .setshut { margin-top: 8px; }
  .sethead { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; }
  .sethead h2 { margin: 0; color: var(--ink); white-space: nowrap; min-width: 0; overflow: hidden; text-overflow: ellipsis; }
  /* Til højre i sættets hoved: dæmpet, til sættet er samlet ("Set Bonus · Crit damage"), og derefter det, det giver, i mint. */
  .sb { flex: none; font: 600 10.5px var(--f-mono); color: var(--muted); white-space: nowrap; }
  .sb.on { font: 700 12.5px var(--f-mono); color: var(--hero); text-shadow: 0 0 10px color-mix(in srgb, var(--hero) 45%, transparent); }
  /* De tre trin: hvad der skal til, det udregnede tal, og en tynd bjælke i bunden. Et trin er nedtonet, til det forrige er nået. */
  .steps { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 6px; }
  .step { position: relative; display: flex; flex-direction: column; gap: 0; min-width: 0; padding: 3px 7px 6px; border: 1px solid var(--rule); border-radius: 8px; overflow: hidden; opacity: .5; }
  .step.open, .step.done { opacity: 1; }
  .st { display: flex; align-items: baseline; justify-content: space-between; gap: 4px; font: 700 8.5px var(--f-mono); letter-spacing: .06em; text-transform: uppercase; color: var(--muted); white-space: nowrap; }
  .st i { font: 700 9.5px var(--f-mono); font-style: normal; letter-spacing: 0; font-variant-numeric: tabular-nums; }
  .step b { font: 700 13px/1.1 var(--f-mono); color: var(--ink); font-variant-numeric: tabular-nums; }
  .sbar { position: absolute; left: 0; right: 0; bottom: 0; height: 3px; background: var(--rule); }
  .sbar i { display: block; height: 100%; background: var(--muted); }
  .step.done { border-color: color-mix(in srgb, var(--hero) 45%, var(--rule)); }
  .step.done .st, .step.done b { color: var(--hero); }
  .step.done .sbar i { background: var(--hero); }
  /* Det trin, der gælder lige nu, står stærkest. */
  .step.now { border-color: var(--hero); background: color-mix(in srgb, var(--hero) 9%, transparent); }
  .setshut { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; align-items: center; gap: 10px; padding: 10px 12px; }
  .setshut img { width: 30px; height: 30px; image-rendering: pixelated; filter: brightness(0); opacity: .45; border-radius: 4px; }
  .setshut b { font: 700 12px var(--f-mono); letter-spacing: .1em; text-transform: uppercase; }
  .setshut span { font: 600 11px var(--f-mono); display: inline-flex; align-items: center; gap: 4px; }
</style>
