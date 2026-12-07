// Cards & Booster Packs (Jacobs plan med Gemini 2. dec. 2026, se CARDS i data.ts og docs/gemini-brainstorm.md, afsnit 13).
// Gold-shoppen afløses af Booster Packs, en kortsamling og kontoens deck. Her ligger reglerne: packs (pris, odds og pity), kopier og manuel opgradering,
// decket med sine slots og gemte decks, sættenes bonus, og de samlede effekter (cardFx), som resten af kernen spørger på samme steder,
// som shoppen før gav sine tal (shop.ts, forge.ts, relics.ts, perks.ts og hero.ts).
// Kontakten er CARDS.on (setCards i runs.ts). Spillet har den slukket, til tallene er målt og godkendt.
import { atlasOpened, talentFx } from './atlas';
import type { GameEvent } from './combat';
import {
  ATLAS, BOSSES, CARDS, CARD_LIST, CARD_SETS, CARD_STATS, PACKS, RUNS, cardDef, cardSetDef, zdDef,
  type CardDef, type CardFx, type CardId, type CardSetId, type CardStat, type PackId, type PackSource, type ShopId,
} from './data';
import { zdOpenFor } from './relics';
import { rand } from './rng';
import { nextCardRev, type GameState } from './state';

/** Shoppens level af en upgrade, som reglerne ser det: 0, når kortene har afløst shoppen. */
export const shopLevel = (s: GameState, id: ShopId): number => (CARDS.on ? 0 : s.shop[id] ?? 0);

// ---------- hvad der er åbent ----------
/** Cards åbner, hvor shoppen åbnede: efter de første kills. Derefter bliver den ved med at være åben. */
// Atlas: Cards åbner på sin Landmark-node, som giver Starter Pack med.
export const cardsUnlocked = (s: GameState): boolean =>
  CARDS.on && (ATLAS.on ? atlasOpened(s, 'cards') > 0 : s.lifetime.kills >= RUNS.shopKills || s.cards.packs.starter > 0);
/** Om et sæt er åbent: Offense og Survival fra start, Fortune med Mossy Burrow og Mining, når Meadow Brute er faldet. Et sæt, man har kort fra, er åbent. */
export function setOpen(s: GameState, id: CardSetId): boolean {
  const o = cardSetDef(id).opens;
  if ('start' in o) return true;
  if ('dungeon' in o) return zdOpenFor(s, zdDef(o.dungeon)) || s.cards.packs[id] > 0;
  // Atlas: Mining-sættet åbner sammen med Mining (The Deep Mine), ikke med en boss.
  if (ATLAS.on) return s.mine.open || s.cards.packs[id] > 0;
  return !!s.defeated[BOSSES[o.boss]!.id] || s.cards.packs[id] > 0;
}
export const openSets = (s: GameState): CardSetId[] => CARD_SETS.filter(d => setOpen(s, d.id)).map(d => d.id);
/** Om en pack står i butikken: først kun starter-packen, og derefter Standard og de åbne sæts Focused Packs. */
export function packOpen(s: GameState, pack: PackId): boolean {
  if (!cardsUnlocked(s)) return false;
  if (pack === 'starter') return s.cards.packs.starter === 0;
  if (s.cards.packs.starter === 0) return false;
  return pack === 'standard' || setOpen(s, pack);
}
/** De packs, der kan købes lige nu (uden hensyn til Gold). */
export const packsOpen = (s: GameState): PackId[] => PACKS.filter(p => packOpen(s, p));

// ---------- packs ----------
/** Prissporet for en slags pack efter `n` køb: `growth` de første `soft` gange og `late` derefter. */
const track = (n: number): number => { const P = CARDS.price, soft = Math.min(n, P.soft); return P.standard * Math.pow(P.growth, soft) * Math.pow(P.late, n - soft); };
/**
 * Prisen for den næste pack af en slags. `bought` er, hvor mange af den slags der er købt, og `standard` hvor mange Standard Packs:
 * en Focused Pack koster CARDS.price.focus gange den aktuelle Standard-pris, og lidt mere for hver Focused Pack af samme sæt.
 */
