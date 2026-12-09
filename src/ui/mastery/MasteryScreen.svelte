<script lang="ts">
  // Mastery, del 1: en lang liste, der viser fremskridtet mod hvert trofæ.
  // Listen bliver længere, når zoner og aktiviteter låses op (se masteryVisible i kernen).
  import {
    MASTERY, TIER_NAMES, WORLDS, ZONES, fmt, masteryBonus, masteryCount, masteryDef, masteryTier, masteryTotals, masteryVisible, masteryZone, setMobs,
    type BonusKind, type MasteryDef,
  } from '../../core/index';
  import PixelIcon from '../PixelIcon.svelte';
  import Icon, { type IconName } from '../Icon.svelte';
  import { TROPHY_COLORS, enemyArt, heroArt, silhouetteArt } from '../art/sprites';
  import { game } from '../game.svelte';
  import { masteryBonusText, masteryTierName, trophyName, zoneLabel } from '../labels';
  import MasteryTabs from './MasteryTabs.svelte';

  const totals = $derived(masteryTotals(game));
  const bonus = $derived(masteryBonus(game));
  const active = $derived((Object.keys(bonus) as BonusKind[]).filter(k => bonus[k] > 0));

  /** Sektionerne: verdenens sæt, én pr. åben zone, og derefter én pr. aktivitet, der er låst op. */
  const sections = $derived.by(() => {
    const seen = MASTERY.filter(d => masteryVisible(game, d));
    const out: { title: string; items: MasteryDef[] }[] = [];
    for (const w of WORLDS) {
      const items = seen.filter(d => d.world === w.id);
      if (items.length) out.push({ title: w.name, items });
    }
    // En mob står under den zone (på Atlas: den ring), den hører til nu (masteryZone), med zonens sæt sidst.
    for (const z of ZONES) {
      const here = seen.filter(d => masteryZone(d) === z.id);
      const items = [...here.filter(d => d.group === 'mob'), ...here.filter(d => d.group !== 'mob')];
      if (items.length) out.push({ title: zoneLabel(z.id), items });
    }
    const gear = seen.filter(d => d.group === 'gear'), asc = seen.filter(d => d.group === 'ascension');
    if (gear.length) out.push({ title: 'Gear', items: gear });
    if (asc.length) out.push({ title: 'Ascension', items: asc });
    return out;
  });
  const hidden = $derived(MASTERY.length - sections.reduce((n, s) => n + s.items.length, 0));

  /** Figuren i sine egne farver (eller som silhuet, når trofæet ikke er optjent). Sæt og aktiviteter har et ikon i stedet. */
  const art = (d: MasteryDef, tier: number) =>
    d.art ? (tier ? enemyArt(d.art).frames[0]! : silhouetteArt(d.art)) : d.world ? (tier ? heroArt('#120c22').frames[0]! : silhouetteArt('hero')) : null;
  const ICON: Record<string, IconName> = { set: 'map', gear: 'sword', ascension: 'star' };

  /** Hvor langt der er til næste trin: tal, mål og tekst. Et sæt tæller, hvor mange af dets mobs der har trinnet. */
  function progress(d: MasteryDef, tier: number): { have: number; need: number; text: string } {
    if (d.group === 'set') {
      const mobs = setMobs(d);
      const have = mobs.filter(m => masteryTier(game, masteryDef('mob:' + m.id)) > tier).length;
      return { have, need: mobs.length, text: `${have}/${mobs.length} mobs at ${TIER_NAMES[tier]}` };
    }
    const have = masteryCount(game, d), need = d.thresholds[tier]!;
    return { have, need, text: `${fmt(have)} / ${fmt(need)} ${d.unit}` };
  }
</script>

