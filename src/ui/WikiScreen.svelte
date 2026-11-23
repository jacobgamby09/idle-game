<script lang="ts">
  // Wiki (Miscellaneous): opslagsværk om spillets regler. Indholdet ligger som data i `wiki/articles.ts` og læser sine tal fra kernen.
  // En artikel viser sig først, når dens mekanik er låst op, og én artikel er foldet ud ad gangen.
  import { tick } from 'svelte';
  import Icon from './Icon.svelte';
  import { game, go } from './game.svelte';
  import { TITLES } from './screens';
  import { GROUPS, articleText, wikiState, type Article } from './wiki/articles';

  let query = $state('');
  let openId = $state<string | null>(null);
  const cards: Record<string, HTMLElement | undefined> = $state({});

  const wiki = $derived(wikiState(game));
  const q = $derived(query.trim().toLowerCase());
  const found = $derived(q ? wiki.open.filter(a => articleText(a, game).includes(q)) : wiki.open);
  const groups = $derived(GROUPS.map(name => ({ name, items: found.filter(a => a.group === name) })).filter(g => g.items.length));
  /** Titlen på en artikel, hvis den er åben. Bruges til "See also", så den ikke røber noget. */
  const titleOf = (id: string) => wiki.open.find(a => a.id === id)?.title;

  async function toggle(a: Article) {
    openId = openId === a.id ? null : a.id;
    await tick();
    cards[a.id]?.scrollIntoView({ block: 'nearest' });
  }
  /** Hopper til en anden artikel fra "See also". Søgningen ryddes, så artiklen er på listen. */
  async function jump(id: string) {
    query = '';
    openId = id;
    await tick();
    cards[id]?.scrollIntoView({ block: 'start' });
  }

  const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  /** Artiklernes tekst med **fed**. Teksten er vores egen, men den escapes alligevel. */
  const rich = (s: string) => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
</script>

<div class="view-in">
  <div class="shead"><h1>Wiki</h1><span class="sub">Miscellaneous</span></div>
  <p class="sub">How the game works. The numbers are the game's own, and new pages appear as you unlock things.</p>

  <label class="search">
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg>
    <input type="search" placeholder="Search the wiki" aria-label="Search the wiki" autocomplete="off" bind:value={query} />
  </label>

  {#each groups as grp (grp.name)}
    <h2>{grp.name}</h2>
    <div class="list">
      {#each grp.items as a (a.id)}
        {@const out = openId === a.id}
        <section class="art" class:open={out} bind:this={cards[a.id]}>
          <button type="button" class="head" aria-expanded={out} onclick={() => toggle(a)}>
            <span class="ic"><Icon name={a.icon} size={18} /></span>
            <span class="tt"><b>{a.title}</b><small>{a.blurb}</small></span>
            <svg class="chev" class:up={out} viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>
          </button>
          {#if out}
            <div class="body">
              {#each a.body(game) as b, i (i)}
                {#if 'p' in b}
                  <p>{@html rich(b.p)}</p>
                {:else if 'list' in b}
                  <ul>{#each b.list as li, k (k)}<li>{@html rich(li)}</li>{/each}</ul>
                {:else if b.rows.length}
                  {#if b.head}<h3>{b.head}</h3>{/if}
                  <dl>
                    {#each b.rows as r, k (k)}<div class="row"><dt>{r[0]}</dt><dd>{@html rich(r[1])}</dd></div>{/each}
                  </dl>
                {/if}
              {/each}
              {#if a.screen || a.see?.some(titleOf)}
                <div class="foot">
                  {#if a.screen}<button type="button" class="btn sm" onclick={() => go(a.screen!)}>Open {TITLES[a.screen]} ›</button>{/if}
                  {#each a.see ?? [] as id (id)}
                    {@const t = titleOf(id)}
                    {#if t}<button type="button" class="chip see" onclick={() => jump(id)}>{t}</button>{/if}
                  {/each}
                </div>
              {/if}
            </div>
          {/if}
        </section>
      {/each}
    </div>
  {:else}
    <div class="ph">Nothing in the wiki matches "{query.trim()}".</div>
  {/each}

  {#if wiki.hidden > 0 && !q}
    <p class="sub more"><Icon name="lock" size={14} /> {wiki.hidden} more {wiki.hidden === 1 ? 'page unlocks' : 'pages unlock'} as you play.</p>
  {/if}
</div>

<style>
  .search { display: flex; align-items: center; gap: 8px; padding: 0 10px; border: 1.5px solid var(--rule); border-radius: 10px; background: var(--surface); color: var(--muted); }
  .search:focus-within { border-color: var(--accent); }
  .search input { flex: 1; min-width: 0; padding: 9px 0; border: 0; background: none; color: var(--ink); font: 500 14px var(--f-ui); outline: none; }
  .search input::placeholder { color: var(--muted); }

  .list { display: flex; flex-direction: column; gap: 6px; }
  .art { background: var(--surface); border: 1px solid var(--rule); border-radius: 12px; overflow: hidden; scroll-margin: 12px; }
  .art.open { border: 1.5px solid var(--ink); }
  .head { width: 100%; display: flex; align-items: center; gap: 10px; padding: 9px 10px; background: none; border: 0; color: inherit; text-align: left; cursor: pointer; }
  .ic { flex: none; width: 32px; height: 32px; display: grid; place-items: center; border: 1px solid var(--rule); border-radius: 9px; color: var(--muted); }
  .art.open .ic { color: var(--ink); border-color: var(--ink); }
  .tt { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 1px; }
  .tt b { font: 700 13px var(--f-mono); }
  .tt small { font-size: 12px; color: var(--muted); text-wrap: pretty; }
  .chev { flex: none; color: var(--accent); transition: transform .15s; }
  .chev.up { transform: rotate(180deg); }
  @media (prefers-reduced-motion: reduce) { .chev { transition: none; } }

  .body { display: flex; flex-direction: column; gap: 10px; padding: 12px; border-top: 1px solid var(--rule); }
  .body p { margin: 0; font-size: 14px; text-wrap: pretty; }
  .body :global(b) { font-weight: 700; color: var(--ink); }
  .body p { color: color-mix(in srgb, var(--ink) 82%, var(--muted)); }
  .body ul { margin: 0; padding-left: 18px; font-size: 14px; }
  .body h3 { margin: 4px 0 -4px; font: 600 10px var(--f-mono); letter-spacing: .12em; text-transform: uppercase; color: var(--muted); }
  dl { margin: 0; border: 1px solid var(--rule); border-radius: 10px; overflow: hidden; background: var(--bg); }
  .row { display: grid; grid-template-columns: minmax(84px, 34%) minmax(0, 1fr); gap: 10px; padding: 7px 10px; }
  .row + .row { border-top: 1px solid var(--rule); }
  dt { font: 700 12px var(--f-mono); color: var(--ink); overflow-wrap: anywhere; }
  dd { margin: 0; font-size: 13px; color: color-mix(in srgb, var(--ink) 82%, var(--muted)); text-wrap: pretty; }

  .foot { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; padding-top: 2px; }
  .see { background: none; color: var(--accent); border-color: var(--accent); cursor: pointer; padding: 4px 9px; }
  .more { display: flex; align-items: center; gap: 6px; }
</style>
