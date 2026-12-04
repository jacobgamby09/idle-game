<script lang="ts">
  // Nodens ark på Atlas (ui.atlasNode): alt det, kortet ikke viser. Øverst nodens navn og slags, så fjenden med figur, navn og egenskaber,
  // det gear, noden dropper, og chancen for en Booster Pack, og den fremhævede talent-boks med det, noden giver nu og på næste trin,
  // og knappen, der løfter den for Gold. Nederst en række pr. helt: Send (helten går derhen nu, og dens kø ryddes) og Queue (noden lægges
  // sidst i heltens rute-kø, eller tages ud igen). En Landmark-node har Challenge i stedet, og når den er erobret, en genvej til det, den åbnede.
  // En node i tågen viser ingenting om sig selv, men kan lægges i kø, når den ligger på heltens rute.
  import {
    ATLAS, RUNS, atlasBossId, atlasNode, bossDef, canChallenge, canQueue, canUpgradeNode, cardsUnlocked, challenge, fmt, mobDef, nodeCost, nodeMax, nodeRank,
    nodeState, nodeTalent, packChance, queueNode, runLen, runLevel, setTarget, unqueueNode, upgradeNode, zdDef, type AtlasNode, type Hero,
  } from '../../core/index';
  import EnemyTags from '../EnemyTags.svelte';
  import { game, go, save, ui } from '../game.svelte';
  import Icon from '../Icon.svelte';
  import { cardStatText, foeName, itemName } from '../labels';
  import type { Screen } from '../screens';
  import SpriteIcon from '../SpriteIcon.svelte';
  import { toast } from '../toasts.svelte';
  import { nodeIcon } from './art';
  import { HERO_HUES } from './draw';

  const node = $derived(atlasNode(ui.atlasNode ?? ATLAS.start));
  const st = $derived(nodeState(game, node.id));
  const fog = $derived(st === 'fog');
  const mark = $derived(node.size === 'landmark');
  const rank = $derived(nodeRank(game, node.id));
  const max = $derived(nodeMax(node));
  const foeId = $derived(mark ? atlasBossId(node) : node.id);
  const foe = $derived(mark ? bossDef(foeId) : mobDef(foeId));
  const len = $derived(mark ? 1 : runLen(node.id));
  const kind = $derived(fog ? 'In the fog' : mark ? 'Landmark · one fight' : node.size === 'notable' ? `Notable · ${len} fights` : `Node · ${len} fights`);
  const cost = $derived(nodeCost(game, node.id));
  const can = $derived(canUpgradeNode(game, node.id));
  const best = $derived(Math.min(len, game.runs.best[node.id] ?? 0));
  const clears = $derived(game.runs.clears[node.id] ?? 0);
  const pct = (v: number): string => `${+(v * 100).toFixed(2)}%`;

  /** Det, en Landmark-node åbner, i få ord, og skærmen, genvejen fører til. */
  const OPENS: Record<string, { text: string; to?: Screen; label?: string }> = {
    cards: { text: 'Cards and the Starter Pack', to: 'cards', label: 'Open Cards' },
    mine: { text: 'Mining and The Forge', to: 'mining', label: 'Open Mining' },
    hero2: { text: 'A second hero', to: 'hero', label: 'Open Heroes' },
    deck: { text: 'One more deck slot', to: 'cards', label: 'Open Cards' },
    slot: { text: 'One more ability slot', to: 'abilities', label: 'Open Abilities' },
    burrow: { text: 'Mossy Burrow and Abilities', to: 'dungeons', label: 'Open Dungeons' },
  };
  const opens = $derived.by(() => {
    if (!mark) return null;
    if (!node.opens) return { text: node.boss === 'warden-1' ? 'World 1 mastered' : 'The next ring of the Atlas' } as { text: string; to?: Screen; label?: string };
    return OPENS[node.opens] ?? { text: zdDef(node.opens as 'crypt').name, to: 'dungeons' as Screen, label: 'Open Dungeons' };
  });
  function shortcut() {
    const o = opens;
    if (!o?.to) return;
    if (node.opens === 'deck') ui.cards.tab = 'deck';
    if (o.to === 'dungeons' && node.opens && !(node.opens in OPENS && node.opens !== 'burrow')) ui.dungeon = node.opens as typeof ui.dungeon;
    if (o.to === 'abilities') ui.abilitySet = 'zones';
    close();
    go(o.to);
  }

  const close = () => { ui.atlasNode = null; };
  /** Hvor helten er lige nu, i få ord. */
  function where(h: Hero): string {
    const f = h.fight;
    if (f.mode === 'mine') return f.boss ? 'Mine Boss' : 'In the mine';
    if (f.delve) return zdDef(f.delve).name;
    if (f.mode === 'boss' && f.boss) return bossDef(f.boss).name;
    return atlasNode(h.target).name;
  }
  /** En helt i et bossforsøg, mod en Mine Boss eller i en Dungeon kan ikke flyttes, før det er slut. */
  const busy = (h: Hero): boolean => h.fight.mode === 'boss' || h.fight.mode === 'dungeon' || (h.fight.mode === 'mine' && !!h.fight.boss);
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
      <span class="medal" class:mark class:fog class:open={st === 'open'} class:full={st === 'conquered' && rank >= max} class:got={st === 'conquered'}>
        {#if !fog}<img src={nodeIcon(node)} alt="" />{/if}
      </span>
      <div class="ht">
        <b id="node-title">{fog ? 'Unknown node' : node.name}</b>
        <span>{kind}</span>
      </div>
      <button type="button" class="btn sm" bind:this={first} onclick={close}>Close</button>
    </div>

    {#if !fog}
      {#if st !== 'beacon'}
        <!-- Fjenden: figur, navn, levels i runnet og egenskaber. -->
        <div class="foe">
          <span class="fig"><SpriteIcon id={foeId} scale={2} /></span>
          <div class="ft">
            <b>{foeName(foeId)}{#if !mark}<small>Lv 1–{runLevel(len, node.id)}</small>{/if}</b>
            <EnemyTags enemy={foe} plain />
          </div>
          {#if !mark}
            <span class="prog" class:ok={clears > 0}>{clears > 0 ? `${clears} ${clears === 1 ? 'clear' : 'clears'}` : `Best ${best}/${len}`}</span>
          {/if}
        </div>
        <!-- Det, noden dropper: gear ved hvert clear (og en chance pr. kill), og en chance for en Booster Pack. -->
        <div class="loot">
          {#if node.drop}
            <span class="li"><Icon name={node.drop.slot === 'weapon' ? 'sword' : node.drop.slot === 'armor' ? 'chest' : node.drop.slot} size={16} /><b class="tier t{Math.min(5, node.drop.tier)}">{itemName(node.drop.slot, node.drop.tier)}</b><small>every clear</small></span>
          {/if}
          {#if mark && st !== 'conquered'}
            <span class="li"><Icon name="cards" size={16} /><b>{node.opens === 'cards' ? 'Starter Pack' : 'Booster Pack'}</b><small>first win</small></span>
          {:else if !mark && cardsUnlocked(game)}
            <span class="li"><Icon name="cards" size={16} /><b>Booster Pack</b><small>{pct(packChance(game, node.size === 'notable' ? 'notable' : 'small'))} a clear</small></span>
          {/if}
          {#if node.size === 'notable'}
            <!-- En Notable giver mere ved hvert clear: mere Gold i Clear Bonus og større chance for en Key. -->
            <span class="li"><Icon name="coin" size={16} /><b>Clear Bonus</b><small>+{Math.round((ATLAS.notable.gold - 1) * 100)}% Gold · +{Math.round((ATLAS.notable.key - 1) * 100)}% Keys</small></span>
          {/if}
        </div>
      {/if}

      <!-- Talentet: det, noden giver nu, og det næste trin. En Landmark-node åbner noget i stedet. -->
      <div class="talent" class:got={st === 'conquered'} class:full={st === 'conquered' && rank >= max}>
        {#if mark}
          <div class="tl"><span class="cap">{st === 'conquered' ? 'Opened' : 'Opens'}</span><b>{opens?.text}</b></div>
          {#if st === 'conquered' && opens?.to}<button type="button" class="btn sm go" onclick={shortcut}>{opens.label} ›</button>{/if}
        {:else}
          <div class="tl">
            <span class="cap">Talent <i>{rank}/{max}</i></span>
            <b>{nodeTalent(node, Math.max(1, rank)).map(f => cardStatText(f.stat, f.value)).join(' · ')}</b>
            {#if rank === 0}
              <small>{max}/{max} · {nodeTalent(node, max).map(f => cardStatText(f.stat, f.value)).join(' · ')}</small>
            {:else if rank < max}
              <small>Next · {nodeTalent(node, rank + 1).map(f => cardStatText(f.stat, f.value)).join(' · ')}</small>
            {/if}
          </div>
          {#if st === 'conquered' && rank < max}
            <button type="button" class="btn sm up" class:can disabled={!can} aria-label="Upgrade {node.name} for {fmt(cost)} Gold" onclick={upgrade}>
              Upgrade<span><Icon name="coin" size={13} />{fmt(cost)}</span>
            </button>
          {/if}
        {/if}
      </div>
    {/if}

    <!-- Heltene: Send (nu) og Queue (efter det, helten er i gang med). En Landmark-node, der kan angribes, har Challenge. -->
    {#if st !== 'beacon' && !(mark && st === 'conquered')}
      <div class="heroes">
        {#each game.heroes as h, i (h.id)}
          {@const q = h.queue.indexOf(node.id)}
          <div class="hrow">
            <span class="pip" style:background={HERO_HUES[i % HERO_HUES.length]}>{h.name.slice(0, 1)}</span>
            <span class="hn"><b>{h.name}{#if h.queue.length}<i>+{h.queue.length} queued</i>{/if}</b><small>{where(h)}</small></span>
            {#if mark}
              <button type="button" class="btn sm act primary" disabled={!canChallenge(game, h, foeId)} onclick={() => fight(h)}>Challenge</button>
            {:else}
              {#if !fog}
                <button type="button" class="btn sm act" class:primary={!here(h)} disabled={busy(h) || here(h)} onclick={() => send(h)}>{here(h) ? 'Here' : `Send ${h.name}`}</button>
              {/if}
              {#if q >= 0}
                <button type="button" class="btn sm act out" onclick={() => queue(h)} aria-label="Remove from {h.name}'s queue">Remove #{q + 1}</button>
              {:else if st !== 'conquered'}
                <button type="button" class="btn sm act" disabled={!canQueue(game, h, node.id)} onclick={() => queue(h)} aria-label="Add to {h.name}'s queue">Queue</button>
              {/if}
            {/if}
          </div>
        {/each}
      </div>
    {/if}
  </div>
</div>

<style>
  .scrim { position: absolute; inset: 0; z-index: 35; display: flex; align-items: flex-end; background: rgba(8, 7, 18, .38); animation: fade .16s ease-out; }
  .sheet { width: 100%; max-height: 78%; overflow-y: auto; display: flex; flex-direction: column; gap: 10px; padding: 8px var(--gutter-r) 14px var(--gutter-l); background: var(--surface); border-top: 1.5px solid var(--ink); border-radius: 18px 18px 0 0; animation: rise .22s cubic-bezier(.2, .9, .3, 1); }
  @keyframes fade { from { opacity: 0; } }
  @keyframes rise { from { transform: translateY(60%); } }
  @media (prefers-reduced-motion: reduce) { .scrim, .sheet { animation: none; } }
  .grip { align-self: center; width: 40px; height: 4px; border-radius: 2px; background: var(--rule); }

  .head { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; align-items: center; gap: 11px; }
  /* Nodens ikon som på kortet: en cirkel, eller en diamant for en Landmark-node, med kant i nodens tilstand. */
  .medal { width: 44px; height: 44px; border-radius: 50%; border: 2px solid var(--rule); background: #131129; overflow: hidden; display: grid; place-items: center; flex: none; }
  .medal img { width: 100%; height: 100%; object-fit: cover; image-rendering: pixelated; }
  .medal.mark { border-radius: 9px; rotate: 45deg; width: 36px; height: 36px; margin: 4px; }
  .medal.mark img { rotate: -45deg; scale: 1.25; }
  .medal.open { border-color: #ff5d6c; box-shadow: 0 0 12px rgba(255, 93, 108, .5); }
  .medal.got { border-color: var(--hero); box-shadow: 0 0 12px color-mix(in srgb, var(--hero) 45%, transparent); }
  .medal.full, .medal.mark:not(.open):not(.fog) { border-color: var(--gold); box-shadow: 0 0 12px color-mix(in srgb, var(--gold) 45%, transparent); }
  .ht { display: flex; flex-direction: column; min-width: 0; }
  .ht b { font: 700 16px var(--f-mono); font-stretch: 112.5%; letter-spacing: .02em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .ht span { font: 600 11px var(--f-mono); color: var(--muted); }

  .foe { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; align-items: center; gap: 10px; }
  .fig { display: grid; place-items: center; width: 44px; height: 44px; border-radius: 10px; background: color-mix(in srgb, var(--bg) 70%, transparent); }
  .ft { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
  .ft b { font: 700 13px var(--f-mono); display: inline-flex; align-items: baseline; gap: 8px; }
  .ft small { font: 600 11px var(--f-mono); color: var(--muted); }
  .prog { font: 700 11px var(--f-mono); color: var(--muted); font-variant-numeric: tabular-nums; white-space: nowrap; }
  .prog.ok { color: var(--hero); }
  .loot { display: flex; flex-wrap: wrap; gap: 6px 16px; }
  .li { display: inline-flex; align-items: center; gap: 6px; font: 600 12px var(--f-mono); white-space: nowrap; }
  .li b { font-weight: 700; }
  .li small { color: var(--muted); font: 600 11px var(--f-mono); font-variant-numeric: tabular-nums; }

  /* Talent-boksen er det fremhævede: mint, når noden er erobret, og guld, når den er fyldt ud. */
  .talent { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; gap: 12px; padding: 10px 12px; border: 1.5px solid var(--rule); border-radius: 12px; background: color-mix(in srgb, var(--bg) 55%, transparent); }
  .talent.got { border-color: var(--hero); background: color-mix(in srgb, var(--hero) 7%, var(--bg)); }
  .talent.full { border-color: var(--gold); background: color-mix(in srgb, var(--gold) 7%, var(--bg)); }
  .tl { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
  .cap { font: 700 9px var(--f-mono); letter-spacing: .14em; text-transform: uppercase; color: var(--muted); }
  .cap i { font-style: normal; letter-spacing: .02em; color: var(--ink); font-variant-numeric: tabular-nums; margin-left: 4px; }
  .talent.got .cap i { color: var(--hero); }
  .talent.full .cap i { color: var(--gold); }
  .tl b { font: 700 15px var(--f-ui); color: var(--ink); text-wrap: balance; }
  .talent.got .tl b { color: var(--hero); }
  .talent.full .tl b { color: var(--gold); }
  .tl small { font: 600 11.5px var(--f-ui); color: var(--muted); }
  .up { display: inline-flex; flex-direction: column; align-items: center; gap: 1px; min-width: 92px; padding: 6px 12px; font: 700 12px var(--f-mono); border-color: var(--rule); color: var(--muted); }
  .up span { display: inline-flex; align-items: center; gap: 4px; font-variant-numeric: tabular-nums; }
  .up.can { background: var(--gold); border-color: var(--gold); color: #181330; }
  .up:disabled { opacity: 1; cursor: not-allowed; }
  .go { white-space: nowrap; }

  .heroes { display: flex; flex-direction: column; gap: 8px; }
  .hrow { display: flex; align-items: center; gap: 8px; }
  .pip { flex: none; width: 22px; height: 22px; border-radius: 50%; display: grid; place-items: center; font: 700 11px var(--f-mono); color: #0c0b19; }
  .hn { display: flex; flex-direction: column; min-width: 0; flex: 1; }
  .hn b { font: 700 13px var(--f-mono); display: inline-flex; align-items: baseline; gap: 7px; white-space: nowrap; }
  .hn b i { font: 700 10px var(--f-mono); font-style: normal; color: var(--hero); letter-spacing: .02em; }
  .hn small { font: 600 11px var(--f-mono); color: var(--muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .act { flex: none; padding: 8px 12px; font: 700 12px var(--f-mono); white-space: nowrap; }
  .act.out { border-color: var(--rule); color: var(--muted); }
</style>
