// Pelacak tubuh: MediaPipe Pose Landmarker berjalan di perangkat pemain.
const Pose = (() => {
  const video = document.createElement('video');
  video.playsInline = true; video.muted = true;
  const view = document.getElementById('cam'), g = view.getContext('2d');
  const S = { on: false, seen: 0, x: 0, up: false, duck: false, hand: null, raw: null, sens: 1 };
  let lm, stream, lastT = -1, lastRun = 0, cx = .5, baseY = null, sw = .2, duckAt = 0;

  async function get(url, size, tick) {
    const r = await fetch(url); if (!r.ok) throw Error('Gagal memuat ' + url);
    if (!r.body) return new Uint8Array(await r.arrayBuffer());
    const rd = r.body.getReader(), out = []; let n = 0;
    for (;;) { const { done, value } = await rd.read(); if (done) break; out.push(value); n += value.length; tick(Math.min(1, n / size) * size); }
    const u = new Uint8Array(n); let o = 0; for (const c of out) { u.set(c, o); o += c.length; } return u;
  }
  async function load(progress) {
    if (lm) return;
    const sz = [9423986, 5777746], got = [0, 0], tick = i => v => { got[i] = v; progress((got[0] + got[1]) / (sz[0] + sz[1])); };
    const [mod, wasm, model] = await Promise.all([import('./vision.js'), get('vision_wasm_internal.wasm', sz[0], tick(0)), get('pose_lite.task', sz[1], tick(1))]);
    const files = { wasmLoaderPath: new URL('vision_wasm_internal.js', document.baseURI).href, wasmBinaryPath: new URL('vision_wasm_internal.wasm', document.baseURI).href };
    for (const delegate of ['GPU', 'CPU']) {
      try {
        self.Module = { wasmBinary: wasm.slice().buffer };
        lm = await mod.PoseLandmarker.createFromOptions(files, { baseOptions: { modelAssetBuffer: model.slice(), delegate }, runningMode: 'VIDEO', numPoses: 1 });
        break;
      } catch (e) { if (delegate === 'CPU') throw e; }
    }
  }
  async function start(progress) {
    if (!navigator.mediaDevices?.getUserMedia) throw Object.assign(Error('no camera'), { name: 'NotAllowedError' });
    stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } }, audio: false });
    try { video.srcObject = stream; await video.play(); await load(progress); } catch (e) { stop(); throw e; }
    S.on = true; S.seen = 0; view.hidden = false;
  }
  function stop() { stream?.getTracks().forEach(t => t.stop()); stream = null; S.on = false; S.hand = null; view.hidden = true; }
  function calibrate() { if (S.raw) { cx = S.raw.x; baseY = S.raw.y; sw = S.raw.sw; } }

  // p: 33 titik tubuh, asp: lebar/tinggi gambar. Koordinat x dibalik seperti cermin.
  function read(p, asp, now) {
    const X = i => 1 - p[i].x, L = p[11], R = p[12];
    if (Math.min(L.visibility ?? 1, R.visibility ?? 1) < .4) return;
    const w = Math.max(.06, Math.abs(L.x - R.x)), x = X(0) * .5 + (X(11) + X(12)) * .25, y = (L.y + R.y) / 2;
    S.seen = now; S.raw = { x, y, sw: w }; sw += (w - sw) * .05;
    const range = Math.min(sw * 1.05, .3) / S.sens;
    S.x += (Math.max(-1, Math.min(1, (x - cx) / range)) - S.x) * .6;
    const ok = i => (p[i].visibility ?? 1) > .35;
    S.up = ok(15) && ok(16) && p[15].y < p[0].y && p[16].y < p[0].y;
    const u = sw * asp; // satu lebar bahu dalam satuan tinggi gambar
    if (baseY === null) baseY = y;
    const low = y - baseY > u * (S.duck ? .25 : .42);
    if (low && !S.duck) duckAt = now;
    S.duck = low;
    if (!low) baseY += (y - baseY) * .02; else if (now - duckAt > 4500) baseY = y;
    // tangan tertinggi menjadi kursor
    const h = p[19].y < p[20].y ? 19 : 20;
    if (ok(h) && p[h].y < y + u * 1.1) {
      const hx = .5 + (X(h) - (X(11) + X(12)) / 2 + (h === 19 ? .55 : -.55) * sw) / (sw * 2.6), hy = 1 - (y + u * .75 - p[h].y) / (u * 2);
      const c = S.hand || { x: hx, y: hy };
      c.x += (Math.max(0, Math.min(1, hx)) - c.x) * .4; c.y += (Math.max(0, Math.min(1, hy)) - c.y) * .4; S.hand = c;
    } else S.hand = null;
  }
  const BONES = [[11, 12], [11, 13], [13, 15], [12, 14], [14, 16], [11, 23], [12, 24], [23, 24], [23, 25], [24, 26], [25, 27], [26, 28]];
  function draw(p, now) {
    const w = view.width, h = view.height;
    g.save(); g.translate(w, 0); g.scale(-1, 1); g.drawImage(video, 0, 0, w, h);
    if (p) {
      g.lineWidth = w / 45; g.lineCap = 'round'; g.strokeStyle = S.up ? '#ffd23c' : S.duck ? '#1e7bf0' : '#fff';
      for (const [a, b] of BONES) if ((p[a].visibility ?? 1) > .4 && (p[b].visibility ?? 1) > .4) { g.beginPath(); g.moveTo(p[a].x * w, p[a].y * h); g.lineTo(p[b].x * w, p[b].y * h); g.stroke(); }
      g.fillStyle = '#ef3e36'; for (const i of [0, 15, 16]) { g.beginPath(); g.arc(p[i].x * w, p[i].y * h, w / 32, 0, 7); g.fill(); }
    }
    g.restore();
  }
  function update(now) {
    if (!S.on || video.readyState < 2 || video.currentTime === lastT || now - lastRun < 45) return;
    lastT = video.currentTime; lastRun = now;
    const asp = video.videoWidth / video.videoHeight, H = Math.round(320 / asp);
    if (view.height !== H) { view.width = 320; view.height = H; }
    let p; try { p = lm.detectForVideo(video, now).landmarks[0]; } catch (e) { return; }
    if (p) read(p, asp, now); else { S.hand = null; S.up = false; }
    draw(p, now);
  }
  return { S, start, stop, update, calibrate, read, video };
})();
