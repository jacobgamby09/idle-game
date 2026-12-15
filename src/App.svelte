<script lang="ts">
  import { onMount, type Component } from 'svelte';
  import { ATLAS, abilitiesOf, type ZdId, atlasAffordable, atlasNode, nodeTalent, packsStored, CARDS, canBuyPack, cardsReady, cardsUnlocked, packPrice, RUNS, mobBefore, ABILITIES, RARITIES, abilitiesAffordable, abilitiesUnlocked, chestsStored, chestsUnlocked, slotWaiting, BOSSES, DUNGEON_UNLOCKS, SLOTS, ZONES, dungeonReady, dungeonRunner, unlockFloor, ascensionUnlocked, canAscend, PERKS, bountiesReady, bountiesUnlocked, bountyDone, perkOpen, perksAffordable, shopAffordable, shopUnlocked, bossDef, bossStatus, mergesReady, openSlots, fmt, mobDef, zoneDef, slotOpen, masteryDef, masteryUnlocked, mountDef, mountsUnlocked, KEYSTONES, RELICS, ZDUNGEONS, zdAnyOpen, zdDef, zdGateName, zdOpen, BURROW, DEPTHS, LOOP2, MINE_UPS, canBuyMineUp, canForge, gemDef, gemFloor, mineBossDef, mineBossStatus, mineOpen, shopMiningOpen, type GameEvent } from './core/index';
  import AbilitiesScreen from './ui/AbilitiesScreen.svelte';
  import AscensionScreen from './ui/AscensionScreen.svelte';
  import AtlasScreen from './ui/AtlasScreen.svelte';
  import AtlasBonusSheet from './ui/atlas/AtlasBonusSheet.svelte';
  import AtlasSheet from './ui/atlas/AtlasSheet.svelte';
  import AwaySheet from './ui/AwaySheet.svelte';
  import BountiesScreen from './ui/BountiesScreen.svelte';
  import ChestsScreen from './ui/ChestsScreen.svelte';
  import ShardSheet from './ui/chest/ShardSheet.svelte';
  import DelveRun from './ui/DelveRun.svelte';
  import DungeonRun from './ui/DungeonRun.svelte';
  import DungeonsScreen from './ui/DungeonsScreen.svelte';
  import DungeonScreen from './ui/DungeonScreen.svelte';
  import ForgeScreen from './ui/ForgeScreen.svelte';
  import RelicsScreen from './ui/RelicsScreen.svelte';
  import MiningScreen from './ui/MiningScreen.svelte';
  import Battle from './ui/battle/Battle.svelte';
  import { laneEvent, resetFx, stepFx } from './ui/battle/lane';
  import { signals } from './ui/battle/signals.svelte';
  import { resetStats, statsEvent } from './ui/battle/stats.svelte';
  import GearScreen from './ui/GearScreen.svelte';
  import HeroScreen from './ui/HeroScreen.svelte';
  import Icon from './ui/Icon.svelte';
  import Menu from './ui/Menu.svelte';
  import ZoneSheet from './ui/zones/ZoneSheet.svelte';
  import MountsScreen from './ui/MountsScreen.svelte';
  import Opening from './ui/Opening.svelte';
  import OptionsScreen from './ui/OptionsScreen.svelte';
  import CardsScreen from './ui/CardsScreen.svelte';
  import PackOpening from './ui/cards/PackOpening.svelte';
  import CardSheet from './ui/cards/CardSheet.svelte';
  import BonusSheet from './ui/cards/BonusSheet.svelte';
  import HintPop from './ui/HintPop.svelte';
  import { PACK_NAME, nextStocked, openPack, stocked } from './ui/cards/open';
  import ShopScreen from './ui/ShopScreen.svelte';
  import StatsScreen from './ui/StatsScreen.svelte';
  import UnlockCard from './ui/UnlockCard.svelte';
  import WikiScreen from './ui/WikiScreen.svelte';
  import { UNLOCKS, announce, announceEvent, unlocks } from './ui/unlocks.svelte';
  import ZonesScreen from './ui/ZonesScreen.svelte';
  import { hdHeroUrl } from './ui/art/hd';
  import { currentRing } from './ui/goal';
  import { preferences, togglePair } from './ui/preferences.svelte';
  import { away, freshScreen, game, go, onEvent, onFrame, onJump, startLoop, toggleMenu, ui } from './ui/game.svelte';
  import { bonusText, bountyGoto, cardStatText, gemLine, itemName, lineText, masteryBonusText, masteryTierName, relicLine, stoneLine, trophyName, zoneLabel } from './ui/labels';
  import MasteryScreen from './ui/mastery/MasteryScreen.svelte';
  import TrophyScreen from './ui/mastery/TrophyScreen.svelte';
  import { pulse } from './ui/pulse';
  import { TITLES, type Screen } from './ui/screens';
  import { toast, toasts } from './ui/toasts.svelte';

  // Kun den isolerede Stjerneatlas-prøve har en alternativ Cards-skærm med egne ark.
  let { Cards = CardsScreen }: { Cards?: Component } = $props();
  let view: HTMLElement | undefined = $state();

  // Beslutninger, der venter. Vises som mærker i menuen og en prik på menuknappen.
  // Samme tal som Merge all, også når én merge gør den næste klar.
  const merges = $derived(openSlots(game).reduce((n, sl) => n + mergesReady(game, sl.id), 0));
  // Atlas: en Landmark-node kan angribes længe før, helten kan slå den, så den giver intet mærke. Mærket på Atlas er de trin, der er råd til.
  const bossReady = $derived(
    !ATLAS.on && BOSSES.some(b => bossStatus(game, b.id) === 'ready') && !game.heroes.some(h => h.fight.mode === 'boss'),
  );
  const nodeBuys = $derived(ATLAS.on ? atlasAffordable(game) : 0);
  /** En helt står til at slå rekorden i Endless Dungeon. */
  const dungeonCall = $derived(game.dungeon.seen && dungeonReady(game));
  /** Systemerne åbnes af floors i dungeonen. Et låst felt i menuen viser sit floor. */
  const ascensionOpen = $derived(ascensionUnlocked(game));
  /** En helt står på sit loft for level og kan ascende. */
  const ascendReady = $derived(ascensionOpen && game.heroes.some(h => canAscend(h)));
  // I Core Loop 2.0 viser Mastery sig ved det første trofæ.
  const masteryOpen = $derived(LOOP2.on ? game.mastery.open : masteryUnlocked(game));
  // Cards & Booster Packs afløser shoppen: feltet åbner samme sted. Mærket viser kort, der er klar til en opgradering, eller at der er råd til Starter Pack.
  const shopOpen = $derived(!CARDS.on && shopUnlocked(game));
  const cardsOpen = $derived(cardsUnlocked(game));
  const cardsUp = $derived(cardsOpen ? cardsReady(game).length : 0);
  const starter = $derived(cardsOpen && canBuyPack(game, 'starter'));
  /** Atlas: Booster Packs, der ligger uåbnede på lageret. */
  const packs = $derived(ATLAS.on && cardsOpen ? packsStored(game) : 0);
  /** Mining og The Forge åbner med den første sejr i Mossy Burrow. Mærkerne viser en Mine Boss, der kan udfordres, og køb, der er råd til. */
  const miningOpen = $derived(mineOpen(game));
  const mineReady = $derived(miningOpen && DEPTHS.some(d => mineBossStatus(game, d.depth) === 'ready') && !game.heroes.some(h => h.fight.mode === 'mine' && h.fight.boss));
  const oreBuys = $derived(miningOpen ? MINE_UPS.filter(u => u.pay === 'ore' && canBuyMineUp(game, u.id)).length : 0);
  const forgeBuys = $derived(miningOpen ? SLOTS.filter(sl => canForge(game, sl.id)).length : 0);
  const buys = $derived(shopOpen ? shopAffordable(game) + (shopMiningOpen(game) ? MINE_UPS.filter(u => u.pay === 'gold' && canBuyMineUp(game, u.id)).length : 0) : 0);
  /** Mounts står som et låst felt, til det første er fanget i banen. */
  const mountsOpen = $derived(mountsUnlocked(game));
  /** Mærket på Bounties viser, hvor mange der er klar, ellers hvor mange perks der er råd til. */
  const bountiesOpen = $derived(bountiesUnlocked(game));
  const ready = $derived(bountiesOpen ? bountiesReady(game) : 0);
  const perks = $derived(bountiesOpen ? perksAffordable(game) : 0);
  /** Abilities: mærket viser, hvor mange der er råd til at løfte, eller at et slot står tomt. */
  const abilitiesOpen = $derived(abilitiesUnlocked(game));
  const scrollBuys = $derived(abilitiesOpen ? abilitiesAffordable(game) : 0);
  const slotFree = $derived(abilitiesOpen && game.heroes.some(h => slotWaiting(game, h)));
  /** Chests står som et låst felt, til den første kiste er fundet. Mærket viser, hvor mange kister der ligger på lageret. */
  const chestsOpen = $derived(chestsUnlocked(game));
  const stored = $derived(chestsOpen ? chestsStored(game) : 0);
  /** Dungeons står som et låst felt, til Meadow Brute er faldet. Mærket viser Keys, der venter. */
  const dungeonsOpen = $derived(zdAnyOpen(game));
  /** Keys står i HUD'en, når en Dungeon, der koster en Key, er åben (Mossy Burrow koster ingen). */
  const keysShown = $derived(game.zd.keys > 0 || ZDUNGEONS.some(d => !d.free && zdOpen(game, d.id)));
  /** Felter, der ikke findes i modellen: The Spire og Bounties i Core Loop 2.0, og Mining og The Forge uden den. */
  // 20-mobs runs: Ascension, Mounts og Chests er sat på pause og står ikke i menuen.
  const hidden: Screen[] = [ATLAS.on ? 'zones' : 'atlas', ...(RUNS.on ? ['dungeon', 'bounties', 'ascension', 'mounts', 'chests'] : LOOP2.on ? ['dungeon', 'bounties'] : ['mining', 'forge']) as Screen[], CARDS.on ? 'shop' : 'cards'];
  /** Det, der åbner Mossy Burrow (og dermed skærmen Dungeons): mobben før dens egen er klaret 20/20. */
  const burrowGate = `${mobBefore(BURROW.mob!)?.name ?? ''} ${RUNS.len}/${RUNS.len}`;
  const locked = $derived<Partial<Record<Screen, string>>>(ATLAS.on ? {
    // Atlas: systemerne åbner på deres Landmark-noder, og Mastery ved den første erobrede node.
    ...(abilitiesOpen ? {} : { abilities: atlasNode('burrow').name }),
    ...(miningOpen ? {} : { mining: atlasNode('mine').name, forge: atlasNode('mine').name }),
    ...(masteryOpen ? {} : { mastery: atlasNode(ATLAS.start).name }),
    ...(cardsOpen ? {} : { cards: atlasNode('cards').name }),
    ...(dungeonsOpen ? {} : { dungeons: atlasNode('burrow').name }),
  } : RUNS.on ? {
    ...(abilitiesOpen ? {} : { abilities: BURROW.name }),
    ...(miningOpen ? {} : { mining: BOSSES[0]!.name, forge: BOSSES[0]!.name }),
    ...(masteryOpen ? {} : { mastery: `${ZONES[0]!.mobs[0]!.name} ${RUNS.len}/${RUNS.len}` }),
    ...(shopOpen ? {} : { shop: `${RUNS.shopKills} kills` }),
    ...(cardsOpen ? {} : { cards: `${RUNS.shopKills} kills` }),
    ...(dungeonsOpen ? {} : { dungeons: burrowGate }),
  } : LOOP2.on ? {
    ...(abilitiesOpen ? {} : { abilities: BURROW.name }),
    ...(miningOpen ? {} : { mining: BURROW.name, forge: BURROW.name }),
    ...(ascensionOpen ? {} : { ascension: BOSSES[0]!.name }),
    ...(masteryOpen ? {} : { mastery: 'First trophy' }),
    ...(shopOpen ? {} : { shop: `${LOOP2.shopKills} kills` }),
    ...(chestsOpen ? {} : { chests: 'First chest' }),
    ...(dungeonsOpen ? {} : { dungeons: zdGateName(ZDUNGEONS[0]!.id) }),
    ...(mountsOpen ? {} : { mounts: 'Rare find' }),
  } : {
    ...(abilitiesOpen ? {} : { abilities: `Floor ${unlockFloor('abilities')}` }),
    ...(bountiesOpen ? {} : { bounties: `Floor ${unlockFloor('bounties')}` }),
    ...(ascensionOpen ? {} : { ascension: `Floor ${unlockFloor('ascension')}` }),
    ...(masteryOpen ? {} : { mastery: `Floor ${unlockFloor('mastery')}` }),
    ...(shopOpen ? {} : { shop: `Floor ${unlockFloor('shop')}` }),
    ...(chestsOpen ? {} : { chests: 'First chest' }),
    ...(dungeonsOpen ? {} : { dungeons: zdGateName(ZDUNGEONS[0]!.id) }),
    ...(mountsOpen ? {} : { mounts: 'Rare find' }),
  });
  /** Relics (version 90) følger Dungeons: feltet er låst med det samme krav, til den første Dungeon er åben. */
  const lockedAll = $derived<Partial<Record<Screen, string>>>(locked.dungeons ? { ...locked, relics: locked.dungeons } : locked);
  const badges = $derived<Partial<Record<Screen, string>>>({
    dungeon: dungeonCall ? 'READY' : undefined,
    ascension: ui.fresh.ascension ? 'NEW' : ascendReady ? 'READY' : undefined,
    hero: ui.fresh.hero ? 'NEW' : undefined,
    mastery: ui.fresh.mastery ? 'NEW' : undefined,
    mounts: ui.fresh.mounts ? 'NEW' : undefined,
    abilities: ui.fresh.abilities ? 'NEW' : slotFree ? '!' : scrollBuys ? String(scrollBuys) : undefined,
    bounties: ready ? String(ready) : ui.fresh.bounties ? 'NEW' : perks ? String(perks) : undefined,
    chests: ui.fresh.chests ? 'NEW' : stored ? String(stored) : undefined,
    dungeons: ui.fresh.dungeons ? 'NEW' : dungeonsOpen && game.zd.keys ? String(game.zd.keys) : undefined,
    relics: ui.fresh.relics ? 'NEW' : undefined,
    mining: ui.fresh.mining ? 'NEW' : mineReady ? '!' : oreBuys ? String(oreBuys) : undefined,
    forge: ui.fresh.forge ? 'NEW' : forgeBuys ? String(forgeBuys) : undefined,
    shop: ui.fresh.shop ? 'NEW' : buys ? String(buys) : undefined,
    cards: packs + cardsUp ? String(packs + cardsUp) : ui.fresh.cards ? 'NEW' : starter ? '!' : undefined,
    atlas: nodeBuys ? String(nodeBuys) : undefined,
    gear: merges ? String(merges) : undefined,
    zones: bossReady ? '!' : undefined,
  });
  const waiting = $derived(dungeonCall || merges > 0 || bossReady || ascendReady || buys > 0 || ready > 0 || perks > 0 || slotFree || scrollBuys > 0 || stored > 0 || mineReady || oreBuys > 0 || forgeBuys > 0 || cardsUp > 0 || starter || packs > 0 || Object.keys(ui.fresh).length > 0);

  // En bounty, der bliver klar, mens man står et andet sted end Battle og Bounties, får en besked. Den hentes kun på Bounties.
  // Det første tal er udgangspunktet (fx efter en genindlæsning) og giver ingen besked.
  let wasReady = Infinity;
  $effect(() => {
    const n = ready;
    // Står linjen med opgaven allerede på skærmen (fx i Shop efter et køb), er beskeden overflødig.
    const here = game.bounties.slots.some(b => b && bountyDone(game, b) && bountyGoto(game, b) === ui.screen);
    if (n > wasReady && ui.screen !== 'battle' && ui.screen !== 'bounties' && !here && !away.report) toast('<b>Bounty ready</b> · claim it in Bounties', 4000);
    wasReady = n;
  });

  // En perk, der viser sig (Boss damage, når den første boss kan udfordres, og tavlens egne, når kæden er slut), får en besked.
  // Den første liste er udgangspunktet og giver ingen besked.
  let seenPerks: Set<string> | null = null;
  $effect(() => {
    const open = PERKS.filter(p => perkOpen(game, p.id));
    const fresh = seenPerks ? open.filter(p => !seenPerks!.has(p.id)) : [];
    // Når tavlen åbner, kommer de første perks sammen med den, og den har sin egen besked.
    if (fresh.length && seenPerks!.size > 0) {
      toast(`<b>New ${fresh.length > 1 ? 'perks' : 'perk'}</b> · ${fresh.map(p => p.name).join(', ')}`, 6000);
      if (ui.screen !== 'bounties') ui.fresh.bounties = true;
    }
    seenPerks = new Set(open.map(p => p.id));
  });

  $effect(() => {
    void ui.screen;
    if (view) view.scrollTop = 0;
  });

  // En helt i dungeonen låser altid skærmen til sit forsøg, uanset hvordan den kom derind.
  $effect(() => {
    const r = game.dungeon.seen ? dungeonRunner(game) : undefined;
    if (r && !ui.run) ui.run = { hero: r.id, from: r.fight.floor, record: game.dungeon.record };
  });

  /** Om Shield-slottet var åbent før den seneste hændelse, så unlock-kortet kan se, hvornår det åbner. */
  let shieldOpen = slotOpen(game, 'shield');
  function toastEvent(e: GameEvent) {
    // I åbningen er der hverken beskeder eller kort.
    if (!game.dungeon.seen) return;
    // Det store nye (en ny skærm, en ny zone, Shield-slottet og det første mount) får et unlock-kort i stedet for en besked.
    // Mærkerne i menuen sættes stadig, så "Later" ikke mister noget.
    const carded = announceEvent(game, e, shieldOpen);
    shieldOpen = slotOpen(game, 'shield');
    if (e.t === 'unlock' && e.feature !== 'mounts') ui.fresh[freshScreen(e.feature)] = true;
    if (e.t === 'trophy') {
      const d = masteryDef(e.id);
      if (ui.screen !== 'mastery' && ui.screen !== 'trophies') ui.fresh.mastery = true;
      toast(`<b>${masteryTierName(d, e.tier)} · ${trophyName(d)}</b> · ${masteryBonusText(d.bonus, d.step * e.tier)}`, 5000);
    }
    // Den første kiste har sit unlock-kort og åbner Treasure i shoppen. Derefter er en kiste en besked, når man ikke står på Chests (som viser den selv).
    if (e.t === 'chest' && game.lifetime.chests === 1 && ui.screen !== 'shop') ui.fresh.shop = true;
    if (e.t === 'chest' && !e.first && ui.screen !== 'chests') {
      toast(e.stored ? `<b>${RARITIES[e.rarity]!.name} chest</b> found` : '<b>Chest storage is full</b> · the chest was lost', 4500);
    }
    if (e.t === 'mount') {
      const name = mountDef(e.mount).name;
      if (ui.screen !== 'mounts') ui.fresh.mounts = true;
      const gift = e.from === 'warden' ? ' · guarded by The Warden' : '';
      if (!carded) toast(`<b>${name} Lv ${e.level}</b>${gift} · faster, and a harder Charge`, 6000);
    }
    if (e.t === 'recruit' && ui.screen !== 'hero') ui.fresh.hero = true;
    // Atlas: en erobret node (med det, dens talent giver, eller det, en Landmark-node åbnede), en Booster Pack på lageret, og en helt, der går videre i sin kø.
    if (e.t === 'conquer') {
      const n = atlasNode(e.node);
      if (n.size !== 'landmark') toast(`<b>${n.name}</b> conquered · ${nodeTalent(n, 1).map(f => cardStatText(f.stat, f.value)).join(' · ')}`, 4500);
      else {
        const what = n.opens === 'deck' ? ' · one more deck slot' : n.opens === 'slot' ? ' · one more ability slot for all heroes' : n.boss === 'warden-1' ? ' · World 2 is coming' : '';
        toast(`<b>${n.name}</b> conquered${what}`, 5000);
        if (n.opens === 'deck' && ui.screen !== 'cards') ui.fresh.cards = true;
        if (n.opens === 'slot' && ui.screen !== 'abilities') ui.fresh.abilities = true;
        // En Dungeon gør nye abilities til salg for Scrolls (version 89). Mossy Burrow har sit eget unlock-kort for Abilities.
        const fresh = n.opens && n.opens !== 'burrow' ? abilitiesOf(n.opens as ZdId) : [];
        if (fresh.length) {
          toast(`<b>New abilities</b> · ${fresh.map(a => a.name).join(' and ')} · buy them with Scrolls`, 6500);
          if (ui.screen !== 'abilities') ui.fresh.abilities = true;
        }
      }
    }
    if (e.t === 'pack' && e.pack !== 'starter' && !ui.pack) toast(`<b>${PACK_NAME[e.pack]}</b> found`, 4500);
    if (e.t === 'route') {
      const h = game.heroes.find(x => x.id === e.hero);
      toast(`<b>${h?.name ?? 'Your hero'}</b> moves on to ${atlasNode(e.node).name}${e.left ? ` · ${e.left} queued` : ''}`, 3500);
    }
    // Rute-køens sikkerhedsline: helten gav op på en node, den blev ved med at falde på, og farmer videre på den forrige.
    if (e.t === 'retreat') {
      const h = game.heroes.find(x => x.id === e.hero);
      toast(`<b>${h?.name ?? 'Your hero'}</b> fell back from ${atlasNode(e.node).name} to ${atlasNode(e.to).name}`, 6000);
    }
    // Zone Dungeons: en ny Dungeon, en Key, og et run på Auto-Repeat, der fandt noget eller gik galt. Et run, spilleren selv ser, har sin egen oversigt.
    if (e.t === 'zdOpen' && e.id !== ZDUNGEONS[0]!.id) {
      if (ui.screen !== 'dungeons') ui.fresh.dungeons = true;
      toast(`<b>${zdDef(e.id).name}</b> · new Dungeon`, 6000);
    }
    if (e.t === 'key' && ui.screen !== 'battle') toast('<b>Key found</b>', 3500);
    // Mining: skærmen åbner med et kort, en Gem, der er bedre end den, man har, får en besked, og et forsøg mod en Mine Boss melder, hvordan det gik.
    if (e.t === 'mineOpen') {
      announce(UNLOCKS.mining);
      ui.fresh.mining = true;
      ui.fresh.forge = true;
    }
    if (e.t === 'vein' && e.gem && e.kept) {
      if (ui.screen !== 'forge') ui.fresh.forge = true;
      toast(`<b>${gemDef(e.gem.id).name} T${e.gem.tier}</b> · ${lineText(gemLine(e.gem, gemFloor(game)))}`, 6000);
    }
    if (e.t === 'mineBoss') {
      const b = mineBossDef(e.boss), name = game.heroes.find(x => x.id === e.hero)?.name ?? 'Your hero';
      if (e.won) toast(`<b>${b.name}</b> defeated${b.depth < DEPTHS.length ? ` · Floor ${b.depth + 1} open` : ''}`, 6000);
      else toast(`<b>${name}</b> fell to ${b.name}${(e.wall ?? 0) > 0 ? ' behind the barricade' : ''}. Trying again is free.`, 5000);
    }
    if (e.t === 'delve' && !ui.delve) {
      const name = game.heroes.find(x => x.id === e.hero)?.name ?? 'Your hero', d = zdDef(e.id);
      // Core Loop 2.0: en Relic eller Keystone har et roll, og kun et fund, der er bedre end det, man har, er en besked værd.
      for (const r of e.relics) {
        if (r.q === undefined) toast(`<b>${RELICS.find(x => x.id === r.id)!.name} Lv ${r.level}</b> · ${d.name}`, 6000);
        else if (r.best) toast(`<b>${RELICS.find(x => x.id === r.id)!.name}</b> · ${lineText(relicLine(r.id, r.q))}`, 6000);
      }
      if (e.keystone && (!e.stone || e.stone.best)) toast(`<b>Keystone found</b> · ${KEYSTONES.find(k => k.id === e.keystone)!.name}${e.stone ? ` · ${stoneLine(game, e.keystone, e.stone.q).val} (${stoneLine(game, e.keystone, e.stone.q).range})` : ''}`, 8000);
      // Et nyt fund eller et bedre roll bor på Relics (version 90): feltet får NEW.
      if ((e.relics.some(r => r.q === undefined || r.best) || (e.keystone && (!e.stone || e.stone.best))) && ui.screen !== 'relics') ui.fresh.relics = true;
      if (!e.won) toast(`<b>${name}</b> fell in ${d.name} · Auto-Repeat stopped`, 6000);
    }
    // Mens forsøget fylder skærmen, står floors, Marks og det nye i dets egen oversigt (DungeonRun.svelte).
    const watched = !!ui.run;
    if (e.t === 'floor' && e.first && !watched) toast(`<b>Floor ${e.floor} cleared</b>${e.scrolls > 0 ? ` · +${e.scrolls} Scrolls` : ''}`, 4500);
    // En ny ability fra en boss. Den første (fra floor'et, der åbner Abilities) har sit unlock-kort.
    if (e.t === 'ability' && e.id !== ABILITIES[0]!.id) {
      if (ui.screen !== 'abilities') ui.fresh.abilities = true;
      toast(`<b>New ability</b> · ${ABILITIES.find(a => a.id === e.id)!.name}`, 6000);
    }
    if (e.t === 'floorUnlock' && !watched) {
      // Det, der er bygget, har sit eget unlock-kort. Resten får en besked, så mærket ikke er tavst.
      const u = DUNGEON_UNLOCKS.find(x => x.id === e.id);
      if (u && !u.built) toast(`<b>Floor ${e.floor}</b> · ${u.name} · coming later`, 6000);
    }
    if (e.t === 'dungeonEnd' && !watched) {
      const name = game.heroes.find(x => x.id === e.hero)?.name ?? 'Your hero';
      if (!e.won) toast(e.left ? `<b>${name}</b> left the Spire on Floor ${e.from}` : `<b>${name}</b> fell on Floor ${e.from}`, 4500);
    }
    // 20-mobs runs: zonens sidste mob er klaret 20/20 første gang, så bossen kan udfordres. (En mob, der åbner den næste, har sin egen besked.)
    if (e.t === 'clear' && e.first) {
      const m = mobDef(e.mob), z = zoneDef(m.zone);
      if (z.mobs.at(-1)!.id === m.id && bossStatus(game, z.boss.id) === 'ready') toast(`<b>${m.name} cleared</b> · ${z.boss.name} is ready`, 6000);
    }
    if (e.t === 'mobOpen') {
      const m = mobDef(e.mob);
      toast(`<b>${m.name} unlocked</b> · ${zoneLabel(m.zone)}`, 4500);
    }
    if (e.t === 'newTier') toast(`<b>New best</b> · ${itemName(e.slot, e.tier)} · ${bonusText(e.slot, e.tier)}`);
    if (e.t === 'bossWin' && !ATLAS.on) {
      const b = bossDef(e.boss);
      const z = ZONES.find(x => x.unlockedBy === b.id);
      // Den nye zone har sit eget kort, undtagen når spilleren allerede står i Zones, hvor kortet er overflødigt.
      toast(`<b>${b.name}</b> defeated${z && ui.screen === 'zones' ? ` · ${z.name} unlocked` : b.kind === 'warden' ? ' · World 2 is coming' : ''}`, 4500);
      // 20-mobs runs: nogle bosser åbner heltenes næste slot til abilities.
      const slot = RUNS.on ? RUNS.slots.indexOf(BOSSES.findIndex(x => x.id === b.id)) : -1;
      if (slot >= 0 && abilitiesOpen) {
        if (ui.screen !== 'abilities') ui.fresh.abilities = true;
        toast(`<b>Ability slot ${slot + 2}</b> unlocked for all heroes`, 6000);
      }
    }
    if (e.t === 'bossLose') {
      const h = game.heroes.find(x => x.id === e.hero);
      toast(`<b>${h?.name}</b> fell to ${bossDef(e.boss).name}. Trying again is free.`, 4500);
    }
  }

  const party = $derived(game.heroes.length > 1);
  const first = $derived(game.heroes[0]!);
  const ring = $derived(currentRing(game));

  // Gold i HUD'en tæller op i stedet for at springe, og mønten hopper, når mønter fra banen lander.
  let shownGold = $state(0);
  let goldEl: HTMLElement | undefined = $state();
  $effect(() => {
    if (!signals.gold) return;
    pulse(goldEl, 'gold', [{ transform: 'scale(1.2)' }, { transform: 'scale(1)' }], { duration: 200, easing: 'ease-out' });
  });

  onMount(() => {
    const offs = [
      onEvent(laneEvent),
      onEvent(statsEvent),
      onEvent(toastEvent),
      // Efter offline-tid eller en nulstilling starter fund og effekter forfra, og Gold springer til sit nye tal.
      onJump(() => { resetFx(); resetStats(); shownGold = game.gold.toNumber(); shieldOpen = slotOpen(game, 'shield'); }),
      onFrame((dt, real) => {
        stepFx(game, real, dt);
        // Gold fra en kiste, der er ved at åbne, tæller først med, når låget springer (ui.hold).
        const target = game.gold.toNumber() - ui.hold.gold, d = target - shownGold;
        shownGold = Math.abs(d) < .5 ? target : shownGold + d * Math.min(1, real * 9);
      }),
    ];
    const stop = startLoop();
    return () => {
      stop();
      offs.forEach(off => off());
    };
  });
