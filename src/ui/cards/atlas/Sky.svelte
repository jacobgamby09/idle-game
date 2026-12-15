<script lang="ts">
  // Den graverede himmelring er tegnet i CSS-pixels, så stregerne forbliver skarpe rundt om spillets pixelgrafik.
  const stars = Array.from({length: 50}, (_, i) => ({
    x: (i * 73 + 19) % 372 + 8, y: (i * 67 + i * i * 19) % 190 + 6, r: i % 5 === 0 ? 1.3 : .8,
  }));
</script>

<svg viewBox="0 0 388 204" aria-hidden="true" fill="none" stroke="currentColor">
  <g stroke="none" fill="#ffefc2">
    {#each stars as star,i}
      <circle cx={star.x} cy={star.y} r={star.r} opacity={i % 3 ? .55 : 1}/>
    {/each}
  </g>
  <g transform="translate(194 102)">
    <circle r="92" stroke-width=".8" opacity=".8"/>
    <circle r="89" stroke-width=".6" opacity=".52"/>
    <circle r="80" stroke-dasharray="1 3" opacity=".6"/>
    <ellipse rx="159" ry="36" transform="rotate(-12)" opacity=".55" stroke-width=".75"/>
    <ellipse rx="159" ry="36" transform="rotate(12)" opacity=".35" stroke-width=".75"/>
    {#each Array(60) as _,i}
      <path d={i % 5 ? 'M0 -88v3' : 'M0 -88v7'} transform="rotate({i*6})" stroke-width=".9" opacity=".7"/>
    {/each}
    {#each Array(8) as _,i}
      <g transform="rotate({i*45})">
        <path d="M0 -97 4 -92 0 -87 -4 -92Z" fill="#151d3c" stroke-width="1.2"/>
        <path d="M0 -102 1.8 -94 9 -92 1.8 -90 0 -82 -1.8 -90 -9 -92 -1.8 -94Z" fill="#ffefbd" stroke="none"/>
      </g>
    {/each}
  </g>
</svg>

<style>
  svg { position: absolute; width: 100%; height: 98%; top: 1%; left: 0; color: var(--gold); pointer-events: none; filter: drop-shadow(0 0 4px #ffcf7e6b); }
</style>
