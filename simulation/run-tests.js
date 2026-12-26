/* Runs every scenario over many simulated nights, with and without RedRoad.
   Usage: node simulation/run-tests.js [nights per scenario] [first seed]
   Writes simulation/results.json and simulation/RESULTS.md */
const { Worker, isMainThread, parentPort, workerData } = require('worker_threads');
const fs = require('fs'), path = require('path'), os = require('os');
const { night } = require('./engine.js');

const N = { rain: 0, fog: false, night: true };
const SCENARIOS = [
  ['Truck stops, clear night', { kind: 'truck', env: N }],
  ['Truck stops, rain', { kind: 'truck', env: { ...N, rain: 1 } }],
  ['Truck stops, very heavy rain', { kind: 'truck', env: { ...N, rain: 2 } }],
  ['Truck stops, dense fog', { kind: 'truck', env: { ...N, fog: true } }],
  ['Truck stops, fog and very heavy rain', { kind: 'truck', env: { rain: 2, fog: true, night: true } }],
  ['Truck stops, daytime', { kind: 'truck', env: { ...N, night: false } }],
  ['Truck stops, busy road', { kind: 'truck', env: N, flow: 1300 }],
  ['Truck stops in fast lane', { kind: 'truck', where: 'fast', env: N }],
  ['Truck stops on shoulder', { kind: 'truck', where: 'shoulder', env: N }],
  ['Car stops', { kind: 'car', env: N }],
  ['Motorbike stops', { kind: 'bike', env: N }],
  ['Motorbike stops, very heavy rain', { kind: 'bike', env: { ...N, rain: 2 } }],
  ['Motorbike hidden beside a truck', { kind: 'bike', where: 'hidden', env: N }],
  ['One post is dead', { kind: 'truck', env: N, deadPost: true }],
  ['Nothing stops (false alarm check)', { env: N, watch: 600 }],
  ['Nothing stops, busy road (false alarm check)', { env: N, watch: 600, flow: 1300 }]
];

function runScenario(i, from, nights, seed) { // one batch of nights
  const [name, o] = SCENARIOS[i], r = { name, nights, happened: 0, red: 0, stayed: 0, times: [], falseRed: 0, withCrash: 0, withoutCrash: 0, withNights: 0, withoutNights: 0, hours: 0 };
  for (let s = from; s < from + nights; s++) {
    const a = night({ ...o, seed: seed + s * 13, redroad: true }), b = night({ ...o, seed: seed + s * 13, redroad: false });
    r.falseRed += a.falseRed; r.hours += (o.watch || 120) / 3600;
    r.withCrash += a.crashes; r.withoutCrash += b.crashes; r.withNights += a.crashes > 0; r.withoutNights += b.crashes > 0;
    if (a.happened) { r.happened++; r.stayed += a.stayed; if (a.red !== null) { r.red++; r.times.push(a.red); } }
  }
  return r;
}
function total(parts) { // add the batches of one scenario together
  const r = parts[0]; for (const p of parts.slice(1)) for (const k in r) if (k === 'times') r.times.push(...p.times); else if (typeof r[k] === 'number') r[k] += p[k];
  r.times.sort((x, y) => x - y); r.median = r.times.length ? r.times[Math.floor(r.times.length / 2)] : null; r.slowest = r.times.length ? r.times[r.times.length - 1] : null; delete r.times; return r;
}

if (!isMainThread) { parentPort.on('message', ([i, from, n]) => parentPort.postMessage([i, from, runScenario(i, from, n, workerData.seed)])); }
else {
  const nights = +process.argv[2] || 200, seed = +process.argv[3] || 5000, out = [], t0 = Date.now(), BATCH = +process.env.BATCH || 5; let next = 0, done = 0;
  const jobs = []; SCENARIOS.forEach((s, i) => { for (let a = 0; a < nights; a += BATCH) jobs.push([i, a, Math.min(BATCH, nights - a)]); }); jobs.sort((a, b) => (SCENARIOS[b[0]][1].watch || 0) - (SCENARIOS[a[0]][1].watch || 0));
  const parts = SCENARIOS.map(() => []);
  const finish = () => {
    const f = (v, d = 1) => v === null ? '-' : v.toFixed(d);
    const rows = out.map(r => `| ${r.name} | ${r.happened ? `${r.red} of ${r.happened} (${Math.round(100 * r.red / r.happened)}%)` : '-'} | ${r.happened ? r.stayed + ' of ' + r.happened : '-'} | ${f(r.median)} | ${f(r.slowest)} | ${r.withoutCrash} | ${r.withCrash} | ${r.falseRed} in ${r.hours.toFixed(0)} h |`);
    const md = `# Simulation results\n\n${nights} simulated nights per scenario, each run twice with the same traffic: once without RedRoad and once with it. 70% of drivers obey the lights.\n\n| Scenario | Turned red | Still red at the end | Typical time after stopping (s) | Slowest (s) | Crashes without | Crashes with | False red alerts |\n|---|---|---|---|---|---|---|---|\n${rows.join('\n')}\n\nThese are simulation results, not road tests. Run them again with \`node simulation/run-tests.js ${nights} ${seed}\`.\n`;
    if (process.argv[4] !== 'dry') { fs.writeFileSync(path.join(__dirname, 'results.json'), JSON.stringify({ nights, seed, obey: 0.7, scenarios: out }, null, 1)); fs.writeFileSync(path.join(__dirname, 'RESULTS.md'), md); }
    console.log(md + `\n${((Date.now() - t0) / 1000).toFixed(0)} s`); process.exit(0);
  };
  for (let k = 0; k < Math.max(2, os.cpus().length >> 1); k++) {
    const w = new Worker(__filename, { workerData: { nights, seed } });
    const give = () => { if (next < jobs.length) w.postMessage(jobs[next++]); };
    w.on('message', ([i, from, r]) => { parts[i][from / BATCH] = r; if (++done === jobs.length) { parts.forEach((p, i) => out[i] = total(p)); finish(); } else give(); }); w.on('error', e => { console.error(e); process.exit(1); }); give();
  }
}
