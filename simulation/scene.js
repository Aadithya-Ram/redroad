/* The 3D highway. Draws whatever the engine says and decides nothing itself.
   Engine x = along the road (three.js x). Engine y = distance from the posts (three.js z). */
(function () {
  'use strict';
  const T = THREE, { ROAD, POSTS } = RedRoad;
  T.ColorManagement.legacyMode = false; // treat colour codes the way a screen does
  const RED = 0xff1408, AMBER = 0xffa01e;
  const rand = RedRoad.rng(42);
  const std = (color, rough = 0.7, metal = 0.05, extra) => new T.MeshStandardMaterial(Object.assign({ color, roughness: rough, metalness: metal }, extra));
  const glowMat = (color, k = 1) => new T.MeshBasicMaterial({ color: new T.Color(color).multiplyScalar(k) });

  function canvasTex(w, h, paint, repeat) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; paint(c.getContext('2d'), w, h);
    const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 8; if (repeat) t.wrapS = t.wrapT = T.RepeatWrapping; return t;
  }
  const softDot = canvasTex(128, 128, (g, w) => { const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.18, 'rgba(255,255,255,.55)'); r.addColorStop(0.5, 'rgba(255,255,255,.12)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, w, w); });
  const poolTex = canvasTex(256, 128, (g, w, h) => { g.translate(w / 2, h / 2); g.scale(1, h / w); const r = g.createRadialGradient(0, 0, 0, 0, 0, w / 2); r.addColorStop(0, 'rgba(255,255,255,.95)'); r.addColorStop(0.45, 'rgba(255,255,255,.42)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(-w, -w, 2 * w, 2 * w); });
  const beamTex = canvasTex(256, 128, (g, w, h) => {
    const im = g.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const u = x / w, v = (y / h - 0.5) * 2, spread = 0.22 + 0.7 * u, a = Math.exp(-(v * v) / (spread * spread) * 2.6) * Math.pow(1 - u, 1.5) * Math.min(1, u * 9), i = (y * w + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = 255; im.data[i + 3] = a * 235; }
    g.putImageData(im, 0, 0);
  });

  /* ---------------------------------------------------------------- vehicles */
  const M = {
    rubber: std(0x0b0b0c, 0.9), rim: std(0x8b9096, 0.4, 0.6), glass: std(0x0a0f16, 0.12, 0.3), dark: std(0x17191c, 0.8), chrome: std(0xb8bec6, 0.25, 0.7),
    head: glowMat(0xfff0cf, 3.2), tail: glowMat(0xff1408, 1.3), brake: glowMat(0xff1408, 4), dim: glowMat(0xff1408, 0.16), off: std(0x2a1514, 0.4), offHead: std(0x55585c, 0.3),
    cabin: glowMat(0xffdf9e, 0.55), skin: std(0x7a5138, 0.8), helmet: std(0xd8dde2, 0.3), cloth: std(0x2f4a63, 0.9), cargo: std(0x6b5a3e, 0.95)
  };
  const box = (w, h, d, m, x, y, z) => { const b = new T.Mesh(new T.BoxGeometry(w, h, d), m); b.position.set(x, y, z); return b; };
  function side(points, width, mat, bevel = 0.07) {
    const s = new T.Shape(); points.forEach((p, i) => i ? s.lineTo(p[0], p[1]) : s.moveTo(p[0], p[1])); s.closePath();
    const g = new T.ExtrudeGeometry(s, { depth: width - 2 * bevel, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 3 }); g.translate(0, 0, -(width - 2 * bevel) / 2);
    return new T.Mesh(g, mat);
  }
  const wheelGeo = {};
  function wheel(r, w, x, z) {
    const key = r + '_' + w; if (!wheelGeo[key]) { const a = new T.CylinderGeometry(r, r, w, 22); a.rotateX(Math.PI / 2); const b = new T.CylinderGeometry(r * 0.58, r * 0.58, w + 0.02, 14); b.rotateX(Math.PI / 2); wheelGeo[key] = [a, b]; }
    const g = new T.Group(); g.add(new T.Mesh(wheelGeo[key][0], M.rubber), new T.Mesh(wheelGeo[key][1], M.rim)); g.position.set(x, r, z); return g;
  }
  const PAINT = [0xc9ced4, 0xe8e8e6, 0x23272d, 0x7d1c1f, 0x1d4577, 0x5d6369, 0xb8bdb4, 0x2c5545].map(c => std(c, 0.32, 0.25));
  const TRUCKS = [[0xc4541c, 0x7a5a2c], [0x1f5fa8, 0x4d5a66], [0xd49a1a, 0x6a5133], [0x2f7a4a, 0x5a5346]].map(c => [std(c[0], 0.5, 0.1), std(c[1], 0.9)]);
  const BUSES = [0xd8dadd, 0xb03a2a, 0x2b6aa0].map(c => std(c, 0.4, 0.15));
  const truckArt = canvasTex(512, 256, (g, w, h) => {
    g.fillStyle = '#c98a1b'; g.fillRect(0, 0, w, h); g.fillStyle = '#8f1f17'; g.fillRect(0, 0, w, 34); g.fillRect(0, h - 34, w, 34); g.fillStyle = '#f3e3b5';
    for (let i = 0; i < 16; i++) { g.beginPath(); g.moveTo(i * 32, 34); g.lineTo(i * 32 + 16, 8); g.lineTo(i * 32 + 32, 34); g.fill(); }
    g.fillStyle = '#7c1410'; g.font = '700 58px Georgia'; g.textAlign = 'center'; g.fillText('HORN OK PLEASE', w / 2, 150, w - 30);
  });
  const artMat = new T.MeshStandardMaterial({ map: truckArt, roughness: 0.75 });

  function lamp(list, w, h, d, x, y, z) { const b = box(w, h, d, M.head, x, y, z); list.push(b); return b; }
  function build(kind, id) {
    const g = new T.Group(), heads = [], tails = []; g.userData = { heads, tails };
    if (kind === 'car') {
      const p = PAINT[id % PAINT.length];
      g.add(side([[-2.08, 0.32], [2.02, 0.32], [2.1, 0.62], [1.95, 0.78], [0.98, 0.92], [-1.75, 0.98], [-2.1, 0.86]], 1.74, p));
      g.add(side([[-1.72, 0.96], [1.0, 0.9], [0.28, 1.4], [-0.95, 1.43]], 1.48, M.glass, 0.09));
      g.add(box(1.16, 0.05, 1.3, p, -0.34, 1.5, 0));
      [[1.3, 0.78], [1.3, -0.78], [-1.3, 0.78], [-1.3, -0.78]].forEach(q => g.add(wheel(0.32, 0.22, q[0], q[1])));
      for (const z of [0.62, -0.62]) { g.add(lamp(heads, 0.06, 0.13, 0.36, 2.13, 0.66, z)); g.add(lamp(tails, 0.06, 0.14, 0.38, -2.16, 0.78, z)); }
      g.add(box(0.05, 0.12, 0.5, M.chrome, -2.17, 0.55, 0));
    } else if (kind === 'truck') {
      const [cab, load] = TRUCKS[id % TRUCKS.length];
      g.add(box(10.2, 0.28, 1.1, M.dark, 0, 0.85, 0));
      g.add(side([[3.15, 0.75], [5.12, 0.75], [5.15, 1.7], [4.92, 2.72], [3.15, 2.78]], 2.35, cab, 0.06));
      g.add(box(0.06, 0.78, 2.05, M.glass, 5.08, 2.12, 0)); g.add(box(0.85, 0.6, 2.38, M.glass, 4.35, 2.1, 0)); g.add(box(0.5, 0.42, 2.3, cab, 4.55, 3.0, 0));
      g.add(box(8.0, 1.75, 2.4, load, -1.05, 1.95, 0));
      for (let i = 0; i < 9; i++) g.add(box(0.09, 1.8, 2.5, cab, -4.95 + i * 0.97, 1.95, 0));
      g.add(box(8.1, 0.12, 2.52, cab, -1.05, 2.85, 0));
      const top = new T.Mesh(new T.CylinderGeometry(1.18, 1.18, 7.8, 18, 1, false, 0, Math.PI), M.cargo); top.rotation.set(0, 0, Math.PI / 2); top.rotation.order = 'YXZ'; top.scale.set(0.55, 1, 1); top.position.set(-1.05, 2.86, 0); top.rotation.x = 0; g.add(top);
      const back = new T.Mesh(new T.PlaneGeometry(2.36, 1.5), artMat); back.rotation.y = -Math.PI / 2; back.position.set(-5.07, 2.0, 0); g.add(back);
      [[4.1, 1], [4.1, -1], [-2.9, 1], [-2.9, -1], [-4.1, 1], [-4.1, -1]].forEach(q => g.add(wheel(0.5, 0.42, q[0], q[1])));
      for (const z of [0.9, -0.9]) { g.add(lamp(heads, 0.06, 0.24, 0.34, 5.2, 1.02, z)); g.add(lamp(tails, 0.06, 0.2, 0.32, -5.12, 0.96, z)); }
    } else if (kind === 'bus') {
      const p = BUSES[id % BUSES.length];
      g.add(side([[-5.45, 0.5], [5.42, 0.5], [5.5, 1.5], [5.25, 3.02], [-5.45, 3.05]], 2.45, p, 0.08));
      for (let i = 0; i < 8; i++) { const lit = (id * 7 + i * 3) % 5 < 3; for (const z of [1.24, -1.24]) g.add(box(1.05, 0.75, 0.03, lit ? M.cabin : M.glass, -4.6 + i * 1.2, 2.2, z)); }
      g.add(box(0.05, 1.15, 2.1, M.glass, 5.43, 2.1, 0)); g.add(box(0.05, 0.7, 1.9, M.glass, -5.55, 2.3, 0)); g.add(box(10.4, 0.1, 2.51, M.dark, 0, 1.2, 0));
      [[3.5, 1.05], [3.5, -1.05], [-3.2, 1.05], [-3.2, -1.05]].forEach(q => g.add(wheel(0.5, 0.35, q[0], q[1])));
      for (const z of [0.9, -0.9]) { g.add(lamp(heads, 0.06, 0.2, 0.36, 5.6, 0.92, z)); g.add(lamp(tails, 0.06, 0.3, 0.2, -5.58, 1.1, z)); }
    } else {
      const p = PAINT[(id * 3) % PAINT.length], tyre = new T.TorusGeometry(0.29, 0.06, 8, 20);
      for (const x of [0.66, -0.66]) { const w = new T.Mesh(tyre, M.rubber); w.position.set(x, 0.35, 0); g.add(w); const h = new T.Mesh(new T.CylinderGeometry(0.1, 0.1, 0.12, 10), M.rim); h.rotation.x = Math.PI / 2; h.position.copy(w.position); g.add(h); }
      g.add(side([[-0.75, 0.72], [-0.3, 0.42], [0.35, 0.42], [0.55, 0.82], [0.2, 0.98], [-0.15, 0.8]], 0.26, p, 0.05)); g.add(box(0.62, 0.1, 0.27, M.dark, -0.42, 0.86, 0));
      const fork = box(0.06, 0.72, 0.1, M.chrome, 0.62, 0.68, 0); fork.rotation.z = 0.3; g.add(fork); g.add(box(0.05, 0.05, 0.66, M.dark, 0.48, 1.08, 0));
      const body = new T.Mesh(new T.CapsuleGeometry(0.17, 0.42, 4, 10), M.cloth); body.position.set(-0.22, 1.22, 0); body.rotation.z = -0.28; g.add(body);
      for (const z of [0.2, -0.2]) { const arm = box(0.56, 0.09, 0.09, M.cloth, 0.16, 1.24, z); arm.rotation.z = -0.35; g.add(arm); const leg = box(0.5, 0.12, 0.12, M.dark, -0.04, 0.82, z); leg.rotation.z = -0.3; g.add(leg); const shin = box(0.1, 0.46, 0.1, M.dark, 0.12, 0.55, z); g.add(shin); }
      const helm = new T.Mesh(new T.SphereGeometry(0.16, 16, 12), id % 3 ? M.helmet : M.dark); helm.position.set(-0.08, 1.66, 0); g.add(helm);
      g.add(lamp(heads, 0.08, 0.16, 0.18, 0.72, 0.96, 0)); g.add(lamp(tails, 0.05, 0.09, 0.18, -0.85, 0.82, 0));
    }
    // glow and light on the road
    const spr = (color, s, x, y) => { const q = new T.Sprite(new T.SpriteMaterial({ map: softDot, color, blending: T.AdditiveBlending, depthWrite: false, transparent: true })); q.scale.set(s, s, 1); q.position.set(x, y, 0); g.add(q); return q; };
    const half = RedRoad.KINDS[kind].len / 2, hy = kind === 'car' ? 0.66 : kind === 'bike' ? 0.96 : 1;
    g.userData.hg = spr(0xffe2b0, kind === 'bike' ? 1.6 : 2.6, half + 0.15, hy); g.userData.tg = spr(0xff2412, kind === 'bike' ? 0.8 : 1.5, -half - 0.15, hy);
    const beam = new T.Mesh(new T.PlaneGeometry(38, kind === 'bike' ? 6 : 10), new T.MeshBasicMaterial({ map: beamTex, color: 0xffdfae, blending: T.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0.3 })); beam.rotation.x = -Math.PI / 2; beam.position.set(half + 19, 0.035, 0); beam.renderOrder = 2; g.add(beam); g.userData.beam = beam;
    const wet = new T.Mesh(new T.PlaneGeometry(13, 0.9), new T.MeshBasicMaterial({ map: poolTex, color: 0xff2a18, blending: T.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0 })); wet.rotation.x = -Math.PI / 2; wet.position.set(-half - 6, 0.04, 0); wet.renderOrder = 2; g.add(wet); g.userData.wet = wet;
    const shade = new T.Mesh(new T.PlaneGeometry(half * 2.25, RedRoad.KINDS[kind].wid * 1.5), new T.MeshBasicMaterial({ map: poolTex, color: 0x000000, transparent: true, depthWrite: false, opacity: 0.75 })); shade.rotation.x = -Math.PI / 2; shade.position.y = 0.03; shade.renderOrder = 1; g.add(shade);
    return g;
  }

  /* ---------------------------------------------------------------- highway */
  class Highway {
    constructor(canvas) {
      const r = this.renderer = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
      r.outputEncoding = T.LinearEncoding; r.toneMapping = T.NoToneMapping; r.autoClear = true;
      this.scene = new T.Scene(); this.scene.fog = new T.FogExp2(0x070b14, 0.003);
      this.camera = new T.PerspectiveCamera(50, 1, 0.12, 2600); this.camera.position.set(420, 46, 62);
      this.slots = [new Map(), new Map()]; this.env = {}; this.time = 0; this.ratio = Math.min(window.devicePixelRatio || 1, 1.5);
      this.wet = 0; this.mist = 0; this.dayMix = 0;
      this.sky(); this.ground(); this.roadside(); this.buildPosts(); this.lights(); this.rainfall();
      this.composer(); this.resize();
    }
    composer() {
      const rt = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: 4 });
      const c = this.comp = new T.EffectComposer(this.renderer, rt); c.setPixelRatio(this.ratio);
      c.addPass(new T.RenderPass(this.scene, this.camera));
      this.bloom = new T.UnrealBloomPass(new T.Vector2(256, 256), 0.62, 0.55, 0.92); c.addPass(this.bloom);
      this.grade = new T.ShaderPass({
        uniforms: { tDiffuse: { value: null }, time: { value: 0 }, exposure: { value: 1.15 }, flash: { value: 0 } },
        vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader: `uniform sampler2D tDiffuse;uniform float time,exposure,flash;varying vec2 u;
          float n(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
          void main(){vec3 c=texture2D(tDiffuse,u).rgb*(exposure+flash);
          c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);c=pow(clamp(c,0.,1.),vec3(1./2.2));
          float v=length((u-.5)*vec2(1.,.8));c*=1.-smoothstep(.38,.95,v)*.45;c+=(n(u*900.+fract(time))-.5)*.022;gl_FragColor=vec4(c,1.);}`
      });
      c.addPass(this.grade);
    }
    resize() { this.w = innerWidth; this.h = innerHeight; this.renderer.setPixelRatio(this.ratio); this.renderer.setSize(this.w, this.h, false); this.split = null; }

    sky() {
      this.skyMat = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: { top: { value: new T.Color() }, low: { value: new T.Color() }, glow: { value: new T.Color() } }, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform vec3 top,low,glow;varying vec3 d;void main(){vec3 n=normalize(d);float h=max(n.y,0.);vec3 c=mix(low,top,pow(h,.5));c+=glow*exp(-h*9.)*(.5+.5*n.x);gl_FragColor=vec4(c,1.);}' });
      this.dome = new T.Mesh(new T.SphereGeometry(2000, 32, 18), this.skyMat); this.scene.add(this.dome);
      const p = []; for (let i = 0; i < 1500; i++) { const a = rand() * 6.283, h = Math.pow(rand(), 0.8) * 1.3 + 0.06; p.push(Math.cos(a) * Math.cos(h) * 1800, Math.sin(h) * 1800, Math.sin(a) * Math.cos(h) * 1800); }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
      this.stars = new T.Points(g, new T.PointsMaterial({ color: 0xcfe0ff, size: 1.7, sizeAttenuation: false, fog: false, transparent: true, opacity: 0.75, depthWrite: false })); this.dome.add(this.stars);
      const hill = (dist, height, col, seed) => { const v = [], ix = [], n = 160; for (let i = 0; i <= n; i++) { const a = i / n * 6.2832, y = height * (0.45 + 0.3 * Math.sin(a * 5 + seed) + 0.18 * Math.sin(a * 13 + seed * 2) + 0.1 * Math.sin(a * 31 + seed)); v.push(Math.cos(a) * dist, -30, Math.sin(a) * dist, Math.cos(a) * dist, y, Math.sin(a) * dist); if (i < n) { const k = i * 2; ix.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } } const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(v, 3)); q.setIndex(ix); const m = new T.Mesh(q, new T.MeshBasicMaterial({ color: col, fog: false, side: T.DoubleSide })); this.dome.add(m); return m; };
      this.hills = [hill(1700, 190, 0, 1.3), hill(1450, 110, 0, 4.1)];
    }

    ground() {
      const s = this.scene, L = ROAD.end - ROAD.start + 700, cx = (ROAD.end + ROAD.start) / 2;
      const tar = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#4b4d50'; g.fillRect(0, 0, w, h); for (let i = 0; i < 26000; i++) { const v = 45 + rand() * 70; g.fillStyle = `rgba(${v},${v},${v + 3},.55)`; g.fillRect(rand() * w, rand() * h, 1.6, 1.6); } for (let i = 0; i < 9; i++) { g.strokeStyle = 'rgba(22,22,24,.5)'; g.lineWidth = 1.4; g.beginPath(); let x = rand() * w, y = rand() * h; g.moveTo(x, y); for (let k = 0; k < 9; k++) { x += (rand() - 0.4) * 60; y += (rand() - 0.5) * 40; g.lineTo(x, y); } g.stroke(); } }, true); tar.repeat.set(L / 11, 1);
      this.tar = new T.MeshStandardMaterial({ map: tar, bumpMap: tar, bumpScale: 0.02, roughness: 0.92, metalness: 0 });
      const slab = (z0, z1, m, y) => { const p = new T.Mesh(new T.PlaneGeometry(L, z1 - z0), m); p.rotation.x = -Math.PI / 2; p.position.set(cx, y, (z0 + z1) / 2); s.add(p); return p; };
      const turf = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#46512f'; g.fillRect(0, 0, w, h); for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${50 + rand() * 60},${60 + rand() * 60},${25 + rand() * 30},.5)`; g.fillRect(rand() * w, rand() * h, 2, 3); } }, true); turf.repeat.set(300, 90);
      const gr = new T.Mesh(new T.PlaneGeometry(3400, 1100), new T.MeshStandardMaterial({ map: turf, roughness: 1 })); gr.rotation.x = -Math.PI / 2; gr.position.set(cx, -0.09, 0); s.add(gr);
      slab(0.7, 11.2, this.tar, 0); slab(15.8, 26.3, this.tar, 0); slab(11.2, 15.8, std(0x4a4436, 1), -0.02);
      this.paint = new T.MeshStandardMaterial({ color: 0xe9e9e2, roughness: 0.6, emissive: 0xffffff, emissiveIntensity: 0.012 }); const yel = this.paint.clone(); yel.color.set(0xe0a92a); this.paintY = yel;
      const line = (z, m = this.paint) => slab(z - 0.075, z + 0.075, m, 0.014);
      line(3.72); line(10.85, yel); line(16.2, yel); line(23.3);
      const dg = new T.PlaneGeometry(3, 0.14); dg.rotateX(-Math.PI / 2); const n = Math.floor(L / 9), dash = new T.InstancedMesh(dg, this.paint, n * 2), mx = new T.Matrix4();
      for (let i = 0; i < n; i++) { const x = cx - L / 2 + i * 9; mx.makeTranslation(x, 0.014, 7.2); dash.setMatrixAt(i * 2, mx); mx.makeTranslation(x, 0.014, 19.7); dash.setMatrixAt(i * 2 + 1, mx); } dash.frustumCulled = false; s.add(dash);
      // steel barrier with small reflectors
      const steel = std(0x9aa1a8, 0.42, 0.55); for (const z of [11.6, 15.4]) { const b = new T.Mesh(new T.BoxGeometry(L, 0.3, 0.07), steel); b.position.set(cx, 0.62, z); s.add(b); }
      const pg = new T.BoxGeometry(0.1, 0.75, 0.1), np = Math.floor(L / 4), posts = new T.InstancedMesh(pg, steel, np * 2); for (let i = 0; i < np; i++) { mx.makeTranslation(cx - L / 2 + i * 4, 0.36, 11.66); posts.setMatrixAt(i * 2, mx); mx.makeTranslation(cx - L / 2 + i * 4, 0.36, 15.34); posts.setMatrixAt(i * 2 + 1, mx); } posts.frustumCulled = false; s.add(posts);
    }

    roadside() {
      const s = this.scene, mx = new T.Matrix4(), q = new T.Quaternion(), v = new T.Vector3(), sc = new T.Vector3();
      const crown = new T.SphereGeometry(1, 11, 8), pa = crown.attributes.position; for (let i = 0; i < pa.count; i++) { const x = pa.getX(i), y = pa.getY(i), z = pa.getZ(i), k = 1 + 0.17 * Math.sin(x * 5.1 + y * 3) + 0.13 * Math.sin(z * 7 + x * 4); pa.setXYZ(i, x * k, y * k * 0.85, z * k); } crown.computeVertexNormals();
      const N = 560, B = 7, leaf = new T.InstancedMesh(crown, new T.MeshStandardMaterial({ color: 0xffffff, roughness: 1 }), N * B), trunk = new T.InstancedMesh(new T.CylinderGeometry(0.14, 0.24, 1, 7), std(0x3d2f22, 1), N), col = new T.Color();
      for (let i = 0; i < N; i++) {
        const left = rand() < 0.55, x = -420 + rand() * 2000, z = left ? -9 - Math.pow(rand(), 1.6) * 90 : 34 + Math.pow(rand(), 1.6) * 100, h = 2.4 + rand() * 3.2, R = 1.7 + rand() * 2.1;
        const hide = left && x > 610 && x < 705 && z > -44; const k = hide ? 0.001 : 1;
        mx.compose(v.set(x, h / 2, z), q.identity(), sc.set(k, h * k, k)); trunk.setMatrixAt(i, mx);
        const hue = 0.22 + rand() * 0.09; for (let j = 0; j < B; j++) { const a = j * 2.4 + rand(), o = j ? R * (0.55 + rand() * 0.55) : 0; mx.compose(v.set(x + Math.cos(a) * o, h + (j ? (rand() - 0.25) * R * 1.05 : R * 0.45), z + Math.sin(a) * o), q.setFromAxisAngle(sc.set(0, 1, 0), rand() * 6), sc.setScalar(R * (0.5 + rand() * 0.42) * k)); leaf.setMatrixAt(i * B + j, mx); leaf.setColorAt(i * B + j, col.setHSL(hue, 0.5, 0.13 + rand() * 0.09)); }
      }
      leaf.frustumCulled = trunk.frustumCulled = false; s.add(leaf, trunk);
      const bush = new T.InstancedMesh(crown, std(0x2c3a1c, 1), 260); for (let i = 0; i < 260; i++) { mx.compose(v.set(-380 + i * 7.4, 0.3, 13.5 + (rand() - 0.5) * 0.7), q.setFromAxisAngle(sc.set(0, 1, 0), rand() * 6), sc.set(0.8 + rand() * 0.6, 0.45 + rand() * 0.4, 0.7)); bush.setMatrixAt(i, mx); } bush.frustumCulled = false; s.add(bush);
      // roadside dhaba
      const d = new T.Group(); d.position.set(655, 0, -24); s.add(d); this.lamps = [];
      d.add(box(17, 3.6, 7, std(0x8c7a5e, 0.95), 0, 1.8, -3)); d.add(box(19, 0.18, 6, std(0x7a3326, 0.8), 0, 3.5, 2.6)); for (const x of [-9, -3, 3, 9]) d.add(box(0.16, 3.5, 0.16, M.dark, x, 1.75, 5.4));
      const warm = glowMat(0xffb45e, 1.2); this.lamps.push(warm); for (const x of [-5.5, 0, 5.5]) d.add(box(3.4, 1.7, 0.05, warm, x, 1.8, 0.53));
      const sign = new T.Mesh(new T.PlaneGeometry(9, 1.6), new T.MeshBasicMaterial({ map: canvasTex(512, 92, (g, w, h) => { g.fillStyle = '#5a0f0b'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffd36b'; g.font = '700 58px Bahnschrift, Arial'; g.textAlign = 'center'; g.fillText('HIGHWAY DHABA', w / 2, 67); }) })); sign.position.set(0, 4.6, 5.5); d.add(sign);
      for (let i = 0; i < 24; i++) { const b = new T.Mesh(new T.SphereGeometry(0.07, 6, 5), i % 2 ? warm : glowMat(0xffe0a0, 1.6)); b.position.set(-9 + i * 0.78, 3.25 - Math.sin((i % 8) / 8 * Math.PI) * 0.35, 5.6); d.add(b); }
      this.dhabaPool = new T.Mesh(new T.PlaneGeometry(34, 22), new T.MeshBasicMaterial({ map: poolTex, color: 0xffa04a, blending: T.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0.22 })); this.dhabaPool.rotation.x = -Math.PI / 2; this.dhabaPool.position.set(0, 0.02, 7); d.add(this.dhabaPool);
      // far village lights
      const p = []; for (let i = 0; i < 150; i++) { const c = [[250, -260], [980, -330], [560, 300], [1250, 260]][i % 4]; p.push(c[0] + (rand() - 0.5) * 170, 2 + rand() * 6, c[1] + (rand() - 0.5) * 80); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); this.village = new T.Points(g, new T.PointsMaterial({ color: 0xffc27a, size: 2, sizeAttenuation: false, transparent: true, opacity: 0.8 })); s.add(this.village);
      // highway sign
      const pole = std(0x7e858c, 0.5, 0.5), sg = new T.Group(); sg.position.set(150, 0, 0); for (const z of [-0.7, 12.4]) sg.add(box(0.3, 7, 0.3, pole, 0, 3.5, z)); sg.add(box(0.3, 0.35, 13.4, pole, 0, 6.9, 5.8));
      const board = new T.Mesh(new T.PlaneGeometry(9, 2.7), new T.MeshStandardMaterial({ roughness: 0.6, emissive: 0xffffff, emissiveIntensity: 0.22, map: canvasTex(1024, 307, (g, w, h) => { g.fillStyle = '#0b5a35'; g.fillRect(0, 0, w, h); g.strokeStyle = '#fff'; g.lineWidth = 9; g.strokeRect(14, 14, w - 28, h - 28); g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = '700 92px Bahnschrift, Arial'; g.fillText('Accident-prone zone', w / 2, 132); g.font = '400 66px Bahnschrift, Arial'; g.fillText('Red posts mean slow down', w / 2, 232); }) })); board.material.emissiveMap = board.material.map; board.rotation.y = -Math.PI / 2; board.position.set(-0.22, 6.3, 6); sg.add(board); sg.add(box(0.06, 2.7, 9, M.dark, -0.1, 6.3, 6)); s.add(sg);
    }

    buildPosts() {
      this.posts = POSTS.map(p => {
        const g = new T.Group(); g.position.set(p.x, 0, -0.1); g.scale.setScalar(1.25); this.scene.add(g);
        const pole = std(0xcfd4da, 0.45, 0.4); const c = new T.Mesh(new T.CylinderGeometry(0.075, 0.095, 3.5, 12), pole); c.position.y = 1.75; g.add(c); g.add(box(0.5, 0.16, 0.5, std(0x777b80, 0.95), 0, 0.06, 0));
        const band = std(0xf5a21a, 0.6); for (const y of [0.55, 0.95]) { const b = new T.Mesh(new T.CylinderGeometry(0.1, 0.1, 0.16, 12), band); b.position.y = y; g.add(b); }
        const panel = box(0.95, 0.05, 0.7, std(0x10264a, 0.2, 0.4), 0, 3.62, -0.1); panel.rotation.x = -0.45; g.add(panel);
        const lampMat = new T.MeshBasicMaterial({ color: 0x1a1a1a }); g.add(box(0.12, 1.12, 0.4, M.dark, -0.1, 2.75, 0)); const face = box(0.05, 1.0, 0.3, lampMat, -0.18, 2.75, 0); g.add(face); const face2 = box(0.05, 1.0, 0.16, lampMat, -0.1, 2.75, 0.17); g.add(face2);
        const whiteMat = new T.MeshBasicMaterial({ color: 0x1a1a1a }); if (p.radar) { g.add(box(0.16, 0.16, 0.5, whiteMat, 0.05, 3.36, 0.2)); g.add(box(0.2, 0.28, 0.28, std(0xe7eaee, 0.5), 0.14, 1.72, 0.1)); g.add(box(0.03, 0.18, 0.18, M.dark, 0.26, 1.72, 0.1)); }
        const add = (tex, w, h, op) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: tex, blending: T.AdditiveBlending, transparent: true, depthWrite: false, opacity: op })); m.rotation.x = -Math.PI / 2; m.renderOrder = 3; return m; };
        const pool = add(poolTex, 74, 19, 0); pool.position.set(-9, 0.045, 5.2); g.add(pool); const streak = add(poolTex, 46, 2.2, 0); streak.position.set(-20, 0.05, 2.4); streak.rotation.z = 0.1; g.add(streak);
        const flood = add(poolTex, 66, 17, 0); flood.position.set(0, 0.055, 5.6); flood.renderOrder = 5; g.add(flood); const halo = new T.Sprite(new T.SpriteMaterial({ map: softDot, color: 0xfff6e2, blending: T.AdditiveBlending, transparent: true, depthWrite: false, fog: false, opacity: 0 })); halo.position.set(0.1, 3.36, 0.3); g.add(halo);
        const glow = new T.Sprite(new T.SpriteMaterial({ map: softDot, blending: T.AdditiveBlending, transparent: true, depthWrite: false, fog: false, opacity: 0 })); glow.position.set(-0.25, 2.75, 0.05); g.add(glow);
        // radar view, 20 degrees either side, only the half that covers the road
        const a = 0.349, R = 92, sh = new T.Shape(); sh.moveTo(0, 0); sh.lineTo(R, 0.4); sh.lineTo(R, 11); sh.lineTo(11 / Math.tan(a), 11); sh.closePath(); const cone = new T.Mesh(new T.ShapeGeometry(sh), new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { t: { value: 0 }, on: { value: 0 }, range: { value: 90 } }, vertexShader: 'varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 p;uniform float t,on,range;void main(){float d=length(p);float ring=smoothstep(.82,1.,fract(d/22.-t*1.1));gl_FragColor=vec4(.25,.62,1.,1.)*(on*(.035+.13*ring)*(1.-smoothstep(range*.7,range,d)));}' })); cone.rotation.x = Math.PI / 2; cone.position.y = 0.06; cone.renderOrder = 4; if (p.radar) g.add(cone);
        return { p, g, lampMat, pool, streak, glow, cone, whiteMat, flood, halo, white: 0, level: 0, color: new T.Color(RED) };
      });
    }

    lights() {
      const s = this.scene; this.hemi = new T.HemisphereLight(0xb6c6e2, 0x3a3328, 0.2); this.sun = new T.DirectionalLight(0xbfd0ff, 0.2); this.sun.position.set(-300, 420, 260); s.add(this.hemi, this.sun);
      this.spots = [0, 1, 2, 3].map(() => { const l = new T.SpotLight(0xfff0d2, 0, 95, 0.36, 0.75, 1.1); s.add(l, l.target); return l; });
      this.reds = [0, 1, 2, 3, 4].map(() => { const l = new T.PointLight(RED, 0, 46, 1.4); s.add(l); return l; });
      this.floods = [0, 1].map(() => { const l = new T.PointLight(0xfff4de, 0, 58, 1.2); s.add(l); return l; });
      const pm = new T.PMREMGenerator(this.renderer), mk = (a, b) => { const q = new T.Scene(), m = this.skyMat.clone(); m.uniforms.top.value.set(a); m.uniforms.low.value.set(b); m.uniforms.glow.value.set(0); q.add(new T.Mesh(new T.SphereGeometry(50, 16, 12), m)); return pm.fromScene(q).texture; };
      this.envNight = mk(0x05070b, 0x14181f); this.envDay = mk(0x5f8fc8, 0xb9c6cf);
    }

    rainfall() {
      const N = 15000, a = new Float32Array(N * 6), e = new Float32Array(N * 2); for (let i = 0; i < N; i++) { const x = rand() * 60, y = rand() * 26, z = rand() * 60; a.set([x, y, z, x, y, z], i * 6); e[i * 2 + 1] = 1; }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(a, 3)); g.setAttribute('e', new T.BufferAttribute(e, 1));
      this.rainMat = new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, cam: { value: new T.Vector3() }, amount: { value: 0 }, col: { value: new T.Color(0x9fb4cc) } },
        vertexShader: 'attribute float e;uniform float t,amount;uniform vec3 cam;varying float o;void main(){vec3 p=position;float id=fract(p.x*7.31+p.z*3.17);p.y-=t*(20.+id*7.);p.x+=t*2.;p=mod(p-cam+vec3(30.,9.,30.),vec3(60.,26.,60.))+cam-vec3(30.,9.,30.);p.y+=e*(.35+.3*amount);p.x-=e*.05;o=step(id,.35+.65*amount)*step(.01,amount)*step(0.,p.y)*(.1+.17*e);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}',
        fragmentShader: 'uniform vec3 col;varying float o;void main(){gl_FragColor=vec4(col,o);}' });
      this.rain = new T.LineSegments(g, this.rainMat); this.rain.frustumCulled = false; this.scene.add(this.rain);
    }

    // env: weather. thin: thin the fog when looking from above, so the viewer can follow
    weather(env, thin, dt) {
      const k = Math.min(1, dt * 1.6), day = env.night ? 0 : 1; this.dayMix += (day - this.dayMix) * k; const d = this.dayMix, wetT = [0, 0.7, 1][env.rain]; this.wet += (wetT - this.wet) * k;
      const mistT = env.fog ? (thin ? 0.0095 : 0.031) : [d > 0.5 ? 0.0011 : 0.0021, 0.0042, thin ? 0.0058 : 0.0085][env.rain] + (0); this.mist += (Math.max(mistT, env.fog && env.rain === 2 ? (thin ? 0.011 : 0.034) : 0) - this.mist) * k;
      const f = this.scene.fog, grey = env.fog ? 1 : env.rain * 0.4; f.density = this.mist;
      const mix = (a, b, t) => new T.Color(a).lerp(new T.Color(b), t); f.color.lerp(mix(mix(0x05080f, env.fog ? 0x343a41 : 0x12161c, grey), mix(0x9db4c6, 0xa9b0b4, grey), d), k * 1.5);
      const U = this.skyMat.uniforms, murk = Math.min(1, grey); U.top.value.copy(mix(mix(0x02040b, 0x090c11, murk), mix(0x3f77b8, 0x858e95, murk), d)); U.low.value.copy(mix(mix(0x0b1526, 0x10141a, murk), mix(0xb4cbd9, 0xa9b0b4, murk), d)); U.glow.value.copy(mix(mix(0x2a1a10, 0x0c0b0a, murk), 0x1a140a, d));
      if (env.fog) { U.low.value.copy(f.color); U.top.value.lerp(f.color, 0.8); }
      this.hills[0].material.color.copy(U.low.value).multiplyScalar(d > 0.5 ? 0.72 : 0.6); this.hills[1].material.color.copy(U.low.value).multiplyScalar(d > 0.5 ? 0.5 : 0.36); if (env.fog) this.hills.forEach(h => h.material.color.copy(f.color));
      this.stars.material.opacity = 0.75 * (1 - d) * (1 - murk); this.village.material.opacity = 0.8 * (1 - d) * (env.fog ? 0 : 1);
      this.hemi.intensity = 0.34 + d * 0.35; this.sun.intensity = (0.42 * (1 - d) + 1.9 * d) * (1 - 0.6 * murk); this.sun.color.copy(mix(0xd3deF6, 0xfff0d8, d));
      this.scene.environment = d > 0.5 ? this.envDay : this.envNight; this.tar.roughness = 0.92 - 0.6 * this.wet; this.tar.color.setScalar(1 - 0.45 * this.wet); this.tar.bumpScale = 0.02 * (1 - this.wet * 0.6); this.paint.emissiveIntensity = 0.012 * (1 - d);
      this.rainMat.uniforms.amount.value = env.rain === 0 ? Math.max(0, this.rainMat.uniforms.amount.value - dt) : env.rain === 1 ? 0.35 : 1; this.rainMat.uniforms.col.value.set(d > 0.5 ? 0xdfe8ee : 0x8fa6c0);
      this.dhabaPool.material.opacity = 0.22 * (1 - d); this.env = env; this.dayNow = d;
      // lightning in very heavy rain
      if (env.rain === 2 && Math.random() < dt * 0.09) this.bolt = 1; this.bolt = Math.max(0, (this.bolt || 0) - dt * 3.2); this.grade.uniforms.flash.value = (this.bolt > 0.75 || (this.bolt > 0.3 && this.bolt < 0.5)) ? this.bolt * 1.5 : 0; this.grade.uniforms.exposure.value = 1.2 - 0.32 * d;
    }

    // Traffic on the far side is scenery. It is not part of the test
    farSide(dt) {
      if (!this.far) { this.far = []; const K = ['car', 'truck', 'car', 'bike', 'bus', 'car', 'car', 'truck']; for (let i = 0; i < 17; i++) { const kind = K[i % K.length], g = build(kind, i * 5 + 2); g.rotation.y = Math.PI; const big = kind === 'truck' || kind === 'bus'; g.position.set(-300 + i * 104 + rand() * 45, 0, big || i % 3 ? 24.3 - (big ? 0 : 0.3) : 18); this.scene.add(g); this.far.push({ g, v: big ? 16 : g.position.z < 20 ? 24 : 16.5 }); } }
      const night = 1 - this.dayNow * 0.85; for (const f of this.far) { f.g.position.x -= f.v * dt; if (f.g.position.x < -420) f.g.position.x += 1900; const u = f.g.userData; u.hg.material.opacity = 0.8 * night; u.tg.material.opacity = 0.5 * night; u.beam.material.opacity = 0.3 * night; u.wet.material.opacity = 0.4 * this.wet * night; }
    }

    // Put one engine world on stage. alpha: blend between two engine steps
    show(world, slot, alpha, sensing) {
      const pool = this.slots[slot], cam = this.camera, live = new Set(), d = this.dayNow, D = !!world.redroad;
      this.slots[1 - slot].forEach(g => { g.visible = false; });
      const lit = [];
      for (const c of world.vehicles) {
        let g = pool.get(c.id); if (!g) { g = build(c.kind, c.id); g.traverse(o => { o.frustumCulled = o.isSprite ? false : true; }); this.scene.add(g); pool.set(c.id, g); }
        live.add(c.id); const px = c.px === undefined ? c.x : c.px + (c.x - c.px) * alpha, py = c.py === undefined ? c.y : c.py + (c.y - c.py) * alpha, u = g.userData;
        g.visible = true; g.position.set(px - c.len / 2, 0, py); const turn = c.v > 1 ? T.MathUtils.clamp((c.y - (c.py === undefined ? c.y : c.py)) / 0.05 / Math.max(4, c.v), -0.25, 0.25) : 0; u.yaw = (u.yaw || 0) + (-turn - (u.yaw || 0)) * 0.12; g.rotation.y = c.state === 'crashed' ? ((c.id % 2 ? 1 : -1) * 0.16) : u.yaw; g.rotation.z = c.kind === 'bike' ? 0 : T.MathUtils.clamp(c.a * 0.0022, -0.02, 0.01); if (c.kind === 'bike') g.rotation.x = c.state === 'crashed' ? 1.35 : -turn * 1.6;
        const on = c.state === 'drive' || (c.state === 'failing' && c.v > 6) || (c.state === 'crashed' && c.id % 2 === 0), dim = !on && (c.state === 'failing' || c.state === 'broken'), brake = c.a < -1.2 && on; const night = 1 - d * 0.85;
        for (const h of u.heads) h.material = on ? M.head : M.offHead; for (const h of u.tails) h.material = on ? (brake ? M.brake : M.tail) : dim ? M.dim : M.off;
        const inside = this.riding === c.id; u.hg.visible = on; u.tg.visible = on || dim; u.hg.material.opacity = 0.8 * night; u.tg.material.opacity = (brake ? 1 : dim ? (this.env.fog ? 0.02 : this.env.rain ? 0.06 : 0.12) : 0.55) * night; u.tg.scale.setScalar((brake ? 2.6 : dim ? 1 : 1.5) * (c.kind === 'bike' ? 0.6 : 1));
        u.beam.visible = on; u.beam.material.opacity = (inside ? 0.045 : 0.34) * night; u.wet.visible = on && this.wet > 0.05; u.wet.material.opacity = (brake ? 0.8 : 0.4) * this.wet * night;
        g.traverse(o => { if (o.isMesh && inside && o !== u.beam) o.visible = false; else if (o.isMesh && u.wasInside && !inside) o.visible = true; }); u.wasInside = inside;
        if (inside) u.hg.visible = u.tg.visible = false;
        if (on && d < 0.6) lit.push([inside ? -1 : g.position.distanceTo(cam.position), c, px, py]);
        c.sx = px - c.len / 2; c.sz = py;
      }
      pool.forEach((g, id) => { if (!live.has(id)) { this.scene.remove(g); g.traverse(o => { if (o.isSprite) o.material.dispose(); }); pool.delete(id); } });
      lit.sort((a, b) => a[0] - b[0]); this.spots.forEach((l, i) => { const e = lit[i]; if (!e) { l.intensity = 0; return; } l.position.set(e[2] + 0.2, e[1].kind === 'truck' || e[1].kind === 'bus' ? 1.3 : 0.95, e[3]); l.target.position.set(e[2] + 40, 0.1, e[3] - 0.4); l.intensity = 5.5 * (1 - d); });
      // posts
      const blink = (Math.sin(this.time * 7) + 1) / 2, slow = Math.sin(this.time * 3) > 0 ? 1 : 0, near = [], white = [];
      const L = world.lights; this.posts.forEach((q, i) => {
        q.g.visible = D; if (!D) return; const s = L[i], want = s === 'red' ? 1 : s === 'amber' ? 0.6 + 0.4 * blink : s === 'fault' ? 0.4 * slow : 0; if (s === 'red') q.color.set(RED); else if (s === 'amber' || s === 'fault') q.color.set(AMBER);
        q.level += (want - q.level) * 0.22; const k = q.level * (s === 'red' ? 0.86 + 0.14 * blink : 1), dist = Math.hypot(q.p.x - cam.position.x, cam.position.y - 2.7, cam.position.z);
        q.lampMat.color.copy(q.color).multiplyScalar(k * 5.5).addScalar(0.02); const haze = this.env.fog ? 2.6 : 1 + this.wet * 0.5;
        q.pool.material.color.copy(q.color); q.pool.material.opacity = k * (0.62 - 0.36 * d); q.streak.material.color.copy(q.color); q.streak.material.opacity = k * this.wet * 0.75 * (1 - d * 0.6);
        q.glow.material.color.copy(q.color); q.glow.material.opacity = k * Math.exp(-dist * this.mist * 0.42) * (0.95 - 0.3 * d); const g = (4.2 + dist * 0.026) * haze; q.glow.scale.set(g, g, 1);
        const cu = q.cone.material.uniforms; cu.t.value = this.time; cu.range.value = 90 * [1, 0.96, 0.83][this.env.rain]; cu.on.value += ((sensing && s !== 'dead' ? 1 : 0) - cu.on.value) * 0.1; q.cone.visible = cu.on.value > 0.02;
        // white floodlight on the stopped vehicle
        q.white += ((world.detector.flood[i] ? 1 : 0) - q.white) * 0.15; const f = q.white; q.whiteMat.color.setHex(0xfff4de).multiplyScalar(f * 5).addScalar(0.03); q.flood.material.color.setHex(0xfff1d6); q.flood.material.opacity = f * 0.5 * (1 - d * 0.85);
        q.halo.material.opacity = f * Math.exp(-dist * this.mist * 0.42) * 0.8 * (1 - d * 0.7); const hs = (2.6 + dist * 0.014) * haze; q.halo.scale.set(hs, hs, 1); if (f > 0.05) white.push([dist, q, f]);
        if (k > 0.1) near.push([dist, q, k]);
      });
      near.sort((a, b) => a[0] - b[0]); this.reds.forEach((l, i) => { const e = near[i]; if (!e) { l.intensity = 0; return; } l.position.set(e[1].p.x - 1.4, 3.2, 1.4); l.color.copy(e[1].color); l.intensity = 9 * e[2] * (1 - d * 0.7); });
      this.floods.forEach((l, i) => { const e = white[i]; if (!e) { l.intensity = 0; return; } l.position.set(e[1].p.x - 3, 7, 3); l.intensity = 3.2 * e[2] * (1 - d * 0.85); });
    }

    render(views, dt) { // views: [{world, slot, alpha}] - two of them means split screen
      this.time += dt; this.farSide(dt); const n = views.length, w = Math.floor(this.w / n), r = this.renderer; this.grade.uniforms.time.value = this.time;
      if (this.split !== n + ':' + this.w + ':' + this.h + ':' + this.ratio) { this.split = n + ':' + this.w + ':' + this.h + ':' + this.ratio; this.comp.setPixelRatio(this.ratio); this.comp.setSize(w, this.h); this.camera.aspect = w / this.h; this.camera.updateProjectionMatrix(); }
      this.dome.position.copy(this.camera.position).setY(0); this.rainMat.uniforms.t.value = this.time; this.rainMat.uniforms.cam.value.copy(this.camera.position);
      views.forEach((v, i) => { this.show(v.world, v.slot, v.alpha, v.sensing); r.setScissorTest(n > 1); r.setViewport(i * w, 0, w, this.h); r.setScissor(i * w, 0, w, this.h); this.comp.render(dt); });
    }
    project(x, y, z, view = 0, n = 1) { const v = new T.Vector3(x, y, z).project(this.camera), w = this.w / n; return { x: (v.x + 1) / 2 * w + view * w, y: (1 - v.y) / 2 * this.h, ok: v.z < 1 }; }
    clearSlot(i) { this.slots[i].forEach(g => this.scene.remove(g)); this.slots[i].clear(); }
  }
  window.Highway = Highway;
})();
