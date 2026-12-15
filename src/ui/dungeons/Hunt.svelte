<script lang="ts">
  import { ZDUNGEONS, zdCollected, zdOpen, zdRing, zdUniques, zdWait, zdWins, type ZdId } from '../../core/index';
  import { DELVE_VISUALS, hdBgUrl, hdEnemyUrl, hdIconUrl } from '../art/hd';
  import { game, ui } from '../game.svelte';
  import { clock } from '../labels';
  import Icon from '../Icon.svelte';
  import { destinations, pct, trophies, worlds } from './dungeons';

  let { select }: { select: (id: ZdId) => void } = $props();
  const total = ZDUNGEONS.reduce((n,x) => n + zdUniques(x.id),0);
  const found = $derived(ZDUNGEONS.reduce((n,x) => n + zdCollected(game,x.id),0));
  const missing = $derived(ui.missingDrops);
  const art = (id: ZdId) => 'url("' + hdBgUrl(DELVE_VISUALS[id].bg) + '")';
</script>

<div class="dg-in">
  <div class="summary dg-split">
    <strong class="dg-row"><i class="north-star"></i> Unique drops <b>{found}/{total}</b></strong>
    <button type="button" aria-pressed={missing} onclick={() => ui.missingDrops = !missing}>{missing ? 'Show all' : 'Missing only'}</button>
  </div>
  <div class="banners">
    {#each destinations(game,missing) as x (x.id)}
      {@const open = zdOpen(game,x.id)}
      {@const wins = zdWins(game,x.id)}
      {@const count = zdCollected(game,x.id)}
      {@const max = zdUniques(x.id)}
      {@const wait = Math.ceil(zdWait(game,x.id))}
      {@const drops = trophies(game,x.id)}
      {@const wanted = drops.filter(t => !t.owned)}
      {@const auto = game.heroes.filter(h => h.auto === x.id)}
      <button class="banner" data-dungeon={x.id} type="button" class:locked={!open} class:missing style:--tint={worlds[x.id].tone} style:--art={art(x.id)}
        aria-label="{x.name}, {!open ? 'locked. View requirements' : missing ? wanted.map(t => t.name + ' ' + pct(t.chance)).join(', ') : count + ' of ' + max + ' drops found. View dungeon'}" onclick={() => select(x.id)}>
        <span class="dg-kicker">Ring {zdRing(x.id)}
          {#if !open}<span class="badge"><Icon name="lock" size={12}/>Locked</span>
          {:else if auto.length}<span class="badge auto">Auto · {auto.map(h => h.name).join(' + ')}</span>
          {:else}<span class="wins">{wins ? wins + (wins === 1 ? ' clear' : ' clears') : 'Uncleared'}</span>{/if}
        </span>
        <span class="name">{x.name}</span>
        {#if missing}
          <span class="targets">
            {#each wanted as t (t.icon)}
              <span><img src={hdIconUrl(t.icon)} alt=""/>{t.name}<b>{pct(t.chance)}</b></span>
            {/each}
          </span>
        {:else}
          <span class="details">
            {#if open}
              <span class="items">
                {#each drops as t (t.icon)}
                  <span class:lost={!t.owned} title={t.name}><img src={hdIconUrl(t.icon)} alt={t.name}/></span>
                {/each}
              </span>
              <b class:complete={count === max}>{count}/{max}</b>
              <span class="cost">
                {#if wait}<Icon name="clock" size={13}/>{clock(wait)}
                {:else if x.free}Free
                {:else}<Icon name="key" size={15}/>1{/if}
              </span>
            {:else}
              <span class="path">View requirements</span>
            {/if}
          </span>
        {/if}
        <img class="guard dg-pixel" src={hdEnemyUrl(DELVE_VISUALS[x.id].boss)} alt=""/>
        <span class="arrow"><Icon name="chevron" size={18}/></span>
      </button>
    {:else}
      <p class="empty">All unique drops found in unlocked dungeons.</p>
    {/each}
  </div>
</div>

<style>
  .summary { min-height: 51px; }
  .summary strong { font-weight: 600; color: var(--mist); font-size: 13px; }
  .summary button { color: var(--teal); font-size: 13px; }
  .summary i,.summary b { color: var(--gold); }
  .banners { display: grid; gap: 10px; padding-bottom: 12px; }
  .banner { display: flex; position: relative; flex-direction: column; isolation: isolate; overflow: hidden; align-items: flex-start; text-align: left; padding: 11px 14px; min-height: clamp(101px,14.4dvh,132px); border: 1px solid color-mix(in srgb,var(--tint) 42%,#161d36); border-radius: 9px; gap: 5px; background: var(--base); }
  .banner::before,.banner::after { content: ''; position: absolute; inset: 0; z-index: -2; }
  .banner::before { background: var(--art) 72% 54% / cover; }
  .banner::after { background: linear-gradient(90deg,#091126fa 0%,#0a132bea 29%,#0a12289c 53%,transparent 79%,#0a1329bb),linear-gradient(transparent 65%,#0b1429ad),radial-gradient(circle at 79% 49%,color-mix(in srgb,var(--tint) 50%,transparent),transparent 36%); }
  .guard { position: absolute; z-index: -1; height: 85%; width: 31%; right: 6%; bottom: 7%; filter: drop-shadow(0 3px 1px #050819) drop-shadow(0 0 7px color-mix(in srgb,var(--tint) 50%,transparent)); }
  .locked::before { filter: grayscale(1) brightness(.42); }
  .locked::after { opacity: .6; }
  .locked .guard { filter: brightness(.12) drop-shadow(0 0 3px #9caccea1); }
  .locked { border-color: var(--rule); }
  .locked .name,.locked .dg-kicker { color: var(--mist); }
  .dg-kicker { display: flex; align-items: center; gap: 9px; }
  .wins,.badge { display: inline-flex; gap: 4px; font-size: 11px; letter-spacing: 0; text-transform: none; font-weight: 600; color: var(--mist); align-items: center; }
  .wins::before,.badge::before { content: ''; height: 9px; border-left: 1px solid #7888a5; margin-right: 5px; }
  .auto { color: var(--teal); }
  .name { font: 600 clamp(24px,7cqw,30px)/1 var(--f-title); letter-spacing: -.5px; text-shadow: 0 2px 6px #030918; }
  .details,.items,.cost,.path { display: flex; align-items: center; gap: 7px; color: var(--mist); font-size: 12px; }
  .details { margin-top: 3px; }
  .items,.cost { gap: 4px; }
  .cost { border-left: 1px solid #aebfe360; padding-left: 8px; color: var(--gold); }
  .items span { width: clamp(23px,6.8cqw,29px); aspect-ratio: 1; background: #0e1c35; border: 1px solid var(--tint); border-radius: 5px; padding: 2px; }
  .items img { width: 100%; height: 100%; object-fit: contain; }
  .items .lost { border-color: #7a8aa8; border-style: dashed; }
  .lost img { filter: grayscale(1); opacity: .68; }
  .complete { color: var(--teal); }
  .arrow { position: absolute; right: 5px; color: var(--gold); filter: drop-shadow(0 1px 3px #000); }
  .targets { display: grid; width: min(65%,225px); gap: 5px; }
  .targets span { display: flex; align-items: center; gap: 6px; color: #e2eafa; font-size: clamp(11px,3.3cqw,14px); font-weight: 650; text-shadow: 0 1px 3px #010613; }
  .targets img { width: 23px; height: 23px; object-fit: contain; }
  .targets b { margin-left: auto; color: var(--gold); }
  .missing .guard { max-height: 104px; bottom: auto; }
  .empty { color: var(--mist); padding-block: 36px; text-align: center; }
  @container (max-width: 355px) {
    .banner { padding-inline: 10px; }
    .guard { height: 77%; }
    .details { gap: 5px; }
    .cost { padding-left: 5px; }
  }
  @media (max-height: 720px) { .banner { min-height: 90px; padding-block: 8px; gap: 4px; } .banners { gap: 7px; } }
</style>
