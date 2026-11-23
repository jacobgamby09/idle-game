<script lang="ts">
  // Endless Dungeon: rekorden, det næste floor, der åbner noget, knappen, der sender en helt ind, og stigen med floors.
  // Dungeonen er et forsøg og ikke et sted at farme: helten klatrer, til den dør, og går så tilbage til sin mob.
  // Stigen viser fra start, hvilke floors der åbner noget, men ikke hvad. Reglerne ligger i core/dungeon.ts.
  import {
    DUNGEON, DUNGEON_UNLOCKS, bountiesUnlocked, canEnterDungeon, dungeonReach, dungeonRunner, dungeonStart, enterDungeon, isGuardFloor, isMountEnemy, leaveDungeon, nextUnlock,
    type GameEvent, type Hero,
  } from '../core/index';
  import { emit, game, go, save, ui } from './game.svelte';
  import Icon from './Icon.svelte';

  const record = $derived(game.dungeon.record);
  const next = $derived(nextUnlock(game));
  /** Det seneste mærke, der er nået, så bjælken viser vejen fra det til det næste. */
  const prev = $derived(DUNGEON_UNLOCKS.filter(u => u.floor <= record).at(-1)?.floor ?? 0);
  const runner = $derived(dungeonRunner(game));
  const start = $derived(dungeonStart(game));
  const hero = $derived(game.heroes[Math.min(ui.hero, game.heroes.length - 1)]!);
  /** Om helten står til at slå rekorden (et skøn uden tilfældighed, se dungeonReach). */
  const strong = $derived(dungeonReach(game, hero) > record);

  /** Hvorfor helten ikke kan gå ind lige nu, eller null. */
  function blocked(h: Hero): string | null {
    const f = h.fight;
    if (f.mode === 'boss') return `${h.name} is in a boss attempt.`;
    if (f.phase === 'dead') return `${h.name} is down and will be back in a moment.`;
    if ((f.next && isMountEnemy(f.next)) || (f.enemy && isMountEnemy(f.enemy.id))) return 'A mount is in the lane. Catch it first.';
    return null;
  }
  const stop = $derived(blocked(hero));
  /** Marks nævnes først, når Bounties er åben, så stigen ikke røber dem. */
  const marksKnown = $derived(bountiesUnlocked(game));

  function enter() {
    if (!enterDungeon(game, hero)) return;
    save();
    // Forsøget ses i banen på heltens kort.
    go('battle');
  }
  function retreat() {
    const ev: GameEvent[] = [];
    if (runner && leaveDungeon(game, runner, ev)) ev.forEach(emit);
  }

  /** Stigen: alle floors med et mærke og alle vogtere, ned til et stykke under rekorden. */
  const rows = $derived.by(() => {
    const top = Math.max(DUNGEON_UNLOCKS.at(-1)!.floor, Math.ceil((record + 1) / DUNGEON.guardEvery) * DUNGEON.guardEvery);
    const floors = new Set<number>(DUNGEON_UNLOCKS.map(u => u.floor));
    for (let f = DUNGEON.guardEvery; f <= top; f += DUNGEON.guardEvery) floors.add(f);
    return [...floors].sort((a, b) => a - b).map(floor => {
      const guard = isGuardFloor(floor);
      return {
        floor, guard, unlock: DUNGEON_UNLOCKS.find(u => u.floor === floor), done: record >= floor,
        marks: guard ? Math.max(1, Math.round(floor / DUNGEON.marksPer)) : 0,
      };
    });
  });
</script>

