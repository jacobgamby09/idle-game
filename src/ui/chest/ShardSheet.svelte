<script lang="ts">
  // Arket for én Shard på Chest-skærmen, i samme stil som zonens ark: hvad den gør i den valgte raritys kiste, hvor den findes,
  // og én knap, der sætter den i (Equip) eller tager den ud (Unequip). Slot-vælgeren viser sig kun, når alle slots er fyldt.
  // Gear og Hero XP Shards følger én helt, som vælges her, når der er flere.
  import { RARITIES, SHARDS, chestHero, chestSlots, equipShard, mobDef, setChestHero, shardSlot, unequipShard, type ShardId } from '../../core/index';
  import { game, save, ui } from '../game.svelte';
  import { RARITY_COLOR, SHARD_DESC, shardSource, shardText } from '../labels';
  import { hdShardUrl } from '../art/hd';

  const id = $derived(ui.chest.shard as ShardId);
  const def = $derived(SHARDS.find(d => d.id === id)!);
  const sel = $derived(ui.chest.sel);
  const rar = $derived(RARITIES[sel]!);
  const n = $derived(game.chests.shards[id]);
  const open = $derived(chestSlots(game));
  const load = $derived(game.chests.load[sel]!.slice(0, open));
  const at = $derived(shardSlot(game, sel, id));
  const full = $derived(load.every(x => !!x));
  /** Gear og Hero XP følger en helt. */
  const follows = $derived(id === 'gear' || id === 'hero');
  const hero = $derived(chestHero(game));
  const article = $derived(/^[AEIOU]/.test(rar.name) ? 'an' : 'a');

  const close = () => { ui.chest.shard = null; };
  function main() {
    if (at >= 0) unequipShard(game, sel, id); else equipShard(game, sel, id);
    save();
    close();
  }
  function replace(slot: number) {
    equipShard(game, sel, id, slot);
    save();
    close();
  }
  function follow(heroId: string) {
    if (setChestHero(game, heroId)) save();
  }

  let first: HTMLElement | undefined = $state();
  $effect(() => { first?.focus(); });
</script>

<svelte:window onkeydown={e => { if (e.key === 'Escape') close(); }} />

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div class="scrim" onclick={e => { if (e.target === e.currentTarget) close(); }}>
  <div class="sheet" role="dialog" aria-modal="true" aria-labelledby="shard-title">
    <span class="grip" aria-hidden="true"></span>
    <header>
      <span class="ico"><img class="hd-shard-big" src={hdShardUrl(id)} alt="" /></span>
      <div class="idn">
        <b id="shard-title">{def.name} Shard</b>
        <span class:zero={!n}>×{n} in stock</span>
      </div>
      <button type="button" class="btn sm" bind:this={first} onclick={close}>Close</button>
    </header>

    <p class="desc">{SHARD_DESC[id]}</p>

    <div class="vals">
      <div class="box"><small style:color={RARITY_COLOR[sel]}>In {article} {rar.name} chest</small><b>{shardText(game, id, sel)}</b></div>
      <div class="box"><small>Found</small><span>{shardSource(id)}</span></div>
    </div>

    {#if follows && game.heroes.length > 1}
      <div class="lab">{id === 'gear' ? 'Gear from' : 'XP goes to'}</div>
      <div class="seg" role="group" aria-label="Choose the hero this Shard follows">
        {#each game.heroes as h (h.id)}
          <button type="button" aria-pressed={hero.id === h.id} onclick={() => follow(h.id)}>{h.name} · {id === 'gear' ? mobDef(h.target).name : `Lv ${h.level}`}</button>
        {/each}
      </div>
    {/if}

    <div class="lab" style:color={RARITY_COLOR[sel]}>{rar.name} slots{at >= 0 ? ` · in slot ${at + 1}` : full ? ' · full' : ''}</div>
    {#if at >= 0}
      <button type="button" class="btn block big" onclick={main}>Unequip</button>
    {:else if !full}
      <button type="button" class="btn primary block big" onclick={main}>Equip</button>
    {:else}
      <!-- Alle slots er fyldt: så vælger man, hvilken Shard den nye afløser. -->
      <div class="chips">
        {#each load as cur, i (i)}
          {@const name = SHARDS.find(d => d.id === cur)!.name}
          <button type="button" class="pick" aria-label="Put this Shard in slot {i + 1}, replacing {name}" onclick={() => replace(i)}><i>Replace</i>{name}</button>
        {/each}
      </div>
    {/if}
  </div>
</div>

<style>
  .scrim { position: absolute; inset: 0; padding-top: var(--safe-t); z-index: 35; display: flex; align-items: flex-end; background: var(--scrim); animation: fade .16s ease-out; }
  .sheet { width: 100%; max-height: 88%; overflow-y: auto; display: flex; flex-direction: column; gap: 12px; padding: 8px var(--gutter-r) calc(16px + var(--safe-b)) var(--gutter-l); background: var(--sheet); border-top: 1px solid var(--rim); box-shadow: 0 -6px 24px #04081b66; border-radius: 18px 18px 0 0; animation: rise .22s cubic-bezier(.2, .9, .3, 1); }
  @keyframes fade { from { opacity: 0; } }
  @keyframes rise { from { transform: translateY(60%); } }
  @media (prefers-reduced-motion: reduce) { .scrim, .sheet { animation: none; } }
  .grip { align-self: center; width: 40px; height: 4px; border-radius: 2px; background: var(--rule); flex: none; }
  header { display: flex; gap: 12px; align-items: center; }
  .ico { flex: none; width: 62px; height: 74px; border: 2px solid #544a7e; border-radius: 12px; background: var(--bg); display: grid; place-items: center; }
  .hd-shard-big { width: 46px; height: 52px; object-fit: contain; image-rendering: pixelated; }
  .idn { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 4px; }
  .idn b { font: 700 18px var(--f-mono); }
  .idn span { font: 600 12px var(--f-mono); color: var(--muted); font-variant-numeric: tabular-nums; }
  .idn span.zero { color: var(--enemy); }
  header .btn { align-self: flex-start; }
  .desc { margin: 0; font-size: 14px; text-wrap: pretty; }
  .vals { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
  .box { min-width: 0; background: var(--bg); border: 1px solid var(--rule); border-radius: 10px; padding: 8px 10px; display: flex; flex-direction: column; gap: 3px; }
  .box small, .lab { font: 700 9px var(--f-mono); letter-spacing: .12em; text-transform: uppercase; color: var(--muted); }
  .box b { font: 700 13px var(--f-mono); font-variant-numeric: tabular-nums; }
  .box span { font: 600 12px var(--f-mono); }
  .btn.big { height: 48px; font: 700 14px var(--f-mono); border-radius: 12px; }
  .chips { display: flex; gap: 6px; flex-wrap: wrap; }
  .pick { font: 600 11px var(--f-mono); padding: 9px 10px; border-radius: 8px; border: 1px solid var(--rule); background: none; color: var(--ink); cursor: pointer; }
  .pick i { font-style: normal; color: var(--muted); margin-right: 5px; }
</style>
