<script lang="ts">
  // Endless Dungeon: rekorden, det næste Floor med alt, man skal vide for at gå ind, og stigen med worldens Floors.
  // Et Floor er en mini-dungeon på ét liv: nogle rum og en Guardian til sidst, og et forsøg er ét Floor (Jacobs plan, bygget 26. nov. 2026).
  // Kun det næste Floor viser alle detaljer: fjendernes egenskaber, antal rum og præcis hvad det giver eller åbner.
  // Stigen røber resten: at et Floor åbner noget eller giver en belønning, men ikke hvad.
  // Skærmen har ingen forklarende tekst (Jacobs ønske 23. nov. 2026): reglerne står i wikien.
  import {
    ABILITIES, DUNGEON_UNLOCKS, abilitiesUnlocked, abilitySlots, canEnterDungeon, dungeonStart, enterDungeon, floorInfo, isMountEnemy, nextUnlock, slotsOf,
    type Hero,
  } from '../core/index';
  import EnemyTags from './EnemyTags.svelte';
  import { game, go, save, ui } from './game.svelte';
  import Icon from './Icon.svelte';
  import { ABILITY_ICON, floorRewardParts } from './labels';
  import SpriteIcon from './SpriteIcon.svelte';

  /** Worldens sidste Floor: det med det sidste mærke. */
  const WORLD_END = DUNGEON_UNLOCKS.at(-1)!.floor;

  const record = $derived(game.dungeon.record);
  const next = $derived(nextUnlock(game));
  /** Det seneste mærke, der er nået, så bjælken viser vejen fra det til det næste. */
  const prev = $derived(DUNGEON_UNLOCKS.filter(u => u.floor <= record).at(-1)?.floor ?? 0);
  const start = $derived(dungeonStart(game));
  const info = $derived(floorInfo(start));
  const hero = $derived(game.heroes[Math.min(ui.hero, game.heroes.length - 1)]!);
  /** Scrolls nævnes først, når Abilities er åbne, så skærmen ikke røber dem. */
  const scrollsKnown = $derived(abilitiesUnlocked(game));
  const gives = $derived(floorRewardParts(info.reward, scrollsKnown));
  /** Heltens opsæt til dungeonen, som det står i dens åbne slots. */
  const kit = $derived(scrollsKnown ? slotsOf(hero, 'dungeon').slice(0, abilitySlots(hero)) : []);

  /** Hvorfor helten ikke kan gå ind lige nu, eller null. */
  function blocked(h: Hero): string | null {
    const f = h.fight;
    if (f.mode === 'boss') return `${h.name} is in a boss attempt.`;
    if (f.phase === 'dead') return `${h.name} is down and will be back in a moment.`;
    if ((f.next && isMountEnemy(f.next)) || (f.enemy && isMountEnemy(f.enemy.id))) return 'A mount is in the lane. Catch it first.';
    return null;
  }
  const stop = $derived(blocked(hero));

  function enter() {
    const before = game.dungeon.record;
    if (!enterDungeon(game, hero)) return;
    save();
    // Forsøget fylder skærmen, til det er slut (DungeonRun.svelte). Resten af UI'et er væk imens.
    ui.run = { hero: hero.id, from: hero.fight.floor, record: before };
  }
  function kitScreen() {
    ui.abilitySet = 'dungeon';
    go('abilities');
  }

  /** Stigen: worldens Floors, og derefter dem, der er klaret, og det næste. */
  const rows = $derived.by(() => {
    const top = Math.max(WORLD_END, record + 1);
    return Array.from({ length: top }, (_, i) => {
      const floor = i + 1, f = floorInfo(floor);
      return { floor, unlock: f.unlock, has: !!f.reward, reward: floorRewardParts(f.reward, scrollsKnown), done: record >= floor, next: floor === start };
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

  <section class="card nf" aria-label="Next floor">
    <div class="nfh">
      <div>
        <small>Next</small>
        <b>Floor {start}</b>
      </div>
      <span class="rooms">
        {info.rooms - 1} rooms + Guardian
        {#if game.dungeon.best > 0}<em>Best {game.dungeon.best}/{info.rooms}</em>{/if}
      </span>
    </div>

    <ul class="foes">
      <li>
        <span class="fig"><SpriteIcon id={info.theme.look} scale={2} /></span>
        <span class="who"><small>Rooms</small><b>{info.theme.name}</b></span>
        <EnemyTags enemy={info.theme} />
      </li>
      <li>
        <span class="fig"><SpriteIcon id={info.guard.look} scale={2} /></span>
        <span class="who"><small>Last room</small><b>{info.guard.name}</b></span>
        <EnemyTags enemy={info.guard} />
      </li>
    </ul>

    {#if info.unlock || gives.length}
      <div class="gives">
        <small>{info.unlock ? 'Unlocks' : 'Reward'}</small>
        <span class="list">
          {#if info.unlock}<b class="un">{info.unlock.name}</b>{#if !info.unlock.built}<em>coming later</em>{/if}{/if}
          {#each gives as g (g.text)}<b style="color:{g.color}">{g.text}</b>{/each}
        </span>
      </div>
    {/if}

    {#if game.heroes.length > 1}
      <div class="seg" role="group" aria-label="Hero to send">
        {#each game.heroes as h, i (h.id)}
          <button type="button" aria-pressed={ui.hero === i} onclick={() => (ui.hero = i)}>{h.name} · Lv {h.level}</button>
        {/each}
      </div>
    {/if}

    {#if kit.length}
      <button type="button" class="kit" onclick={kitScreen} aria-label="{hero.name}'s dungeon abilities. Change them">
        <small>Dungeon abilities</small>
        <span class="kits">
          {#each kit as id, i (i)}
            {#if id}<span class="ab"><Icon name={ABILITY_ICON[id]} size={14} />{ABILITIES.find(a => a.id === id)!.name}</span>
            {:else}<span class="ab none">Empty</span>{/if}
          {/each}
        </span>
        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>
      </button>
    {/if}

    <button type="button" class="btn primary block" disabled={!canEnterDungeon(game, hero)} onclick={enter}>Enter Floor {start}</button>
    {#if stop}<p class="sub">{stop}</p>{/if}
  </section>

  <h2>Floors</h2>
  <ol class="ladder">
    {#each rows as r (r.floor)}
      <li class="rung" class:done={r.done} class:next={r.next} class:mark={!!r.unlock}>
        <span class="num">{r.floor}</span>
        <span class="what">
          {#if r.unlock}
            {#if r.done || r.next}
              <b>{r.unlock.name}</b>{#if !r.unlock.built}<em>coming later</em>{/if}
            {:else}
              <b class="q"><Icon name="lock" size={13} /> Unlocks something</b>
            {/if}
          {:else if r.has}
            {#if (r.done || r.next) && r.reward.length}
              {#each r.reward as g (g.text)}<span class="rw" style="color:{r.done ? 'var(--muted)' : g.color}">{g.text}</span>{/each}
            {:else}
              <span class="g">Reward</span>
            {/if}
          {/if}
        </span>
        <span class="end">
          {#if r.done}<span class="tick" aria-label="Cleared">✓</span>{/if}
        </span>
      </li>
    {/each}
  </ol>
</div>

<style>
  .rec { padding: 14px; display: flex; flex-direction: column; gap: 12px; }
  small { display: block; font: 600 10px var(--f-mono); letter-spacing: .14em; text-transform: uppercase; color: var(--muted); }
  .big b { font: 700 30px var(--f-mono); font-stretch: 112.5%; line-height: 1.15; font-variant-numeric: tabular-nums; }
  .nextup { display: flex; flex-direction: column; gap: 6px; }
  .row { display: flex; justify-content: space-between; align-items: baseline; gap: 10px; }
  .nextup .row span { font: 600 11px var(--f-mono); letter-spacing: .08em; text-transform: uppercase; color: var(--accent); }
  .nextup .row b { font: 700 13px var(--f-mono); font-variant-numeric: tabular-nums; }
  .meter i { display: block; height: 100%; background: var(--accent); }

  /* Det næste Floor: alt, man skal vide for at sætte helten op til det. */
  .nf { padding: 12px; display: flex; flex-direction: column; gap: 10px; border-color: var(--accent); }
  .nfh { display: flex; justify-content: space-between; align-items: flex-end; gap: 10px; }
  .nfh b { font: 700 22px var(--f-mono); font-stretch: 112.5%; line-height: 1.15; font-variant-numeric: tabular-nums; }
  .rooms { display: flex; flex-direction: column; align-items: flex-end; gap: 2px; font: 600 11px var(--f-mono); color: var(--muted); text-align: right; }
  .rooms em { font-style: normal; color: var(--hero); }
  .foes { list-style: none; margin: 0; padding: 0; border: 1px solid var(--rule); border-radius: 10px; overflow: hidden; }
  .foes li { display: grid; grid-template-columns: 52px minmax(0, 1fr) auto; align-items: center; gap: 10px; padding: 7px 10px 7px 6px; border-top: 1px solid var(--rule); min-height: 52px; }
  .foes li:first-child { border-top: 0; }
  .fig { display: grid; place-items: center; }
  .who { min-width: 0; display: flex; flex-direction: column; gap: 1px; }
  .who b { font: 700 13px var(--f-mono); overflow-wrap: anywhere; }
  .foes :global(.tags) { justify-content: flex-end; max-width: 150px; }
  .gives { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; padding: 0 2px; }
  .list { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 4px 10px; font: 700 12px var(--f-mono); text-align: right; }
  .list .un { color: var(--accent); }
  .list em { font-style: normal; font-weight: 600; font-size: 11px; color: var(--muted); }
  .kit { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; gap: 4px 8px; padding: 8px 10px; border: 1px solid var(--rule); border-radius: 10px; background: var(--bg); color: var(--ink); cursor: pointer; text-align: left; }
  .kit small { grid-column: 1 / -1; }
  .kits { display: flex; flex-wrap: wrap; gap: 6px; min-width: 0; }
  .ab { display: inline-flex; align-items: center; gap: 5px; font: 600 11px var(--f-mono); border: 1px solid var(--rule); border-radius: 999px; padding: 2px 8px; white-space: nowrap; }
  .ab :global(svg) { color: var(--scroll); }
  .ab.none { border-style: dashed; color: var(--muted); }
  .kit > svg { color: var(--muted); }
  .btn:disabled { opacity: .45; cursor: default; }
  .seg button[aria-pressed="true"] { background: var(--ink); color: var(--surface); }

  .ladder { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; border: 1.5px solid var(--ink); border-radius: 12px; background: var(--surface); overflow: hidden; }
  .rung { display: grid; grid-template-columns: 36px minmax(0, 1fr) auto; align-items: center; gap: 10px; padding: 8px 12px; border-top: 1px solid var(--rule); min-height: 36px; }
  .rung:first-child { border-top: 0; }
  .num { font: 700 15px var(--f-mono); font-variant-numeric: tabular-nums; color: var(--muted); }
  .what { min-width: 0; display: flex; align-items: baseline; gap: 4px 10px; flex-wrap: wrap; font-size: 13px; }
  .what b { font: 700 13px var(--f-mono); }
  .what em { font-style: normal; font-size: 11px; color: var(--muted); }
  .what .q { display: inline-flex; align-items: center; gap: 6px; color: var(--accent); }
  .rw { font: 600 12px var(--f-mono); }
  .g { color: var(--muted); }
  .end { font: 600 11px var(--f-mono); white-space: nowrap; }
  .tick { color: var(--hero); font-weight: 700; }
  .rung.done .num { color: var(--hero); }
  .rung.done .what b { color: var(--ink); }
  .rung.next { background: var(--accent-soft); }
  .rung.next .num { color: var(--ink); }
</style>
