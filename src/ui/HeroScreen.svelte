<script lang="ts">
  // Company deler heltevalget med bl.a. Overview, Abilities og Atlas.
  import {
    abilitiesUnlocked, abilityDef, abilityLevel, abilitySlots, activeSet, atCap, fmt, heroStats,
    keystoneDef, keystoneSlot, levelBonus, slotsOf, xpToNext, type Hero,
  } from '../core/index';
  import { game, go, openFind, ui } from './game.svelte';
  import { hdBgUrl, hdHeroUrl, hdIconUrl } from './art/hd';
  import { keystoneRollText } from './labels';
  import GearSlots from './GearSlots.svelte';
  import AbilityGem from './AbilityGem.svelte';
  import Icon from './Icon.svelte';
  import Astrolabe from './heroes/Astrolabe.svelte';
  import HeroDetails from './heroes/HeroDetails.svelte';
  import { assignment, forecast, gain, pc, profileStats, shared, xpPercent } from './heroes/profile';

  const roster = $derived(game.heroes);
  const index = $derived(Math.min(ui.hero, roster.length - 1));
  const hero = $derived(roster[index]!);
  const place = $derived(assignment(hero));
  const stats = $derived(profileStats(game, hero));
  const next = $derived(forecast(game, index));
  const total = $derived(shared(game));
  const set = $derived(activeSet(hero));
  const slots = $derived(slotsOf(hero, set).slice(0, abilitySlots(hero, game)));
  const paused = $derived(hero.fight.mode === 'mine' && (!hero.fight.boss || hero.fight.wall));
  const compact = $derived(roster.length === 1 || ui.companyFolded);
  const bonus = $derived(levelBonus(hero.level));
  let sheet = $state<string | null>(null);

  function visit() {
    if (place.floor) { ui.depth = place.floor; go('mining', index); }
    else if (place.delve) { ui.dungeon = place.delve; go('dungeons', index); }
    else if (place.area === 'Spire') go('dungeon', index);
    else { ui.atlasNode = place.node ?? null; go('atlas', index); }
  }

  function manage(i: number) {
    ui.abilitySet = set;
    ui.abilitySlot = i;
    go('abilities', index);
  }
</script>

