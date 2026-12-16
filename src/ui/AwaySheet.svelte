<script lang="ts">
  // "While you were away": oversigten over, hvad heltene nåede, mens spillet var lukket eller skjult.
  // Den vises efter mindst fem minutters fravær og ligger over skærmen, til den lukkes.
  // Linjerne med det nye er links: et tryk lukker oversigten og åbner skærmen, hvor det bor (i stedet for et unlock-kort pr. linje).
  import { ATLAS, atlasNode, CARDS, KEYSTONES, LOOP2, ORES, RUNS, RARITIES, RELICS, SHARDS, ZDUNGEONS, bossDef, fmt, masteryDef, mobDef, mountDef, offlineCap, zoneDef, type OfflineReport } from '../core/index';
  import { freshScreen, game, go, openFind, ui } from './game.svelte';
  import type { FindId } from './relics/collection';
  import Icon from './Icon.svelte';
  import OreIcon from './OreIcon.svelte';
  import { PACK_NAME } from './cards/open';
  import { ORE_COLOR, RARITY_COLOR, duration, itemName, masteryTierName, relicLine, slotDef, stoneLine, tierClass, trophyName, zoneLabel } from './labels';
  import { TITLES, type Screen } from './screens';

  let { report, onclose }: { report: OfflineReport; onclose: () => void } = $props();

  const drops = $derived(report.drops.reduce((n, d) => n + d.n, 0));
  /** Nyt, der er værd at lægge mærke til: nye bedste tiers, trofæer, bosser og mekanikker. `to` er skærmen, linjen fører til. */
  const news = $derived<{ kind: string; label: string; text: string; to?: Screen; find?: FindId; trophy?: string }[]>([
    ...(report.record.to > report.record.from ? [{ kind: 'new', label: 'The Spire', text: `Floor ${report.record.from} → ${report.record.to}`, to: 'dungeon' as const }] : []),
    // Det sjældne fra Dungeons står først: en Keystone og Relics, der blev fundet på Auto-Repeat.
    // I Core Loop 2.0 har de et roll: et nyt fund og et bedre fund står her med det rullede tal ("+5% → +8% Hero XP"), ikke som "Roll 74%".
    ...(LOOP2.on ? report.rolls.map(r => {
      const k = KEYSTONES.find(x => x.id === r.id), name = k ? k.name : RELICS.find(x => x.id === r.id)!.name;
      const at = (q: number) => (k ? stoneLine(game, k.id, q) : relicLine(r.id as Parameters<typeof relicLine>[0], q));
      const now = at(r.to), was = r.from >= 0 ? at(r.from).val : '', arrow = was && was !== now.val ? `${was} → ` : '';
      // En Keystones tekst er en hel sætning: her står kun tallet.
      const text = k ? `${name} · ${arrow}${now.val}` : `${name} · ${now.pre}${arrow}${now.val}${now.post}`;
      return { kind: 'trophy', label: r.from < 0 ? (k ? 'Keystone' : 'Relic found') : 'New best', text, to: 'relics' as const, find: r.id };
    }) : [
      ...report.delves.keystones.map(id => ({ kind: 'trophy', label: 'Keystone', text: KEYSTONES.find(k => k.id === id)!.name, to: 'dungeons' as const })),
      ...report.delves.relics.map(r => ({ kind: 'trophy', label: r.from ? 'Relic' : 'Relic found', text: `${RELICS.find(x => x.id === r.id)!.name} · Lv ${r.from ? `${r.from} → ` : ''}${r.to}`, to: 'dungeons' as const })),
    ]),
    ...report.recruits.map(id => ({ kind: 'new', label: 'New hero', text: game.heroes.find(h => h.id === id)?.name ?? 'Hero', to: 'hero' as const })),
    ...(report.bounties ? [{ kind: 'new', label: 'Bounties', text: `${report.bounties} ready to claim`, to: 'bounties' as const }] : []),
    ...report.mounts.map(m => ({ kind: 'trophy', label: m.from ? 'Mount' : 'Mount found', text: m.from ? `${mountDef(m.id).name} · Lv ${m.from} → ${m.to}` : mountDef(m.id).name + (m.to > 1 ? ` · Lv ${m.to}` : ''), to: 'mounts' as const })),
    // Kisterne har deres eget felt herover. Den første åbner skærmen Chests (som står under Unlocked) og Treasure i shoppen.
    ...(report.firstChest && !CARDS.on ? [{ kind: 'trophy', label: 'First chest', text: 'Treasure unlocked in the Shop', to: 'shop' as const }] : []),
    // Atlas: en Landmark-node, der blev erobret imens (kun hvis et forsøg var i gang, da spilleren gik). De små noder står i feltet Atlas herover.
    ...report.atlas.conquered.filter(id => atlasNode(id).size === 'landmark').map(id => ({ kind: 'boss', label: 'Conquered', text: atlasNode(id).name, to: 'atlas' as const })),
    ...(ATLAS.on ? [] : report.bosses).map(id => ({ kind: 'boss', label: 'Defeated', text: bossDef(id).name, to: 'zones' as const })),
    // 20-mobs runs: en mob, der blev klaret 20/20 for første gang (den næste mob, den åbnede, står på sin egen linje).
    ...report.runs.first.map(id => ({ kind: 'best', label: 'Cleared', text: `${mobDef(id).name} ${RUNS.len}/${RUNS.len}`, to: 'zones' as const })),
    ...report.mobs.map(id => ({ kind: 'new', label: 'New mob', text: `${mobDef(id).name} · ${zoneLabel(mobDef(id).zone)}`, to: 'zones' as const })),
    // Mounts har sin egen linje herover.
    ...report.unlocked.filter(f => f !== 'mounts').map(f => ({ kind: 'new', label: 'Unlocked', text: TITLES[freshScreen(f)], to: freshScreen(f) as Screen })),
    ...report.newBest.map(b => ({ kind: 'best', label: 'New best', text: `${slotDef(b.slot).name} · ${itemName(b.slot, b.tier)}`, to: 'gear' as const })),
    ...report.trophies.map(t => {
      const d = masteryDef(t.id);
      return { kind: 'trophy', label: 'Trophy', text: `${masteryTierName(d, t.tier)} · ${trophyName(d)}`, to: 'mastery' as const, trophy: t.id };
    }),
  ]);
  /** De sjældne møder hver for sig, så man kan se, hvad ens unlocks gav imens: antal og udbytte. */
  const finds = $derived.by(() => {
    const sc = report.scrolls, parts = (xs: [number, string][]) => xs.filter(x => x[0] > 0).map(x => `${x[1]} ${fmt(x[0])}`).join(' · ');
    type Find = { kind: string; label: string; main: string; sub: string; bits?: { text: string; color?: string; ore?: number }[]; to?: Screen };
    // Kisterne ligger på lageret med deres rarity, før noget er åbnet. Det, der ikke var plads til, blev til et dryp af Chest XP.
    const stored = report.chestsBy.map((n, i) => ({ text: `${n} ${RARITIES[i]!.name}`, color: RARITY_COLOR[i] as string, n })).filter(x => x.n > 0);
    const shards = SHARDS.map(d => [report.shards[d.id], d.name] as [number, string]), shardsTotal = shards.reduce((n, x) => n + x[0], 0);
    // Atlas: noder erobret imens (i den rækkefølge, de faldt på kortet), rute-køens skift pr. helt, og Booster Packs, der ligger på lageret.
    const few = (names: string[], n = 3): string => names.slice(0, n).join(' · ') + (names.length > n ? ` · +${names.length - n} more` : '');
    const got = report.atlas.conquered, moved = report.atlas.route.reduce((n, q) => n + q.moved, 0), packs = report.atlas.packs.reduce((n, p) => n + p.n, 0);
    const atlas: Find[] = [
      ...(got.length > 0 ? [{ kind: 'atlas', label: 'Atlas', main: `+${got.length} ${got.length === 1 ? 'node' : 'nodes'}`, sub: few(got.map(id => atlasNode(id).name)), to: 'atlas' as Screen }] : []),
      ...(moved > 0 ? [{
        kind: 'route', label: 'Route Queue', main: `${moved} ${moved === 1 ? 'move' : 'moves'}`,
        sub: report.atlas.route.map(q => `${game.heroes.find(h => h.id === q.hero)?.name ?? 'Hero'} ${q.moved}${q.left ? ` · ${q.left} left` : ' · done'}`).join(' · '), to: 'atlas' as Screen,
      }] : []),
      // Rute-køens sikkerhedsline: helten gav op på en node, den blev ved med at falde på, og farmede videre på den forrige.
      ...(report.atlas.retreats.length > 0 ? [{
        kind: 'retreat', label: 'Fell back', main: `${report.atlas.retreats.length} ${report.atlas.retreats.length === 1 ? 'node' : 'nodes'} too hard`,
        sub: report.atlas.retreats.slice(0, 2).map(r => `${game.heroes.find(h => h.id === r.hero)?.name ?? 'Hero'} left ${atlasNode(r.node).name} for ${atlasNode(r.to).name}`).join(' · '), to: 'atlas' as Screen,
      }] : []),
      ...(packs > 0 ? [{ kind: 'pack', label: 'Booster Packs', main: '+' + fmt(packs), sub: parts(report.atlas.packs.map(p => [p.n, PACK_NAME[p.pack].replace(' Pack', '')] as [number, string])), to: 'cards' as Screen }] : []),
    ];
    const list: Find[] = [
      ...atlas,
      ...(sc.total > 0 ? [{ kind: 'scroll', label: 'Scrolls', main: '+' + fmt(sc.total), sub: parts([[sc.elite, 'Elites'], [sc.chest, 'Chests'], [sc.dungeon, 'Dungeons'], [sc.guard, 'The Spire'], [sc.boss, 'Bosses'], [sc.zone, ATLAS.on ? 'Atlas' : 'Zones']]), to: 'abilities' as Screen }] : []),
      // 20-mobs runs: runs klaret 20/20 imens, pr. mob.
      ...(report.runs.clears > 0 ? [{
        kind: 'clear', label: ATLAS.on ? 'Clears' : `${RUNS.len}/${RUNS.len} clears`, main: fmt(report.runs.clears),
        sub: parts([...report.runs.by].sort((a, b) => b.n - a.n).slice(0, ATLAS.on ? 3 : 99).map(x => [x.n, mobDef(x.mob).name] as [number, string])), to: 'zones' as Screen,
      }] : []),
      // Mini-milestones (5/20, 10/20 og 15/20), der blev nået for første gang imens.
      ...(report.runs.milestones > 0 ? [{ kind: 'clear', label: 'Milestones', main: fmt(report.runs.milestones), sub: 'Gold and a gear drop each', to: 'zones' as Screen }] : []),
      ...(report.chests > 0 ? [{
        kind: 'chest', label: 'Chests', main: '+' + fmt(report.chests - report.chestsOver), sub: '',
        bits: [...stored, ...(report.chestsOver > 0 ? [{ text: `${report.chestsOver} over storage`, color: 'var(--enemy)' }] : [])], to: 'chests' as Screen,
      }] : []),
      ...(shardsTotal > 0 ? [{ kind: 'shard', label: 'Shards', main: '+' + fmt(shardsTotal), sub: parts(shards), to: 'chests' as Screen }] : []),
      ...(report.delves.won > 0 || report.delves.keys > 0 || report.delves.lost > 0 ? [{
        kind: 'delve', label: 'Dungeons', main: report.delves.won > 0 ? `${fmt(report.delves.won)} ${report.delves.won === 1 ? 'run' : 'runs'}` : `+${fmt(report.delves.keys)} ${report.delves.keys === 1 ? 'Key' : 'Keys'}`,
        sub: [parts(ZDUNGEONS.map(d => [report.delves.by[d.id], d.name] as [number, string])), report.delves.won > 0 && report.delves.keys > 0 ? `+${fmt(report.delves.keys)} Keys` : '', report.delves.lost > 0 ? 'Auto-Repeat stopped' : ''].filter(Boolean).join(' · '), to: 'dungeons' as Screen,
      }] : []),
      // Minen: årer og Ore pr. slags, og Gems (dem, der var bedre end dem, man havde).
      ...(report.mine.veins > 0 ? [{
        kind: 'mine', label: 'Mining', main: `${fmt(report.mine.veins)} ${report.mine.veins === 1 ? 'vein' : 'veins'}`,
        sub: '',
        // Hver Ore med sit ikon og sin farve, og så Gems.
        bits: [
          ...ORES.map((o, i) => ({ text: `${fmt(report.mine.ore[i] ?? 0)} ${o.name}`, color: ORE_COLOR[i] as string, ore: i, n: report.mine.ore[i] ?? 0 })).filter(x => x.n > 0),
          ...(report.mine.gems > 0 ? [{ text: `${report.mine.gems} ${report.mine.gems === 1 ? 'Gem' : 'Gems'}${report.mine.kept > 0 ? ` (${report.mine.kept} kept)` : ''}` }] : []),
        ],
        to: 'mining' as Screen,
      }] : []),
      ...(report.elites.n > 0 ? [{ kind: 'elite', label: 'Elites', main: fmt(report.elites.n), sub: `+${fmt(report.elites.drops)} ${report.elites.drops === 1 ? 'drop' : 'drops'}` }] : []),
      ...(report.goldens.n > 0 ? [{ kind: 'golden', label: 'Golden Mobs', main: fmt(report.goldens.n), sub: `+${fmt(report.goldens.gold)} Gold` }] : []),
    ];
    return list;
  });
  function open(to: Screen, find?: FindId, trophy?: string) {
    onclose();
    if (find) openFind(find);
    else go(to);
    if (trophy) ui.mastery.detail = trophy;
  }

  let button: HTMLButtonElement | undefined = $state();
  $effect(() => { button?.focus(); });
