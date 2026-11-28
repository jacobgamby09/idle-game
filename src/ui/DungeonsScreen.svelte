<script lang="ts">
  // Dungeons (Permanent): World 1's tre Zone Dungeons, bygget ind i spillet 28. nov. 2026 (Jacobs plan 27. nov., uden Tiers).
  // Øverst Keys og en vælger for Dungeon. Derunder den valgte Dungeon: scenen, rummene og bossen med deres egenskaber, loot-tabellen
  // (det, hvert run giver, og de tre unikke drops med deres chancer: Collection Log), heltens Keystone-slot, Auto-Repeat og knappen.
  // Heltens abilities står ikke her: de vælges kun på skærmen Abilities (Jacobs ønske 28. nov. 2026).
  // Et run, spilleren selv starter, fylder skærmen (DelveRun.svelte). Auto-Repeat er en stående ordre og kører på heltens kort på Battle.
  // Skærmen har ingen forklarende tekst (Jacobs ønske 23. nov. 2026): reglerne står i wikien.
  import {
    KEYSTONES, RELICS, ZD, ZDUNGEONS, abilitiesUnlocked, autoOpen, bossDef, canEnterDelve, enterDelve, equipKeystone, isMountEnemy,
    keystoneSlot, setAuto, zdCollected, zdEnemy, zdEnemyId, zdOpen, zdWins, zoneDef,
    type Hero, type KeystoneId,
  } from '../core/index';
  import EnemyTags from './EnemyTags.svelte';
  import { game, save, ui } from './game.svelte';
  import HeroSwitch from './HeroSwitch.svelte';
  import Icon from './Icon.svelte';
  import { keystoneText, relicText, slotDef, tierClass } from './labels';
  import SpriteIcon from './SpriteIcon.svelte';
  import SceneStrip from './zones/SceneStrip.svelte';

  const hero = $derived(game.heroes[Math.min(ui.hero, game.heroes.length - 1)]!);
  // Skærmen åbner på en Dungeon, der er åben: den valgte, eller den sidste, der er åbnet.
  $effect(() => { if (!zdOpen(game, ui.dungeon)) ui.dungeon = ZDUNGEONS.filter(d => zdOpen(game, d.id)).at(-1)?.id ?? ZDUNGEONS[0]!.id; });
  const d = $derived(ZDUNGEONS.find(x => x.id === ui.dungeon)!);
  const zone = $derived(zoneDef(d.zone));
  const room = $derived(zdEnemy(zdEnemyId(d.id, 1)));
  const boss = $derived(zdEnemy(zdEnemyId(d.id, ZD.rooms + 1)));
  const wins = $derived(zdWins(game, d.id));
  const found = $derived(zdCollected(game, d.id));
  /** Zonens slots, som det sikre gear-drop vælges blandt. */
  const slots = $derived([...new Set(zone.mobs.map(m => m.drop.slot))].map(s => slotDef(s).name));
  const scrollsKnown = $derived(abilitiesUnlocked(game));
  const pct = (v: number): string => `${Math.round(v * 100)}%`;

  /** Hvorfor helten ikke kan gå ind lige nu, eller null. */
  function blocked(h: Hero): string | null {
    const f = h.fight;
    if (f.mode === 'boss') return `${h.name} is in a boss attempt.`;
    if (f.mode === 'dungeon') return `${h.name} is already inside.`;
    if (f.phase === 'dead') return `${h.name} is down and will be back in a moment.`;
    if ((f.next && isMountEnemy(f.next)) || (f.enemy && isMountEnemy(f.enemy.id))) return 'A mount is in the lane. Catch it first.';
    if (game.zd.keys <= game.heroes.filter(x => x.fight.delve).length) return 'No Key.';
    return null;
  }
  const stop = $derived(blocked(hero));

  function enter() {
    if (!enterDelve(game, hero, d.id)) return;
    save();
    // Runnet fylder skærmen, til det er slut (DelveRun.svelte).
    ui.delve = { hero: hero.id, id: d.id };
  }
  function toggleAuto() {
    setAuto(game, hero, hero.auto === d.id ? null : d.id);
    save();
  }

  // Keystone-slottet: et tryk folder de fundne Keystones ud.
  let picking = $state(false);
  const stones = $derived(KEYSTONES.filter(k => game.zd.keystones[k.id]));
  const wearer = (id: KeystoneId): Hero | undefined => game.heroes.find(h => h.keystone === id);
  function wear(id: KeystoneId | null) {
    if (equipKeystone(game, hero, id)) { save(); picking = false; }
  }
</script>

