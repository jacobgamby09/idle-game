<script lang="ts">
  // Bounties: worldens gulerod øverst (Hero 2 for et antal hentede bounties), tavlen med opgaverne, og perks købt for Marks.
  // Opgaverne tæller af sig selv, og intet udløber. Marks bruges frit: der er ingen fast rækkefølge på perks.
  // Det er kun her, en opgave kan hentes (Claim).
  import {
    BOUNTY, BOUNTY_CHAIN, PERKS, bountyDone, bountyProgress, bountySlotOpen, bountySlots, bountyText, buyPerk, canBuyPerk, canSwapBounty, fmt,
    heroRecruited, perkCost, perkLevel, perkMaxed, perkOpen, swapBounty, type PerkDef, type PerkId,
  } from '../core/index';
  import { heroArt } from './art/sprites';
  import { claim } from './bounty/claim';
  import Icon, { type IconName } from './Icon.svelte';
  import { game, go, save } from './game.svelte';
  import { bountyGoto, perkRequirement, perkValue } from './labels';
  import { pulse } from './pulse';
  import { TITLES } from './screens';

  const ICON: Record<PerkId, IconName> = { boss: 'skull', swap: 'swap', offline: 'clock', gilded: 'star', double: 'double', lure: 'mount', slot: 'plus' };

  // Hero 2 står øverst: den koster ingen Marks, men kommer, når et antal bounties er hentet.
  const recruited = $derived(heroRecruited(game));
  const claimed = $derived(Math.min(BOUNTY.recruitAt, game.bounties.claimed));
  /** Helten, når den er kommet. */
  const second = $derived(game.heroes[1]);

  /** Hero 2 som figur. Den er en mørk skygge, til den er rekrutteret. */
  let portrait = $state<HTMLCanvasElement>();
  $effect(() => {
    const c = portrait, x = c?.getContext('2d'), pic = heroArt('#120c22', 1).frames[0]!;
    if (!c || !x) return;
    c.width = pic.width;
    c.height = pic.height;
    x.clearRect(0, 0, c.width, c.height);
    x.drawImage(pic, 0, 0);
  });
  /** De tre pladser, plus den fjerde, når perken er købt. */
  const slots = $derived(Array.from({ length: Math.max(BOUNTY.slots, bountySlots(game)) }, (_, i) => i));
  const length = (slot: number) => {
    const m = BOUNTY.minutes[slot] ?? 0;
    return m < 60 ? `about ${m} min` : `about ${m / 60} h`;
  };

  function swap(slot: number) {
    if (swapBounty(game, slot)) save();
  }
  function buy(p: PerkDef, card: HTMLElement | null) {
    if (!buyPerk(game, p.id)) return;
    save();
    pulse(card, 'buy', [{ transform: 'scale(1.025)', borderColor: 'var(--mark)' }, { transform: 'scale(1)' }], { duration: 260, easing: 'ease-out' });
  }
</script>

