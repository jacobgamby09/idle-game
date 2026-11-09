/* Vogteren: kerne-logik uden DOM. Bruges af både spillet og balance-simulatoren. */
(function (root) {
  'use strict';

  const TICK = 0.05;
  const WALK = 0.7;
  const FIGHTS = 4;            // kampe pr. stage
  const STAGES = 5;            // stages pr. zone, boss er sidste kamp i stage 5
  const SPD_CAP = 5;
  const DEATH_PAUSE = 1.4;
  const OFFLINE_CAP = 8 * 3600;
  const VOGTER_TIME = 15;

  const STATS = [
    { id: 'sty', name: 'Styrke',    short: 'STY', desc: '+2 skade pr. point' },
    { id: 'vit', name: 'Vitalitet', short: 'VIT', desc: '+12 liv pr. point' },
    { id: 'smi', name: 'Smidighed', short: 'SMI', desc: '+3 % angrebshastighed pr. point' },
    { id: 'hel', name: 'Held',      short: 'HEL', desc: '+3 % dropchance og +2 % guld pr. point' },
  ];

  const ZONES = [
    { id: 1, name: 'Engen',       mat: 'skind',    matName: 'Skind' },
    { id: 2, name: 'Skoven',      mat: 'harpiks',  matName: 'Harpiks' },
    { id: 3, name: 'Hulerne',     mat: 'malm',     matName: 'Malm' },
    { id: 4, name: 'Ruinerne',    mat: 'runesten', matName: 'Runesten' },
    { id: 5, name: 'Mosen',       mat: 'krystal',  matName: 'Sumpkrystal' },
    { id: 6, name: 'Askeørkenen', mat: 'gloed',    matName: 'Glød' },
  ];
  const MATS = ZONES.map(z => z.mat);

  // Hvert materiale har sit eget spor i Værkstedet, så gamle zoner bliver ved at være værd at farme.
  const WORKSHOP = [
    { id: 'skind',    name: 'Læderarbejde', desc: '+10 % liv',            mat: 'skind' },
    { id: 'harpiks',  name: 'Buestreng',    desc: '+5 % angrebshastighed', mat: 'harpiks' },
    { id: 'malm',     name: 'Smedning',     desc: '+10 % skade',           mat: 'malm' },
    { id: 'runesten', name: 'Runer',        desc: '+8 % dropchance',       mat: 'runesten' },
    { id: 'krystal',  name: 'Alkymi',       desc: '+10 % XP',              mat: 'krystal' },
    { id: 'gloed',    name: 'Esse',         desc: '+10 % guld',            mat: 'gloed' },
  ];

  // Boss-trofæer overlever Kollaps. Hver zone giver sin egen bonus, maks 10 pr. zone.
  const TROPHIES = [
    { zone: 1, desc: '+4 % liv',              key: 'hp',   per: 0.04 },
    { zone: 2, desc: '+4 % skade',            key: 'dmg',  per: 0.04 },
    { zone: 3, desc: '+3 % angrebshastighed', key: 'spd',  per: 0.03 },
    { zone: 4, desc: '+5 % dropchance',       key: 'drop', per: 0.05 },
    { zone: 5, desc: '+5 % XP',               key: 'xp',   per: 0.05 },
    { zone: 6, desc: '+5 % guld',             key: 'gold', per: 0.05 },
  ];

  const RARITY = [
    { id: 0, name: 'Almindelig', mult: 1.0, w: 70 },
    { id: 1, name: 'Magisk',     mult: 1.5, w: 22 },
    { id: 2, name: 'Sjælden',    mult: 2.3, w: 7 },
    { id: 3, name: 'Episk',      mult: 3.6, w: 1 },
  ];
  const SLOTS = [
    { id: 'vaaben',   name: 'Våben',    noun: 'Klinge', base: 0.18, stat: 'skade' },
    { id: 'rustning', name: 'Rustning', noun: 'Brynje', base: 0.18, stat: 'liv' },
    { id: 'amulet',   name: 'Amulet',   noun: 'Amulet', base: 0.06, stat: 'angrebshastighed' },
  ];

  const VOGTER = [
    { lvl: 1, id: 'lejre', title: 'Lejre', text: 'Klarede zoner kan få en lejr, der producerer guld og materialer af sig selv, også offline.' },
    { lvl: 2, id: 'elite', title: 'Elite-fjender', text: 'Sjældne elite-fjender med eget loot table: garanteret udstyr og dobbelt materiale.' },
    { lvl: 3, id: 'helt2', title: 'Helt 2', text: 'En helt mere, der farmer en anden klaret zone samtidig.' },
    { lvl: 4, id: 'next', title: '???', text: 'Ikke med i prototypen endnu.' },
  ];

  const META = [
    { id: 'kraft',  name: 'Kraft',        max: 30, cost: l => Math.ceil(3 * Math.pow(1.75, l)), desc: '+25 % skade og liv.' },
    { id: 'laer',   name: 'Lærenem',      max: 20, cost: l => Math.ceil(2 * Math.pow(1.8, l)),  desc: '+25 % XP.' },
    { id: 'held',   name: 'Heldig',       max: 20, cost: l => Math.ceil(3 * Math.pow(1.9, l)),  desc: '+15 % dropchance.' },
    { id: 'point',  name: 'Talent',       max: 3,  cost: l => [8, 30, 120][l],                  desc: '+1 stat point pr. level.' },
    { id: 'genvej', name: 'Genvej',       max: 4,  cost: l => [6, 20, 70, 250][l],               desc: 'Hver ny cyklus starter 10 levels højere.' },
    { id: 'auto',   name: 'Auto-fordeling', max: 1, cost: () => 3,                               desc: 'Fordeler nye stat points efter dine valg.' },
    { id: 'speed',  name: 'Spillehastighed', max: 2, cost: l => [5, 30][l],                      desc: 'Låser ×2 op, derefter ×4.' },
    { id: 'lejrhold', name: 'Faste lejre', max: 1, cost: () => 25, desc: 'Lejre overlever Kollaps.', req: S => S.vogter.unlocked.lejre },
  ];
  const META_BY = Object.fromEntries(META.map(m => [m.id, m]));

  // ---------- tal pr. zone ----------
  const zGold = z => 3 * Math.pow(1.9, z - 1);
  const zXp = z => 2 * Math.pow(1.75, z - 1);
  const zSoul = z => 0.04 * Math.pow(2.2, z - 1);
  const xpNeed = L => 8 * Math.pow(1.16, L - 1);

  function rand(a, b) { return a + Math.random() * (b - a); }
  function pick(weights) {
    let t = 0; for (const w of weights) t += w;
    let r = Math.random() * t;
    for (let i = 0; i < weights.length; i++) { r -= weights[i]; if (r <= 0) return i; }
    return weights.length - 1;
  }

  // ---------- tilstand ----------
  function freshCycle(S) {
    S.level = 1; S.xp = 0; S.points = 0;
    S.alloc = { sty: 0, vit: 0, smi: 0, hel: 0 };
    S.gold = 0;
    S.mats = Object.fromEntries(MATS.map(m => [m, 0]));
    S.gear = { vaaben: null, rustning: null, amulet: null };
    S.work = Object.fromEntries(WORKSHOP.map(w => [w.id, 0]));
    if (!(S.meta.lejrhold && S.camps)) S.camps = {};
    S.cleared = 0;
    const g = lvl(S, 'genvej');
    if (g) { S.level = 1 + 10 * g; S.points = (S.level - 1) * pointsPerLevel(S); autoAllocate(S); }
    S.pending = 0;
    S.push = true;
    S.lanes = [newLane(S, Math.min(S.cleared + 1, ZONES.length))];
    if (S.vogter.unlocked.helt2) S.lanes.push(newLane(S, Math.max(1, S.cleared)));
  }

  function newState() {
    const S = {
      v: 1,
      souls: 0, kollaps: 0,
      meta: {},
      trophies: {},
      vogter: { lvl: 1, dmg: 0, unlocked: {} },
      autoStats: { sty: true, vit: true, smi: false, hel: false },
      maxCleared: 0,
      stats: { kills: 0, deaths: 0, bosses: 0, playTime: 0, drops: 0 },
      settings: { speed: 1, sound: true },
      rate: null,
      log: [],
      lastSeen: Date.now(),
    };
    freshCycle(S);
    return S;
  }

  function lvl(S, id) { return S.meta[id] || 0; }

  function newLane(S, zone) {
    return { zone, stage: 1, fight: 0, hp: 1e9, atk: 0, ab: { fire: 0, stun: 0 }, enemy: null,
      phase: 'walk', walk: WALK, dead: 0, dist: 0, time: 0, vt: 0, fails: 0 };
  }

  // ---------- helten ----------
  function trophyBonus(S, key) {
    let b = 0;
    for (const t of TROPHIES) if (t.key === key) b += (S.trophies[t.zone] || 0) * t.per;
    return b;
  }
  function gearVal(S, slot) { return S.gear[slot] ? S.gear[slot].val : 0; }

  function hero(S, laneIdx) {
    const a = S.alloc, k = 1 + 0.25 * lvl(S, 'kraft');
    const share = laneIdx ? 0.6 : 1;
    const dmg = (5 + 2 * a.sty) * (1 + gearVal(S, 'vaaben')) * (1 + 0.1 * S.work.malm) * k * (1 + trophyBonus(S, 'dmg')) * share;
    const maxHp = (50 + 12 * a.vit) * (1 + gearVal(S, 'rustning')) * (1 + 0.1 * S.work.skind) * k * (1 + trophyBonus(S, 'hp')) * share;
    const spd = 1.0 * (1 + 0.03 * a.smi + gearVal(S, 'amulet') + 0.05 * S.work.harpiks + trophyBonus(S, 'spd'));
    return {
      dmg, maxHp, spd,
      fill: Math.min(spd, SPD_CAP), over: Math.max(1, spd / SPD_CAP),
      crit: 0.05, critMult: 2,
      drop: 1 + 0.03 * a.hel + 0.15 * lvl(S, 'held') + 0.08 * S.work.runesten + trophyBonus(S, 'drop'),
      gold: 1 + 0.02 * a.hel + 0.1 * S.work.gloed + trophyBonus(S, 'gold'),
      xp: 1 + 0.25 * lvl(S, 'laer') + 0.1 * S.work.krystal + trophyBonus(S, 'xp'),
    };
  }
  function pointsPerLevel(S) { return 3 + lvl(S, 'point'); }

  function allocate(S, id, n) {
    n = Math.min(n, S.points);
    if (n <= 0) return 0;
    S.alloc[id] += n; S.points -= n;
    return n;
  }
  function autoAllocate(S) {
    if (!lvl(S, 'auto')) return;
    const ids = STATS.map(s => s.id).filter(id => S.autoStats[id]);
    if (!ids.length) return;
    let i = 0;
    while (S.points > 0) { S.alloc[ids[i % ids.length]]++; S.points--; i++; }
  }

  function gainXp(S, amt, ev) {
    S.xp += amt;
    while (S.xp >= xpNeed(S.level)) {
      S.xp -= xpNeed(S.level);
      S.level++;
      S.points += pointsPerLevel(S);
      if (ev) ev.push({ t: 'level', level: S.level });
    }
    autoAllocate(S);
  }

  // ---------- fjender og loot ----------
  function isBoss(lane) { return lane.stage === STAGES && lane.fight === FIGHTS - 1; }

  function makeEnemy(S, lane) {
    const z = lane.zone, g = (z - 1) * STAGES + (lane.stage - 1);
    const f = 1 + 0.05 * lane.fight;
    const boss = isBoss(lane);
    const elite = !boss && S.vogter.unlocked.elite && Math.random() < 0.06;
    const hpM = boss ? 5 : elite ? 3 : 1, dmgM = boss ? 1.7 : elite ? 1.3 : 1;
    const hp = 18 * Math.pow(1.24, g) * f * hpM;
    return {
      hp, maxHp: hp,
      dmg: 3.5 * Math.pow(1.19, g) * f * dmgM,
      spd: (0.8 + 0.02 * (z - 1)) * (boss ? 0.8 : 1),
      atk: 0, boss, elite, seed: Math.random(),
    };
  }

  function rollGear(z, minRarity) {
    const slot = SLOTS[Math.floor(Math.random() * SLOTS.length)];
    let r = pick(RARITY.map(x => x.w));
    if (r < minRarity) r = minRarity;
    const rar = RARITY[r];
    const val = slot.base * Math.pow(1.6, z - 1) * rar.mult * rand(0.9, 1.1);
    return { slot: slot.id, zone: z, rarity: r, val, name: rar.name + ' ' + slot.noun };
  }

  function giveGear(S, item, ev) {
    const cur = S.gear[item.slot];
    if (!cur || item.val > cur.val) {
      S.gear[item.slot] = item;
      if (ev) ev.push({ t: 'equip', item, old: cur });
      return true;
    }
    const g = Math.ceil(zGold(item.zone) * 4 * (1 + item.rarity));
    S.gold += g;
    return false;
  }

  // Loot table: normale fjender, elite og boss har hver deres tabel.
  function rollLoot(S, lane, e, h, ev) {
    const z = lane.zone, zone = ZONES[z - 1];
    const drops = [];
    const gold = Math.ceil(zGold(z) * h.gold * (e.boss ? 8 : e.elite ? 3 : 1) * rand(0.8, 1.2));
    S.gold += gold;
    drops.push({ kind: 'gold', amt: gold });
    const matChance = (e.boss ? 1 : e.elite ? 1 : 0.22) * h.drop;
    if (Math.random() < Math.min(1, matChance)) {
      const amt = e.boss ? 4 + Math.floor(Math.random() * 3) : e.elite ? 2 : 1;
      S.mats[zone.mat] += amt;
      drops.push({ kind: 'mat', mat: zone.mat, name: zone.matName, amt });
    }
    const gearChance = e.boss ? 1 : e.elite ? 1 : 0.03 * h.drop;
    if (Math.random() < gearChance) {
      const item = rollGear(z, e.boss || e.elite ? 1 : 0);
      const kept = giveGear(S, item, ev);
      S.stats.drops++;
      drops.push({ kind: 'gear', item, kept });
    }
    if (e.boss && Math.random() < Math.min(0.5, 0.08 * (1 + (h.drop - 1) * 0.5))) {
      const n = S.trophies[z] || 0;
      if (n < 10) {
        S.trophies[z] = n + 1;
        drops.push({ kind: 'trophy', zone: z });
        if (ev) ev.push({ t: 'trophy', zone: z, n: n + 1 });
      }
    }
    if (ev) ev.push({ t: 'drop', lane: S.lanes.indexOf(lane), drops });
  }

  // ---------- simulationstik ----------
  function tick(S, dt, ev) {
    S.stats.playTime += dt;
    tickCamps(S, dt);
    for (let i = 0; i < S.lanes.length; i++) tickLane(S, i, dt, ev);
  }

  function tickCamps(S, dt) {
    for (const z in S.camps) {
      const c = S.camps[z];
      if (!c) continue;
      const zi = +z;
      S.gold += zGold(zi) * 0.08 * c * dt;
      S.mats[ZONES[zi - 1].mat] += 0.03 * c * dt;
    }
  }

  function tickLane(S, i, dt, ev) {
    const lane = S.lanes[i];
    const h = hero(S, i);
    lane.time += dt;
    if (lane.hp > h.maxHp) lane.hp = h.maxHp;

    if (lane.phase === 'dead') {
      lane.dead -= dt;
      if (lane.dead <= 0) {
        let z = lane.zone, back = false;
        if (i === 0 && S.push && lane.fails >= 3 && z > 1) { z--; back = true; }
        const fails = back ? 0 : lane.fails;
        Object.assign(lane, newLane(S, z), { hp: h.maxHp, dist: lane.dist, fails });
        if (ev) ev.push({ t: 'respawn', lane: i, back, zone: z });
      }
      return;
    }

    if (lane.phase === 'vogter') { tickVogter(S, lane, h, dt, ev); return; }

    if (S.level >= 5) lane.ab.fire = Math.min(1, lane.ab.fire + dt / 5);
    if (S.level >= 12) lane.ab.stun = Math.min(1, lane.ab.stun + dt / 8);

    if (lane.phase === 'walk') {
      lane.dist += dt;
      lane.hp = Math.min(h.maxHp, lane.hp + h.maxHp * 0.05 * dt);
      lane.walk -= dt;
      if (lane.walk <= 0) { lane.enemy = makeEnemy(S, lane); lane.phase = 'fight'; lane.atk = 0; }
      return;
    }

    const e = lane.enemy;
    lane.atk += h.fill * dt;
    while (lane.atk >= 1 && e.hp > 0) { lane.atk -= 1; strike(lane, h, h.dmg * h.over, ev, i, 'atk'); }
    if (S.level >= 5 && lane.ab.fire >= 1 && e.hp > 0) { lane.ab.fire = 0; strike(lane, h, h.dmg * 3, ev, i, 'fire'); }
    if (S.level >= 12 && lane.ab.stun >= 1 && e.hp > 0) { lane.ab.stun = 0; e.atk = Math.max(-0.4, e.atk - 0.6); if (ev) ev.push({ t: 'stun', lane: i }); }

    if (e.hp <= 0) { onKill(S, lane, i, e, h, ev); return; }

    e.atk += e.spd * dt;
    while (e.atk >= 1) {
      e.atk -= 1;
      lane.hp -= e.dmg;
      if (ev) ev.push({ t: 'hurt', lane: i, dmg: e.dmg });
    }
    if (lane.hp <= 0) {
      lane.hp = 0; lane.phase = 'dead'; lane.dead = DEATH_PAUSE; lane.fails++;
      S.stats.deaths++;
      if (ev) ev.push({ t: 'death', lane: i, zone: lane.zone, stage: lane.stage });
    }
  }

  function strike(lane, h, base, ev, i, kind) {
    const crit = Math.random() < h.crit;
    const d = base * (crit ? h.critMult : 1);
    lane.enemy.hp -= d;
    if (ev) ev.push({ t: 'hit', lane: i, dmg: d, crit, kind });
  }

  function onKill(S, lane, i, e, h, ev) {
    S.stats.kills++;
    if (e.boss) S.stats.bosses++;
    const z = lane.zone;
    gainXp(S, zXp(z) * (e.boss ? 6 : e.elite ? 3 : 1) * h.xp * (i ? 0.5 : 1), ev);
    S.pending += zSoul(z) * (e.boss ? 25 : e.elite ? 3 : 1);
    rollLoot(S, lane, e, h, ev);
    if (ev) ev.push({ t: 'kill', lane: i, boss: e.boss, elite: e.elite });
    lane.enemy = null;
    lane.fight++;
    if (lane.fight >= FIGHTS) { lane.fight = 0; lane.stage++; }
    if (lane.stage > STAGES) {
      // zone klaret
      const first = z > S.cleared;
      if (first) { S.cleared = z; if (z > S.maxCleared) S.maxCleared = z; }
      if (ev) ev.push({ t: 'clear', lane: i, zone: z, first });
      lane.stage = 1; lane.fight = 0; lane.fails = 0;
      if (i === 0 && S.push && z < ZONES.length && S.cleared >= z) lane.zone = z + 1;
    }
    lane.phase = 'walk'; lane.walk = WALK;
  }

  // ---------- Vogteren ----------
  function vogterHp(v) { return 1500 * Math.pow(4, v - 1); }
  function vogterArmor(v) { return 6 * Math.pow(2.4, v - 1); }
  function vogterHit(S) {
    const h = hero(S, 0);
    return Math.max(0, h.dmg - vogterArmor(S.vogter.lvl)) * h.over;
  }
  function canChallenge(S) {
    return S.cleared >= 1 && S.lanes[0].phase !== 'vogter' && S.lanes[0].phase !== 'dead' && S.vogter.lvl <= 3;
  }
  function challenge(S) {
    if (!canChallenge(S)) return false;
    const lane = S.lanes[0];
    lane.enemy = null; lane.phase = 'vogter'; lane.vt = VOGTER_TIME; lane.atk = 0; lane.vdealt = 0;
    return true;
  }
  function tickVogter(S, lane, h, dt, ev) {
    lane.vt -= dt;
    lane.atk += h.fill * dt;
    const armor = vogterArmor(S.vogter.lvl);
    while (lane.atk >= 1) {
      lane.atk -= 1;
      const crit = Math.random() < h.crit;
      const d = Math.max(0, h.dmg - armor) * h.over * (crit ? h.critMult : 1);
      S.vogter.dmg += d; lane.vdealt += d;
      if (ev) ev.push({ t: 'vhit', dmg: d, crit });
      if (S.vogter.dmg >= vogterHp(S.vogter.lvl)) {
        const u = VOGTER.find(x => x.lvl === S.vogter.lvl);
        S.vogter.dmg = 0;
        S.vogter.lvl++;
        if (u && u.id !== 'next') {
          S.vogter.unlocked[u.id] = true;
          if (u.id === 'helt2' && S.lanes.length < 2) S.lanes.push(newLane(S, Math.max(1, S.cleared)));
        }
        if (ev) ev.push({ t: 'vogter', u });
        lane.vt = 0;
        break;
      }
    }
    if (lane.vt <= 0) {
      if (ev) ev.push({ t: 'vend', dealt: lane.vdealt });
      Object.assign(lane, { phase: 'walk', walk: WALK, stage: 1, fight: 0, enemy: null, atk: 0 });
    }
  }

  // ---------- lejre og værksted ----------
  function workCost(S, id) {
    const l = S.work[id];
    return { gold: Math.ceil(25 * Math.pow(1.7, l)), mat: Math.ceil(3 * Math.pow(1.45, l)) };
  }
  function canWork(S, id) {
    const w = WORKSHOP.find(x => x.id === id), c = workCost(S, id);
    return S.gold >= c.gold && S.mats[w.mat] >= c.mat;
  }
  function buyWork(S, id) {
    if (!canWork(S, id)) return false;
    const w = WORKSHOP.find(x => x.id === id), c = workCost(S, id);
    S.gold -= c.gold; S.mats[w.mat] -= c.mat; S.work[id]++;
    return true;
  }
  function campCost(S, z) {
    const l = S.camps[z] || 0;
    return { gold: Math.ceil(80 * Math.pow(2.4, z - 1) * Math.pow(2.1, l)), mat: Math.ceil(8 * Math.pow(1.6, l)) };
  }
  function canCamp(S, z) {
    if (!S.vogter.unlocked.lejre || z > S.cleared) return false;
    const c = campCost(S, z);
    return S.gold >= c.gold && S.mats[ZONES[z - 1].mat] >= c.mat;
  }
  function buyCamp(S, z) {
    if (!canCamp(S, z)) return false;
    const c = campCost(S, z);
    S.gold -= c.gold; S.mats[ZONES[z - 1].mat] -= c.mat;
    S.camps[z] = (S.camps[z] || 0) + 1;
    return true;
  }

  // ---------- Kollaps ----------
  function kollapsUnlocked(S) { return S.maxCleared >= 3 || S.kollaps > 0; }
  function kollapsGain(S) { return Math.floor(S.pending); }
  function kollaps(S) {
    const g = kollapsGain(S);
    if (!kollapsUnlocked(S) || g < 1) return 0;
    S.souls += g; S.kollaps++;
    freshCycle(S);
    return g;
  }
  function canMeta(S, id) {
    const m = META_BY[id], l = lvl(S, id);
    if (l >= m.max) return false;
    if (m.req && !m.req(S)) return false;
    return S.souls >= m.cost(l);
  }
  function buyMeta(S, id) {
    if (!canMeta(S, id)) return false;
    S.souls -= META_BY[id].cost(lvl(S, id));
    S.meta[id] = lvl(S, id) + 1;
    if (id === 'auto') autoAllocate(S);
    return true;
  }
  function maxSpeed(S) { return [1, 2, 4][lvl(S, 'speed')]; }

  function setZone(S, laneIdx, z) {
    const lane = S.lanes[laneIdx];
    if (!lane || lane.phase === 'vogter') return false;
    const maxZ = laneIdx === 0 ? Math.min(S.cleared + 1, ZONES.length) : Math.max(1, S.cleared);
    if (z < 1 || z > maxZ) return false;
    Object.assign(lane, { zone: z, stage: 1, fight: 0, enemy: null, phase: 'walk', walk: WALK, atk: 0 });
    return true;
  }

  // ---------- offline ----------
  // Vi måler indtjeningen pr. sekund og bruger den, når spilleren er væk.
  function snapshotIncome(S) {
    return { gold: S.gold, xp: totalXp(S), pending: S.pending, mats: Object.assign({}, S.mats), t: S.stats.playTime };
  }
  function totalXp(S) { let x = S.xp; for (let l = 1; l < S.level; l++) x += xpNeed(l); return x; }
  function updateRate(S, a) {
    const b = snapshotIncome(S), dt = b.t - a.t;
    if (dt < 5) return;
    const r = { gold: Math.max(0, b.gold - a.gold) / dt, xp: Math.max(0, b.xp - a.xp) / dt, pending: Math.max(0, b.pending - a.pending) / dt, mats: {} };
    for (const m of MATS) r.mats[m] = Math.max(0, b.mats[m] - a.mats[m]) / dt;
    if (!S.rate) S.rate = r;
    else {
      const k = 0.3, o = S.rate;
      S.rate = { gold: o.gold * (1 - k) + r.gold * k, xp: o.xp * (1 - k) + r.xp * k, pending: o.pending * (1 - k) + r.pending * k, mats: {} };
      for (const m of MATS) S.rate.mats[m] = (o.mats[m] || 0) * (1 - k) + r.mats[m] * k;
    }
  }
  function offline(S, seconds) {
    const s = Math.min(OFFLINE_CAP, Math.max(0, seconds));
    const res = { seconds: s, capped: seconds > OFFLINE_CAP, gold: 0, xp: 0, souls: 0, mats: {}, levels: 0 };
    if (s < 1) return res;
    const r = S.rate || { gold: 0, xp: 0, pending: 0, mats: {} };
    const before = { gold: S.gold, mats: Object.assign({}, S.mats), level: S.level, pending: S.pending };
    S.gold += r.gold * s;
    for (const m of MATS) S.mats[m] += (r.mats[m] || 0) * s;
    S.pending += r.pending * s;
    tickCamps(S, s);
    gainXp(S, r.xp * s, null);
    res.gold = S.gold - before.gold; res.souls = S.pending - before.pending; res.levels = S.level - before.level;
    for (const m of MATS) { const d = S.mats[m] - before.mats[m]; if (d >= 1) res.mats[m] = d; }
    return res;
  }

  // ---------- gem/indlæs ----------
  function serialize(S) { S.lastSeen = Date.now(); return JSON.stringify(S); }
  function deserialize(str) {
    const o = JSON.parse(str);
    const base = newState();
    if (!o || o.v !== 1) return base;
    const S = Object.assign(base, o);
    for (const k of ['alloc', 'stats', 'settings', 'autoStats', 'vogter']) S[k] = Object.assign(newState()[k], o[k] || {});
    S.mats = Object.assign(Object.fromEntries(MATS.map(m => [m, 0])), o.mats || {});
    S.work = Object.assign(Object.fromEntries(WORKSHOP.map(w => [w.id, 0])), o.work || {});
    if (!Array.isArray(S.lanes) || !S.lanes.length) S.lanes = [newLane(S, 1)];
    return S;
  }

  const Core = {
    TICK, WALK, FIGHTS, STAGES, SPD_CAP, OFFLINE_CAP, VOGTER_TIME, DEATH_PAUSE,
    STATS, ZONES, MATS, WORKSHOP, TROPHIES, RARITY, SLOTS, VOGTER, META, META_BY,
    newState, hero, lvl, pointsPerLevel, allocate, autoAllocate, xpNeed, isBoss, tick,
    vogterHp, vogterArmor, vogterHit, canChallenge, challenge,
    workCost, canWork, buyWork, campCost, canCamp, buyCamp,
    kollapsUnlocked, kollapsGain, kollaps, canMeta, buyMeta, maxSpeed, setZone,
    snapshotIncome, updateRate, offline, serialize, deserialize, zGold, zXp, zSoul, trophyBonus,
  };
  root.Core = Core;
  if (typeof module !== 'undefined' && module.exports) module.exports = Core;
})(typeof window !== 'undefined' ? window : globalThis);
