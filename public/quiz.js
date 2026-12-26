// Soal matematika SD. Quiz.make(kelas 1-6, tingkat 0-1) menghasilkan { text, options, correct, why }.
const Quiz = (() => {
  const r = (a, b) => a + Math.floor(Math.random() * (b - a + 1)), pick = a => a[r(0, a.length - 1)];
  const gcd = (a, b) => b ? gcd(b, a % b) : a;
  const num = v => (v < 0 ? '−' : '') + String(Math.abs(Math.round(v * 100) / 100)).replace('.', ',');
  const frac = (a, b) => { const g = gcd(a, b); return b / g === 1 ? '' + a / g : a / g + '/' + b / g; };
  const Q = (text, v, wrong, why, show = num) => ({ text, v, wrong, why, show });
  // pengecoh umum untuk bilangan bulat: salah hitung satu, dua, atau sepuluh
  const near = v => [v + 1, v - 1, v + 2, v - 2, v + 10, v - 10];

  const add = (lo, hi) => { const a = r(lo, hi), b = r(lo, hi); return Q(`${a} + ${b}`, a + b, near(a + b), `${a} + ${b} = ${a + b}`); };
  const sub = (lo, hi) => { let a = r(lo, hi), b = r(lo, hi); if (a < b) [a, b] = [b, a]; return Q(`${a} − ${b}`, a - b, near(a - b), `${a} − ${b} = ${a - b}, karena ${a - b} + ${b} = ${a}`); };
  const mul = (a, b) => Q(`${a} × ${b}`, a * b, [a * (b + 1), a * (b - 1), (a + 1) * b, a * b + 2, a * b + 10], `${a} × ${b} = ${a * b}`);
  const div = (a, b) => Q(`${a * b} : ${b}`, a, [a + 1, a - 1, a + 2, b], `${a * b} : ${b} = ${a}, karena ${a} × ${b} = ${a * b}`);

  const GRADE = {
    1: t => [
      () => { const m = 5 + Math.round(t * 5); return add(1, m); },
      () => sub(1, 9 + Math.round(t * 9)),
      () => { const a = r(1, 12 + Math.round(t * 20)); return Q(`${a}, ${a + 1}, ${a + 2}, …\nAngka berikutnya?`, a + 3, [a + 4, a + 2, a + 5], `Setiap angka bertambah 1, jadi setelah ${a + 2} adalah ${a + 3}`); },
      () => { const a = r(3, 9), b = r(1, a - 1); return Q(`Ada ${a} tank, ${b} pergi.\nSisa berapa tank?`, a - b, [a + b, a - b + 1, a - b - 1, a - b + 2], `${a} − ${b} = ${a - b}`); }],
    2: t => [
      () => add(10, 30 + Math.round(t * 19)), () => sub(10, 50 + Math.round(t * 49)),
      () => mul(pick([2, 3, 4, 5, 10]), r(2, 6 + Math.round(t * 4))),
      () => { const s = pick([2, 5, 10]), a = r(1, 8) * s; return Q(`${a}, ${a + s}, ${a + 2 * s}, …\nAngka berikutnya?`, a + 3 * s, [a + 3 * s + 1, a + 4 * s, a + 3 * s - 1], `Setiap angka bertambah ${s}: ${a + 2 * s} + ${s} = ${a + 3 * s}`); },
      () => { const a = r(2, 5), b = r(3, 9); return Q(`${a} jip, tiap jip berisi ${b} prajurit.\nBerapa semua prajurit?`, a * b, [a + b, a * b + a, a * b - b, a * b + 1], `${a} × ${b} = ${a * b}`); }],
    3: t => [
      () => add(100, 250 + Math.round(t * 249)), () => sub(100, 400 + Math.round(t * 599)),
      () => mul(r(3, 9), r(3, 10)), () => div(r(2, 10), r(2, 9)),
      () => { const s = r(3, 6 + Math.round(t * 9)); return Q(`Persegi dengan sisi ${s} cm.\nBerapa cm kelilingnya?`, 4 * s, [s * s, 2 * s, 3 * s, 4 * s + 4], `Keliling persegi = 4 × sisi = 4 × ${s} = ${4 * s} cm`); },
      () => { const b = r(2, 5), c = r(3, 9); return Q(`${b * c} peluru dibagi rata\nke ${b} prajurit. Dapat berapa?`, c, [c + 1, c - 1, b * c - b, c + 2], `${b * c} : ${b} = ${c}`); }],
    4: t => [
      () => mul(r(12, 25 + Math.round(t * 60)), r(3, 9)), () => div(r(11, 20 + Math.round(t * 25)), r(3, 9)),
      () => { const a = r(5, 30), b = r(2, 9), c = r(2, 9); return Q(`${a} + ${b} × ${c}`, a + b * c, [(a + b) * c, a + b + c, a + b * c + b, a + b * c - c], `Kalikan dulu: ${b} × ${c} = ${b * c}, lalu ${a} + ${b * c} = ${a + b * c}`); },
      () => { const d = r(5, 12), a = r(1, d - 3), b = r(1, d - a - 1); return Q(`${a}/${d} + ${b}/${d}`, (a + b) / d, [(a + b) / (2 * d), (a + b + 1) / d, Math.abs(a - b) / d, a * b / d], `Penyebut sama, jumlahkan pembilang: ${a} + ${b} = ${a + b}, jadi ${a + b}/${d}`, v => { for (let q = 1; q <= 2 * d; q++) { const p = v * q; if (Math.abs(p - Math.round(p)) < 1e-9) return q === 1 ? '' + Math.round(p) : Math.round(p) + '/' + q; } }); },
      () => { const p = r(5, 15), l = r(2, p - 1); return Q(`Persegi panjang ${p} cm × ${l} cm.\nBerapa cm² luasnya?`, p * l, [2 * (p + l), p + l, p * l + p, p * l - l], `Luas = panjang × lebar = ${p} × ${l} = ${p * l} cm²`); }],
    5: t => [
      () => { const [b, d] = pick([[2, 3], [2, 4], [3, 4], [2, 5], [3, 6], [4, 5]]), a = r(1, b - 1), c = r(1, d - 1), k = b * d / gcd(b, d), n = a * k / b + c * k / d;
        return Q(`${a}/${b} + ${c}/${d}`, [n, k], [[a + c, b + d], [n + 1, k], [n - 1, k], [a + c, k], [n + 2, k]], `Samakan penyebut: ${a * k / b}/${k} + ${c * k / d}/${k} = ${n}/${k}` + (frac(n, k) === n + '/' + k ? '' : ` = ${frac(n, k)}`), v => frac(v[0], v[1])); },
      () => { const a = r(1, 5 + Math.round(t * 4)) + r(1, 9) / 10, b = r(1, 5) + r(1, 9) / 10, v = Math.round((a + b) * 10) / 10; return Q(`${num(a)} + ${num(b)}`, v, [v + 1, v - 1, v + .1, v - .1], `${num(a)} + ${num(b)} = ${num(v)}`); },
      () => { const p = pick([10, 20, 25, 50]), n = r(2, 10 + Math.round(t * 10)) * 20; return Q(`${p}% dari ${n}`, n * p / 100, [n * p / 100 + 10, n * p / 50, n * p / 200, n - p, n * p / 100 + 5], `${p}/100 × ${n} = ${n * p / 100}`); },
      () => { const s = r(2, 5 + Math.round(t * 5)); return Q(`Kubus dengan rusuk ${s} cm.\nBerapa cm³ volumenya?`, s ** 3, [6 * s * s, s * s, 12 * s, s ** 3 + s], `Volume = ${s} × ${s} × ${s} = ${s ** 3} cm³`); },
      () => { const v = pick([40, 50, 60, 80]), h = r(2, 5); return Q(`Truk melaju ${v} km per jam\nselama ${h} jam. Berapa km?`, v * h, [v + h, v * (h + 1), v * (h - 1), v * h + 10], `Jarak = ${v} × ${h} = ${v * h} km`); }],
    6: t => [
      () => { const a = r(3, 12 + Math.round(t * 13)), b = r(a + 1, a + 15); return Q(`${a} − ${b}`, a - b, [b - a, -(a + b), a - b + 1, a - b - 1], `${a} dikurangi ${b} melewati nol, hasilnya ${num(a - b)}`); },
      () => { const a = r(2, 15), b = r(2, 15); return Q(`−${a} + ${b}`, b - a, [a - b, a + b, -(a + b), b - a + 1, b - a - 1], `Mulai dari −${a}, maju ${b} langkah: ${num(b - a)}`); },
      () => { const n = 4, m = r(6, 9), d = r(1, 3), e = r(1, 3), a = [m - d, m + d, m - e, m + e]; return Q(`Rata-rata dari\n${a.join(', ')}`, m, [m + 1, m - 1, m + 2, m * n], `Jumlahnya ${m * n}, dibagi ${n} = ${m}`); },
      () => { const a = r(1, 4), b = a + r(1, 3), k = r(3, 6 + Math.round(t * 6)); return Q(`Tank : jip = ${a} : ${b}.\nJumlah tank ${a * k}. Berapa jip?`, b * k, [b + a * k, a * k + b - a, (a + b) * k, b * k + b, b * k - 1], `${a * k} : ${a} = ${k}, lalu ${b} × ${k} = ${b * k}`); },
      () => { const h = r(2, 20) * 10, p = pick([10, 20, 25, 30, 50]), v = h * (100 - p) / 100; return Q(`Harga ${h} koin, diskon ${p}%.\nBayar berapa koin?`, v, [h * p / 100, h - p, v + 10, v - 5], `Diskon ${num(h * p / 100)} koin, jadi ${h} − ${num(h * p / 100)} = ${num(v)}`); },
      () => { const a = r(2, 9), b = r(2, 9), c = r(2, 6); return Q(`(${a} + ${b}) × ${c}`, (a + b) * c, [a + b * c, a * c + b, (a + b) * c + c, a + b + c], `Kerjakan kurung dulu: ${a + b} × ${c} = ${(a + b) * c}`); }]
  };
  const shuffle = a => { for (let i = a.length; i-- > 1;) { const j = r(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const val = v => Array.isArray(v) ? v[0] / v[1] : v;

  function make(grade, t) {
    for (;;) {
      const q = pick(GRADE[grade](t))(), seen = [val(q.v)], opts = [q.v];
      for (const w of shuffle(q.wrong)) { const x = val(w); if (opts.length < 3 && (x >= 0 || grade === 6) && !seen.some(s => Math.abs(s - x) < 1e-9) && q.show(w)) { seen.push(x); opts.push(w); } }
      if (opts.length < 3) continue;
      const right = q.show(q.v), options = shuffle(opts.map(q.show));
      return { text: q.text, options, correct: options.indexOf(right), why: q.why };
    }
  }
  // satu set soal tanpa pengulangan
  function set(n, grade, t) { const out = []; while (out.length < n) { const q = make(grade, t); if (!out.some(o => o.text === q.text)) out.push(q); } return out; }
  return { make, set };
})();
