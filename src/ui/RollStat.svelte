<script lang="ts">
  // Et rullet tal som i et ARPG (version 91, Jacobs valg 6. dec. 2026): tallet står tydeligt i sin kvalitets farve (grå, blå, lilla, guld), og hele
  // intervallet står i en dæmpet parentes: "+5% Hero XP (3–10%)", og i en sætning lige efter tallet: "... with 34% (25–45%) of the attack bar filled."
  // Et roll på toppen af intervallet får et lille gyldent MAX efter intervallet. `was` er tallet før et bedre fund: "+5% → +8% Hero XP (3–10%)".
  // Den afløser "Roll 74%" og roll-bjælken (RollTag fra version 90). Den er ren tekst uden knap, så den kan stå inde i en knap.
  import { gradeColor, rollMax, type RollLine } from './labels';

  let { line, was = '', range = true }: { line: RollLine; was?: string; range?: boolean } = $props();
  const max = $derived(rollMax(line.q));
  /** Intervallet (og MAX) står lige efter tallet i en sætning, og ellers til sidst. */
  const early = $derived(line.inline || !range);
</script>

{#snippet tail()}{#if range}{' '}<em>({line.range})</em>{/if}{#if max}<u>MAX</u>{/if}{/snippet}
<span class="rollstat" style="--g:{gradeColor(line.q)}">{line.pre}{#if was && was !== line.val}<s>{was}</s><i aria-hidden="true">{' → '}</i>{/if}<b>{line.val}</b>{#if early}{@render tail()}{/if}{line.post}{#if !early}{@render tail()}{/if}</span>

<style>
  .rollstat { text-wrap: pretty; }
  b { font-weight: 700; color: var(--g); font-variant-numeric: tabular-nums; }
  s { text-decoration: none; color: var(--muted); font-variant-numeric: tabular-nums; }
  i { font-style: normal; color: var(--muted); }
  em { font-style: normal; font-weight: 500; color: var(--muted); font-variant-numeric: tabular-nums; white-space: nowrap; }
  u { display: inline-block; margin-left: 5px; padding: 0 4px; border: 1px solid var(--gold); border-radius: 4px; font: 700 8px/13px var(--f-mono); letter-spacing: .1em; text-decoration: none; color: var(--gold); vertical-align: 1px; }
</style>
