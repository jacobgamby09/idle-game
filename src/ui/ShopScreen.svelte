<script lang="ts">
  // Gold Shop 2.0 (20-mobs runs, 1. dec. 2026): fire sektioner (Battle, Dungeons & Loot, Mining og Account). Unlocks og Treasure er sat på pause
  // sammen med Elites, Golden Mobs og kister, og Mining har sine egne fire upgrades i stedet for kopier af Ore-opgraderingerne.
  // Gold-shoppen: Gold køber upgrades, der gælder alle helte. Øverst står Unlocks: engangskøb, der kan ses i banen (Elites og Golden Mobs).
  // Derunder en sektion pr. system (Core Loop 2.0, 1. dec. 2026): Battle, Dungeons & Loot, Treasure, Mining og Account. En sektion viser sig,
  // når dens system er låst op. Mining-sektionen er de Mining-opgraderinger, der koster Gold (resten koster Ore og står på skærmen Mining).
  import {
    MINE_UPS, RUNS, SHOP, buyMineUp, buyShop, canBuyMineUp, canBuyShop, fmt, mineUpCost, mineUpMaxed, shopCost, shopMaxed, shopMiningOpen, shopSectionOpen, shopShown,
    type MineUpDef, type RareKind, type ShopDef, type ShopId,
  } from '../core/index';
  import BountyStrip from './bounty/BountyStrip.svelte';
  import Icon, { type IconName } from './Icon.svelte';
  import { game, save } from './game.svelte';
  import { MINE_UP_DESC, mineUpValue, shopValue } from './labels';
  import { pulse } from './pulse';
  import SpriteIcon from './SpriteIcon.svelte';
  import { toast } from './toasts.svelte';

  const ICON: Partial<Record<ShopId, IconName>> = {
    stride: 'boot', recovery: 'heart', rest: 'flame', bounty: 'coin', sharpen: 'sword', toughen: 'chest', slayer: 'skull', fortify: 'shield', keen: 'apower',
    keysmith: 'key', lucky: 'amulet', polish: 'relic', scout: 'map', haul: 'coin', tracker: 'mount', shardhunter: 'keystone', stash: 'crate', offline: 'clock', study: 'book',
    quickness: 'aflurry', pierce: 'aexecute', focus: 'ability', vanguard: 'askin', spoils: 'star', greed: 'scroll', scavenger: 'aplunder', ddrop: 'double',
    mstride: 'boot', craft: 'anvil', radar: 'gem', cart: 'pick', tempo: 'trophy', fasttrack: 'arush',
  };
  /** Et engangskøb viser mobben, den første helt står på, i den udgave, købet åbner. */
  const RARE: Partial<Record<ShopId, RareKind>> = { elites: 'elite', goldens: 'golden' };
  const SECTIONS: { id: ShopDef['section'] | 'mining'; title: string }[] = [
    { id: 'unlocks', title: 'Unlocks' },
    { id: 'battle', title: 'Battle' },
    { id: 'dungeons', title: 'Dungeons & Loot' },
    { id: 'treasure', title: 'Treasure' },
    { id: 'mining', title: 'Mining' },
    { id: 'account', title: 'Account' },
  ];
  const mob = $derived(game.heroes[0]!.target);
  const goldUps = MINE_UPS.filter(u => u.pay === 'gold');
  const shown = (id: ShopDef['section'] | 'mining'): boolean =>
    (id === 'mining' && !RUNS.on ? shopMiningOpen(game) : shopSectionOpen(game, id) && SHOP.some(d => d.section === id && shopShown(game, d.id)));

  const flash = (card: HTMLElement | null) =>
    pulse(card, 'buy', [{ transform: 'scale(1.025)', borderColor: 'var(--gold)' }, { transform: 'scale(1)' }], { duration: 260, easing: 'ease-out' });
  function buy(d: ShopDef, card: HTMLElement | null) {
    if (!buyShop(game, d.id)) return;
    save();
    if (d.section === 'unlocks') toast(`<b>${d.name}</b> unlocked`, 4000);
    flash(card);
  }
  function buyMine(d: MineUpDef, card: HTMLElement | null) {
    if (!buyMineUp(game, d.id)) return;
    save();
    flash(card);
  }
</script>

