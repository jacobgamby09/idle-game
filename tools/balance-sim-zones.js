// Balance-simulator til prototype 02. Kør: node tools/balance-sim-zones.js 40   (antal minutter)
const C = require(require('path').join(__dirname, '..', 'prototypes', '02-zones', 'core.js'));
const mins = +process.argv[2] || 40;
const S = C.newState();
const ratio = { sty: 4, vit: 4, smi: 1, hel: 1 };
function alloc() { // manuel fordeling efter forhold
  while (S.points > 0) {
    const tot = Object.values(S.alloc).reduce((a, b) => a + b, 0) + 1;
    let best = 'sty', bd = -1;
    for (const k in ratio) { const want = ratio[k] / 10 * tot - S.alloc[k]; if (want > bd) { bd = want; best = k; } }
    C.allocate(S, best, 1);
  }
}
function spend() {
  let any = true;
  while (any) {
    any = false;
    for (let z = 1; z <= S.cleared; z++) if (C.buyCamp(S, z)) any = true;
    const ws = C.WORKSHOP.filter(w => C.canWork(S, w.id)).sort((a, b) => C.workCost(S, a.id).gold - C.workCost(S, b.id).gold);
    if (ws.length) { C.buyWork(S, ws[0].id); any = true; }
  }
}
function metaShop() {
  let any = true;
  while (any) {
    any = false;
    const order = ['auto', 'speed', 'kraft', 'laer', 'held', 'genvej', 'point', 'lejrhold'];
    const c = order.filter(id => C.canMeta(S, id)).sort((a, b) => C.META_BY[a].cost(C.lvl(S, a)) - C.META_BY[b].cost(C.lvl(S, b)));
    if (c.length) { C.buyMeta(S, c[0]); any = true; }
  }
}
const log = []; const ev = []; let t = 0, lastV = -999, lastK = 0, lastRate = C.snapshotIncome(S);
const mark = m => log.push(`${(t / 60).toFixed(1).padStart(5)}m  ${m}`);
while (t < mins * 60) {
  const spd = C.maxSpeed(S);
  for (let k = 0; k < spd; k++) { ev.length = 0; C.tick(S, C.TICK, ev);
    for (const e of ev) {
      if (e.t === 'clear' && e.first) mark(`zone ${e.zone} klaret  (lvl ${S.level}, gear ${Object.values(S.gear).map(g => g ? g.name + ' z' + g.zone : '-').join(', ')})`);
      if (e.t === 'vogter') mark(`VOGTER -> ${e.u && e.u.title}`);
      if (e.t === 'trophy') mark(`trofæ zone ${e.zone} (#${e.n})`);
    }
  }
  t += C.TICK;
  alloc();
  if (Math.floor(t) % 5 === 0) spend();
  if (S.stats.playTime - lastRate.t > 30) { C.updateRate(S, lastRate); lastRate = C.snapshotIncome(S); }
  if (t - lastV > 90 && C.canChallenge(S) && C.vogterHit(S) > 0) { C.challenge(S); lastV = t; }
  // Kollaps når pending >= max(8, souls*1.5) og vi står stille
  if (C.kollapsUnlocked(S) && C.kollapsGain(S) >= Math.max(8, S.souls * 1.5 + 4) && t - lastK > 240) {
    const g = C.kollaps(S); lastK = t; metaShop();
    mark(`KOLLAPS #${S.kollaps} +${g} sjæle -> meta ${JSON.stringify(S.meta)}`);
  }
}
console.log(log.join('\n'));
console.log('slut: lvl', S.level, 'cleared', S.cleared, 'maxCleared', S.maxCleared, 'vogter', S.vogter.lvl, Math.round(S.vogter.dmg) + '/' + C.vogterHp(S.vogter.lvl), 'hit', C.vogterHit(S).toFixed(1), 'pending', S.pending.toFixed(1), 'souls', S.souls);
console.log('deaths', S.stats.deaths, 'kills', S.stats.kills, 'gold', Math.round(S.gold), 'mats', JSON.stringify(Object.fromEntries(Object.entries(S.mats).map(([k, v]) => [k, Math.round(v)]))), 'work', JSON.stringify(S.work), 'camps', JSON.stringify(S.camps), 'trophies', JSON.stringify(S.trophies));
console.log('rate', JSON.stringify(S.rate && { gold: S.rate.gold.toFixed(2), xp: S.rate.xp.toFixed(2), pending: S.rate.pending.toFixed(3) }));
