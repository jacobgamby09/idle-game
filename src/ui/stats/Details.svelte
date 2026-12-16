<script lang="ts">
  import { onMount } from 'svelte';
  import { game, ui } from '../game.svelte';
  import { playtime } from '../labels';
  import { change, count, nextGoal, type Mark, type Metric, type Records } from './records';
  import Icon from '../Icon.svelte';

  let { sheet, book, mark, track, onmark, onclose }: {
    sheet:string; book:Records; mark:Mark;
    track:(row:Metric) => void; onmark:() => void; onclose:() => void;
  } = $props();

  let dialog: HTMLDialogElement;
  const row = $derived(book.byKey.get(sheet));
  const title = $derived(row?.label ?? (sheet === 'time' ? 'Game time' : sheet === 'mark' ? 'Set a new mark?' : 'Choose a personal goal'));
  onMount(() => dialog.showModal());
</script>

<dialog bind:this={dialog} aria-label={title} closedby="any" {onclose}>
  <header>
    <h2>{title}</h2>
    <button class="close" type="button" aria-label="Close" onclick={() => dialog.close()}>×</button>
  </header>
  {#if sheet === 'mark'}
    <p>Start measuring from now, including offline progress. This replaces the mark in this browser and keeps all your totals.</p>
    <div class="line">Previous mark <b>{playtime(mark.time)}</b></div>
    <div class="line">Time since mark <b>{playtime(game.time - mark.time)}</b></div>
    <footer>
      <button class="btn" type="button" onclick={() => dialog.close()}>Cancel</button>
      <button class="btn primary" type="button" onclick={() => { onmark(); dialog.close(); }}>Set mark</button>
    </footer>
  {:else if sheet === 'goal'}
    <p>Pick a milestone to track in Chronicle. Personal goals give no extra rewards.</p>
    <div class="line head"><span>Track</span><span>Now</span><span>Goal</span></div>
    {#each book.goals as goal (goal.key)}
      <button type="button" class="line choose" onclick={() => { track(goal); dialog.close(); }}>
        <span>{goal.label}</span><span>{count(goal.value)}</span><b>{count(nextGoal(goal.value))}</b>
      </button>
    {/each}
  {:else if sheet === 'time'}
    <strong>{playtime(game.time)}</strong>
    <p>Game time includes time away and keeps counting when a hero ascends.
      {#if ui.speed !== 1}At ×{ui.speed} speed, one real second counts as {ui.speed} seconds of game time.{/if}
    </p>
    <div class="line">At mark <b>{playtime(mark.time)}</b></div>
    <div class="line">Since mark <b>{playtime(game.time - mark.time)}</b></div>
  {:else if row}
    {@const delta = change(row,mark)}
    <strong>{count(row.value)}{#if row.limit} <small>/ {count(row.limit)}</small>{/if}</strong>
    <p>{row.hint}</p>
    <div class="line">At mark <b>{count(mark.values[row.key] ?? 0)}</b></div>
    <div class="line">Since mark <b class:gain={delta > 0 && !['deaths','lost'].includes(row.key)}>{delta > 0 ? '+' : ''}{count(delta)}</b></div>
    {#if row.lines?.length}
      <h3>Breakdown</h3>
      {#each row.lines as line}
        <div class="line">{line.name}<b>{line.value}</b></div>
      {/each}
    {/if}
    {#if book.goals.includes(row)}
      <button class="btn track" type="button" onclick={() => { track(row); dialog.close(); }}>
        <Icon name="star" size={17}/> Set Chronicle goal · {count(nextGoal(row.value))}
      </button>
    {/if}
  {/if}
</dialog>

<style>
  dialog { margin:auto auto 0; width:min(440px,100%); max-width:none; max-height:calc(94dvh - var(--safe-t)); border:0; border-top:1px solid var(--rim); border-radius:17px 17px 0 0; color:var(--ink); background:var(--sheet); padding:0 var(--gutter-r) calc(20px + var(--safe-b)) var(--gutter-l); overscroll-behavior:contain; }
  dialog::backdrop { background:#020617be; }
  header,.line,footer,.track { display:flex; align-items:center; justify-content:space-between; gap:9px; }
  header { position:sticky; top:0; margin:0 calc(-1 * var(--gutter-r)) 10px calc(-1 * var(--gutter-l)); padding:4px var(--gutter-r) 4px var(--gutter-l); background:#192645; border-bottom:1px solid var(--rule); }
  h2 { font:600 24px/1.1 var(--f-title); color:var(--gold); text-transform:none; letter-spacing:-.02em; margin:0; }
  p,.line { font-size:14px; color:#c6d1ed; }
  p { margin:6px 0 15px; }
  h3 { margin:20px 0 7px; color:var(--gold); font:600 20px/1.1 var(--f-title); }
  strong { display:block; font-size:25px; overflow-wrap:anywhere; }
  small { font-size:17px; color:var(--muted); }
  .line { min-height:38px; border-top:1px solid var(--rule); padding:6px 0; }
  b { color:var(--ink); text-align:right; }
  .gain { color:var(--teal); }
  button { cursor:pointer; min-height:44px; }
  .close { border:0; background:none; width:44px; font-size:26px; }
  .head,.choose { display:grid; grid-template-columns:1.1fr 1fr 1fr; text-align:right; gap:4px; }
  .head { font-size:12px; min-height:31px; border:0; }
  .choose { width:100%; min-height:48px; background:none; border-width:1px 0 0; font-size:13px; overflow-wrap:anywhere; }
  .line span:first-child { text-align:left; }
  .choose b,.track { color:var(--gold); }
  .track { width:100%; margin-top:14px; justify-content:center; }
  footer { margin-top:16px; }
  footer button { flex:1; }
</style>