export function packPriceAt(pack: PackId, bought: number, standard = bought): number {
  if (pack === 'starter') return CARDS.starter.cost;
  const P = CARDS.price;
  if (pack === 'standard') return Math.round(track(bought));
  return Math.round(P.tied ? track(standard) * P.focus * Math.pow(P.focusGrowth, bought) : track(bought) * P.focus);
}
export const packPrice = (s: GameState, pack: PackId): number => packPriceAt(pack, s.cards.packs[pack], s.cards.packs.standard);
// Atlas: packs købes ikke for Gold. De dropper og åbnes fra lageret (dropPack og openPack).
export const canBuyPack = (s: GameState, pack: PackId): boolean => !ATLAS.on && packOpen(s, pack) && s.gold.gte(packPrice(s, pack));
/** Antal slags packs, der er råd til lige nu. */
export const packsAffordable = (s: GameState): number => PACKS.filter(p => canBuyPack(s, p)).length;

/** Et kort fra en pack: om det er nyt, og kortets level og kopier bagefter. */
export interface Pull { id: CardId; rarity: number; isNew: boolean; level: number; copies: number }
export interface PackResult { pack: PackId; price: number; cards: Pull[]; /** Det sidste kort var sikret mindst Rare (pity). */ pity: boolean }

/** Ruller en rarity efter oddsene. `atLeastRare` er pity: Common kan ikke falde, og chancen for Epic og Legendary er den samme som ellers. */
function rollRarity(s: GameState, odds: readonly number[], atLeastRare: boolean): number {
  const r = rand(s);
  let acc = 0;
  for (let i = odds.length - 1; i >= 2; i--) {
    acc += odds[i]!;
    if (r < acc) return i;
  }
  return atLeastRare || r < acc + odds[1]! ? 1 : 0;
}
/** Lægger en kopi af et kort til: den første låser kortet op på Lv 1, og resten samles på kortet. */
export function giveCard(s: GameState, id: CardId, n = 1): Pull {
  const c = s.cards, d = cardDef(id), isNew = c.level[id] === 0;
  let left = n;
  if (isNew && left > 0) { c.level[id] = 1; left--; }
  c.copies[id] += left;
  c.got[id] += n;
  c.rev = nextCardRev();
  return { id, rarity: d.rarity, isNew, level: c.level[id], copies: c.copies[id] };
}
/**
 * Køber og åbner en pack. Starter-packen har tre faste kort. Ellers ruller hvert kort en rarity (Standard og Focused har hver sine odds)
 * og derefter et tilfældigt kort af den rarity fra packens pulje: alle åbne sæt for Standard, og kun sættets egne for en Focused Pack.
 * Kernen giver kortene med det samme, og resultatet er til åbningen på skærmen.
 */
export function buyPack(s: GameState, pack: PackId): PackResult | null {
  if (!canBuyPack(s, pack)) return null;
  const price = packPrice(s, pack);
  s.gold = s.gold.sub(price);
  return rollPack(s, pack, price);
}
/** Åbner en pack: tæller den, ruller dens tre kort og giver dem. Fælles for en købt pack og en pack fra lageret. */
function rollPack(s: GameState, pack: PackId, price: number): PackResult {
  const c = s.cards;
  c.packs[pack]++;
  if (pack === 'starter') return { pack, price, cards: CARDS.starter.cards.map(id => giveCard(s, id)), pity: false };
  const sets = pack === 'standard' ? openSets(s) : [pack], pool = CARD_LIST.filter(d => sets.includes(d.set));
  const odds = pack === 'standard' ? CARDS.odds.standard : CARDS.odds.focused, pity = c.dry >= CARDS.pity;
  const cards: Pull[] = [];
  for (let i = 0; i < CARDS.size; i++) {
    let rarity = rollRarity(s, odds, pity && i === CARDS.size - 1);
    let of = pool.filter(d => d.rarity === rarity);
    // En pulje uden kort af den rarity (kan ikke ske i World 1) falder et trin ned.
    while (!of.length && rarity > 0) { rarity--; of = pool.filter(d => d.rarity === rarity); }
    cards.push(giveCard(s, of[Math.floor(rand(s) * of.length)]!.id));
  }
  c.dry = cards.some(p => p.rarity > 0) ? 0 : c.dry + 1;
  return { pack, price, cards, pity };
}

