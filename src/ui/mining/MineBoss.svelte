<script lang="ts">
  import { MINE, challengeMineBoss, fmt } from '../../core/index';
  import { game, save } from '../game.svelte';
  import { hdEnemyUrl } from '../art/hd';
  import { enemyTags } from '../labels';
  import { toast } from '../toasts.svelte';
  import Icon from '../Icon.svelte';
  import type { Floor } from './workshop';

  let { floor, compact = false }: { floor: Floor; compact?: boolean } = $props();
  const d = $derived(floor.d);
  const target = $derived(floor.status === 'veins');
  const done = $derived(floor.status === 'defeated');
  const fighter = $derived(floor.fighter);
  function challenge() {
    const h = floor.best;
    if (h && challengeMineBoss(game,h,d.depth)) {
      save();
      toast('<b>' + h.name + '</b> challenges ' + d.boss.name);
    }
  }
</script>

<div class="boss" class:compact class:done>
  <div class="wm-row">
    <img alt="" src={hdEnemyUrl(d.boss.id)}/>
    <div class="body">
      <div class="wm-split">
        <b>{d.boss.name}</b>
        {#if done}<strong>✓ Defeated</strong>{:else if !compact}<span class="wm-label">Boss</span>{/if}
      </div>
      {#if !done}
        <small>Barricade ×{MINE.wall.veins}{#each enemyTags(d.boss) as tag} · {tag.text}{/each}</small>
      {/if}
      {#if target}
        <div class="req wm-split"><span>Veins mined</span><b>{fmt(floor.count)} / {fmt(d.veins)}</b></div>
        <div class="wm-meter"><i style:width={floor.count / d.veins * 100 + '%'}></i></div>
      {/if}
    </div>
  </div>
  {#if fighter}
    {@const e = fighter.fight.enemy}
    {@const wall = fighter.fight.wall ?? 0}
    <div class="combat">
      <div class="wm-split"><span>{fighter.name} · {wall ? 'Barricade ' + (MINE.wall.veins - wall + 1) + '/' + MINE.wall.veins : 'Boss'}</span>
        {#if e}<b>{fmt(Math.max(0, Math.ceil(e.hp)))} / {fmt(e.maxHp)} HP</b>{/if}
      </div>
      <div class="wm-meter"><i style:width={(e ? Math.max(0,e.hp / e.maxHp) : 0) * 100 + '%'}></i></div>
    </div>
  {:else if !done && !target}
    <button class="wm-go" type="button" disabled={!floor.best} onclick={challenge}>
      <Icon name="battle" size={17}/>{floor.best ? 'Challenge with ' + floor.best.name : 'No hero available'}
      <small>{fmt(d.veins)}/{fmt(d.veins)}</small>
    </button>
  {/if}
</div>

<style>
  .boss { padding: 9px 12px 13px; border-top: 1px solid var(--hair); background: radial-gradient(ellipse at 10% 30%, #40284199,transparent 58%),linear-gradient(100deg,#181d36,#101a30); }
  .boss.compact { background: transparent; padding: 7px 12px 11px; }
  .boss.done { padding-block: 4px; }
  .body { flex: 1; }
  img { width: 57px; height: 56px; filter: drop-shadow(0 3px 3px #060e22); }
  .compact img { width: 43px; height: 46px; }
  .done img { width: 34px; height: 35px; }
  .wm-row { gap: 11px; }
  .wm-label { color: #ffa799; font-size: 10px; }
  .req,.combat,small,strong { font-size: 12px; color: var(--mist); }
  .combat,.req { margin-top: 5px; }
  .req b { color: var(--metal); }
  .wm-meter { margin-top: 5px; }
  .combat { --metal: #ff9580; }
  strong { color: var(--teal); }
  button { width: 100%; margin-top: 6px; font-size: 14px; }
  button small { font-size: 11px; color: inherit; margin-left: 4px; padding-left: 10px; border-left: 1px solid #573a2955; }
  @container(max-width:355px) { .wm-row { gap: 7px; } .boss:not(.done) img { width: 40px; } .body { font-size: 13px; } .wm-label { letter-spacing: .5px; } button { font-size: 13px; padding-inline: 5px; } }
</style>
