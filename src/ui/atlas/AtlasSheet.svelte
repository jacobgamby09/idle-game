<script lang="ts">
  // Nodearket samler kamp, belønning og handlinger. At følge et mål ændrer ikke heltenes kø.
  import {
    ATLAS, RUNS, abilitiesOf, atlasBossId, atlasNode, bossDef, bossLevel, canChallenge, canQueue, canUpgradeNode, cardsUnlocked, challenge, clearKeyChance, conquered, fmt, heroStats, killXp, mobDef, mobLevels, nodeCost, nodeMax, nodeRank,
    nodeState, nodeTalent, packChance, queueNode, runLen, runLevel, setTarget, unqueueNode, upgradeNode, zdDef, type BossDef, type CardStat, type Hero, type MobDef,
  } from '../../core/index';
  import EnemyTags from '../EnemyTags.svelte';
  import { game, go, save, ui } from '../game.svelte';
  import Icon from '../Icon.svelte';
  import { STAT_HINT, cardStatText, foeName, itemName } from '../labels';
  import type { Screen } from '../screens';
  import SpriteIcon from '../SpriteIcon.svelte';
  import { toast } from '../toasts.svelte';
  import BossTag from '../BossTag.svelte';
  import { pathToNode, pinned, toggleTracking } from '../tracking.svelte';
  import AtlasPanel from './AtlasPanel.svelte';
  import { isBossNode, isDungeonNode, nodeIcon } from './art';
  import { HERO_HUES } from './draw';

  const node = $derived(atlasNode(ui.atlasNode ?? ATLAS.start));
  const st = $derived(nodeState(game, node.id));
  const fog = $derived(st === 'fog');
  const mark = $derived(node.size === 'landmark');
  /** En lille node: ét mob på ét level, som erobres med ét kill og derefter kommer igen (version 92). */
  const small = $derived(node.size === 'small');
  /** En Landmark-node, der åbner en Dungeon, hedder Dungeon i hovedet og siger, hvad Dungeonen åbner. */
  const dungeon = $derived(isDungeonNode(node));
  const got = $derived(st === 'conquered');
  const rank = $derived(nodeRank(game, node.id));
  const max = $derived(nodeMax(node));
  const foeId = $derived(mark ? atlasBossId(node) : node.id);
  const foe = $derived(mark ? bossDef(foeId) : mobDef(foeId));
  const len = $derived(mark ? 1 : runLen(node.id));
  /** Fjendens ægte level: spændet gennem runnet, eller vogterens ene level. */
  const level = $derived.by(() => {
    if (mark) return `Lv ${bossLevel(foe as BossDef)}`;
    const [a, b] = mobLevels(node.id, len);
    return a === b ? `Lv ${a}` : `Lv ${a}–${b}`;
  });
  const cost = $derived(nodeCost(game, node.id));
  const can = $derived(canUpgradeNode(game, node.id));
  const best = $derived(Math.min(len, game.runs.best[node.id] ?? 0));
  const clears = $derived(game.runs.clears[node.id] ?? 0);
  /** Kills på en lille node (den har intet run, så det er kills, der tælles). */
  const kills = $derived(game.kills[node.id] ?? 0);
  const pct = (v: number): string => `${+(v * 100).toFixed(2)}%`;
  /** Chancen for nodens gear pr. kill på en lille node, med heltens og kontoens gear drops regnet med ("12%"). */
  const dropPct = $derived.by(() => {
    const h = game.heroes[ui.hero] ?? game.heroes[0];
    if (!small || !h) return '';
    return `${+((foe as MobDef).drop.chance * heroStats(game, h).lootMult * 100).toFixed(1)}%`;
  });
  /** Chancen for en Key og en Booster Pack fra et clear på en Notable (0, til en Dungeon med Keys og Cards er åbne). */
  const keyPct = $derived(node.size === 'notable' ? clearKeyChance(game, node.id) : 0);
  const packPct = $derived(node.size === 'notable' && cardsUnlocked(game) ? packChance(game, 'notable') * (len / RUNS.len) : 0);
  /**
   * XP pr. kamp gennem runnet: fra det første møde til det sidste, med alt regnet med (mobbens level i runnet, startnodens tillæg, til den er erobret,
   * og kontoens Hero XP), så tallet er det, der tikker ind i banen. En Landmark-node er én kamp mod en vogter og har ikke noget spænd.
   */
  const xp = $derived.by(() => {
    const h = game.heroes[ui.hero] ?? game.heroes[0];
    if (mark || !h) return '';
    const n = (v: number): string => (v < 10 ? String(+v.toFixed(1)) : fmt(Math.round(v)));
    const a = n(killXp(game, h, node.id, 1)), b = n(killXp(game, h, node.id, runLevel(len, node.id)));
    return a === b ? a : `${a}–${b}`;
  });

  /** Talentet nu (trin 1, til noden er erobret) og på det næste trin, og kun tallet af det næste ("+6%"), så det kan stå efter en pil. */
  const fx = $derived(nodeTalent(node, Math.max(1, rank)));
  const nextFx = $derived(got && rank < max ? nodeTalent(node, rank + 1) : []);
  function short(stat: CardStat, v: number): string {
    if (stat === 'fast') return `${Math.round(v)}/${RUNS.len}`;
    const t = cardStatText(stat, v), m = /^[+−]?[\d.]+(%| s)?/.exec(t);
    return m ? m[0] : t;
  }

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
    if (setTarget(game, h, node.id)) { save(); toast(`<b>${h.name}</b> heads for ${node.name}`); close(); }
  }
  function queue(h: Hero) {
    if (h.queue.includes(node.id) ? unqueueNode(game, h, node.id) : queueNode(game, h, node.id)) save();
  }
  function fight(h: Hero) {
    if (!challenge(game, h, foeId)) return;
    save();
    close();
    go('battle', game.heroes.indexOf(h));
  }
  function upgrade() {
    if (upgradeNode(game, node.id)) save();
  }


  const pin = $derived(pinned(node.id));
  const next = $derived(st === 'beacon' ? pathToNode(node.id).find(id => !conquered(game, id)) : undefined);
  const kind = $derived(fog ? 'Unexplored' : dungeon ? 'Dungeon' : isBossNode(node) ? 'Ring boss' : mark ? 'Landmark' : small ? 'Encounter' : 'Notable');
  const multi = $derived(game.heroes.length > 1 && st !== 'beacon' && !(mark && got));
