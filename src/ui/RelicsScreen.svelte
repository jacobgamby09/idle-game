<script lang="ts">
  // Relics (Upgrades, version 90, Jacobs ønske efter playtest-runde 2): hovedhjemmet for alle Relics og Keystones. Før stod de kun i hver Dungeons
  // loot-tabel, så man skulle bladre mellem Dungeons for at se, hvad samlingen giver.
  //   Øverst: de aktive bonusser lagt op som ét kompakt overblik, og hvilken Keystone hver helt bærer.
  //   Relics: alle Relics (også Traveler's Charm). En fundet har ikon, det, den giver, "Roll 74%" med en bjælke, og Dungeonen, den dropper i.
  //           En, der ikke er fundet, vises KUN, når dens Dungeon er åben (ingen spoilere om låste Dungeons), som en silhuet med sin kilde.
  //   Keystones: de fundne med roll og effekt, og en knap pr. helt, så en Keystone sættes på Aric eller Bryn herfra.
  // Tallet i overskriften tæller kun de Relics, der kan ses, så det ikke røber, hvor mange der findes i alt.
  import {
    KEYSTONES, LOOP2, RELICS, ZDUNGEONS, equipKeystone, rollOf, zdDef, zdOpen,
    type Hero, type KeystoneId, type RelicId, type ZdId,
  } from '../core/index';
  import { game, go, save, ui } from './game.svelte';
  import Icon from './Icon.svelte';
  import { hdIconUrl } from './art/hd';
  import { gradeColor, keystoneRollText, keystoneText, relicRangeText, relicRollText, relicText } from './labels';
  import RollTag from './RollTag.svelte';

  const order = (d: ZdId): number => ZDUNGEONS.findIndex(x => x.id === d);
  const has = (id: RelicId): boolean => (game.zd.relics[id] ?? 0) > 0;
  /** De Relics, der kan ses: de fundne, og dem, der dropper i en åben Dungeon. */
  const relics = $derived(RELICS.filter(r => has(r.id) || zdOpen(game, r.dungeon)).sort((a, b) => order(a.dungeon) - order(b.dungeon)));
  const stones = $derived(KEYSTONES.filter(k => game.zd.keystones[k.id] || zdOpen(game, k.dungeon)).sort((a, b) => order(a.dungeon) - order(b.dungeon)));
  const found = $derived(relics.filter(r => has(r.id)));
  const stonesFound = $derived(stones.filter(k => game.zd.keystones[k.id]));
  const pct = (v: number): string => `${Math.round(v * 100)}%`;
  /** Det, en fundet Relic giver lige nu. */
  const gives = (id: RelicId): string => (LOOP2.on ? relicRollText(id, rollOf(game, id)) : relicText(id, game.zd.relics[id] ?? 0));
  const stoneGives = (id: KeystoneId, got: boolean): string => (LOOP2.on ? keystoneRollText(game, id, got) : keystoneText(id));

  const wearer = (id: KeystoneId): Hero | undefined => game.heroes.find(h => h.keystone === id);
  /** Hvorfor Keystonen ikke kan sættes på helten lige nu, eller null. Den kan kun skiftes, mens helten (og den, der bærer den nu) farmer. */
  function busy(h: Hero, id: KeystoneId): string | null {
    if (h.fight.mode !== 'farm') return `${h.name} is busy`;
    const other = wearer(id);
    if (other && other !== h && other.fight.mode !== 'farm') return `${other.name} is busy`;
    return null;
  }
  function wear(h: Hero, id: KeystoneId) {
    if (equipKeystone(game, h, h.keystone === id ? null : id)) save();
  }
  function openDungeon(id: ZdId) {
    if (!zdOpen(game, id)) return;
    ui.dungeon = id;
    go('dungeons');
  }
</script>

