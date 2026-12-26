<script lang="ts">
  // Track goal er kun en markering. Først Start trail flytter helten.
  import {
    ATLAS, atlasNear, abilitiesOf, atlasBossId, atlasNode, bossDef, bossLevel, canChallenge, onTrail, planTrails, startTrail, stopTrail, notableShare, cardsUnlocked, challenge, clearKeyChance, conquered, fmt, heroStats, killXp, loadout, plunderDrops, mobDef, mobLevels, nodeRank,
    nodeState, nodeTalent, packChance, setTarget, zdDef, type BossDef, type Hero, type MobDef,
  } from '../../core/index';
  import EnemyTags from '../EnemyTags.svelte';
  import { game, go, save, ui } from '../game.svelte';
  import Icon from '../Icon.svelte';
  import { STAT_HINT, cardStatText, foeName, itemName } from '../labels';
  import type { Screen } from '../screens';
  import SpriteIcon from '../SpriteIcon.svelte';
  import { toast } from '../toasts.svelte';
  import BossTag from '../BossTag.svelte';
  import { pathToNode, previewTrail, trailChoice, pinned, toggleTracking } from '../tracking.svelte';
  import AtlasPanel from './AtlasPanel.svelte';
  import { isBossNode, isDungeonNode, nodeIcon } from './art';
  import { HERO_HUES } from './draw';

  const node = $derived(atlasNode(ui.atlasNode ?? ATLAS.start));
  const st = $derived(nodeState(game, node.id));
  const fog = $derived(st === 'fog');
  const mark = $derived(node.size === 'landmark');
  /** En Landmark-node, der åbner en Dungeon, hedder Dungeon i hovedet og siger, hvad Dungeonen åbner. */
  const dungeon = $derived(isDungeonNode(node));
  const got = $derived(st === 'conquered');
  const rank = $derived(nodeRank(game, node.id));
  const foeId = $derived(mark ? atlasBossId(node) : node.id);
  const foe = $derived(mark ? bossDef(foeId) : mobDef(foeId));
  const level = $derived('Lv ' + (mark ? bossLevel(foe as BossDef) : mobLevels(node.id, 1)[0]));
  const kills = $derived(game.kills[node.id] ?? 0);
  const pct = (v: number): string => `${+(v * 100).toFixed(2)}%`;
  const dropPct = $derived.by(() => {
    const h = game.heroes[ui.hero] ?? game.heroes[0];
    if (mark || !h) return '';
    if (!game.lifetime.kills) return '100%';
    const stats = heroStats(game, h), plunder = loadout(game, h, 'zones')?.plunder;
    const chance = (foe as MobDef).drop.chance * stats.lootMult * (plunder ? 1 + plunderDrops(plunder) * (1 + stats.ap) : 1);
    return pct(Math.min(1, chance));
  });
  const keyPct = $derived(node.size === 'notable' ? clearKeyChance(game, node.id) : 0);
  const packPct = $derived(node.size === 'notable' && cardsUnlocked(game) ? packChance(game, 'notable') * notableShare(game) : 0);
  const xp = $derived.by(() => {
    const h = game.heroes[ui.hero] ?? game.heroes[0];
    if (mark || !h) return '';
    const n = (v: number): string => (v < 10 ? String(+v.toFixed(1)) : fmt(Math.round(v)));
    return n(killXp(game, h, node.id, 1));
  });
  const fx = $derived(nodeTalent(node, Math.max(1, rank)));

  /** Det, en Landmark-node åbner, i få ord, og skærmen, genvejen fører til. */
  const OPENS: Record<string, { text: string; to?: Screen; label?: string }> = {
    cards: { text: 'Cards and the Starter Pack', to: 'cards', label: 'Open Cards' },
    mine: { text: 'Mining and The Forge', to: 'mining', label: 'Open Mining' },
    hero2: { text: 'A second hero', to: 'hero', label: 'Open Heroes' },
    deck: { text: 'One more deck slot', to: 'cards', label: 'Open Cards' },
    slot: { text: 'One more ability slot', to: 'abilities', label: 'Open Abilities' },
  };
  const opens = $derived.by(() => {
    if (!mark) return null;
    if (!node.opens) return { text: node.boss === 'warden-1' ? 'World 1 mastered' : `Ring ${node.band + 1}` } as { text: string; to?: Screen; label?: string };
    return OPENS[node.opens] ?? { text: `Dungeon: ${zdDef(node.opens as 'crypt').name}`, to: 'dungeons' as Screen, label: 'Open Dungeons' };
  });
  function shortcut() {
    const o = opens;
    if (!o?.to) return;
    if (node.opens === 'deck') ui.cards.tab = 'deck';
    if (o.to === 'dungeons' && node.opens && !(node.opens in OPENS)) ui.dungeon = node.opens as typeof ui.dungeon;
    if (o.to === 'abilities') ui.abilitySet = 'zones';
    close();
    go(o.to);
  }

  /** De abilities, Dungeonen gør til salg for Scrolls (version 89), som én linje: "Abilities: Shield Bash, Iron Skin". */
  const unlocks = $derived.by(() => {
    if (!dungeon) return '';
    const names = abilitiesOf(node.opens as 'crypt').map(a => a.name);
    return names.length ? `${node.opens === 'burrow' ? 'Abilities' : 'New abilities'}: ${names.join(', ')}` : '';
  });
  const close = () => { ui.atlasNode = null; };
  /** En helt i et bossforsøg, mod en Mine Boss eller i en Dungeon kan ikke flyttes, før det er slut. Knappen siger, hvad den er i gang med. */
  const busy = (h: Hero): boolean => h.fight.mode === 'boss' || h.fight.mode === 'dungeon' || (h.fight.mode === 'mine' && !!h.fight.boss);
  function doing(h: Hero): string {
    const f = h.fight;
    if (f.mode === 'mine') return `${h.name} · Mine Boss`;
    if (f.delve) return `${h.name} · ${zdDef(f.delve).name}`;
    if (f.mode === 'boss' && f.boss) return `${h.name} · ${bossDef(f.boss).name}`;
    return `${h.name} is busy`;
  }
  const here = (h: Hero): boolean => h.target === node.id && h.fight.mode === 'farm';
  function send(h: Hero) {
    if (!setTarget(game, h, node.id)) return;
    save();
    if (got) {
      toast(`<b>${h.name}</b> farms ${node.name}`);
      close();
    }
  }
  const options = $derived(planTrails(game, node.id));
  const trail = $derived(previewTrail(node.id));
  const following = $derived(game.heroes.filter(h => onTrail(h) && (h.target === node.id || h.queue.includes(node.id))));
  function begin(h: Hero) {
    if (!trail || !startTrail(game, h, node.id, trail)) return;
    save();
    toast(`<b>${h.name}</b> · Trail to ${node.name}`);
    close();
  }
  function stop(h: Hero) {
    stopTrail(h);
    save();
    toast(`<b>${h.name}</b> stays at ${atlasNode(h.target).name}`);
  }
  function fight(h: Hero) {
    if (!challenge(game, h, foeId)) return;
    save();
    close();
    go('battle', game.heroes.indexOf(h));
  }
  const pin = $derived(pinned(node.id));
  const next = $derived(got
    ? atlasNear(node.id).find(id => !conquered(game, id))
    : pathToNode(node.id).find(id => !conquered(game, id)));
  const kind = $derived(fog ? 'Unexplored' : dungeon ? 'Dungeon' : isBossNode(node) ? 'Ring boss' : mark ? 'Landmark' : 'One enemy');
  const multi = $derived(game.heroes.length > 1);
