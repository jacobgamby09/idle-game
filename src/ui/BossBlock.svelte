<script lang="ts">
  // En boss med kill-krav som bjælker og en knap til at udfordre den. Bruges på Overview (næste boss) og i Zones.
  // `flat` er udgaven i Zones (version 74): figur, navn og egenskaber som let tekst, og så ét af tre: en ren Challenge-knap,
  // én kompakt krav-linje med en slank streg ("Treant 0/20"), eller "Defeated".
  import { RUNS, bossDef, bossStatus, canChallenge, challenge, estimate, fmt, mobDef, reqProgress } from '../core/index';
  import EnemyTags from './EnemyTags.svelte';
  import SpriteIcon from './SpriteIcon.svelte';
  import { game } from './game.svelte';
  import { toast } from './toasts.svelte';

  let { bossId, compact = false, flat = false }: { bossId: string; compact?: boolean; flat?: boolean } = $props();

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

{#if flat}
  <div class="fb" class:done={status === 'defeated'}>
    <div class="fh">
      <span class="fig"><SpriteIcon id={boss.id} scale={status === 'defeated' ? 1.5 : 2} /></span>
      <span class="ft">
        <b>{boss.name}</b>
        <!-- En låst boss viser ikke sine egenskaber: de skal ikke ses, før de kan mødes. -->
        {#if status !== 'defeated' && status !== 'locked'}<EnemyTags enemy={boss} plain />{/if}
      </span>
      {#if status === 'defeated'}
        <span class="fk ok">✓ Defeated</span>
      {:else}
        <span class="fk">{boss.kind === 'warden' ? 'Warden' : 'Boss'}</span>
      {/if}
    </div>

    {#if status !== 'defeated'}
      {#if fighter}
        <button type="button" class="btn block" disabled>{fighter.name} is fighting…</button>
      {:else if status === 'ready' && champion}
        <button type="button" class="btn primary block" onclick={start}>Challenge{game.heroes.length > 1 ? ` with ${champion.h.name}` : ''}</button>
      {:else if status === 'ready'}
        <button type="button" class="btn block" disabled>Waiting for a hero</button>
      {:else}
        <div class="fr">
          {#if boss.after && status === 'locked'}
            <span class="fn wide">Defeat {bossDef(boss.after).name}</span>
          {:else}
            {#each reqs as r (r.mob)}
              <span class="fn">{mobDef(r.mob).name} <b class:ok={r.done}>{fmt(Math.min(r.kills, r.need))}/{fmt(r.need)}</b></span>
              <span class="bar" class:ok={r.done}><i style="width:{Math.min(100, (r.kills / r.need) * 100)}%"></i></span>
            {/each}
          {/if}
        </div>
      {/if}
    {/if}
  </div>
{:else}
  <div class="boss" class:compact>
    <div class="row">
      <span class="name"><SpriteIcon id={boss.id} scale={compact ? 1.5 : 2} /> {boss.name}</span>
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
          <span class="rname">{RUNS.on ? `${mobDef(r.mob).name} ${RUNS.len}/${RUNS.len}` : `Kill ${mobDef(r.mob).name}`}</span>
          <div class="meter" class:done={r.done}><i style="width:{Math.min(100, (r.kills / r.need) * 100)}%"></i></div>
          <span class="rnum" class:ok={r.done}>{fmt(Math.min(r.kills, r.need))}/{fmt(r.need)}</span>
        {/each}
      </div>

      {#if fighter}
        <button type="button" class="btn block" disabled>{fighter.name} is fighting…</button>
      {:else if status === 'ready' && champion}
        <button type="button" class="btn primary block" onclick={start}>Challenge with {champion.h.name}</button>
      {:else if status === 'ready'}
        <button type="button" class="btn block" disabled>Waiting for a hero</button>
      {/if}
    {/if}
  </div>
{/if}

<style>
  .boss { display: flex; flex-direction: column; gap: 10px; }
  .row { display: flex; justify-content: space-between; align-items: center; gap: 10px; }
  .name { font: 700 15px var(--f-mono); display: inline-flex; align-items: center; gap: 8px; }
  .compact .name { font-size: 14px; }
  .reqs { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; gap: 6px 10px; align-items: center; }
  .rname { font: 600 11px var(--f-mono); color: var(--muted); }
  .rnum { font: 700 11px var(--f-mono); font-variant-numeric: tabular-nums; text-align: right; }
  .rnum.ok { color: var(--hero); }

  /* Den flade udgave i Zones. */
  .fb { display: flex; flex-direction: column; gap: 10px; }
  .fh { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; align-items: center; gap: 10px; }
  .fig { display: grid; place-items: center; min-width: 26px; }
  .ft { display: flex; flex-direction: column; gap: 3px; min-width: 0; }
  .ft > b { font: 700 14px var(--f-mono); }
  .done .ft > b { font-size: 13px; color: var(--muted); }
  .fk { font: 700 9px var(--f-mono); letter-spacing: .14em; text-transform: uppercase; color: var(--enemy); white-space: nowrap; }
  .fk.ok { color: var(--hero); letter-spacing: .06em; font-size: 11px; text-transform: none; }
  .fr { display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 6px 10px; align-items: center; }
  .fn { font: 500 11px var(--f-mono); color: var(--muted); white-space: nowrap; font-variant-numeric: tabular-nums; }
  .fn.wide { grid-column: 1 / -1; }
  .fn b { font-weight: 700; color: var(--ink); }
  .fn b.ok { color: var(--hero); }
  .bar { display: block; height: 3px; border-radius: 2px; background: var(--rule); overflow: hidden; }
  .bar > i { display: block; height: 100%; background: var(--enemy); }
  .bar.ok > i { background: var(--hero); }
</style>
