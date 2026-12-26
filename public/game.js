{
const $ = id => document.getElementById(id), T = THREE, M = Models, P = Pose.S;
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const HALF = 4.6, SPEED = 9, DPS = 1.3, ROWS = 3, COLS = 4;

/* ---------- simpanan ---------- */
let save = { stage: 1, coins: 0, bought: 0, board: [1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] };
const okSave = d => d && Array.isArray(d.board) && d.board.length === 12 && d.stage > 0;
try { const d = JSON.parse(localStorage.getItem('pasukan-gerak')); if (okSave(d)) save = d; } catch (e) {}
const store = () => { try { localStorage.setItem('pasukan-gerak', JSON.stringify(save)); } catch (e) {} };
window.claude?.hot?.snapshot?.(() => save);
window.claude?.hot?.ready?.(d => { if (okSave(d)) { save = d; gradeUI(); } });

/* ---------- suara ---------- */
let ac, muted = false, lastShot = 0;
const wake = () => { try { ac ||= new (window.AudioContext || webkitAudioContext)(); ac.resume(); } catch (e) {} };
function tone(f, d = .12, type = 'square', v = .05, to = f, at = 0) {
  if (!ac || muted) return; const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + d);
  g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d);
}
let nb; function boomS(v = .25, d = .5) {
  if (!ac || muted) return; if (!nb) { nb = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const a = nb.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = rnd(-1, 1); }
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), t = ac.currentTime; s.buffer = nb; f.type = 'lowpass'; f.frequency.setValueAtTime(900, t); f.frequency.exponentialRampToValueAtTime(60, t + d);
  g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); s.connect(f).connect(g).connect(ac.destination); s.start(); s.stop(t + d);
}
const jingle = (...n) => n.forEach((f, i) => tone(f, .16, 'triangle', .14, f, i * .09));

/* ---------- panggung ---------- */
const R = new T.WebGLRenderer({ canvas: $('gl'), antialias: true, powerPreference: 'high-performance' });
R.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75)); R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap;
const scene = new T.Scene(), cam = new T.PerspectiveCamera(50, 1, .1, 260);
const canvasTex = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return new T.CanvasTexture(c); };
scene.background = canvasTex(4, 256, (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#2ba6e8'); q.addColorStop(.45, '#a8ecf2'); q.addColorStop(1, '#c9f6f4'); g.fillStyle = q; g.fillRect(0, 0, w, h); });
scene.fog = new T.Fog(0xb4eff3, 45, 125);
scene.add(new T.HemisphereLight(0xffffff, 0x7fb4c0, .62));
const sun = new T.DirectionalLight(0xfff0cf, .6); sun.position.set(-9, 18, 9); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 26, bottom: -12, near: 1, far: 60 }); sun.target.position.set(0, 0, -9); scene.add(sun, sun.target);
const VM = new T.MeshLambertMaterial({ vertexColors: true });
const mesh = (geo, mat = VM, sh = true) => { const m = new T.Mesh(geo, mat); m.castShadow = sh; return m; };

const seaTex = canvasTex(256, 256, (g, w) => { g.fillStyle = '#14b4c6'; g.fillRect(0, 0, w, w); g.lineCap = 'round'; for (let i = 0; i < 46; i++) { g.strokeStyle = i % 3 ? '#38c9d3' : '#8fe9e6'; g.lineWidth = rnd(2, 5); const x = rnd(w), y = rnd(w), l = rnd(10, 34); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + l / 2, y - 6, x + l, y); g.stroke(); } });
seaTex.wrapS = seaTex.wrapT = T.RepeatWrapping; seaTex.repeat.set(26, 26);
const sea = new T.Mesh(new T.PlaneGeometry(320, 320), new T.MeshLambertMaterial({ map: seaTex })); sea.rotation.x = -Math.PI / 2; sea.position.set(0, -1.6, -80); scene.add(sea);

const field = new T.Group(), base = new T.Group(); scene.add(field, base);
const roadTex = canvasTex(256, 256, (g, w) => {
  g.fillStyle = '#f2dcae'; g.fillRect(0, 0, w, w); for (let i = 0; i < 260; i++) { g.fillStyle = i % 2 ? '#e8cd98' : '#faeac6'; g.fillRect(rnd(w), rnd(w), rnd(2, 5), rnd(2, 5)); }
  g.fillStyle = '#d9bb83'; g.fillRect(0, 0, w, 5); g.fillStyle = '#fff'; g.fillRect(w / 2 - 4, 40, 8, 90); g.fillStyle = '#d5b67e'; g.fillRect(0, 0, 9, w); g.fillRect(w - 9, 0, 9, w); });
roadTex.wrapT = T.RepeatWrapping; roadTex.repeat.set(1, 17); roadTex.anisotropy = 8;
const road = new T.Mesh(new T.BoxGeometry(HALF * 2 + 1, 1, 170), [0, 1, 2, 3, 4, 5].map(i => new T.MeshLambertMaterial(i === 2 ? { map: roadTex } : { color: 0xb8925c }))); road.position.set(0, -.5, -70); road.receiveShadow = true; field.add(road);
const posts = new T.InstancedMesh(new T.BoxGeometry(.42, .75, 1.5), new T.MeshLambertMaterial(), 60); posts.castShadow = true; field.add(posts);
for (let i = 0; i < 60; i++) posts.setColorAt(i, new T.Color((i >> 1) % 2 ? 0xffffff : 0xef3e36));
const props = Array.from({ length: 14 }, (_, i) => { const g = new T.Group(), s = i % 2 ? 1 : -1;
  if (i % 7 === 3 || i % 7 === 6) { const m = mesh(M.ship, VM, false); m.rotation.y = rnd(-.4, .4); g.add(m); g.position.set(s * rnd(11, 18), -1.4, -i * 11); }
  else { g.add(mesh(M.islet, VM, false)); for (let k = 0; k < 2; k++) { const p = mesh(M.palm, VM, false); p.position.set(k ? .9 : -.6, .3, k ? .5 : -.2); p.rotation.y = rnd(6); p.scale.setScalar(rnd(1, 1.6)); g.add(p); } g.position.set(s * rnd(9.5, 17), -1.5, -i * 11); }
  field.add(g); return g; });
for (let i = 0; i < 7; i++) { const m = new T.Mesh(new T.ConeGeometry(rnd(10, 22), rnd(8, 18), 7), new T.MeshBasicMaterial({ color: i % 2 ? 0x8bd8dc : 0x79cbd3, fog: false })); m.position.set((i - 3) * 30 + rnd(-6, 6), -1, -165 - i % 3 * 12); scene.add(m); }

