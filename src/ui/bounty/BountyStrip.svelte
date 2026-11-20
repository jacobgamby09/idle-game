<script lang="ts">
  // Linjen med den nærmeste bounty. På Battle står den altid øverst, så der er noget at sigte efter og noget at trykke på.
  // På Shop, Zones og Gear står den kun, når opgaven løses på netop den skærm. Claim sker kun på skærmen Bounties:
  // en opgave, der er klar, gør linjen til en vej derhen, så man ser sine perks, hver gang man henter Marks.
  import { bountiesReady, bountiesUnlocked, bountyDone, bountyProgress, bountyText, fmt, type Bounty } from '../../core/index';
  import { game, go } from '../game.svelte';
  import Icon from '../Icon.svelte';
  import { bountyGoto, bountyShort } from '../labels';
  import { TITLES, type Screen } from '../screens';

  let { screen }: { screen: Screen } = $props();

  /** Den opgave, linjen viser: en, der er klar, ellers kædens trin, ellers den, der er tættest på mål. */
  const pick = $derived.by(() => {
    if (!bountiesUnlocked(game)) return null;
    const list = game.bounties.slots.map((b, slot) => ({ b, slot })).filter((x): x is { b: Bounty; slot: number } => !!x.b);
    return list.find(x => bountyDone(game, x.b))
      ?? list.find(x => x.b.chain !== undefined)
      ?? [...list].sort((a, c) => bountyProgress(game, c.b) / c.b.need - bountyProgress(game, a.b) / a.b.need)[0]
      ?? null;
  });
  const goto = $derived(pick ? bountyGoto(game, pick.b) : null);
  const show = $derived(!!pick && (screen === 'battle' || goto === screen));
  const ready = $derived(bountiesReady(game));
</script>

{#if pick && show}
  {@const b = pick.b}
  {@const p = bountyProgress(game, b)}
  {#if bountyDone(game, b)}
    <button type="button" class="strip ready" aria-label="{bountyText(b)} is ready. Open Bounties to claim {b.marks} Marks."
      onclick={() => go('bounties')}>
      <span class="lab">{ready > 1 ? `${ready} ready` : 'Ready'}</span>
      <span class="txt">{bountyText(b)}</span>
      <span class="num">+{b.marks} <Icon name="mark" size={14} /> ›</span>
    </button>
  {:else}
    {@const away = goto && goto !== screen ? goto : null}
    <button type="button" class="strip" aria-label="{bountyText(b)}, {fmt(p)} of {fmt(b.need)}"
      onclick={() => go(away ?? 'bounties')}>
      <span class="lab">{bountyShort(b, pick.slot)}</span>
      <span class="txt">{bountyText(b)}</span>
      <span class="num">{fmt(p)}/{fmt(b.need)}{#if away}<em>{TITLES[away]} ›</em>{/if}</span>
      <span class="prog"><i style="width:{Math.min(100, (p / b.need) * 100)}%"></i></span>
    </button>
  {/if}
{/if}

<style>
  .strip { position: relative; display: grid; grid-template-columns: auto minmax(0, 1fr) auto; align-items: center; gap: 10px; width: 100%; text-align: left; padding: 9px 12px 12px; border-radius: 12px; border: 1.5px solid var(--mark); background: var(--surface); cursor: pointer; overflow: hidden; }
  .lab { font: 700 9px var(--f-mono); letter-spacing: .12em; text-transform: uppercase; color: var(--mark); }
  .txt { font: 600 13px var(--f-ui); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .num { font: 700 12px var(--f-mono); font-variant-numeric: tabular-nums; color: var(--muted); display: inline-flex; align-items: center; gap: 6px; }
  .num em { font-style: normal; color: var(--accent); }
  .prog { position: absolute; left: 0; right: 0; bottom: 0; height: 4px; background: var(--rule); }
  .prog i { display: block; height: 100%; background: var(--mark); transition: width .2s linear; }
  .strip.ready { background: var(--mark); color: var(--on-accent); padding-bottom: 9px; animation: nudge 1.6s ease-in-out infinite; }
  .strip.ready .lab { color: var(--on-accent); }
  .strip.ready .num { color: var(--on-accent); font-size: 13px; }
  @keyframes nudge { 0%, 100% { box-shadow: 0 0 0 0 rgba(255, 143, 199, .55); } 50% { box-shadow: 0 0 0 7px rgba(255, 143, 199, 0); } }
  @media (prefers-reduced-motion: reduce) { .strip.ready { animation: none; } .prog i { transition: none; } }
</style>
