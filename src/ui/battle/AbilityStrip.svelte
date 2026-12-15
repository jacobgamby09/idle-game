<script lang="ts">
  import { tick } from 'svelte';
  import {
    abilityDef, abilityLevel, abilityMaxLevel, abilitySlots, activeSet, cooldownSpeed, slotsOf,
  } from '../../core/index';
  import AbilityGem from '../AbilityGem.svelte';
  import { game, go, ui } from '../game.svelte';
  import { ABILITY_DESC, abilityText } from '../labels';
  import Icon from '../Icon.svelte';
  import { abilityColor, abilityState } from './abilityState';

  let { index }: { index: number } = $props();
  const hero = $derived(game.heroes[index]!);
  const set = $derived(activeSet(hero));
  const slots = $derived(slotsOf(hero, set).slice(0, abilitySlots(hero, game)));
  const speed = $derived(cooldownSpeed(game));
  let open = $state<number | null>(null);
  const selected = $derived(open === null ? null : slots[open]);
  let info: HTMLDivElement | undefined = $state();

  async function toggle(i: number) {
    open = i === open ? null : i;
    await tick();
    info?.scrollIntoView({ block: 'nearest' });
  }

  function manage(i: number) {
    ui.abilitySet = set;
    ui.abilitySlot = i;
    go('abilities', index);
  }
</script>

<div class="abilities" role="group" aria-label="{hero.name}’s abilities">
  <div class="slots" class:trio={slots.length === 3} class:single={slots.length === 1}>
    {#each slots as id, i (i)}
      {#if id && abilityLevel(game, id) > 0}
        {@const state = abilityState(id, hero.fight, speed)}
        {@const name = abilityDef(id).name}
        <button type="button" class="ability" class:paused={!!state.reason} style:--tint={abilityColor[id]}
          aria-expanded={open === i} onclick={() => toggle(i)}>
          <AbilityGem {id} fill={state.fill} muted={!!state.reason} />
          <span class="copy"><b>{name}</b><small>{state.label}</small></span>
          {#if slots.length === 1}<span class="action">Details <Icon name="chevron" size={14} /></span>{/if}
        </button>
      {:else}
        <button type="button" class="ability empty" onclick={() => manage(i)}>
          <span class="plus" aria-hidden="true">+</span>
          <span class="copy"><b>Empty slot</b><small>{hero.fight.mode === 'farm' ? 'Equip' : 'View setup'}</small></span>
        </button>
      {/if}
    {/each}
  </div>
  {#if selected && open !== null}
    {@const lv = abilityLevel(game, selected)}
    {@const state = abilityState(selected, hero.fight, speed)}
    {@const slot = open}
    <div class="info" bind:this={info} style:--tint={abilityColor[selected]}>
      <div class="head">
        <b>{abilityDef(selected).name} <small>Lv {lv}/{abilityMaxLevel()}</small></b>
        <button type="button" class="action" onclick={() => manage(slot)}>Manage <Icon name="chevron" size={14} /></button>
      </div>
      <p>{ABILITY_DESC[selected]}. <span>{abilityText(selected, lv)}.</span></p>
      {#if state.reason}<p>{state.reason}</p>{/if}
    </div>
  {/if}
</div>

<style>
  .abilities { padding: 0 var(--pad) 10px; }
  .slots { display: grid; grid-auto-columns: minmax(0,1fr); grid-auto-flow: column; border-top: 1px solid var(--edge); padding-top: 5px; }
  button { border: 0; cursor: pointer; background: none; padding: 0; }
  button:focus-visible { outline: 2px solid var(--gold); outline-offset: -2px; }
  .ability { display: flex; justify-content: center; align-items: center; padding: 6px 0; gap: 10px; position: relative; min-height: 54px; text-align: left; }
  .ability + .ability::before { content: ''; position: absolute; left: 0; height: 52%; top: 24%; width: 1px; background: linear-gradient(transparent, var(--edge) 20% 80%, transparent); }
  .trio .ability { flex-direction: column; text-align: center; gap: 5px; }
  .single .ability { justify-content: flex-start; }
  .ability[aria-expanded=true] { background: linear-gradient(transparent, color-mix(in srgb, var(--tint) 9%, transparent)); box-shadow: inset 0 -2px var(--tint); }
  .copy { display: grid; gap: 2px; font-size: 13px; }
  small { font-size: 12px; font-weight: 600; color: var(--tint); }
  .paused small, .empty small { color: var(--muted); }
  .plus { display: grid; place-items: center; width: 38px; height: 38px; border: 1px dashed var(--muted); border-radius: 50%; color: var(--gold); font-size: 22px; }
  .head, .action { display: flex; align-items: center; }
  .action { color: var(--gold); gap: 5px; margin-left: auto; min-height: 44px; font-size: 13px; font-weight: 700; }
  .info { padding: 0 12px 12px; font-size: 13px; border-radius: 0 0 7px 7px; background: linear-gradient(color-mix(in srgb,var(--tint) 9%,transparent),#1a254170); }
  .head small { margin-left: 5px; }
  p { color: var(--muted); margin: 0; line-height: 1.45; text-wrap: pretty; }
  p + p { margin-top: 5px; color: var(--gold); }
  p span { color: var(--ink); }
  @container (max-width: 364px) {
    .ability { --gem-size: 37px; gap: 6px; }
    .copy, .info { font-size: 12px; }
    small { font-size: 11px; }
  }
  @container (max-width: 325px) {
    .slots:not(.single) .ability { flex-direction: column; text-align: center; }
  }
</style>
