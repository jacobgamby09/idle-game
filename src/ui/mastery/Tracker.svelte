<script lang="ts">
  import type { Snippet } from 'svelte';
  import { hdBgUrl } from '../art/hd';
  import { trophyName } from '../labels';
  import Icon from '../Icon.svelte';
  import { fraction, metal, progress, reward, remaining, type MedalBook, type Trophy } from './collection';
  import Emblem from './Emblem.svelte';

  let { book, focus, pinned, bonuses, earned, inspect }: {
    book: MedalBook; focus?: Trophy; pinned: boolean; bonuses: Snippet; earned: Snippet; inspect: (t: Trophy) => void;
  } = $props();
  const tabs = $derived([
    { name: 'Closest', items: book.pending },
    { name: 'Sets', items: book.sets },
    { name: 'Gold', items: book.gold },
  ]);
  let tab = $state(0);
  const items = $derived(tabs[tab]!.items.filter(t => tab !== 0 || t !== focus));
  const scene = $derived(focus?.def.zone === 'caves' ? 'caves' : focus?.def.zone === 'forest' ? 'forest' : 'meadow-wide');
</script>

<div class="mx-in">
  <div class="summary mx-between">
    <span class="mx-row"><Icon name="trophy" size={20}/><b>{book.earned}</b> / {book.total} tiers</span>
    {@render bonuses()}
  </div>
  {@render earned()}
  {#if focus}
    <button class="focus mx-link" type="button" onclick={() => inspect(focus)}>
      <span class="panorama" style:--back={'url(' + hdBgUrl(scene) + ')'}>
        <span class="portrait"><Emblem t={focus} size={112}/></span>
        <span class="mx-copy">
          <span class="mx-label">{pinned ? 'Pinned' : 'Closest tier'}{focus.ring && !focus.members.length ? ' · ' + focus.ring : ''}</span>
          <b>{focus.name}</b>
          <strong>{focus.next ? remaining(focus) + ' to ' + focus.next : 'Gold achieved'}</strong>
        </span>
        <span class="goto"><Icon name="chevron" size={18}/></span>
      </span>
      <span class="readout">
        <span class="mx-between"><span>{progress(focus)}</span><b>{reward(focus,focus.done ? focus.tier : 1)}</b></span>
        {@render bar(focus)}
        {#if focus.linked.length}
          <span class="also mx-row">
            <i class="north-star"></i> Also upgrades {focus.linked.map(d => trophyName(d).replace(/ set$/,'')).join(' & ')}
          </span>
        {/if}
      </span>
    </button>
  {:else}
    <div class="won" style:--back={'url(' + hdBgUrl('twilight-wide') + ')'}>
      <Icon name="trophy" size={50}/><h2>Every trophy at Gold</h2>
      <span>All {book.total} tiers earned</span>
    </div>
  {/if}

  <div class="tabs" role="group" aria-label="Filter trophies">
    {#each tabs as choice,i}
      <button type="button" aria-pressed={tab === i} onclick={() => tab = i}>
        {choice.name}<span>{choice.items.length}</span>
      </button>
    {/each}
  </div>
  {#if items.length}
    <div class="key mx-between">
      <span>{tab === 0 ? 'Other targets' : tab === 1 ? 'Set progress' : 'Completed'}</span>
          <span>{tab === 2 ? 'Total bonus' : tab === 1 ? 'Tier bonus' : 'Next gain'}</span>
    </div>
  {/if}
  {#each items as t (t.id)}
    <button type="button" class="entry mx-link" onclick={() => inspect(t)}>
      <span class="pic" style:--metal={metal[t.tier]}><Emblem {t} size={45}/></span>
      <span class="mx-copy">
        <span class="mx-between">
          <b>{t.name}{#if t.id === focus?.id && pinned} <i class="north-star"></i>{/if}</b>
          <span class="gain">{reward(t,t.done ? t.tier : 1)}</span>
        </span>
        {#if !t.done}{@render bar(t)}{/if}
        <span class="mx-between status">
          <span>{progress(t)}</span>
          <strong style:color={metal[t.done ? t.tier : t.tier + 1]}>{t.next ? '→ ' + t.next : t.current}</strong>
        </span>
      </span>
      <Icon name="chevron" size={14}/>
    </button>
  {:else}
    <p class="mx-note">{tab === 2 ? 'Reach the fourth tier of a trophy to see it here.' : focus && !focus.done ? 'One trophy left to complete.' : 'Every available trophy has reached Gold.'}</p>
  {/each}
  {#if book.hidden}
    <p class="mx-note">Explore the Atlas to reveal {book.hidden} more trophies.</p>
  {/if}
</div>

{#snippet bar(t: Trophy)}
  <span class="mx-track" class:win={t.done}><i style:width={fraction(t)*100+'%'}></i></span>
{/snippet}

<style>
  .summary { border-top: 1px solid var(--line); padding-bottom:6px; color: var(--pale); font-size:13px; font-weight:650; }
  .summary .mx-row { gap:4px; }
  .summary b { font-size:19px; color:var(--ink); }
  .focus,.won { display:grid; grid-template-columns:1fr; gap:0; border-radius:12px; overflow:hidden; background:linear-gradient(115deg,#203455,#15213b); border:1px solid #536a8d; box-shadow:0 6px 15px #05081866; }
  .panorama,.won { background:linear-gradient(90deg, #091026 0%, #091326ce 41%,#0a14284d 72%,#1518322e),var(--back) center 57%/cover; position:relative; isolation:isolate; display:flex; align-items:center; padding: 14px; min-height:121px; }
  .portrait { position:absolute; right:6%; bottom:0; z-index:-1; filter: drop-shadow(0 3px 4px #071125); }
  .panorama .mx-copy { gap:6px; padding-right:34%; text-shadow:0 1px 5px #000; }
  .mx-label, .also, .north-star { color:var(--gold); }
  .panorama b { font:600 36px/.95 var(--f-title); letter-spacing:-.7px; }
  .panorama strong { color:var(--ink); font-size:14px; }
  .goto { position:absolute; right:7px; top:8px; border-radius:50%; padding:4px; background:#0a102abb; display:grid; }
  .readout { padding:13px 14px 14px; display:grid; gap:10px; font-size:13px; }
  .readout b,.gain { color:var(--teal); text-align:right; }
  .readout .mx-track { height:8px; }
  .also { font-size:13px; }
  .won { flex-direction:column; justify-content:center; text-align:center; gap:7px; color:var(--gold); text-shadow:0 1px 4px #070d21; background:linear-gradient(#121a3766,#131b34cf),var(--back) center/cover; }
  .tabs { display:flex; margin-top:12px; background:#0a1228; border:1px solid var(--line); border-radius:9px; }
  .tabs button { flex:1; color:var(--pale); font-size:13px; gap:6px; }
  .tabs button:first-child { flex:1.26; }
  .tabs span { font-size:12px; font-weight:650; }
  .tabs [aria-pressed=true] { border-radius:8px; background:#253858; box-shadow: inset 0 0 0 1px #617da3; color:var(--ink); }
  .tabs [aria-pressed=true] span { color:var(--gold); }
  .key { font-size:12px; font-weight:650; color: var(--muted); margin:16px 21px 0 0; padding-bottom:6px; border-bottom:1px solid var(--line); }
  .entry { padding:13px 0; gap:9px; border-bottom:1px solid var(--line); color:var(--muted); }
  .pic { background:radial-gradient(circle at 50% 70%,#2a4160,#111c34); border:1px solid color-mix(in srgb,var(--metal) 60%,#151c32); border-radius:50%; }
  .entry .mx-copy { gap:7px; }
  .entry b { color:var(--ink); font-size:15px; }
  .status { color:var(--pale); font-size:12px; font-weight:600; }
  .gain { font-size:13px; }
  .mx-note { margin:16px 0; }
  @container(max-width:355px) {
    .entry { gap:6px; }
    .entry b { font-size:14px; }
    .gain { font-size:12px; }
    .summary .mx-row :global(svg) { display:none; }
    .panorama { padding:11px; }
    .portrait { right:2%; transform:scale(.84); transform-origin:bottom right; }
    .panorama b { font-size:30px; }
    .summary .mx-row { white-space:nowrap; }
    .panorama strong { font-size:13px; }
    .readout { padding:11px; }
    .summary .mx-row { font-size:12px; gap:3px; }
  }
</style>
