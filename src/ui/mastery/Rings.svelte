<script lang="ts">
  import type { Snippet } from 'svelte';
  import { hdBgUrl } from '../art/hd';
  import { game } from '../game.svelte';
  import Icon from '../Icon.svelte';
  import { fraction, metal, numberText, progress, type MedalBook, type Trophy } from './collection';
  import { attribute, contribution, farming, setHint, totalText, type Impact } from './impact';
  import Emblem from './Emblem.svelte';

  let { book, totals, show, select, receipt, folded = $bindable() }: {
    book: MedalBook; totals: Impact; show: (id: string) => void; select: (t: Trophy) => void; receipt: Snippet; folded: string[];
  } = $props();

  function toggle(id: string) {
    folded = folded.includes(id) ? folded.filter(key => key !== id) : [...folded,id];
  }
</script>

<div class="mx-in">
  <div class="mx-between heading"><h2>Active bonuses</h2><span>All heroes</span></div>
  {#if totals.rows.length}
    <div class="benefits" aria-label="Active Mastery bonuses">
      {#each totals.rows as stat (stat.key)}
        <button type="button" class="benefit" onclick={() => show('stat:' + stat.key)}>
          <span style:color={stat.color}><Icon name={stat.icon} size={19}/></span>
          {stat.name}<b>{totalText(stat)}</b>
        </button>
      {/each}
    </div>
    <p class="mx-note hint">Tap a bonus to see which trophies give it.</p>
  {:else}
    <p class="mx-note first">No bonuses yet. Earn your first trophy to give every hero a permanent bonus.</p>
  {/if}
  {@render receipt()}

  <div class="mx-between heading"><h2>Trophies</h2><span>{book.earned} / {book.total} tiers</span></div>
  {#each book.rings as set,i (set.id)}
    {#if set.visible}
      {@const members = set.members.filter(t => t.visible)}
      {@const open = !folded.includes(set.id)}
      <section>
        <button type="button" class="region mx-between" aria-expanded={open} onclick={() => toggle(set.id)}
          style:--back={'url(' + hdBgUrl(['meadow-wide','forest','caves'][i] ?? 'twilight-wide') + ')'}>
          <span>{set.ring}</span>
          <b>{set.done ? 'All Gold' : set.have + ' of ' + set.need + ' at ' + set.next}</b>
          <i><Icon name="chevron" size={16}/></i>
        </button>
        {#if open}
          {#each members as m (m.id)}
            {@render trophy(m)}
          {/each}
          {#if set.members.length > members.length}
            <p class="unknown mx-row"><Icon name="lock" size={15}/>{set.members.length - members.length} more to discover on the Atlas</p>
          {/if}
          {@render trophy(set)}
        {/if}
      </section>
    {/if}
  {/each}
  <section>
    <div class="caption">World sets & activities</div>
    {#each [...book.worlds,...book.activities] as t (t.id)}
      {@render trophy(t)}
    {/each}
  </section>
</div>

{#snippet trophy(t: Trophy)}
  <button type="button" class="item mx-link" class:set={!!t.members.length} onclick={() => select(t)}>
    <span class="rank">
      <Emblem {t} size={43}/>
      {#if t.tier}<span style:color={metal[t.tier]}>{t.current}</span>{/if}
    </span>
    <span class="mx-copy">
      <span class="mx-between title">
        <b>{t.name}</b>
        <strong class:earned={!!t.tier}>{t.tier ? contribution(t) + ' ' + attribute(t) : 'No bonus yet'}</strong>
      </span>
      {#if !t.done}
        <span class="mx-track"><i style:width={fraction(t)*100+'%'}></i></span>
      {/if}
      <span class="mx-between info">
        <span class="numbers">
          {#if t.members.length}{setHint(t)}
          {:else if t.done}{numberText(t.have)} {t.def.unit}
          {:else}{progress(t)}{/if}
        </span>
        {#if t.done}
          <b style:color={metal[t.tier]}>Max tier</b>
        {:else}
          <b>At {t.next} <span>{contribution(t,t.tier+1)}{!t.tier ? ' ' + attribute(t) : ''}</span></b>
        {/if}
      </span>
      {#each farming(game,t) as place}
        <span class="mx-farm">{place}</span>
      {/each}
      {#if t.linked.length}
        <span class="also"><i class="north-star"></i> Also upgrades {t.linked.map(d => book.byId.get(d.id)!.name.replace(/ set$/,'')).join(' & ')}</span>
      {/if}
    </span>
    <Icon name="chevron" size={14}/>
  </button>
{/snippet}

<style>
  .heading { padding:8px 0 11px; }
  .heading span { font-size:13px; font-weight:650; color:var(--pale); }
  .heading h2 { font-size:24px; }
  .benefits { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:0 12px; padding:2px 11px; background:radial-gradient(ellipse at 50% -150%,#35577c,transparent 83%),linear-gradient(130deg,#1d2d4d,#101c36); border:1px solid #53688f99; border-radius:11px; }
  .benefit { gap:6px; justify-content:start; text-align:left; font-size:14px; min-height:46px; position:relative; }
  .benefit:nth-child(odd)::after { content:''; position:absolute; inset:8px -6px 8px auto; width:1px; background:var(--line); }
  .benefit:nth-child(n+3) { border-top:1px solid var(--line); }
  .benefit span { display:grid; }
  .benefit b { margin-left:auto; color:var(--teal); font-size:16px; }
  .hint { margin:8px 0 10px 1px; }
  .first { padding:12px; border-radius:10px; background:#1b2b4a; margin-bottom:12px; }
  section { background:linear-gradient(110deg,#14213c,#101a32); border:1px solid #3c5071; border-radius:10px; margin-bottom:15px; }
  .region,.caption { border-radius:9px 9px 0 0; width:100%; min-height:48px; color:var(--ink); padding:9px 12px; font:600 22px/1.1 var(--f-title); background:linear-gradient(90deg,#0b1429dc,#0817318c 45%,#06112ac2),var(--back) center 55% / cover; text-shadow:0 2px 3px #020a15; }
  .region b { margin-left:auto; color:var(--gold); font:700 13px var(--f-ui); }
  .region[aria-expanded=false] { border-radius:9px; }
  .region i { display:grid; transform:rotate(90deg); }
  .region[aria-expanded=false] i { transform:rotate(0); }
  .caption { background:#22304d; }
  .unknown { padding:12px; color:var(--pale); border-top:1px solid var(--line); font-size:13px; }
  .item { padding:12px 9px; gap:9px; color:var(--muted); border-top:1px solid var(--line); }
  .rank { display:grid; justify-items:center; align-self:center; font-size:12px; }
  .mx-copy { gap:7px; }
  .title b { font-size:16px; color:var(--ink); }
  .title strong { font-size:14px; text-align:right; }
  .title .earned { color:var(--teal); }
  .info { color:var(--pale); font-size:13px; font-weight:550; }
  .info b { text-align:right; font-weight:600; }
  .info b span { color:var(--ink); margin-left:3px; white-space:nowrap; }
  .also { display:flex; gap:6px; align-items:center; font-size:12px; color:var(--gold); }
  .set { background:#ffffff04; }
  .set .title strong { font-size:13px; }
  .set .title b { color:var(--gold); font-size:15px; }
  @container(max-width:375px) {
    .benefits { padding-inline:8px; gap:0 14px; }
    .benefit:nth-child(odd)::after { right:-7px; }
    .benefit { font-size:13px; gap:3px; }
    .benefit b { font-size:14px; }
    .item { gap:6px; padding:11px 6px; }
    .info,.also { font-size:12px; }
    .item > :global(svg) { display:none; }
    .title strong { font-size:13px; }
    .set .title strong,.set .info { font-size:12px; }
    .info b span { margin-left:1px; }
  }
  @container(max-width:340px) {
    .benefit span { display:none; }
    .set .title { flex-wrap:wrap; gap:3px 6px; }
    .set .title strong { text-align:left; }
  }
</style>
