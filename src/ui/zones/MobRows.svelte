<script lang="ts">
  // En zones mobs som flade rækker med tynde skillelinjer (version 74: før var hver mob sit eget kort med piller i).
  // Linje 1 er figur, navn og egenskaber, linje 2 er droppet og det bedste trin. Til højre står "Here" eller en slank Send-knap.
  // Rækken, helten står på, har en mint streg til venstre og et svagt mint skær.
  // En mob, der ikke er åben endnu, står på én nedtonet linje: silhuet, navn, drop, lås og kravet ("Bear 0/20").
  // Dens egenskaber vises først, når den er åben, som hos en låst boss.
  // Bruges i zonens ark på Zones (zones/ZoneSheet.svelte). Til version 79 stod rækkerne også i mob-arket på Overview.
  import { RUNS, fmt, heroStats, mobDef, mobGate, mobOpen, type Hero, type ZoneDef } from '../../core/index';
  import EnemyTags from '../EnemyTags.svelte';
  import { game } from '../game.svelte';
  import Icon, { type IconName } from '../Icon.svelte';
  import { HERO_PIPS, slotDef, tierClass } from '../labels';
  import SpriteIcon from '../SpriteIcon.svelte';

  let { hero, zone, onsend }: {
    hero: Hero; zone: ZoneDef;
    onsend: (mobId: string, name: string) => void;
  } = $props();

  const hs = $derived(heroStats(game, hero));
  /** En helt, der hakker på årer i minen, kan sendes direkte til en mob (version 73). */
  const mining = $derived(hero.fight.mode === 'mine' && !hero.fight.boss);
  /** Midt i et bossforsøg, et forsøg mod en Mine Boss eller en Dungeon kan helten ikke flyttes. */
  const busy = $derived(hero.fight.mode !== 'farm' && !mining);

  const ICON: Record<string, IconName> = { weapon: 'sword', armor: 'chest', amulet: 'amulet', shield: 'shield' };
</script>

<div class="mobs">
  {#each zone.mobs as m (m.id)}
    {@const gate = mobOpen(game, m.id) ? null : mobGate(game, m.id)}
    {#if gate}
      <div class="mob shut">
        <span class="fig"><SpriteIcon id={m.id} scale={1.4} shape /></span>
        <span class="sl">
          <b>{m.name}</b>
          <span class="sd"><Icon name={ICON[m.drop.slot]!} size={12} />{slotDef(m.drop.slot).item} T{m.drop.tier}</span>
        </span>
        <span class="req" aria-label="Locked. {mobDef(gate.mob).name} {fmt(gate.kills)} of {fmt(gate.need)}."><Icon name="lock" size={12} />{mobDef(gate.mob).name} {fmt(gate.kills)}/{fmt(gate.need)}</span>
      </div>
    {:else}
      {@const here = hero.target === m.id && !mining}
      {@const others = game.heroes.map((h, i) => ({ h, i })).filter(x => x.h !== hero && x.h.target === m.id && x.h.fight.mode !== 'mine')}
      <button type="button" class="mob" class:here disabled={busy} onclick={() => onsend(m.id, m.name)}>
        <span class="fig"><SpriteIcon id={m.id} /></span>
        <span class="txt">
          <span class="l1">
            <b>{m.name}</b>
            <EnemyTags enemy={m} plain />
            {#each others as x (x.h.id)}<i class="pip" style="background:{HERO_PIPS[x.i % HERO_PIPS.length]}" title="{x.h.name} is here">{x.h.name[0]}</i>{/each}
          </span>
          <span class="l2">
            <span class="it"><Icon name={ICON[m.drop.slot]!} size={12} />{slotDef(m.drop.slot).item} <b class={tierClass(m.drop.tier)}>T{m.drop.tier}</b></span>
            <!-- Én decimal, så en lille bonus til gear drops (trofæer, Fortune) kan ses: 5% bliver til 5.1%. -->
            <span class="it">{+(m.drop.chance * hs.lootMult * 100).toFixed(1)}%</span>
            <!-- 20-mobs runs: det bedste trin, mobben er nået til i ét run, eller at den er klaret 20/20. -->
            {#if RUNS.on}
              {@const cleared = (game.runs.clears[m.id] ?? 0) > 0}
              <span class="it best" class:ok={cleared}>{cleared ? 'Cleared' : `Best ${game.runs.best[m.id] ?? 0}/${RUNS.len}`}</span>
            {/if}
          </span>
        </span>
        <span class="go" class:on={here}>{here ? 'Here' : 'Send ›'}</span>
      </button>
    {/if}
  {/each}
</div>

<style>
  .mobs { display: flex; flex-direction: column; }
  .mob { display: grid; grid-template-columns: 38px minmax(0, 1fr) auto; gap: 8px; align-items: center; width: 100%; text-align: left; padding: 8px 12px; background: none; border: 0; color: inherit; cursor: pointer; }
  .mob + .mob { border-top: 1px solid var(--rule); }
  .mob.here { background: color-mix(in srgb, var(--hero) 7%, transparent); box-shadow: inset 3px 0 0 var(--hero); }
  .mob:disabled { opacity: .5; cursor: not-allowed; }
  .fig { display: grid; place-items: center; }

  .txt { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
  .l1 { display: flex; flex-wrap: wrap; align-items: center; gap: 3px 8px; }
  .l1 > b { font: 700 13px var(--f-mono); }
  /* Linje 2: led adskilt af prikker. Prikken står i leddets venstre luft, som er klippet væk ved linjens start, så en linje aldrig begynder med en prik, heller ikke når den brydes. */
  .l2 { display: flex; flex-wrap: wrap; align-items: center; gap: 2px 0; margin-left: -13px; clip-path: inset(0 0 0 13px); font: 500 11px var(--f-mono); color: var(--muted); font-variant-numeric: tabular-nums; }
  .it { position: relative; display: inline-flex; align-items: center; gap: 4px; padding-left: 13px; white-space: nowrap; }
  .it::before { content: '·'; position: absolute; left: 3px; color: var(--muted); }
  .l2 b { font-weight: 700; }
  .best.ok { color: var(--hero); }
  .pip { width: 15px; height: 15px; border-radius: 50%; display: grid; place-items: center; font: 700 9px var(--f-mono); font-style: normal; color: var(--on-accent); }

  .go { font: 700 11px var(--f-mono); color: var(--accent); background: var(--accent-soft); border-radius: 7px; padding: 6px 8px; white-space: nowrap; }
  .go.on { background: none; color: var(--hero); padding-inline: 2px; }

  /* En mob, der ikke er åben endnu: én rolig linje. */
  .mob.shut { padding-block: 7px; cursor: default; color: var(--muted); }
  .sl { display: flex; flex-wrap: wrap; align-items: baseline; gap: 2px 10px; min-width: 0; }
  .sl > b { font: 700 12px var(--f-mono); }
  .sd, .req { display: inline-flex; align-items: center; gap: 4px; font: 500 11px var(--f-mono); white-space: nowrap; font-variant-numeric: tabular-nums; }
  .sd { align-self: center; }
</style>
