<script lang="ts">
  // Heltens skill points: ét pr. level, som spilleren selv sætter. Vises i heltens boks på Heroes.
  // Points står, hvor de er sat, til helten ascender. Reset points giver dem tilbage for Gold, og Repeat last build
  // sætter dem i samme rækkefølge som sidst. Stjerner (én pr. ascension) står ved skillens navn og nulstilles aldrig:
  // de sættes i StarPicker, som viser sig øverst, når en stjerne venter. Reglerne ligger i src/core/skills.ts.
  import { RUNS, SKILLS, addPoint, canRespec, fmt, pointsFree, pointsSpent, respec, respecCost, setRepeat, skillMax, skillOpen, skillRoom, type SkillId } from '../core/index';
  import Icon from './Icon.svelte';
  import PixelIcon from './PixelIcon.svelte';
  import StarPicker from './StarPicker.svelte';
  import { skillIcon } from './art/sprites';
  import { game, save } from './game.svelte';
  import { skillValue } from './labels';
  import { toast } from './toasts.svelte';

  let { index }: { index: number } = $props();

  const hero = $derived(game.heroes[index]!);
  const b = $derived(hero.build);
  const left = $derived(pointsFree(hero));
  const used = $derived(pointsSpent(hero));
  const cost = $derived(respecCost(hero));
  /** Den skill, Repeat last build sætter det næste point i. */
  const next = $derived(b.repeat && b.queue.length ? SKILLS.find(k => k.id === b.queue[0])?.name : undefined);

  function add(id: SkillId, n = 1) {
    if (addPoint(hero, id, n)) save();
  }
  function toggle() {
    setRepeat(hero, !b.repeat);
    save();
  }
  function reset() {
    const n = used;
    if (!respec(game, hero)) return;
    save();
    toast(`<b>${hero.name}</b> · ${n} ${n === 1 ? 'point' : 'points'} to place again`);
  }
</script>