<div class="view-in">
  <div class="shead"><h1>Shop</h1></div>
  <BountyStrip screen="shop" />

  <!-- En sektion viser sig først, når dens system er låst op. -->
  {#each SECTIONS.filter(x => shown(x.id)) as sec (sec.id)}
    <div class="sec"><h2>{sec.title}</h2></div>
    {#if sec.id === 'mining' && !RUNS.on}
      {#each goldUps as d (d.id)}
        {@const n = game.mine.up[d.id] ?? 0}
        {@const maxed = mineUpMaxed(game, d.id)}
        {@const can = canBuyMineUp(game, d.id)}
        {@const cost = mineUpCost(game, d.id).amount}
        <section class="card up" class:can class:maxed>
          <span class="ic"><Icon name="pick" size={22} /></span>
          <div class="body">
            <div class="top"><b>{d.name}</b><span class="lv">{n}/{d.max}</span></div>
            <span class="desc">{MINE_UP_DESC[d.stat]}</span>
            <span class="val">{mineUpValue(d, n)}{#if !maxed}<span class="arrow">→</span><em>{mineUpValue(d, n + 1)}</em>{/if}</span>
          </div>
          {#if maxed}
            <span class="max">MAX</span>
          {:else}
            <button type="button" class="btn sm buy" class:primary={can} disabled={!can} aria-label="Buy {d.name} level {n + 1} for {fmt(cost)} Gold"
              onclick={e => buyMine(d, (e.currentTarget as HTMLElement).closest('.up') as HTMLElement | null)}>
              <Icon name="coin" size={14} />{fmt(cost)}
            </button>
          {/if}
        </section>
      {/each}
    {:else}
    {#each SHOP.filter(d => d.section === sec.id && shopShown(game, d.id)) as d (d.id)}
      {@const n = game.shop[d.id]}
      {@const maxed = shopMaxed(game, d.id)}
      {@const can = canBuyShop(game, d.id)}
      {@const once = d.section === 'unlocks'}
      <section class="card up" class:can class:maxed class:once>
        <span class="ic">
          {#if RARE[d.id]}<SpriteIcon id={mob} rare={RARE[d.id]} />{:else}<Icon name={ICON[d.id] ?? 'coin'} size={22} />{/if}
        </span>
        <div class="body">
          <div class="top"><b>{d.name}</b>{#if !once}<span class="lv">{n}/{d.max}</span>{/if}</div>
          <span class="desc">{d.desc}</span>
          <span class="val">
            {#if once}
              <em>{shopValue(d.id, 1)}</em>
            {:else}
              {shopValue(d.id, n)}
              {#if !maxed}<span class="arrow">→</span><em>{shopValue(d.id, n + 1)}</em>{/if}
            {/if}
          </span>
        </div>
        {#if maxed}
          <span class="max">{once ? 'ON' : 'MAX'}</span>
        {:else}
          <button type="button" class="btn sm buy" class:primary={can} disabled={!can}
            aria-label={once ? `Unlock ${d.name} for ${fmt(shopCost(game, d.id))} Gold` : `Buy ${d.name} level ${n + 1} for ${fmt(shopCost(game, d.id))} Gold`}
            onclick={e => buy(d, (e.currentTarget as HTMLElement).closest('.up') as HTMLElement | null)}>
            <Icon name="coin" size={14} />{fmt(shopCost(game, d.id))}
          </button>
        {/if}
      </section>
    {/each}
    {/if}
  {/each}

  <p class="sub">The shop resets on Prestige.</p>
</div>

<style>
  .sec { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; border-bottom: 1px solid var(--rule); padding-bottom: 6px; }
  .sec h2 { margin: 0; }
  .up { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; gap: 12px; align-items: center; padding: 10px 12px; border: 1px solid var(--rule); }
  .up.can { border: 1.5px solid var(--gold); }
  .ic { width: 42px; height: 42px; display: grid; place-items: center; border-radius: 10px; background: var(--bg); border: 1px solid var(--rule); color: var(--muted); }
  .can .ic { color: var(--gold); }
  .maxed .ic { color: var(--hero); }
  .body { display: flex; flex-direction: column; gap: 1px; min-width: 0; }
  .top { display: flex; align-items: baseline; gap: 8px; }
  .top b { font: 700 13px var(--f-mono); }
  .lv { font: 600 10px var(--f-mono); color: var(--muted); font-variant-numeric: tabular-nums; }
  .desc { font-size: 12px; color: var(--muted); }
  .val { font: 600 12px var(--f-mono); font-variant-numeric: tabular-nums; }
  .arrow { color: var(--muted); margin: 0 5px; }
  .val em { font-style: normal; color: var(--hero); }
  .buy { display: inline-flex; align-items: center; gap: 5px; min-width: 76px; justify-content: center; font: 700 12px var(--f-mono); font-variant-numeric: tabular-nums; }
  .buy:not(.primary) { border-color: var(--rule); color: var(--muted); opacity: 1; }
  .max { font: 700 10px var(--f-mono); letter-spacing: .1em; color: var(--hero); border: 1.5px solid currentColor; border-radius: 6px; padding: 3px 8px; }
</style>
