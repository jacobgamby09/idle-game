<script lang="ts">
  // Endless Dungeon: rekorden, det næste floor, der åbner noget, knappen, der sender en helt ind, og stigen med floors.
  // Skærmen har ingen forklarende tekst (Jacobs ønske 23. nov. 2026): reglerne står i wikien, og knappen siger, hvor forsøget starter.
  // Dungeonen er et forsøg og ikke et sted at farme: helten klatrer, til den dør, og går så tilbage til sin mob.
  // Stigen viser fra start, hvilke floors der åbner noget, men ikke hvad. Reglerne ligger i core/dungeon.ts.
  import {
    DUNGEON, DUNGEON_UNLOCKS, abilitiesUnlocked, guardScrolls, canEnterDungeon, dungeonStart, enterDungeon, isGuardFloor, isMountEnemy, nextUnlock,
    type Hero,
  } from '../core/index';
  import { game, save, ui } from './game.svelte';
  import Icon from './Icon.svelte';

  const record = $derived(game.dungeon.record);
  const next = $derived(nextUnlock(game));
  /** Det seneste mærke, der er nået, så bjælken viser vejen fra det til det næste. */
  const prev = $derived(DUNGEON_UNLOCKS.filter(u => u.floor <= record).at(-1)?.floor ?? 0);
  const start = $derived(dungeonStart(game));
  const hero = $derived(game.heroes[Math.min(ui.hero, game.heroes.length - 1)]!);

  /** Hvorfor helten ikke kan gå ind lige nu, eller null. */
  function blocked(h: Hero): string | null {
    const f = h.fight;
    if (f.mode === 'boss') return `${h.name} is in a boss attempt.`;
    if (f.phase === 'dead') return `${h.name} is down and will be back in a moment.`;
    if ((f.next && isMountEnemy(f.next)) || (f.enemy && isMountEnemy(f.enemy.id))) return 'A mount is in the lane. Catch it first.';
    return null;
  }
  const stop = $derived(blocked(hero));
  /** Scrolls nævnes først, når Abilities er åbne, så stigen ikke røber dem. */
  const scrollsKnown = $derived(abilitiesUnlocked(game));

  function enter() {
    const before = game.dungeon.record;
    if (!enterDungeon(game, hero)) return;
    save();
    // Forsøget fylder skærmen, til det er slut (DungeonRun.svelte). Resten af UI'et er væk imens.
    ui.run = { hero: hero.id, from: hero.fight.floor, record: before };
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
        scrolls: guard ? guardScrolls(floor) : 0,
      };
    });
  });
</script>

<div class="view-in">
  <div class="shead"><h1>Endless Dungeon</h1></div>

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
    {/if}
  </section>

  <section class="card go">
    {#if game.heroes.length > 1}
      <div class="seg" role="group" aria-label="Hero to send">
        {#each game.heroes as h, i (h.id)}
          <button type="button" aria-pressed={ui.hero === i} onclick={() => (ui.hero = i)}>{h.name} · Lv {h.level}</button>
        {/each}
      </div>
    {/if}
    <button type="button" class="btn primary block" disabled={!canEnterDungeon(game, hero)} onclick={enter}>Enter Dungeon at floor {start}</button>
    {#if stop}<p class="sub">{stop}</p>{/if}
  </section>

  <h2>Floors</h2>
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
          {:else if r.scrolls}<span class="marks">{scrollsKnown ? `+${r.scrolls} Scrolls` : 'Reward'}</span>{/if}
        </span>
      </li>
    {/each}
  </ol>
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
  .btn:disabled { opacity: .45; cursor: default; }
  .seg button[aria-pressed="true"] { background: var(--ink); color: var(--surface); }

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
  .marks { color: var(--scroll); }
  .tick { color: var(--hero); font-weight: 700; }
  .rung.done .num { color: var(--hero); }
  .rung.done .what b { color: var(--ink); }
  .rung.next { background: var(--accent-soft); }
  .rung.next .num { color: var(--ink); }
</style>