// ---------- Atlas: packs som drops ----------
/** Packs på lager i alt (til mærket i menuen). */
export const packsStored = (s: GameState): number => PACKS.reduce((n, p) => n + s.cards.stock[p], 0);
/** Lægger en pack på lageret. */
export function stockPack(s: GameState, pack: PackId, n = 1): void {
  s.cards.stock[pack] += n;
  s.cards.found += n;
}
/** Chancen for, at en Booster Pack dropper fra en kilde lige nu. Talenter kan hæve den (statten `pack`), og en Landmark-node giver altid én. */
export const packChance = (s: GameState, from: PackSource): number => (from === 'landmark' ? 1 : ATLAS.packs[from] * (1 + cardFx(s).pack));
/**
 * Atlas: en Booster Pack kan droppe overalt. Chancen følger kilden (et 10/10 clear, et 20/20 clear, et run i en Dungeon, eller den første sejr på en
 * Landmark-node, som altid giver én). Packen er en Standard Pack eller, med ATLAS.packs.focused, en Focused Pack fra et tilfældigt åbent sæt.
 * Den lægges på lageret og åbnes af spilleren selv. Før Cards er åben, dropper kun Landmark-nodernes packs (de venter på lageret).
 */
export function dropPack(s: GameState, from: PackSource, ev?: GameEvent[], hero = '', share = 1): PackId | null {
  if (!ATLAS.on || (from !== 'landmark' && !cardsUnlocked(s))) return null;
  // `share` er runnets længde mod et fuldt run (en Notable med 10 mobs har halv chance pr. clear).
  if (from !== 'landmark' && !(rand(s) < packChance(s, from) * share)) return null;
  const sets = openSets(s);
  const pack: PackId = rand(s) < ATLAS.packs.focused && sets.length ? sets[Math.floor(rand(s) * sets.length)]! : 'standard';
  stockPack(s, pack);
  ev?.push({ t: 'pack', hero, pack, from });
  return pack;
}
/** Om en pack på lageret kan åbnes nu: Cards er åben, og Starter Pack åbnes først. */
export const canOpenPack = (s: GameState, pack: PackId): boolean =>
  ATLAS.on && cardsUnlocked(s) && s.cards.stock[pack] > 0 && (pack === 'starter' || s.cards.stock.starter === 0);
/** Åbner en pack fra lageret. Kernen giver kortene med det samme, og resultatet er til åbningen på skærmen. */
export function openPack(s: GameState, pack: PackId): PackResult | null {
  if (!canOpenPack(s, pack)) return null;
  s.cards.stock[pack]--;
  return rollPack(s, pack, 0);
}

// ---------- kopier og opgradering ----------
export const cardLevel = (s: GameState, id: CardId): number => s.cards.level[id] ?? 0;
export const cardOwned = (s: GameState, id: CardId): boolean => cardLevel(s, id) > 0;
/** Kopier, der skal ligge på kortet for at nå det næste level fra `level`. Uendeligt på loftet. */
export const cardNeed = (level: number): number => (level >= 1 && level < CARDS.maxLevel ? CARDS.dupes[level - 1] ?? Infinity : Infinity);
export const canUpgradeCard = (s: GameState, id: CardId): boolean => cardsUnlocked(s) && cardOwned(s, id) && s.cards.copies[id] >= cardNeed(cardLevel(s, id));
/** Opgraderer et kort ét level for de kopier, der ligger på det. Kort stiger aldrig af sig selv: spilleren trykker selv. */
export function upgradeCard(s: GameState, id: CardId): boolean {
  if (!canUpgradeCard(s, id)) return false;
  const c = s.cards;
  c.copies[id] -= cardNeed(c.level[id]);
  c.level[id]++;
  c.rev = nextCardRev();
  return true;
}
/** De kort, der er klar til at blive opgraderet (til mærket i menuen og knappen på kortet). */
export const cardsReady = (s: GameState): CardId[] => CARD_LIST.filter(d => canUpgradeCard(s, d.id)).map(d => d.id);
/** Hvor mange af puljens kort der er fundet. */
export const cardsOwned = (s: GameState): number => CARD_LIST.filter(d => cardOwned(s, d.id)).length;

// ---------- decket ----------
/** Slots i kontoens deck: tre fra start og ét mere for hver af de bosser, der åbner et (Meadow Brute og Elder Treant). */
// Atlas: slottene kommer fra Landmark-noderne Deck Slot 4 og Deck Slot 5.
export const deckSlots = (s: GameState): number =>
  CARDS.deck.base + (ATLAS.on ? Math.min(CARDS.deck.bosses.length, atlasOpened(s, 'deck')) : CARDS.deck.bosses.filter(i => !!s.defeated[BOSSES[i]!.id]).length);
