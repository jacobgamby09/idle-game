<script lang="ts">
  // Overview: kun heltenes kort, ét pr. helt (version 80). "Next boss" stod øverst til version 79:
  // bosserne bor nu på ruten i Zones, og menuen viser, når en boss er klar.
  import BountyStrip from '../bounty/BountyStrip.svelte';
  import { game } from '../game.svelte';
  import HeroCard from './HeroCard.svelte';
</script>

<div class="view-in">
  <BountyStrip screen="battle" />
  {#each game.heroes as h, i (h.id)}
    <HeroCard index={i} />
  {/each}
</div>
