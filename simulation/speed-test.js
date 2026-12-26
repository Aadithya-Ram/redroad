/* How much do the posts slow traffic down before it reaches a stopped truck?
   Runs the same nights with and without RedRoad and compares the same vehicles.
   Usage: node simulation/speed-test.js [nights] [first seed]
   Writes simulation/SPEED.md */
const { Worker, isMainThread, parentPort, workerData } = require('worker_threads');
const fs = require('fs'), path = require('path');
const { World } = require('./engine.js');

const WEATHER = { 'Clear night': [0, false], 'Rain': [1, false], 'Storm': [2, false], 'Fog': [0, true] };
const DISTANCES = [300, 200, 100, 50];   // metres before the back of the truck
const empty = () => ({ on: DISTANCES.map(() => []), off: DISTANCES.map(() => []) });

function measure(name, from, n, first) {
  const [rain, fog] = WEATHER[name], out = empty();
  for (let s = from; s < from + n; s++) {
    const pair = [true, false].map(redroad => new World({ seed: first + s * 13, redroad, env: { rain, fog, night: true } })), seen = pair.map(() => new Map());
    for (const w of pair) { w.run(63); w.breakdown({ kind: 'truck', where: 'lane' }); }
    let lit = false;
    for (let k = 0; k < 2400; k++) { // two minutes
      for (const w of pair) w.step(0.05);
      const a = pair[0].incidents[0], b = pair[1].incidents[0];
      if (!a || !a.stopped || !b || !b.stopped || a.id !== b.id) continue;
      if (!lit) { if (a.red === null) continue; lit = true; }
      pair.forEach((w, q) => {
        const back = (q ? b : a).x - 9;
        for (const c of w.vehicles) {
          if (c.id === a.id || c.state === 'broken' || c.state === 'failing') continue;
          let g = seen[q].get(c.id);
          if (!g) { if (back - c.x < 340) continue; g = DISTANCES.map(() => null); seen[q].set(c.id, g); } // only vehicles that were still far away
          DISTANCES.forEach((d, j) => { if (g[j] === null && c.x >= back - d) g[j] = c.v * 3.6; });
        }
      });
    }
    for (const [id, g] of seen[0]) { const h = seen[1].get(id); if (h) DISTANCES.forEach((d, j) => { if (g[j] !== null && h[j] !== null) { out.on[j].push(g[j]); out.off[j].push(h[j]); } }); }
  }
  return out;
}

if (!isMainThread) { const [name, from, n, first] = workerData; parentPort.postMessage([name, measure(name, from, n, first)]); }
else {
  const nights = +process.argv[2] || 100, first = +process.argv[3] || 300000, step = Math.ceil(nights / 3), all = {}; let left = 0;
  for (const name in WEATHER) { all[name] = empty(); for (let a = 0; a < nights; a += step) { left++; new Worker(__filename, { workerData: [name, a, Math.min(step, nights - a), first] }).on('message', ([m, o]) => { for (const k in o) o[k].forEach((v, j) => { for (const x of v) all[m][k][j].push(x); }); if (!--left) finish(); }); } }
  const mean = a => (a.reduce((x, y) => x + y, 0) / a.length).toFixed(0);
  const finish = () => {
    const rows = Object.keys(WEATHER).flatMap(n => DISTANCES.map((d, j) => `| ${n} | ${d} m | ${mean(all[n].off[j])} | ${mean(all[n].on[j])} | ${all[n].on[j].length} |`));
    const md = `# Speed before a stopped truck\n\nA truck stops in a lane at night. These are average speeds in km/h, after the lights came on, at four distances before the truck. The same vehicles are compared on both roads. ${nights} simulated nights for each kind of weather. 70% of drivers obey the lights.\n\n| Weather | Distance before the truck | Without RedRoad | With RedRoad | Vehicles measured |\n|---|---|---|---|---|\n${rows.join('\n')}\n\nOn the road without RedRoad, some vehicles are already slow close to the truck because of crashes and queues. So the 300 m row is the fairest comparison.\n\nThese are simulation results, not road tests. Run them again with \`node simulation/speed-test.js ${nights} ${first}\`.\n`;
    fs.writeFileSync(path.join(__dirname, 'SPEED.md'), md); console.log(md);
  };
}