<div class="view-in">
  <div class="shead">
    <h1>Dungeons</h1>
    <span class="keys" title="Keys"><Icon name="key" size={16} /><b>{game.zd.keys}</b> {game.zd.keys === 1 ? 'Key' : 'Keys'}</span>
  </div>

  <HeroSwitch />

  <div class="pick" role="group" aria-label="Choose Dungeon">
    {#each ZDUNGEONS as x (x.id)}
      {#if zdOpen(game, x.id)}
        <button type="button" class="dg" aria-pressed={ui.dungeon === x.id} class:full={zdCollected(game, x.id) >= 3} onclick={() => (ui.dungeon = x.id)}>
          <b>{x.name}</b>
          <span>{zdCollected(game, x.id)}/3</span>
        </button>
      {:else}
        <div class="dg locked" role="img" aria-label="Locked. Defeat {bossDef(x.opens).name}.">
          <b><Icon name="lock" size={12} /> {zoneDef(x.zone).name}</b>
          <span>{bossDef(x.opens).name}</span>
        </div>
      {/if}
    {/each}
  </div>

  <section class="card dn" class:full={found >= 3} aria-label={d.name}>
    <SceneStrip zone={d.zone} h={22} />
    <div class="dnh">
      <div>
        <small>{zone.name}</small>
        <b>{d.name}</b>
      </div>
      <span class="runs">{ZD.rooms} rooms + Boss{#if wins > 0}<em>{wins} {wins === 1 ? 'run' : 'runs'} won</em>{/if}</span>
    </div>

    <ul class="foes">
      <li>
        <span class="fig"><SpriteIcon id={room.look} scale={2} /></span>
        <span class="who"><small>Rooms</small><b>{zone.mobs.map(m => m.name).join(', ')}</b></span>
        <EnemyTags enemy={room} />
      </li>
      <li>
        <span class="fig"><SpriteIcon id={boss.look} scale={2} /></span>
        <span class="who"><small>Boss</small><b>{boss.name}</b></span>
        <EnemyTags enemy={boss} />
      </li>
    </ul>

    <!-- Loot-tabellen: det, hvert run giver, og de tre unikke drops med deres chancer. Det, der ikke er fundet, er en mørk silhuet. -->
    <div class="loot">
      <div class="lh"><small>Every run</small></div>
      <div class="every">
        <span class="gd"><Icon name="coin" size={13} /> Gold</span>
        <span class={tierClass(d.gear)}><b class="tier">T{d.gear}</b> {slots.join(', ')}</span>
        {#if scrollsKnown}<span class="sc"><Icon name="scroll" size={13} /> +{d.scrolls} Scrolls</span>{/if}
        <span class="sh">Shard {pct(ZD.shard)}</span>
      </div>

      <div class="lh"><small>Collection</small><b class:done={found >= 3}>{found}/3</b></div>
      <ul class="uniq">
        {#each d.relics as id (id)}
          {@const r = RELICS.find(x => x.id === id)!}
          {@const lv = game.zd.relics[id] ?? 0}
          <li class:missing={lv === 0}>
            <span class="gem relic"><Icon name="relic" size={18} /></span>
            <span class="what">
              <b>{r.name}{#if lv > 0}<i>Lv {lv}/{r.max}</i>{/if}</b>
              <span>{relicText(id, lv)}{#if lv > 0 && lv < r.max}<em>&nbsp;→ {relicText(id, lv + 1).match(/\d+%/)?.[0]}</em>{/if}</span>
            </span>
            <span class="odds">{pct(r.chance)}</span>
          </li>
        {/each}
        {#each KEYSTONES.filter(k => k.id === d.keystone) as k (k.id)}
          {@const has = game.zd.keystones[k.id]}
          <li class:missing={!has} class="stone">
            <span class="gem key"><Icon name="keystone" size={18} /></span>
            <span class="what">
              <b>{k.name}<i>Keystone</i></b>
              <span>{keystoneText(k.id)}</span>
            </span>
            <span class="odds">{has ? '✓' : pct(k.chance)}</span>
          </li>
        {/each}
      </ul>
      {#if found >= 3}<p class="bonus">+{pct(ZD.collection)} Keys in {zone.name}</p>{/if}
    </div>

    {#if keystoneSlot(game)}
      <div class="kslot">
        <button type="button" class="kit" aria-expanded={picking} onclick={() => (picking = !picking)} aria-label="{hero.name}'s Keystone. Change it">
          <small>{hero.name}'s Keystone</small>
          <span class="kits">
            {#if hero.keystone}<span class="ab stone"><Icon name="keystone" size={14} />{KEYSTONES.find(k => k.id === hero.keystone)!.name}</span>
            {:else}<span class="ab none">Empty</span>{/if}
          </span>
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d={picking ? 'M6 15l6-6 6 6' : 'M6 9l6 6 6-6'}/></svg>
        </button>
        {#if picking}
          <ul class="stones">
            {#each stones as k (k.id)}
              {@const on = hero.keystone === k.id}
              {@const other = wearer(k.id)}
              <li>
                <span class="what">
                  <b>{k.name}{#if other && !on}<i>{other.name}</i>{/if}</b>
                  <span>{keystoneText(k.id)}</span>
                </span>
                <button type="button" class="btn sm" class:primary={!on} disabled={hero.fight.mode !== 'farm'} onclick={() => wear(on ? null : k.id)}>{on ? 'Remove' : 'Equip'}</button>
              </li>
            {/each}
          </ul>
        {/if}
      </div>
    {/if}

    <div class="auto">
      <span>
        <b>Auto-Repeat</b>
        {#if !autoOpen(game, d.id)}<small><Icon name="lock" size={11} /> Win one run</small>
        {:else if hero.auto && hero.auto !== d.id}<small>{hero.name} repeats {ZDUNGEONS.find(x => x.id === hero.auto)!.name}</small>{/if}
      </span>
      <button type="button" class="sw" role="switch" aria-checked={hero.auto === d.id} aria-label="Auto-Repeat {d.name} with {hero.name}" disabled={!autoOpen(game, d.id)} onclick={toggleAuto}><i></i></button>
    </div>

    <button type="button" class="btn primary block" disabled={!canEnterDelve(game, hero, d.id)} onclick={enter}>Enter {d.name} <span class="cost"><Icon name="key" size={14} /> 1</span></button>
    {#if stop}<p class="sub">{stop}</p>{/if}
  </section>
</div>

<style>
  small { display: block; font: 600 10px var(--f-mono); letter-spacing: .14em; text-transform: uppercase; color: var(--muted); }
  .keys { display: inline-flex; align-items: center; gap: 6px; font: 600 12px var(--f-mono); color: var(--muted); }
  .keys :global(svg) { color: var(--key); }
  .keys b { font-size: 15px; color: var(--ink); font-variant-numeric: tabular-nums; }

  .pick { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; }
  .dg { display: flex; flex-direction: column; gap: 3px; align-items: flex-start; min-width: 0; padding: 8px 10px; border: 1.5px solid var(--rule); border-radius: 10px; background: var(--surface); color: var(--ink); text-align: left; cursor: pointer; }
  .dg b { font: 700 12px var(--f-mono); overflow-wrap: anywhere; display: inline-flex; align-items: center; gap: 5px; }
  .dg span { font: 600 11px var(--f-mono); color: var(--muted); font-variant-numeric: tabular-nums; }
  .dg[aria-pressed="true"] { border-color: var(--accent); background: var(--accent-soft); }
  .dg.full span { color: var(--gold); }
  .dg.locked { border-style: dashed; background: transparent; color: var(--muted); cursor: default; }

  .dn { padding: 12px; display: flex; flex-direction: column; gap: 10px; overflow: hidden; }
  .dn.full { border-color: var(--gold); }
  .dn :global(canvas) { margin: -12px -12px 0; width: calc(100% + 24px); }
  .dnh { display: flex; justify-content: space-between; align-items: flex-end; gap: 10px; }
  .dnh b { font: 700 20px var(--f-mono); font-stretch: 112.5%; line-height: 1.15; }
  .runs { display: flex; flex-direction: column; align-items: flex-end; gap: 2px; font: 600 11px var(--f-mono); color: var(--muted); text-align: right; }
  .runs em { font-style: normal; color: var(--hero); }
  .foes { list-style: none; margin: 0; padding: 0; border: 1px solid var(--rule); border-radius: 10px; overflow: hidden; }
  .foes li { display: grid; grid-template-columns: 52px minmax(0, 1fr) auto; align-items: center; gap: 10px; padding: 7px 10px 7px 6px; border-top: 1px solid var(--rule); min-height: 52px; }
  .foes li:first-child { border-top: 0; }
  .fig { display: grid; place-items: center; }
  .who { min-width: 0; display: flex; flex-direction: column; gap: 1px; }
  .who b { font: 700 13px var(--f-mono); overflow-wrap: anywhere; }
  .foes :global(.tags) { justify-content: flex-end; max-width: 150px; }

  .loot { display: flex; flex-direction: column; gap: 8px; }
  .lh { display: flex; justify-content: space-between; align-items: baseline; }
  .lh b { font: 700 12px var(--f-mono); color: var(--muted); font-variant-numeric: tabular-nums; }
  .lh b.done { color: var(--gold); }
  .every { display: flex; flex-wrap: wrap; gap: 6px; }
  .every span { display: inline-flex; align-items: center; gap: 5px; font: 600 11px var(--f-mono); border: 1px solid var(--rule); border-radius: 999px; padding: 3px 9px; }
  .every .gd :global(svg) { color: var(--gold); }
  .every .sc :global(svg) { color: var(--scroll); }
  .every .sh { color: var(--muted); }
  .every .tier { font-weight: 700; }
  .every .t1 .tier { color: var(--t1); } .every .t2 .tier { color: var(--t2); } .every .t3 .tier { color: var(--t3); } .every .t4 .tier { color: var(--t4); } .every .t5 .tier { color: var(--t5); }
  .uniq, .stones { list-style: none; margin: 0; padding: 0; border: 1px solid var(--rule); border-radius: 10px; overflow: hidden; }
  .uniq li, .stones li { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; align-items: center; gap: 10px; padding: 8px 10px; border-top: 1px solid var(--rule); }
  .stones li { grid-template-columns: minmax(0, 1fr) auto; }
  .uniq li:first-child, .stones li:first-child { border-top: 0; }
  .gem { width: 34px; height: 34px; border-radius: 9px; display: grid; place-items: center; border: 1.5px solid var(--hero); color: var(--hero); background: var(--bg); }
  .gem.key { border-color: var(--gold); color: var(--gold); }
  .missing .gem { border-color: var(--rule); border-style: dashed; color: #0b0716; background: #1c1530; }
  .missing .what b, .missing .what span { color: var(--muted); }
  .what { min-width: 0; display: flex; flex-direction: column; gap: 2px; }
  .what b { font: 700 13px var(--f-mono); display: flex; flex-wrap: wrap; align-items: baseline; gap: 2px 8px; }
  .what b i { font: 600 10px var(--f-mono); font-style: normal; letter-spacing: .08em; text-transform: uppercase; color: var(--hero); }
  .stone .what b i { color: var(--gold); }
  .stones .what b i { color: var(--muted); }
  .what span { font-size: 12px; color: var(--ink); text-wrap: pretty; }
  .what em { font-style: normal; color: var(--muted); }
  .odds { font: 700 12px var(--f-mono); color: var(--muted); font-variant-numeric: tabular-nums; }
  .uniq li:not(.missing) .odds { color: var(--hero); }
  .bonus { margin: 0; font: 600 12px var(--f-mono); color: var(--gold); text-align: right; }

  .kit { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; gap: 4px 8px; width: 100%; padding: 8px 10px; border: 1px solid var(--rule); border-radius: 10px; background: var(--bg); color: var(--ink); cursor: pointer; text-align: left; }
  .kit small { grid-column: 1 / -1; }
  .kits { display: flex; flex-wrap: wrap; gap: 6px; min-width: 0; }
  .ab { display: inline-flex; align-items: center; gap: 5px; font: 600 11px var(--f-mono); border: 1px solid var(--rule); border-radius: 999px; padding: 2px 8px; white-space: nowrap; }
  .ab.stone :global(svg) { color: var(--gold); }
  .ab.none { border-style: dashed; color: var(--muted); }
  .kit > svg { color: var(--muted); }
  .kslot { display: flex; flex-direction: column; gap: 6px; }

  .auto { display: flex; justify-content: space-between; align-items: center; gap: 10px; padding: 2px 2px; }
  .auto b { font: 700 13px var(--f-mono); }
  .auto small { display: inline-flex; align-items: center; gap: 4px; letter-spacing: .06em; margin-top: 2px; }
  .sw { flex: none; width: 46px; height: 26px; border-radius: 999px; border: 1.5px solid var(--ink); background: var(--bg); padding: 0; cursor: pointer; position: relative; }
  .sw i { position: absolute; top: 3px; left: 3px; width: 17px; height: 17px; border-radius: 50%; background: var(--muted); transition: transform .15s ease; }
  .sw[aria-checked="true"] { background: var(--hero); border-color: var(--hero); }
  .sw[aria-checked="true"] i { transform: translateX(20px); background: var(--bg); }
  .sw:disabled { opacity: .4; cursor: not-allowed; }
  .cost { display: inline-flex; align-items: center; gap: 3px; margin-left: 8px; font: 700 12px var(--f-mono); opacity: .85; }
  .btn:disabled { opacity: .45; cursor: default; }
  @media (prefers-reduced-motion: reduce) { .sw i { transition: none; } }
</style>
