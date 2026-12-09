<script lang="ts">
  // Nodens ark på Atlas (ui.atlasNode), strammet op i version 85, så det fylder mindst muligt:
  //  - hovedet på én linje: nodens ikon, navn, et diskret mærke for Notable og Landmark, og et lille kryds
  //  - kamp-rækken: fjendens figur, navn, dens ægte Mob Level, runnets længde og dens egenskaber (et tryk forklarer en egenskab), og til højre Best eller clears
  //  - loot-linjen: gearet, XP pr. kamp, og på en Notable chancen for en Key og en Booster Pack pr. clear
  // Version 92: de fire slags noder vises hver på sin måde. En lille node er ét mob på ét level ("Lv 11"), "1 kill to conquer" eller "✓ N kills",
  // gearet med sin dropchance ("Sword T1 · 12%") og "XP 14 / kill". En Notable er en gauntlet ("15 fights", "Best 6/15") med Keys og Packs.
  //  - talent-boksen: trinnet, det, noden giver (og det næste trin), én linje om, hvad det gør, og den gyldne Upgrade-knap
  //  - handlingerne nederst: en række pr. helt med Send (helten går derhen nu, og dens kø ryddes) og Queue (noden lægges sidst i heltens rute-kø, eller tages ud igen)
  // En Landmark-node har Challenge i stedet, og når den er erobret, en genvej til det, den åbnede. En node i tågen viser ingenting om sig selv, men kan lægges i kø.
  import {
    ATLAS, RUNS, abilitiesOf, atlasBossId, atlasNode, bossDef, bossLevel, canChallenge, canQueue, canUpgradeNode, cardsUnlocked, challenge, clearKeyChance, fmt, heroStats, killXp, mobDef, mobLevels, nodeCost, nodeMax, nodeRank,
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
  import { isDungeonNode, nodeIcon } from './art';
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
    if (!node.opens) return { text: node.boss === 'warden-1' ? 'World 1 mastered' : 'The next ring of the Atlas' } as { text: string; to?: Screen; label?: string };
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
    go('battle');
  }
  function upgrade() {
    if (upgradeNode(game, node.id)) save();
  }

  let first: HTMLElement | undefined = $state();
  $effect(() => { void node.id; first?.focus(); });
</script>