<div class="view-in">
  <div class="shead"><h1>Endless Dungeon</h1><span class="sub">How far you have come</span></div>

  <section class="card rec">
    <div class="big">
      <small>Record</small>
      <b>{record ? `Floor ${record}` : 'No floor yet'}</b>
    </div>
    {#if next}
      <div class="nextup">
        <div class="row"><span>Next unlock</span><b>Floor {next.floor}</b></div>
        <div class="meter" role="img" aria-label="Floor {record} of {next.floor}"><i style="width:{Math.min(100, ((record - prev) / (next.floor - prev)) * 100)}%"></i></div>
      </div>
    {:else}
      <p class="sub">Every mark is reached. The floors keep going.</p>
    {/if}
  </section>

  <section class="card go">
    {#if runner}
      <div class="row">
        <b>{runner.name} is on floor {runner.fight.floor}</b>
        <span class="chip">Started on {start > runner.fight.floor ? runner.fight.floor : start}</span>
      </div>
      <p class="sub">The attempt ends when {runner.name} falls. Then it is back to its mob.</p>
      <div class="btns">
        <button type="button" class="btn" onclick={retreat}>Retreat</button>
        <button type="button" class="btn primary" onclick={() => go('battle')}>Watch in Battle ›</button>
      </div>
    {:else}
      {#if game.heroes.length > 1}
        <div class="seg" role="group" aria-label="Hero to send">
          {#each game.heroes as h, i (h.id)}
            <button type="button" aria-pressed={ui.hero === i} onclick={() => (ui.hero = i)}>{h.name} · Lv {h.level}</button>
          {/each}
        </div>
      {/if}
      <p class="sub">
        {hero.name} goes in with full Health on <b>floor {start}</b> and climbs until it falls.
        {#if record > 0}
          {#if strong}<span class="ok">Strong enough to pass floor {record}.</span>{:else}<span class="no">Not strong enough to pass floor {record} yet.</span>{/if}
        {/if}
      </p>
      <button type="button" class="btn primary block" disabled={!canEnterDungeon(game, hero)} onclick={enter}>Enter the dungeon</button>
      {#if stop}<p class="sub">{stop}</p>{/if}
    {/if}
  </section>

  <div class="sec"><h2>Floors</h2><span class="sub">Some floors unlock something new.</span></div>
  <ol class="ladder">
    {#each rows as r (r.floor)}
      <li class="rung" class:done={r.done} class:next={next?.floor === r.floor} class:mark={!!r.unlock}>
        <span class="num">{r.floor}</span>
        <span class="what">
          {#if r.unlock}
            {#if r.done}
              <b>{r.unlock.name}</b>{#if !r.unlock.built}<em>coming later</em>{/if}
            {:else}
              <b class="q"><Icon name="lock" size={13} /> Unlocks something</b>
            {/if}
          {:else}
            <span class="g">Guardian</span>
          {/if}
        </span>
        <span class="end">
          {#if r.done}<span class="tick" aria-label="Cleared">✓</span>
          {:else if r.marks}<span class="marks">{marksKnown ? `+${r.marks} Marks` : 'Reward'}</span>{/if}
        </span>
      </li>
    {/each}
  </ol>
  <p class="sub foot">Every {DUNGEON.guardEvery}th floor is a Guardian. Beat it and the next attempt starts right after it. A floor pays Gold and XP the first time you clear it.</p>
</div>

<style>
  .rec { padding: 14px; display: flex; flex-direction: column; gap: 12px; }
  .big small { display: block; font: 600 10px var(--f-mono); letter-spacing: .14em; text-transform: uppercase; color: var(--muted); }
  .big b { font: 700 30px var(--f-mono); font-stretch: 112.5%; line-height: 1.15; font-variant-numeric: tabular-nums; }
  .nextup { display: flex; flex-direction: column; gap: 6px; }
  .row { display: flex; justify-content: space-between; align-items: baseline; gap: 10px; }
  .nextup .row span { font: 600 11px var(--f-mono); letter-spacing: .08em; text-transform: uppercase; color: var(--accent); }
  .nextup .row b { font: 700 13px var(--f-mono); font-variant-numeric: tabular-nums; }
  .meter i { display: block; height: 100%; background: var(--accent); }

  .go { padding: 12px; display: flex; flex-direction: column; gap: 10px; }
  .go .row b { font: 700 14px var(--f-mono); }
  .go .sub b { color: var(--ink); }
  .ok { color: var(--hero); }
  .no { color: var(--muted); }
  .btns { display: flex; gap: 8px; }
  .btns .primary { flex: 1; }
  .btn:disabled { opacity: .45; cursor: default; }
  .seg button[aria-pressed="true"] { background: var(--ink); color: var(--surface); }

  .sec { display: flex; justify-content: space-between; align-items: baseline; gap: 10px; margin-top: 4px; }
  .sec h2 { margin: 0; }
  .ladder { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; border: 1.5px solid var(--ink); border-radius: 12px; background: var(--surface); overflow: hidden; }
  .rung { display: grid; grid-template-columns: 44px minmax(0, 1fr) auto; align-items: center; gap: 10px; padding: 9px 12px; border-top: 1px solid var(--rule); }
  .rung:first-child { border-top: 0; }
  .num { font: 700 15px var(--f-mono); font-variant-numeric: tabular-nums; color: var(--muted); }
  .what { min-width: 0; display: flex; align-items: baseline; gap: 8px; flex-wrap: wrap; font-size: 13px; }
  .what b { font: 700 13px var(--f-mono); }
  .what em { font-style: normal; font-size: 11px; color: var(--muted); }
  .what .q { display: inline-flex; align-items: center; gap: 6px; color: var(--accent); }
  .g { color: var(--muted); }
  .end { font: 600 11px var(--f-mono); white-space: nowrap; }
  .marks { color: var(--mark); }
  .tick { color: var(--hero); font-weight: 700; }
  .rung.done .num { color: var(--hero); }
  .rung.done .what b { color: var(--ink); }
  .rung.next { background: var(--accent-soft); }
  .rung.next .num { color: var(--ink); }
  .foot { margin-top: -2px; }
</style>