<div class="view-in">
  <div class="shead"><h1>Bounties</h1><span class="sub">Permanent</span></div>

  <section class="card goal" class:done={recruited}>
    <canvas bind:this={portrait} class="who" class:shade={!recruited} aria-hidden="true"></canvas>
    <div class="gbody">
      <div class="top">
        <b>{second ? second.name : 'Hero 2'}</b>
        <span>{recruited ? 'Recruited' : `${claimed}/${BOUNTY.recruitAt} bounties`}</span>
      </div>
      {#if !recruited}
        <div class="meter mark" role="img" aria-label="{claimed} of {BOUNTY.recruitAt} bounties claimed">
          <i style="width:{(claimed / BOUNTY.recruitAt) * 100}%"></i>
        </div>
      {/if}
      <span class="next">
        {#if second}
          Your second hero fights beside {game.heroes[0]!.name} with the same gear.
          <button type="button" class="see" onclick={() => go('hero', 1)}>Lv {second.level} ›</button>
        {:else}Claim {BOUNTY.recruitAt} bounties and a second hero joins you.{/if}
      </span>
    </div>
  </section>

  <div class="sec"><h2>Board</h2><span class="sub">Counts on its own. Nothing expires.</span></div>
  {#each slots as slot (slot)}
    {@const b = game.bounties.slots[slot]}
    {#if b && bountySlotOpen(game, slot)}
      {@const ok = bountyDone(game, b)}
      {@const p = bountyProgress(game, b)}
      {@const goto = bountyGoto(game, b)}
      {@const left = game.bounties.swaps[slot] ?? 0}
      <section class="card bty" class:ready={ok}>
        <div class="info">
          <span class="lab">
            {BOUNTY.labels[slot]}
            <span>{b.chain !== undefined ? `Getting started ${b.chain + 1}/${BOUNTY_CHAIN.length}` : length(slot)}</span>
          </span>
          <span class="txt">{bountyText(b)}</span>
        </div>
        {#if ok}
          <button type="button" class="btn sm claim" onclick={e => claim(slot, e.currentTarget)}>Claim +{b.marks} <Icon name="mark" size={14} /></button>
        {:else}
          <span class="rew">+{b.marks} <Icon name="mark" size={14} /></span>
        {/if}
        <div class="row">
          <div class="meter" class:done={ok} class:mark={!ok}><i style="width:{Math.min(100, (p / b.need) * 100)}%"></i></div>
          <span>{fmt(p)}/{fmt(b.need)}</span>
        </div>
        {#if !ok && (goto || b.chain === undefined)}
          <div class="acts">
            {#if goto}<button type="button" class="btn sm ghost link" onclick={() => go(goto)}>{TITLES[goto]} ›</button>{/if}
            {#if b.chain === undefined}
              <button type="button" class="btn sm ghost" disabled={!canSwapBounty(game, slot)} aria-label="Swap this bounty for another. {left} left."
                onclick={() => swap(slot)}><Icon name="swap" size={14} />Swap · {left}</button>
            {/if}
          </div>
        {/if}
      </section>
    {:else if slot < BOUNTY.opens.length}
      <div class="empty">
        <Icon name="lock" size={18} />
        <span><b>{BOUNTY.labels[slot]}</b><br>Opens after {BOUNTY.opens[slot]} steps of Getting started</span>
      </div>
    {/if}
  {/each}

  <div class="sec"><h2>Perks</h2><span class="sub">Buy in any order. Kept through Prestige.</span></div>
  {#each PERKS as p (p.id)}
    {#if perkOpen(game, p.id)}
      {@const n = perkLevel(game, p.id)}
      {@const maxed = perkMaxed(game, p.id)}
      {@const can = canBuyPerk(game, p.id)}
      <section class="card up" class:can class:maxed>
        <span class="ic"><Icon name={ICON[p.id]} size={22} /></span>
        <div class="body">
          <div class="top"><b>{p.name}</b><span class="lv">{n}/{p.max}</span></div>
          <span class="desc">{p.desc}</span>
          <span class="val">
            {perkValue(game, p.id, n)}
            {#if !maxed}<span class="arrow">→</span><em>{perkValue(game, p.id, n + 1)}</em>{/if}
          </span>
        </div>
        {#if maxed}
          <span class="max">MAX</span>
        {:else}
          <button type="button" class="btn sm buy" class:primary={can} disabled={!can}
            aria-label="Buy {p.name} level {n + 1} for {perkCost(game, p.id)} Marks"
            onclick={e => buy(p, (e.currentTarget as HTMLElement).closest('.up') as HTMLElement | null)}>
            <Icon name="mark" size={14} />{fmt(perkCost(game, p.id))}
          </button>
        {/if}
      </section>
    {:else}
      <div class="lockrow"><Icon name="lock" size={18} /><b>{p.name}</b><span>{perkRequirement(p.id)}</span></div>
    {/if}
  {/each}
</div>

<style>
  .sec { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; border-bottom: 1px solid var(--rule); padding-bottom: 6px; }
  .sec h2 { margin: 0; }
  .meter.mark > i { background: var(--mark); }

  .goal { padding: 12px; display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 12px; align-items: center; border-color: var(--mark); }
  .goal.done { border-color: var(--hero); }
  .who { width: 48px; height: 48px; image-rendering: crisp-edges; image-rendering: pixelated; transition: filter .4s ease; }
  .who.shade { filter: brightness(.25) saturate(0); }
  .gbody { display: flex; flex-direction: column; gap: 7px; min-width: 0; }
  .goal .top { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; }
  .goal .top b { font: 700 16px var(--f-mono); color: var(--mark); }
  .goal.done .top b { color: var(--hero); }
  .see { background: none; border: 0; padding: 0; font: 700 11px var(--f-mono); color: var(--accent); cursor: pointer; white-space: nowrap; }
  .goal .top span { font: 600 11px var(--f-mono); color: var(--muted); font-variant-numeric: tabular-nums; white-space: nowrap; }
  .next { font-size: 12px; color: var(--muted); }

  .bty { padding: 10px 12px; display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 8px 12px; align-items: center; border: 1px solid var(--rule); }
  .bty.ready { border: 1.5px solid var(--mark); }
  .info { display: flex; flex-direction: column; gap: 3px; min-width: 0; }
  .lab { font: 700 9px var(--f-mono); letter-spacing: .12em; text-transform: uppercase; color: var(--mark); display: flex; gap: 8px; align-items: center; }
  .lab span { color: var(--muted); letter-spacing: .06em; }
  .txt { font: 600 14px var(--f-ui); }
  .row { grid-column: 1 / -1; display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 10px; align-items: center; }
  .row span { font: 600 11px var(--f-mono); color: var(--muted); font-variant-numeric: tabular-nums; }
  .acts { grid-column: 1 / -1; display: flex; gap: 8px; flex-wrap: wrap; }
  .rew { display: inline-flex; align-items: center; gap: 5px; font: 700 12px var(--f-mono); color: var(--mark); }
  .claim { background: var(--mark); border-color: var(--mark); color: var(--on-accent); font: 700 12px var(--f-mono); display: inline-flex; align-items: center; gap: 5px; }
  .ghost { background: none; border: 1px solid var(--rule); color: var(--muted); font: 600 11px var(--f-mono); display: inline-flex; align-items: center; gap: 5px; }
  .ghost.link { color: var(--accent); border-color: var(--accent); }
  .ghost:disabled { opacity: .5; }
  .empty { border: 1.5px dashed var(--rule); border-radius: 12px; padding: 12px; display: flex; align-items: center; gap: 10px; color: var(--muted); font-size: 13px; }
  .empty b { font: 700 9px var(--f-mono); letter-spacing: .12em; text-transform: uppercase; }

  .up { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; gap: 12px; align-items: center; padding: 10px 12px; border: 1px solid var(--rule); }
  .up.can { border: 1.5px solid var(--mark); }
  .ic { width: 42px; height: 42px; display: grid; place-items: center; border-radius: 10px; background: var(--bg); border: 1px solid var(--rule); color: var(--muted); }
  .can .ic { color: var(--mark); }
  .maxed .ic { color: var(--hero); }
  .body { display: flex; flex-direction: column; gap: 1px; min-width: 0; }
  .up .top { display: flex; align-items: baseline; gap: 8px; }
  .up .top b { font: 700 13px var(--f-mono); white-space: nowrap; }
  .lv { font: 600 10px var(--f-mono); color: var(--muted); font-variant-numeric: tabular-nums; }
  .desc { font-size: 12px; color: var(--muted); }
  .val { font: 600 12px var(--f-mono); font-variant-numeric: tabular-nums; }
  .arrow { color: var(--muted); margin: 0 5px; }
  .val em { font-style: normal; color: var(--hero); }
  .buy { display: inline-flex; align-items: center; gap: 5px; min-width: 72px; justify-content: center; font: 700 12px var(--f-mono); font-variant-numeric: tabular-nums; }
  .buy.primary { background: var(--mark); border-color: var(--mark); }
  .buy:not(.primary) { border-color: var(--rule); color: var(--muted); opacity: 1; }
  .max { font: 700 10px var(--f-mono); letter-spacing: .1em; color: var(--hero); border: 1.5px solid currentColor; border-radius: 6px; padding: 3px 8px; }
  .lockrow { border: 1.5px dashed var(--rule); border-radius: 12px; padding: 10px 12px; display: flex; align-items: center; gap: 10px; color: var(--muted); font-size: 13px; }
  .lockrow b { font: 700 11px var(--f-mono); color: var(--ink); }
  .lockrow span { margin-left: auto; font: 600 10px var(--f-mono); letter-spacing: .06em; text-transform: uppercase; white-space: nowrap; }
  @media (prefers-reduced-motion: reduce) { .who { transition: none; } }
</style>
