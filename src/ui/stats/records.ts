import {
  ATLAS, ATLAS_NODES, CARD_LIST, ORES, PACKS, SLOTS, ZDUNGEONS, abilitiesUnlocked, atlasConquered, atlasSteps,
  cardsOwned, cardsUnlocked, conquered, masteryUnlocked, mineOpen, totalHeroLevels, zdCollected, zdOpen, zdUniques,
  type GameState,
} from '../../core/index';
import { medalBook } from '../mastery/collection';
import type { IconName } from '../Icon.svelte';

export type Metric = {
  key: string; label: string; value: number; hint: string;
  limit?: number; lines?: { name:string; value:string }[];
};
type Group = { name:string; icon:IconName; rows:Metric[] };
type Progress = { name:string; count:number; size:number };
export const count = (n: number) => Math.floor(n).toLocaleString('en-US');
const sum = (ns: number[]) => ns.reduce((a,b) => a+b,0);
const ratio = (x: Progress) => count(x.count) + ' / ' + count(x.size);
const metric = (key:string, label:string, value:number, hint:string, extra:Partial<Metric> = {}): Metric =>
  ({ key, label, value:Math.floor(value), hint, ...extra });

export function rings(s:GameState): Progress[] {
  return [...new Set(ATLAS_NODES.map(n => n.band))].sort((a,b) => a-b).map(band => {
    const nodes = ATLAS_NODES.filter(n => n.band === band);
    return {name:'Ring ' + band, count:nodes.filter(n => conquered(s,n.id)).length, size:nodes.length};
  });
}

// Samme tællere i de to retninger. Beholdninger og målinger pr. sekund indgår ikke i totalerne.
export function records(s:GameState) {
  const l = s.lifetime, z = s.zd, m = s.mine, c = s.cards;
  const atlas = rings(s), steps = atlasSteps(s);
  const landmarks = ATLAS_NODES.filter(n => n.size === 'landmark');
  const groups: Group[] = [];
  const add = (name:string, icon:IconName, rows:Metric[]) => groups.push({name,icon,rows});
  const battle = [
    metric('kills','Mob kills', l.kills, 'Kills credited to the whole party on the world map. A bonus can count one kill twice.'),
    metric('gold','Gold earned', l.gold, 'All Gold earned, including Gold already spent. The top bar shows the amount you can spend now.'),
    metric('drops','Gear drops', l.drops, 'Individual pieces of gear found. A double drop counts as two.'),
    ...(!ATLAS.frontier ? [metric('clears','Gauntlets cleared', s.runs.total, 'Every completed gauntlet, including repeat clears.', {
      lines: ATLAS_NODES.filter(n => n.size === 'notable' && s.runs.clears[n.id]).map(n =>
        ({name:n.name,value:count(s.runs.clears[n.id]!)})),
    })] : []),
    metric('deaths','Hero deaths', l.deaths, 'Deaths across the entire party.'),
  ];
  add('Adventure', 'overview', battle);
  add('World 1','map',[
    metric('nodes','Nodes conquered',atlasConquered(s),'Each node counts once. The four rings show how much of World 1 you have explored.', {
      limit: ATLAS_NODES.length, lines:atlas.map(r => ({name:r.name,value:ratio(r)})),
    }),
    metric('landmarks','Landmarks',landmarks.filter(n => conquered(s,n.id)).length, 'Landmarks conquered on the Atlas. They also count towards your nodes.', {limit:landmarks.length}),
    ...(!ATLAS.frontier ? [metric('steps','Talent upgrades',steps.bought, 'Ranks bought after conquering a node. Capturing a node grants its first rank for free.', {limit:steps.total}),
    metric('spent','Gold spent on Atlas',s.atlas.spent,'Gold invested in upgrading Atlas talents.')] : []),
  ]);
  const party = [
    metric('levels','Total hero levels',totalHeroLevels(s),'The sum of your heroes’ current levels.',{
      lines:s.heroes.map(h => ({name:h.name,value:'Lv ' + count(h.level)})),
    }),
    metric('best','Highest level',l.maxLevel,'The highest level ever reached by a single hero.'),
    metric('merges','Gear merges',s.mastery.merges,'Gear merges completed across all slots.'),
  ];
  if (abilitiesUnlocked(s)) party.push(metric('scrolls','Scrolls earned',s.abilities.earned,'All Scrolls earned, including those spent on abilities.'));
  if (masteryUnlocked(s)) {
    const book = medalBook(s);
    party.push(metric('trophies','Trophy tiers',book.earned,'Each tier of a Mastery trophy counts once, including set trophies.',{
      limit:book.total, lines:book.counts.map(t => ({name:t.name + ' or higher',value:count(t.count)})),
    }));
  }
  add('Company','hero',party);

  const dungeons = ZDUNGEONS.filter(d => zdOpen(s,d.id));
  if (dungeons.length) {
    const rows = [
      metric('wins','Dungeon wins',z.won,'Successful dungeon runs, including Auto-Repeat.',{
        lines:dungeons.map(d => ({name:d.name,value:count(z.wins[d.id])})),
      }),
      metric('lost','Runs lost',z.lost,'Dungeon attempts recorded as losses.'),
      metric('uniques','Dungeon uniques',sum(dungeons.map(d => zdCollected(s,d.id))),'Distinct Relics and Keystones found in unlocked dungeons. The total grows as new dungeons open.',{
        limit:sum(dungeons.map(d => zdUniques(d.id))),
        lines:dungeons.map(d => ({name:d.name,value:zdCollected(s,d.id) + ' / ' + zdUniques(d.id)})),
      }),
    ];
    if (dungeons.some(d => !d.free)) rows.push(
      metric('keys','Keys found',z.found,'All Keys found, including those already used.'),
      metric('used','Keys used',z.used,'Keys spent on dungeon runs. Free runs do not consume a Key.'),
    );
    add('Dungeons','key',rows);
  }
  if (mineOpen(s)) {
    const floors = (numbers:number[]) => ORES.slice(0,m.depth).map((o,i) => ({name:o.name,value:count(numbers[i] ?? 0)}));
    add('Mining','pick',[
      metric('ore','Ore mined',sum(m.mined),'Ore collected from veins across all floors. Salvaged Gems are counted separately.',{lines:floors(m.mined)}),
      metric('veins','Veins mined',sum(m.veins),'Includes Rich Veins and Crystal Geodes.',{lines:floors(m.veins)}),
      metric('rich','Rich Veins',m.found.rich,'Rich Veins mined on any floor.'),
      metric('geodes','Crystal Geodes',m.found.geodes,'Crystal Geodes mined on any floor.'),
      metric('gems','Gems found',m.found.gems,'All Gems found, including those salvaged for Ore.'),
      metric('salvage','Gems salvaged',m.found.salvaged,'Gems converted into Ore.'),
      metric('forge','Forge upgrades',sum(SLOTS.map(sl => m.forge[sl.id])),'Forge levels across all gear slots.'),
    ]);
  }
  if (cardsUnlocked(s)) add('Cards','cards',[
    metric('packs','Packs found',c.found,'Booster Packs received, including those still unopened.'),
    metric('opened','Packs opened',sum(PACKS.map(id => c.packs[id])),'Packs opened across all sets.'),
    metric('copies','Cards drawn',sum(CARD_LIST.map(d => c.got[d.id])),'Every card drawn, including duplicates spent on upgrades.'),
    metric('cards','Unique cards',cardsOwned(s),'Different cards in your collection. Duplicate copies do not count.',{limit:CARD_LIST.length}),
  ]);

  const all = groups.flatMap(g => g.rows);
  const byKey = new Map(all.map(r => [r.key,r]));
  const select = (...keys:string[]) => keys.flatMap(k => byKey.get(k) ?? []);
  return {
    groups, all, byKey, atlas,
    featured: select('kills','gold','wins','ore','drops','levels').slice(0,4),
    collections: select('cards','uniques','trophies','steps'),
    goals: select('kills','gold','drops','clears','wins','ore','veins','packs','levels'),
  };
}

