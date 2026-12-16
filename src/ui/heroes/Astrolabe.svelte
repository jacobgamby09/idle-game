<script lang="ts">
  const angles = [0,45,90,135,180,225,270,315];
</script>

<svg viewBox="-100 -100 200 200" fill="none" stroke="currentColor" aria-hidden="true">
  <circle r="82" opacity=".8" />
  <circle r="76" stroke-dasharray="1 5" pathLength="360" stroke-width="3" opacity=".78" />
  <circle r="69" opacity=".55" />
  {#each angles as angle}
    <g transform="rotate({angle})">
      <path d="M0-94 3-85 10-82 3-79 0-69-3-79-10-82-3-85Z" fill="#141d35" stroke-width="1.25" />
      <path d="M0-89 2-82 0-75-2-82Z" fill="currentColor" stroke="none"/>
      <circle cx="31.38" cy="-75.76" r="2" fill="currentColor" stroke="none"/>
    </g>
  {/each}
</svg>

<style>
  svg { position:absolute; inset:0; width:100%; height:100%; color:var(--gold); pointer-events:none; }
</style>