</script>

<svelte:window onkeydown={e => { if (e.key === 'Escape') onclose(); }} />

<div class="scrim" role="dialog" aria-modal="true" aria-labelledby="away-title">
  <section class="sheet">
    <header>
      <span class="eyebrow" id="away-title">While you were away</span>
      <b class="time">{duration(report.away)}</b>
      {#if report.capped}
        <p class="cap">Your heroes fight for up to {+(offlineCap(game) / 3600).toFixed(1)} hours on their own. The rest did not count.</p>
      {/if}
    </header>

    <div class="tiles">
      <div class="tile gold"><span><Icon name="coin" size={14} /> Gold</span><b>+{fmt(report.gold)}</b></div>
      <div class="tile"><span>Kills</span><b>+{fmt(report.kills)}</b></div>
      <div class="tile"><span>Drops</span><b>{drops ? '+' + fmt(drops) : '—'}</b></div>
    </div>

    {#if finds.length}
      <div class="finds">
        {#each finds as f (f.label)}
          {#if f.to}
            {@const to = f.to}
            <button type="button" class="find {f.kind}" onclick={() => open(to)}>
              <span>{f.label}</span><b>{f.main}</b>
              <small>{#if f.bits}{#each f.bits as bit, i (bit.text)}{i ? ' · ' : ''}<em style:color={bit.color}>{#if bit.ore !== undefined}<OreIcon ore={bit.ore} size={14} />{' '}{/if}{bit.text}</em>{/each}{:else}{f.sub}{/if}</small>
            </button>
          {:else}
            <div class="find {f.kind}"><span>{f.label}</span><b>{f.main}</b><small>{f.sub}</small></div>
          {/if}
        {/each}
      </div>
    {/if}

    <div class="heroes">
      {#each report.heroes as h (h.id)}
        <div class="hero">
          <b>{h.name}</b>
          {#if h.to > h.from}
            <span class="lv up">Lv {h.from} → {h.to}</span>
          {:else}
            <span class="lv">Lv {h.to}</span>
          {/if}
          <span class="xp">+{fmt(h.xp)} XP</span>
          {#if h.capped}<span class="asc">At level cap</span>{/if}
        </div>
      {/each}
    </div>

    {#if report.drops.length}
      <div class="chips">
        {#each report.drops as d (d.slot + d.tier)}
          <span class="chip"><span class="tier {tierClass(d.tier)}">T{d.tier}</span>{slotDef(d.slot).item} ×{d.n}</span>
        {/each}
      </div>
    {/if}

    {#if news.length}
      <ul class="news">
        {#each news as n (n.label + n.text)}
          <li class={n.kind}>
            {#if n.to}
              {@const to = n.to}
              <button type="button" class="jump" onclick={() => open(to,n.find,n.trophy)}><span>{n.label}</span><b>{n.text}</b><i aria-hidden="true">›</i></button>
            {:else}
              <span>{n.label}</span><b>{n.text}</b>
            {/if}
          </li>
        {/each}
      </ul>
    {/if}

    {#if report.deaths > report.kills / 10 && report.deaths > 3}
      <p class="warn">Your heroes fell {fmt(report.deaths)} times. An easier mob may farm faster.</p>
    {/if}

    <button type="button" class="btn primary block" bind:this={button} onclick={onclose}>Continue</button>
  </section>
</div>

<style>
  .scrim { position: absolute; inset: 0; z-index: 40; display: flex; align-items: center; justify-content: center; padding: calc(16px + var(--safe-t)) var(--gutter-r) calc(16px + var(--safe-b)) var(--gutter-l); background: var(--scrim); animation: fade .18s ease-out; }
  .sheet { width: 100%; max-height: 100%; overflow-y: auto; display: flex; flex-direction: column; gap: 12px; padding: 16px; background: var(--sheet); border: 1px solid var(--rim); box-shadow: 0 -6px 24px #04081b66; border-radius: 14px; animation: rise .22s ease-out; }
  @keyframes fade { from { opacity: 0; } }
  @keyframes rise { from { transform: translateY(14px); opacity: 0; } }
  @media (prefers-reduced-motion: reduce) { .scrim, .sheet { animation: none; } }

  header { display: flex; flex-direction: column; gap: 2px; }
  .eyebrow { font: 700 11px var(--f-mono); letter-spacing: .14em; text-transform: uppercase; color: var(--muted); }
  .time { font: 700 28px var(--f-mono); line-height: 1.1; font-variant-numeric: tabular-nums; }
  .cap { margin: 4px 0 0; font-size: 12px; color: var(--muted); text-wrap: pretty; }

  .tiles { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; }
  .tile { display: flex; flex-direction: column; gap: 2px; padding: 8px 10px; background: var(--bg); border: 1px solid var(--rule); border-radius: 10px; min-width: 0; }
  .tile span { display: inline-flex; align-items: center; gap: 4px; font: 600 10px var(--f-mono); letter-spacing: .08em; text-transform: uppercase; color: var(--muted); }
  .tile b { font: 700 15px var(--f-mono); font-variant-numeric: tabular-nums; white-space: nowrap; }
  .tile.gold span { color: var(--gold); }

  .finds { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
  .find { display: flex; flex-direction: column; gap: 1px; padding: 8px 10px; background: var(--bg); border: 1px solid var(--rule); border-radius: 10px; min-width: 0; text-align: left; color: var(--ink); }
  button.find { cursor: pointer; }
  .find span { font: 700 10px var(--f-mono); letter-spacing: .08em; text-transform: uppercase; color: var(--muted); }
  .find b { font: 700 15px var(--f-mono); font-variant-numeric: tabular-nums; }
  .find small { font: 600 11px var(--f-mono); color: var(--muted); font-variant-numeric: tabular-nums; overflow-wrap: anywhere; }
  .find.scroll { border-color: var(--scroll); }
  .find.scroll span, .find.scroll b { color: var(--scroll); }
  .find.elite span { color: var(--t5); }
  .find.golden span { color: var(--gold); }
  .find.golden small { color: var(--gold); }
  .find.chest span, .find.shard span { color: var(--accent); }
  .find.atlas { border-color: var(--hero); }
  .find.atlas span, .find.atlas b { color: var(--hero); }
  .find.route span { color: var(--accent); }
  .find.retreat span { color: var(--enemy); }
  .find.pack { border-color: var(--gold); }
  .find.pack span, .find.pack b { color: var(--gold); }
  .find small em { font-style: normal; }
  .heroes { display: flex; flex-direction: column; }
  .hero { display: flex; align-items: baseline; gap: 10px; padding: 7px 0; border-top: 1px solid var(--rule); font: 600 12px var(--f-mono); font-variant-numeric: tabular-nums; }
  .hero:last-child { border-bottom: 1px solid var(--rule); }
  .hero b { font-size: 13px; }
  .lv { color: var(--muted); }
  .lv.up { color: var(--hero); }
  .xp { margin-left: auto; color: var(--hero); }
  .asc { color: var(--essence); font-weight: 700; }

  .chips { display: flex; flex-wrap: wrap; gap: 6px; }
  .news { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 5px; }
  .news li { display: flex; align-items: baseline; gap: 8px; font-size: 13px; }
  .news span { flex: none; min-width: 72px; font: 700 9px var(--f-mono); letter-spacing: .1em; text-transform: uppercase; color: var(--accent); }
  .news .boss span { color: var(--enemy); }
  .news .trophy span { color: var(--gold); }
  .news b { font: 600 12px var(--f-mono); }
  .jump { flex: 1; min-width: 0; display: flex; align-items: baseline; gap: 8px; text-align: left; background: none; border: 0; padding: 3px 0; cursor: pointer; font-size: 13px; }
  .jump b { flex: 1; min-width: 0; }
  .jump i { font: 700 14px var(--f-mono); font-style: normal; color: var(--accent); }
  .warn { margin: 0; font-size: 12px; color: var(--enemy); text-wrap: pretty; }
</style>
