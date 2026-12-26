/* Controls, cameras, the guided demo and the driving challenge. */
(function () {
  'use strict';
  const $ = id => document.getElementById(id), { World, POSTS, ROAD, KINDS, sight, night } = RedRoad;
  const NAME = { truck: 'Truck', car: 'Car', bike: 'Bike', bus: 'Bus' };
  let hw; try { hw = new Highway($('view')); } catch (e) { console.error(e); $('error').hidden = false; $('error').textContent = 'This browser cannot start 3D graphics. Please open the page in a recent Chrome, Edge or Firefox on a laptop.'; return; }
  const cam = hw.camera, V3 = THREE.Vector3;

  const env = { rain: 0, fog: false, night: true }, opt = { flow: 800, obey: 0.7, where: 'lane', view: 'sky', sensing: true };
  let A, B, seed = 7, acc = 0, mode = 'free', focus = 640, rideId = null, crashSeen = [0, 0], tags = [], hover = null, deadPost = null, run40 = 0, test = null;

  function fresh(warm = 55) {
    hw.clearSlot(0); hw.clearSlot(1); const o = { seed, env, flow: opt.flow, obey: opt.obey };
    A = new World({ ...o, redroad: true }); B = new World({ ...o, redroad: false }); A.run(warm); B.run(warm);
    for (const w of [A, B]) w.stats.crashes = 0; crashSeen = [A.events.length, B.events.length]; tags = []; rideId = null; acc = 0;
  }
  const both = f => { f(A); f(B); };
  // The big crash numbers show the 40 nights test while its result is up, and the live road otherwise.
  function endTest() { run40++; test = null; $('nightsOut').textContent = ''; $('nightsGrid').hidden = true; }
  const zero = () => both(w => { w.stats.crashes = 0; });

  /* ---------- actions ---------- */
  const press = (box, btn) => box.querySelectorAll('button').forEach(b => { if (b.id !== 'dayBtn' && b.id !== 'sense') b.setAttribute('aria-pressed', b === btn); });
  function setWeather(rain, fog) { env.rain = +rain; env.fog = !!+fog; press($('weather'), document.querySelector(`#weather [data-rain="${env.rain}"][data-fog="${env.fog ? 1 : 0}"]`)); bars(); endTest(); if (mode === 'free' && A) zero(); }
  function setNight(n) { endTest(); if (mode === 'free' && A) zero(); env.night = n; $('dayBtn').setAttribute('aria-pressed', !n); bars(); }
  function setView(v) { opt.view = v; press($('views'), document.querySelector(`#views [data-view="${v}"]`)); rideId = null; camT = 0; if (v !== 'driver') { cam.fov = 50; cam.updateProjectionMatrix(); } if (v === 'sky') placeSky(true); $('splitLabels').hidden = v !== 'split'; }
  function setFlow(f) { endTest(); opt.flow = +f; both(w => { w.flow = opt.flow; w.nextSpawn = Math.min(w.nextSpawn, w.t + 2); }); press($('flow'), document.querySelector(`#flow [data-flow="${f}"]`)); }
  function stop(kind, where) { endTest(); both(w => w.breakdown({ kind, where: where || opt.where })); }
  function clearRoad() { endTest(); both(w => w.clearRoad()); tags = []; }
  function killPost(i) {
    if (i === undefined) i = deadPost !== null ? deadPost : (() => { const z = A.detector.hazards[0], x = z ? z.x : 700; let b = 7; POSTS.forEach((p, k) => { if (p.radar && Math.abs(p.x - x) < Math.abs(POSTS[b].x - x)) b = k; }); return Math.max(5, b - 1); })();
    A.postOk[i] = !A.postOk[i]; const dead = A.postOk.indexOf(false); deadPost = dead < 0 ? null : dead; $('kill').textContent = deadPost === null ? 'Break a post' : `Repair post ${deadPost + 1}`;
  }
  function stopVehicle(c) { // a click on one exact vehicle
    endTest();
    if (c.state === 'broken' || c.state === 'failing') { both(w => { const v = w.vehicles.find(v => v.id === c.id && v.kind === c.kind); if (v && v.state !== 'crashed') { v.state = 'drive'; v.stoppedAt = null; v.failX = null; if (v.y < 3.5) v.ty = ROAD.lanes[0]; w.incidents.filter(i => i.id === c.id).forEach(i => { i.over = true; }); } }); return; }
    A.breakdown({ id: c.id, where: opt.where }); const twin = B.vehicles.find(v => v.id === c.id && v.kind === c.kind); B.breakdown(twin ? { id: twin.id, where: opt.where } : { kind: c.kind, where: opt.where });
  }

  /* ---------- cameras ---------- */
  const orbit = new THREE.OrbitControls(cam, $('view')); orbit.enableDamping = true; orbit.maxPolarAngle = 1.5; orbit.minDistance = 14; orbit.maxDistance = 420; orbit.enablePan = true; orbit.listenToKeyEvents && 0;
  let camT = 0, skyX = 640;
  function placeSky(jump) { if (jump) { orbit.target.set(skyX, 0, 6); cam.position.set(skyX - 112, 44, 40); } }
  function incident() { const h = A.detector.hazards.find(z => z.level === 'red') || A.detector.hazards[0]; const i = [...A.incidents].reverse().find(i => !i.over && i.stopped); return i ? i.x : h ? h.x : null; }
  function camera(dt, world, alpha) {
    camT += dt; const at = incident(), goal = (at === null ? 640 : at) - 62; orbit.enabled = false; hw.riding = null;
    const v = mode === 'drive' ? 'user' : opt.view;
    if (v === 'sky' || v === 'split') {
      orbit.enabled = v === 'sky' && mode === 'free'; const dx = (goal - skyX) * Math.min(1, dt * 0.9); skyX += dx;
      if (v === 'sky') { cam.position.x += dx; orbit.target.x += dx; if (mode === 'demo') { cam.position.lerp(new V3(skyX - 105 + camT * 1.6, 40 - camT * 0.4, 46), Math.min(1, dt * 1.5)); orbit.target.set(skyX, 0, 6); } orbit.update(); }
      else { cam.position.set(skyX - 105, 40, 4); cam.lookAt(skyX + 12, 0, 5.5); }
    } else if (v === 'road') {
      const x = goal - 60 + Math.sin(camT * 0.12) * 6; cam.position.lerp(new V3(x, 1.9, -2.6), Math.min(1, camT < 0.1 ? 1 : dt * 1.4)); cam.lookAt(cam.position.x + 60, 2.3, 7.4);
    } else {
      let c = v === 'user' ? world.vehicles.find(c => c.user) : world.vehicles.find(c => c.id === rideId);
      if (v === 'driver' && (!c || c.state === 'crashed' && world.t - c.crashedAt > 3 || c.x > (at || 900) + 150 && camT > 6)) { const t = (at || 760) - (env.fog ? 285 : 345); c = world.vehicles.filter(c => c.state === 'drive' && c.kind === 'car' && c.x < (at || 900) - 120).sort((a, b) => Math.abs(a.x - t) - Math.abs(b.x - t))[0]; rideId = c ? c.id : null; camT = 0; }
      if (c) { hw.riding = c.id; const x = c.px + (c.x - c.px) * alpha, y = c.py + (c.y - c.py) * alpha; const bump = Math.sin(hw.time * 23) * 0.004 * Math.min(1, c.v / 15), shake = c.state === 'crashed' ? Math.max(0, 0.5 - (world.t - c.crashedAt)) * 0.5 : 0; cam.position.set(x - 1.7 + (Math.random() - 0.5) * shake, 1.32 + bump, y - 0.1); cam.lookAt(x + 50, 1.0 + c.a * 0.09, y - 0.3); if (cam.fov !== 58) { cam.fov = 58; cam.updateProjectionMatrix(); } $('speed').textContent = Math.round(c.v * 3.6); }
    }
    $('hud').hidden = !(v === 'user' || v === 'driver' && hw.riding); if (v === 'driver') $('hudHint').textContent = 'Riding along in another car';
  }

  /* ---------- words on screen ---------- */
  function bars() {
    const s = sight(env), rad = Math.round(KINDS.truck.range * [1, 0.96, 0.83][env.rain]), set = (id, v) => { $(id).textContent = Math.round(v) + ' m'; $(id).parentNode.querySelector('u').style.transform = `scaleX(${Math.min(1, v / 340)})`; };
    set('bDark', s.dark); set('bFlood', s.flood); set('bRed', s.red); set('bRad', rad);
  }
  let lastLog = '', lastStatus = '';
  function words() {
    const D = A.detector, red = D.hazards.filter(z => z.level === 'red'), amb = D.hazards.filter(z => z.level === 'amber'), lit = D.lights.filter(l => l === 'red').length, inc = [...A.incidents].reverse().find(i => !i.over), going = A.pending.length || (inc && !inc.stopped && A.vehicles.some(c => c.id === inc.id && c.state === 'failing'));
    let s = 'ok', m = 'Road clear', t = 'Eight radars are watching the traffic';
    if (red.length) { s = 'red'; m = `Stopped vehicle found. ${lit} posts are red`; t = inc && inc.red !== null ? `Lights turned red ${inc.red < 1 ? 'within 1 second' : Math.round(inc.red) + ' seconds after'} ${inc.red < 1 ? 'of it stopping' : 'it stopped'}` : 'Drivers behind are being warned'; }
    else if (amb.length) { s = 'amber'; m = 'A vehicle has gone missing'; t = 'Two posts did not see it. Amber until a third confirms'; }
    else if (going) { s = 'amber'; m = `${inc ? NAME[inc.kind] : 'A vehicle'} is breaking down`; t = 'Its lights are very dim. Drivers behind can barely see it'; }
    else if (inc && inc.stopped) { s = 'amber'; m = `${NAME[inc.kind]} stopped, not found yet`; t = 'Waiting for the next posts to notice it never arrived'; }
    else if (deadPost !== null) { s = 'amber'; m = `Post ${deadPost + 1} is broken`; t = 'Its neighbours noticed and cover part of its stretch'; }
    if (s + m + t !== lastStatus) { lastStatus = s + m + t; $('status').dataset.s = s; $('statusMain').textContent = m; $('statusSub').textContent = t; }
    $('cWith').textContent = test ? test.a : A.stats.crashes; $('cWithout').textContent = test ? test.b : B.stats.crashes; $('lWith').textContent = test ? `crashes with RedRoad, ${test.n} nights` : 'crashes with RedRoad'; $('lWithout').textContent = test ? `crashes without, ${test.n} nights` : 'crashes without'; const say = n => n === 1 ? '1 crash' : n + ' crashes'; $('sWith').textContent = say(A.stats.crashes); $('sWithout').textContent = say(B.stats.crashes);
    const L = D.log.slice(-5).reverse(), key = L.map(l => l.t).join(); if (key !== lastLog) { lastLog = key; $('log').replaceChildren(...L.map(l => { const li = document.createElement('li'), i = document.createElement('i'), p = document.createElement('span'); i.className = l.level; p.textContent = l.text; li.append(i, p); return li; })); }
    [...$('posts').children].forEach((b, i) => { b.dataset.s = D.lights[i]; });
  }
  POSTS.forEach((p, i) => { const b = document.createElement('button'); b.className = p.radar ? 'radar' : ''; b.innerHTML = '<i></i>'; b.append(String(i + 1)); b.title = p.radar ? `Post ${i + 1}: radar and light. Click to break or repair it` : `Post ${i + 1}: light only`; b.onclick = () => p.radar && killPost(i); $('posts').append(b); });

  function drawTags(views) {
    const out = []; const put = (x, y, z, text, cls, k) => { const p = hw.project(x, y, z, k, views.length); if (p.ok && p.x > 20 + k * innerWidth / views.length && p.x < (k + 1) * innerWidth / views.length - 20 && p.y > 60 && p.y < innerHeight - 60) out.push([p, text, cls]); };
    views.forEach((v, k) => {
      if (mode !== 'drive' && opt.view !== 'driver') for (const c of v.world.vehicles) if (c.state === 'broken' && c.id !== hw.riding && cam.position.distanceTo(new V3(c.x, 0, c.y)) < 260) put(c.x - c.len / 2, c.kind === 'truck' || c.kind === 'bus' ? 4.6 : 2.6, c.y, `${NAME[c.kind]}, stopped, very dim lights`, 'bad', k);
      for (const e of v.world.events) if (v.world.t - e.t < 5 && !e.user) put(e.x - 6, 0.4, e.y, `Crash at ${Math.round(e.speed)} km/h`, 'crash', k);
    });
    if (hover && mode === 'free' && opt.view !== 'split') put(hover.sx, hover.kind === 'truck' || hover.kind === 'bus' ? 4.4 : 2.4, hover.sz, hover.state === 'broken' ? `Fix this ${NAME[hover.kind].toLowerCase()}` : `Break down this ${NAME[hover.kind].toLowerCase()}`, 'pick', 0);
    const box = $('tags'); while (box.children.length < out.length) box.append(document.createElement('span'));
    [...box.children].forEach((e, i) => { const o = out[i]; e.hidden = !o; if (o) { e.textContent = o[1]; e.className = o[2]; e.style.transform = `translate(${o[0].x}px,${o[0].y}px) translate(-50%,-100%)`; } });
  }

  /* ---------- clicking vehicles ---------- */
  let down = null; const cv = $('view');
  function under(e) { let b = null, d = 46; for (const c of A.vehicles) { if (c.state === 'crashed' || c.sx === undefined || c.id === hw.riding) continue; const p = hw.project(c.sx, 1, c.sz), q = Math.hypot(p.x - e.clientX, p.y - e.clientY); if (p.ok && q < d) { d = q; b = c; } } return b; }
  cv.addEventListener('pointermove', e => { if (mode !== 'free' || opt.view === 'split' || e.buttons) { hover = null; return; } hover = under(e); cv.classList.toggle('hot', !!hover); });
  cv.addEventListener('pointerleave', () => { hover = null; });
  cv.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; });
  cv.addEventListener('pointerup', e => { if (mode !== 'free' || opt.view === 'split' || !down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return; const c = under(e); if (c) stopVehicle(c); });

  /* ---------- buttons ---------- */
  $('weather').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.id === 'dayBtn') setNight(!env.night); else setWeather(b.dataset.rain, b.dataset.fog); };
  $('stops').onclick = e => { const b = e.target.closest('button'); if (b) stop(b.dataset.kind); };
  $('where').onclick = e => { const b = e.target.closest('button'); if (b) { opt.where = b.dataset.where; press($('where'), b); } };
  $('flow').onclick = e => { const b = e.target.closest('button'); if (b) setFlow(b.dataset.flow); };
  $('views').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.id === 'sense') { opt.sensing = !opt.sensing; b.setAttribute('aria-pressed', opt.sensing); } else setView(b.dataset.view); };
  $('obey').oninput = e => { endTest(); opt.obey = e.target.value / 100; $('obeyOut').textContent = e.target.value + '%'; both(w => { w.obey = opt.obey; }); };
  $('clear').onclick = clearRoad; $('hidden').onclick = () => { endTest(); both(w => w.breakdown({ where: 'hidden', kind: 'bike' })); }; $('kill').onclick = () => killPost();
  // Test 40 nights: the same engine, run without graphics. One square per night, red if there was any crash.
  $('nights').onclick = () => {
    const id = ++run40, N = 40, o = { env: { ...env }, flow: opt.flow, obey: opt.obey, kind: 'truck', watch: 90 }; let i = 0, a = 0, b = 0, na = 0, nb = 0; test = { a, b, n: 0 };
    for (const g of ['gA', 'gB']) $(g).replaceChildren(...Array.from({ length: N }, () => document.createElement('i'))); $('nightsGrid').hidden = false;
    const go = () => {
      if (id !== run40) return; const t = performance.now();
      while (i < N && performance.now() - t < 12) {
        const s = 40000 + i * 17, x = night({ ...o, seed: s, redroad: true }).crashes, y = night({ ...o, seed: s, redroad: false }).crashes;
        a += x; b += y; na += x > 0; nb += y > 0; $('gA').children[i].className = x ? 'bad' : 'ok'; $('gB').children[i].className = y ? 'bad' : 'ok'; i++; test = { a, b, n: i };
      }
      $('nightsOut').textContent = i < N ? `Night ${i} of ${N}` : `Crashes on ${nb} of ${N} nights without RedRoad, and ${na} of ${N} with it. Total crashes: ${b} without, ${a} with.`; if (i < N) setTimeout(go, 30);
    }; go();
  };

  /* ---------- guided demo ----------
     It presses the same buttons you can press. Each caption waits for the real event,
     so nothing here is animated by hand. The traffic is one fixed night (DEMO_SEED), chosen
     because it shows every feature. RESULTS.md has the averages over many nights. */
  const DEMO_SEED = 494;
  let demo = null;
  const latest = w => w.incidents[w.incidents.length - 1], found = () => { const i = latest(A); return A.incidents.length > demo.n && i.red !== null; };
  // after: seconds to hold once `when` is true. max: move on anyway
  // fast: play that step at this many times normal speed (the caption says so)
  const SCRIPT = [
    { text: 'A highway at night. Every post watches the road with a small radar.', go: () => { setWeather(0, 0); setNight(true); setView('sky'); } },
    { after: 3, text: 'A truck breaks down. Its lights are very dim.', go: () => stop('truck', 'lane') },
    { when: found, after: 0.2, max: 24, text: 'The radar saw it stop. The road turns red, and a white light shows the truck.' },
    { after: 4, text: 'Drivers see red long before they can see the truck.', go: () => setView('driver') },
    { after: 4, fast: 2, text: 'Same traffic, same truck. No RedRoad on the right. (Double speed)', go: () => { setView('split'); demo.b = B.stats.crashes; } },
    { when: () => B.stats.crashes > demo.b + 1, after: 3, max: 24, fast: 2, text: 'Now a storm. A car breaks down. (Double speed)', go: () => { clearRoad(); setWeather(2, 0); setView('road'); stop('car', 'lane'); } },
    { when: found, after: 0.2, max: 40, text: () => found() ? 'It works in a storm too.' : 'Not found this time.' },
    { after: 3.5, text: 'In fog, drivers see the red post before the vehicle.', go: () => { setWeather(0, 1); setView('driver'); } },
    { after: 4, fast: 4, text: 'Hardest case: a truck hides a stopping bike. (Sped up)', go: () => { setWeather(0, 0); setView('sky'); clearRoad(); both(w => w.breakdown({ where: 'hidden', kind: 'bike' })); } },
    { when: found, after: 0.3, max: 70, text: () => !found() ? 'Not found this time. RESULTS.md says how often that happens.' : latest(A).why === 'went missing' ? 'The next posts noticed it never arrived.' : 'The radar still saw it stop.' },
    { after: 3, text: 'No camera. No app. The road itself warns you.' },
    { after: 3.5, text: '', go: () => { endDemo(); clearRoad(); zero(); } }
  ];
  function startDemo(s) { card(null); mode = 'demo'; demo = { t: 0, i: 0, at: 0, since: null, n: 0 }; document.body.classList.add('show'); seed = typeof s === 'number' ? s : DEMO_SEED; deadPost = null; $('kill').textContent = 'Break a post'; $('obey').value = 70; $('obey').oninput({ target: $('obey') }); setWeather(0, 0); setNight(true); setFlow(800); fresh(); $('play').blur(); }
  function endDemo() { mode = 'free'; demo = null; document.body.classList.remove('show'); $('caption').hidden = true; setView('sky'); }
  function runDemo() { // once per engine step, so every run is the same
    demo.t += 0.05; const s = SCRIPT[demo.i], held = demo.t - demo.at; if (demo.since === null && (!s.when || (held > 1 && s.when()))) demo.since = s.when ? demo.t : demo.at;
    if (!(demo.since !== null && demo.t - demo.since >= (s.after || 0)) && !(s.max && held > s.max)) return;
    demo.i++; demo.at = demo.t; demo.since = null; const text = typeof s.text === 'function' ? s.text() : s.text; demo.fast = s.fast || 1; $('caption').textContent = text; $('caption').hidden = !text;  if (s.go) { demo.n = A.incidents.length; s.go(); }
  }
  /* ---------- driving challenge ---------- */
  const keys = {}; let trip = null;
  function card(html, wire) { $('card').hidden = !html; if (html) { $('card').innerHTML = html; wire && wire(); const b = $('card').querySelector('button'); b && b.focus(); } }
  function offerDrive() { card('<h3>Can you stop in time?</h3><p>You are driving at 80 km/h at night. Somewhere ahead, a truck has broken down with very dim lights. You drive twice: first on a normal road, then with RedRoad.</p><p>Brake with the <b>down arrow</b> or <b>space</b>. Steer with <b>left</b> and <b>right</b>.</p><div class="row two"><button class="main" id="go">Start driving</button><button id="no">Not now</button></div>', () => { $('go').onclick = () => { trip = { round: 0, res: [] }; drive(); }; $('no').onclick = () => card(null); }); }
  function drive() {
    card(null); mode = 'drive'; document.body.classList.add('drive'); hw.clearSlot(0); const lane = Math.random() < 0.7 ? 0 : 1, x = 640 + Math.random() * 230;
    const w = A = new World({ seed: 100 + Math.floor(Math.random() * 9999), env, flow: 0, redroad: trip.round === 1 }); const t = w.make('truck', x - 75, ROAD.lanes[lane], 16); w.fail(t, 'lane'); w.run(14);
    const u = w.make('car', trip.round ? 120 : 160, ROAD.lanes[lane], 80 / 3.6); u.user = true; u.input = {}; u.px = u.x; u.py = u.y; trip.car = u; trip.truck = t; trip.over = 0; trip.min = 1e9; trip.firstBrake = null; for (const k in keys) keys[k] = false;
    B = A; acc = 0; $('hudHint').textContent = trip.round ? 'Round 2: with RedRoad. Down arrow brakes' : 'Round 1: normal road. Down arrow brakes';
  }
  function runTrip(dt) {
    const u = trip.car, gap = trip.truck.x - trip.truck.len - u.x; u.input = { brake: keys.ArrowDown || keys[' '] || keys.s, gas: keys.ArrowUp || keys.w, steer: (keys.ArrowRight || keys.d ? 1 : 0) - (keys.ArrowLeft || keys.a ? 1 : 0) };
    if (u.input.brake && trip.firstBrake === null) trip.firstBrake = gap;
    const crash = A.events.find(e => e.user), done = crash ? `Hit at ${Math.round(crash.speed)} km/h` : gap < -14 ? `Passed at ${Math.round(u.v * 3.6)} km/h` : u.v < 0.3 && gap < 330 ? `Stopped ${Math.round(gap)} m before it` : null;
    if (!done) return; trip.over += dt; if (trip.over < 2) return;
    trip.res.push([done, trip.firstBrake === null || trip.firstBrake < 0 ? 'Did not brake' : `${Math.round(trip.firstBrake)} m before the truck`]); const r = trip.round++;
    if (r === 0) card(`<h3>${done}</h3><p>${crash ? 'You could not see the truck until it was in your headlights.' : 'You made it this time.'} Now try a new stretch with RedRoad.</p><div class="row"><button class="main" id="go">Drive with RedRoad</button></div>`, () => { $('go').onclick = drive; });
    else card(`<h3>Your two drives</h3><table><tr><th></th><th>Normal road</th><th>With RedRoad</th></tr><tr><th>Result</th><td>${trip.res[0][0]}</td><td>${trip.res[1][0]}</td></tr><tr><th>You first braked</th><td>${trip.res[0][1]}</td><td>${trip.res[1][1]}</td></tr></table><div class="row two"><button class="main" id="go">Drive again</button><button id="no">Back to the highway</button></div>`, () => { $('go').onclick = () => { trip = { round: 0, res: [] }; drive(); }; $('no').onclick = endDrive; });
    trip.car = null;
  }
  function endDrive() { card(null); trip = null; mode = 'free'; document.body.classList.remove('drive'); $('hud').hidden = true; fresh(); setView('sky'); }
  $('driveBtn').onclick = offerDrive; $('play').onclick = startDemo;
  addEventListener('keydown', e => { if (mode === 'drive') { keys[e.key.length === 1 ? e.key.toLowerCase() : e.key] = true; if (['ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key) && $('card').hidden) e.preventDefault(); if (e.key === 'Escape') endDrive(); return; } if (e.key === 'Escape') { if (mode === 'demo') endDemo(); card(null); document.body.classList.remove('clean'); } if (e.key.toLowerCase() === 'h' && !e.ctrlKey) document.body.classList.toggle('clean'); });
  addEventListener('keyup', e => { keys[e.key.length === 1 ? e.key.toLowerCase() : e.key] = false; });
  addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
  addEventListener('resize', () => hw.resize());

  /* ---------- main loop ---------- */
  let last = performance.now(), slow = 0, wordsAt = 0;
  function tick(dt, quiet) {
    if (!(mode === 'drive' && !trip.car)) acc += dt * (demo && demo.fast || 1);
    while (acc >= 0.05) { if (mode === 'demo') runDemo(); for (const w of A === B ? [A] : [A, B]) { for (const c of w.vehicles) { c.px = c.x; c.py = c.y; } w.step(0.05); } acc -= 0.05; }
    const alpha = acc / 0.05; if (mode === 'drive' && trip.car) runTrip(dt);
    const thin = mode !== 'drive' && (opt.view === 'sky' || opt.view === 'split'); hw.weather(env, thin, dt); camera(dt, A, alpha);
    const sensing = opt.sensing && mode !== 'drive' && thin && opt.view === 'sky', views = mode !== 'drive' && opt.view === 'split' ? [{ world: A, slot: 0, alpha }, { world: B, slot: 1, alpha }] : [{ world: A, slot: 0, alpha, sensing }];
    if (quiet) return; hw.render(views, dt); drawTags(views); if ((wordsAt += dt) > 0.15 && mode !== 'drive') { wordsAt = 0; words(); }
  }
  function loop(now) {
    const real = (now - last) / 1000; last = now; tick(Math.min(0.1, real));
    // lower the picture size on slow computers
    slow = slow * 0.97 + (real > 0.034 ? 0.03 : 0); if (slow > 0.7 && hw.ratio > 0.65 && !document.hidden) { hw.ratio = Math.max(0.65, hw.ratio * 0.8); hw.resize(); slow = 0; }
    requestAnimationFrame(loop);
  }
  for (let i = 0; i < 3; i++) hw.weather(env, true, 1); fresh(); bars(); placeSky(true); words(); requestAnimationFrame(loop);
  window.redroadApp = { hw, tick, env, opt, setWeather, setNight, setView, stop, clearRoad, killPost, startDemo, offerDrive, world: () => A, twin: () => B, mode: () => mode, demo: () => demo, skip: s => { const n = s / 0.05; for (let i = 0; i < n; i++) tick(0.05, i < n - 6); words(); } };
})();
