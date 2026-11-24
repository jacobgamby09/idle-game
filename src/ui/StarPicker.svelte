<script lang="ts">
  // Stjerner: hver ascension giver helten én stjerne, som sættes i en åben skill og aldrig nulstilles (se core/skills.ts og STAR i data.ts).
  // Vælgeren viser sig, når en stjerne venter: på Ascension lige efter en ascension og i heltens boks på Heroes.
  // En stjerne kan ikke flyttes igen, så valget er to tryk: vælg en skill, og bekræft.
  import { SKILLS, STAR_MAX, addStar, canAddStar, skillOpen, starsFree, type SkillId } from '../core/index';
  import PixelIcon from './PixelIcon.svelte';
  import { skillIcon } from './art/sprites';
  import { game, save } from './game.svelte';
  import { starText } from './labels';
  import { toast } from './toasts.svelte';

  let { index }: { index: number } = $props();

  const hero = $derived(game.heroes[index]!);
  const free = $derived(starsFree(hero));
  /** De skills, helten har åbne. En skill, der er fuld af stjerner, står der stadig, så man kan se, hvorfor den ikke kan vælges. */
  const open = $derived(SKILLS.filter(k => skillOpen(hero, k.id)));
  let pick = $state<SkillId | null>(null);
  const picked = $derived(pick && canAddStar(hero, pick) ? SKILLS.find(k => k.id === pick) : undefined);

  function place() {
    const k = picked;
    if (!k || !addStar(hero, k.id)) return;
    save();
    toast(`<b>★ ${k.name}</b> · ${hero.name} · ${starText(k.id)}`, 5000);
    pick = null;
  }
</script>

{#if free > 0}
  <div class="stars">
    <div class="head">
      <b>★ {free} to place</b>
      <span>A star never resets.</span>
    </div>
    <div class="grid">
      {#each open as k (k.id)}
        {@const n = hero.stars[k.id]}
        <button type="button" class="opt" aria-pressed={pick === k.id} disabled={!canAddStar(hero, k.id)} onclick={() => (pick = pick === k.id ? null : k.id)}>
          <span class="ic"><PixelIcon src={skillIcon(k.id)} scale={2} /></span>
          <span class="txt">
            <b>{k.name}</b>
            <span>{starText(k.id)}</span>
          </span>
          <span class="have" aria-label="{n} of {STAR_MAX} stars">{#each { length: STAR_MAX } as _, i (i)}<i class:on={i < n}>★</i>{/each}</span>
        </button>
      {/each}
    </div>
    {#if picked}
      <div class="confirm">
        <button type="button" class="btn" onclick={() => (pick = null)}>Cancel</button>
        <button type="button" class="btn gold" onclick={place}>Place ★ in {picked.name}</button>
      </div>
    {/if}
  </div>
{/if}

<style>
  .stars { display: flex; flex-direction: column; gap: 8px; padding: 10px; border: 1.5px solid var(--gold); border-radius: 12px; background: var(--bg); }
  .head { display: flex; justify-content: space-between; align-items: baseline; gap: 10px; }
  .head b { font: 700 13px var(--f-mono); color: var(--gold); }
  .head span { font-size: 12px; color: var(--muted); }
  .grid { display: flex; flex-direction: column; gap: 6px; }
  .opt { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; align-items: center; gap: 10px; padding: 7px 9px; border: 1px solid var(--rule); border-radius: 10px; background: var(--surface); color: var(--ink); cursor: pointer; text-align: left; }
  .opt[aria-pressed="true"] { border: 1.5px solid var(--gold); padding: 6.5px 8.5px; }
  .opt:disabled { opacity: .5; cursor: not-allowed; }
  .ic { width: 30px; height: 30px; display: grid; place-items: center; border-radius: 8px; background: var(--bg); border: 1px solid var(--rule); }
  .txt { min-width: 0; display: flex; flex-direction: column; gap: 1px; }
  .txt b { font: 700 12px var(--f-mono); }
  .txt span { font: 600 11px var(--f-mono); color: var(--muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .have { display: inline-flex; gap: 1px; font-size: 13px; line-height: 1; }
  .have i { font-style: normal; color: var(--rule); }
  .have i.on { color: var(--gold); }
  .confirm { display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 8px; }
  .btn.gold { background: var(--gold); border-color: var(--gold); color: var(--on-accent); font-weight: 700; }
</style>
