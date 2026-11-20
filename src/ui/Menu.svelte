<script lang="ts">
  import Icon, { type IconName } from './Icon.svelte';
  import type { Screen } from './screens';

  let { onopen, badges = {}, locked = {} }: {
    onopen: (screen: Screen) => void;
    /** Mærker for beslutninger, der venter, fx "2" eller "NEW". */
    badges?: Partial<Record<Screen, string>>;
    /** Felter, der ikke er låst op endnu, med deres krav, fx "Hero Lv 14". De står tomme, så nye mekanikker kommer løbende. */
    locked?: Partial<Record<Screen, string>>;
  } = $props();

  const GROUPS: { title: string; tiles: { id: Screen; label: string; icon: IconName }[] }[] = [
    { title: 'Permanent', tiles: [
      { id: 'bounties', label: 'Bounties', icon: 'scroll' },
      { id: 'gear', label: 'Gear', icon: 'sword' },
      { id: 'mastery', label: 'Mastery', icon: 'trophy' },
      { id: 'mounts', label: 'Mounts', icon: 'mount' },
    ] },
    { title: 'This Prestige', tiles: [
      { id: 'hero', label: 'Heroes', icon: 'hero' },
      { id: 'zones', label: 'Zones', icon: 'map' },
      { id: 'shop', label: 'Shop', icon: 'coin' },
      { id: 'ascension', label: 'Ascension', icon: 'star' },
    ] },
    { title: 'Miscellaneous', tiles: [
      { id: 'stats', label: 'Stats', icon: 'stats' },
      { id: 'options', label: 'Options', icon: 'options' },
      { id: 'logs', label: 'Logs', icon: 'logs' },
    ] },
  ];
</script>

<div class="view-in">
  {#each GROUPS as g (g.title)}
    <section class="grp">
      <div class="grp-title">{g.title}</div>
      <div class="tiles">
        {#each g.tiles as t (t.id)}
          {#if locked[t.id]}
            <div class="tile locked" role="img" aria-label="Locked. Unlocks at {locked[t.id]}.">
              <span class="ic"><Icon name="lock" size={22} /></span>
              <span class="lbl">{locked[t.id]}</span>
            </div>
          {:else}
            <button type="button" class="tile" onclick={() => onopen(t.id)}>
              <span class="ic">
                <Icon name={t.icon} size={26} />
                {#if badges[t.id]}<span class="badge">{badges[t.id]}</span>{/if}
              </span>
              <span class="lbl">{t.label}</span>
            </button>
          {/if}
        {/each}
      </div>
    </section>
  {/each}
  <p class="sub">Permanent survives Prestige. This Prestige resets.</p>
</div>

<style>
  .grp { display: flex; flex-direction: column; gap: 10px; }
  .grp-title { font: 700 11px var(--f-mono); letter-spacing: .14em; text-transform: uppercase; color: var(--muted); border-bottom: 1px solid var(--rule); padding-bottom: 6px; }
  .tiles { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px 8px; }
  .tile { display: flex; flex-direction: column; align-items: center; gap: 6px; background: none; border: 0; padding: 0; cursor: pointer; min-width: 0; }
  .ic { position: relative; width: 58px; height: 58px; border: 1.5px solid var(--ink); border-radius: 14px; background: var(--surface); display: grid; place-items: center; }
  .badge { position: absolute; top: -7px; right: -7px; min-width: 20px; height: 20px; padding: 0 5px; border-radius: 999px; background: var(--accent); color: var(--on-accent); font: 700 10px/20px var(--f-mono); text-align: center; border: 2px solid var(--bg); box-sizing: content-box; }
  .lbl { font: 600 11px var(--f-mono); text-align: center; overflow-wrap: anywhere; }
  .tile.locked { cursor: default; color: var(--muted); }
  .tile.locked .ic { border: 1.5px dashed var(--rule); background: transparent; }
</style>
