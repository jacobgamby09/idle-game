<script lang="ts">
  // Rammen om QoL-skitsen: spillet selv (App) og et panel til at starte forskellige steder og vise unlock-kortene.
  // Mob-arket og unlock-kortet er siden bygget ind i spillet (21. nov. 2026), så siden er nu en testside.
  import {
    MOUNT_PREFIX, ascensionUnlocked, bountiesUnlocked, masteryUnlocked, mountLevel, shopUnlocked, slotOpen, syncRecruits, unlockFloor, zoneOpen,
  } from '../../src/core/index';
  import { caves, forest, fresh } from '../presets';
  import App from '../../src/App.svelte';
  import { game, onEvent, resetGame, ui } from '../../src/ui/game.svelte';
  import { UNLOCKS, announce, heroUnlock, unlocks, zoneUnlock } from '../../src/ui/unlocks.svelte';

  const wide = typeof matchMedia !== 'undefined' && matchMedia('(min-width: 860px)').matches;
  let open = $state(wide);

  // ---------- steder at starte (art/presets.ts) ----------
  const STARTS = [
    { id: 'new', label: 'Forfra', make: fresh },
    { id: 'forest', label: 'Forest åben', make: forest },
    { id: 'caves', label: 'Caves, to helte', make: caves },
  ];
  let start = $state('forest');
  function jump(id: string) {
    start = id;
    hunting = false;
    unlocks.queue.length = 0;
    resetGame(STARTS.find(x => x.id === id)!.make());
  }

  // ---------- kort, der kan vises på et tryk ----------
  let hunting = $state(false);
  const cards = $derived([
    { label: 'Mastery', ok: masteryUnlocked(game), show: () => announce(UNLOCKS.mastery) },
    { label: 'Bounties', ok: bountiesUnlocked(game), show: () => announce(UNLOCKS.bounties) },
    { label: 'Shop', ok: shopUnlocked(game), show: () => announce(UNLOCKS.shop) },
    { label: 'Ascension', ok: ascensionUnlocked(game), show: () => announce(UNLOCKS.ascension) },
    { label: 'Forest', ok: zoneOpen(game, 'forest'), show: () => announce(zoneUnlock('forest')) },
    { label: 'Shield', ok: slotOpen(game, 'shield'), show: () => announce(UNLOCKS.shield) },
    { label: 'Hero 2', ok: bountiesUnlocked(game), show: recruit },
  ]);
  /** Hero 2 kommer rigtigt, hvis den ikke er der, og kortet vises. */
  function recruit() {
    if (game.heroes.length < 2) {
      game.dungeon.record = Math.max(game.dungeon.record, unlockFloor('hero'));
      syncRecruits(game);
      if (ui.screen !== 'hero') ui.fresh.hero = true;
    }
    announce(heroUnlock(game.heroes[1]!.name, 1));
  }
  /** Den første helts næste møde i banen er en vild Stag, så fangsten og kortet kan ses, som de sker i spillet. */
  function hunt() {
    const f = game.heroes[0]!.fight;
    if (f.mode !== 'farm') return;
    // Samme greb som når en helt skifter mob: helten går mod sit næste møde, som nu er mountet.
    Object.assign(f, { next: MOUNT_PREFIX + 'stag', enemy: null, phase: 'walk', timer: 0, atk: 0 });
    hunting = true;
  }
  $effect(() => onEvent(e => { if (e.t === 'mount') hunting = false; }));

  jump('forest');
</script>

<div class="sk">
  <details class="panel" bind:open>
    <summary><b>QoL-skitse</b><span>{open ? 'Skjul' : 'Start og kort'} ▾</span></summary>
    <div class="body">
      <p>Spillets egne skærme med et panel til at prøve mob-arket og unlock-kortene. Intet gemmes, og dit rigtige spil røres ikke.</p>

      <div class="grp">
        <h2>Start</h2>
        <div class="btns">
          {#each STARTS as s (s.id)}
            <button type="button" aria-pressed={start === s.id} onclick={() => jump(s.id)}>{s.label}</button>
          {/each}
        </div>
      </div>

      <div class="grp">
        <h2>1 · Skift mob</h2>
        <p>Tryk på feltet med zone og mob øverst til højre på heltens kort på Battle (det med kant og pil).</p>
      </div>

      <div class="grp">
        <h2>2 · Vis et unlock-kort</h2>
        <div class="btns">
          {#each cards as c (c.label)}
            <button type="button" disabled={!c.ok} onclick={c.show}>{c.label}</button>
          {/each}
          <button type="button" class="gold" disabled={hunting || mountLevel(game, 'stag') > 0} onclick={hunt}>{hunting ? 'Stag er på vej …' : 'Vild Stag ved næste møde'}</button>
        </div>
        <p>
          Tryk to hurtigt efter hinanden for at se køen.
          {#if start === 'new'}I <b>Forfra</b> kommer kortene af sig selv: Mastery efter det første kill, Bounties efter 10 og Shop ved 25 Gold. Brug Speed øverst til højre.{/if}
        </p>
      </div>
    </div>
  </details>

  <div class="stage"><App /></div>
</div>

<style>
  .sk { width: 100%; height: 100%; display: flex; flex-direction: column; align-items: center; }
  .stage { flex: 1; min-height: 0; width: 100%; display: flex; justify-content: center; }
  .panel { flex: none; width: 100%; max-width: 440px; background: #0b0716; border-bottom: 1.5px solid var(--gold); font-size: 13px; color: var(--muted); max-height: 60%; overflow-y: auto; }
  summary { list-style: none; cursor: pointer; display: flex; justify-content: space-between; align-items: center; gap: 10px; padding: 8px var(--gutter-r) 8px var(--gutter-l); font: 700 10px var(--f-mono); letter-spacing: .12em; text-transform: uppercase; }
  summary::-webkit-details-marker { display: none; }
  summary b { color: var(--gold); }
  summary span { color: var(--ink); }
  .body { padding: 2px var(--gutter-r) 12px var(--gutter-l); display: flex; flex-direction: column; gap: 10px; }
  p { margin: 0; text-wrap: pretty; }
  p b { color: var(--ink); font-weight: 600; }
  .grp { display: flex; flex-direction: column; gap: 6px; }
  h2 { margin: 0; font: 700 10px var(--f-mono); letter-spacing: .12em; text-transform: uppercase; color: var(--ink); }
  .btns { display: flex; flex-wrap: wrap; gap: 6px; }
  .btns button { font: 600 12px var(--f-mono); padding: 6px 10px; border-radius: 8px; border: 1.5px solid var(--rule); background: var(--surface); color: var(--ink); cursor: pointer; }
  .btns button[aria-pressed="true"] { background: var(--gold); border-color: var(--gold); color: var(--on-accent); }
  .btns button.gold { border-color: var(--gold); color: var(--gold); }
  .btns button:disabled { opacity: .4; cursor: not-allowed; }

  /* På en bred skærm står panelet ved siden af telefonen. */
  @media (min-width: 860px) {
    .sk { flex-direction: row; justify-content: center; align-items: stretch; }
    .panel { width: 340px; max-height: none; border-bottom: 0; border-left: 1.5px solid var(--gold); order: 2; }
    .panel summary { pointer-events: none; }
    .panel summary span { display: none; }
    .stage { flex: none; width: 440px; }
  }
</style>
