<script lang="ts">
  // Dungeons (Permanent): World 1's tre Zone Dungeons, bygget ind i spillet 28. nov. 2026 (Jacobs plan 27. nov., uden Tiers).
  // Øverst en vælger for Dungeon. Derunder den valgte Dungeon: scenen med et mørkt, køligt skær, rummene og bossen med deres egenskaber,
  // Auto-Repeat og knappen (så den altid kan ses uden at scrolle), og så loot-tabellen: det, hvert run giver, og de tre unikke drops
  // med deres chancer (Collection Log), og heltens Keystone-slot. Strammet op 28. nov. 2026 efter Jacobs fem punkter: skillelinjer
  // i stedet for bokse i bokse, rummene på én linje, og Keys står kun i HUD'en og på knappen.
  // Heltens abilities står ikke her: de vælges kun på skærmen Abilities (Jacobs ønske 28. nov. 2026).
  // Et run, spilleren selv starter, fylder skærmen (DelveRun.svelte). Auto-Repeat er en stående ordre og kører på heltens kort på Battle.
  // Skærmen har ingen forklarende tekst (Jacobs ønske 23. nov. 2026): reglerne står i wikien.
  // Version 91 (Jacobs valg 6. dec. 2026): samlingen er en klassisk Drop Table. Hver række viser ikon, navn, hele det mulige interval
  // ("+3–10% Hero XP") og drop-chancen til højre. Ejer man fundet, står kun "Owned +5%" i kvalitetens farve (guld ved max): ingen bjælke og ingen "Roll 20%".
  // Relics-skærmen er hjemmet for Relics og Keystones: heltens Keystone-slot er her en genvej dertil.
  import { RUNS,
    KEYSTONES, LOOP2, RELICS, ZD, ZDUNGEONS, zdGateName, abilitiesUnlocked, autoOpen, canEnterDelve, enterDelve, isMountEnemy,
    keystoneSlot, rollOf, setAuto, zdCollected, zdEnemy, zdEnemyId, zdFree, zdOpen, zdRing, zdRoomCount, zdUniques, zdWait, zdWins, zoneDef, ATLAS,
    type Hero,
  } from '../core/index';
  import BossTag from './BossTag.svelte';
  import EnemyTags from './EnemyTags.svelte';
  import { game, go, save, ui } from './game.svelte';
  import HeroSwitch from './HeroSwitch.svelte';
  import Icon from './Icon.svelte';
  import { DELVE_VISUALS, hdIconUrl } from './art/hd';
  import { clock, gradeColor, keystoneRollText, keystoneText, relicLine, relicRangeText, relicText, rollMax, slotDef, stoneLine, tierClass } from './labels';
  import SpriteIcon from './SpriteIcon.svelte';
  import SceneStrip from './zones/SceneStrip.svelte';

  const hero = $derived(game.heroes[Math.min(ui.hero, game.heroes.length - 1)]!);
  // Skærmen åbner på en Dungeon, der er åben: den valgte, eller den sidste, der er åbnet.
  $effect(() => { if (!zdOpen(game, ui.dungeon)) ui.dungeon = ZDUNGEONS.filter(d => zdOpen(game, d.id)).at(-1)?.id ?? ZDUNGEONS[0]!.id; });
  const d = $derived(ZDUNGEONS.find(x => x.id === ui.dungeon)!);
  const vis = $derived(DELVE_VISUALS[d.id]);
  /** Hvor Dungeonen hører til: zonens navn, og på Atlas ringen, dens Landmark-node ligger i (version 89). */
  const place = (x: { id: typeof d.id; zone: string }): string => (ATLAS.on ? `Ring ${zdRing(x.id)}` : zoneDef(x.zone).name);
  const zoneName = $derived(place(d));
  const zone = $derived(zoneDef(d.zone));
  const room = $derived(zdEnemy(zdEnemyId(d.id, 1)));
  const roomCount = $derived(zdRoomCount(d.id));
  const boss = $derived(zdEnemy(zdEnemyId(d.id, roomCount + 1)));
  /** Mossy Burrow koster aldrig en Key: efter en sejr har den en pause i stedet. */
  const free = $derived(zdFree(d.id));
  const wait = $derived(zdWait(game, d.id));
  const uniques = $derived(zdUniques(d.id));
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
    // En helt, der hakker på årer, går direkte ind (kun et forsøg mod en Mine Boss holder den tilbage).
    if (f.mode === 'mine' && f.boss) return `${h.name} is fighting a Mine Boss.`;
    if (free) return null;
    if (game.zd.keys <= game.heroes.filter(x => x.fight.delve && !zdFree(x.fight.delve)).length) return 'No Key.';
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
</script>

