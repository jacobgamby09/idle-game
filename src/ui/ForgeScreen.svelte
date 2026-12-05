<script lang="ts">
  // The Forge (Permanent, Core Loop 2.0): hvert af de fælles gear-slots har et Forge Level (0 til 10), som koster Ore og Gold og løfter alt gear i slottet.
  // Level 3 åbner slottets Gem Socket, level 6 hæver loftet for merge til T7 og level 10 til T10. Under hvert slot står dets Socket:
  // et tryk folder de fundne Gems ud. Nederst står de fem slags Gems med deres roll og perfektionens farve (grå, blå, lilla, guld).
  // Skærmen har ingen løbende forklaringer: reglerne står i wikien.
  // Version 90 (Jacobs ønsker efter playtest-runde 2): effekt-linjen siger, at Forge løfter alt gear i slottet ("All Weapons: +8% → +12% Damage"),
  // de tre milepæle står altid under de ti hak med låst eller åben status, Forge-bonussen og Merge cap har en tap-forklaring, og en Gems kvalitet
  // står som "Roll 74%" (RollTag). Ore-oversigten viser kun Ore fra åbne Floors, og et level, der koster Ore fra et låst Floor, viser kun "Floor 2".
  import {
    FORGE, GEMS, ORES, canForge, fmt, forge, forgeCost, forgeLevel, forgeMult, gemFloor, mergeCap, openSlots, socketGem, socketOpen,
    type GemId, type SlotId,
  } from '../core/index';
  import { game, save } from './game.svelte';
  import { showHint } from './hint.svelte';
  import Icon, { type IconName } from './Icon.svelte';
  import { hdGemUrl, veinLook } from './art/hd';
  import { FORGE_HINT, MERGE_CAP_HINT, ORE_COLOR, gemRange, gemText, gradeColor, tierClass } from './labels';
  import { pulse } from './pulse';
  import RollTag from './RollTag.svelte';
  import SpriteIcon from './SpriteIcon.svelte';

  const SLOT_ICON: Record<SlotId, IconName> = { weapon: 'sword', armor: 'chest', amulet: 'amulet', shield: 'shield' };
  const slots = $derived(openSlots(game));
  const floor = $derived(gemFloor(game));
  /** Det slot, hvis Socket er foldet ud, eller null. */
  let picking: SlotId | null = $state(null);

  const pctOf = (m: number) => `+${Math.round((m - 1) * 100)}%`;
  /** Alt gear i slottet, som effekt-linjen siger det: "All Weapons: +8% → +12% Damage". */
  const ALL: Record<SlotId, string> = { weapon: 'All Weapons', armor: 'All Chest gear', amulet: 'All Amulets', shield: 'All Shields' };
  const cap1 = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);
  /** De tre milepæle, som altid står under hakkene: Socket, og de to løft af loftet for merge. */
  const MILES: { lv: number; text: string }[] = [
    { lv: FORGE.socket, text: 'Gem Socket' },
    ...FORGE.caps.filter(c => c[0] > 0).map(c => ({ lv: c[0], text: `Merge T${c[1]}` })),
  ].sort((a, b) => a.lv - b.lv);
  const isMile = (level: number): boolean => MILES.some(m => m.lv === level);
  function lift(slot: SlotId, card: HTMLElement | null) {
    if (!forge(game, slot)) return;
    save();
    pulse(card, 'buy', [{ transform: 'scale(1.02)', borderColor: 'var(--gold)' }, { transform: 'scale(1)' }], { duration: 280, easing: 'ease-out' });
  }
  /** Hvor en slags Gem sidder, eller null. */
  const seat = (id: GemId): SlotId | null => (slots.find(sl => game.mine.sockets[sl.id] === id)?.id ?? null);
  function setGem(slot: SlotId, id: GemId | null) {
    if (socketGem(game, slot, id)) { save(); picking = null; }
  }
</script>

