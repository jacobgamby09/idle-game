/* Rulleridder: kerne-logik uden DOM. Bruges af både spillet og balance-simulatoren. */
(function (root) {
  'use strict';

  const TICK = 0.05;
  const WALK_TIME = 0.8;
  const PER_STAGE = 5;
  const SPD_CAP = 5;
  const OFFLINE_CAP = 8 * 3600;
  const DEATH_PAUSE = 1.6;

  const STATS = [
    { id: 'hp',   name: 'HP',   per: 0.04,  fmt: v => '+' + pct(v) + ' liv' },
    { id: 'dmg',  name: 'DMG',  per: 0.04,  fmt: v => '+' + pct(v) + ' skade' },
    { id: 'spd',  name: 'SPD',  per: 0.015,  fmt: v => '+' + pct(v) + ' angrebshastighed', req: 'spd' },
    { id: 'crit', name: 'KRIT', per: 0.002, fmt: v => '+' + pct(v) + ' krit-chance', req: 'crit' },
    { id: 'reg',  name: 'REG',  per: 0.0005, fmt: v => pct(v, 1) + ' liv pr. sekund', req: 'reg' },
  ];
  const STAT = Object.fromEntries(STATS.map(s => [s.id, s]));

  const COMBO = [0, 1, 2, 5, 15, 50];

  const MILESTONES = [
    { id: 'reel2', stage: 3,  title: 'Rulle 2', text: 'To ens i træk fra venstre giver ×2.' },
    { id: 'spd',   stage: 5,  title: 'SPD-symbol og 3. position', text: 'Angrebshastighed kan lægges på rullerne, og hver rulle får en position mere.' },
    { id: 'fire',  stage: 7,  title: 'Ild', text: 'Første ability: et slag på 3× DMG hvert 5. sekund.' },
    { id: 'hold',  stage: 10, title: 'Hold', text: 'Klik på en rulle efter et spin for at holde den til næste spin.' },
    { id: 'reel3', stage: 12, title: 'Rulle 3', text: 'Tre ens i træk giver ×5.' },
    { id: 'stun',  stage: 14, title: 'Stun', text: 'Skubber fjendens angrebsbjælke tilbage hvert 8. sekund.' },
    { id: 'crit',  stage: 16, title: 'KRIT-symbol', text: 'Krit-chance kan lægges på rullerne. Krit giver 2× skade.' },
    { id: 'reg',   stage: 18, title: 'REG-symbol og 4. position', text: 'Regeneration kan lægges på rullerne, og hver rulle får en position mere.' },
    { id: 'prestige', stage: 20, title: 'Kollaps', text: 'Byt dine rulle-stats for Skår, som bygger selve maskinen ud.' },
    { id: 'reel4', stage: 25, title: 'Rulle 4', text: 'Fire ens i træk giver ×15.' },
    { id: 'haste', stage: 30, title: 'Haste', text: 'Fylder angrebsbjælken dobbelt så hurtigt i 2,5 sekunder hvert 10. sekund.' },
  ];

  const SHOP = [
    ...STATS.map(s => ({
      id: 'lvl_' + s.id, name: s.name + '-symbol', max: 25, group: 'Symboler',
      cost: l => Math.ceil(2 * Math.pow(1.9, l)),
      desc: 'Hvert ' + s.name + '-point giver 50 % mere.',
      req: S => !s.req || S.unlocked[s.req],
    })),
    { id: 'spinBonus', name: 'Flere spins', max: 10, group: 'Maskinen', cost: l => Math.ceil(3 * Math.pow(2.4, l)), desc: '+50 % spins pr. run.' },
    { id: 'wild', name: 'Wild-symbol', max: 3, group: 'Maskinen', cost: l => 8 * Math.pow(3, l), desc: 'Tæller som ethvert symbol i en combo. Læg det på en rulle.' },
    { id: 'nudge', name: 'Nudge', max: 4, group: 'Maskinen', cost: l => 5 * Math.pow(2, l), desc: 'Ryk en rulle ét felt efter et manuelt spin. 1 ladning pr. 5 spins.' },
    { id: 'pos', name: 'Ekstra position', max: 2, group: 'Maskinen', cost: l => [20, 90][l], desc: 'Alle ruller får en position mere.' },
    { id: 'reel5', name: 'Rulle 5', max: 1, group: 'Maskinen', cost: () => 60, desc: 'Fem ens i træk giver ×50.', req: S => S.unlocked.reel4 },
    { id: 'auto', name: 'Auto-spin', max: 1, group: 'Komfort', cost: () => 5, desc: 'Spinner af sig selv, mens du har spins.' },
    { id: 'speed', name: 'Spillehastighed', max: 2, group: 'Komfort', cost: l => [4, 30][l], desc: 'Låser ×2 op, derefter ×4.' },
  ];
  const SHOP_BY = Object.fromEntries(SHOP.map(s => [s.id, s]));

  function pct(v, d) { return (v * 100).toFixed(d == null ? 0 : d) + ' %'; }

  // ---------- tilstand ----------
  function newState() {
    const S = {
      v: 1,
      spins: 0,
      pts: { hp: 0, dmg: 0, spd: 0, crit: 0, reg: 0 },
      best: 1,
      cycleBest: 1,
      shards: 0,
      prestiges: 0,
      up: {},
      unlocked: {},
      reels: [['hp', 'dmg']],
      nudges: 0,
      nudgeProg: 0,
      spinRate: 0,
      stats: { runs: 0, kills: 0, totalSpins: 0, bestCombo: 0, playTime: 0 },
      settings: { speed: 1, auto: false, sound: true },
      log: [],
      lastSeen: Date.now(),
      run: null,
    };
    S.run = newRun(S);
    return S;
  }

  function lvl(S, id) { return S.up[id] || 0; }

  function reelCount(S) {
    return 1 + (S.unlocked.reel2 ? 1 : 0) + (S.unlocked.reel3 ? 1 : 0) + (S.unlocked.reel4 ? 1 : 0) + lvl(S, 'reel5');
  }
  function posCount(S) {
    return 2 + (S.unlocked.spd ? 1 : 0) + (S.unlocked.reg ? 1 : 0) + lvl(S, 'pos');
  }
  function symbolsAvailable(S) {
    const list = STATS.filter(s => !s.req || S.unlocked[s.req]).map(s => s.id);
    if (lvl(S, 'wild') > 0) list.push('wild');
    return list;
  }
  function wildsPlaced(S) {
    let n = 0;
    for (const r of S.reels) for (const s of r) if (s === 'wild') n++;
    return n;
  }

  // Sørger for, at rullerne har det rigtige antal og den rigtige længde.
  function syncReels(S) {
    const n = reelCount(S), p = posCount(S);
    while (S.reels.length < n) S.reels.push(S.reels[S.reels.length - 1].slice());
    S.reels.length = n;
    for (const r of S.reels) {
      while (r.length < p) r.push(r.length % 2 ? 'hp' : 'dmg');
      r.length = p;
    }
    const allowed = new Set(symbolsAvailable(S));
    let wildLeft = lvl(S, 'wild');
    for (const r of S.reels) {
      for (let i = 0; i < r.length; i++) {
        if (r[i] === 'wild') { if (wildLeft > 0) { wildLeft--; continue; } r[i] = 'dmg'; }
        if (!allowed.has(r[i])) r[i] = 'dmg';
      }
    }
  }

  // ---------- helt og fjender ----------
  function bonus(S, id) {
    return S.pts[id] * STAT[id].per * (1 + 0.5 * lvl(S, 'lvl_' + id));
  }

  function hero(S, run) {
    run = run || S.run;
    const lv = 1 + 0.06 * (run.level - 1);
    const spd = 1.0 * (1 + bonus(S, 'spd'));
    return {
      maxHp: 40 * lv * (1 + bonus(S, 'hp')),
      dmg: 6 * lv * (1 + bonus(S, 'dmg')),
      spd,
      fill: Math.min(spd, SPD_CAP),
      over: Math.max(1, spd / SPD_CAP),
      crit: Math.min(0.75, 0.05 + bonus(S, 'crit')),
      critMult: 2,
      reg: bonus(S, 'reg'),
    };
  }

  function makeEnemy(stage, idx) {
    const boss = idx === PER_STAGE - 1;
    const g = stage - 1;
    const f = 1 + 0.03 * idx;
    const hp = 14 * Math.pow(1.30, g) * f * (boss ? 4 : 1);
    return {
      hp, maxHp: hp,
      dmg: 3 * Math.pow(1.25, g) * f * (boss ? 1.6 : 1),
      spd: Math.min(1.6, 0.7 + 0.015 * g) * (boss ? 0.8 : 1),
      atk: 0, boss,
      seed: Math.random(),
    };
  }

  function xpNeed(level) { return 4 * Math.pow(1.25, level - 1); }

  function newRun(S) {
    const run = {
      stage: 1, idx: 0, kills: 0, level: 1, xp: 0,
      hp: 0, atk: 0, ab: { fire: 0, stun: 0, haste: 0 }, hasteT: 0,
      enemy: null, phase: 'walk', walk: WALK_TIME, dead: 0, time: 0, dist: 0, earned: 0,
    };
    run.hp = hero(S, run).maxHp;
    return run;
  }

  function spinsFor(S, run) {
    const p = (run.stage - 1) + run.idx / PER_STAGE;
    return Math.floor(3 * Math.pow(1 + p, 1.5) * (1 + 0.5 * lvl(S, 'spinBonus')));
  }

  function checkMilestones(S, ev) {
    for (const m of MILESTONES) {
      if (!S.unlocked[m.id] && S.best >= m.stage) {
        S.unlocked[m.id] = true;
        if (ev) ev.push({ t: 'unlock', m });
      }
    }
    syncReels(S);
  }

  function strike(S, h, base, ev, kind) {
    const crit = Math.random() < h.crit;
    const dmg = base * (crit ? h.critMult : 1);
    S.run.enemy.hp -= dmg;
    if (ev) ev.push({ t: 'hit', who: 'hero', dmg, crit, kind });
  }

  // ---------- simulationstik ----------
  function tick(S, dt, ev) {
    const run = S.run;
    run.time += dt;
    S.stats.playTime += dt;
    const h = hero(S, run);

    if (run.phase === 'dead') {
      run.dead -= dt;
      if (run.dead <= 0) {
        S.run = newRun(S);
        if (ev) ev.push({ t: 'newrun' });
      }
      return;
    }

    // abilities lader op hele tiden
    if (S.unlocked.fire) run.ab.fire = Math.min(1, run.ab.fire + dt / 5);
    if (S.unlocked.stun) run.ab.stun = Math.min(1, run.ab.stun + dt / 8);
    if (S.unlocked.haste) run.ab.haste = Math.min(1, run.ab.haste + dt / 10);
    if (run.hasteT > 0) run.hasteT -= dt;

    if (run.phase === 'walk') {
      run.dist += dt;
      run.hp = Math.min(h.maxHp, run.hp + h.maxHp * (0.04 + h.reg) * dt);
      run.walk -= dt;
      if (run.walk <= 0) {
        run.enemy = makeEnemy(run.stage, run.idx);
        run.phase = 'fight';
        run.atk = 0;
      }
      return;
    }

    // kamp
    const e = run.enemy;
    run.hp = Math.min(h.maxHp, run.hp + h.maxHp * h.reg * dt);

    if (S.unlocked.haste && run.ab.haste >= 1) { run.ab.haste = 0; run.hasteT = 2.5; if (ev) ev.push({ t: 'ability', id: 'haste' }); }
    run.atk += h.fill * (run.hasteT > 0 ? 2 : 1) * dt;
    while (run.atk >= 1 && e.hp > 0) { run.atk -= 1; strike(S, h, h.dmg * h.over, ev, 'atk'); }
    if (S.unlocked.fire && run.ab.fire >= 1 && e.hp > 0) { run.ab.fire = 0; strike(S, h, h.dmg * 3, ev, 'fire'); }
    if (S.unlocked.stun && run.ab.stun >= 1 && e.hp > 0) { run.ab.stun = 0; e.atk = Math.max(-0.4, e.atk - 0.6); if (ev) ev.push({ t: 'ability', id: 'stun' }); }

    if (e.hp <= 0) {
      run.kills++;
      S.stats.kills++;
      run.xp += run.stage * (e.boss ? 5 : 1);
      while (run.xp >= xpNeed(run.level)) {
        run.xp -= xpNeed(run.level);
        const before = hero(S, run).maxHp;
        run.level++;
        run.hp += hero(S, run).maxHp - before;
        if (ev) ev.push({ t: 'level', level: run.level });
      }
      if (ev) ev.push({ t: 'kill', boss: e.boss });
      run.idx++;
      if (run.idx >= PER_STAGE) {
        run.idx = 0;
        run.stage++;
        if (run.stage > S.best) { S.best = run.stage; checkMilestones(S, ev); }
        if (run.stage > S.cycleBest) S.cycleBest = run.stage;
        if (ev) ev.push({ t: 'stage', stage: run.stage });
      }
      run.enemy = null;
      run.phase = 'walk';
      run.walk = WALK_TIME;
      return;
    }

    e.atk += e.spd * dt;
    while (e.atk >= 1) {
      e.atk -= 1;
      run.hp -= e.dmg;
      if (ev) ev.push({ t: 'hit', who: 'enemy', dmg: e.dmg });
    }
    if (run.hp <= 0) die(S, ev);
  }

  function die(S, ev) {
    const run = S.run;
    run.hp = 0;
    run.phase = 'dead';
    run.dead = DEATH_PAUSE;
    const earned = spinsFor(S, run);
    run.earned = earned;
    S.spins += earned;
    S.stats.runs++;
    const rate = earned / Math.max(1, run.time + DEATH_PAUSE);
    S.spinRate = S.spinRate ? S.spinRate * 0.7 + rate * 0.3 : rate;
    if (ev) ev.push({ t: 'death', earned, stage: run.stage, idx: run.idx, level: run.level, time: run.time });
  }

  // ---------- slot-maskinen ----------
  function evaluate(syms) {
    const gains = {};
    let first = null, k = 0;
    for (const s of syms) {
      if (s === 'wild') { k++; continue; }
      if (first === null) { first = s; k++; continue; }
      if (s === first) { k++; continue; }
      break;
    }
    if (first === null) first = 'dmg';
    let start = 0, combo = null;
    if (k >= 2) {
      const mult = COMBO[Math.min(k, COMBO.length - 1)];
      gains[first] = k * mult;
      combo = { stat: first, k, mult, points: k * mult };
      start = k;
    }
    for (let i = start; i < syms.length; i++) {
      const s = syms[i];
      if (s === 'wild') continue;
      gains[s] = (gains[s] || 0) + 1;
    }
    return { gains, combo };
  }

  function addGains(S, gains, sign) {
    for (const id in gains) S.pts[id] = Math.max(0, S.pts[id] + gains[id] * (sign || 1));
  }

  // holds: array af positioner (eller null) pr. rulle
  function spin(S, holds) {
    if (S.spins < 1) return null;
    syncReels(S);
    S.spins--;
    S.stats.totalSpins++;
    const idxs = S.reels.map((r, i) => (holds && holds[i] != null) ? holds[i] : Math.floor(Math.random() * r.length));
    const syms = idxs.map((ix, i) => S.reels[i][ix]);
    const res = evaluate(syms);
    addGains(S, res.gains);
    if (res.combo && res.combo.k > S.stats.bestCombo) S.stats.bestCombo = res.combo.k;
    if (lvl(S, 'nudge') > 0) {
      S.nudgeProg++;
      if (S.nudgeProg >= 5) { S.nudgeProg = 0; S.nudges = Math.min(nudgeCap(S), S.nudges + 1); }
    }
    return { idxs, syms, gains: res.gains, combo: res.combo };
  }

  function nudgeCap(S) { return 1 + lvl(S, 'nudge'); }

  // Ryk rulle i et felt (dir = +1/-1) på det seneste resultat. Returnerer nyt resultat.
  function nudge(S, last, reel, dir) {
    if (!last || S.nudges < 1) return null;
    const r = S.reels[reel];
    const idxs = last.idxs.slice();
    idxs[reel] = (idxs[reel] + dir + r.length) % r.length;
    const syms = idxs.map((ix, i) => S.reels[i][ix]);
    const res = evaluate(syms);
    addGains(S, last.gains, -1);
    addGains(S, res.gains);
    S.nudges--;
    if (res.combo && res.combo.k > S.stats.bestCombo) S.stats.bestCombo = res.combo.k;
    return { idxs, syms, gains: res.gains, combo: res.combo };
  }

  function spinMany(S, n) {
    n = Math.min(n, Math.floor(S.spins));
    const sum = { n, gains: {}, combos: {}, best: null };
    for (let i = 0; i < n; i++) {
      const r = spin(S, null);
      for (const id in r.gains) sum.gains[id] = (sum.gains[id] || 0) + r.gains[id];
      if (r.combo) {
        sum.combos[r.combo.k] = (sum.combos[r.combo.k] || 0) + 1;
        if (!sum.best || r.combo.points > sum.best.points) sum.best = r.combo;
      }
    }
    return sum;
  }

  function odds(S, reel) {
    const r = S.reels[reel], o = {};
    for (const s of r) o[s] = (o[s] || 0) + 1 / r.length;
    return o;
  }

  // ---------- prestige og butik ----------
  function prestigeGain(S) {
    if (S.cycleBest < 20) return 0;
    return Math.floor(5 * Math.pow(1.25, S.cycleBest - 20));
  }

  function prestige(S) {
    const g = prestigeGain(S);
    if (g <= 0) return 0;
    S.shards += g;
    S.prestiges++;
    S.pts = { hp: 0, dmg: 0, spd: 0, crit: 0, reg: 0 };
    S.spins = 0;
    S.cycleBest = 1;
    S.run = newRun(S);
    return g;
  }

  function canBuy(S, id) {
    const it = SHOP_BY[id];
    const l = lvl(S, id);
    if (l >= it.max) return false;
    if (it.req && !it.req(S)) return false;
    return S.shards >= it.cost(l);
  }

  function buy(S, id) {
    if (!canBuy(S, id)) return false;
    const it = SHOP_BY[id];
    S.shards -= it.cost(lvl(S, id));
    S.up[id] = lvl(S, id) + 1;
    if (id === 'auto') S.settings.auto = true;
    syncReels(S);
    return true;
  }

  function maxSpeed(S) { return [1, 2, 4][lvl(S, 'speed')]; }

  // ---------- offline ----------
  function offline(S, seconds) {
    const s = Math.min(OFFLINE_CAP, Math.max(0, seconds));
    const gained = Math.floor(S.spinRate * s);
    S.spins += gained;
    return { seconds: s, gained, capped: seconds > OFFLINE_CAP };
  }

  // ---------- gem/indlæs ----------
  function serialize(S) {
    S.lastSeen = Date.now();
    return JSON.stringify(S);
  }
  function deserialize(str) {
    const base = newState();
    const o = JSON.parse(str);
    if (!o || o.v !== 1) return base;
    const S = Object.assign(base, o);
    S.pts = Object.assign(newState().pts, o.pts || {});
    S.stats = Object.assign(newState().stats, o.stats || {});
    S.settings = Object.assign(newState().settings, o.settings || {});
    if (!S.run || !S.run.ab) S.run = newRun(S);
    syncReels(S);
    return S;
  }

  const Core = {
    TICK, WALK_TIME, PER_STAGE, SPD_CAP, OFFLINE_CAP, STATS, STAT, COMBO, MILESTONES, SHOP, SHOP_BY,
    newState, newRun, hero, bonus, makeEnemy, tick, spin, spinMany, nudge, evaluate, odds,
    reelCount, posCount, symbolsAvailable, wildsPlaced, syncReels, spinsFor, checkMilestones,
    prestigeGain, prestige, canBuy, buy, lvl, maxSpeed, nudgeCap, offline, serialize, deserialize, xpNeed,
  };
  root.Core = Core;
  if (typeof module !== 'undefined' && module.exports) module.exports = Core;
})(typeof window !== 'undefined' ? window : globalThis);
