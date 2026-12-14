<script lang="ts">
  import { atlasNode, conquered, nodeMax, nodeOpen, nodeRank, type AtlasNode } from '../../core/index';
  import { nodeIcon, nodeIconFit } from '../atlas/art';
  import { game, go, ui } from '../game.svelte';
  import { ringBosses } from '../goal';
  import { pathToNode, trackedNode } from '../tracking.svelte';
  import Icon from '../Icon.svelte';

  let { compact }: { compact: boolean } = $props();
  const goal = $derived(trackedNode());
  const picture = $derived(goal ?? atlasNode('warden'));

  function describe(n: AtlasNode): string {
    if (conquered(game, n.id)) {
      return n.talent ? `Talent · ${nodeRank(game, n.id)}/${nodeMax(n)}` : `Ring ${n.band} · Conquered`;
    }
    if (nodeOpen(game, n.id)) {
      return n.size === 'landmark' ? 'Challenge available' : 'Ready to explore';
    }
    if (n.boss) return n.band === ringBosses.at(-1)?.band ? 'Guarding World 1' : `Unlock Ring ${n.band + 1}`;
    const steps = pathToNode(n.id).filter(id => !conquered(game, id)).length - 1;
    return `Ring ${n.band} · ${steps} ${steps === 1 ? 'step' : 'steps'} to reach`;
  }

  function openGoal() {
    go('atlas');
    ui.atlasNode = goal?.id ?? null;
  }
</script>

<button type="button" class="goal" class:compact onclick={openGoal}>
  <span class="art">
    <img alt="" src={nodeIcon(picture)} class:boss={!!picture.boss} class:tile={nodeIconFit(picture) === 1} />
  </span>
  <span class="label"><i class="north-star"></i>{goal ? 'Tracked goal' : 'Atlas complete'}</span>
  <strong>{goal?.name ?? 'World 1'}</strong>
  <span class="detail">{goal ? describe(goal) : 'All nodes conquered'}</span>
  {#if compact}
    <span class="goto"><Icon name="chevron" size={19} /></span>
  {:else}
    <span class="cta">View on Atlas <Icon name="arrow" size={15} /></span>
  {/if}
</button>

<style>
  .goal {
    position: relative; isolation: isolate; overflow: hidden; cursor: pointer; text-align: left;
    display: flex; flex-direction: column; align-items: flex-start; flex: none;
    min-height: 143px; margin: var(--goal-inset, 5px) var(--gutter-r) 0 var(--gutter-l); padding: 15px 17px;
    background: linear-gradient(115deg,#263253 0%,#161d3a 49%,#37233b 100%);
    border: 0; border-radius: 7px; box-shadow: inset 0 0 0 1px var(--rim);
  }
  .goal::before {
    content: ''; position: absolute; inset: 5px; z-index: 1; pointer-events: none; opacity: .8;
    --line: linear-gradient(#fae0a1,#fae0a1);
    background: var(--line) left top/13px 1px, var(--line) left top/1px 13px,
      var(--line) right top/13px 1px, var(--line) right top/1px 13px,
      var(--line) left bottom/13px 1px, var(--line) left bottom/1px 13px,
      var(--line) right bottom/13px 1px, var(--line) right bottom/1px 13px;
    background-repeat: no-repeat;
  }
  .art { position: absolute; inset: 1px; overflow: hidden; z-index: -1; border-radius: 6px; background: url(../art/assets/backgrounds/astrolabe.webp) 79% 56% / cover no-repeat; }
  .art img { position: absolute; object-fit: contain; width: 25%; height: 66%; top: 21%; right: 8.5%; filter: drop-shadow(0 3px 4px #0b0a1bcc); }
  .art .boss { width: 39%; height: 105%; top: auto; right: 2%; bottom: -13%; image-rendering: pixelated; }
  .art .tile { height: auto; aspect-ratio: 1; border-radius: 50%; }
  .art::after { content: ''; position: absolute; inset: 0; background: linear-gradient(0deg,#10152abd,transparent 19%), linear-gradient(90deg,#151f3e 0%,#131c36a0 39%,transparent 76%); }
  .label { display: flex; align-items: center; gap: 7px; font: 700 11px/1.2 var(--f-ui); text-transform: uppercase; letter-spacing: 1.65px; color: var(--gold); }
  strong { margin: 5px 0 3px; font: 600 clamp(21px,6.6vw,27px)/1 var(--f-title); letter-spacing: -.3px; color: #fff5da; max-width: 68%; text-wrap: balance; }
  .detail { font-size: 13px; color: #cbd5ed; margin-bottom: 8px; }
  .cta { margin-top: auto; display: flex; min-height: 32px; align-items: center; justify-content: center; gap: 9px; background: var(--action); box-shadow: inset 0 1px #fff3cc,0 1px 0 #916138; color: var(--on-accent); padding: 0 14px; border-radius: 5px; font-weight: 800; font-size: 12px; }
  .compact { min-height: 85px; justify-content: center; margin-top: 12px; padding: 11px 32px 11px 33%; }
  .compact .art { transform: scaleX(-1); }
  .compact .art img { height: 76%; width: 22%; top: 12%; right: 10%; transform: scaleX(-1); }
  .compact .art .boss { top: 3%; height: 96%; width: 26%; right: 8%; }
  .compact strong { margin: 2px 0; font-size: 21px; max-width: 100%; }
  .compact .detail { font-size: 12px; margin: 0; }
  .compact .label { letter-spacing: 1.2px; }
  .goto { display: grid; position: absolute; right: 12px; color: var(--gold); }
</style>