/** Det valgte decks slots, også de tomme og dem, der ikke er åbne endnu. */
const slotsOf = (s: GameState, preset = s.cards.preset): (CardId | null)[] => s.cards.presets[preset]!;
/** De kort, hvis aktive effekt virker lige nu: dem i det valgte decks åbne slots. */
export function deck(s: GameState, preset = s.cards.preset): CardId[] {
  const out: CardId[] = [], slots = slotsOf(s, preset), n = deckSlots(s);
  for (let i = 0; i < n; i++) { const id = slots[i]; if (id && cardOwned(s, id) && !out.includes(id)) out.push(id); }
  return out;
}
export const cardActive = (s: GameState, id: CardId): boolean => CARDS.on && deck(s).includes(id);
/** Decket kan ikke ændres, mens en helt er midt i et forsøg mod en boss eller en Mine Boss: så kan Boss Slayer ikke sættes i midt i kampen. */
export const deckLocked = (s: GameState): boolean => s.heroes.some(h => h.fight.mode === 'boss' || (h.fight.mode === 'mine' && !!h.fight.boss));
/**
 * Sætter et kort i decket: i det slot, der peges på, ellers i det første tomme, åbne slot. Sidder kortet i et andet slot, bytter de to plads.
 * `preset` er det deck, der ændres (det valgte, når intet er sagt). Returnerer false, når decket er låst, kortet ikke ejes, eller der ikke er plads.
 */
export function equipCard(s: GameState, id: CardId, slot?: number, preset = s.cards.preset): boolean {
  if (!cardsUnlocked(s) || !cardOwned(s, id) || !s.cards.presets[preset]) return false;
  if (preset === s.cards.preset && deckLocked(s)) return false;
  const slots = slotsOf(s, preset), n = deckSlots(s), had = slots.indexOf(id);
  const at = slot ?? (had >= 0 && had < n ? had : slots.findIndex((x, i) => i < n && !x));
  if (at < 0 || at >= n) return false;
  if (had === at) return true;
  if (had >= 0) slots[had] = slots[at] ?? null;
  slots[at] = id;
  s.cards.rev = nextCardRev();
  return true;
}
/** Tager et kort ud af decket. */
export function unequipCard(s: GameState, id: CardId, preset = s.cards.preset): boolean {
  if (preset === s.cards.preset && deckLocked(s)) return false;
  const slots = s.cards.presets[preset], at = slots ? slots.indexOf(id) : -1;
  if (!slots || at < 0) return false;
  slots[at] = null;
  s.cards.rev = nextCardRev();
  return true;
}
/** Skifter til et af de gemte decks (fx Push, Boss og Mining). */
export function setDeckPreset(s: GameState, preset: number): boolean {
  if (!s.cards.presets[preset] || deckLocked(s)) return false;
  if (preset === s.cards.preset) return true;
  s.cards.preset = preset;
  s.cards.rev = nextCardRev();
  return true;
}
/** Sætter hele det valgte deck på én gang (til simulatorens bot og test): de første kort, der er plads til, i rækkefølge. */
export function setDeck(s: GameState, ids: readonly CardId[], preset = s.cards.preset): boolean {
  if (!s.cards.presets[preset] || (preset === s.cards.preset && deckLocked(s))) return false;
  const slots = slotsOf(s, preset), n = deckSlots(s), list = [...new Set(ids)].filter(id => cardOwned(s, id)).slice(0, n);
  for (let i = 0; i < slots.length; i++) slots[i] = list[i] ?? null;
  s.cards.rev = nextCardRev();
  return true;
}

// ---------- sæt ----------
/** Hvor langt et sæt er: 0 er ikke samlet, 1 er alle seks ejet, 2 er alle på Lv 3 og 3 er alle på Lv 5. */
export function setTier(s: GameState, id: CardSetId): number {
  const low = Math.min(...CARD_LIST.filter(d => d.set === id).map(d => cardLevel(s, d.id)));
  return CARDS.setLevels.filter(lv => low >= lv).length;
}
/** Sættets bonus lige nu (0, til alle seks kort ejes). */
export function setBonus(s: GameState, id: CardSetId): number {
  const t = setTier(s, id);
  return t > 0 ? cardSetDef(id).bonus.value * CARDS.setTiers[t - 1]! : 0;
}
/** Hvor mange af sættets kort der ejes. */
export const setOwned = (s: GameState, id: CardSetId): number => CARD_LIST.filter(d => d.set === id && cardOwned(s, d.id)).length;

