<script lang="ts">
  // Gold-shoppen: Gold køber upgrades, der gælder alle helte. En sektion pr. system; den første er Battle.
  import { SHOP, buyShop, canBuyShop, fmt, shopCost, shopMaxed, shopSectionOpen, type ShopDef, type ShopId } from '../core/index';
  import BountyStrip from './bounty/BountyStrip.svelte';
  import Icon, { type IconName } from './Icon.svelte';
  import { game, save } from './game.svelte';
  import { shopValue } from './labels';
  import { pulse } from './pulse';

  const ICON: Record<ShopId, IconName> = { stride: 'boot', recovery: 'heart', rest: 'flame', bounty: 'coin', sharpen: 'sword', toughen: 'chest', scout: 'map', haul: 'coin', tracker: 'mount' };
  const SECTIONS: { id: ShopDef['section']; title: string; sub: string }[] = [
    { id: 'battle', title: 'Battle', sub: 'Faster fights and stronger heroes' },
    { id: 'treasure', title: 'Treasure', sub: 'Chests and rare finds' },
  ];

  function buy(d: ShopDef, card: HTMLElement | null) {
    if (!buyShop(game, d.id)) return;
    save();
    pulse(card, 'buy', [{ transform: 'scale(1.025)', borderColor: 'var(--gold)' }, { transform: 'scale(1)' }], { duration: 260, easing: 'ease-out' });
  }
</script>

<div class="view-in">
  <div class="shead"><h1>Shop</h1><span class="sub">This Prestige</span></div>
  <BountyStrip screen="shop" />
  <p class="sub">Spend Gold on upgrades for all your heroes. Every level costs more than the last, so pick what helps you most right now.</p>

  <!-- En sektion viser sig først, når dens system er låst op. -->
  {#each SECTIONS.filter(x => shopSectionOpen(game, x.id)) as sec (sec.id)}
    <div class="sec"><h2>{sec.title}</h2><span class="sub">{sec.sub}</span></div>
    {#each SHOP.filter(d => d.section === sec.id) as d (d.id)}
      {@const n = game.shop[d.id]}
      {@const maxed = shopMaxed(game, d.id)}
      {@const can = canBuyShop(game, d.id)}
      <section class="card up" class:can class:maxed>
        <span class="ic"><Icon name={ICON[d.id]} size={22} /></span>
        <div class="body">
          <div class="top"><b>{d.name}</b><span class="lv">{n}/{d.max}</span></div>
          <span class="desc">{d.desc}</span>
          <span class="val">
            {shopValue(d.id, n)}
            {#if !maxed}<span class="arrow">→</span><em>{shopValue(d.id, n + 1)}</em>{/if}
          </span>
        </div>
        {#if maxed}
          <span class="max">MAX</span>
        {:else}
          <button type="button" class="btn sm buy" class:primary={can} disabled={!can}
            aria-label="Buy {d.name} level {n + 1} for {fmt(shopCost(game, d.id))} Gold"
            onclick={e => buy(d, (e.currentTarget as HTMLElement).closest('.up') as HTMLElement | null)}>
            <Icon name="coin" size={14} />{fmt(shopCost(game, d.id))}
          </button>
        {/if}
      </section>
    {/each}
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