<div class="pts">
  <div class="bar">
    <h3>Skill points</h3>
    {#if left > 0}
      <span class="free">{left} to place</span>
    {:else}
      <span>{used} placed{next ? ` · next: ${next}` : ''}</span>
    {/if}
  </div>

  <div class="starbox"><StarPicker {index} /></div>

  {#each SKILLS as k (k.id)}
    {#if skillOpen(hero, k.id)}
      {@const n = b.points[k.id]}
      {@const st = hero.stars[k.id]}
      {@const max = skillMax(hero, k.id)}
      {@const space = skillRoom(hero, k.id)}
      {@const can = left > 0 && space > 0}
      {@const five = Math.min(5, left, space)}
      <div class="skill" class:has={n > 0}>
        <span class="ic"><PixelIcon src={skillIcon(k.id)} scale={2} /></span>
        <div class="body">
          <div class="top">
            <b>{k.name}</b>
            {#if st}<span class="st" role="img" aria-label="{st} {st === 1 ? 'star' : 'stars'}">{'★'.repeat(st)}</span>{/if}
            <span>{skillValue(k.id, n, false, st)}{#if can}<em> → {skillValue(k.id, n + 1, true, st)}</em>{/if}</span>
          </div>
          {#if max > 20}
            <!-- Høje lofter (20-mobs runs): en bjælke og et tal i stedet for en prik pr. point. -->
            <div class="long" role="img" aria-label="{n} of {max} points"><span class="meter"><i style="width:{Math.min(100, (n / max) * 100)}%"></i></span><small>{n}/{max}</small></div>
          {:else}
            <div class="pips" role="img" aria-label="{n} of {max} points">
              {#each { length: max } as _, i (i)}<i class:on={i < n}></i>{/each}
            </div>
          {/if}
        </div>
        <div class="adds">
          {#if left >= 5 && five >= 2}
            <button type="button" class="add" aria-label="Put {five} points in {k.name}" onclick={() => add(k.id, five)}>+{five}</button>
          {/if}
          <button type="button" class="add" disabled={!can} aria-label="Put a point in {k.name}" onclick={() => add(k.id)}>{space > 0 ? '+' : 'MAX'}</button>
        </div>
      </div>
    {:else}
      <div class="skill locked">
        <span class="ic"><Icon name="lock" size={16} /></span>
        <b>{k.name}</b>
        <span>Ascension {k.opens}</span>
      </div>
    {/if}
  {/each}

  <div class="foot">
    {#if (b.last.length > 0 || b.repeat) && !RUNS.on}
      <button type="button" class="tog" aria-pressed={b.repeat} title="Places new points in the same order as before the last ascension" onclick={toggle}>
        <i></i>Repeat last build
      </button>
    {/if}
    <button type="button" class="btn sm reset" disabled={!canRespec(game, hero)} aria-label="Reset the points of {hero.name} for {cost} Gold" onclick={reset}>
      Reset points · <Icon name="coin" size={13} />{fmt(cost)}
    </button>
  </div>
</div>

<style>
  .pts { margin: 0 -12px; border-top: 1px solid var(--rule); }
  .bar { display: flex; justify-content: space-between; align-items: center; gap: 10px; padding: 9px 12px; }
  h3 { margin: 0; font: 700 11px var(--f-mono); letter-spacing: .12em; text-transform: uppercase; }
  .bar span { font: 600 11px var(--f-mono); color: var(--muted); font-variant-numeric: tabular-nums; }
  .bar .free { color: var(--on-accent); background: var(--accent); border-radius: 999px; padding: 2px 9px; font-weight: 700; }

  .skill { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; gap: 10px; align-items: center; padding: 8px 12px; border-top: 1px solid var(--rule); }
  .ic { width: 34px; height: 34px; display: grid; place-items: center; border-radius: 9px; background: var(--bg); border: 1px solid var(--rule); color: var(--muted); }
  .body { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
  .top { display: flex; align-items: baseline; gap: 8px; }
  .top b { font: 700 12px var(--f-mono); }
  .top span { font: 600 11px var(--f-mono); color: var(--muted); font-variant-numeric: tabular-nums; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .top em { font-style: normal; color: var(--hero); }
  .starbox { padding: 0 12px; }
  .starbox:not(:empty) { padding-bottom: 9px; }
  /* Stjernerne står ved skillens navn, så rækken af prikker kun er points og står ens i alle skills. */
  .top .st { flex: none; overflow: visible; margin-left: -3px; font-size: 11px; line-height: 1; letter-spacing: 1px; color: var(--gold); }
  .pips { display: flex; gap: 3px; flex-wrap: wrap; align-items: center; }
  .long { display: flex; align-items: center; gap: 8px; }
  .long .meter { flex: 1; display: block; height: 6px; }
  .long small { font: 600 10px var(--f-mono); color: var(--muted); font-variant-numeric: tabular-nums; }
  .pips i { width: 9px; height: 6px; border-radius: 2px; background: var(--rule); }
  .pips i.on { background: var(--hero); }
  .adds { display: flex; gap: 6px; }
  .add { min-width: 38px; height: 34px; padding: 0 8px; border-radius: 9px; border: 1.5px solid var(--accent); background: var(--accent); color: var(--on-accent); font: 700 13px var(--f-mono); cursor: pointer; }
  .add:disabled { background: none; border-color: var(--rule); color: var(--muted); cursor: not-allowed; font-size: 10px; letter-spacing: .08em; }
  .skill.locked { color: var(--muted); }
  .skill.locked b { font: 700 12px var(--f-mono); }
  .skill.locked span:last-child { font: 600 10px var(--f-mono); letter-spacing: .06em; text-transform: uppercase; white-space: nowrap; }

  .foot { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; padding: 10px 12px; border-top: 1px solid var(--rule); }
  .tog { display: inline-flex; align-items: center; gap: 8px; font: 600 12px var(--f-mono); color: var(--ink); background: none; border: 1px solid var(--rule); border-radius: 8px; padding: 6px 10px; cursor: pointer; }
  .tog i { width: 26px; height: 14px; border-radius: 999px; background: var(--rule); position: relative; flex: none; }
  .tog i::after { content: ""; position: absolute; top: 2px; left: 2px; width: 10px; height: 10px; border-radius: 50%; background: var(--muted); transition: transform .12s ease; }
  .tog[aria-pressed="true"] { border-color: var(--hero); }
  .tog[aria-pressed="true"] i { background: var(--hero); }
  .tog[aria-pressed="true"] i::after { background: var(--on-accent); transform: translateX(12px); }
  .reset { margin-left: auto; display: inline-flex; align-items: center; gap: 5px; background: none; border: 1px solid var(--rule); color: var(--muted); font: 600 11px var(--f-mono); }
  .reset:disabled { opacity: .5; }
  @media (prefers-reduced-motion: reduce) { .tog i::after { transition: none; } }
</style>
