<script lang="ts">
  import { showHint } from '../hint.svelte';
  import Icon from '../Icon.svelte';
  import { levels, type Plan } from './workshop';

  let { item }: { item: Plan } = $props();

  function explain(e: Event, m: typeof levels[number]) {
    const effect = m.tier === null
      ? 'Equip a gem in this slot from the Gems tab. Its bonus applies to all heroes.'
      : 'You can merge gear in this slot up to T' + m.tier + '. Your current item keeps its tier until you merge it in Gear.';
    showHint(e, item.name + ' · Forge level ' + m.at, effect);
  }
</script>

<section aria-label="Forge milestones">
  <div class="wm-split">
    <span class="wm-label">Milestones</span>
    <strong aria-live="polite" class:done={!item.next}>
      {#if item.next}Next unlock in {item.remaining} {item.remaining === 1 ? 'level' : 'levels'}
      {:else}All unlocked{/if}
    </strong>
  </div>
  <div class="track">
    {#each levels as m (m.at)}
      {@const done = item.level >= m.at}
      {@const next = item.next?.at === m.at}
      <button type="button" class:done class:next onclick={e => explain(e,m)}
        aria-label="Level {m.at}, {m.label}. {done ? 'Unlocked' : next ? 'Next milestone' : 'Locked'}. Details">
        <span class="rank">
          {#if done}
            <svg viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.1" aria-hidden="true"><path d="m2 8 4 4 8-8"/></svg>
          {:else if next}<i class="north-star"></i>
          {:else}<Icon name="lock" size={14}/>{/if}
          Lv {m.at}
        </span>
        <span class="reward">{m.label}</span>
        <span class="steps" aria-hidden="true">
          {#each m.steps as step}<i class:filled={step <= item.level}></i>{/each}
        </span>
      </button>
    {/each}
  </div>
</section>

<style>
  section { margin: 15px 0 13px; }
  .wm-label { color: var(--mist); }
  strong { font-size: 13px; color: var(--gold); }
  .track { display: grid; grid-template-columns: repeat(3,minmax(0,1fr)); gap: 6px; margin-top: 6px; }
  button { flex-direction: column; padding: 8px 4px; gap: 4px; border-radius: 8px; color: var(--muted); box-shadow: inset 0 0 0 1px #394869; background: #141f39; }
  .rank { display: flex; align-items: center; gap: 5px; font-size: 15px; }
  .reward { font-size: clamp(12px,3.3cqw,14px); font-weight: 650; color: var(--mist); }
  .steps { display: flex; gap: 3px; width: 87%; margin-top: 4px; }
  .steps i { height: 4px; flex: 1; background: #354668; border-radius: 2px; }
  .steps .filled { background: currentColor; box-shadow: inset 0 1px #ffffff42; }
  .done { color: var(--teal); }
  button.done { background: linear-gradient(160deg,#14343e,#102338); box-shadow: inset 0 0 0 1px #2c605e; }
  .next { color: var(--gold); background: radial-gradient(ellipse at 50% 0%,#624335,#302537 79%); box-shadow: inset 0 0 0 1px #e7ae65,0 0 14px #f4a45119; }
  .next .steps i:not(.filled) { background: #896456; }
  .next .reward { color: #fff3da; }
  .north-star { --size: 14px; }
  @container(max-width: 355px) { .track { gap: 4px; } .reward { letter-spacing: -.3px; } }
</style>
