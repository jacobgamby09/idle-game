<script lang="ts">
  import { onMount, tick, untrack } from 'svelte';
  import { TIER_NAMES } from '../../core/index';
  import { game, go, ui } from '../game.svelte';
  import { masteryBonusText, trophyName } from '../labels';
  import Icon from '../Icon.svelte';
  import { fraction, huntingGround, metal, numberText, progress, reward, remaining, type MedalBook, type Trophy } from './collection';
  import Emblem from './Emblem.svelte';
  import Sources from './Sources.svelte';
  import { contribution, totalText, type Impact } from './impact';

  let { book, initial, pinned, pin, onclose, totals, target, preview }: {
    book: MedalBook; initial: string; pinned?: string | null; pin?: (id: string | null) => void; onclose: () => void;
    totals: Impact; target?: Trophy; preview: (t: Trophy) => void;
  } = $props();
  let dialog: HTMLDialogElement;
  let stack = $state([untrack(() => initial)]);
  const t = $derived(book.byId.get(stack.at(-1)!));
  const line = $derived(totals.rows.find(r => 'stat:' + r.key === stack.at(-1)));
  const source = $derived(t && huntingGround(game,t));
  onMount(() => dialog.showModal());

  async function show(id?: string) {
    if (id) stack.push(id);
    else stack.pop();
    await tick();
    dialog.scrollTop = 0;
    dialog.querySelector<HTMLButtonElement>('.back, .close')?.focus({preventScroll:true});
  }
</script>