// ---------- effekterne ----------
/** Det, en effekt giver på et level. */
export const fxValue = (f: CardFx, level: number): number => (level > 0 ? f.base + f.per * (level - 1) : 0);
/** Kortets passive og aktive effekter på et level, til visning. */
export const cardEffects = (d: CardDef, level: number): { passive: { stat: CardStat; value: number }[]; active: { stat: CardStat; value: number }[] } => ({
  passive: d.passive.map(f => ({ stat: f.stat, value: fxValue(f, level) })),
  active: d.active.map(f => ({ stat: f.stat, value: fxValue(f, level) })),
});

export type CardTotals = Record<CardStat, number>;
const ZERO: CardTotals = Object.freeze(Object.fromEntries(CARD_STATS.map(k => [k, 0]))) as CardTotals;
const cache = new WeakMap<GameState, { key: string; fx: CardTotals }>();
/**
 * De samlede effekter fra alle kort: de passive fra alle kort, der ejes, de aktive fra kortene i decket, og sættenes bonus.
 * Alt lægges sammen pr. slags. Uden kontakten er alt 0. Resultatet huskes, til noget ændres (CardState.rev eller antal åbne slots).
 */
export function cardFx(s: GameState): CardTotals {
  if (!CARDS.on) return ZERO;
  const c = s.cards, key = c.rev + ':' + deckSlots(s) + ':' + s.atlas.rev;
  const hit = cache.get(s);
  if (hit && hit.key === key) return hit.fx;
  const fx = { ...ZERO }, active = deck(s);
  for (const d of CARD_LIST) {
    const lv = c.level[d.id] ?? 0;
    if (lv <= 0) continue;
    for (const f of d.passive) fx[f.stat] += fxValue(f, lv);
    if (active.includes(d.id)) for (const f of d.active) fx[f.stat] += fxValue(f, lv);
  }
  for (const set of CARD_SETS) fx[set.bonus.stat] += setBonus(s, set.id);
  // Atlas: de erobrede noders talenter lægges ind samme sted som kortenes effekter, så resten af kernen kun spørger ét sted.
  if (ATLAS.on) { const tf = talentFx(s); for (const k of CARD_STATS) fx[k] += tf[k]; }
  // Lofter: Fast Track starter højst på CARDS.cap.fast, og Forge Craft tager højst CARDS.cap.forge af prisen.
  fx.fast = Math.min(CARDS.cap.fast, fx.fast);
  fx.forgeOre = Math.min(CARDS.cap.forge, fx.forgeOre);
  fx.forgeGold = Math.min(CARDS.cap.forge, fx.forgeGold);
  fx.polish = Math.min(CARDS.cap.polish, fx.polish);
  fx.gemFloor = Math.min(CARDS.cap.gemFloor, fx.gemFloor);
  cache.set(s, { key, fx });
  return fx;
}
/**
 * Kortenes effekter delt op til visning (Bonuses-arket og linjen under deckets slots): de passive fra alle kort, der ejes, de aktive fra
 * kortene i et deck (det valgte, eller et af de gemte), og sættenes bonus. Hver del er lagt sammen pr. slags, før lofterne i cardFx.
 */
export function cardBreakdown(s: GameState, preset = s.cards.preset): { passive: CardTotals; active: CardTotals; sets: { id: CardSetId; stat: CardStat; value: number; tier: number }[] } {
  const passive = { ...ZERO }, active = { ...ZERO };
  if (!CARDS.on) return { passive, active, sets: [] };
  const inDeck = deck(s, preset);
  for (const d of CARD_LIST) {
    const lv = s.cards.level[d.id] ?? 0;
    if (lv <= 0) continue;
    for (const f of d.passive) passive[f.stat] += fxValue(f, lv);
    if (inDeck.includes(d.id)) for (const f of d.active) active[f.stat] += fxValue(f, lv);
  }
  const sets = CARD_SETS.map(d => ({ id: d.id, stat: d.bonus.stat, value: setBonus(s, d.id), tier: setTier(s, d.id) })).filter(x => x.value > 0);
  return { passive, active, sets };
}
/** En sum som en liste i kortenes faste rækkefølge, uden det, der er 0. */
export const fxList = (t: CardTotals): { stat: CardStat; value: number }[] => CARD_STATS.filter(k => t[k] !== 0).map(k => ({ stat: k, value: t[k] }));

/** Skal kaldes, når kortenes tilstand er ændret uden om reglerne her (test og udviklerdøren), så effekterne regnes om. */
export const touchCards = (s: GameState): void => { s.cards.rev = nextCardRev(); };