<div class="view-in">
  <div class="shead"><h1>Mastery</h1><span class="sub">Upgrades</span></div>
  <MasteryTabs />

  <section class="card sum">
    <div class="s-top">
      <small>Trophies</small>
      <b>{totals.earned}<span> / {totals.total}</span></b>
    </div>
    {#if active.length}
      <div class="chips">
        {#each active as k (k)}<span class="chip ok">{masteryBonusText(k, bonus[k])}</span>{/each}
      </div>
    {:else}
      <p class="sub">Every trophy gives a small bonus that stays for good. The first tier takes 100 kills on one mob.</p>
    {/if}
  </section>

  {#each sections as sec (sec.title)}
    <h2>{sec.title}</h2>
    <div class="card list">
      {#each sec.items as d (d.id)}
        {@const tier = masteryTier(game, d)}
        {@const vt = tier}
        {@const pic = art(d, tier)}
        {@const maxed = tier >= d.thresholds.length}
        {@const p = maxed ? null : progress(d, tier)}
        <div class="row" class:earned={tier > 0}>
          <span class="art m{tier}" class:earned={tier > 0}>
            {#if pic}<PixelIcon src={pic} scale={2} />{:else}<Icon name={ICON[d.group] ?? 'trophy'} size={24} />{/if}
          </span>
          <div class="main">
            <div class="top">
              <b class="name">{trophyName(d)}</b>
              <span class="tname" style="color:{TROPHY_COLORS[vt]}">{masteryTierName(d, tier)}</span>
              {#if d.thresholds.length > 1}
                <span class="pips" aria-hidden="true">
                  {#each d.thresholds as _, i (i)}<i style="background:{i < tier ? TROPHY_COLORS[i + 1] : 'var(--rule)'}"></i>{/each}
                </span>
              {/if}
            </div>
            {#if p}
              <div class="meter"><i style="width:{Math.min(100, (p.have / p.need) * 100)}%;background:{TROPHY_COLORS[tier + 1]}"></i></div>
              <div class="bot">
                <span>{p.text}</span>
                <span class="gain">{tier ? masteryBonusText(d.bonus, d.step * tier) + ' → ' : 'Gives '}<b>{masteryBonusText(d.bonus, d.step * (tier + 1))}</b></span>
              </div>
            {:else}
              <div class="bot">
                <span>{d.group === 'set' ? 'Every mob at Gold' : `${fmt(masteryCount(game, d))} ${d.unit}`}</span>
                <span class="gain"><b>{masteryBonusText(d.bonus, d.step * tier)}</b></span>
              </div>
            {/if}
          </div>
        </div>
      {/each}
    </div>
  {/each}

  {#if hidden > 0}
    <p class="sub">{hidden} more trophies appear as you open new rings of the Atlas.</p>
  {/if}
</div>

<style>
  .sum { padding: 12px; display: flex; flex-direction: column; gap: 8px; }
  .s-top { display: flex; justify-content: space-between; align-items: baseline; }
  .s-top small { font: 600 10px var(--f-mono); letter-spacing: .14em; text-transform: uppercase; color: var(--muted); }
  .s-top b { font: 700 22px var(--f-mono); color: var(--gold); font-variant-numeric: tabular-nums; }
  .s-top b span { font-size: 13px; color: var(--muted); }
  .chips { display: flex; flex-wrap: wrap; gap: 6px; }

  .list { border: 1px solid var(--rule); overflow: hidden; }
  .row { display: grid; grid-template-columns: 52px minmax(0, 1fr); gap: 12px; align-items: center; padding: 10px 12px; border-top: 1px solid var(--rule); }
  .row:first-child { border-top: 0; }
  .art { width: 52px; height: 52px; display: grid; place-items: center; border-radius: 10px; background: var(--bg); border: 1px solid var(--rule); color: var(--tc); }
  .art.earned { border: 2px solid var(--tc); }
  .main { display: flex; flex-direction: column; gap: 5px; min-width: 0; }
  .top { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
  .name { font: 700 13px var(--f-mono); }
  .tname { font: 700 10px var(--f-mono); letter-spacing: .1em; text-transform: uppercase; }
  .pips { display: inline-flex; gap: 3px; margin-left: auto; }
  .pips i { width: 8px; height: 8px; border-radius: 2px; }
  .bot { display: flex; justify-content: space-between; gap: 8px; flex-wrap: wrap; font: 500 11px var(--f-mono); color: var(--muted); font-variant-numeric: tabular-nums; }
  .gain b { color: var(--hero); font-weight: 700; }
  .row:not(.earned) .name { color: var(--muted); }
</style>