/* ---------- kumpulan benda ---------- */
const Q = new T.Object3D();
const pool = (geo, n, mat = VM, sh = true) => { const m = new T.InstancedMesh(geo, mat, n); m.castShadow = sh; m.frustumCulled = false; m.count = 0; field.add(m); return m; };
const MAXS = 80, MAXE = 130;
const men = pool(M.unit(1), MAXS), foes = pool(M.unit(1, 1), MAXE);
const shots = pool(new T.BoxGeometry(.13, .13, .85), 150, new T.MeshBasicMaterial({ color: 0xfff27a }), false);
const bits = pool(new T.BoxGeometry(.24, .24, .24), 160, new T.MeshLambertMaterial(), false); bits.setColorAt(0, new T.Color(1, 1, 1));
const place = (m, i, x, y, z, s = 1, ry = 0, rz = 0, rx = 0) => { Q.position.set(x, y, z); Q.rotation.set(rx, ry, rz); Q.scale.setScalar(s); Q.updateMatrix(); m.setMatrixAt(i, Q.matrix); };
const done = (m, n) => { m.count = n; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; };
const blasts = Array.from({ length: 14 }, () => { const m = new T.Mesh(new T.IcosahedronGeometry(1, 1), new T.MeshBasicMaterial({ transparent: true })); m.visible = false; m.t = 1; field.add(m); return m; });
function blast(x, z, r = 1.6, y = .6) { const b = blasts.reduce((a, c) => c.t > a.t ? c : a); b.t = 0; b.r = r; b.position.set(x, y, z); b.visible = true; b.material.color.set(0xffd23c); }
const debris = []; const dc = new T.Color();
function burst(x, z, c, n = 5, y = .7) { for (let i = 0; i < n && debris.length < 160; i++) debris.push({ x, y, z, vx: rnd(-4, 4), vy: rnd(3, 8), vz: rnd(-4, 4), t: rnd(.5, .9), c }); }
const shieldM = new T.Mesh(new T.SphereGeometry(1, 20, 12, 0, 6.3, 0, 1.6), new T.MeshBasicMaterial({ color: 0x4fd0ff, transparent: true, opacity: .34, depthWrite: false })); shieldM.visible = false; field.add(shieldM);
const planes = [0, 1, 2].map(i => { const m = mesh(M.plane); m.visible = false; m.scale.setScalar(1.3); field.add(m); return m; });