<svelte:window onkeydown={e => { if (e.key === 'Escape') close(); }} />

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div class="scrim" onclick={e => { if (e.target === e.currentTarget) close(); }}>
  <div class="sheet" role="dialog" aria-modal="true" aria-labelledby="node-title">
    <span class="grip" aria-hidden="true"></span>
    <div class="head">
      <span class="medal" class:mark class:fog class:open={st === 'open'} class:full={got && rank >= max} class:got>
        {#if !fog}<img src={nodeIcon(node)} alt="" />{/if}
      </span>
      <b id="node-title">{fog ? 'Unknown node' : node.name}</b>
      {#if !fog && node.size !== 'small'}<span class="kind" class:mark class:dg={dungeon}>{dungeon ? 'Dungeon' : mark ? 'Landmark' : 'Notable'}</span>{/if}
      <button type="button" class="x" bind:this={first} onclick={close} aria-label="Close">
        <svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2 2l8 8M10 2l-8 8" /></svg>
      </button>
    </div>

    {#if !fog}
      {#if st !== 'beacon'}
        <!-- Kampen: figur, navn, ægte level, runnets længde og egenskaber. Til højre det bedste trin, eller hvor mange gange noden er klaret. -->
        <div class="foe">
          <span class="fig"><SpriteIcon id={foeId} scale={2} /></span>
          <div class="ft">
            <b>{foeName(foeId)}</b>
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

      <!-- Talentet: det, noden giver nu, pilen til det næste trin, og én linje om, hvad det gør. En Landmark-node åbner noget i stedet. -->
      <div class="talent" class:got class:full={got && rank >= max}>
        {#if mark}
          <div class="tl"><span class="cap">{got ? 'Opened' : 'Opens'}</span><b>{opens?.text}</b>{#if unlocks}<small>{unlocks}</small>{/if}</div>
          {#if got && opens?.to}<button type="button" class="btn sm go" onclick={shortcut}>{opens.label} ›</button>{/if}
        {:else}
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
        {/if}
      </div>
    {/if}

    <!-- Handlingerne: en række pr. helt. Send (nu) og Queue (efter det, helten er i gang med). En Landmark-node, der kan angribes, har Challenge. -->
    {#if st !== 'beacon' && !(mark && got)}
      <div class="acts">
        {#each game.heroes as h, i (h.id)}
          {@const q = h.queue.indexOf(node.id)}
          <div class="arow">
            <span class="pip" style:background={HERO_HUES[i % HERO_HUES.length]} aria-hidden="true">{h.name.slice(0, 1)}</span>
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
</div>

<style>
  .scrim { position: absolute; inset: 0; padding-top: var(--safe-t); z-index: 35; display: flex; align-items: flex-end; background: rgba(8, 7, 18, .38); animation: fade .16s ease-out; }
  .sheet { width: 100%; max-height: 78%; overflow-y: auto; display: flex; flex-direction: column; gap: 9px; padding: 7px var(--gutter-r) calc(13px + var(--safe-b)) var(--gutter-l); background: var(--surface); border-top: 1.5px solid var(--ink); border-radius: 18px 18px 0 0; animation: rise .22s cubic-bezier(.2, .9, .3, 1); }
  @keyframes fade { from { opacity: 0; } }
  @keyframes rise { from { transform: translateY(60%); } }
  @media (prefers-reduced-motion: reduce) { .scrim, .sheet { animation: none; } }
  .grip { align-self: center; width: 40px; height: 4px; border-radius: 2px; background: var(--rule); }
  .sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }

  /* Hovedet på én linje: ikon, navn, et diskret mærke og krydset. */
  .head { display: flex; align-items: center; gap: 9px; min-height: 32px; }
  /* Nodens ikon som på kortet: en cirkel, eller en diamant for en Landmark-node, med kant i nodens tilstand. */
  .medal { flex: none; width: 30px; height: 30px; border-radius: 50%; border: 2px solid var(--rule); background: #1b1838; overflow: hidden; display: grid; place-items: center; }
  .medal img { width: 100%; height: 100%; object-fit: cover; image-rendering: pixelated; }
  .medal.mark { border-radius: 7px; rotate: 45deg; width: 25px; height: 25px; margin: 0 3px; }
  .medal.mark img { rotate: -45deg; scale: 1.25; }
  .medal.open { border-color: #ff5d6c; box-shadow: 0 0 10px rgba(255, 93, 108, .5); }
  .medal.got { border-color: var(--hero); box-shadow: 0 0 10px color-mix(in srgb, var(--hero) 45%, transparent); }
  .medal.full, .medal.mark:not(.open):not(.fog) { border-color: var(--gold); box-shadow: 0 0 10px color-mix(in srgb, var(--gold) 45%, transparent); }
  .head b { min-width: 0; font: 700 15.5px var(--f-mono); font-stretch: 100%; letter-spacing: .01em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .kind { flex: none; font: 700 8.5px var(--f-mono); letter-spacing: .12em; text-transform: uppercase; color: var(--muted); border: 1px solid var(--rule); border-radius: 5px; padding: 2px 5px; }
  .kind.mark { color: var(--gold); border-color: color-mix(in srgb, var(--gold) 45%, transparent); }
  .kind.dg { color: var(--key); border-color: color-mix(in srgb, var(--key) 55%, transparent); background: color-mix(in srgb, var(--key) 10%, transparent); }
  .x { flex: none; margin-left: auto; width: 30px; height: 30px; display: grid; place-items: center; border-radius: 50%; border: 1px solid var(--rule); background: color-mix(in srgb, var(--bg) 60%, transparent); color: var(--ink); cursor: pointer; }
  .x svg { width: 11px; height: 11px; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; }

  /* Kamp-rækken. Navn, level, længde og egenskaber står på én linje og brydes kun, når skærmen er for smal. */
  .foe { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; align-items: center; gap: 9px; }
  .fig { display: grid; place-items: center; width: 38px; height: 38px; border-radius: 9px; background: color-mix(in srgb, var(--bg) 70%, transparent); overflow: hidden; }
  .ft { display: flex; flex-wrap: wrap; align-items: center; gap: 3px 8px; min-width: 0; }
  .ft b { font: 700 13px var(--f-mono); white-space: nowrap; }
  .lv { font: 700 11.5px var(--f-mono); color: var(--ink); background: color-mix(in srgb, var(--enemy) 16%, transparent); border-radius: 5px; padding: 1px 6px; white-space: nowrap; font-variant-numeric: tabular-nums; }
  .len { font: 600 11px var(--f-mono); color: var(--muted); white-space: nowrap; }
  .prog { display: inline-flex; align-items: center; gap: 6px; font: 700 11px var(--f-mono); color: var(--muted); font-variant-numeric: tabular-nums; white-space: nowrap; }
  .prog.ok { color: var(--hero); }
  .prog svg { width: 10px; height: 9px; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }

  /* Loot-linjen: gearet som et lille mærke i tierens farve, og resten som ren tekst. */
  .loot { display: flex; flex-wrap: wrap; align-items: center; gap: 5px 10px; }
  .gear { display: inline-flex; align-items: center; gap: 5px; font: 700 11.5px var(--f-mono); border: 1px solid color-mix(in srgb, currentColor 55%, transparent); border-radius: 6px; padding: 2px 7px 2px 5px; white-space: nowrap; }
  .lb { display: inline-flex; align-items: center; gap: 4px; font: 600 12px var(--f-ui); white-space: nowrap; font-variant-numeric: tabular-nums; }
  .lb.xp { color: var(--xp); font-weight: 700; }
  .lb.gold { color: var(--gold); }
  .lb.keyc { color: var(--key); }
  .gear i { font-style: normal; font-weight: 600; opacity: .85; }
  .lb.pk { color: #d9d2f5; }
  .loot:empty { display: none; }

  /* Talent-boksen er det fremhævede: mint, når noden er erobret, og guld, når den er fyldt ud. */
  .talent { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; gap: 10px; padding: 9px 11px; border: 1.5px solid var(--rule); border-radius: 12px; background: color-mix(in srgb, var(--bg) 55%, transparent); }
  .talent.got { border-color: var(--hero); background: color-mix(in srgb, var(--hero) 7%, var(--bg)); }
  .talent.full { border-color: var(--gold); background: color-mix(in srgb, var(--gold) 7%, var(--bg)); }
  .tl { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
  .cap { font: 700 9px var(--f-mono); letter-spacing: .14em; text-transform: uppercase; color: var(--muted); }
  .cap i { font-style: normal; letter-spacing: .02em; color: var(--ink); font-variant-numeric: tabular-nums; margin-left: 4px; }
  .talent.got .cap i { color: var(--hero); }
  .talent.full .cap i { color: var(--gold); }
  .tl b { display: flex; flex-wrap: wrap; gap: 0 10px; font: 700 15px var(--f-ui); color: var(--ink); }
  .talent.got .tl b { color: var(--hero); }
  .talent.full .tl b { color: var(--gold); }
  .fx { white-space: nowrap; }
  .fx i { font: 600 12.5px var(--f-ui); font-style: normal; color: var(--muted); margin-left: 6px; font-variant-numeric: tabular-nums; }
  .tl small { font: 500 11.5px/1.35 var(--f-ui); color: var(--muted); text-wrap: pretty; }
  .up { display: inline-flex; flex-direction: column; align-items: center; gap: 1px; min-width: 86px; padding: 6px 11px; font: 700 12px var(--f-mono); border-color: color-mix(in srgb, var(--gold) 45%, var(--rule)); color: var(--muted); }
  .up span { display: inline-flex; align-items: center; gap: 4px; font-variant-numeric: tabular-nums; }
  .up.can { background: var(--gold); border-color: var(--gold); color: #181330; box-shadow: 0 0 12px color-mix(in srgb, var(--gold) 35%, transparent); }
  .up:disabled { opacity: 1; cursor: not-allowed; }
  .go { white-space: nowrap; }

  /* Handlingerne: kun knapper. Heltens farvede prik siger, hvem rækken gælder. */
  .acts { display: flex; flex-direction: column; gap: 7px; }
  .arow { display: flex; align-items: center; gap: 8px; }
  .pip { flex: none; width: 22px; height: 22px; border-radius: 50%; display: grid; place-items: center; font: 700 11px var(--f-mono); color: #0c0b19; }
  .act { flex: none; padding: 9px 13px; font: 700 12.5px var(--f-mono); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .act.wide { flex: 1; min-width: 0; }
  .act.out { border-color: var(--rule); color: var(--muted); }
</style>