</script>

<AtlasPanel title="node-title" {close} focusKey={node.id}>
  <header>
    <div>
      <span class="kind" class:got>
        <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 0 9.8 6.2 16 8 9.8 9.8 8 16 6.2 9.8 0 8 6.2 6.2Z" /></svg>
        {kind}{#if got} · Conquered{/if}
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
      <!-- Kampen: figur, navn, ægte level, runnets længde og egenskaber. Til højre det bedste trin, eller hvor mange gange noden er klaret. -->
      <div class="foe">
        {#if !isBossNode(node)}<span class="fig"><SpriteIcon id={foeId} scale={1.6} /></span>{/if}
        <div class="ft">
          {#if !isBossNode(node)}<b>{foeName(foeId)}</b>{/if}
          <span class="lv">{level}</span>
          {#if mark}<BossTag />{/if}
          {#if !small}<span class="len">{mark ? 'One fight' : `${len} fights`}</span>{/if}
          <EnemyTags enemy={foe} tips />
        </div>
        {#if small}
          <!-- En lille node: ét kill erobrer den, og derefter tælles de kills, mobben har givet. -->
          <span class="prog" class:ok={got}>{#if got}<svg viewBox="0 0 12 10" aria-hidden="true"><path d="M1 5.2 4.3 8.5 11 1.5" /></svg><span>{kills ? `${fmt(kills)} ${kills === 1 ? 'kill' : 'kills'}` : 'Conquered'}</span>{:else}1 kill to conquer{/if}</span>
        {:else if !mark}
          <span class="prog" class:ok={clears > 0}>{#if clears > 0}<svg viewBox="0 0 12 10" aria-hidden="true"><path d="M1 5.2 4.3 8.5 11 1.5" /></svg><span>{`${clears} ${clears === 1 ? 'clear' : 'clears'}`}</span>{:else}Best {best}/{len}{/if}</span>
        {/if}
      </div>
      <!-- Det, noden giver ved et clear: gearet, en Notables tillæg til Clear Bonus, og chancen for en Booster Pack. -->
      <div class="loot">
        {#if node.drop}
          <span class="gear t{Math.min(5, node.drop.tier)}" title={small ? 'Chance of this gear from every kill' : 'From milestones and every clear'}><Icon name={node.drop.slot === 'weapon' ? 'sword' : node.drop.slot === 'armor' ? 'chest' : node.drop.slot} size={14} />{itemName(node.drop.slot, node.drop.tier)}{#if dropPct}<i> · {dropPct}</i>{/if}</span>
        {/if}
        {#if xp}<span class="lb xp" title={small ? 'Hero XP from each kill' : 'Hero XP from each fight, first to last'}>XP {xp} / {small ? 'kill' : 'fight'}</span>{/if}
        {#if keyPct > 0}
          <span class="lb keyc" title="Chance of a Key from a clear"><Icon name="key" size={14} />{pct(+keyPct.toFixed(4))} Key</span>
        {/if}
        {#if mark && !got}
          <span class="lb pk"><Icon name="cards" size={14} />{node.opens === 'cards' ? 'Starter Pack' : 'Booster Pack'}</span>
        {:else if packPct > 0}
          <span class="lb pk" title="Chance of a Booster Pack from a clear"><Icon name="cards" size={14} />{pct(+packPct.toFixed(4))} Pack</span>
        {/if}
      </div>
    {/if}

    {#if unlocks}<div class="unlocks">{unlocks}</div>{/if}
    {#if !mark}
      <div class="talent" class:got class:full={got && rank >= max}>
        <div class="tl">
          <span class="cap">Talent <i>{rank}/{max}</i></span>
          <b>
            {#each fx as f, i (f.stat)}
              <span class="fx">{cardStatText(f.stat, f.value)}{#if nextFx[i]}<i><span aria-hidden="true">→</span><span class="sr">next</span> {short(f.stat, nextFx[i]!.value)}</i>{/if}</span>
            {/each}
          </b>
          <small>{fx.map(f => STAT_HINT[f.stat]).join(' · ')}</small>
        </div>
        {#if got && rank < max}
          <button type="button" class="btn sm up" class:can disabled={!can} aria-label="Upgrade {node.name} for {fmt(cost)} Gold" onclick={upgrade}>
            Upgrade<span><Icon name="coin" size={13} />{fmt(cost)}</span>
          </button>
        {/if}
      </div>
    {/if}
  {:else}
    <p>Conquer a neighboring node to reveal this encounter.</p>
  {/if}

  <div class="actions" class:multi>
    <button class="btn track" type="button" aria-pressed={pin} disabled={fog && !pin} onclick={() => toggleTracking(node.id)}>
      <svg viewBox="0 0 20 20" aria-hidden="true">
        {#if pin}<path d="m3.5 10 4 4 9-9" />{:else}<path d="M4.5 3.5h11v14L10 14l-5.5 3.5z" />{/if}
      </svg>
      {pin ? 'Tracked' : 'Track goal'}
    </button>
    {#if st === 'beacon'}
      {#if next}<button type="button" class="btn primary act wide" onclick={() => { ui.atlasNode = next ?? null; }}>View next step →</button>{/if}
    {:else if mark && got}
      {#if opens?.to}<button type="button" class="btn primary act wide" onclick={shortcut}>{opens.label} ›</button>{/if}
    {:else}
      <div class="acts">
        {#each game.heroes as h, i (h.id)}
          {@const q = h.queue.indexOf(node.id)}
          <div class="arow">
            {#if multi}<span class="pip" style:background={HERO_HUES[i % HERO_HUES.length]} aria-hidden="true">{h.name.slice(0, 1)}</span>{/if}
            {#if mark}
              <button type="button" class="btn act wide primary" disabled={!canChallenge(game, h, foeId)} onclick={() => fight(h)}>Challenge with {h.name}</button>
            {:else}
              {#if !fog}
                <button type="button" class="btn act wide" class:primary={!here(h) && !busy(h)} disabled={busy(h) || here(h)} onclick={() => send(h)}>{busy(h) ? doing(h) : here(h) ? 'Here' : `Send ${h.name}`}</button>
              {/if}
              {#if q >= 0}
                <button type="button" class="btn act out" class:wide={fog} onclick={() => queue(h)} aria-label="Remove from {h.name}'s queue">Remove #{q + 1}</button>
              {:else if !got}
                <button type="button" class="btn act" class:wide={fog} disabled={!canQueue(game, h, node.id)} onclick={() => queue(h)} aria-label="Add to {h.name}'s queue">+ Queue{fog ? ` for ${h.name}` : ''}</button>
              {/if}
            {/if}
          </div>
        {/each}
      </div>
    {/if}
  </div>
</AtlasPanel>

<style>
  .sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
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
  .len { font: 600 12px var(--f-ui); color: var(--muted); white-space: nowrap; }
  .prog { display: inline-flex; align-items: center; gap: 6px; font: 700 12px var(--f-ui); color: var(--muted); font-variant-numeric: tabular-nums; white-space: nowrap; }
  .prog.ok { color: var(--teal); }
  .prog svg { width: 10px; height: 9px; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }

  .loot { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 12px; }
  .gear, .lb { display: inline-flex; align-items: center; gap: 5px; font: 700 12.5px var(--f-ui); white-space: nowrap; font-variant-numeric: tabular-nums; }
  .lb.xp { color: var(--xp); }
  .lb.keyc { color: var(--key); }
  .gear i { font-style: normal; font-weight: 600; opacity: .9; }
  .lb.pk { color: #d9ddf5; }
  .loot:empty { display: none; }
  .talent { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; gap: 10px; padding: 10px 0; border-block: 1px solid var(--edge); }
  .tl { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
  .cap { font: 700 10px var(--f-ui); letter-spacing: .14em; text-transform: uppercase; color: var(--muted); }
  .cap i { font-style: normal; letter-spacing: .02em; color: var(--ink); font-variant-numeric: tabular-nums; margin-left: 4px; }
  .talent.got .cap i { color: var(--hero); }
  .talent.full .cap i { color: var(--gold); }
  .tl b { display: flex; flex-wrap: wrap; gap: 0 10px; font: 700 15px var(--f-ui); color: var(--ink); }
  .talent.got .tl b { color: var(--hero); }
  .talent.full .tl b { color: var(--gold); }
  .fx { white-space: nowrap; }
  .fx i { font: 600 12.5px var(--f-ui); font-style: normal; color: var(--muted); margin-left: 6px; font-variant-numeric: tabular-nums; }
  .tl small { font: 500 12px/1.35 var(--f-ui); color: var(--muted); text-wrap: pretty; }
  .btn { min-height: 42px; padding: 7px; border-radius: 6px; border: 1px solid #465574; background: #1a2440; color: #e3e8fa; font: 700 13px var(--f-ui); }
  .btn.primary, .btn.up.can { background: var(--action); color: var(--on-accent); border-color: #efc887; box-shadow: inset 0 1px #fff3cd99; }
  .btn.up { display: inline-flex; flex-direction: column; align-items: center; gap: 1px; min-width: 86px; padding: 6px 11px; font-size: 12.5px; }
  .up span { display: inline-flex; align-items: center; gap: 4px; font-variant-numeric: tabular-nums; }
  .up:disabled { opacity: .7; cursor: not-allowed; }
  .actions, .arow { display: flex; align-items: stretch; gap: 9px; }
  .arow { align-items: center; }
  .acts { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 8px; }
  .multi { flex-direction: column; }
  .pip { flex: none; width: 22px; height: 22px; border-radius: 50%; display: grid; place-items: center; font: 700 12px var(--f-ui); color: #080f24; }
  .act { flex: none; }
  .act.wide { flex: 1; min-width: 0; }
  .act.out { color: var(--muted); }
  .track { display: inline-flex; gap: 6px; justify-content: center; align-items: center; min-width: 32%; }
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