function label(txt, bg, w = 256, h = 128) { return canvasTex(w, h, (g) => paint(g, w, h, txt, bg)); }
function paint(g, w, h, txt, bg) { g.clearRect(0, 0, w, h); if (bg) { g.fillStyle = bg; g.fillRect(0, 0, w, h); } g.font = `${h * .66}px "Lilita One",Nunito,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = h * .13; g.strokeStyle = '#06303a'; g.strokeText(txt, w / 2, h * .53); g.fillStyle = '#fff'; g.fillText(txt, w / 2, h * .53); }
const relabel = (t, txt) => { const c = t.image; paint(c.getContext('2d'), c.width, c.height, txt); t.needsUpdate = true; };

/* ---------- babak ---------- */
let state = 'menu', G = null, vehicles = [], camMode = false, time = 0, pausedByCam = false, shake = 0;
const things = new T.Group(); field.add(things);
const power = l => 5 * 2.2 ** (l - 3);
const gtxt = g => ({ '+': '+', '-': '−', 'x': '×', '/': '÷' })[g.op] + g.v;

function addGate(d, side, op, v) {
  const g = { k: 'gate', d, x: side * HALF / 2, op, v, acc: 0, m: new T.Group() }, post = new T.MeshLambertMaterial({ color: 0xffffff });
  g.pane = new T.Mesh(new T.PlaneGeometry(HALF - .3, 2.5), new T.MeshBasicMaterial({ transparent: true, opacity: .62, side: T.DoubleSide, depthWrite: false })); g.pane.position.y = 1.5;
  g.tex = label(gtxt(g)); g.txt = new T.Mesh(new T.PlaneGeometry(3.7, 1.85), new T.MeshBasicMaterial({ map: g.tex, transparent: true, fog: false })); g.txt.position.set(0, 1.55, .06);
  for (const s of [-1, 1]) { const p = mesh(new T.BoxGeometry(.2, 3, .3), post); p.position.set(s * (HALF / 2 - .1), 1.5, 0); g.m.add(p); }
  const top = mesh(new T.BoxGeometry(HALF, .28, .34), post); top.position.y = 2.95; g.m.add(top, g.pane, g.txt); tint(g); g.m.position.x = g.x; things.add(g.m); G.obj.push(g); return g;
}
const good = g => g.op === '+' || g.op === 'x';
const tint = g => { g.pane.material.color.set(good(g) ? 0x1e7bf0 : 0xef3e36); };
function addFoes(d, n, hp) { G.groups.push({ d, awake: false }); const gi = G.groups.length - 1, w = Math.min(7, Math.ceil(Math.sqrt(n * 1.6))), cx = rnd(-1.6, 1.6);
  for (let i = 0; i < n; i++) G.foes.push({ g: gi, d: d + Math.floor(i / w) * .85, x: clamp(cx + (i % w - (w - 1) / 2) * .9 + rnd(-.15, .15), -4.3, 4.3), hp, ph: rnd(6) }); }
function addBarrel(d, x, hp, gift) { const o = { k: 'barrel', d, x, hp, gift, m: new T.Group() }, b = mesh(gift === 'box' ? M.gift : gift === 'gold' ? M.giftGold : M.barrel); o.tex = label('' + hp); const t = new T.Mesh(new T.PlaneGeometry(1.9, .95), new T.MeshBasicMaterial({ map: o.tex, transparent: true })); t.position.set(0, 1, .95);
  const mystery = gift === 'box' || gift === 'gold', small = gift === 'n' || mystery, tt = label(mystery ? '?' : gift === 'n' ? '+' + o.hp : 'Tembakan ×1,5', 0, small ? 256 : 640); if (gift === 'n') { o.add = Math.round(5 + save.stage * 2); relabel(tt, '+' + o.add); } const s = new T.Mesh(new T.PlaneGeometry(mystery ? 3 : small ? 1.7 : 4.2, mystery ? 1.5 : .85), new T.MeshBasicMaterial({ map: tt, transparent: true })); s.position.set(0, mystery ? 2.75 : 2.4, 0); o.q = mystery && s; o.m.add(b, t, s); o.m.position.x = x; things.add(o.m); G.obj.push(o); }
// Kotak misteri: hadiahnya hanya berlaku sampai babak ini selesai.
const WEAPON = { spread: 'Tembakan menyebar', rapid: 'Senapan mesin', boom: 'Peluru roket', pierce: 'Peluru tembus' };
function openBox(o, z) {
  const left = Object.keys(WEAPON).filter(w => !G.w[w]), free = G.temp < 2, gold = o.gift === 'gold'; let what;
  if (left.length && (!free || rnd() < .5)) { const w = left[Math.floor(rnd(left.length))]; G.w[w] = true; what = WEAPON[w]; if (gold) G.boost *= 1.2; }
  else if (free) { const l = clamp(3 + Math.floor(rnd(1.2 + save.stage * .25)) + (gold ? 1 : 0), 3, M.max), m = mesh(M.unit(l)); field.add(m); vehicles.push({ l, m, temp: true, ox: G.temp ? 1.15 : -1.15, oz: 2.5, cd: .4, x: o.x, z }); G.temp++; what = M.names[l]; }
  else { G.boost *= 1.4; what = 'Tembakan ×1,4'; }
  G.loot.push(what); $('loot').hidden = false; $('loot').innerHTML = G.loot.map(t => `<span>${t}</span>`).join('');
  burst(o.x, z, gold ? 0xffc21f : 0xe0307f, 22, 1); burst(o.x, z, 0xffffff, 8, 1); tip('Dapat ' + what + '!', 2.2); jingle(523, 659, 784, 1046, 1318);
}
function addSaw(d) { const o = { k: 'saw', d, x: 0, ph: rnd(6), m: mesh(M.saw), acc: 0 }; things.add(o.m); G.obj.push(o); }

function dispose(o) { o.traverse(c => { if (c.isMesh) { if (c.material.map) { c.material.map.dispose(); c.material.dispose(); } } }); }
function clearField() { dispose(things); things.clear(); debris.length = 0; planes.forEach(p => p.visible = false); vehicles.forEach(v => field.remove(v.m)); vehicles = []; }
function startStage() {
  clearField(); const s = save.stage, c = l => save.board.filter(b => b === l).length;
  G = { n: 6 + c(1) * 2 + c(2) * 5, x: 0, dist: 0, obj: [], foes: [], groups: [], shots: [], fire: 0, boost: 1, charge: .35, shieldE: 1, shield: false, kills: 0, coins: 0, w: {}, temp: 0, loot: [], boss: null, atk: [], pos: [], tipT: 0, strike: null, end: 0 };
  save.board.filter(l => l > 2).sort((a, b) => b - a).slice(0, 3).forEach((l, i) => { const m = mesh(M.unit(l)); field.add(m); vehicles.push({ l, m, ox: [0, -2, 2][i], cd: rnd(.5), x: 0 }); });
  $('loot').hidden = true;
  const veh = vehicles.reduce((a, v) => a + power(v.l), 0) / DPS;
  let d = 34, est = G.n; const ev = ['gate', 'foe', 'gate', 'barrel', 'foe', 'box', 'gate', 'saw', 'gate', 'foe', ...(s > 2 ? ['gate', 'box', 'foe'] : []), ...(s > 5 ? ['saw', 'gate', 'foe'] : [])];
  let gi = 0;
  for (const e of ev) {
    if (e === 'gate') { const side = rnd() < .5 ? -1 : 1, a = Math.round(rnd(5, 9) + s * 1.5), b = Math.round(rnd(4, 9) + s);
      if (gi === 2) { addGate(d, side, 'x', 2); addGate(d, -side, s > 1 ? '/' : '+', s > 1 ? 2 : a); est *= 1.8; }
      else if (gi % 3 === 1) { addGate(d, side, '-', b); addGate(d, -side, '-', Math.round(b * .4)); est += 3; }
      else { addGate(d, side, '+', a); addGate(d, -side, '-', b); est += a + 5; } gi++; d += 25; }
    if (e === 'foe') { const tot = Math.min(est, 60) * .42 + 3 + s * 1.5, n = Math.round(Math.min(34, tot)); addFoes(d, n, (.8 + s * .12) * (est + veh) * .75 / n); d += 28; est *= .97; }
    if (e === 'barrel') { const sd = rnd() < .5 ? -1 : 1, hp = Math.round((est + veh) * 1.1); addBarrel(d, sd * 2.3, hp, 'n'); addBarrel(d, -sd * 2.3, Math.round(hp * 1.3), 'f'); d += 24; est += 6; }
    if (e === 'box') { const sd = rnd() < .5 ? -1 : 1, hp = Math.round((est + veh) * 1.5); addBarrel(d, sd * 2.3, hp, 'box'); addBarrel(d, -sd * 2.3, Math.round(hp * 1.9), 'gold'); d += 26; }
    if (e === 'saw') { addSaw(d); d += 20; }
  }
  G.len = d + 14; G.est = est; G.bossHp = Math.round((est * 1.25 + veh * 1.25) * DPS * (9 + Math.min(s, 12) * .9));
  state = 'run'; show('play'); $('stg').textContent = 'Babak ' + s; $('track').className = ''; tip(s === 1 ? (camMode ? 'Geser badanmu ke gerbang biru' : 'Geser jari ke gerbang biru') : 'Maju!', 4); base.visible = false; field.visible = true; hudCoins(); $('cam').className = '';
  G.x = 0; tone(300, .3, 'sawtooth', .08, 600);
}
const hudCoins = () => $('coin').textContent = save.coins + (G ? G.coins : 0);
let tipUntil = 0; function tip(t, s = 2, warn) { $('tip').hidden = false; $('tip').firstElementChild.textContent = t; $('tip').className = 'hud' + (warn ? ' warn' : ''); tipUntil = time + s; }
function show(id) { for (const s of ['play', 'menu', 'calib', 'quiz', 'base', 'over']) $(s).hidden = s !== id; }

function setN(v) { G.n = clamp(Math.round(v), 0, 999); }
function lose(k) { k = Math.max(1, Math.round(k)); setN(G.n - k); burst(G.x, -.5, 0x1e7bf0, Math.min(14, k)); }
function killFoe(f, z) { f.hp = 0; f.dead = true; G.kills++; G.coins++; G.charge = Math.min(1, G.charge + .011); burst(f.x, z, 0xef3e36, 3); }
function hitFoes(x, z, dmg) { while (dmg > 0) { let b, bd = 1.7; for (const f of G.foes) if (!f.dead) { const q = Math.hypot(f.x - x, -(f.d - G.dist) - z); if (q < bd) { bd = q; b = f; } } if (!b) return; const u = Math.min(dmg, b.hp); b.hp -= u; dmg -= u + .001; if (b.hp <= .01) killFoe(b, -(b.d - G.dist)); } }

function strike() { if (!G || (state !== 'run') || G.charge < 1 || G.strike) return; G.charge = 0; G.strike = { t: 0, b: 0 }; tone(180, .9, 'sawtooth', .07, 700); tip('Serangan udara!', 1.5); }

function step(dt) {
  const s = save.stage; const boss = G.boss;
  // masukan
  let tx = G.tx ?? 0;
  if (camMode) tx = P.x * 3.9; else if (keys.l || keys.r) tx = clamp(G.x + (keys.r ? 2.4 : 0) - (keys.l ? 2.4 : 0), -3.9, 3.9), G.tx = tx;
  G.x += (clamp(tx, -3.9, 3.9) - G.x) * Math.min(1, dt * 9);
  const want = (camMode ? P.duck : false) || keys.d || touchShield;
  if (want && G.shieldE > (G.shield ? 0 : .25)) { if (!G.shield) tone(500, .25, 'sine', .12, 900); G.shield = true; G.shieldE = Math.max(0, G.shieldE - dt / 3); } else { G.shield = false; G.shieldE = Math.min(1, G.shieldE + dt / 6); }
  if (camMode && P.up) strike();
  G.charge = Math.min(1, G.charge + dt / 45);
  if (!boss) G.dist += SPEED * dt;

  // tembakan
  const R0 = .4 * Math.sqrt(Math.min(G.n, MAXS)); G.fire -= dt;
  if (G.fire <= 0 && !G.end) { const iv = G.w.rapid ? .095 : .15; G.fire += iv; const k = clamp(Math.ceil(G.n / 4), 1, 6), dm = Math.min(G.n, 999) * DPS * G.boost * iv / k * (G.w.rapid ? 1.35 : 1);
    for (let i = 0; i < k; i++) { const p = G.pos[Math.floor(rnd(Math.min(G.n, G.pos.length)))]; if (p && G.shots.length < 150) { const b = { x: p.x + .1, z: p.z - .8, y: .6, v: 42, dm, s: G.w.boom ? 1.7 : 1, vx: 0 }; G.shots.push(b); if (G.w.spread && i % 2 === 0) for (const q of [-1, 1]) G.shots.push({ ...b, vx: q * 5, dm: dm * .5 }); } }
    if (time - lastShot > .14) { lastShot = time; tone(rnd(700, 820), .04, 'square', .012, 240); } }
  for (const v of vehicles) { v.cd -= dt; if (v.cd <= 0 && !G.end) { v.cd = .5; G.shots.push({ x: v.x, z: v.m.position.z - 1.4, y: 1, v: 34, dm: power(v.l) * G.boost * .5, s: 2.2 }); } }
  G.shots = G.shots.filter(b => { const z0 = b.z; b.z -= b.v * dt; b.x += (b.vx || 0) * dt; if (b.z < -34) return false;
    for (const o of G.obj) { if (o.gone || o.k === 'saw') continue; const z = -(o.d - G.dist); if (z0 >= z - .5 && b.z <= z + .5 && z < 1) {
      if (o.k === 'gate' && Math.abs(b.x - o.x) < HALF / 2) { if (o.op === 'x' || o.op === '/') { if (Math.random() < .5) continue; return false; }
        o.acc += b.dm; const per = Math.max(1.5, G.n * .22 * G.boost); let ch = 0; while (o.acc > per) { o.acc -= per; ch = 1; if (o.op === '-') { if (--o.v <= 0) { o.op = '+'; o.v = 1; tint(o); tone(500, .1, 'triangle', .1, 900); } } else o.v++; } if (ch) { relabel(o.tex, gtxt(o)); o.pop = 1; } return false; }
      if (o.k === 'barrel' && Math.abs(b.x - o.x) < 1.15) { o.hp -= b.dm; o.pop = 1; if (o.hp <= 0) { o.gone = true; o.m.visible = false; blast(o.x, z, 2.2); boomS(.2, .4); if (o.gift === 'n') { setN(G.n + o.add); tip('+' + o.add + ' prajurit', 1.4); } else if (o.q) openBox(o, z); else { G.boost *= 1.5; tip('Tembakan makin kuat!', 1.6); } if (!o.q) jingle(660, 880); } else relabel(o.tex, '' + Math.ceil(o.hp)); return false; } } }
    for (const f of G.foes) if (!f.dead && G.groups[f.g].awake) { const z = -(f.d - G.dist); if (z0 >= z - .4 && b.z <= z + .4 && Math.abs(f.x - b.x) < .55 * Math.max(1, b.s * .6)) { if (b.last?.includes(f)) continue; hitFoes(f.x, z, b.dm); if (G.w.boom) { if (Math.random() < .25) blast(f.x, z, 1.3); for (const o of G.foes) if (!o.dead && o !== f && Math.hypot(o.x - f.x, o.d - f.d) < 1.6) { o.hp -= b.dm * .4; if (o.hp <= .01) killFoe(o, -(o.d - G.dist)); } } if (!G.w.pierce || (b.last ||= []).push(f) > 2) return false; break; } }
    if (boss && !boss.dead && b.z <= boss.z + 2 && Math.abs(b.x - boss.x) < 3) { boss.hp -= b.dm * (G.w.boom ? 1.25 : 1) * (G.w.pierce ? 1.25 : 1); boss.hit = 1; if (Math.random() < .3) burst(b.x, boss.z + 2, 0xffd23c, 1, 1.5); return false; }
    return true; });

  // gerbang, tong, gilingan
  for (const o of G.obj) { if (o.gone) continue; const z = -(o.d - G.dist);
    if (o.k === 'gate' && z > -.3) { o.gone = true; if ((G.x < 0) === (o.x < 0)) { const a = G.n; setN(o.op === '+' ? a + o.v : o.op === '-' ? a - o.v : o.op === 'x' ? a * o.v : Math.ceil(a / o.v)); if (good(o)) jingle(520, 660, 780); else { tone(200, .3, 'sawtooth', .1, 90); shake = .3; } popS = 1.4; } }
    if (o.k === 'saw') { o.x = Math.sin(time * 1.5 + o.ph) * 2.7; if (Math.abs(z) < 1 + R0 * .5 && Math.abs(o.x - G.x) < 1.7 + R0 * .55 && !G.shield) { o.acc += dt * (4 + G.n * .28); if (o.acc > 1) { lose(Math.floor(o.acc)); o.acc %= 1; shake = .2; } } }
    if (o.k === 'barrel' && z > -.8 && z < .6 && Math.abs(o.x - G.x) < 1.2 + R0 * .4) { o.gone = true; o.m.visible = false; blast(o.x, z, 2.4); boomS(); if (!G.shield) lose(G.n * .2 + 1); }
    if (z > 9) o.gone = true; }
  // musuh
  for (const g of G.groups) if (!g.awake && g.d - G.dist < 30) g.awake = true;
  for (const f of G.foes) { if (f.dead || !G.groups[f.g].awake) continue; let z = -(f.d - G.dist);
    if (z > -22) { f.d -= dt * 3; f.x += clamp(G.x - f.x, -1, 1) * dt * 1.7; } z = -(f.d - G.dist);
    if (Math.hypot(f.x - G.x, z) < R0 + .55) { killFoe(f, z); G.coins--; if (!G.shield) { G.bite = (G.bite || 0) + Math.max(1, G.est * .02); const k = Math.floor(G.bite); G.bite -= k; setN(G.n - k); tone(150, .08, 'square', .05, 70); } }
    if (z > 9) f.dead = true; }

  // bos
  if (!boss && G.dist >= G.len) { const l = 4 + (s - 1) % 4, m = mesh(M.unit(l, 1)); m.rotation.y = Math.PI; m.scale.setScalar(l === 7 ? 2.1 : 2.5); things.add(m); const hp = Math.round(Math.max(G.bossHp, (G.n * DPS + vehicles.reduce((a, v) => a + power(v.l), 0)) * G.boost * Math.min(11, 7 + s * .5))); G.boss = { m, hp, max: hp, x: 0, z: -19, enter: 1, cd: 2.4, c: 0, hit: 0 }; $('track').className = 'boss'; tip('Bos ' + M.names[l], 2, 1); jingle(220, 208, 196); }
  if (boss) { boss.enter = Math.max(0, boss.enter - dt); boss.hit = Math.max(0, boss.hit - dt * 6); if (!boss.dead) { boss.x = Math.sin(time * .6) * 1.6; boss.cd -= dt;
      if (boss.cd <= 0) { const wide = ++boss.c % 3 === 0; boss.cd = wide ? 3.4 : Math.max(1.5, 2.5 - s * .08); atk(wide ? 0 : G.x, wide); }
      if (boss.hp <= 0) { boss.dead = true; G.end = 2.6; G.coins += 25 + s * 8; for (const a of G.atk) things.remove(a.m); G.atk = []; for (let i = 0; i < 7; i++) setTimeout(() => { if (G?.boss === boss) { blast(boss.x + rnd(-2, 2), boss.z + rnd(-1, 2), rnd(2, 4), rnd(1, 3)); burst(boss.x, boss.z, 0xef3e36, 12, 2); boomS(.3); shake = .5; } }, i * 210); tip('Menang!', 2.6); jingle(523, 659, 784, 1046); } } }
  G.atk = G.atk.filter(a => { a.t -= dt; const f = 1 - a.t / a.T; a.in.scale.setScalar(Math.max(.01, f)); a.ball.position.y = 1 + 11 * (1 - f) * f * 4 * .25 + (1 - f) * 2; a.ball.position.z = (boss.z) * (1 - f); a.ball.position.x = (boss.x - a.x) * (1 - f);
    if (a.t > 0) return true; things.remove(a.m); boomS(.3, .6); shake = .45; if (a.wide) for (let i = -1; i < 2; i++) blast(i * 3, 0, 2.6); else blast(a.x, 0, 3);
    if (a.wide || Math.abs(a.x - G.x) < 1.9 + R0 * .25) { if (G.shield) { tone(900, .2, 'sine', .15, 500); tip('Tertahan!', 1); } else lose(G.n * (a.wide ? .3 : .22) + 2); } return false; });

  // serangan udara
  if (G.strike) { const k = G.strike; k.t += dt; planes.forEach((p, i) => { p.visible = true; p.position.set((i - 1) * 3.2, 7 + (i === 1 ? .6 : 0), 14 - k.t * 34 + (i === 1 ? -2 : 0)); p.rotation.z = Math.sin(k.t * 3 + i) * .12; });
    while (k.b < 9 && k.t > .55 + k.b * .1) { const z = -4 - k.b * 2.6, x = (k.b % 3 - 1) * 2.8; blast(x, z, 2.8); boomS(.22, .5); shake = .35; hitFoes(x, z, 1e9); for (const f of G.foes) if (!f.dead && Math.abs(-(f.d - G.dist) - z) < 2.5) killFoe(f, z); for (const o of G.obj) if (o.k === 'barrel' && !o.gone && Math.abs(-(o.d - G.dist) - z) < 2) o.hp = Math.min(o.hp, .1); if (boss && !boss.dead) boss.hp -= boss.max * .022; k.b++; }
    if (k.t > 1.7) { G.strike = null; planes.forEach(p => p.visible = false); } }

  if (G.end) { G.end -= dt; if (G.end <= 0) return win(); }
  else if (G.n <= 0) return fail();
}
function atk(x, wide) { const m = new T.Group(), T0 = wide ? 1.9 : Math.max(1, 1.45 - save.stage * .03), geo = wide ? new T.PlaneGeometry(HALF * 2, 5) : new T.CircleGeometry(2.1, 28);
  const a = new T.Mesh(geo, new T.MeshBasicMaterial({ color: 0xef3e36, transparent: true, opacity: .35, depthWrite: false })), b = new T.Mesh(geo, new T.MeshBasicMaterial({ color: 0xef3e36, transparent: true, opacity: .55, depthWrite: false }));
  a.rotation.x = b.rotation.x = -Math.PI / 2; a.position.y = .04; b.position.y = .06; const ball = mesh(new T.SphereGeometry(wide ? .8 : .5, 12, 8), new T.MeshLambertMaterial({ color: 0x26343c })); m.add(a, b, ball); m.position.x = x; things.add(m); G.atk.push({ x, wide, t: T0, T: T0, m, in: b, ball });
  if (wide) tip(camMode ? 'Jongkok!' : 'Tahan perisai!', T0, 1); else if (save.stage < 3) tip('Menghindar!', 1, 1); tone(420, .3, 'square', .05, 200); }
function win() { save.coins += G.coins; const got = G.coins; save.stage++; const gift = save.stage > 8 ? 3 : save.stage > 4 ? 2 : 1; let k = 0; for (let i = 0; i < 12 && k < 2; i++) if (!save.board[i]) { save.board[i] = gift; k++; } store(); G = null; startQuiz(`Menang! +${got} koin dan ${k} unit baru.`); }

/* ---------- kuis matematika setelah menang ---------- */
const NQ = 3; let quiz = null;
const grade = () => clamp(Math.round(save.grade) || 3, 1, 6), prize = () => 8 + save.stage * 2;
function startQuiz(msg) { clearField(); state = 'quiz'; quiz = { msg, i: 0, right: 0, list: Quiz.set(NQ, grade(), Math.min(1, (save.stage - 2) / 8)), wait: 0 }; show('quiz'); $('cam').className = ''; askQuiz(); }
function askQuiz() { const q = quiz.list[quiz.i]; quiz.done = false; quiz.wait = 0; $('qHead').textContent = `Soal ${quiz.i + 1} dari ${NQ}, kelas ${grade()}. Benar dapat ${prize()} koin.`; $('qText').textContent = q.text; $('qText').className = q.text.includes('\n') ? 'long' : '';
  q.options.forEach((o, i) => { const b = $('a' + i); b.textContent = o; b.className = ''; b.disabled = false; }); $('qWhy').hidden = $('qNext').hidden = true; quietDwell(); }
function answer(i) { if (state !== 'quiz' || quiz.done) return; const q = quiz.list[quiz.i], ok = i === q.correct; quiz.done = true;
  for (let k = 0; k < 3; k++) { const b = $('a' + k); b.disabled = true; b.className = k === q.correct ? 'ok' : k === i ? 'no' : 'dim'; }
  if (ok) { quiz.right++; save.coins += prize(); store(); jingle(660, 880, 1100); quiz.wait = 1.7; } else { tone(260, .3, 'triangle', .14, 160); $('qNext').hidden = false; }
  $('qWhy').hidden = false; $('qWhy').firstElementChild.textContent = ok ? `Benar! +${prize()} koin` : 'Belum tepat'; $('qWhy').lastElementChild.textContent = q.why; quietDwell(); }
function nextQuiz() { if (state !== 'quiz' || !quiz.done) return; if (++quiz.i < NQ) return askQuiz();
  let t = `${quiz.msg} Kuis: ${quiz.right} dari ${NQ} benar.`; const e = save.board.indexOf(0); if (quiz.right === NQ) { if (e >= 0) { save.board[e] = 2; t += ' Bonus satu Bazoka!'; } else { save.coins += 30; t += ' Bonus 30 koin!'; } } store(); quiz = null; toBase(t); }
for (let i = 0; i < 3; i++) $('a' + i).onclick = () => answer(i); $('qNext').onclick = nextQuiz;
function gradeUI() { for (const b of document.querySelectorAll('#grade button')) b.setAttribute('aria-pressed', +b.textContent === grade()); }
for (let i = 1; i < 7; i++) { const b = document.createElement('button'); b.textContent = i; b.id = 'k' + i; b.setAttribute('aria-label', 'Kelas ' + i); b.onclick = () => { save.grade = i; store(); gradeUI(); }; $('grade').append(b); } gradeUI();
function fail() { save.coins += G.coins; store(); $('overMsg').textContent = `Babak ${save.stage}. Kamu tetap membawa pulang ${G.coins} koin.`; G.coins = 0; state = 'over'; show('over'); tone(300, .7, 'sawtooth', .1, 60); quietDwell(); }

/* ---------- gambar arena ---------- */
function drawField(dt) {
  const dist = G ? G.dist : time * 2; roadTex.offset.y = (dist / 10) % 1; seaTex.offset.y = dist / 320 * 26 % 1; seaTex.offset.x = Math.sin(time * .3) * .1;
  for (let i = 0; i < 60; i++) { const z = 8 - (i >> 1) * 3 + (dist % 6); place(posts, i, (i % 2 ? 1 : -1) * (HALF + .3), .2, z); } done(posts, 60);
  const mv = !G || G.boss ? 0 : SPEED * dt; for (const p of props) { p.position.z += G ? mv : dt * 2; if (p.position.z > 16) p.position.z -= 154; }
  // pasukan
  const n = G ? Math.min(G.n, MAXS) : 24, cx = G ? G.x : 0, pos = G ? G.pos : (drawField.p ||= []); pos.length = Math.min(pos.length, Math.max(n, 0));
  while (pos.length < n) pos.push({ x: cx + rnd(-.5, .5), z: rnd(1) });
  const run = !G || !G.boss, back = G ? 0 : 1.5;
  for (let i = 0; i < n; i++) { const r = .42 * Math.sqrt(i + .3), a = i * 2.4, p = pos[i], q = Math.min(1, dt * (11 - r)); p.x += (clamp(cx + Math.cos(a) * r, -4.4, 4.4) - p.x) * q; p.z += (Math.sin(a) * r + back - p.z) * q; const h = run ? Math.abs(Math.sin(time * 10 + i)) * .16 : 0; place(men, i, p.x, h, p.z, 1, 0, run ? Math.sin(time * 10 + i) * .09 : 0, run ? -.1 : 0); } done(men, n);
  const R0 = .42 * Math.sqrt(n);
  for (const v of vehicles) { v.x += (clamp(cx + v.ox, -4, 4) - v.x) * Math.min(1, dt * 7); const vz = -R0 - 1.5 - (v.oz || 0); v.z = v.z === undefined ? vz : v.z + (vz - v.z) * Math.min(1, dt * 5); v.m.position.set(v.x, Math.abs(Math.sin(time * 9 + v.ox)) * .04, v.z); v.m.rotation.y = (v.x - cx - v.ox) * .15; }
  shieldM.visible = !!G?.shield; if (G?.shield) { shieldM.position.set(cx, 0, -.6); shieldM.scale.setScalar(R0 + 1.5 + Math.sin(time * 12) * .06); }
  // musuh, peluru
  let e = 0; if (G) for (const f of G.foes) { if (f.dead || e >= MAXE) continue; const z = -(f.d - G.dist); if (z < -100) continue; const w = z > -22; place(foes, e++, f.x, w ? Math.abs(Math.sin(time * 9 + f.ph)) * .16 : 0, z, 1, Math.PI, w ? Math.sin(time * 9 + f.ph) * .1 : 0); } done(foes, e);
  let s = 0; if (G) for (const b of G.shots) if (s < 150) place(shots, s++, b.x, b.y, b.z, b.s); done(shots, s);
  if (G) for (const o of G.obj) { const z = -(o.d - G.dist); o.m.visible = !o.gone && z > -110; o.m.position.z = z; if (o.pop) { o.pop = Math.max(0, o.pop - dt * 7); (o.txt || o.m).scale.setScalar(1 + o.pop * .1); } if (o.q) { o.m.children[0].rotation.y = Math.sin(time * 3 + o.x) * .16; o.q.position.y = 2.75 + Math.sin(time * 4) * .12; } if (o.k === 'saw') { o.m.position.x = o.x; o.m.position.y = .6; o.m.rotation.x = -time * 6; } }
  if (G?.boss) { const b = G.boss; b.m.position.set(b.x, b.dead ? -(2.6 - G.end) * .5 : 0, b.z - b.enter * b.enter * 30); b.m.rotation.z = b.dead ? (2.6 - G.end) * .1 : 0; b.m.rotation.x = b.hit * -.015; }
  // efek
  for (const b of blasts) if (b.visible) { b.t += dt * 2.6; if (b.t >= 1) { b.visible = false; continue; } b.scale.setScalar(b.r * (.3 + .7 * Math.sqrt(b.t))); b.material.opacity = 1 - b.t; if (b.t > .35) b.material.color.set(0xff7a2f); if (!G?.boss) b.position.z += mv; }
  let k = 0; for (let i = debris.length; i--;) { const p = debris[i]; p.t -= dt; if (p.t <= 0) { debris.splice(i, 1); continue; } p.vy -= 20 * dt; p.x += p.vx * dt; p.y = Math.max(.1, p.y + p.vy * dt); p.z += p.vz * dt + mv; place(bits, k, p.x, p.y, p.z, Math.min(1, p.t * 2), p.t * 8, p.t * 6); bits.setColorAt(k++, dc.set(p.c)); } done(bits, k);
}
const tan = Math.tan, D2R = Math.PI / 180; let look = new T.Vector3(0, 0, -8), eye = new T.Vector3(0, 9, 11);
function fit(half, dist, min) { const a = innerWidth / innerHeight; cam.fov = clamp(2 * Math.atan(half / dist / a) / D2R, min, 84); cam.aspect = a; cam.updateProjectionMatrix(); }
function drawCam(dt) {
  const tall = innerHeight > innerWidth;
  if (state === 'base') { eye.set(0, 12.5, 9.2); look.set(0, 0, tall ? .6 : 1.4); fit(5.6, 15, 44); }
  else if (state === 'menu' || state === 'calib') { eye.set(Math.sin(time * .25) * 2.5, 4.6, -11); look.set(0, tall ? -2.6 : 1.2, 0); fit(4.6, 11, 42); }
  else { const x = G ? G.x * .3 : 0, k = Math.min(1, dt * 5); eye.lerp(Q.position.set(x, 9.2, 10.5), k); look.lerp(Q.position.set(x * .8, 0, -7.5), k); fit(5.6, 13.5, 48); }
  cam.position.copy(eye); if (shake > 0 && !calm) { cam.position.x += rnd(-shake, shake) * .4; cam.position.y += rnd(-shake, shake) * .4; } shake = Math.max(0, shake - dt * 1.4); cam.lookAt(look);
}

/* ---------- markas: gabung unit ---------- */
const island = new T.Mesh(new T.CylinderGeometry(9, 10, 1, 40), new T.MeshLambertMaterial({ color: 0xffe3a3 })); island.position.y = -.62; island.scale.z = .82; island.receiveShadow = true; base.add(island);
const cells = Array.from({ length: 12 }, (_, i) => { const m = new T.Mesh(new T.BoxGeometry(2.25, .24, 2.25), new T.MeshLambertMaterial({ color: 0x6fd0d8 })); m.position.set((i % COLS - 1.5) * 2.45, 0, (Math.floor(i / COLS) - 1) * 2.45 - .3); m.receiveShadow = true; base.add(m); return m; });
for (const [x, z] of [[-7.2, -3], [7, -3.6], [-7.4, 3], [7.3, 2.6]]) { const p = mesh(M.palm); p.position.set(x, -.2, z); p.scale.setScalar(1.35); p.rotation.y = x; base.add(p); }
const chips = Array.from({ length: 8 }, (_, l) => l ? label('' + l, 0, 128, 128) : null);
let toks = [], held = -1, heldPos = new T.Vector3(), over = -1, pops = [];
function syncBoard() { toks.forEach(t => t && base.remove(t)); toks = save.board.map((l, i) => { if (!l) return null; const g = new T.Group(), m = mesh(M.unit(l)); m.scale.setScalar(l < 3 ? 1.45 : l === 7 ? .72 : l > 4 ? .74 : .92); m.rotation.y = Math.PI + .5; g.add(m); const c = new T.Sprite(new T.SpriteMaterial({ map: chips[l], depthTest: false })); c.scale.setScalar(.95); c.position.set(.75, .35, 1); g.add(c); base.add(g); return g; }); held = -1; baseUI(); }
const cost = () => 20 + save.bought * 4;
function baseUI(msg) { $('buy').innerHTML = 'Rekrut prajurit<br>' + cost() + ' dari ' + save.coins + ' koin<i></i>'; $('buy').disabled = save.coins < cost() || !save.board.includes(0); $('go').innerHTML = 'Serang babak ' + save.stage + '<i></i>'; if (msg) $('baseTip').textContent = msg; }
function toBase(msg) { clearField(); G = null; state = 'base'; field.visible = false; base.visible = true; show('base'); $('cam').className = 'up'; syncBoard(); $('baseTip').textContent = (msg ? msg + ' ' : '') + (camMode ? 'Tahan tangan di atas unit, bawa ke unit kembar.' : 'Seret unit ke unit kembar untuk menggabung.'); quietDwell(); }
function buy() { const i = save.board.indexOf(0); if (i < 0 || save.coins < cost()) return; save.coins -= cost(); save.bought++; save.board[i] = 1; store(); syncBoard(); pops[i] = 1; jingle(440, 660); }
function drop(i) { const a = held; if (a < 0) return; held = -1; if (i < 0 || i === a) return baseUI(); const b = save.board, x = b[a], y = b[i];
  if (x === y && x < M.max) { b[i] = x + 1; b[a] = 0; jingle(523, 784, 1046); baseUI('Jadi ' + M.names[x + 1] + '!' + (x + 1 > 2 ? ' Tiga kendaraan terkuat ikut bertempur.' : '')); } else { b[i] = x; b[a] = y; tone(300, .08, 'triangle', .1); }
  const t = $('baseTip').textContent; store(); syncBoard(); $('baseTip').textContent = t; pops[i] = 1; }
const v3 = new T.Vector3(), ray = new T.Raycaster(), ndc = new T.Vector2(), ground = new T.Plane(new T.Vector3(0, 1, 0), -.6);
function cellAt(px, py) { let b = -1, bd = 1e9; cells.forEach((c, i) => { v3.copy(c.position).setY(.5).project(cam); const d = Math.hypot((v3.x + 1) / 2 * innerWidth - px, (1 - v3.y) / 2 * innerHeight - py); if (d < bd) { bd = d; b = i; } }); v3.copy(cells[0].position).project(cam); const x0 = v3.x; v3.copy(cells[1].position).project(cam); return bd < (v3.x - x0) / 2 * innerWidth * .62 ? b : -1; }
function moveHeld(px, py) { ndc.set(px / innerWidth * 2 - 1, 1 - py / innerHeight * 2); ray.setFromCamera(ndc, cam); ray.ray.intersectPlane(ground, heldPos); }
function drawBase(dt) { seaTex.offset.x = time * .02; cells.forEach((c, i) => { const l = save.board[i], match = held >= 0 && i !== held && l === save.board[held] && l < M.max; c.material.color.set(match ? 0xffd23c : i === over ? 0xffffff : 0x6fd0d8);
  const t = toks[i]; if (!t) return; pops[i] = Math.max(0, (pops[i] || 0) - dt * 3); if (i === held) t.position.lerp(Q.position.set(heldPos.x, 1.2, heldPos.z), Math.min(1, dt * 18)); else t.position.set(c.position.x, .12 + (match ? Math.abs(Math.sin(time * 7)) * .25 : 0), c.position.z); t.scale.setScalar(1 + Math.sin(pops[i] * Math.PI) * .35); }); }

/* ---------- kursor tangan ---------- */
let dw = { k: null, t: 0 }, quiet = 0; const quietDwell = () => { quiet = 1.2; dw = { k: null, t: 0 }; };
function handCursor(dt) {
  const act = camMode && (state === 'base' || state === 'over' || state === 'quiz'), h = P.hand, c = $('cur'); for (const b of document.querySelectorAll('.scr button i')) b.style.transform = ''; quiet = Math.max(0, quiet - dt);
  c.hidden = !act || !h; if (!act || !h) { dw = { k: null, t: 0 }; if (act) over = -1; return; }
  const x = h.x * innerWidth, y = h.y * innerHeight; c.style.transform = `translate(${x}px,${y}px)`; let k = null, need = 1, el;
  for (const id of ({ base: ['buy', 'go'], over: ['retry', 'toBase'], quiz: ['a0', 'a1', 'a2', 'qNext'] })[state]) { const e = $(id), r = e.getBoundingClientRect(); if (!e.disabled && !e.hidden && x > r.left - 14 && x < r.right + 14 && y > r.top - 14 && y < r.bottom + 14) { k = id; el = e; need = 1.2; } }
  if (state === 'base') { over = k ? -1 : cellAt(x, y); moveHeld(x, y); if (over >= 0) { if (held < 0) { if (save.board[over]) { k = 'c' + over; need = .55; } } else if (over !== held) { k = 'c' + over; need = save.board[over] === save.board[held] ? .15 : .9; } } }
  if (quiet || k !== dw.k) dw = { k, t: 0 }; else if (k) dw.t += dt; const f = k ? Math.min(1, dw.t / need) : 0; $('ring').setAttribute('stroke-dasharray', f * 163 + ' 999');
  if (el && !el.querySelector('i')) el.append(document.createElement('i')); if (el) el.querySelector('i').style.transform = `scaleX(${f})`;
  if (f >= 1) { dw = { k: null, t: 0 }; if (el) { el.click(); quiet = Math.max(quiet, .8); } else if (held < 0) { held = over; tone(500, .06, 'triangle', .1); } else drop(over); }
}

/* ---------- sentuhan dan papan tombol ---------- */
const keys = {}; let touchShield = false, drag = null;
const K = { ArrowLeft: 'l', a: 'l', ArrowRight: 'r', d: 'r', ArrowDown: 'd', s: 'd' };
addEventListener('keydown', e => { if (K[e.key]) keys[K[e.key]] = true; if (e.key === ' ' && state === 'run') { e.preventDefault(); strike(); } }); addEventListener('keyup', e => { if (K[e.key]) keys[K[e.key]] = false; });
$('gl').addEventListener('pointerdown', e => { wake(); if (state === 'run' && !camMode) drag = { x: e.clientX, g: G.x }; if (state === 'base') { const i = cellAt(e.clientX, e.clientY); if (i >= 0 && save.board[i]) { held = i; drag = {}; moveHeld(e.clientX, e.clientY); } } try { $('gl').setPointerCapture(e.pointerId); } catch (x) {} });
$('gl').addEventListener('pointermove', e => { if (!drag) return; if (state === 'run' && G) G.tx = clamp(drag.g + (e.clientX - drag.x) / Math.min(innerWidth, 620) * 11, -3.9, 3.9); if (state === 'base') { moveHeld(e.clientX, e.clientY); over = cellAt(e.clientX, e.clientY); } });
for (const t of ['pointerup', 'pointercancel']) $('gl').addEventListener(t, e => { if (drag && state === 'base') { drop(t === 'pointerup' ? cellAt(e.clientX, e.clientY) : -1); over = -1; } drag = null; });
$('shield').addEventListener('pointerdown', () => touchShield = true); for (const t of ['pointerup', 'pointercancel', 'pointerleave']) $('shield').addEventListener(t, () => touchShield = false);
$('strike').onclick = strike; $('mute').onclick = () => { muted = !muted; $('mute').textContent = muted ? 'Senyap' : 'Suara'; };
$('buy').onclick = buy; $('go').onclick = $('retry').onclick = () => { wake(); startStage(); }; $('toBase').onclick = () => toBase();
$('touchBtn').onclick = () => { wake(); camMode = false; $('shield').lastElementChild.textContent = 'Tahan: perisai'; $('strike').lastElementChild.textContent = 'Serangan udara'; begin(); };
const begin = () => save.stage > 1 ? toBase() : startStage();
const say = t => { $('msg').hidden = false; $('msg').textContent = t; };
$('camBtn').onclick = async () => { wake(); const b = $('camBtn'); b.disabled = true; b.textContent = 'Izinkan kamera…';
  try { await Pose.start(f => b.textContent = f < 1 ? 'Memuat pelacak gerak ' + Math.round(f * 100) + '%' : 'Menyiapkan…'); camMode = true; $('msg').hidden = true; $('shield').lastElementChild.textContent = 'Jongkok'; $('strike').lastElementChild.textContent = 'Angkat tangan'; state = 'calib'; hold = 0; show('calib'); $('cam').className = 'full'; }
  catch (e) { console.warn(e); say(e.name === 'NotAllowedError' ? 'Kamera belum diizinkan. Buka game ini di Chrome atau Safari (bukan di dalam aplikasi lain) lewat alamat https, lalu tekan tombol ini lagi dan pilih Izinkan.' : e.name === 'NotFoundError' ? 'Tidak ada kamera di perangkat ini. Kamu bisa main dengan sentuhan.' : e.name === 'NotReadableError' ? 'Kamera sedang dipakai aplikasi lain. Tutup dulu, lalu coba lagi.' : 'Pelacak gerak gagal dimuat. Cek koneksi lalu coba lagi, atau main dengan sentuhan.'); }
  b.disabled = false; b.textContent = 'Main dengan kamera'; };
$('calBack').onclick = () => { Pose.stop(); camMode = false; state = 'menu'; show('menu'); };

/* ---------- putaran utama ---------- */
let popS = 1, hold = 0, prev = performance.now(), idle = 0;
function frame(now) {
  requestAnimationFrame(frame); const dt = Math.min(.05, (now - prev) / 1000); prev = now; if (document.hidden) return; Pose.update(now); tick(dt, now);
  R.render(scene, cam);
}
function tick(dt, now) {
  const seen = now - P.seen < 1200;
  if (state === 'calib') { const ok = seen && P.up; hold = ok ? hold + dt : Math.max(0, hold - dt * 2); $('calMsg').textContent = !seen ? 'Aku belum melihatmu' : 'Angkat dua tangan untuk mulai'; $('hold').firstElementChild.style.width = Math.min(100, hold / 1.1 * 100) + '%'; if (hold > 1.1) { Pose.calibrate(); hold = 0; jingle(523, 784); begin(); } }
  if (state === 'run' && camMode && !seen) { tip('Berhenti sebentar: kembali ke depan kamera', .3, 1); time += dt * .001; pausedByCam = true; }
  else { time += dt; if (state === 'run') { step(dt); pausedByCam = false; } }
  if (time > tipUntil && !pausedByCam) $('tip').hidden = true;
  if (state === 'base') drawBase(dt); else if (!pausedByCam) drawField(dt);
  if (state === 'quiz' && quiz.wait > 0 && (quiz.wait -= dt) <= 0) nextQuiz();
  drawCam(dt); handCursor(dt); if (G && state === 'run') hud();
}
const cs = $('count').style;
function hud() { $('count').textContent = G.n; v3.set(G.x, 1.9, .42 * Math.sqrt(Math.min(G.n, MAXS)) * .3).project(cam); cs.transform = `translate(${(v3.x + 1) / 2 * innerWidth}px,${(1 - v3.y) / 2 * innerHeight}px) translate(-50%,-100%) scale(${popS})`; popS += (1 - popS) * .12;
  hudCoins(); $('track').firstElementChild.style.width = clamp(G.boss ? G.boss.hp / G.boss.max : G.dist / G.len, 0, 1) * 100 + '%';
  const f = (id, v, on) => { $(id).firstElementChild.style.transform = `scaleY(${v})`; $(id).classList.toggle('on', on); }; f('shield', G.shieldE, G.shield); f('strike', G.charge, G.charge >= 1); }
function size() { R.setSize(innerWidth, innerHeight, false); } addEventListener('resize', size); size();
base.visible = false;
{ const show3 = [[5, 0], [3, -2.4], [6, 2.5]]; for (const [l, x] of show3) { const m = mesh(M.unit(l)); m.position.set(x, 0, 0); field.add(m); vehicles.push({ l, m, ox: x, x, cd: 0 }); } }
requestAnimationFrame(frame);
window.gameDebug = { get G() { return G; }, get state() { return state; }, get quiz() { return quiz; }, startQuiz, save, step: tick, start: startStage, toBase, render: () => { R.render(scene, cam); }, setCam: v => { camMode = v; }, drop, hold: i => { held = i; } };
}
