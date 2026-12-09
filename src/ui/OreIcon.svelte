<script lang="ts">
  // En Ore som lille ikon (Batch 7A, version 94): kobberklumpen, jernklumpen og Deepstone-krystallen.
  // Bruges overalt, hvor Ore står som materiale, beholdning eller pris. Årerne i selve minen har deres egne billeder (veinLook i art/hd.ts).
  // `ore` er Orens indeks (0 er Copper, som i ORES og game.mine.ores). Billederne er 64 px og vises i en kvadratisk boks på `size` px.
  import { hdOreUrl } from './art/hd';
  let { ore, size = 16 }: { ore: number; size?: number } = $props();
</script>

<img class="ore-ic" src={hdOreUrl(ore)} width={size} height={size} alt="" aria-hidden="true" />

<style>
  .ore-ic { display: inline-block; flex: none; object-fit: contain; image-rendering: pixelated; vertical-align: middle; }
</style>