<div class="view-in">
  <div class="shead"><h1>The Forge</h1><span class="sub">Upgrades</span></div>

  <div class="ores">
    <!-- Kun Ore fra åbne Floors: en Ore, minen ikke har vist endnu, står her ikke. -->
    {#each ORES as o, i (o.id)}
      {#if i < game.mine.depth}
        <div class="ore" style="--ore:{ORE_COLOR[i]}"><SpriteIcon id={veinLook(i + 1)} scale={1.2} /><span><small>{o.name}</small><b>{fmt(game.mine.ores[i] ?? 0)}</b></span></div>
      {/if}
    {/each}
  </div>

  {#each slots as sl (sl.id)}
    {@const lv = forgeLevel(game, sl.id)}
    {@const cost = forgeCost(game, sl.id)}
    {@const can = canForge(game, sl.id)}
    {@const best = game.gear[sl.id].best}
    {@const gemId = game.mine.sockets[sl.id]}
    {@const gem = gemId ? game.mine.gems[gemId] : undefined}
    {@const shut = !!cost && cost.ore >= game.mine.depth}
    <section class="card fs" class:can>
      <div class="fh">
        <span class="ic {tierClass(Math.max(1, best))}"><Icon name={SLOT_ICON[sl.id]} size={22} /></span>
        <div class="ft">
          <b>{sl.name}</b>
          <button type="button" class="cap" onclick={e => showHint(e, 'Merge cap', MERGE_CAP_HINT)} aria-label="Merge cap T{mergeCap(game, sl.id)}. What is it?">Merge cap <b class={tierClass(mergeCap(game, sl.id))}>T{mergeCap(game, sl.id)}</b><i aria-hidden="true">?</i></button>
        </div>
        <span class="flv">Forge <b>{lv}</b>/{FORGE.max}</span>
      </div>
      <!-- Effekt-linjen: Forge løfter alt gear i slottet. Et tryk forklarer det. -->
      <button type="button" class="fx" onclick={e => showHint(e, 'Forge bonus', FORGE_HINT)} aria-label="{ALL[sl.id]}: {pctOf(forgeMult(game, sl.id))} {sl.effect}. What is the Forge bonus?">
        <span>{ALL[sl.id]}:</span><b>{pctOf(forgeMult(game, sl.id))}</b>{#if cost}<i aria-hidden="true">→</i><em>+{Math.round((lv + 1) * FORGE.step * 100)}%</em>{/if}<span>{cap1(sl.effect)}</span><u aria-hidden="true">?</u>
      </button>
      <!-- Ti hak: de fyldte er købt, og hakkene med en kant er milepælene herunder. -->
      <div class="pips" role="img" aria-label="Forge level {lv} of {FORGE.max}">
        {#each Array(FORGE.max) as _, i (i)}<i class:on={i < lv} class:key={isMile(i + 1)}></i>{/each}
      </div>
      <!-- De tre milepæle står her altid, med låst eller åben status. -->
      <ul class="miles" aria-label="Forge milestones">
        {#each MILES as m (m.lv)}
          <li class:got={lv >= m.lv} aria-label="Forge level {m.lv}: {m.text}, {lv >= m.lv ? 'unlocked' : 'locked'}">
            <small>{#if lv >= m.lv}<svg viewBox="0 0 24 24" width="10" height="10" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12l5 5 9-10"/></svg>{:else}<Icon name="lock" size={10} />{/if}Lv {m.lv}</small>
            <b>{m.text}</b>
          </li>
        {/each}
      </ul>
      {#if !cost}
        <span class="max">MAX</span>
      {:else if shut}
        <!-- Det næste level koster Ore fra et Floor, der ikke er åbent: Orens navn røbes ikke. -->
        <span class="need"><Icon name="lock" size={12} /> Ore from Floor {cost.ore + 1}</span>
      {:else}
        <button type="button" class="btn buy block" class:primary={can} disabled={!can} style="--ore:{ORE_COLOR[cost.ore]}"
          aria-label="Forge {sl.name} to level {lv + 1} for {fmt(cost.amount)} {ORES[cost.ore]!.name} and {fmt(cost.gold)} Gold"
          onclick={e => lift(sl.id, (e.currentTarget as HTMLElement).closest('.fs') as HTMLElement | null)}>
          Forge {lv + 1}<span class="pr"><i class="pip"></i>{fmt(cost.amount)}</span><span class="pr"><Icon name="coin" size={14} />{fmt(cost.gold)}</span>
        </button>
      {/if}

      <!-- Slottets Gem Socket. -->
      {#if socketOpen(game, sl.id)}
        <button type="button" class="sock" aria-expanded={picking === sl.id} aria-label="{sl.name} Gem Socket. Change it" onclick={() => (picking = picking === sl.id ? null : sl.id)}>
          <small>Socket</small>
          {#if gem}
            <span class="gm"><img class="gi" src={hdGemUrl(gem.id)} alt="" /><b>{GEMS.find(g => g.id === gem.id)!.name} T{gem.tier}</b><RollTag q={Math.max(gem.q, floor)} plain /></span>
            <span class="gv">{gemText(gem, floor)}</span>
          {:else}
            <span class="gm none">Empty</span>
          {/if}
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d={picking === sl.id ? 'M6 15l6-6 6 6' : 'M6 9l6 6 6-6'}/></svg>
        </button>
        {#if picking === sl.id}
          <ul class="gems pickl">
            {#each GEMS.filter(g => game.mine.gems[g.id]) as g (g.id)}
              {@const have = game.mine.gems[g.id]!}
              {@const at = seat(g.id)}
              {@const on = at === sl.id}
              <li>
                <img class="gi" src={hdGemUrl(g.id)} alt="" />
                <span class="what"><b>{g.name} T{have.tier}<RollTag q={Math.max(have.q, floor)} />{#if at && !on}<i>{slots.find(x => x.id === at)!.name}</i>{/if}</b><span>{gemText(have, floor)}</span></span>
                <button type="button" class="btn sm" class:primary={!on} onclick={() => setGem(sl.id, on ? null : g.id)}>{on ? 'Remove' : 'Socket'}</button>
              </li>
            {:else}
              <li class="nogem">No Gems found yet</li>
            {/each}
          </ul>
        {/if}
      {:else}
        <div class="sock locked" role="img" aria-label="Gem Socket opens at Forge {FORGE.socket}"><small>Socket</small><span class="gm none"><Icon name="lock" size={12} /> Forge {FORGE.socket}</span></div>
      {/if}
    </section>
  {/each}

  <div class="sec"><h2>Gems</h2><span class="found">{GEMS.filter(g => game.mine.gems[g.id]).length}/{GEMS.length}</span></div>
  <ul class="gems">
    {#each GEMS as g (g.id)}
      {@const have = game.mine.gems[g.id]}
      {@const at = seat(g.id)}
      <li class:missing={!have}>
        <img class="gi" src={hdGemUrl(g.id)} alt="" />
        <span class="what">
          <b>{g.name}{#if have}&nbsp;T{have.tier}{/if}{#if at}<i>{slots.find(x => x.id === at)!.name}</i>{/if}</b>
          <span>{have ? gemText(have, floor) : `${g.desc} · ${gemRange(g.id, 1)}`}</span>
          {#if have}
            {@const q = Math.max(have.q, floor)}
            <span class="bar" style="--g:{gradeColor(q)}"><i style="width:{q * 100}%"></i></span>
          {/if}
        </span>
        {#if have}<RollTag q={Math.max(have.q, floor)} />{/if}
      </li>
    {/each}
  </ul>
</div>

<style>
  small { display: block; font: 600 10px var(--f-mono); letter-spacing: .14em; text-transform: uppercase; color: var(--muted); }
  .ores { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; }
  .ore { display: flex; align-items: center; gap: 8px; min-width: 0; padding: 6px 8px; border: 1px solid var(--rule); border-radius: 10px; background: var(--surface); }
  .ore span { min-width: 0; }
  .ore b { font: 700 15px var(--f-mono); font-variant-numeric: tabular-nums; color: var(--ore); }

  .fs { padding: 12px; display: flex; flex-direction: column; gap: 10px; border: 1px solid var(--rule); }
  .fs.can { border: 1.5px solid var(--gold); }
  .fh { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; gap: 10px; align-items: center; }
  .ic { width: 42px; height: 42px; display: grid; place-items: center; border-radius: 10px; background: var(--bg); border: 1px solid currentColor; }
  .ic.t1 { color: var(--t1); } .ic.t2 { color: var(--t2); } .ic.t3 { color: var(--t3); } .ic.t4 { color: var(--t4); } .ic.t5 { color: var(--t5); }
  .ft { display: flex; flex-direction: column; min-width: 0; }
  .ft > b { font: 700 14px var(--f-mono); }
  .cap b { font: 700 11px var(--f-mono); }
  /* Merge cap under slottets navn, og effekt-linjen: begge er knapper med en tap-forklaring (det lille "?"). */
  .cap { display: inline-flex; align-items: baseline; gap: 5px; align-self: flex-start; padding: 0; border: 0; background: none; font: 600 11px var(--f-mono); color: var(--muted); cursor: pointer; }
  .cap i, .fx u { font: 700 9px var(--f-mono); font-style: normal; text-decoration: none; color: var(--muted); border: 1px solid var(--rule); border-radius: 50%; width: 13px; height: 13px; display: inline-grid; place-items: center; align-self: center; flex: none; }
  .fx { display: flex; flex-wrap: wrap; align-items: baseline; gap: 2px 5px; width: 100%; padding: 7px 9px; border: 1px solid var(--rule); border-radius: 9px; background: var(--bg); color: var(--ink); font: 600 13px var(--f-ui); text-align: left; cursor: pointer; }
  .fx span { color: var(--ink); }
  .fx b { font: 700 13px var(--f-mono); color: var(--hero); font-variant-numeric: tabular-nums; }
  .fx i { font-style: normal; color: var(--muted); }
  .fx em { font: 700 13px var(--f-mono); font-style: normal; color: var(--gold); font-variant-numeric: tabular-nums; }
  .fx u { margin-left: auto; }
  .flv { font: 600 11px var(--f-mono); color: var(--muted); white-space: nowrap; }
  .flv b { font-size: 16px; color: var(--ink); }
  .pips { display: grid; grid-template-columns: repeat(10, minmax(0, 1fr)); gap: 4px; }
  .pips i { height: 8px; border-radius: 3px; background: var(--rule); }
  .pips i.key { box-shadow: inset 0 0 0 1.5px var(--gold); background: transparent; }
  .pips i.on { background: var(--hero); box-shadow: none; }
  .pips i.on.key { background: var(--gold); }
  .miles { list-style: none; margin: -4px 0 0; padding: 0; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 6px; }
  .miles li { display: flex; flex-direction: column; gap: 2px; min-width: 0; padding: 5px 6px; border: 1px dashed var(--rule); border-radius: 8px; color: var(--muted); }
  .miles small { display: inline-flex; align-items: center; gap: 4px; font-size: 9px; letter-spacing: .1em; color: inherit; }
  .miles b { font: 700 10px var(--f-mono); letter-spacing: -.01em; white-space: nowrap; }
  .miles li.got { border-style: solid; border-color: color-mix(in srgb, var(--gold) 55%, transparent); background: color-mix(in srgb, var(--gold) 8%, transparent); color: var(--gold); }
  .miles li.got b { color: var(--ink); }
  .cap b.t1 { color: var(--t1); } .cap b.t2 { color: var(--t2); } .cap b.t3 { color: var(--t3); } .cap b.t4 { color: var(--t4); } .cap b.t5 { color: var(--t5); }
  .buy { display: flex; align-items: center; justify-content: center; gap: 12px; font: 700 13px var(--f-mono); font-variant-numeric: tabular-nums; }
  .buy:not(.primary) { border-color: var(--rule); color: var(--muted); opacity: 1; }
  .pr { display: inline-flex; align-items: center; gap: 5px; }
  .pip { width: 9px; height: 9px; border-radius: 2px; background: var(--ore); transform: rotate(45deg); flex: none; }
  .need { display: inline-flex; align-items: center; justify-content: center; gap: 5px; font: 600 10px var(--f-mono); letter-spacing: .06em; text-transform: uppercase; color: var(--muted); padding: 8px 0; }
  .max { align-self: flex-start; font: 700 10px var(--f-mono); letter-spacing: .1em; color: var(--hero); border: 1.5px solid currentColor; border-radius: 6px; padding: 3px 8px; }

  .sock { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; align-items: center; gap: 2px 10px; width: 100%; padding: 9px 0 0; border: 0; border-top: 1px solid var(--rule); background: none; color: var(--ink); text-align: left; cursor: pointer; }
  .sock.locked { cursor: default; grid-template-columns: auto minmax(0, 1fr); }
  .sock small { grid-row: span 2; align-self: center; }
  .gm { display: inline-flex; align-items: center; gap: 7px; font: 700 12px var(--f-mono); min-width: 0; }
  .gm.none { color: var(--muted); font-weight: 600; }
  .gv { grid-column: 2; font: 600 11px var(--f-mono); color: var(--hero); }
  .sock svg { grid-column: 3; grid-row: 1 / span 2; color: var(--muted); }
  .gi { width: 24px; height: 24px; object-fit: contain; image-rendering: pixelated; flex: none; }

  .sec { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; border-bottom: 1px solid var(--rule); padding-bottom: 6px; }
  .sec h2 { margin: 0; }
  .found { font: 700 11px var(--f-mono); color: var(--muted); }
  .gems { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; }
  .gems li { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; align-items: center; gap: 10px; padding: 9px 0; border-bottom: 1px solid var(--rule); }
  .gems li:last-child { border-bottom: 0; }
  .gems.pickl { border-top: 1px dashed var(--rule); }
  .gems.pickl li { padding: 8px 0; }
  .what { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
  .what b { font: 700 12px var(--f-mono); display: flex; align-items: baseline; gap: 8px; flex-wrap: wrap; }
  .what b i { font: 600 9px var(--f-mono); font-style: normal; letter-spacing: .08em; text-transform: uppercase; color: var(--muted); border: 1px solid var(--rule); border-radius: 5px; padding: 0 5px; }
  .what > span { font-size: 12px; color: var(--muted); }
  .bar { display: block; height: 4px; border-radius: 2px; background: var(--rule); overflow: hidden; margin-top: 2px; }
  .bar i { display: block; height: 100%; background: var(--g); }
  .missing .gi { filter: brightness(0) invert(.45); opacity: .7; }
  .missing .what b { color: var(--muted); }
  .nogem { grid-template-columns: 1fr !important; font-size: 12px; color: var(--muted); }
</style>
