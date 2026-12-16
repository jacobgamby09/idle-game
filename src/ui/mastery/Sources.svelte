<script lang="ts">
  import { amount, contribution, totalText, type BonusLine, type Impact } from './impact';
  import { type Trophy } from './collection';
  import Emblem from './Emblem.svelte';
  import Icon from '../Icon.svelte';
  let { line, totals, target, show }: {
    line: BonusLine; totals: Impact; target?: Trophy; show: (id: string) => void;
  } = $props();
  const compare = $derived(!!line.gain && !!target);
</script>

<section class:compare>
  <div class="mx-between">
    <h2 class="mx-row"><span style:color={line.color}><Icon name={line.icon} size={24}/></span>{line.name}</h2>
    <strong>{totalText(line)} now</strong>
  </div>
  <p class="mx-note">
    {#if compare && target}
      {target.name} {totals.completed ? 'reached ' + target.current : 'at ' + target.next} · {amount(line.gain,line.key)} {line.name} for all heroes.
    {:else}
      These trophies add up to your permanent {line.name} bonus for all heroes.
    {/if}
  </p>
  <div class="columns labels">
    <span>Trophy</span>
    {#if compare && target}<span>{totals.completed ? 'Before' : 'Now'}</span><span>{totals.completed ? 'Now' : 'At ' + target.next}</span>
    {:else}<span>Active</span>{/if}
  </div>
  {#each line.sources as row (row.id)}
    {@const changes = totals.changed.includes(row)}
    <button type="button" class="columns" onclick={() => show(row.id)}>
      <span class="mx-row"><Emblem t={row} size={34}/>{row.name}</span>
      {#if compare}
        <span>{contribution(row,row.tier - (changes && totals.completed ? 1 : 0))}</span>
      {/if}
      <b class:changes>{contribution(row,row.tier + (changes && !totals.completed ? 1 : 0))}</b>
      <Icon name="chevron" size={14}/>
    </button>
  {/each}
  <div class="columns total">
    <span>Total</span>
    {#if compare}<span>{amount(line.before,line.key)}</span>{/if}
    <strong>{amount(line.after,line.key)}</strong>
  </div>
  {#if line.sources.some(t => t.members.length)}
    <p class="mx-note">Set bonuses count toward both Damage and Health. They are included in the total.</p>
  {/if}
</section>

<style>
  section { --layout:minmax(0,1fr) 80px 14px; }
  .compare { --layout:minmax(0,1fr) 18% 22% 14px; }
  h2 span { display:grid; }
  strong,.changes { color:var(--teal); }
  p { margin:10px 0 16px; }
  .columns { display:grid; grid-template-columns:var(--layout); width:100%; align-items:center; gap:4px; text-align:right; }
  .columns > :first-child { text-align:left; }
  button { border-top:1px solid var(--line); padding-block:7px; font-size:14px; }
  .compare button > span:nth-child(2) { color:var(--pale); font-weight:550; }
  .labels { font-size:13px; font-weight:650; color:var(--pale); padding-bottom:6px; }
  .total { border-top:1px solid var(--rim); padding:12px 0; font-size:16px; font-weight:750; }
  @container(max-width:355px) {
    button,.total { font-size:13px; }
    .labels { font-size:12px; }
    .mx-row { gap:3px; }
  }
</style>
