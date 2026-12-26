/* RedRoad engine: traffic, drivers, radar and detection. No graphics.
   Runs in the browser (window.RedRoad) and in Node (require).

   Three parts that are kept apart on purpose:
     1. World    - what really happens: vehicles, drivers, crashes.
     2. radarScan - turns the world into noisy radar readings.
     3. Detector - decides which lights to turn on. It only receives radar
                   readings, never the real vehicle positions.

   Units: metres, seconds. x runs along the road, y is the distance from the posts. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.RedRoad = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const ROAD = { start: -260, end: 1420, shoulder: 2.2, lanes: [5.4, 9.0] };
  const GAP = 75, FIRST_POST = 200;
  // 4 light-only posts, then 8 posts with a radar and a light
  const POSTS = Array.from({ length: 12 }, (_, i) => ({ id: i, x: FIRST_POST + i * GAP, radar: i >= 4 }));
  const LAST_RADAR = POSTS[POSTS.length - 1].x;
  const WARN_DISTANCE = 320;
  const MISS_AMBER = 2, MISS_RED = 3;       // posts that must miss a vehicle before the lights turn amber, then red

  const KINDS = {
    car:   { len: 4.3,  wid: 1.75, speed: [90, 9], accel: 1.9, share: 0.40, range: 90,  big: false },
    bike:  { len: 2.1,  wid: 0.75, speed: [64, 8], accel: 2.0, share: 0.28, range: 45,  big: false },
    truck: { len: 10.5, wid: 2.45, speed: [66, 6], accel: 0.9, share: 0.22, range: 100, big: true },
    bus:   { len: 11.2, wid: 2.5,  speed: [75, 6], accel: 1.0, share: 0.10, range: 100, big: true }
  };
  // Assumptions about weather. rain: 0 none, 1 rain (25 mm/h), 2 very heavy rain (100 mm/h)
  const RAIN_RANGE = [1, 0.96, 0.83];       // radar range left
  const RAIN_BRAKE = [7.2, 5.0, 4.2];       // hardest braking, m/s2
  const RAIN_SPEED = [1, 0.9, 0.78];        // how much drivers slow down by themselves

  // Assumptions about drivers. They are the same with and without RedRoad.
  // Reaction time is 1.2 to 2.6 s: road design allows 2.5 s, which covers about 90% of drivers.
  const DODGE = 0.25;                       // share who steer round something at the last moment; the rest only brake
  const WRECK_STAYS = 120;                  // seconds before a crashed vehicle is towed away

  function rng(seed) {                      // small repeatable random generator
    let a = seed >>> 0;
    const f = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    f.normal = () => Math.sqrt(-2 * Math.log(1 - f())) * Math.cos(2 * Math.PI * f());
    return f;
  }
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  // How far a driver can see a stopped vehicle (its very dim lights are drawn, but do not change this), moving tail lights, and a red post
  function sight(env) {
    let dark = env.night ? 62 : 320, tail = 260, red = env.night ? 330 : 220, flood = env.night ? 160 : 320;   // flood: a stopped vehicle lit by a post's white light
    if (env.rain === 1) { dark *= 0.82; tail *= 0.8; red *= 0.85; flood *= 0.85; }
    if (env.rain === 2) { dark *= 0.62; tail *= 0.5; red *= 0.6; flood *= 0.6; }
    if (env.fog) { dark = Math.min(dark, 34); tail = Math.min(tail, 75); red = Math.min(red, 125); flood = Math.min(flood, 75); }
    return { dark, tail, red, flood };
  }

  /* ------------------------------------------------------------------ detector */
  class Detector {
    constructor() {
      this.tracks = []; this.finished = []; this.hazards = []; this.nextId = 1; this.t = 0;
      this.alive = POSTS.map(() => true); this.silentSince = POSTS.map(() => null);
      this.lights = POSTS.map(() => 'off'); this.log = []; this.quiet = []; this.flood = POSTS.map(() => false);
    }
    note(text, level, x) { this.log.push({ t: this.t, text, level, x }); if (this.log.length > 60) this.log.shift(); }

    // heartbeats: which posts answered. scans: [{post, hits:[{x,y,v}]}]
    update(t, heartbeats, scans) {
      this.t = t;
      heartbeats.forEach((ok, i) => {
        if (ok) { if (!this.alive[i]) this.note(`Post ${i + 1} is back`, 'ok', POSTS[i].x); this.silentSince[i] = null; this.alive[i] = true; }
        else if (this.silentSince[i] === null) this.silentSince[i] = t;
        else if (this.alive[i] && t - this.silentSince[i] > 2) { this.alive[i] = false; this.note(`Post ${i + 1} went silent. Its neighbours reported it`, 'amber', POSTS[i].x); }
      });
      for (const s of scans) this.match(s.hits, t);
      this.merge(t); this.checkMissing(t); this.checkClear(t); this.setLights();
    }

    match(hits, t) {
      const pairs = [];
      hits.forEach((h, hi) => this.tracks.forEach(k => {
        const age = t - k.seen; if (k.hazard) return;   // a stopped or missing vehicle needs stronger proof, see unknown()
        const dx = Math.abs(h.x - (k.x + k.v * age)), dy = Math.abs(h.y - k.y - k.vy * Math.min(age, 1.5)), dv = Math.abs(h.v - k.v);
        const gx = 4.5 + Math.min(9, age * 4), gy = 2 + Math.min(1.6, age * 0.8), gv = 4.5 + age * 4;
        if (dx < gx && dy < gy && dv < gv) pairs.push([dx / gx + dy / gy + 0.4 * dv / gv + (k.hits < 5 ? 0.3 : 0), hi, k]);
      }));
      pairs.sort((a, b) => a[0] - b[0]);
      const usedHit = new Set(), usedTrack = new Set();
      for (const [, hi, k] of pairs) {
        if (usedHit.has(hi) || usedTrack.has(k)) continue;
        usedHit.add(hi); usedTrack.add(k); this.feed(k, hits[hi], t);
      }
      hits.forEach((h, hi) => { if (!usedHit.has(hi)) this.unknown(h, t); });
    }

    feed(k, h, t) {
      const age = t - k.seen, w = age > 0.6 ? 0.8 : 0.45;
      k.x = (k.x + k.v * age) * (1 - w) + h.x * w; k.v += (h.v - k.v) * 0.4; k.slowV += (h.v - k.slowV) * 0.1; k.brake = Math.max(0, (k.slowV - k.v) / 0.85);
     
      const e = h.y - (k.y + k.vy * Math.min(age, 1.5)); k.y += k.vy * Math.min(age, 1.5) + e * (age > 0.6 ? 0.5 : 0.22); k.vy = clamp(k.vy * 0.97 + e * 0.06, -2.6, 2.6);   // sideways motion, for lane changes
      k.seen = t; k.hits++; k.top = Math.max(k.top, k.v); if (k.hits === 5 && k.orphan) this.reunite(k, t);
      if (k.hazard) { // we thought it was missing, but here it is
        if (k.v > 3.5) { const z = k.hazard; k.hazard = null; this.drop(z, z.level === 'red' ? 'is moving again' : 'was found again'); }
      }
      if (k.hits >= 5 && k.v < 1.7) { k.slow = (k.slow || 0) + 1; if (k.slow >= 3 && !k.hazard && !this.isQuiet(k)) this.raise(k, 'red', 'seen stopping'); } else k.slow = 0;
    }

    // A new track is now certain. Is it a vehicle we lost sight of a moment ago?
    reunite(n, t) {
      if (this.tracks.some(k => k !== n && k.hits >= 5 && !k.hazard && t - k.seen < 0.7 && Math.abs(k.x - n.x) < 9 && Math.abs(k.y - n.y) < 2.4)) return; // a twin of a live track
      let best = null, cost = 1;
      for (const k of this.tracks) {
        const gap = n.born - k.seen; if (k === n || k.hits < 5 || gap < -0.4 || t - k.seen < 0.3 || (k.hazard && k.hazard.why !== 'went missing')) continue;
        const c = Math.abs(n.bornX - k.x - k.v * gap) / (7 + 0.22 * k.v * Math.max(0, gap)) * 0.6 + Math.abs(n.bornY - k.y) / 4.2 * 0.4 + Math.max(0, Math.abs(n.v - k.v) - 5) / 8;
        if (c < cost && Math.abs(n.bornY - k.y) < 4.2) { cost = c; best = k; }
      }
      if (!best || cost > 0.62) return;
      n.orphan = false; n.hits += best.hits; if (best.hazard) this.drop(best.hazard, 'was found again'); this.tracks = this.tracks.filter(k => k !== best);
    }

    unknown(h, t) {
      // Is it a stopped vehicle that is setting off?
      // It must start from that exact spot and be followed for 10 m before the lights clear.
      const z = h.v < 8 && this.hazards.find(z => z.why === 'seen stopping' && Math.abs((z.px || z.x) - h.x) < 3.2 && Math.abs(z.y - h.y) < 2);
      if (z) { z.px = h.x; if (h.x > z.x + 10) { const k = z.track; k.hazard = null; k.x = h.x; k.y = h.y; k.v = h.v; k.seen = t; k.slow = 0; this.drop(z, 'is moving again'); } return; }
      this.tracks.push({ id: this.nextId++, x: h.x, y: h.y, vy: 0, v: h.v, seen: t, born: t, bornX: h.x, bornY: h.y, hits: 1, top: h.v, slowV: h.v, brake: 0, fromQueue: this.quiet.some(q => t < q.until && h.x > q.x - 250 && h.x < q.x + 150), hazard: null, gate: {}, orphan: h.x > POSTS[4].x + 52 || this.tracks.some(k => k.hits >= 5 && t - k.seen < 2 && Math.abs(k.x + k.v * (t - k.seen) - h.x) < 12 && Math.abs(k.y - h.y) < 2.6) });
    }

    merge(t) {
      const live = this.tracks;
      for (let i = 0; i < live.length; i++) for (let j = live.length - 1; j > i; j--) {
        const a = live[i], b = live[j];
        if (a.hazard || b.hazard || t - a.seen > 0.4 || t - b.seen > 0.4) continue;
        if (Math.abs(a.x - b.x) < 3.5 && Math.abs(a.y - b.y) < 2 && Math.abs(a.v - b.v) < 3) live.splice(j, 1);
      }
    }

    checkMissing(t) {
      this.finished = this.finished.filter(k => t - k.seen < 40); const before = this.tracks;
      this.tracks = this.tracks.filter(k => {
        const age = t - k.seen;
        if (k.hits < 5) return age < 0.7;
        if (k.hazard && k.hazard.level === 'red') return true;
        // Rule 1: it was slowing right down, then the radar lost it (radar cannot see a still object)
        if (k.v < 3.6 && age > 0.7 && k.x < LAST_RADAR + 90) { if (this.isQuiet(k)) return false; this.raise(k, 'red', 'seen stopping'); return true; }
        // Rule 1b: it was braking hard when it left one radar's view, and is overdue in the next one
        if (k.hits >= 10 && k.brake > 1.7 && k.v < 16 && !this.isQuiet(k)) {
          const stop = k.v * k.v / (2 * k.brake), next = POSTS.find((p, i) => p.radar && this.alive[i] && p.x + (k.y > 7 ? 27 : 17) > k.x + 1);
          const seenAt = next ? next.x + (k.y > 7 ? 27 : 17) : Infinity;
          if (k.x + stop < seenAt + 6 && age > (seenAt - k.x) / Math.max(3, k.v * 0.7) + 0.8 && next) { k.x += stop; k.v = 0; this.raise(k, 'red', 'went missing', 'A vehicle braked hard and did not reach the next post'); return true; }
        }
        // Rule 2: it passed one post but never reached the next ones
        const px = k.x + k.v * age; let missed = 0;
        POSTS.forEach((p, i) => { const mid = p.x + 38; if (p.radar && this.alive[i] && mid > k.x + 8 && mid < px - 14) missed++; });
        if (missed >= MISS_AMBER && !k.hazard) { // is there a track that started from nowhere and fits this vehicle? Then it is the same one
          const same = before.concat(this.finished).find(q => q !== k && q.orphan && q.hits >= 5 && q.born > k.seen - 2.6 && Math.abs(q.bornX - k.x - k.v * (q.born - k.seen)) < 7 + 6 * Math.max(0, q.born - k.seen) && Math.abs(q.bornY - k.y) < 4.2 && Math.abs(q.v - k.v) < 12);
          if (same) { same.orphan = false; return false; }
        }
        if (missed >= MISS_AMBER && k.fromQueue && !k.hazard) return false;   // it set off from a cleared queue and sped up, so its old speed says little about where it should be
        if (missed >= MISS_RED) { this.raise(k, 'red', 'went missing'); return true; }
        if (missed >= MISS_AMBER && !k.hazard) this.raise(k, 'amber', 'went missing');
        const keep = k.hazard || (px < LAST_RADAR + 120 && age < 25); if (!keep && k.orphan) this.finished.push(k); return keep;
      });
    }

    raise(k, level, why, text) {
      if (k.hazard) { if (k.hazard.level === 'amber' && level === 'red') { k.hazard.level = 'red'; k.hazard.why = why; k.hazard.redAt = this.t; this.note(text || 'A third post missed it too. Confirmed', 'red', k.x); } return; }
      const z = { x: k.x, y: k.y, far: why === 'went missing' ? k.x + GAP : k.x, level, why, at: this.t, redAt: level === 'red' ? this.t : null, passed: 0, track: k };
      k.hazard = z; this.hazards.push(z);
      this.note(text || why === 'seen stopping' ? text || 'Radar saw a vehicle stop on the road' : 'A vehicle passed one post but not the next two', level, k.x);
    }
    drop(z, why) { const i = this.hazards.indexOf(z); if (i >= 0) { this.hazards.splice(i, 1); this.note(`The vehicle ${why}. Lights cleared`, 'ok', z.x); } }

    // The breakdown crew presses reset once the road is empty. Vehicles they send off
    // are slow at first, so a vehicle that has only ever been slow there is ignored for 15 s.
    crewReset() {
      if (!this.hazards.length) return;
      this.quiet = this.hazards.map(z => ({ x: z.x, until: this.t + 15 }));
      // Start afresh around each spot: vehicles queued there are followed as new ones
      this.tracks = this.tracks.filter(k => !this.hazards.some(z => k === z.track || (k.x > z.x - 250 && k.x < z.x + 90))); this.hazards = [];
      this.note('Breakdown crew cleared the road and pressed reset', 'ok', this.quiet[0].x);
    }
    isQuiet(k) { return k.top < 6 && !(k.top > 2.5 && k.brake > 0.8) && this.quiet.some(q => this.t < q.until && k.x > q.x - 90 && k.x < q.x + 60); } // only ones that were never fast and are not braking again

    checkClear(t) {
      for (const z of [...this.hazards]) {
        for (const k of this.tracks) {
          if (k === z.track || k.hazard || k.hits < 5 || t - k.seen > 0.5) continue;
          const g = k.gate[z.at + ':' + z.x.toFixed(1)] || (k.gate[z.at + ':' + z.x.toFixed(1)] = { ok: k.x < z.x - 6, done: false });
          if (g.done || !g.ok) continue;
          if (k.x > z.x - 14 && Math.abs(k.y - z.y) > 1.25) g.ok = false;       // it drove round, not through
          if (k.x > z.far + 14 && g.ok) { g.done = true; z.passed++; }
        }
        if (z.passed >= 3) { this.tracks = this.tracks.filter(k => k !== z.track); this.drop(z, 'has gone: three others drove through that spot'); }
      }
    }

    setLights() {
      // The radar post nearest to a stopped or missing vehicle also shines a white light on the road there
      this.flood = POSTS.map(() => false);
      for (const z of this.hazards) for (const x of z.why === 'went missing' ? [z.x, z.far] : [z.x]) {
        let b = -1; POSTS.forEach((p, i) => { if (p.radar && this.alive[i] && this.silentSince[i] === null && (b < 0 || Math.abs(p.x - x) < Math.abs(POSTS[b].x - x))) b = i; });
        if (b >= 0) this.flood[b] = true;
      }
      this.lights = POSTS.map((p, i) => {
        if (!this.alive[i] || this.silentSince[i] !== null) return 'dead';
        let s = 'off';
        if ((POSTS[i - 1] && !this.alive[i - 1]) || (POSTS[i + 1] && !this.alive[i + 1])) s = 'fault';
        for (const z of this.hazards) if (p.x < z.x + 4 && p.x > z.x - WARN_DISTANCE) { if (z.level === 'red') return 'red'; s = 'amber'; }
        return s;
      });
    }
  }

  /* ------------------------------------------------------------------ world */
  class World {
    constructor(o = {}) {
      this.seed = o.seed || 1; this.redroad = o.redroad !== false; this.env = o.env || { rain: 0, fog: false, night: true };
      this.flow = o.flow === undefined ? 800 : o.flow; this.obey = o.obey === undefined ? 0.7 : o.obey;
      this.spawnRand = rng(this.seed); this.radarRand = rng(this.seed + 999); this.pick = rng(this.seed + 77);
      this.t = 0; this.vehicles = []; this.nextId = 1; this.queue = [[], []]; this.nextSpawn = 0; this.scanAt = 0;
      this.detector = new Detector(); this.postOk = POSTS.map(() => true); this.scans = [];
      this.pending = []; this.incidents = []; this.events = [];
      this.stats = { crashes: 0, impact: 0, passed: 0, nearMiss: 0, falseRed: 0 };
      this.judged = new WeakSet();
    }
    get lights() { return this.redroad ? this.detector.lights : POSTS.map(() => 'none'); }

    make(kind, x, y, v) {
      const k = KINDS[kind], r = this.spawnRand, v0 = Math.max(9, (k.speed[0] + k.speed[1] * clamp(r.normal(), -2, 2)) / 3.6);
      const c = { id: this.nextId++, kind, len: k.len, wid: k.wid, x, y, ty: y, v: v === undefined ? v0 : v, v0, a: 0, react: 1.2 + r() * 1.4, eyes: 0.8 + r() * 0.45, obeyDraw: r(), swerve: r(), look: r(), state: 'drive', known: new Map(), redSince: null, warned: 0, stoppedAt: null };
      this.vehicles.push(c); return c;
    }

    spawn() {
      while (this.flow > 0 && this.t >= this.nextSpawn) {
        const r = this.spawnRand; let u = r(), kind = 'car';
        for (const k in KINDS) { if (u < KINDS[k].share) { kind = k; break; } u -= KINDS[k].share; }
        const lane = r() < (KINDS[kind].big || kind === 'bike' ? 0.82 : 0.5) ? 0 : 1;
        if (this.queue[lane].length < 6) this.queue[lane].push(kind);
        this.nextSpawn = this.t + 0.4 - Math.log(1 - r()) * Math.max(0.1, 3600 / this.flow - 0.4);
      }
      this.queue.forEach((q, lane) => {
        if (!q.length) return; const y = ROAD.lanes[lane];
        let last = null; for (const c of this.vehicles) if (Math.abs(c.ty - y) < 2 && (!last || c.x < last.x)) last = c;
        if (last && last.x - last.len < ROAD.start + 24) return;
        const c = this.make(q.shift(), ROAD.start, y); c.v = c.v0 * RAIN_SPEED[this.env.rain] * (this.env.fog ? 0.75 : 1);
        if (last && last.x - last.len - ROAD.start < 70) c.v = Math.min(c.v, last.v + 1);
      });
    }

    /* Ask for a breakdown. o.id stops that exact vehicle. Otherwise one of the
       right kind is chosen, or added if none is in the watched stretch. */
    breakdown(o = {}) { this.pending.push(Object.assign({ kind: 'truck', where: 'lane', asked: this.t }, o)); }
    fail(c, where) {
      if (c.state !== 'drive') return; c.state = 'failing'; c.where = where; c.failAt = this.t;
      if (where === 'shoulder') c.ty = ROAD.shoulder; else if (where === 'fast') c.ty = ROAD.lanes[1];
      this.incidents.push({ id: c.id, kind: c.kind, x: c.x, asked: this.t, stopped: null, red: null, amber: null, why: null });
    }
    room(x, y, len) { return this.vehicles.every(c => Math.abs(c.y - y) > 2.3 || c.x - c.len > x + 14 || c.x < x - len - 22); }
    runPending() {
      this.pending = this.pending.filter(o => {
        if (o.id) { const c = this.vehicles.find(c => c.id === o.id); if (c) this.fail(c, o.where); return false; }
        const wait = this.t - o.asked;
        if (o.where === 'hidden') { // a bike that stops while a truck beside it blocks the radar
          if (!this.room(395, ROAD.lanes[1], 14) || !this.room(395, ROAD.lanes[0], 14)) return wait < 15;
          const v = 15, t = this.make('truck', 398, ROAD.lanes[0], v), b = this.make('bike', 394, ROAD.lanes[1], v);
          t.v0 = b.v0 = v; b.failX = 610; return false;
        }
        const lo = 545, hi = 790, y = ROAD.lanes[1];
        const c = this.vehicles.filter(c => c.state === 'drive' && !c.user && c.v > 8 && c.kind === o.kind && c.x > lo && c.x < hi && (o.where !== 'fast' || Math.abs(c.y - y) < 1) && (o.where !== 'shoulder' || Math.abs(c.y - ROAD.lanes[0]) < 1)).sort((a, b) => Math.abs(a.x - 620) - Math.abs(b.x - 620))[0];
        if (c) { this.fail(c, o.where); return false; }
        const ly = o.where === 'fast' ? ROAD.lanes[1] : ROAD.lanes[0];
        if (wait > 1 && this.room(450, ly, KINDS[o.kind].len)) { const n = this.make(o.kind, 450, ly, 15); n.failX = 600; n.failWhere = o.where; return false; }
        return wait < 30;
      });
    }
    clearRoad() { // breakdown crew: vehicles that can drive set off, crashed ones are towed
      this.pending = []; this.detector.crewReset();
      this.vehicles = this.vehicles.filter(c => c.state !== 'crashed');
      for (const c of this.vehicles) if (c.state === 'failing' || c.state === 'broken') { c.state = 'drive'; c.failX = null; c.stoppedAt = null; if (c.y < 3.5) c.ty = ROAD.lanes[0]; }
      this.incidents.forEach(i => { i.over = true; });
    }

    drive(c, dt) {
      const env = this.env, bmax = RAIN_BRAKE[env.rain] * (c.kind === 'bike' ? 0.88 : KINDS[c.kind].big ? 0.65 : 1), S = this.S;
      if (c.state === 'crashed') { c.v = Math.max(0, c.v - 9 * dt); c.x += c.v * dt; return; }
      if (c.failX && c.x > c.failX) { c.failX = null; this.fail(c, c.failWhere || 'lane'); }
      if (c.state === 'failing' || c.state === 'broken') {
        c.a = c.v > 0 ? -2.8 : 0; c.v = Math.max(0, c.v - 2.8 * dt); c.x += c.v * dt; this.slide(c, dt, 1.5);
        if (c.v === 0 && c.state === 'failing') { c.state = 'broken'; c.stoppedAt = this.t; const i = this.incidents.find(i => i.id === c.id && !i.stopped); if (i) { i.stopped = this.t; i.x = c.x; } }
        return;
      }
      if (c.user) { // the judge is driving
        const u = c.input || {}; c.a = u.brake ? -bmax : u.gas ? 2.4 : -0.05;
        c.v = clamp(c.v + c.a * dt, 0, 33); c.x += c.v * dt; c.y = clamp(c.y + (u.steer || 0) * Math.min(3.4, c.v * 0.25) * dt, 1.6, 10.2); c.ty = c.y; return;
      }
      // Warning lights
      let red = false, amber = false; const L = this.lights;
      for (let i = 0; i < POSTS.length; i++) { const d = POSTS[i].x - c.x; if (d < -8 || d > S.red) continue; if (L[i] === 'red') red = true; else if (L[i] === 'amber') amber = true; }
      if (red || amber) { if (c.redSince === null) c.redSince = this.t; } else if (c.redSince !== null && this.t - (c.lastWarn || 0) > 12) c.redSince = null;
      if (red || amber) { c.lastWarn = this.t; c.lastRed = red; }
      c.warned = c.redSince !== null && this.t - c.redSince > c.react && c.obeyDraw < this.obey ? (c.lastRed ? 2 : 1) : 0;
      let vt = c.v0 * RAIN_SPEED[env.rain] * (env.fog ? 0.75 : 1);
      if (c.warned === 2) vt = Math.min(vt, 40 / 3.6); else if (c.warned === 1) vt = Math.min(vt, 60 / 3.6);
      const react = c.react * (c.redSince !== null && this.t - c.redSince > c.react ? 0.6 : 1);   // red lights make every driver more alert, even those who do not slow down
      // Vehicle ahead, if this driver has noticed it
      const ahead = y => { let b = null; for (const o of this.vehicles) if (o !== c && o.x > c.x && Math.min(Math.abs(o.y - y), Math.abs(o.ty - y)) < (o.wid + c.wid) / 2 + 0.35 && (!b || o.x - o.len < b.x - b.len)) if (this.notices(c, o, react)) b = o; return b; };
      let lead = ahead(c.ty);
      const rate = c.fast ? 3.6 : Math.min(2.3, 0.5 + c.v * 0.18);
      if (Math.abs(c.ty - c.y) > 0.3) { // still moving across: do not cut the corner of whatever is in the old lane
        const o = ahead(c.y); if (o && o !== lead) { const gap = o.x - o.len - c.x, clear = (o.wid + c.wid) / 2 + 0.3 - Math.abs(c.y - o.y); if (clear > 0 && clear / rate > (gap - 1.5) / Math.max(0.5, c.v - o.v) && (!lead || o.x - o.len < lead.x - lead.len)) lead = o; }
      }
      const free = 1 - Math.pow(c.v / Math.max(1, vt), 4); let brake = 0;
      if (lead) { const gap = Math.max(0.3, lead.x - lead.len - c.x), T = env.rain || env.fog ? 1.7 : 1.35, s = 2.6 + Math.max(0, c.v * T + c.v * (c.v - lead.v) / (2 * Math.sqrt(KINDS[c.kind].accel * 2.4))); brake = (s / gap) * (s / gap); }
      c.a = clamp(KINDS[c.kind].accel * (free - brake), -bmax, 3);
      if (!lead || c.a > -3) c.a = Math.max(c.a, c.v > vt ? -2.6 : -bmax);
      // Move over when stuck behind something slow
      if (lead && Math.abs(c.y - c.ty) < 0.3 && lead.v < vt - 3) {
        const gap = lead.x - lead.len - c.x, need = (c.v - lead.v) * (c.v - lead.v) / (2 * Math.max(1, gap - 2)), other = Math.abs(c.ty - ROAD.lanes[0]) < 1 ? ROAD.lanes[1] : ROAD.lanes[0];
        const panic = need > bmax * 0.8;
        if (gap < 130 && (!panic || c.swerve < DODGE)) {
          const ok = this.vehicles.every(o => { if (o === c || Math.min(Math.abs(o.y - other), Math.abs(o.ty - other)) > 2.2) return true; const back = c.x - c.len - o.x, front = o.x - o.len - c.x; return front > 0 ? front > 6 + Math.max(0, c.v - o.v) * 2.2 : back > 4 + Math.max(0, o.v - c.v) * 2.4 + o.v * 0.35; });
          if (ok) { // the driver looked first, so already knows about any lit vehicle in the new lane
            c.ty = other; c.fast = panic; for (const o of this.vehicles) if (o.x > c.x && o.state === 'drive' && Math.abs(o.y - other) < 2.2 && o.x - c.x < this.S.tail) c.known.set(o.id, -99);
          }
        }
      }
      c.v = Math.max(0, c.v + c.a * dt); c.x += c.v * dt; this.slide(c, dt, rate);
    }
    slide(c, dt, rate) { const d = c.ty - c.y, m = Math.min(Math.abs(d), rate * dt * (c.v > 0.3 ? 1 : 0)); c.y += Math.sign(d) * m; if (Math.abs(d) < 0.05) c.fast = false; }
    floodlit(o) { return this.redroad && this.detector.flood.some((f, i) => f && Math.abs(POSTS[i].x - (o.x - o.len / 2)) < 42); }
    notices(c, o, react) {
      const gap = o.x - o.len - c.x, lit = o.state === 'drive' || (o.state === 'failing' && o.v > 6) || (o.state === 'crashed' && o.id % 2 === 0);   // half of the wrecks still have a light on
      let s = c.known.get(o.id);
      const following = s !== undefined && gap < 100;   // it was right behind and saw the brake lights
      if (!following && gap > (lit ? this.S.tail : (this.floodlit(o) ? this.S.flood : this.S.dark) * c.eyes)) return false;
      if (s === undefined) { c.known.set(o.id, this.t); return false; }
      return this.t - s >= react;
    }

    collide() {
      const V = this.vehicles;
      for (let i = 0; i < V.length; i++) for (let j = 0; j < V.length; j++) {
        const c = V[i], o = V[j]; if (i === j || c.x > o.x || c.x < o.x - o.len || c.state === 'crashed') continue;
        if (Math.abs(c.y - o.y) > (c.wid + o.wid) / 2 - 0.12) continue;
        const dv = c.v - o.v;
        if (dv > 1.2) {
          this.stats.crashes++; this.stats.impact += dv * 3.6; this.events.push({ t: this.t, type: 'crash', x: c.x, y: c.y, speed: dv * 3.6, id: c.id, user: !!c.user });
          c.state = 'crashed'; c.crashedAt = this.t; c.v = Math.max(0, o.v - 0.5); c.x = o.x - o.len - 0.1;
          if (o.state === 'drive') { o.state = 'crashed'; o.crashedAt = this.t; }
        } else { c.x = o.x - o.len - 0.2; c.v = Math.min(c.v, o.v); }
      }
    }

    radarScan() {
      const R = this.radarRand, factor = RAIN_RANGE[this.env.rain], out = []; this.scans = [];
      POSTS.forEach((p, i) => {
        if (!p.radar || !this.postOk[i]) return;
        const near = this.vehicles.filter(c => c.x > p.x - 2 && c.x - c.len < p.x + 104).map(c => { const dx = Math.max(0.5, c.x - c.len - p.x); return { c, dx, d: Math.hypot(dx, c.y), a: Math.atan2(c.y, dx) }; });
        const hits = [];
        for (const n of near) {
          const c = n.c; if (n.d > KINDS[c.kind].range * factor || n.a > 0.349 || c.v < 0.7) continue;   // 20 degree view; cannot see still objects
          if (near.some(b => b !== n && b.d < n.d - 1.5 && Math.abs(b.a - n.a) < (KINDS[b.c.kind].big ? 1.5 : 0.5) / b.d && !(Math.abs(b.c.y - c.y) < 1 && b.c.kind !== 'truck' && b.c.kind !== 'bus'))) continue;
          if (R() > 0.85) continue;
          hits.push({ x: c.x - c.len + R.normal() * 0.6, y: c.y + R.normal() * (0.25 + 0.007 * n.d), v: c.v + R.normal() * 0.25 }); this.scans.push({ post: i, id: c.id });
        }
        out.push({ post: i, hits });
      });
      return out;
    }

    step(dt = 0.05) {
      this.t += dt; this.S = sight(this.env); this.spawn(); this.runPending();
      this.vehicles.sort((a, b) => b.x - a.x);
      for (const c of this.vehicles) this.drive(c, dt);
      this.collide();
      this.vehicles = this.vehicles.filter(c => { if (c.x > ROAD.end && !c.user) { this.stats.passed++; return false; } return !(c.state === 'crashed' && !c.user && this.t - c.crashedAt > WRECK_STAYS); });
      if (this.redroad && this.t >= this.scanAt) { this.scanAt = this.t + 0.0999; this.detector.update(this.t, this.postOk, this.radarScan()); this.judge(); }
    }

    // Marks the detector against what really happened. The detector never sees this.
    judge() {
      const D = this.detector;
      for (const i of this.incidents) if (i.stopped && !i.over) for (const z of D.hazards) if (z.at > i.stopped - 4 && Math.abs(z.x - i.x) < 100) { // an older alarm nearby does not count
        if (i.amber === null) i.amber = this.t - i.stopped;
        if (z.level === 'red' && i.red === null) { i.red = Math.max(0, z.redAt - i.stopped); i.why = z.why; }
      }
      for (const z of D.hazards) if (z.level === 'red' && !this.judged.has(z)) {
        this.judged.add(z);
        if (!this.vehicles.some(c => c.v < 4.5 && Math.abs(c.x - z.x) < 130)) this.stats.falseRed++;
      }
    }
    run(seconds) { const n = Math.round(seconds / 0.05); for (let i = 0; i < n; i++) this.step(0.05); return this; }
  }

  // One night: settle for 60 s, break something down, watch for `watch` seconds
  function night(o) {
    const w = new World(o); w.run(60);
    if (o.deadPost) w.postOk[6] = false;
    w.run(3); const base = w.stats.crashes, f0 = w.stats.falseRed;
    if (o.kind) w.breakdown({ kind: o.kind, where: o.where || 'lane' });
    w.run(o.watch || 120);
    const i = w.incidents[0];
    return { crashes: w.stats.crashes - base, impact: w.stats.impact, happened: !!(i && i.stopped), red: i ? i.red : null, why: i ? i.why : null, falseRed: w.stats.falseRed - f0, stayed: !!(i && i.stopped) && w.detector.hazards.some(z => z.level === 'red' && z.at > i.stopped - 4 && Math.abs(z.x - i.x) < 100) };
  }

  return { ROAD, POSTS, GAP, KINDS, LAST_RADAR, World, Detector, night, sight, rng };
});
