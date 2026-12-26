// Model 3D: tiap model digabung menjadi satu geometri dengan warna per titik.
const Models = (() => {
  const T = THREE, BLUE = { a: 0x1e7bf0, b: 0x1557b0, c: 0x8fd0ff }, RED = { a: 0xef3e36, b: 0xa81f22, c: 0xffb09a };
  const SKIN = 0xffc99a, DARK = 0x26343c, STEEL = 0x8da0aa, SUN = 0xffd23c;

  function build(parts) {
    const P = [], N = [], C = [], col = new T.Color(), m = new T.Matrix4();
    for (const [geo, color, x, y, z, rx = 0, ry = 0, rz = 0] of parts) {
      const g = geo.index ? geo.toNonIndexed() : geo.clone();
      m.makeRotationFromEuler(new T.Euler(rx, ry, rz)).setPosition(x, y, z);
      g.applyMatrix4(m);
      P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array);
      col.set(color);
      for (let i = 0; i < g.attributes.position.count; i++) C.push(col.r, col.g, col.b);
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(N, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(C, 3));
    return g;
  }
  const box = (w, h, d) => new T.BoxGeometry(w, h, d);
  const cyl = (r, h, r2 = r, s = 10) => new T.CylinderGeometry(r2, r, h, s);
  const sph = (r, half) => new T.SphereGeometry(r, 10, 7, 0, 6.3, 0, half ? 1.7 : 3.15);
  const F = Math.PI / 2; // silinder menghadap ke depan

  function man(c, heavy) {
    const p = [
      [box(.17, .34, .2), DARK, -.12, .17, 0], [box(.17, .34, .2), DARK, .12, .17, 0],
      [cyl(.27, .46, .22), c.a, 0, .55, 0], [box(.34, .3, .16), c.b, 0, .6, .24],
      [sph(.21), SKIN, 0, .94, 0], [sph(.26, 1), c.a, 0, .98, 0], [cyl(.3, .05, .3), c.b, 0, .97, -.03],
      [box(.13, .36, .15), c.a, -.29, .58, -.08, .6], [box(.13, .36, .15), c.a, .29, .58, -.08, .6]];
    if (heavy) p.push([cyl(.13, 1.15), DARK, .3, .86, -.15, F], [cyl(.18, .2, .12), SUN, .3, .86, -.75, F]);
    else p.push([box(.09, .13, .6), DARK, .16, .56, -.36]);
    return build(p);
  }
  const wheels = (w, zs, r) => zs.flatMap(z => [-w, w].flatMap(x => [[cyl(r, .24), DARK, x, r, z, 0, 0, F], [cyl(r * .5, .27), STEEL, x, r, z, 0, 0, F]]));
  const tracks = (w, len, h, tw) => [-w, w].flatMap(x => [[box(tw, h * .62, len), DARK, x, h / 2, 0], [box(tw, h, len * .74), DARK, x, h / 2, 0],
    ...[-.3, 0, .3].map(k => [cyl(h * .3, tw + .06), STEEL, x, h / 2, k * len, 0, 0, F])]);

  const jeep = c => build([...wheels(.55, [-.6, .6], .28), [box(1.05, .35, 1.9), c.a, 0, .5, 0], [box(1, .2, .7), c.b, 0, .72, -.55], [box(.95, .34, .06), c.c, 0, .92, -.2, -.3],
    [box(.9, .3, .1), c.b, 0, .8, .9], [cyl(.08, .5), STEEL, 0, .95, .4], [cyl(.07, .9), DARK, 0, 1.22, 0, F], [box(.3, .22, .4), c.b, 0, 1.2, .4]]);
  const tank = c => build([...tracks(.62, 2, .5, .34), [box(1.05, .4, 1.8), c.a, 0, .55, 0], [cyl(.52, .4, .42), c.b, 0, .92, .1], [cyl(.25, .1), c.a, 0, 1.15, .2],
    [cyl(.11, 1.3), c.a, 0, .95, -.85, F], [cyl(.16, .24), DARK, 0, .95, -1.45, F]]);
  const heavy = c => build([...tracks(.8, 2.5, .62, .42), [box(1.35, .5, 2.3), c.a, 0, .7, 0], [box(1.5, .1, 2.4), c.b, 0, .93, 0], [cyl(.72, .52, .56), c.b, 0, 1.2, .15], [cyl(.3, .14), SUN, 0, 1.5, .3],
    ...[-.24, .24].flatMap(x => [[cyl(.13, 1.6), c.a, x, 1.2, -1, F], [cyl(.18, .28), DARK, x, 1.2, -1.75, F]])]);
  const rocket = c => build([...wheels(.68, [-.95, .1, .85], .34), [box(1.25, .3, 2.6), DARK, 0, .55, 0], [box(1.2, .75, .7), c.a, 0, 1, -.95], [box(1, .3, .05), c.c, 0, 1.15, -1.32],
    [box(1.35, .75, 1.6), c.b, 0, 1.35, .4, .35], ...[-.4, 0, .4].flatMap(x => [.12, -.22].flatMap(y => [[cyl(.14, .3), 0xffffff, x, 1.62 + y, -.42, F + .35], [cyl(.14, .28, .01), RED.a, x, 1.7 + y, -.66, F + .35 + Math.PI]]))]);
  const mecha = c => build([...[-.45, .45].flatMap(x => [[box(.46, .22, .8), DARK, x, .11, -.06], [box(.3, .6, .34), STEEL, x, .5, 0], [box(.42, .5, .46), c.a, x, 1, 0]]),
    [box(1.1, .28, .5), DARK, 0, 1.3, 0], [box(1.35, .85, .85), c.a, 0, 1.8, 0], [box(.8, .5, .3), c.b, 0, 1.85, .5], [box(.5, .36, .5), c.b, 0, 2.4, 0], [box(.4, .1, .06), SUN, 0, 2.42, -.26],
    ...[-.95, .95].flatMap(x => [[sph(.34), SUN, x, 2.1, 0], [box(.36, .5, .4), c.b, x, 1.65, -.1], [cyl(.2, 1.1), DARK, x, 1.45, -.6, F], [cyl(.25, .2), SUN, x, 1.45, -1.05, F]])]);
  const plane = build([[cyl(.24, 2.4, .1), 0xffffff, 0, 0, 0, -F], [box(3.2, .08, .7), BLUE.a, 0, 0, .1], [box(1.1, .07, .4), BLUE.a, 0, .05, 1], [box(.07, .6, .45), SUN, 0, .3, 1], [sph(.2), DARK, 0, .16, -.45]]);
  const palm = build([[cyl(.16, 1.5, .13, 7), 0xa8713d, 0, .75, 0, 0, 0, -.1], [cyl(.13, 1.4, .1, 7), 0xb98048, .17, 2.1, 0, 0, 0, -.16],
    ...[0, 1, 2, 3, 4, 5, 6].map(i => { const a = i * .9; return [box(1.7, .06, .4), i % 2 ? 0x2fa84f : 0x55c251, .28 + Math.cos(a) * .75, 2.68, -Math.sin(a) * .75, 0, a, -.38]; }), [sph(.14), 0x7a4a22, .2, 2.62, .2], [sph(.14), 0x7a4a22, .42, 2.6, .1]]);
  const islet = build([[cyl(2.6, .7, 1.9, 12), 0xffe3a3, 0, 0, 0], [cyl(1.4, .3, 1, 10), 0x6fcf5a, .2, .45, 0]]);
  const ship = build([[box(1.5, .7, 4.6), 0x5e7380, 0, .3, 0], [cyl(.75, 1.4, .02, 4), 0x5e7380, 0, .3, -2.9, -F, 0, 0], [box(1.1, .7, 1.7), 0xe8eef0, 0, 1, .5], [box(.8, .5, .8), 0xe8eef0, 0, 1.6, .6], [cyl(.22, .8), RED.a, 0, 2, .9], [cyl(.4, .3), STEEL, 0, .8, -1.4], [cyl(.07, 1.1), DARK, 0, .9, -2, F]]);
  const barrel = build([[cyl(.75, 1.7, .75, 14), 0xe8862a, 0, .85, 0], [cyl(.8, .14, .8, 14), DARK, 0, .3, 0], [cyl(.8, .14, .8, 14), DARK, 0, 1.4, 0], [cyl(.55, .1, .55, 14), SUN, 0, 1.72, 0]]);
  const crate = (a, b) => build([[box(1.7, 1.5, 1.5), a, 0, .75, 0], [box(1.84, .3, 1.64), a, 0, 1.55, 0], [box(.3, 1.52, 1.54), b, 0, .75, 0], [box(.32, .32, 1.68), b, 0, 1.56, 0], [box(1.88, .14, 1.68), b, 0, .08, 0],
    [box(.62, .2, .3), b, -.32, 1.84, 0, 0, 0, .5], [box(.62, .2, .3), b, .32, 1.84, 0, 0, 0, -.5], [sph(.17), b, 0, 1.78, 0]]);
  const gift = crate(0xe0307f, SUN), giftGold = crate(0xffc21f, 0xe0307f);
  const saw = build([[cyl(.34, 3.4), 0x8b2a2a, 0, 0, 0, 0, 0, F], ...Array.from({ length: 28 }, (_, i) => { const a = (i % 4) * F + (i >> 2) * .4; return [cyl(.11, .4, .01, 5), 0xe6edf0, -1.5 + (i >> 2) * .5, Math.cos(a) * .48, Math.sin(a) * .48, a, 0, 0]; })]);
  const units = [null, c => man(c), c => man(c, 1), jeep, tank, heavy, rocket, mecha];
  const names = ['', 'Prajurit', 'Bazoka', 'Jip tempur', 'Tank', 'Tank ganda', 'Peluncur roket', 'Mecha'];
  const cache = {};
  const unit = (lv, enemy) => cache[lv + '|' + !!enemy] ||= units[lv](enemy ? RED : BLUE);
  return { unit, names, plane, palm, islet, ship, barrel, gift, giftGold, saw, max: 7 };
})();
