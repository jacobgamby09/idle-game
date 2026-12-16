import { untrack } from 'svelte';
import {
  ASCENSION, CRIT, HERO_BASE, RUNS, STAR, accountOpen, accountPower, ascensionPower, atCap, atlasNode,
  bossDef, cardFx, depthDef, fmt, gemBonus, heroStats, isAtlasNode, levelBonus, levelMult, masteryBonus,
  mineBossDef, mineDamage, nodeOfBoss, slotOpen, slotStat, talentFx, totalHeroLevels, xpToNext, zdDef,
  type CardStat, type GameState, type Hero,
} from '../../core/index';
import { HERO_STAT_HINT } from '../labels';

export function assignment(h: Hero) {
  const f = h.fight;
  if (f.mode === 'mine') {
    const floor = f.boss ? mineBossDef(f.boss).depth : Math.max(1, h.mine);
    return { name: f.boss ? mineBossDef(f.boss).name : depthDef(floor).name + ' Veins', area: 'Mine', floor };
  }
  if (f.delve) return { name: zdDef(f.delve).name, area: 'Dungeon', delve: f.delve };
  if (f.mode === 'dungeon') return { name: 'The Spire · Floor ' + f.floor, area: 'Spire' };
  const boss = f.mode === 'boss' && f.boss;
  const node = boss ? nodeOfBoss(boss) : isAtlasNode(h.target) ? atlasNode(h.target) : null;
  return { name: boss ? bossDef(boss).name : node?.name ?? 'World 1', area: 'Atlas', node: node?.id };
}

export const xpPercent = (h: Hero) => atCap(h) ? 100 : Math.min(100, 100 * h.xp / xpToNext(h.level));
export const decimal = (n: number) => String(+n.toFixed(4));
export const pc = (n: number) => decimal(n * 100) + '%';
export const multiplier = (n: number) => '×' + decimal(n);

// Ved de første levels kan effekten være under ét helt point, fx 8 → 8,99.
// Ellers vises forskellen mellem de to heltal, som spilleren ser i sit karakterark.
export function gain({ now, after }: { now: number; after: number }) {
  const delta = after - now;
  return '+' + (delta > 0 && delta < 1 ? String(+delta.toFixed(2)) : fmt(Math.floor(after) - Math.floor(now)));
}

export const shared = (s: GameState) => accountOpen(s) ? {
  levels: totalHeroLevels(s), power: accountPower(s) - 1, mining: RUNS.thl.mining * totalHeroLevels(s),
} : null;

// Kun level ændres i prognosen. Begge siders resultater kommer fra samme funktioner som i kampen.
export function forecast(s: GameState, index: number) {
  const h = s.heroes[index];
  if (!h || atCap(h)) return null;
  const heroes = s.heroes.slice();
  // Følg de værdier, som heroStats og mineDamage læser. En overfladisk kopi må
  // ikke også abonnere på hvert tick af uret eller hvert enkelt XP-drop.
  const level = h.level + 1;
  heroes[index] = untrack(() => ({ ...h, level }));
  const future = untrack(() => ({ ...s, heroes }));
  const change = (a: number, b: number) => ({ now: a, after: b });
  const team = s.heroes.map((hero, i) => {
    const a = heroStats(s, hero), b = heroStats(future, heroes[i]!);
    return { name: hero.name, damage: change(a.damage, b.damage), health: change(a.maxHp, b.maxHp), armor: change(a.block, b.block) };
  });
  return {
    personal: team[index]!, others: team.filter((_, i) => i !== index),
    bonus: shared(future), mining: change(mineDamage(s), mineDamage(future)),
  };
}

export type Source = { name: string; value: string; note?: string };
export type Stat = { label: string; value: string; hint: string; sources: Source[]; icon?: 'sword' | 'heart' | 'wind' | 'shield' };

