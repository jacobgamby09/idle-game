import { describe, expect, it } from 'vitest';
import {
  Decimal, RESPAWN_TIME, SHOP, WALK_HEAL, WALK_TIME,
  advance, buyShop, canBuyShop, estimate, fromSave, goldMult, heroStats, mobDef, newGame, respawnTime, shopAffordable, shopCost, shopDef,
  shopMaxed, shopUnlocked, tick, toSave, unlockFloor, walkHeal, walkTime, type GameEvent, type GameState, type ShopId,
} from './index';

const rich = (s: GameState, gold = 1e12) => { s.gold = new Decimal(gold); return s; };
/** Køber en upgrade helt op. */
function max(s: GameState, id: ShopId) {
  rich(s);
  while (buyShop(s, id)) { /* til den er fyldt */ }
}

describe('Gold-shop', () => {
  it('koster mere for hvert level og trækker Gold', () => {
    const s = rich(newGame(), 1000);
    const first = shopCost(s, 'stride');
    expect(first).toBe(shopDef('stride').cost);
    expect(buyShop(s, 'stride')).toBe(true);
    expect(s.shop.stride).toBe(1);
    expect(s.gold.eq(1000 - first)).toBe(true);
    expect(shopCost(s, 'stride')).toBeGreaterThan(first);
  });

  it('kan ikke købes uden Gold nok', () => {
    const s = rich(newGame(), shopCost(newGame(), 'bounty') - 1);
    expect(canBuyShop(s, 'bounty')).toBe(false);
    expect(buyShop(s, 'bounty')).toBe(false);
    expect(s.shop.bounty).toBe(0);
  });

  it('stopper ved maks', () => {
    const s = newGame();
    // Treasure er først åben, når en kiste er fundet, og engangskøbene viser sig, når Abilities er åbne.
    s.lifetime.chests = 1;
    s.dungeon.record = unlockFloor('abilities');
    for (const d of SHOP.filter(x => !x.loop2)) {
      max(s, d.id);
      expect(s.shop[d.id]).toBe(d.max);
      expect(shopMaxed(s, d.id)).toBe(true);
      expect(canBuyShop(s, d.id)).toBe(false);
    }
    expect(shopAffordable(s)).toBe(0);
  });

  it('gør tempoet hurtigere, men aldrig for hurtigt', () => {
    const s = newGame(), h = s.heroes[0]!;
    expect([walkTime(s, h), respawnTime(s), walkHeal(s)]).toEqual([WALK_TIME, RESPAWN_TIME, WALK_HEAL]);
    max(s, 'stride'); max(s, 'recovery'); max(s, 'rest');
    expect(walkTime(s, h)).toBeCloseTo(1, 5);
    expect(respawnTime(s)).toBeCloseTo(2, 5);
    expect(walkHeal(s)).toBeCloseTo(0.26, 5);
  });

  it('Stride giver flere kills i minuttet uden at koste heling', () => {
    const a = newGame(), b = newGame();
    max(b, 'stride'); b.gold = new Decimal(0);
    const ea = estimate(a, a.heroes[0]!, 'slime'), eb = estimate(b, b.heroes[0]!, 'slime');
    expect(eb.killsPerMinute).toBeGreaterThan(ea.killsPerMinute * 1.25);
    // Helten heler lige meget pr. tur, uanset hvor lang turen er.
    for (const s of [a, b]) {
      const h = s.heroes[0]!;
      tick(s, 0.05);
      h.fight = { mode: 'farm', boss: null, floor: 0, phase: 'walk', timer: walkTime(s, h), hp: 10, atk: 0, enemy: null, next: null };
      for (let i = 0; i < 400 && h.fight.phase === 'walk'; i++) tick(s, 0.01);
      expect(h.fight.hp).toBeCloseTo(10 + heroStats(s, h).maxHp * WALK_HEAL, 0);
    }
  });

  it('Bounty giver mere Gold pr. kill', () => {
    const s = newGame();
    max(s, 'bounty'); s.gold = new Decimal(0);
    expect(goldMult(s)).toBeCloseTo(2, 5);
    const ev: GameEvent[] = [];
    advance(s, 30, undefined, ev);
    const kill = ev.find(e => e.t === 'kill');
    expect(kill && kill.t === 'kill' && kill.gold).toBeCloseTo(mobDef('slime').gold * 2, 5);
  });

  it('Sharpen og Toughen ganger Damage og Health', () => {
    const s = newGame(), base = heroStats(s, s.heroes[0]!);
    max(s, 'sharpen'); max(s, 'toughen');
    const up = heroStats(s, s.heroes[0]!);
    expect(up.damage / base.damage).toBeCloseTo(1.3, 5);
    expect(up.maxHp / base.maxHp).toBeCloseTo(1.3, 5);
  });

  it('viser sig, når dens floor i dungeonen er klaret, og bliver ved med at være åben', () => {
    const s = newGame(2);
    expect(shopUnlocked(s)).toBe(false);
    // Gold alene åbner den ikke længere.
    advance(s, 240);
    expect(s.lifetime.gold).toBeGreaterThan(25);
    expect(shopUnlocked(s)).toBe(false);
    s.dungeon.record = unlockFloor('shop');
    expect(shopUnlocked(s)).toBe(true);
    // Den, der har købt noget, beholder den.
    expect(SHOP.some(d => buyShop(s, d.id))).toBe(true);
    s.dungeon.record = 0;
    expect(shopUnlocked(s)).toBe(true);
  });

  it('gemmes sammen med resten', () => {
    const s = rich(newGame());
    buyShop(s, 'stride'); buyShop(s, 'stride'); buyShop(s, 'bounty');
    s.lifetime.gold = 4321;
    const r = fromSave(JSON.stringify(toSave(s, 1)))!.state;
    expect(r.shop).toEqual(s.shop);
    expect(r.lifetime.gold).toBe(4321);
    // Et gem fra før shoppen får en tom shop.
    const old = toSave(s, 1);
    delete old.state.shop;
    expect(fromSave(old)!.state.shop).toEqual(newGame().shop);
  });
});
