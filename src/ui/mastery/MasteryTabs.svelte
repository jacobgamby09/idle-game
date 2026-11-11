<script lang="ts">
  // De to dele af Mastery: listen med fremskridt og brættet med trofæer.
  import { go, ui } from '../game.svelte';
</script>

<div class="seg" role="group" aria-label="Mastery">
  <button type="button" aria-pressed={ui.screen === 'mastery'} onclick={() => go('mastery')}>Progress</button>
  <button type="button" aria-pressed={ui.screen === 'trophies'} onclick={() => go('trophies')}>Trophy board</button>
</div>