// Hver række er ét regnetrin. Især Atlas og Cards skal lægges sammen inden de ganges på.
// Der vises kun kilder til tallet på kortet. Betingede effekter står for sig ved Keystones.
export function profileStats(s: GameState, h: Hero) {
  const stats = heroStats(s,h), level = levelBonus(h.level), m = masteryBonus(s);
  const fx = cardFx(s), talents = talentFx(s);
  const times = (name: string, value: number, note?: string): Source[] =>
    value === 1 ? [] : [{ name, value: multiplier(value), note }];
  const add = (name: string, value: number, percent = false): Source[] =>
    value === 0 ? [] : [{ name, value: '+' + (percent ? pc(value) : decimal(value)) }];
  const gear = (name: string, slot: 'weapon' | 'armor' | 'amulet' | 'shield') =>
    add(name + ' · T' + s.gear[slot].best, slotStat(s, slot));
  const parts = (key: CardStat, percent = true) => [
    ...add('Atlas', talents[key], percent), ...add('Cards', +(fx[key] - talents[key]).toFixed(10), percent),
  ];
  const factor = (key: CardStat) => {
    const rows = parts(key);
    return times(rows.map(r => r.name).join(' + '), 1 + fx[key],
      rows.length > 1 ? rows.map(r => r.name + ' ' + r.value).join(' · ') : undefined);
  };
  const base = (value: number) => ({ name: 'Base', value: decimal(value) });
  const own = (key: 'dmg' | 'hp') => [
    ...times(h.name + ' · Lv ' + h.level, level[key]),
    ...times('Stars', 1 + (key === 'dmg' ? STAR.might.value * h.stars.might : STAR.vigor.value * h.stars.vigor)),
    ...times('Ascension', ascensionPower(h)),
    ...times('Mastery', 1 + m.power + (key === 'dmg' ? m.damage : m.health)),
    ...factor(key), ...times('Total Hero Levels', accountPower(s)),
  ];
  const main: Stat[] = [
    { label: 'Damage', value: fmt(stats.damage), icon: 'sword', hint: HERO_STAT_HINT.damage,
      sources: [base(HERO_BASE.damage), ...gear('Weapon','weapon'), ...own('dmg')] },
    { label: 'Health', value: fmt(stats.maxHp), icon: 'heart', hint: HERO_STAT_HINT.health,
      sources: [base(HERO_BASE.health), ...gear('Chest','armor'), ...own('hp')] },
    { label: 'Attack speed', value: stats.speed.toFixed(2) + '/s', icon: 'wind', hint: HERO_STAT_HINT.speed,
      sources: [base(HERO_BASE.speed), ...gear('Amulet','amulet'), ...add('Stars', STAR.haste.value * h.stars.haste),
        ...add('Mastery', m.speed), ...factor('aspd')] },
  ];
  if (slotOpen(s,'shield')) main.push({
    label: 'Armor', value: fmt(stats.block), icon: 'shield', hint: HERO_STAT_HINT.armor,
    sources: [{name: s.gear.shield.best ? 'Shield · T' + s.gear.shield.best : 'No shield', value: decimal(slotStat(s,'shield'))},
      ...times(h.name + ' · Lv ' + h.level, levelMult(h.level)), ...times('Ascension', ASCENSION.armor ? ascensionPower(h) : 1),
      ...times('Mastery', 1 + m.block), ...factor('armor')],
  });
  const more: Stat[] = [];
  if (stats.critChance > 0) more.push(
    { label: 'Crit chance', value: pc(stats.critChance), hint: HERO_STAT_HINT.crit, sources: [
      ...add('Base', CRIT.chance,true), ...add('Stars', STAR.precision.value * h.stars.precision,true),
      ...add('Topaz',gemBonus(s,'topaz'),true), ...parts('crit'),
    ] },
    { label: 'Crit damage', value: multiplier(stats.critMult), hint: HERO_STAT_HINT.crit, sources: [
      base(CRIT.mult), ...add('Stars', STAR.ferocity.value * h.stars.ferocity), ...add('Ruby',gemBonus(s,'ruby')), ...parts('critDmg',false),
    ] },
  );
  if (stats.pierce > 0) more.push({ label: 'Pierce', value: pc(stats.pierce), hint: HERO_STAT_HINT.pierce + ' Capped at 100%.',
    sources: [...add('Mastery',m.pierce,true), ...parts('pierce')] });
  if (stats.ap > 0) more.push({ label: 'Ability power', value: '+' + pc(stats.ap), hint: 'Strengthens the effects of abilities.',
    sources: [...add('Sapphire',gemBonus(s,'sapphire'),true), ...parts('ap')] });
  if (stats.leech > 0) more.push({ label: 'Leech', value: pc(stats.leech), hint: 'Restores Health based on damage dealt.',
    sources: add('Emerald',stats.leech,true) });
  if (stats.lootMult > 1) more.push({ label: 'Gear drops', value: multiplier(stats.lootMult), hint: 'Multiplies the chance of a gear drop.',
    sources: [base(1), ...add('Mastery',m.loot), ...add('Stars',STAR.fortune.value * h.stars.fortune)] });
  return { main, more };
}