</script>

<div class="app">
  {#if !game.dungeon.seen}
  <Opening />
  {:else if ui.run || ui.delve}
  <!-- Et forsøg i The Spire, eller et run i en Dungeon, som spilleren selv har startet, låser alt andet, til det er slut. Beskeder kan stadig ses, og unlock-kort venter. -->
  {#if ui.run}{#key ui.run}<DungeonRun />{/key}{:else}{#key ui.delve}<DelveRun />{/key}{/if}
  <div class="toast-box low" aria-live="polite">
    {#each toasts as t (t.id)}
      <div class="toast">{@html t.html}</div>
    {/each}
  </div>
  {:else}
  <header class="hud">
    <div class="hud-in">
      <button type="button" class="profile" onclick={() => party ? go('atlas') : go('hero', 0)}>
        {#if party}
          <span class="compass"><i class="north-star"></i></span>
          <span>World 1<small>Ring {ring}</small></span>
        {:else}
          <span class="hero-portrait"><img src={hdHeroUrl(0)} alt="" /></span>
          <span>{first.name}<small>Lv {first.level}</small></span>
        {/if}
      </button>
      {#if game.heroes.length === 2 && ui.screen === 'battle'}
        <button type="button" class="layout" aria-label="Compact party view" title={preferences.compactPair ? 'Show both scenes' : 'Show party list'}
          aria-pressed={preferences.compactPair} onclick={togglePair}><Icon name={preferences.compactPair ? 'rows' : 'roster'} size={18} /></button>
      {/if}
      <div class="wallet" class:fast={ui.speed !== 1}>
        {#if ui.speed !== 1}
          <button type="button" class="speed" title="Reset test speed" onclick={() => ui.speed = 1}>×{ui.speed}</button>
        {/if}
        <span class="cur gold" title="Gold" bind:this={goldEl}><Icon name="coin" size={22} />{fmt(shownGold)}</span>
        {#if abilitiesOpen}<span class="cur" title="Scrolls"><Icon name="scroll" size={21} />{fmt(game.abilities.scrolls - ui.hold.scrolls)}</span>{/if}
        {#if bountiesOpen}<span class="cur" id="hud-marks" title="Marks"><Icon name="mark" size={20} />{fmt(game.bounties.marks)}</span>{/if}
        {#if keysShown}<span class="cur" title="Keys"><Icon name="key" size={21} />{fmt(game.zd.keys)}</span>{/if}
      </div>
    </div>
  </header>

  <main class="view" bind:this={view}>
    {#if ui.screen === 'menu'}
      <Menu onopen={s => { if (s === 'abilities') ui.abilitySet = 'zones'; go(s); }} {badges} locked={lockedAll} {hidden} />
    {:else if ui.screen === 'battle'}
      <Battle {merges} {packs} {cardsOpen} {cardsUp} />
    {:else if ui.screen === 'dungeon'}
      <DungeonScreen />
    {:else if ui.screen === 'hero'}
      <HeroScreen />
    {:else if ui.screen === 'mastery' && masteryOpen}
      <MasteryScreen />
    {:else if ui.screen === 'trophies' && masteryOpen}
      <TrophyScreen />
    {:else if ui.screen === 'abilities' && abilitiesOpen}
      <AbilitiesScreen />
    {:else if ui.screen === 'bounties' && bountiesOpen}
      <BountiesScreen />
    {:else if ui.screen === 'chests' && chestsOpen}
      <ChestsScreen />
    {:else if ui.screen === 'dungeons' && dungeonsOpen}
      <DungeonsScreen />
    {:else if ui.screen === 'relics' && dungeonsOpen}
      <RelicsScreen />
    {:else if ui.screen === 'mining' && miningOpen}
      <MiningScreen />
    {:else if ui.screen === 'forge' && miningOpen}
      <ForgeScreen />
    {:else if ui.screen === 'mounts' && mountsOpen}
      <MountsScreen />
    {:else if ui.screen === 'shop' && shopOpen}
      <ShopScreen />
    {:else if ui.screen === 'cards' && cardsOpen}
      <Cards />
    {:else if ui.screen === 'ascension' && ascensionOpen}
      <AscensionScreen />
    {:else if ui.screen === 'zones'}
      <ZonesScreen />
    {:else if ui.screen === 'atlas'}
      <AtlasScreen />
    {:else if ui.screen === 'gear'}
      <GearScreen />
    {:else if ui.screen === 'options'}
      <OptionsScreen />
    {:else if ui.screen === 'stats'}
      <StatsScreen />
    {:else if ui.screen === 'wiki'}
      <WikiScreen />
    {:else}
      <div class="view-in">
        <div class="shead"><h1>{TITLES[ui.screen]}</h1></div>
        <div class="ph">Not built yet.</div>
      </div>
    {/if}
  </main>

  <UnlockCard />

  <div class="toast-box" class:overGear={ui.screen === 'gear' && !unlocks.cardH} aria-live="polite" style:bottom={unlocks.cardH ? `calc(${unlocks.cardH + 92}px + var(--safe-b))` : undefined}>
    {#each toasts as t (t.id)}
      <div class="toast">{@html t.html}</div>
    {/each}
  </div>

  {#if ui.zoneSheet !== null && ui.screen === 'zones'}<ZoneSheet />{/if}
  {#if ui.atlasNode !== null && ui.screen === 'atlas'}<AtlasSheet />{/if}
  {#if ui.atlasBonuses && ui.screen === 'atlas' && ui.atlasNode === null}<AtlasBonusSheet />{/if}
  {#if ui.chest.shard !== null && ui.screen === 'chests'}<ShardSheet />{/if}

  <!-- En Booster Pack, der er ved at blive åbnet, fylder skærmen, til kortene er vendt. -->
  {#if ui.pack && Cards === CardsScreen}
    {#key ui.pack.n}
      <!-- Atlas: "Open another" tager den næste pack fra lageret. Før Atlas blev den købt for Gold. -->
      {@const next = ATLAS.on ? nextStocked(ui.pack.result.pack) : ui.pack.result.pack === 'starter' ? 'standard' : ui.pack.result.pack}
      <PackOpening result={ui.pack.result} name={PACK_NAME[ui.pack.result.pack]} again={ATLAS.on ? (next ? 0 : null) : next && canBuyPack(game, next) ? packPrice(game, next) : null}
        left={ATLAS.on ? stocked() : undefined} onagain={() => { if (next) openPack(next); }} onclose={() => { ui.pack = null; ui.card = null; }} />
    {/key}
  {/if}
  <!-- Kortets detalje-ark ligger over alt andet på Cards, også over åbningen af en pack. -->
  {#if Cards === CardsScreen && ui.card && (ui.pack || ui.screen === 'cards')}{#key ui.card}<CardSheet id={ui.card} />{/key}{/if}
  {#if ui.cardBonuses && ui.screen === 'cards' && !ui.pack}<BonusSheet />{/if}
  <HintPop />

  {#if away.report}
    <AwaySheet report={away.report} onclose={() => (away.report = null)} />
  {/if}

  <nav class="bar" aria-label="Navigation">
    <div class="bar-in">
      <button type="button" class="navbtn" aria-current={ui.screen === 'battle' ? 'page' : undefined} onclick={() => go('battle')}>
        <i class="north-star"></i><Icon name="overview" size={23} />
        <span>Overview</span>
      </button>
      <!-- Genvej til kortet (Jacobs ønske 5. dec. 2026). Tallet er de trin på kortet, der er råd til, som på feltet i menuen. -->
      {#if ATLAS.on}
        <button type="button" class="navbtn" aria-current={ui.screen === 'atlas' ? 'page' : undefined} onclick={() => go('atlas')}>
          <i class="north-star"></i><Icon name="orbit" size={23} />
          <span>Atlas</span>
          {#if nodeBuys && ui.screen !== 'atlas'}<span class="count" aria-label="{nodeBuys} upgrades you can afford">{nodeBuys}</span>{/if}
        </button>
      {/if}
      <button type="button" class="navbtn" aria-current={ui.screen === 'menu' ? 'page' : undefined}
        aria-expanded={ui.screen === 'menu'} onclick={toggleMenu}>
        <i class="north-star"></i><Icon name="grid" size={23} />
        <span>Menu</span>
        {#if waiting && ui.screen !== 'menu'}<span class="dot" role="img" aria-label="Something is waiting"></span>{/if}
      </button>
    </div>
  </nav>
  {/if}
</div>

<style>
  /* En telefon-søjle (maks 440 px) i fuld højde: top-HUD, scrollbar skærm og bundbar med menuknap. */
  .app { position: relative; width: 100%; max-width: 440px; height: 100%; display: flex; flex-direction: column; background: var(--bg); overflow: hidden; }
  @media (min-width: 480px) { .app { border-left: 1px solid var(--rule); border-right: 1px solid var(--rule); } }

  /* Top-barens baggrund går helt op bag uret og Dynamic Island, og indholdet står under den med samme luft som ellers. */
  .hud { flex: none; position: relative; z-index: 1; background: linear-gradient(#121b34, #0b1227); box-shadow: 0 1px #eac57845; padding-top: var(--safe-t); }
  .hud-in { min-height: 59px; padding: 5px var(--gutter-r) 5px var(--gutter-l); display: flex; align-items: center; gap: 6px; }
  .hud button { border: 0; cursor: pointer; background: none; display: flex; align-items: center; justify-content: center; min-height: 42px; }
  .profile { text-align: left; padding: 0; gap: 11px; font: 600 20px/1 var(--f-title); white-space: nowrap; }
  .profile small { display: block; font: 600 12px/1.35 var(--f-ui); color: var(--gold); margin-top: 2px; }
  .compass { display: grid; place-items: center; position: relative; width: 35px; height: 35px; border-radius: 50%; border: 1px solid #d5bd85; color: var(--gold); background: radial-gradient(#405581,#172040); }
  .compass::before { content: ''; position: absolute; inset: 3px; border: 1px dotted #f4cb7999; border-radius: 50%; }
  .compass .north-star { --size: 25px; }
  .layout { color: var(--muted); width: 36px; flex-shrink: 0; }
  .layout[aria-pressed=true], .speed, .gold { color: var(--gold); }
  .wallet { margin-left: auto; display: flex; align-items: center; justify-content: flex-end; gap: 1px 13px; flex-wrap: wrap; font: 700 14px/1.25 var(--f-ui); font-variant-numeric: tabular-nums; }
  .speed { padding: 0; font-size: 12px; }
  .wallet.fast { column-gap: 6px; font-size: 12px; }
  .wallet.fast .cur { gap: 2px; }
  .wallet.fast :global(img) { width: 18px; }
  .cur { display: inline-flex; align-items: center; gap: 4px; }
  @media (max-width: 380px) {
    .wallet { gap: 1px 7px; font-size: 12px; }
    .profile { gap: 8px; font-size: 18px; }
    .hud-in { gap: 2px; }
    .cur { gap: 2px; }
  }
  .view { flex: 1; min-height: 0; overflow-y: auto; overscroll-behavior: contain; scrollbar-width: thin; scrollbar-color: var(--rule) transparent; }

  .bar { flex: none; position: relative; background: linear-gradient(#121b34,#0a1021); box-shadow: 0 -1px #57617c67; padding-bottom: var(--safe-b); }
  .bar-in { display: flex; height: var(--nav-h); }
  .navbtn { position: relative; flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px; background: none; border: 0; cursor: pointer; color: #a4b5d3; font: 600 12px var(--f-ui); }
  .navbtn[aria-current] { color: var(--gold); background: radial-gradient(ellipse at 50% 0%, #eac27622, transparent 71%); }
  .navbtn[aria-current]::before { content: ''; position: absolute; top: -1px; width: 78%; height: 1px; background: linear-gradient(90deg, transparent, #ffe7a5 38%, #ffe7a5 62%, transparent); box-shadow: 0 3px 12px #ffe4a333; }
  .navbtn .north-star { display: none; position: absolute; top: -7px; --size: 13px; }
  .navbtn[aria-current] .north-star { display: block; }
  .navbtn:focus-visible { outline-offset: -3px; }
  .dot, .count { position: absolute; top: 10px; left: calc(50% + 10px); background: var(--gold); color: var(--on-accent); border-radius: 9px; box-shadow: 0 0 0 2px #121a31; }
  .dot { width: 7px; height: 7px; top: 14px; }
  .count { min-width: 15px; padding: 0 4px; font: 800 10px/15px var(--f-ui); }

  @keyframes up { from { transform: translateY(30px); opacity: .4; } to { transform: none; opacity: 1; } }
  .toast-box { position: absolute; left: 0; right: 0; bottom: calc(76px + var(--safe-b)); z-index: 30; display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 0 var(--gutter-r) 0 var(--gutter-l); pointer-events: none; }
  .toast-box.low { bottom: calc(16px + var(--safe-b)); }
  .toast-box.overGear { top: calc(70px + var(--safe-t)); bottom: auto; }
  .toast { background: var(--sheet); color: var(--ink); border: 1px solid var(--rim); box-shadow: 0 5px 16px #03081699; border-radius: 7px; padding: 9px 12px; font-size: 13px; max-width: 100%; animation: up .2s ease-out; }
  .toast :global(b) { color: var(--gold); }
  @media (prefers-reduced-motion: reduce) { .toast { animation: none; } }
</style>