{#snippet avatar(i: number)}
  <span class="hero-portrait"><img loading="eager" src={hdHeroUrl(i)} alt=""/></span>
{/snippet}
{#snippet bar(h: Hero)}
  <span class="track" role="progressbar" aria-label="{h.name} XP" aria-valuenow={Math.floor(xpPercent(h))} aria-valuemin="0" aria-valuemax="100">
    <i style:width="{xpPercent(h)}%"></i>
  </span>
{/snippet}

<section class="company">
  <h1>Heroes</h1>
  {#if total}
    <button class="account" type="button" onclick={() => sheet = 'bonus'}>
      <img class="sky" src={hdBgUrl('twilight-wide')} alt=""/>
      <span class="seal" class:large={total.levels >= 1000}><Astrolabe/>{total.levels}</span>
      <span class="benefits">
        <strong>Total Hero Levels</strong>
        <span><b>+{pc(total.power)}</b> Damage &amp; Health</span>
        <span><b>+{pc(total.mining)}</b> Mining damage</span>
      </span>
      <Icon name="chevron" size={17}/>
    </button>
  {/if}
  {#if roster.length > 1}
    <button class="fold" type="button" aria-expanded={!ui.companyFolded} onclick={() => ui.companyFolded = !ui.companyFolded}>
      <span class="eyebrow">Your company · {roster.length}</span>
      <span>{ui.companyFolded ? 'Show all' : 'Collapse'}<i class:down={ui.companyFolded}><Icon name="chevron" size={14}/></i></span>
    </button>
  {/if}
  {#if !compact}
    <div class="party" role="group" aria-label="Your company">
      {#each roster as h, i (h.id)}
        {@const p = assignment(h)}
        {@const power = heroStats(game,h)}
        <button type="button" class="member" aria-pressed={index === i} onclick={() => ui.hero = i}>
          {@render avatar(i)}
          <span class="member-name">
            <strong>{h.name} <small>Lv {h.level}</small></strong>
            <span>{p.name}</span>
            {@render bar(h)}
          </span>
          <span class="metric">Damage<b>{fmt(power.damage)}</b></span>
          <span class="metric">Health<b>{fmt(power.maxHp)}</b></span>
        </button>
      {/each}
    </div>
  {:else if roster.length > 1}
    <div class="compact" role="group" aria-label="Choose hero">
      {#each roster as h, i (h.id)}
        <button type="button" aria-label="{h.name} · Lv {h.level}" aria-pressed={index === i} onclick={() => ui.hero = i}>
          {@render avatar(i)}
        </button>
      {/each}
    </div>
  {/if}
  <div class="brief" class:solo={roster.length === 1}>
    <div class="summary">
      {#if roster.length === 1}{@render avatar(index)}{/if}
      <h2>{hero.name} <small>Lv {hero.level}</small></h2>
      <button type="button" class="location" onclick={visit}>
        <Icon name={place.floor ? 'pick' : place.delve ? 'key' : 'map'} size={16}/> {place.name} <Icon name="chevron" size={14}/>
      </button>
    </div>
    <div class="xp">
      <div><strong>XP</strong>
        {#if atCap(hero)}Max level{:else}{fmt(hero.xp)} / {fmt(xpToNext(hero.level))}<b>{Math.floor(xpPercent(hero))}%</b>{/if}
      </div>
      {@render bar(hero)}
    </div>
  </div>

  <section class="combat" aria-label="Combat stats">
    <div class="main" class:three={stats.main.length === 3}>
      {#each stats.main as row (row.label)}
        <button type="button" class="stat" onclick={() => sheet = row.label}>
          <span class="glyph"><Icon name={row.icon!} size={24}/></span>
          <span>{row.label}<b>{row.value}</b></span>
          <Icon name="chevron" size={14}/>
        </button>
      {/each}
    </div>
    {#if stats.more.length}
      <div class="extras">
        {#each stats.more as row (row.label)}
          <button type="button" onclick={() => sheet = row.label}>
            {row.label}<b>{row.value}</b>
          </button>
        {/each}
      </div>
    {/if}
  </section>

  {#if next}
    <button type="button" class="next" onclick={() => sheet = 'next'}>
      <span class="up"><Icon name="stairs" size={22}/></span>
      <span><strong>Next level</strong><small>Lv {hero.level} → {hero.level + 1}</small></span>
      <span class="metric">Damage<b>{gain(next.personal.damage)}</b></span>
      <span class="metric">Health<b>{gain(next.personal.health)}</b></span>
      <Icon name="chevron" size={16}/>
    </button>
  {/if}

  {#if abilitiesUnlocked(game)}
    <div class="section-title"><h2>Abilities</h2><span>{paused ? 'Paused · Mining' : set === 'zones' ? 'Atlas & Bosses' : 'Dungeons'}</span></div>
    <div class="loadout" class:one={slots.length === 1}>
      {#each slots as id, i}
        <button type="button" onclick={() => manage(i)}>
          {#if id && abilityLevel(game,id) > 0}
            <AbilityGem {id} muted={!!paused}/>
            <span>{abilityDef(id).name}<small>Lv {abilityLevel(game,id)}</small></span>
          {:else}
            <span class="empty">+</span><span>Empty slot<small>View setup</small></span>
          {/if}
        </button>
      {/each}
    </div>
  {/if}
  {#if keystoneSlot(game)}
    <div class="section-title"><h2>Keystone</h2><span>{hero.name}</span></div>
    <button class="stone" type="button" onclick={() => openFind(hero.keystone, index)}>
      {#if hero.keystone}
        <img src={hdIconUrl('keystone-' + hero.keystone)} alt=""/>
        <span><strong>{keystoneDef(hero.keystone).name}</strong><small>{keystoneRollText(game,hero.keystone,true)}</small></span>
      {:else}
        <span class="empty">+</span><span>Empty slot<small>Choose a Keystone</small></span>
      {/if}
      <Icon name="chevron" size={16}/>
    </button>
  {/if}
  <div class="section-title"><h2>Shared gear</h2><span>All heroes</span></div>
  <GearSlots />
  <div class="section-title"><h2>Level bonus</h2><span>{hero.name} · Lv {hero.level}</span></div>
  <div class="level">Damage <b>×{+bonus.dmg.toFixed(2)}</b><span></span>Health <b>×{+bonus.hp.toFixed(2)}</b></div>
</section>
{#if sheet}
  <HeroDetails {sheet} {index} {stats} {next} onclose={() => sheet = null}/>
{/if}

<style>
  .company { container-type:inline-size; padding:14px var(--gutter-r) 30px var(--gutter-l); color:var(--ink); --line:#2c3b59; }
  button { background:none; cursor:pointer; padding:0; border:0; min-height:44px; }
  button:focus-visible { outline-offset:-3px; }
  .location,.member,.account,.fold,.fold span,.summary,.stat,.extras button,.next,.section-title,.stone,.level { display:flex; align-items:center; }
  h1,h2 { margin:0; font:600 24px/1 var(--f-title); letter-spacing:-.02em; text-transform:none; color:var(--ink); }
  h1 { font-size:30px; margin-bottom:14px; }
  .party,.combat,.loadout,.stone,.next,.level { border:1px solid var(--line); background:linear-gradient(115deg,#16213c,#101931); border-radius:12px; }
  small { font:500 12px/1.35 var(--f-ui); color:var(--muted); }
  .loadout small,.stone small,.next small { display:block; margin-top:2px; }
  button[aria-pressed=false] .hero-portrait { box-shadow:0 0 0 1px #536990; }
  .hero-portrait img { image-rendering:pixelated; width:160%; left:-33%; top:-4%; }
  .sky,.account::before { position:absolute; inset:0; width:100%; height:100%; object-fit:cover; image-rendering:pixelated; z-index:-2; }
  .eyebrow { font:700 11px/1.2 var(--f-ui); letter-spacing:.14em; color:var(--gold); text-transform:uppercase; }
  .location { margin-left:auto; font-weight:600; color:#e4e9fc; font-size:13px; line-height:1.2; text-align:left; gap:6px; }
  .location :global(svg) { flex-shrink:0; color:var(--gold); }
  .compact { display:flex; flex-wrap:wrap; gap:4px; }
  .compact button { display:grid; place-items:center; width:48px; height:48px; border-radius:9px; }
  .compact button[aria-pressed=true] { background:#443636; box-shadow:inset 0 0 0 1px var(--rim); }
  .compact .hero-portrait { width:32px; height:32px; }
  .solo { padding:9px 13px 15px; border-radius:12px; background:linear-gradient(110deg,#1b2846,#101a32); border:1px solid var(--line); }
  .solo .hero-portrait { margin-right:3px; }
  .solo .summary { margin-bottom:6px; }
  .seal.large { font-size:clamp(18px,6.6cqw,26px); }
  .xp { width:100%; position:relative; }
  .xp div { display:flex; width:100%; align-items:baseline; gap:7px; margin-bottom:6px; font:600 13px var(--f-ui); }
  .xp b,.xp strong { color:var(--xp); }
  .xp b { margin-left:auto; }
  .track { display:block; width:100%; height:6px; background:#263756; border-radius:8px; overflow:hidden; }
  .track i { display:block; height:100%; border-radius:inherit; background:linear-gradient(90deg,#346be8,#87cdff); }
  .account { position:relative; isolation:isolate; overflow:hidden; border:1px solid #aa956ab3; border-radius:14px; padding:6px 13px 6px 6px; width:100%; gap:10px; text-align:left; color:var(--gold); }
  .account .sky { object-position:center 47%; transform:scaleX(-1); }
  .account::before { content:''; z-index:-1; background:linear-gradient(90deg,#0d193299,#101934ef 38%,#0c142db8); }
  .seal { position:relative; flex:none; width:29%; aspect-ratio:1; display:grid; place-items:center; color:var(--gold); font:600 34px var(--f-title); background:radial-gradient(circle,#091029 26%,#131634cc 48%,transparent 55%); }
  .benefits { flex:1; display:grid; gap:3px; color:var(--ink); font-size:13px; }
  .benefits strong { font:600 23px/1.1 var(--f-title); margin-bottom:3px; }
  .benefits b { color:var(--teal); margin-right:4px; }
  .fold { width:100%; justify-content:space-between; color:var(--gold); font-size:12px; }
  .fold span { gap:4px; }
  .fold i { display:flex; transform:rotate(-90deg); }
  .fold .down { transform:rotate(90deg); }
  .party { overflow:hidden; }
  .member { width:100%; text-align:left; gap:12px; padding:12px; }
  .member + .member { border-top:1px solid var(--line); }
  .member[aria-pressed=true] { background:linear-gradient(100deg,#403332,#292736 85%); box-shadow:inset 3px 0 var(--gold); }
  .member[aria-pressed=true] strong { color:var(--gold); }
  .member-name { overflow-wrap:anywhere; flex:1; min-width:0; display:grid; gap:1px; font-size:12px; color:var(--muted); }
  .member-name strong { color:var(--ink); font-weight:700; font-size:15px; }
  .member-name small { margin-left:3px; }
  .member-name .track { margin-top:5px; height:4px; }
  .metric { color:var(--muted); display:grid; text-align:right; font-size:12px; font-weight:500; gap:1px; min-width:52px; }
  .metric b { color:var(--ink); font-size:16px; }
  .brief { margin-top:12px; }
  .summary { justify-content:space-between; gap:10px; }
  .brief h2 { font-size:28px; }
  .brief small { color:var(--gold); font-size:14px; letter-spacing:0; white-space:nowrap; }
  .brief .xp { margin-top:2px; }
  .summary h2 { overflow-wrap:anywhere; }
  .combat { overflow:hidden; margin-top:12px; }
  .main,.extras { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); }
  .stat { text-align:left; gap:8px; padding:10px; color:#c8d4ed; font-size:12px; font-weight:600; }
  .stat:nth-child(odd),.extras button:nth-child(odd) { border-right:1px solid var(--line); }
  .stat:nth-child(n+3) { border-top:1px solid var(--line); }
  .stat> :global(svg),.stone> :global(svg),.next> :global(svg) { margin-left:auto; color:var(--gold); flex-shrink:0; }
  .glyph { color:var(--xp); display:flex; }
  .stat:nth-child(2) .glyph { color:var(--enemy); }
  .stat b { color:var(--ink); display:block; font-size:22px; line-height:1.15; }
  .stat:nth-child(n+3) b { font-size:17px; }
  .three .stat:last-child { grid-column:1/-1; border-right:0; }
  .extras { border-top:1px solid var(--line); background:#0c1429a6; }
  .extras button { justify-content:space-between; font-size:12px; padding:0 12px; color:#bdcae5; }
  .extras b { color:var(--ink); font-size:13px; }
  .extras button:nth-child(n+3) { border-top:1px solid #25304a; }
  .next { background:linear-gradient(105deg,#142f3b,#112136); border-color:#305757; gap:11px; margin-top:12px; width:100%; padding:11px 12px; text-align:left; }
  .next .up { color:var(--teal); display:flex; transform:rotate(-90deg); }
  .next strong { font-weight:650; }
  .next .metric { margin-left:auto; }
  .next .metric b { color:var(--teal); }
  .next> :global(svg) { margin-left:0; }
  .section-title { margin:17px 0 9px; justify-content:space-between; gap:5px; color:var(--muted); font-size:12px; }
  .loadout { display:flex; overflow:hidden; }
  .loadout button { display:flex; flex:1; flex-direction:column; gap:7px; align-items:center; font-size:12px; font-weight:650; padding:13px 3px; --gem-size:38px; }
  .loadout button+button { border-left:1px solid var(--line); }
  .loadout.one button { flex-direction:row; padding-left:16px; gap:14px; text-align:left; font-size:14px; }
  .stone { gap:12px; text-align:left; width:100%; padding:12px; font-size:14px; }
  .stone img,.empty { width:38px; height:38px; flex:none; }
  .empty { color:var(--muted); display:grid; place-items:center; font-size:20px; border-radius:50%; border:1px dashed var(--rule); }
  .stone small { line-height:1.5; }
  .level { justify-content:space-around; padding:14px 6px; color:var(--muted); font-size:13px; }
  .level b { color:var(--ink); }
  .level span { width:1px; height:16px; background:var(--rule); }
  @container(max-width:338px) {
    .stat b { font-size:20px; }
    .extras button { padding:0 7px; }
    .next { gap:6px; padding:9px; }
    .next .up { display:none; }
    .account { padding:9px 6px 9px 4px; gap:5px; }
    .benefits { font-size:12px; }
    .benefits strong { font-size:20px; }
    .seal { font-size:28px; }
    .member { padding:11px 8px; gap:8px; }
    .member-name strong { font-size:14px; }
    .metric { min-width:47px; font-size:11px; }
    .metric b { font-size:14px; }
    .stat { gap:5px; padding:9px 5px; }
    .glyph :global(svg),.glyph :global(img) { width:20px; }
    .location { font-size:12px; }
    .solo .summary { gap:7px; }
    .solo h2 { font-size:23px; }
    .solo h2 small { display:block; margin-top:3px; }
    .solo .location { max-width:56%; }
  }
  @container(max-width:295px) {
    .stat { font-size:11.5px; }
    .stat> :global(svg) { width:11px; }
  }
</style>