export type Records = ReturnType<typeof records>;
export type Mark = { time:number; values:Record<string,number> };
export function checkpoint(s:GameState, book = records(s)): Mark {
  return {time:s.time,values:Object.fromEntries(book.all.map(r => [r.key,r.value]))};
}
export const change = (r:Metric, mark:Mark) => r.value - (mark.values[r.key] ?? 0);
export const changed = (book:Records,mark:Mark) => book.groups.map(g =>
  ({...g,rows:g.rows.filter(r => change(r,mark) !== 0)})).filter(g => g.rows.length);

// Et rundt, personligt mål uden belønning. Behold det valgte tal, til spilleren selv skifter.
export function nextGoal(n:number) {
  const base = 10 ** Math.floor(Math.log10(Math.max(1,n)));
  return Math.max(10, [2,5,10].find(f => base * f > n)! * base);
}

export type Tracking = { mark:Mark; goal:string; target:number };

// Indlæs før offline-tiden spilles. Så tæller både tid og udbytte under fraværet med.
// Et afsluttet mål bliver stående, til spilleren selv vælger det næste.
export function statsView(s:GameState, raw:string | null = null) {
  const book = records(s);
  const view = {logbook:false, only:false, mark:checkpoint(s,book), goal:'kills', target:nextGoal(s.lifetime.kills)};
  if (!raw) return view;
  let saved: Partial<Tracking>;
  try { saved = JSON.parse(raw); } catch { return view; }
  const mark = saved?.mark;
  if (!mark || !Number.isFinite(mark.time) || mark.time < 0 || mark.time > s.time ||
      typeof mark.values !== 'object' || !mark.values || !Object.hasOwn(mark.values,'kills')) return view;
  // Nye systemer starter fra nul. Et målepunkt fra et andet eller nyere spil må ikke give et falsk fald.
  for (const [key,value] of Object.entries(mark.values)) {
    const row = book.byKey.get(key);
    if (!row || !Number.isInteger(value) || value < 0 || value > row.value) return view;
  }
  view.mark = mark;
  const goal = book.goals.find(r => r.key === saved.goal);
  if (goal && saved.target && Number.isInteger(saved.target) && saved.target > 0) {
    view.goal = goal.key;
    view.target = saved.target;
  }
  return view;
}
