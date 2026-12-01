// Hvor meget af shoppen et budget i Gold køber, når det billigste trin altid købes først (som simulatorens bot).
// Brug: npx tsx --tsconfig tsconfig.sim.json tools/shopcurve.ts [--shoplate=1.1]
import { MINE_UPS, SHOP, setLoop2 } from '../src/core/index';

setLoop2(true);
const lp = Number(process.argv.find(x => x.startsWith('--shoplate='))?.split('=')[1] ?? 1);
for (const d of [...SHOP, ...MINE_UPS.filter(u => u.pay === 'gold')] as { max: number; late?: number }[]) if (d.max > 1 && d.late) d.late = d.late ** lp;
const steps: { id: string; n: number; cost: number }[] = [];
for (const d of SHOP) for (let n = 0; n < d.max; n++) steps.push({ id: d.id, n: n + 1, cost: Math.round(d.cost * Math.pow(d.growth, Math.min(n, 1)) * Math.pow(d.late ?? d.growth, Math.max(0, n - 1))) });
for (const d of MINE_UPS) if (d.pay === 'gold') for (let n = 0; n < d.max; n++) steps.push({ id: d.id, n: n + 1, cost: Math.round(d.cost * Math.pow(d.growth, Math.min(n, 1)) * Math.pow(d.late ?? d.growth, Math.max(0, n - 1))) });
steps.sort((a, b) => a.cost - b.cost);
let sum = 0, i = 0;
for (const budget of [500, 1000, 2000, 5000, 10000, 25000, 50000, 100000, 250000, 500000, 750000, 1000000, 1500000, 2000000, 3000000, 5000000, 10000000]) {
  while (i < steps.length && sum + steps[i]!.cost <= budget) sum += steps[i++]!.cost;
  const lv: Record<string, number> = {};
  for (const st of steps.slice(0, i)) lv[st.id] = st.n;
  console.log(`${String(budget).padStart(9)} Gold: ${i}/${steps.length} trin (${Math.round((i / steps.length) * 100)} %) · ${Object.entries(lv).map(([k, v]) => `${k} ${v}`).join(' ')}`);
}
console.log('I alt: ' + Math.round(steps.reduce((n, x) => n + x.cost, 0)).toExponential(2) + ' Gold');