<div class="view-in">
  <div class="shead"><h1>Dungeons</h1></div>

  <HeroSwitch />

  <div class="pick" role="group" aria-label="Choose Dungeon" style="grid-template-columns:repeat({ZDUNGEONS.length > 3 ? 2 : 3}, minmax(0, 1fr))">
    {#each ZDUNGEONS as x (x.id)}
      {#if zdOpen(game, x.id)}
        <button type="button" class="dg" aria-pressed={ui.dungeon === x.id} class:full={zdCollected(game, x.id) >= zdUniques(x.id)} onclick={() => (ui.dungeon = x.id)}>
          <b>{x.name}</b>
          <span>{zdCollected(game, x.id)}/{zdUniques(x.id)}</span>
        </button>
      {:else}
        <div class="dg locked" role="img" aria-label="Locked. {ATLAS.on ? 'Conquer' : 'Defeat'} {zdGateName(x.id)}{ATLAS.on ? ' on the Atlas' : ''}.">
          <b><Icon name="lock" size={12} /> {place(x)}</b>
          <span>{zdGateName(x.id)}</span>
        </div>
      {/if}
    {/each}
  </div>

  <section class="card dn" class:full={found >= uniques} aria-label={d.name}>
    <!-- Dungeonens egen High-Craft Pixel Art baggrund. -->
    <div class="scene {d.id}"><SceneStrip zone={vis.bg} h={36} /></div>
    <div class="dnh">
      <div>
        <small>{zoneName}</small>
        <b>{d.name}</b>
      </div>
      {#if wins > 0}<span class="runs">{wins} {wins === 1 ? 'run' : 'runs'} won</span>{/if}
    </div>

    <div class="foes">
      <div class="foe">
        <span class="figs" aria-hidden="true">{#each vis.mobs as m (m)}<SpriteIcon id={m} scale={2} />{/each}</span>
        <b>{roomCount} rooms</b>
        <EnemyTags enemy={room} />
      </div>
      <div class="foe">
        <span class="figs" aria-hidden="true"><SpriteIcon id={vis.boss} scale={2} /></span>
        <b>{boss.name}</b>
        <BossTag />
        <EnemyTags enemy={boss} />
      </div>
    </div>

    <div class="go">
      <div class="auto">
        <span>
          <b>Auto-Repeat</b>
          {#if !autoOpen(game, d.id)}<small><Icon name="lock" size={11} /> Win one run</small>
          {:else if hero.auto && hero.auto !== d.id}<small>{hero.name} repeats {ZDUNGEONS.find(x => x.id === hero.auto)!.name}</small>{/if}
        </span>
        <button type="button" class="sw" role="switch" aria-checked={hero.auto === d.id} aria-label="Auto-Repeat {d.name} with {hero.name}" disabled={!autoOpen(game, d.id)} onclick={toggleAuto}><i></i></button>
      </div>
      <button type="button" class="btn primary block" disabled={!canEnterDelve(game, hero, d.id)} onclick={enter}>Enter {d.name}
        {#if !free}<span class="cost"><Icon name="key" size={14} /> 1</span>{:else if wait > 0}<span class="cost">{clock(wait)}</span>{:else}<span class="cost">Free</span>{/if}</button>
      {#if stop}<p class="sub">{stop}</p>{/if}
    </div>

    <!-- Det, hvert run giver, og derunder Drop Table: de unikke drops med deres interval og chance. Det, der ikke er fundet, er en silhuet. -->
    <div class="lh"><small>Every run</small></div>
    <div class="every">
      <span class="gd"><Icon name="coin" size={13} /> Gold</span>
      <span class={tierClass(d.gear)}><b class="tier">T{d.gear}</b> {slots.join(', ')}</span>
      {#if scrollsKnown && d.scrolls > 0}<span class="sc"><Icon name="scroll" size={13} /> +{d.scrolls} Scrolls</span>{/if}
      {#if scrollsKnown && wins === 0 && (d.bonus ?? 0) > 0}<span class="sc"><Icon name="scroll" size={13} /> First win +{d.bonus}</span>{/if}
      {#if !RUNS.on}<span class="sh">Shard {pct(ZD.shard)}</span>{/if}
    </div>

    <div class="lh">
      <small>Drop Table · <b class:done={found >= uniques}>{found}/{uniques}</b></small>
      {#if d.keystone}<span class="goal" class:done={found >= uniques}>{uniques}/{uniques}: +{pct(ZD.collection)} {zoneName} Keys</span>{/if}
    </div>
    <ul class="uniq">
      {#each d.relics as id (id)}
        {@const r = RELICS.find(x => x.id === id)!}
        {@const lv = game.zd.relics[id] ?? 0}
        {@const iconSrc = hdIconUrl('relic-' + id)}
        <li class:missing={lv === 0}>
          <span class="gem relic">{#if iconSrc}<img class="hd-ic" src={iconSrc} alt="" />{:else}<Icon name="relic" size={18} />{/if}</span>
          {#if LOOP2.on}
            <!-- Rækken viser altid hele intervallet. Det bedste fund gemmes og står som "Owned +5%" i sin kvalitets farve. -->
            {@const q = rollOf(game, id)}
            <span class="what">
              <b>{r.name}{#if lv > 0}<i class="own" style="--g:{gradeColor(q)}">Owned: <b>{relicLine(id, q).val}</b>{#if rollMax(q)}<u>MAX</u>{/if}</i>{/if}</b>
              <span>{relicRangeText(id)}</span>
            </span>
          {:else}
            <span class="what">
              <b>{r.name}<i>{lv}/{r.max}</i></b>
              <span>{relicText(id, lv)}{#if lv > 0 && lv < r.max}<em>&nbsp;→ {relicText(id, lv + 1).match(/\d+%/)?.[0]}</em>{/if}</span>
            </span>
          {/if}
          <span class="odds">{pct(r.chance)}</span>
        </li>
      {/each}
      {#each KEYSTONES.filter(k => k.id === d.keystone) as k (k.id)}
        {@const has = game.zd.keystones[k.id]}
        {@const kSrc = hdIconUrl('keystone-' + k.id)}
        <li class:missing={!has} class="stone">
          <span class="gem key">{#if kSrc}<img class="hd-ic" src={kSrc} alt="" />{:else}<Icon name="keystone" size={18} />{/if}</span>
          {#if LOOP2.on}
            {@const q = rollOf(game, k.id)}
            <span class="what">
              <b>{k.name}{#if has}<i class="own" style="--g:{gradeColor(q)}">Owned: <b>{stoneLine(game, k.id, q).val}</b>{#if rollMax(q)}<u>MAX</u>{/if}</i>{:else}<i>Keystone</i>{/if}</b>
              <span>{keystoneRollText(game, k.id, false)}</span>
            </span>
            <span class="odds">{pct(k.chance)}</span>
          {:else}
            <span class="what">
              <b>{k.name}<i>Keystone</i></b>
              <span>{keystoneText(k.id)}</span>
            </span>
            <span class="odds">{has ? '✓' : pct(k.chance)}</span>
          {/if}
        </li>
      {/each}
    </ul>

    {#if keystoneSlot(game)}
      <!-- Heltens Keystone: den skiftes på Relics, og rækken her er genvejen dertil. -->
      <button type="button" class="kit" onclick={() => go('relics')} aria-label="{hero.name}'s Keystone. Change it on Relics">
        <small>{hero.name}'s Keystone</small>
        <span class="kits">
          {#if hero.keystone}
            {@const eqSrc = hdIconUrl('keystone-' + hero.keystone)}
            <span class="ab stone">{#if eqSrc}<img class="hd-ic sm" src={eqSrc} alt="" />{:else}<Icon name="keystone" size={14} />{/if}{KEYSTONES.find(k => k.id === hero.keystone)!.name}</span>
          {:else}<span class="ab none">Empty</span>{/if}
        </span>
        <span class="lnk">Relics ›</span>
      </button>
    {/if}
  </section>
</div>

<style>
  small { display: block; font: 600 10px var(--f-mono); letter-spacing: .14em; text-transform: uppercase; color: var(--muted); }
  .pick { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; }
  .dg { display: flex; flex-direction: column; gap: 3px; align-items: flex-start; min-width: 0; padding: 8px 10px; border: 1.5px solid var(--rule); border-radius: 10px; background: var(--surface); color: var(--ink); text-align: left; cursor: pointer; }
  .dg b { font: 700 12px var(--f-mono); overflow-wrap: anywhere; display: inline-flex; align-items: center; gap: 5px; }
  .dg span { font: 600 11px var(--f-mono); color: var(--muted); font-variant-numeric: tabular-nums; }
  .dg[aria-pressed="true"] { border-color: var(--accent); background: var(--accent-soft); }
  .dg.full span { color: var(--gold); }
  .dg.locked { border-style: dashed; background: transparent; color: var(--muted); cursor: default; }

  .dn { padding: 12px; display: flex; flex-direction: column; gap: 12px; overflow: hidden; }
  .dn.full { border-color: var(--gold); }
  /* Scenen: Dungeonens egen baggrund med en diskret vignet mod kortkanten. */
  .scene { position: relative; margin: -12px -12px 0; }
  .scene::before { content: ''; position: absolute; inset: 0; z-index: 1; background: linear-gradient(180deg, transparent 62%, rgba(16, 12, 32, .55)); pointer-events: none; }
  .hd-ic { width: 26px; height: 26px; object-fit: contain; image-rendering: pixelated; }
  .hd-ic.sm { width: 16px; height: 16px; }
  .missing .hd-ic { filter: grayscale(1) brightness(.42); opacity: .75; }
  .dnh { display: flex; justify-content: space-between; align-items: flex-end; gap: 10px; }
  .dnh b { font: 700 20px var(--f-mono); font-stretch: 112.5%; line-height: 1.15; }
  .runs { font: 600 11px var(--f-mono); color: var(--hero); white-space: nowrap; }

  /* Rummene og bossen: to linjer med en skillelinje imellem, uden en boks om. */
  .foes { display: flex; flex-direction: column; border-top: 1px solid var(--rule); border-bottom: 1px solid var(--rule); }
  .foe { display: grid; grid-template-columns: auto auto minmax(0, 1fr); align-items: center; gap: 6px 10px; padding: 8px 0; min-height: 50px; }
  .foe + .foe { border-top: 1px solid var(--rule); }
  .figs { display: flex; align-items: flex-end; min-width: 88px; }
  .figs :global(canvas + canvas) { margin-left: -4px; }
  .foe > b { min-width: 0; font: 700 13px var(--f-mono); white-space: nowrap; }
  .foe :global(.tags) { justify-content: flex-end; justify-self: end; }
  /* Bossens række: BOSS-mærket står yderst til højre, og egenskaberne på deres egen linje under, så navnet ikke klemmes. */
  .foe > :global(.bosstag) { justify-self: end; }
  .foe > :global(.bosstag + .tags) { grid-column: 1 / -1; justify-self: start; justify-content: flex-start; }

  /* Knappen og Auto-Repeat står lige under fjenderne, så de kan ses uden at scrolle. */
  .go { display: flex; flex-direction: column; gap: 8px; }

  .lh { display: flex; justify-content: space-between; align-items: baseline; gap: 10px; margin-bottom: -6px; }
  .lh small b { font-variant-numeric: tabular-nums; color: var(--ink); }
  .lh small b.done { color: var(--gold); }
  .lh small, .goal { white-space: nowrap; }
  .goal { font: 600 10px var(--f-mono); color: var(--muted); text-align: right; }
  .goal.done { color: var(--gold); }
  .every { display: flex; flex-wrap: wrap; gap: 6px; }
  .every span { display: inline-flex; align-items: center; gap: 5px; font: 600 11px var(--f-mono); border: 1px solid var(--rule); border-radius: 999px; padding: 3px 9px; }
  .every .gd :global(svg) { color: var(--gold); }
  .every .sc :global(svg) { color: var(--scroll); }
  .every .sh { color: var(--muted); }
  .every .tier { font-weight: 700; }
  .every .t1 .tier { color: var(--t1); } .every .t2 .tier { color: var(--t2); } .every .t3 .tier { color: var(--t3); } .every .t4 .tier { color: var(--t4); } .every .t5 .tier { color: var(--t5); }
  /* Drop Table: rækker med skillelinjer. */
  .uniq { list-style: none; margin: 0; padding: 0; }
  .uniq { border-top: 1px solid var(--rule); }
  .uniq li { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; align-items: center; gap: 10px; }
  .uniq li { padding: 9px 0; border-bottom: 1px solid var(--rule); }
  .uniq li:last-child { border-bottom: 0; padding-bottom: 0; }
  .gem { width: 34px; height: 34px; border-radius: 9px; display: grid; place-items: center; border: 1.5px solid var(--hero); color: var(--hero); background: var(--bg); }
  .gem.key { border-color: var(--gold); color: var(--gold); }
  .missing .gem { border-color: #5d5488; border-style: dashed; color: #4f4680; background: #1a1430; }
  .missing .what b, .missing .what span { color: var(--muted); }
  .what { min-width: 0; display: flex; flex-direction: column; gap: 2px; }
  .what b { font: 700 13px var(--f-mono); display: flex; flex-wrap: wrap; align-items: center; gap: 4px 8px; }
  .what b i { font: 600 10px var(--f-mono); font-style: normal; letter-spacing: .08em; text-transform: uppercase; color: var(--hero); font-variant-numeric: tabular-nums; }
  .missing .what b i { color: var(--muted); }
  .stone .what b i { color: var(--gold); }
  /* "Owned +5%": den kompakte status på et fund, man har. Tallet har kvalitetens farve (guld ved max), og der er hverken bjælke eller "Roll". */
  .what b i.own { display: inline-flex; align-items: baseline; gap: 5px; color: var(--muted); letter-spacing: .06em; border: 1px solid color-mix(in srgb, var(--g) 45%, transparent); background: color-mix(in srgb, var(--g) 9%, transparent); border-radius: 5px; padding: 1px 6px; }
  .what b i.own b { display: inline; font: 700 11px var(--f-mono); letter-spacing: 0; color: var(--g); }
  .what b i.own u { font: 700 8px var(--f-mono); letter-spacing: .1em; text-decoration: none; color: var(--gold); }
  .what span { font-size: 12px; color: var(--ink); text-wrap: pretty; }
  .what em { font-style: normal; color: var(--muted); }
  /* Drop-chancen pr. run står til højre, som i en klassisk Drop Table. */
  .odds { font: 700 13px var(--f-mono); color: var(--ink); font-variant-numeric: tabular-nums; text-align: right; }
  .missing .odds { color: var(--muted); }

  .kit { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; gap: 4px 8px; width: 100%; padding: 8px 10px; border: 1px solid var(--rule); border-radius: 10px; background: var(--bg); color: var(--ink); cursor: pointer; text-align: left; }
  .kit small { grid-column: 1 / -1; }
  .kits { display: flex; flex-wrap: wrap; gap: 6px; min-width: 0; }
  .ab { display: inline-flex; align-items: center; gap: 5px; font: 600 11px var(--f-mono); border: 1px solid var(--rule); border-radius: 999px; padding: 2px 8px; white-space: nowrap; }
  .ab.stone :global(svg) { color: var(--gold); }
  .ab.none { border-style: dashed; color: var(--muted); }
  .lnk { font: 600 11px var(--f-mono); color: var(--accent); white-space: nowrap; }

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
