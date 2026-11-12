<script lang="ts">
  // En boss med kill-krav som bjælker og en knap til at udfordre den. Bruges på Battle (næste boss) og i Zones.
  import { bossDef, bossStatus, canChallenge, challenge, estimate, fmt, mobDef, reqProgress } from '../core/index';
  import EnemyTags from './EnemyTags.svelte';
  import SpriteIcon from './SpriteIcon.svelte';
  import { game } from './game.svelte';
  import { toast } from './toasts.svelte';

  let { bossId, compact = false }: { bossId: string; compact?: boolean } = $props();

  const boss = $derived(bossDef(bossId));
  const status = $derived(bossStatus(game, bossId));
  const reqs = $derived(reqProgress(game, bossId));
  const fighter = $derived(game.heroes.find(h => h.fight.mode === 'boss' && h.fight.boss === bossId));

  /** Den helt, der har bedst chance: en, der kan vinde, ellers den med mest skade pr. sekund. */
  const champion = $derived.by(() => {
    const ready = game.heroes.filter(h => canChallenge(game, h, bossId));
    if (!ready.length) return null;
    const scored = ready.map(h => ({ h, e: estimate(game, h, bossId) }));
    scored.sort((a, b) => Number(b.e.wins) - Number(a.e.wins) || a.e.timeToKill - b.e.timeToKill);
    return scored[0]!;
  });

  function start() {
    // Gem helten først: `champion` skifter, så snart forsøget er startet.
    const h = champion?.h;
    if (h && challenge(game, h, bossId)) toast(`<b>${h.name}</b> challenges ${boss.name}`);
  }
</script>

<div class="boss" class:compact>
  <div class="row">
    <span class="name"><SpriteIcon id={boss.id} scale={compact ? 1 : 2} /> {boss.name}</span>
    {#if status === 'defeated'}
      <span class="chip ok">Defeated</span>
    {:else}
      <span class="chip boss">{boss.kind === 'warden' ? 'Warden' : 'Boss'}</span>
    {/if}
  </div>

  {#if status !== 'defeated'}
    <!-- En låst boss viser ikke sine egenskaber: de skal ikke ses, før de kan mødes. -->
    {#if status !== 'locked'}<EnemyTags enemy={boss} />{/if}
    {#if boss.after && status === 'locked'}
      <p class="sub">Defeat {bossDef(boss.after).name} first.</p>
    {/if}
    <div class="reqs">
      {#each reqs as r (r.mob)}
        <span class="rname">Kill {mobDef(r.mob).name}</span>
        <div class="meter" class:done={r.done}><i style="width:{Math.min(100, (r.kills / r.need) * 100)}%"></i></div>
        <span class="rnum" class:ok={r.done}>{fmt(Math.min(r.kills, r.need))}/{fmt(r.need)}</span>
      {/each}
    </div>

    {#if fighter}
      <button type="button" class="btn block" disabled>{fighter.name} is fighting…</button>
    {:else if status === 'ready' && champion}
      <button type="button" class="btn primary block" onclick={start}>Challenge with {champion.h.name}</button>
      <p class="sub hint" class:warn={!champion.e.wins}>
        {champion.e.wins ? 'Looks winnable.' : 'Probably too strong for now. Trying is free.'}
      </p>
    {:else if status === 'ready'}
      <button type="button" class="btn block" disabled>Waiting for a hero</button>
    {/if}
  {/if}
</div>

<style>
  .boss { display: flex; flex-direction: column; gap: 10px; }
  .row { display: flex; justify-content: space-between; align-items: center; gap: 10px; }
  .name { font: 700 15px var(--f-mono); display: inline-flex; align-items: center; gap: 8px; }
  .compact .name { font-size: 14px; }
  .reqs { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; gap: 6px 10px; align-items: center; }
  .rname { font: 600 11px var(--f-mono); color: var(--muted); }
  .rnum { font: 700 11px var(--f-mono); font-variant-numeric: tabular-nums; text-align: right; }
  .rnum.ok { color: var(--hero); }
  .hint { margin-top: -4px; }
  .hint.warn { color: var(--enemy); }
</style>
