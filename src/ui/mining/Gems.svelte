<script lang="ts">
  import { tick } from 'svelte';
  import { FORGE, GEMS, gemDef, gemFloor, socketGem, type GemId, type SlotId } from '../../core/index';
  import { hdBgUrl, hdGemUrl } from '../art/hd';
  import { game, save, ui } from '../game.svelte';
  import { gearArt } from '../gear/gear';
  import { gemLine, gemRangeText } from '../labels';
  import Icon from '../Icon.svelte';
  import RollStat from '../RollStat.svelte';
  import { seat, type Plan } from './workshop';

  let { slots, gems, jump }: { slots: Plan[]; gems: boolean; jump: (slot: SlotId) => void } = $props();
  const floor = $derived(gemFloor(game));
  const owned = $derived(GEMS.filter(g => game.mine.gems[g.id]));
  let dialog: HTMLDialogElement;
  let slot = $state<SlotId | null>(null);
  const target = $derived(slots.find(p => p.id === slot));
  let chosen = $state<GemId | null>(null);
  const current = $derived(target?.gem);
  const move = $derived(chosen && seat(game,slots,chosen));
  export async function open(id: SlotId) {
    slot = id;
    chosen = null;
    await tick();
    dialog.showModal();
    dialog.scrollTop = 0;
  }
  function apply() {
    if (!target || !chosen) return;
    if (socketGem(game,target.id,current?.id === chosen ? null : chosen)) {
      ui.gearSlot = target.id;
      save();
      dialog.close();
    }
  }
</script>

