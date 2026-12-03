<script lang="ts">
  // Cards & Booster Packs (version 75): skærmen, der afløser Gold-shoppen. Tre faner:
  //  - Packs: de Booster Packs, der kan købes for Gold (det første køb er Starter Pack). Et køb åbner packen på hele skærmen (cards/PackOpening.svelte).
  //  - Deck: kontoens deck med sine slots og de tre gemte decks, og under dem de kort, man ejer. Et tryk sætter et kort i eller tager det ud.
  //  - Collection: de fire sæt med sættets bonus og alle kort, også dem, der mangler (som mørke silhuetter).
  // Et kort stiger aldrig af sig selv: når der er kopier nok, lyser UPGRADE på kortet, både i Deck og i Collection.
  import {
    BOSSES, CARDS, CARD_LIST, CARD_SETS, PACKS, canBuyPack, canUpgradeCard, cardDef, cardLevel, cardsOwned, cardsReady, deck, deckLocked, deckSlots, equipCard, fmt,
    packOpen, packPrice, setBonus, setDeckPreset, setOpen, setOwned, setTier, unequipCard, upgradeCard, zdDef,
    type CardId, type CardSetDef, type PackId,
  } from '../core/index';
  import { CARD_ART, PACK_ART } from './art/cards';
  import CardView from './cards/CardView.svelte';
  import { PACK_NAME, openPack } from './cards/open';
  import Icon from './Icon.svelte';
  import { game, save, ui } from './game.svelte';
  import { CARD_COLOR, cardStatText } from './labels';
  import { pulse } from './pulse';
  import { toast } from './toasts.svelte';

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
  const gate = (d: CardSetDef): string => ('dungeon' in d.opens ? zdDef(d.opens.dungeon).name : 'boss' in d.opens ? BOSSES[d.opens.boss]!.name : '');
  const setOf = (p: PackId): CardSetDef | undefined => CARD_SETS.find(d => d.id === p);
  const odds = (p: PackId): readonly number[] => (p === 'standard' ? CARDS.odds.standard : CARDS.odds.focused);
  const pct = (v: number): string => `${+(v * 100).toFixed(1)}%`;
  /** Rare eller bedre er sikret i den næste pack (pity). */
  const pity = $derived(started && game.cards.dry >= CARDS.pity);

  let slotsEl: HTMLElement | undefined = $state();
  /** Et tryk på et kort i Deck: sidder det i decket, tages det ud, og ellers sættes det i det første tomme slot. Er decket fuldt, ryster slottene. */
  function toggle(id: CardId) {
    if (locked) return;
    if (active.includes(id)) unequipCard(game, id);
    else if (!equipCard(game, id)) {
      pulse(slotsEl, 'full', [{ transform: 'translateX(-4px)' }, { transform: 'translateX(4px)' }, { transform: 'translateX(-2px)' }, { transform: 'none' }], { duration: 220 });
      return;
    }
    save();
  }
  function upgrade(id: CardId) {
    if (!upgradeCard(game, id)) return;
    save();
    toast(`<b>${cardDef(id).name}</b> · Lv ${cardLevel(game, id)}`, 2600);
  }
  function preset(i: number) {
    if (setDeckPreset(game, i)) save();
  }
  const bossFor = (i: number): string => BOSSES[CARDS.deck.bosses[i - CARDS.deck.base] ?? 0]!.name;
  const deckSize = CARDS.deck.base + CARDS.deck.bosses.length;
  /** Hvor mange af sættets kort der står på mindst `lv`. */
  const atLevel = (set: CardSetDef, lv: number): number => CARD_LIST.filter(d => d.set === set.id && cardLevel(game, d.id) >= lv).length;
</script>

