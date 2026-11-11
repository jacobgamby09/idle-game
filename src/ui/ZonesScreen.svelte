<script lang="ts">
  import { WORLDS, bossDef, estimate, fmt, heroStats, setTarget, xpMult, zoneLevels, zoneOpen, type Difficulty } from '../core/index';
  import BossBlock from './BossBlock.svelte';
  import HeroSwitch from './HeroSwitch.svelte';
  import Icon, { type IconName } from './Icon.svelte';
  import SpriteIcon from './SpriteIcon.svelte';
  import { game, ui } from './game.svelte';
  import { fmtPct, slotDef, tierClass, xpEffect } from './labels';
  import { toast } from './toasts.svelte';

  const hero = $derived(game.heroes[Math.min(ui.hero, game.heroes.length - 1)]!);
  const hs = $derived(heroStats(game, hero));
  const ICON: Record<string, IconName> = { weapon: 'sword', armor: 'chest', amulet: 'amulet' };
  const DIFF: Record<Difficulty, string> = { easy: 'Easy', fair: 'Fair', hard: 'Hard', deadly: 'Deadly' };

  function send(mobId: string, name: string) {
    if (setTarget(game, hero, mobId)) toast(`<b>${hero.name}</b> is now hunting ${name}`);
  }
</script>

<div class="view-in">
  <div class="shead"><h1>Zones</h1><span class="sub">This Prestige</span></div>
  <p class="sub">Send a hero to a mob. Heroes keep fighting it until you move them. Each mob drops one kind of gear. A hero below a mob's level earns extra XP, and a hero far above it earns less.</p>
  <HeroSwitch />

  {#each WORLDS as w (w.id)}
    {#each w.zones as z (z.id)}
      {@const lv = zoneLevels(z)}
      {#if zoneOpen(game, z.id)}
        <section class="card zone">
          <div class="zhead">
            <span class="zname">{z.name} <span class="zlv">Lv {lv.min}–{lv.max}</span></span>
            {#if game.defeated[z.boss.id]}<span class="chip ok">Cleared</span>{/if}
          </div>

          <div class="mobs">
            {#each z.mobs as m (m.id)}
              {@const e = estimate(game, hero, m.id, hs)}
              {@const here = hero.target === m.id}
              {@const others = game.heroes.filter(h => h !== hero && h.target === m.id)}
              {@const xm = xpMult(hero.level, m.level)}
              <div class="mob" class:here>
                <div class="m-main">
                  <span class="m-name"><SpriteIcon id={m.id} /> {m.name} <span class="mlv">Lv {m.level}</span></span>
                  <span class="chip drop">
                    <Icon name={ICON[m.drop.slot]!} size={13} />
                    {slotDef(m.drop.slot).item} <span class="tier {tierClass(m.drop.tier)}">T{m.drop.tier}</span>
                    <span class="muted">{fmtPct(m.drop.chance * hs.lootMult)}</span>
                  </span>
                </div>
                <div class="m-info">
                  <span class="diff {e.difficulty}">{DIFF[e.difficulty]}</span>
                  {#if xm !== 1}<span class="xpm" class:up={xm > 1}>{xpEffect(xm)}</span>{/if}
                  {#if e.killsPerMinute > 0}<span class="muted">{e.killsPerMinute.toFixed(1)} kills/min</span>{/if}
                  <span class="muted">· {fmt(game.kills[m.id] ?? 0)} killed</span>
                  {#if others.length}<span class="muted">· {others.map(h => h.name).join(', ')} here</span>{/if}
                </div>
                <button type="button" class="btn sm" class:primary={!here} disabled={here || hero.fight.mode === 'boss'}
                  onclick={() => send(m.id, m.name)}>{here ? 'Here' : 'Send ' + hero.name}</button>
              </div>
            {/each}
          </div>

          <div class="bossbox"><BossBlock bossId={z.boss.id} compact /></div>
        </section>
      {:else}
        <section class="card dashed zone locked">
          <div class="zhead"><span class="zname">{z.name} <span class="zlv">Lv {lv.min}–{lv.max}</span></span><Icon name="lock" size={18} /></div>
          <span class="sub">Defeat {bossDef(z.unlockedBy!).name} to unlock.</span>
        </section>
      {/if}
    {/each}

    <section class="card zone warden" class:dashed={!zoneOpen(game, w.warden.zone)}>
      <div class="zhead"><span class="zname">{w.name} Warden</span></div>
      <BossBlock bossId={w.warden.id} compact />
    </section>
  {/each}
</div>

<style>
  .zone { padding: 12px; display: flex; flex-direction: column; gap: 10px; }
  .zone.locked { gap: 6px; }
  .zhead { display: flex; justify-content: space-between; align-items: center; gap: 10px; }
  .zname { font: 700 16px var(--f-mono); }
  .zlv, .mlv { font: 600 11px var(--f-mono); color: var(--muted); white-space: nowrap; }
  /* Understregningen af den mob, helten står på, skal kun gælde navnet. */
  .mlv { display: inline-block; }
  .xpm { font-weight: 700; color: var(--enemy); }
  .xpm.up { color: var(--hero); }
  .mobs { display: flex; flex-direction: column; }
  .mob { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 4px 10px; align-items: center; padding: 10px 0; border-top: 1px solid var(--rule); }
  .mob:first-child { border-top: 0; padding-top: 2px; }
  .m-main { display: flex; flex-wrap: wrap; gap: 6px 10px; align-items: center; }
  .m-name { font: 700 13px var(--f-mono); display: inline-flex; gap: 6px; align-items: center; }
  .m-info { grid-column: 1; display: flex; flex-wrap: wrap; gap: 4px 6px; font: 500 11px var(--f-mono); }
  .mob .btn { grid-column: 2; grid-row: 1 / span 2; }
  .mob.here .m-name { text-decoration: underline; text-underline-offset: 4px; text-decoration-thickness: 2px; }
  .drop { font-weight: 600; }
  .diff { font-weight: 700; }
  .diff.easy { color: var(--hero); }
  .diff.fair { color: var(--ink); }
  .diff.hard { color: var(--gold); }
  .diff.deadly { color: var(--enemy); }
  .bossbox { border-top: 1.5px solid var(--ink); padding-top: 10px; }
</style>