<dialog bind:this={dialog} aria-label={t?.name ?? line?.name ?? 'Permanent bonuses'} closedby="any" {onclose}>
  <header class="mx-between">
    {#if stack.length > 1}
      <button class="back" type="button" onclick={() => show()}>← Back</button>
    {:else}
      <span class="mx-label">{t ? 'Trophy details' : 'Mastery'}</span>
    {/if}
    <button class="close" type="button" aria-label="Close details" onclick={() => dialog.close()}>×</button>
  </header>
  <div class="mx-in">
    {#if t}
      <div class="intro mx-row">
        <Emblem {t} size={65}/>
        <div class="mx-copy">
          <div class="mx-between">
            <h2>{t.name}</h2><b style:color={metal[t.tier]}>{t.current}</b>
          </div>
          <strong>{t.tier ? reward(t,t.tier) : 'No bonus yet'}</strong>
        </div>
      </div>
      <div class="numbers mx-between">
        <span>{progress(t)}</span>
        <b>{t.done ? 'Complete' : remaining(t)}</b>
      </div>
      <span class="mx-track" class:win={t.done}><i style:width={fraction(t)*100+'%'}></i></span>

      <div class="actions mx-row">
        {#if !t.done && !t.members.length && target?.id !== t.id}
          <button type="button" class="pin" onclick={() => preview(t)}>View forecast</button>
        {/if}
        {#if pin && (!t.done || pinned === t.id)}
          <button type="button" class="pin" aria-pressed={pinned === t.id} onclick={() => pin?.(pinned === t.id ? null : t.id)}>
            <Icon name="star" size={16}/> {pinned === t.id ? 'Unpin' : 'Pin trophy'}
          </button>
        {/if}
        {#if source}
          {@const node = source}
          <button class="go" type="button" onclick={() => { ui.atlasNode = node.id; go('atlas'); }}>
            <Icon name="map" size={17}/><span><small>View on Atlas</small>{node.name}</span>
          </button>
        {:else if t.def.group === 'gear'}
          <button class="go" type="button" onclick={() => go('gear')}>View Gear →</button>
        {/if}
      </div>

      {#if t.linked.length}
        <section class="linked">
          <h3>{t.name} is the last one needed for {t.next}</h3>
          {#each t.linked as set}
            <button type="button" class="mx-link" onclick={() => show(set.id)}>
              <span class="mx-copy"><b>{trophyName(set)}</b><strong>{masteryBonusText(set.bonus,set.step)}</strong></span>
              <Icon name="chevron" size={16}/>
            </button>
          {/each}
        </section>
      {/if}

      {#if t.members.length}
        <h3>{t.done ? 'Every monster at Gold' : 'Reach ' + t.next + ' on every monster'}</h3>
        {#each [...t.members].sort((a,b) => a.tier - b.tier) as m (m.id)}
          <button type="button" class="member mx-link" disabled={!m.visible} onclick={() => show(m.id)}>
            <Emblem t={m} size={40}/>
            {#if m.visible}
              <span class="mx-copy">{m.name}</span>
              {#if m.tier <= t.tier && !t.done}
                <strong>{remaining(m)}</strong>
              {:else}
                <b style:color={metal[m.tier]}>✓ {m.current}</b>
              {/if}
              <Icon name="chevron" size={14}/>
            {:else}
              <span class="mx-copy">Undiscovered</span>
            {/if}
          </button>
        {/each}
      {/if}

      <h3>Tier rewards</h3>
      <div class="tiers">
        <div class="legend"><span>Tier</span><span>{t.members.length ? 'All monsters' : t.def.unit}</span><span>Total bonus</span></div>
        {#each t.def.thresholds as threshold,i}
          <div class="level-line" class:next={i === t.tier}>
            <b style:color={metal[i+1]}><span>{i < t.tier ? '✓' : i === t.tier ? '→' : ''}</span>{TIER_NAMES[i]}</b>
            <span>{t.members.length ? TIER_NAMES[i] : numberText(threshold)}</span>
            <strong>{reward(t,i+1)}</strong>
          </div>
        {/each}
      </div>
      <p class="mx-note">Each tier adds {reward(t)} for all heroes. Bonuses apply automatically.</p>
    {:else if line}
      <Sources {line} {totals} {target} {show}/>
    {:else}
      <h2>Permanent bonuses</h2>
      <p class="mx-note">Trophies benefit every hero. Tap a source to see its next tier.</p>
      {#each totals.rows as bonus}
        <h3>{totalText(bonus)} {bonus.name}</h3>
        {#each bonus.sources as row}
          <button class="member mx-link" type="button" onclick={() => show(row.id)}>
            <Emblem t={row} size={38}/>
            <span class="mx-copy">{row.name}<small style:color={metal[row.tier]}>{row.current}</small></span>
            <strong>{contribution(row)}</strong>
            <Icon name="chevron" size={16}/>
          </button>
        {/each}
      {:else}
        {#if book.pending[0]}
          {@const first = book.pending[0]}
          <h3>First reward</h3>
          <button class="member mx-link" type="button" onclick={() => show(first.id)}>
            <Emblem t={first}/><span class="mx-copy">{first.name}<small>{progress(first)}</small></span>
            <strong>{reward(first)}</strong><Icon name="chevron" size={16}/>
          </button>
        {/if}
      {/each}
    {/if}
  </div>
</dialog>

<style>
  dialog { margin: auto auto 0; width:min(460px,100%); max-width:none; max-height:calc(96dvh - var(--safe-t)); border:0; border-top:1px solid var(--rim); border-radius:17px 17px 0 0; color:var(--ink); background:var(--sheet); padding:0 0 calc(17px + var(--safe-b)); overscroll-behavior:contain; }
  dialog::backdrop { background:#020617bd; }
  header { position:sticky; top:0; z-index:1; padding-inline:var(--gutter-l) max(6px,env(safe-area-inset-right)); background:#192747; border-bottom:1px solid var(--line); margin-bottom:11px; color:var(--gold); }
  .close { width:44px; font-size:26px; font-weight:400; color:var(--ink); }
  h2 { font-size:29px; }
  h3 { font:750 15px/1.3 var(--f-ui); margin:18px 0 7px; color:var(--gold); letter-spacing:0; }
  strong { color:var(--teal); }
  .intro { gap:13px; }
  .intro b { flex-shrink:0; }
  .numbers { margin:11px 0 8px; font-size:13px; color:var(--pale); }
  .numbers b { color:var(--ink); text-align:right; }
  .actions { margin:16px 0 0; flex-wrap:wrap; }
  .actions:empty { display:none; }
  .actions button { flex:1; min-width:110px; border-radius:7px; min-height:48px; }
  .actions button:nth-child(3) { flex-basis:100%; }
  .pin { border:1px solid #e8c175a6; color:var(--gold); background:#ffdf8d0b; }
  .pin[aria-pressed=true] { color:var(--on-accent); background:var(--action); }
  .actions .go { flex:1.55; background:#253858; border:1px solid #546788; }
  .go span { display:grid; }
  .go small { color:var(--pale); font-size:11px; }
  .linked { margin-top:14px; padding:10px 12px 4px; background:#ffda9009; border:1px solid var(--rim); border-radius:8px; }
  .linked h3 { margin:0 0 4px; }
  .linked button { border-top:1px solid var(--line); padding-block:6px; font-size:13px; }
  .linked .mx-copy { display:flex; flex-wrap:wrap; justify-content:space-between; }
  .member { min-height:49px; padding:4px 0; border-top:1px solid var(--line); gap:8px; }
  .member:disabled { color:var(--muted); }
  .member .mx-copy { gap:1px; }
  .member strong { font-size:13px; }
  .tiers { border:1px solid var(--line); border-radius:8px; background:#0b152d; overflow:hidden; }
  .level-line,.legend { display:grid; grid-template-columns:25% 27% 1fr; gap:3px; align-items:center; padding:9px 10px; text-align:center; font-size:13px; }
  .level-line { border-top:1px solid var(--line); }
  .legend { color:var(--pale); font-size:12px; text-transform:capitalize; }
  .tiers div > :first-child { text-align:left; }
  .tiers div > :last-child { text-align:right; }
  .level-line b span { display:inline-block; width:15px; }
  .level-line.next { background:#2a3952; box-shadow:inset 3px 0 var(--gold); }
  .level-line:not(.next) strong { color:inherit; font-weight:600; }
  p { margin-top:10px; }
  @container(max-width:355px) {
    h2 { font-size:24px; }
    .level-line,.legend { padding-inline:7px; font-size:12px; }
    .numbers,.member strong { font-size:12px; }
    .linked .mx-copy { display:grid; }
    .linked strong { font-size:12px; }
  }
</style>
