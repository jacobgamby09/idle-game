<script lang="ts">
  import type { Snippet } from 'svelte';
  import { game } from '../game.svelte';
  import Icon from '../Icon.svelte';
  import { metal, numberText, progress, remaining, type MedalBook, type Trophy } from './collection';
  import Emblem from './Emblem.svelte';
  import Crest from './Crest.svelte';

  let { book, focus, pinned, bonuses, earned, inspect }: {
    book: MedalBook; focus?: Trophy; pinned: boolean; bonuses: Snippet; earned: Snippet; inspect: (t: Trophy) => void;
  } = $props();
  const top = $derived(game.heroes.reduce((a,b) => a.level >= b.level ? a : b));
  const minutes = $derived(Math.floor(game.time / 60));
  const stars = $derived(game.heroes.reduce((sum,h) => sum + h.ascensions,0));
</script>

<Crest {book}/>
<div class="mx-in">
  <div class="mx-between">
    <span class="mx-label">{book.counts[0]?.count} / {book.size} trophies</span>
    {@render bonuses()}
  </div>

  {@render earned()}
  {#if focus}
    <button class="mx-link goal" type="button" onclick={() => inspect(focus)}>
      <Emblem t={focus} size={49}/>
      <span class="mx-copy">
        <small class="mx-label">{pinned ? 'Pinned' : 'Closest tier'}{focus.linked.length ? ' · +' + focus.linked.length + (focus.linked.length === 1 ? ' set' : ' sets') : ''}</small>
        <b>{focus.name} · {focus.next ?? focus.current}</b>
        <span>{remaining(focus)}</span>
      </span>
      <Icon name="chevron" size={18}/>
    </button>
  {:else}
    <div class="complete"><i class="north-star"></i> Every trophy at Gold <i class="north-star"></i></div>
  {/if}

  {#each book.worlds as world (world.id)}
    <button type="button" class="world mx-link" onclick={() => inspect(world)}>
      <Emblem t={world} size={42}/>
      <span class="mx-copy"><b>{world.name}</b><small>{progress(world)}</small></span>
      <strong style:color={metal[world.tier]}>{world.current}</strong>
      <Icon name="chevron" size={15}/>
    </button>
  {/each}
  {#each book.rings as set (set.id)}
    <section>
      <button type="button" class="ring mx-link" disabled={!set.visible} onclick={() => inspect(set)}>
        <span>{set.ring}</span>
        <i></i>
        {#if set.visible}
          <b style:color={metal[set.tier]}>{set.tier ? set.current + ' set' : 'No set yet'}</b>
          <Icon name="chevron" size={15}/>
        {:else}
          <Icon name="lock" size={16}/> Undiscovered
        {/if}
      </button>
      <div class="gallery" style:--n={set.members.length}>
        {#each set.members as t (t.id)}
          {@render plaque(t)}
        {/each}
      </div>
    </section>
  {/each}
  <h2>Activities</h2>
  <div class="gallery" style:--n={book.activities.length}>
    {#each book.activities as t (t.id)}
      {@render plaque(t)}
    {/each}
  </div>
  <footer>
    <b>Warden · {top.name} Lv {top.level}{stars ? ' · ★' + stars : ''}</b>
    <span>{numberText(game.lifetime.kills)} kills · {Math.floor(minutes/60)}h {minutes % 60}m played</span>
  </footer>
</div>

{#snippet plaque(t: Trophy)}
  <button type="button" class="tile" class:empty={!t.tier} disabled={!t.visible} style:--metal={metal[t.tier]} onclick={() => inspect(t)}>
    <span class="frame"><Emblem {t} size={55}/></span>
    {#if t.visible}
      <b>{t.name}</b>
      <span class="metal">{t.current}</span>
      <small>{numberText(t.have)}</small>
    {:else}<b>???</b><small>Locked</small>{/if}
  </button>
{/snippet}

<style>
  .mx-label, .goal, .ring { color:var(--gold); }
  .goal { padding:9px 13px 10px 8px; border: 1px solid var(--rim); border-radius: 9px; gap:11px; background:radial-gradient(ellipse at 0% 40%,#44384a,transparent 58%),linear-gradient(112deg,#202944,#141d37); }
  .goal b { font:600 23px/1 var(--f-title); color:var(--ink); }
  .goal .mx-copy { gap:3px; }
  .goal .mx-copy span { color:var(--teal); font-size:13px; }
  .complete { padding:16px 0; text-align:center; font:600 24px/1 var(--f-title); color:var(--gold); }
  .world { padding:12px 0; border-bottom:1px solid var(--line); }
  .world small,footer span { color:var(--pale); font-size:12px; font-weight:550; }
  .world b { font-size:16px; }
  .ring { min-height:47px; font-size:13px; }
  .ring span, h2 { font:600 22px/1 var(--f-title); color:var(--ink); }
  .ring i { flex:1; height:1px; background:linear-gradient(90deg,transparent,var(--line),transparent); }
  section { margin: 4px 0; }
  h2 { padding:12px 0; }
  .gallery { display:grid; grid-template-columns:repeat(var(--n),minmax(0,1fr)); gap:7px; }
  .tile { display:grid; justify-items:center; gap:1px; position:relative; border:1px solid color-mix(in srgb,var(--metal) 60%,#111832); border-radius:40px 40px 7px 7px / 29px 29px 7px 7px; padding: 3px 1px 7px; background:linear-gradient(#1b2945,#101931 47%,color-mix(in srgb,var(--metal) 14%,#101930)); box-shadow:inset 0 0 0 2px #0e162a; }
  .tile::before { content:''; position:absolute; width:6px; height:6px; top:-3.5px; background:var(--metal); transform: rotate(45deg); box-shadow:0 0 7px var(--metal); }
  .empty { border-style:dashed; border-color:#647796; background:#0b1429; }
  .empty::before { display:none; }
  .empty .frame { filter: grayscale(1); opacity:.58; }
  .frame { background:radial-gradient(closest-side,color-mix(in srgb,var(--metal) 28%,transparent),transparent); }
  .tile b { font-size:14px; }
  .metal { font-size:12px; color:var(--metal); }
  .tile small { font-size:11px; color:var(--pale); font-weight:550; }
  footer { margin:20px auto 0; text-align:center; display:grid; gap:4px; color:var(--gold); }
  @container(max-width:355px) {
    .tile b { font-size:12px; }
    .mx-label { font-size:10px; letter-spacing:.6px; }
    .gallery { gap:5px; }
  }
</style>