<div class="view-in">
  <div class="shead"><h1>Cards</h1><span class="sub">{cardsOwned(game)}/{CARD_LIST.length} cards</span></div>

  <div class="seg tabs" role="group" aria-label="Cards">
    {#each TABS as [id, title] (id)}
      <button type="button" aria-pressed={ui.cards.tab === id} onclick={() => (ui.cards.tab = id)}>
        {title}{#if id === 'collection' && ready.length > 0}<span class="n" aria-label="{ready.length} ready to upgrade">{ready.length}</span>{/if}
      </button>
    {/each}
  </div>

  {#if ui.cards.tab === 'packs'}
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
            <CardView {id} level={cardLevel(game, id)} mini onpick={() => toggle(id)} label="Take {cardDef(id).name} out of the deck" />
            <small style:color={CARD_COLOR[cardDef(id).rarity]}>{cardDef(id).name}</small>
          </div>
        {:else}
          <div class="slot empty" aria-label="Empty slot"><span>{i + 1}</span></div>
        {/if}
      {/each}
    </div>
    {#if locked}<p class="sub">A boss fight is on. The deck is locked until it ends.</p>{/if}
    {#if owned.length === 0}
      <button type="button" class="ph" onclick={() => (ui.cards.tab = 'packs')}>No cards yet · open a pack</button>
    {:else}
      <div class="grid">
        {#each owned as d (d.id)}
          <CardView id={d.id} level={cardLevel(game, d.id)} copies={game.cards.copies[d.id]} inDeck={active.includes(d.id)} foot ready={canUpgradeCard(game, d.id)}
            onpick={locked ? undefined : () => toggle(d.id)} onupgrade={() => upgrade(d.id)}
            label={active.includes(d.id) ? `Take ${d.name} out of the deck` : `Put ${d.name} in the deck`} />
        {/each}
      </div>
    {/if}
  {:else}
    {#each CARD_SETS as set (set.id)}
      {#if setOpen(game, set.id)}
        {@const have = setOwned(game, set.id)}
        {@const tier = setTier(game, set.id)}
        {@const n = CARD_LIST.filter(d => d.set === set.id).length}
        <section class="set" class:on={tier > 0}>
          <div class="sethead">
            <h2>{set.name}</h2>
            <span class="have">{have}/{n}</span>
          </div>
          <div class="bonus">
            <span class="bl">Set bonus</span>
            <b>{cardStatText(set.bonus.stat, tier > 0 ? setBonus(game, set.id) : set.bonus.value)}</b>
          </div>
          <div class="steps" role="img" aria-label="Set bonus progress">
            {#each CARDS.setLevels as lv, k (k)}
              {@const got = k === 0 ? have : atLevel(set, lv)}
              <div class="step" class:done={tier > k}>
                <span class="sbar"><i style:width="{(got / n) * 100}%"></i></span>
                <span class="sl">{k === 0 ? `${got}/${n} owned` : `Lv ${lv} · ×${CARDS.setTiers[k]}`}</span>
              </div>
            {/each}
          </div>
          <div class="grid">
            {#each CARD_LIST.filter(d => d.set === set.id) as d (d.id)}
              <CardView id={d.id} level={cardLevel(game, d.id)} copies={game.cards.copies[d.id]} inDeck={active.includes(d.id)} foot ready={canUpgradeCard(game, d.id)} onupgrade={() => upgrade(d.id)} />
            {/each}
          </div>
        </section>
      {:else}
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
  .grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px 10px; }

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
  .shut b { color: var(--muted); }

  /* Deck */
  .presets button:disabled { opacity: .5; cursor: not-allowed; }
  .slots { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 6px; align-items: start; }
  .slot { display: flex; flex-direction: column; align-items: center; gap: 3px; min-width: 0; }
  .slot small { font: 600 8.5px/1.15 var(--f-mono); text-align: center; overflow-wrap: anywhere; }
  .slot.empty, .slot.shut { aspect-ratio: 215 / 320; justify-content: center; border: 1.5px dashed var(--rule); border-radius: 8px; color: var(--muted); }
  .slot.empty span { font: 700 14px var(--f-mono); opacity: .6; }
  .slot.shut { gap: 4px; padding: 0 2px; }
  .slot :global(.cv) { width: 100%; }
  button.ph { background: none; cursor: pointer; font-family: inherit; width: 100%; }

  /* Collection */
  .set { display: flex; flex-direction: column; gap: 8px; padding-top: 4px; }
  .set + .set, .setshut + .set, .set + .setshut { margin-top: 8px; }
  .sethead { display: flex; align-items: baseline; justify-content: space-between; border-bottom: 1px solid var(--rule); padding-bottom: 6px; }
  .sethead h2 { margin: 0; color: var(--ink); }
  .have { font: 700 12px var(--f-mono); color: var(--muted); font-variant-numeric: tabular-nums; }
  .on .have { color: var(--hero); }
  .bonus { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; }
  .bl { font: 600 10px var(--f-mono); letter-spacing: .12em; text-transform: uppercase; color: var(--muted); }
  .bonus b { font: 700 13px var(--f-mono); color: var(--muted); }
  .on .bonus b { color: var(--hero); }
  .steps { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 6px; margin-bottom: 4px; }
  .step { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
  .sbar { height: 6px; background: var(--rule); border-radius: 3px; overflow: hidden; }
  .sbar i { display: block; height: 100%; background: var(--muted); }
  .step.done .sbar i { background: var(--hero); }
  .sl { font: 600 9.5px var(--f-mono); color: var(--muted); white-space: nowrap; }
  .step.done .sl { color: var(--hero); }
  .setshut { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; align-items: center; gap: 10px; padding: 10px 12px; }
  .setshut img { width: 30px; height: 30px; image-rendering: pixelated; filter: brightness(0); opacity: .45; border-radius: 4px; }
  .setshut b { font: 700 12px var(--f-mono); letter-spacing: .1em; text-transform: uppercase; }
  .setshut span { font: 600 11px var(--f-mono); display: inline-flex; align-items: center; gap: 4px; }
</style>