{#snippet stone(id: GemId)}
  {@const g = game.mine.gems[id]}
  {@const inSlot = seat(game,slots,id)}
  <span class="gem" class:missing={!g}><img src={hdGemUrl(id)} alt=""/></span>
  <span class="what">
    <span class="name"><b>{gemDef(id).name}{g ? ' T' + g.tier : ''}</b>
      {#if inSlot}<em>{inSlot.name}</em>{:else if !g}<em>Not found</em>{/if}
    </span>
    <span class="roll">{#if g}<RollStat line={gemLine(g,floor)}/>{:else}{gemRangeText(id,1)}{/if}</span>
  </span>
{/snippet}

{#if gems}
  <section class="collection">
    <div class="vault wm-in" style:--cave={'url("' + hdBgUrl('caves') + '")'}>
      <div class="wm-label"><i class="north-star"></i> Gem sockets <i class="north-star"></i></div>
      <div class="slots">
        {#each slots as p (p.id)}
          <button type="button" aria-label="{p.name} · {p.socket ? 'Choose gem' : 'View Forge levels'}" onclick={() => p.socket ? open(p.id) : jump(p.id)}>
            <span class="cut" class:full={p.gem} class:shut={!p.socket}>
              {#if p.gem}<img alt="" src={hdGemUrl(p.gem.id)}/>{:else}<Icon name={p.socket ? 'plus' : 'lock'} size={19}/>{/if}
            </span>
            {p.name}
            <small>{p.gem ? gemDef(p.gem.id).name : p.socket ? 'Empty' : 'Forge ' + FORGE.socket}</small>
          </button>
        {/each}
      </div>
    </div>
    <div class="wm-in">
      <div class="wm-split title"><h2>Collection</h2><b>{owned.length}/{GEMS.length} found</b></div>
      {#each GEMS as g (g.id)}<div class="stone">{@render stone(g.id)}</div>{/each}
    </div>
  </section>
{/if}

<dialog class="wm-in" bind:this={dialog} aria-label="Gem Socket" closedby="any" onclose={() => slot = null}>
  {#if target}
    <header class="wm-row">
      <img alt="" src={gearArt(target.id)}/>
      <div><small class="wm-label">Gem Socket</small><h2>{target.name}</h2></div>
      <button type="button" aria-label="Close" onclick={() => dialog.close()}>×</button>
    </header>
    {#each owned as g (g.id)}
      <button type="button" class="stone" aria-pressed={chosen === g.id} onclick={() => chosen = g.id}>
        {@render stone(g.id)}
        <span class="select">{chosen === g.id ? '✓' : ''}</span>
      </button>
    {:else}
      <p>No gems found yet.</p>
    {/each}
    <footer>
      {#if chosen}
        {@const remove = current?.id === chosen}
        <p aria-live="polite">
          {#if remove}{target.name} will have an empty socket.
          {:else}
            {#if move}Move {gemDef(chosen).name} from {move.name}. {/if}
            {#if current}Replace {gemDef(current.id).name} · <RollStat line={gemLine(current,floor)} range={false}/>{/if}
          {/if}
        </p>
        <button type="button" class="wm-go" onclick={apply}>{remove ? 'Remove' : move ? 'Move' : 'Socket'} {gemDef(chosen).name}{remove ? '' : ' in ' + target.name}</button>
      {:else}
        <button type="button" class="wm-silver" onclick={() => dialog.close()}>Cancel</button>
      {/if}
    </footer>
  {/if}
</dialog>

<style>
  .vault { padding-block: 20px 17px; background: linear-gradient(180deg,#0e132b70,#1218335e 44%,#101833ef),var(--cave) center / cover; text-align: center; border-bottom: 1px solid var(--hair); }
  .vault .wm-label { display: flex; justify-content: center; gap: 12px; align-items: center; color: var(--gold); }
  .slots { display: flex; margin-top: 21px; }
  .slots button { flex: 1; flex-direction: column; font-size: 13px; gap: 4px; }
  .cut { display: grid; place-items: center; position: relative; width: 52px; height: 52px; margin-bottom: 9px; color: var(--mist); }
  .cut::before { content: ''; position: absolute; inset: 5px; background: #101933de; border: 1px solid #7183ac; transform: rotate(45deg); box-shadow: inset 0 0 0 4px #172748,0 0 0 2px #0e152c; }
  .cut.full::before { border-color: var(--gold); background: #392e4b; box-shadow: inset 0 0 0 3px #1d192d,0 0 12px #f7b47850; }
  .cut.shut { color: var(--muted); }
  .cut img,.cut :global(svg) { position: relative; }
  .cut img { width: 35px; }
  .slots small,.roll { color: var(--mist); font-weight: 500; font-size: 12px; }
  .title { margin-block: 18px 10px; }
  .title b { font-size: 12px; color: var(--gold); }
  .stone { display: flex; align-items: center; gap: 12px; border-top: 1px solid var(--hair); min-height: 69px; padding: 8px 0; width: 100%; text-align: left; }
  .gem { display: grid; place-items: center; width: 43px; aspect-ratio: 1; border-radius: 7px; background: radial-gradient(#384368,#141f38); border: 1px solid #587095; }
  .gem img { width: 78%; }
  .missing { border-style: dashed; background: transparent; }
  .missing img { filter: grayscale(1) brightness(.65); }
  .what { flex: 1; }
  .name { display: flex; align-items: center; gap: 9px; }
  .name em { font: 600 11px var(--f-ui); color: var(--teal); }
  .missing + .what em { color: var(--muted); }
  .roll { display: block; margin-top: 4px; line-height: 1.4; }
  dialog { margin: auto auto 0; width: min(440px,100%); max-width: none; max-height: calc(95dvh - var(--safe-t)); border: 0; border-top: 1px solid var(--rim); border-radius: 18px 18px 0 0; color: var(--ink); background: linear-gradient(#1b2946,#101a33); padding-block: 14px 0; overscroll-behavior: contain; }
  dialog::backdrop { background: var(--scrim); }
  header { gap: 13px; margin-bottom: 13px; }
  header img { width: 39px; } header button { margin-left: auto; width: 44px; font-size: 24px; }
  .select { display: grid; place-items: center; width: 22px; height: 22px; border: 1px solid #5b7097; border-radius: 50%; }
  [aria-pressed=true] .select { background: var(--gold); color: var(--on-accent); border-color: var(--gold); }
  [aria-pressed=true] .gem { border-color: var(--gold); }
  p { color: var(--mist); font-size: 13px; margin-bottom: 12px; text-align: center; }
  p:empty { display: none; }
  footer { position: sticky; bottom: 0; padding-block: 12px calc(17px + var(--safe-b)); background: #101a33; }
  footer button { width: 100%; }
</style>