<div class="view-in">
  <div class="shead"><h1>Relics</h1><span class="sub">Upgrades</span></div>

  <!-- Overblikket: alt, samlingen giver lige nu, og hvem der bærer hvilken Keystone. -->
  <section class="card sum" aria-label="Active bonuses">
    <small>Active bonuses</small>
    {#if found.length}
      <ul class="fx">
        {#each found as r (r.id)}<li>{gives(r.id)}</li>{/each}
      </ul>
    {:else}
      <p class="none">No Relics found yet</p>
    {/if}
    {#if stonesFound.length}
      <ul class="worn">
        {#each game.heroes as h (h.id)}
          {@const k = KEYSTONES.find(x => x.id === h.keystone)}
          <li><span>{h.name}</span><b class:empty={!k}>{k ? k.name : 'No Keystone'}</b></li>
        {/each}
      </ul>
    {/if}
  </section>

  <div class="sec"><h2>Relics</h2><span class="cnt">{found.length}/{relics.length}</span></div>
  <ul class="list">
    {#each relics as r (r.id)}
      {@const got = has(r.id)}
      {@const src = hdIconUrl('relic-' + r.id)}
      <li class:missing={!got}>
        <span class="gem">{#if src}<img class="hd-ic" src={src} alt="" />{:else}<Icon name="relic" size={18} />{/if}</span>
        <span class="what">
          <b>{r.name}{#if got && LOOP2.on}<RollTag q={rollOf(game, r.id)} />{/if}</b>
          <span class="val">{got ? gives(r.id) : LOOP2.on ? relicRangeText(r.id) : relicText(r.id, 1)}</span>
          {#if got && LOOP2.on}{@const q = rollOf(game, r.id)}<span class="rbar" style="--g:{gradeColor(q)}"><i style="width:{q * 100}%"></i></span>{/if}
          <button type="button" class="src" onclick={() => openDungeon(r.dungeon)}><Icon name="key" size={11} /> {got ? '' : 'Drops in '}{zdDef(r.dungeon).name} · {pct(r.chance)} a run</button>
        </span>
      </li>
    {/each}
  </ul>

  {#if stones.length}
    <div class="sec"><h2>Keystones</h2><span class="cnt">{stonesFound.length}/{stones.length}</span></div>
    <ul class="list">
      {#each stones as k (k.id)}
        {@const got = !!game.zd.keystones[k.id]}
        {@const src = hdIconUrl('keystone-' + k.id)}
        <li class:missing={!got} class="stone">
          <span class="gem key">{#if src}<img class="hd-ic" src={src} alt="" />{:else}<Icon name="keystone" size={18} />{/if}</span>
          <span class="what">
            <b>{k.name}{#if got && LOOP2.on}<RollTag q={rollOf(game, k.id)} />{/if}</b>
            <span class="val">{stoneGives(k.id, got)}</span>
            {#if got && LOOP2.on}{@const q = rollOf(game, k.id)}<span class="rbar" style="--g:{gradeColor(q)}"><i style="width:{q * 100}%"></i></span>{/if}
            <button type="button" class="src" onclick={() => openDungeon(k.dungeon)}><Icon name="key" size={11} /> {got ? '' : 'Drops in '}{zdDef(k.dungeon).name} · {pct(k.chance)} a run</button>
            {#if got}
              <!-- En knap pr. helt: et tryk sætter Keystonen på helten, og et tryk mere tager den af. En Keystone sidder hos én helt ad gangen. -->
              <span class="eq" role="group" aria-label="Who carries {k.name}">
                {#each game.heroes as h (h.id)}
                  {@const on = h.keystone === k.id}
                  {@const stop = busy(h, k.id)}
                  <button type="button" class="btn sm" class:primary={!on} class:on aria-pressed={on} disabled={!!stop} title={stop ?? ''} onclick={() => wear(h, k.id)}>
                    {#if on}✓ {h.name}{:else}Equip{game.heroes.length > 1 ? ` ${h.name}` : ''}{/if}
                  </button>
                {/each}
              </span>
              {#if game.heroes.some(h => busy(h, k.id))}<span class="note">{game.heroes.map(h => busy(h, k.id)).find(Boolean)}. A Keystone changes while its hero is farming.</span>{/if}
            {/if}
          </span>
        </li>
      {/each}
    </ul>
  {/if}
</div>

<style>
  small { display: block; font: 600 10px var(--f-mono); letter-spacing: .14em; text-transform: uppercase; color: var(--muted); }
  .sum { padding: 12px; display: flex; flex-direction: column; gap: 8px; border: 1px solid var(--rule); }
  .fx { list-style: none; margin: 0; padding: 0; display: flex; flex-wrap: wrap; gap: 6px; }
  .fx li { font: 600 12px var(--f-ui); color: var(--hero); border: 1px solid color-mix(in srgb, var(--hero) 40%, transparent); background: color-mix(in srgb, var(--hero) 8%, transparent); border-radius: 999px; padding: 3px 10px; }
  .none { margin: 0; font-size: 13px; color: var(--muted); }
  .worn { list-style: none; margin: 0; padding: 8px 0 0; border-top: 1px solid var(--rule); display: flex; flex-wrap: wrap; gap: 4px 18px; }
  .worn li { display: inline-flex; align-items: baseline; gap: 7px; font: 600 11px var(--f-mono); color: var(--muted); }
  .worn b { font: 700 12px var(--f-mono); color: var(--gold); }
  .worn b.empty { color: var(--muted); font-weight: 600; }

  .sec { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; border-bottom: 1px solid var(--rule); padding-bottom: 6px; }
  .sec h2 { margin: 0; }
  .cnt { font: 700 11px var(--f-mono); color: var(--muted); font-variant-numeric: tabular-nums; }
  .list { list-style: none; margin: -6px 0 0; padding: 0; }
  .list li { display: grid; grid-template-columns: auto minmax(0, 1fr); align-items: start; gap: 12px; padding: 11px 0; border-bottom: 1px solid var(--rule); }
  .list li:last-child { border-bottom: 0; }
  .gem { width: 40px; height: 40px; border-radius: 10px; display: grid; place-items: center; border: 1.5px solid var(--hero); color: var(--hero); background: var(--bg); }
  .gem.key { border-color: var(--gold); color: var(--gold); }
  .hd-ic { width: 30px; height: 30px; object-fit: contain; image-rendering: pixelated; }
  .missing .gem { border-color: #5d5488; border-style: dashed; color: #4f4680; background: #1a1430; }
  .missing .hd-ic { filter: brightness(0) invert(.32); opacity: .8; }
  .what { min-width: 0; display: flex; flex-direction: column; gap: 3px; }
  .what > b { font: 700 13px var(--f-mono); display: flex; flex-wrap: wrap; align-items: center; gap: 4px 8px; }
  .val { font-size: 13px; color: var(--ink); text-wrap: pretty; }
  .list li:not(.missing) .val { color: var(--hero); }
  .list li.stone:not(.missing) .val { color: var(--ink); }
  .missing .what > b, .missing .val { color: var(--muted); }
  .rbar { display: block; height: 4px; border-radius: 2px; background: var(--rule); overflow: hidden; margin: 1px 0; }
  .rbar i { display: block; height: 100%; background: var(--g); }
  .src { align-self: flex-start; display: inline-flex; align-items: center; gap: 5px; padding: 0; border: 0; background: none; font: 600 12px var(--f-ui); color: var(--muted); cursor: pointer; text-align: left; }
  .src :global(svg) { color: var(--key); flex: none; }
  .eq { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 4px; }
  .eq .btn { min-width: 84px; }
  .eq .btn.on { border-color: var(--gold); color: var(--gold); background: color-mix(in srgb, var(--gold) 10%, transparent); }
  .eq .btn:disabled { opacity: .45; cursor: default; }
  .note { font-size: 11px; color: var(--muted); }
</style>