</script>

<AtlasPanel title="node-title" {close} focusKey={node.id}>
  <header>
    <div>
      <span class="kind" class:got>
        <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 0 9.8 6.2 16 8 9.8 9.8 8 16 6.2 9.8 0 8 6.2 6.2Z" /></svg>
        {got ? '✓ Cleared' : kind}
      </span>
      <h2 id="node-title">{fog ? 'Unknown node' : node.name}</h2>
      {#if mark}
        <span class="opens">{got ? 'Opened' : 'Opens'} <b>{opens?.text}</b></span>
      {/if}
    </div>
    {#if !fog}
      <div class="portrait" class:boss={isBossNode(node)}>
        <img src={nodeIcon(node)} alt="" />
      </div>
    {/if}
  </header>

  {#if !fog}
    {#if st !== 'beacon'}
      <div class="foe">
        {#if !isBossNode(node)}<span class="fig"><SpriteIcon id={foeId} scale={1.6} /></span>{/if}
        <div class="ft">
          {#if !isBossNode(node)}<b>{foeName(foeId)}</b>{/if}
          <span class="lv">{level}</span>
          {#if mark}<BossTag />{/if}
          <EnemyTags enemy={foe} tips />
        </div>
        {#if got && !mark}<span class="prog">{fmt(kills)} {kills === 1 ? 'win' : 'wins'}</span>{/if}
      </div>
      {#if mark && !got}
        <div class="loot"><span class="lb pk"><Icon name="cards" size={14} />{node.opens === 'cards' ? 'Starter Pack' : 'Booster Pack'}</span></div>
      {/if}
    {/if}

    {#if unlocks}<div class="unlocks">{unlocks}</div>{/if}
    {#if !mark}
      <div class="rewards">
        <div class="line" title={fx.map(f => STAT_HINT[f.stat]).join(' · ')}>
          <span>{got ? 'Permanent bonus' : 'First victory'}</span>
          <b>{fx.map(f => cardStatText(f.stat, f.value)).join(' · ')}{got ? '' : ' forever'}</b>
        </div>
        <div class="line"><span>Each win</span><strong>+{xp} XP · Gold</strong></div>
        <div class="loot">
          {#if node.drop}
            <span class="gear t{Math.min(5, node.drop.tier)}"><Icon name={node.drop.slot === 'weapon' ? 'sword' : node.drop.slot === 'armor' ? 'chest' : node.drop.slot} size={14} />{itemName(node.drop.slot, node.drop.tier)}<i> · {dropPct}</i></span>
          {/if}
          {#if keyPct > 0}<span class="lb keyc"><Icon name="key" size={14} />{pct(keyPct)} Key</span>{/if}
          {#if packPct > 0}<span class="lb pk"><Icon name="cards" size={14} />{pct(packPct)} Pack</span>{/if}
        </div>
      </div>
    {/if}
  {:else if !trail}
    <p>Win a fight on a neighboring node to reveal this encounter.</p>
  {/if}

  {#each following as h (h.id)}
    <div class="line">
      <span>{h.name} · Trail · {h.queue.length + 1} left</span>
      <button type="button" class="btn" onclick={() => stop(h)}>Stop trail</button>
    </div>
  {/each}
  {#if trail}
    <div class="paths">
      {#each options as path (path[0])}
        {@const first = atlasNode(path[0]!)}
        <button type="button" class="btn choice" aria-pressed={path[0] === trail[0]}
          onclick={() => { trailChoice.destination = node.id; trailChoice.first = first.id; }}>
          {path[0] === trail[0] ? '✓ ' : ''}Via {first.name}
          <small>{nodeTalent(first, 1).map(f => cardStatText(f.stat, f.value)).join(' · ')}</small>
        </button>
      {/each}
    </div>
    <p>{mark ? 'Stops before the ' + (isBossNode(node) ? 'boss' : 'guardian') + '. Challenge manually.' : 'Your hero stays here to farm after the last fight.'}</p>
  {/if}

  <div class="actions">
    {#if !fog}
    <button class="btn track" class:compact={got && !mark} type="button" aria-pressed={pin} aria-label={pin ? 'Untrack goal' : 'Track goal'} onclick={() => toggleTracking(node.id)}>
      <svg viewBox="0 0 20 20" aria-hidden="true">
        {#if pin}<path d="m3.5 10 4 4 9-9" />{:else}<path d="M4.5 3.5h11v14L10 14l-5.5 3.5z" />{/if}
      </svg>
      {#if !got || mark}{pin ? 'Tracked' : 'Track goal'}{/if}
    </button>
    {/if}
    {#if (st === 'beacon' || fog) && !trail}
      {#if next}<button type="button" class="btn primary act wide" onclick={() => { ui.atlasNode = next ?? null; }}>View next step →</button>{/if}
    {:else if mark && got}
      {#if opens?.to}<button type="button" class="btn primary act wide" onclick={shortcut}>{opens.label} ›</button>{/if}
    {:else}
      <div class="acts">
        {#each game.heroes as h, i (h.id)}
          <div class="arow">
            {#if multi}<span class="pip" style:background={HERO_HUES[i % HERO_HUES.length]} aria-hidden="true">{h.name.slice(0, 1)}</span>{/if}
            {#if trail}
              <button type="button" class="btn act wide primary" disabled={busy(h) || onTrail(h)} onclick={() => begin(h)}>
                {busy(h) ? doing(h) : onTrail(h) ? h.name + ' on trail' : (multi ? h.name : 'Start trail') + ' · ' + trail.length + (trail.length === 1 ? ' fight' : ' fights')}
              </button>
            {:else if mark}
              <button type="button" class="btn act wide primary" disabled={!canChallenge(game, h, foeId)} onclick={() => fight(h)}>Challenge with {h.name}</button>
            {:else}
              <button type="button" class="btn act wide" class:primary={!got && !here(h) && !busy(h)} disabled={busy(h) || here(h)} onclick={() => send(h)}>
                {busy(h) ? doing(h) : here(h) ? got ? 'Farming here' : 'Fighting…' : got ? multi ? 'Farm · ' + h.name : 'Farm here' : multi ? 'Fight · ' + h.name : 'Fight ' + foeName(foeId)}
              </button>
            {/if}
          </div>
        {/each}
      </div>
      {#if got && next}
        <button type="button" class="btn primary act wide" onclick={() => { ui.atlasNode = next ?? null; }}>Next target ›</button>
      {/if}
    {/if}
  </div>
</AtlasPanel>

<style>
  header { display: flex; justify-content: space-between; align-items: center; gap: 8px; padding-right: 28px; }
  .kind { display: flex; align-items: center; gap: 6px; font: 700 11px/1.2 var(--f-ui); letter-spacing: .13em; text-transform: uppercase; color: var(--gold); }
  .kind.got { color: var(--teal); }
  .kind svg { flex: none; width: 13px; height: 13px; fill: currentColor; }
  h2 { margin: 4px 0 0; font: 600 26px/1.06 var(--f-title); color: var(--ink); letter-spacing: -.02em; text-transform: none; }
  .opens, .unlocks, p { display: block; margin: 5px 0 0; font: 500 13px/1.35 var(--f-ui); color: #c7d2ea; }
  .opens b { font-weight: 700; color: var(--ink); }
  .portrait { flex: none; width: 45px; height: 45px; border-radius: 50%; overflow: hidden; }
  .portrait.boss { width: 74px; height: 74px; overflow: visible; filter: drop-shadow(0 0 12px #f1935924); }
  .portrait img { display: block; width: 100%; height: 100%; object-fit: contain; image-rendering: pixelated; }
  .foe, .ft { display: flex; flex-wrap: wrap; align-items: center; gap: 5px 8px; }
  .ft { flex: 1; min-width: 90px; }
  .ft b { font: 700 13px var(--f-ui); }
  .fig { flex: none; display: grid; place-items: center; width: 37px; height: 37px; }
  .lv { font: 700 12px var(--f-ui); color: var(--ink); background: #070d2277; border-radius: 4px; padding: 2px 6px; white-space: nowrap; font-variant-numeric: tabular-nums; }
  .prog { color: var(--teal); font: 700 12px var(--f-ui); }
  .rewards { display: grid; gap: 8px; padding: 11px 0; border-block: 1px solid var(--edge); }
  .line { display: flex; justify-content: space-between; gap: 8px; align-items: center; font: 600 13px/1.3 var(--f-ui); color: #c7d2ea; }
  .line b { color: var(--teal); text-align: right; }
  .line strong { color: var(--gold); }
  .paths { display: flex; gap: 8px; }
  .choice { flex: 1; }
  .choice small { display: block; font-size: 12px; margin-top: 3px; }
  .choice[aria-pressed="true"] { border-color: var(--gold); color: var(--gold); background: #e7af5320; }
  .loot { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 12px; }
  .gear, .lb { display: inline-flex; align-items: center; gap: 5px; font: 700 12.5px var(--f-ui); white-space: nowrap; font-variant-numeric: tabular-nums; }
  .lb.keyc { color: var(--key); }
  .gear i { font-style: normal; font-weight: 600; opacity: .9; }
  .lb.pk { color: #d9ddf5; }
  .loot:empty { display: none; }
  .btn { min-height: 42px; padding: 7px; border-radius: 6px; border: 1px solid #465574; background: #1a2440; color: #e3e8fa; font: 700 13px var(--f-ui); }
  .btn.primary { background: var(--action); color: var(--on-accent); border-color: #efc887; box-shadow: inset 0 1px #fff3cd99; }
  .actions, .arow { display: flex; align-items: stretch; gap: 9px; }
  .arow { align-items: center; }
  .acts { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 8px; }
  .multi { flex-direction: column; }
  .pip { flex: none; width: 22px; height: 22px; border-radius: 50%; display: grid; place-items: center; font: 700 12px var(--f-ui); color: #080f24; }
  .act { flex: none; }
  .act.wide { flex: 1; min-width: 0; }
  .track { display: inline-flex; gap: 6px; justify-content: center; align-items: center; min-width: 32%; }
  .track.compact { min-width: 40px; }
  .track:only-child { flex: 1; }
  .track[aria-pressed="true"] { border-color: #b4995f9e; color: var(--gold); }
  .track svg { width: 16px; height: 16px; stroke: currentColor; stroke-width: 1.7; stroke-linecap: round; stroke-linejoin: round; fill: none; }
  @media (max-width: 360px) {
    .btn { font-size: 12px; }
    .track { gap: 4px; }
    .actions, .arow { gap: 6px; }
    .kind { font-size: 10px; letter-spacing: .08em; }
  }
</style>
