// S08 52:56–55:00; CS229 Lecture Notes pp.106–107, (7.68) and (7.69).
const {
  W,
  Y,
  C,
  B,
  P,
  G,
  K,
  c,
  T,
  mix,
  E,
  win,
  pulse,
  arc,
  prep,
  tex,
  slot,
  formula,
  scope,
  stroke,
  disk,
  line,
  grad,
  node,
  path,
  bez,
  curve,
  beam,
  tip,
  brace,
} = require('./pen.cjs');
async function init() {
  for (const i of ['1', 'i', 'n'])
    for (const j of ['1', 'j', 'm']) {
      await prep('w' + i + j, 'W_{' + i + j + '}', W);
      await prep('p' + i + j, '\\class{v}{v_' + i + '}\\class{z}{z_' + j + '}', { v: W, z: W });
    }
  for (const [id, s, col] of [
    ['ink', 'W_{ij}', K],
    ['W', 'W', W],
    ['z', 'z', C],
    ['u', 'u', G],
    ['J', 'J', W],
    ['f', 'f', W],
    ['i', 'i', G],
    ['j', 'j', C],
    ['ij', 'W_{ij}', Y],
    ['A', 'z_1', W],
    ['B', 'z_j', W],
    ['C', 'z_m', W],
    ['D', 'u_1', W],
    ['E', 'u_i', W],
    ['F', 'u_n', W],
    ['v1', 'v_1', P],
    ['vi', 'v_i', P],
    ['vn', 'v_n', P],
    ['v', 'v', P],
    ['zt', 'z^\\top', C],
    ['vd', '\\vdots', W],
    ['cd', '\\cdots', W],
    ['dd', '\\ddots', W],
    ['mm', T`\class{w}{W}\class{z}{z}\class{p}{+b}`, { w: W, z: C, p: W }],
    [
      'der',
      T`\class{a}{\frac{\partial J}{\partial W_{ij}}}\class{e}{=}\class{b}{\frac{\partial J}{\partial u_i}}\class{d}{\,}\class{c}{z_j}`,
      { a: Y, e: W, b: P, c: C },
    ],
    ['prod', T`\class{v}{v_i}\class{z}{z_j}`, { v: K, z: K }],
    [
      'outer',
      T`\class{a}{\mathcal B[\mathrm{MM}, W](v)}\class{e}{=}\class{v}{v}\class{z}{z^\top}`,
      { a: W, e: W, v: P, z: C },
    ],
    [
      'elem',
      T`\class{a}{(\mathcal B[\mathrm{MM},W](v))_{ij}}\class{e}{=}\class{v}{v_i}\class{z}{z_j}`,
      { a: Y, e: W, v: P, z: C },
    ],
  ])
    await prep(id, s, col);
}
const cloud = [-1, -0.82, -0.68, -0.54, -0.4, -0.26, -0.12, 0, 0.12, 0.26, 0.4, 0.54, 0.68, 0.82, 1];
function draw(t) {
  const e = (a, b) => E(t, a, b),
    sel = e(15.8, 18.9),
    pin = e(26.25, 27.9),
    low = e(32.7, 35.1),
    end = e(58.35, 62.5),
    fade = 1 - e(57.7, 60.4),
    fold = e(64.1, 68.4),
    zoom = e(9.9, 13.6),
    pull = e(5.95, 7.55);
  const mx = 476 - 18 * zoom + low * 5 + end * 765,
    my = 471 - 121 * low + end * 158,
    dx = 137 - 18 * low + end * 76,
    dy = 133 - 25 * low + end * 28;
  const left = 1050 - 23 * zoom - 100 * pull + 50 * low,
    right = 1502 - 76 * pull + 287 * zoom - 72 * low;
  const gy = 457 - low * 118,
    ry = 302 - 96 * low,
    light = e(2.85, 4.9);
  const lightI = pulse(t, 22, 2.5) + pulse(t, 45.7, 2.6),
    lightJ = pulse(t, 24.18, 2.5) + pulse(t, 49.8, 3.1);
  const Z = (k) => [left, gy + ry * (k + (1 - Math.abs(k)) * 0.3 * zoom)];
  const U = (k) => [right, gy + ry * (k - (1 - Math.abs(k)) * 0.34 * zoom)];
  const wires = (a, b) => path(Z(a), U(b), 0.32);
  const mAt = (i, j) => [mx + dx * (j - 2), my + dy * (i - 2)];
  let w = dx * 2.48,
    h = dy * 2.46;
  const act = e(62, 64.4);
  const at = Z(0),
    bt = U(0),
    main = wires(0, 0);
  // The two columns use ellipses. The narrow strands are the omitted dependencies, never assigned values.
  scope(fade, () => {
    if (t < 11.8) {
      const q = e(0.35, 2.6),
        k = 1 - e(10, 11.75);
      scope(k, () => {
        const mq = path([left + 86, gy], [right - 95, gy]);
        formula('mm', (left + right) / 2, gy - 83, 60, q);
        for (let j of [-1, 1]) {
          let route = path([right + 62, gy + ry * j], [1697, gy]);
          curve(route, G, 2.6, pull * 0.8, pull);
          beam(route, e(6.6, 8.35), G);
        }
        curve(mq, W, 3, 0.8, q);
        tip(mq, W, 16, q, q);
        beam(mq, e(1.73, 3.21), C);
        tex('f', 1580, gy - 59, 56, 0.92 * pull);
        let jpath = path([right + 84, gy], [1697, gy]);
        curve(jpath, G, 3, pull, pull);
        tip(jpath, G, 16, pull, pull);
        beam(jpath, e(6.6, 8.35), G);
        node(1760, gy, 57, Y, e(7.2, 8.1), pulse(t, 7.2, 2.2));
        tex('J', 1760, gy, 65, e(7.4, 8.2));
      });
    }
    let web = e(10.2, 15.55);
    if (web > 0) {
      for (let i = 0; i < cloud.length; i++)
        for (let j = 0; j < cloud.length; j++) {
          let a = cloud[i],
            b = cloud[j],
            prime = i % 7 === 0 && j % 7 === 0;
          if (!prime && i % 7 && j % 7) continue;
          let delay = (i + j) * 0.063,
            paint = e(10.19 + delay, 12.98 + delay);
          let related = (j === 7 ? lightI : 0) + (i === 7 ? lightJ : 0);
          let opacity = (prime ? 0.9 : 0.37) * (1 - 0.61 * sel) + related * 0.5;
          let q = wires(a, b);
          curve(q, grad(left, 0, right, 0, C, G), prime ? 3.4 : 2.1, opacity, paint);
          if (prime) beam(q, e(12.5 + delay, 14.2 + delay), C, 0.87);
          if (related > 0) beam(q, j === 7 ? e(22, 23.65) : e(24.15, 25.98), j === 7 ? G : C, 0.75, related);
        }
      scope(sel, () => {
        curve(main, K, 13, 0.65);
        curve(main, Y, 7.2);
        for (let a of [16.15, 19.2, 27.28, 30.16, 35.5, 49.88, 55.12])
          beam(main, e(a, a + 1.85), a > 49 ? C : Y, 1.35);
        beam([...main].reverse(), e(43.6, 45.4), P, 1.5);
        let endp = 1 - 59 / (right - left);
        tip(main, Y, 15, 1, endp);
      });
    }
  });
  // Square brackets and the matrix entries, with rows and columns explicitly elided.
  for (let d of [-1, 1]) {
    let x = mx + w * d;
    c.beginPath();
    c.moveTo(x - 24 * d, my - h);
    c.lineTo(x, my - h);
    c.lineTo(x, my + h);
    c.lineTo(x - 24 * d, my + h);
    stroke(W, 4, 0.91);
  }
  const rowHi = win(t, 21.94, 24.65) + win(t, 28.63, 31.66) + win(t, 41.95, 49.82) + win(t, 65.1, 72.3),
    colHi = win(t, 24.15, 26.8) + win(t, 29.24, 32.35) + win(t, 50.3, 54.83) + win(t, 67.88, 72.4);
  const vcolor = t > 41 ? P : G;
  for (let i = 0; i < 5; i++)
    for (let j = 0; j < 5; j++) {
      const [x, y] = mAt(i, j),
        on = i === 2 && j === 2;
      const focus = Math.max(i === 2 ? rowHi : 0, j === 2 ? colHi : 0);
      const reveal = E(t, 0.09 * (i + j) - 0.68, 0.09 * (i + j) + 0.44);
      const box = (k, d) => (k % 2 === 0 ? d * 0.63 : d * 0.37);
      const dx1 = box(j, dx * 0.92),
        dy1 = box(i, dy * 0.915);
      const cx = mx + (x - mx) * 0.92,
        cy = my + (y - my) * 0.915;
      const read = 1 - 0.38 * sel + 0.33 * end,
        signal = pulse(t, 1 + i * 0.39 + j * 0.067, 1.18) + pulse(t, 10.58 + i * 0.25 + j * 0.085, 1.4);
      const shine = on ? sel : focus;
      scope(reveal * (1 - 0.83 * win(t, 58, 64.2, 1.46)), () => {
        const ink = grad(mx - 2.5 * dx, my, mx + dx * 2.5, my, B, G);
        for (let [color, a] of [
          [ink, 0.82 * read],
          [C, signal * 0.76],
          [on ? Y : i === 2 ? vcolor : C, shine],
        ]) {
          scope(a, () => {
            c.fillStyle = color;
            c.fillRect(cx - dx1, cy - dy1, dx1 * 2, dy1 * 2);
          });
        }
        c.strokeStyle = W;
        c.lineWidth = 1.55;
        c.strokeRect(cx - dx1, cy - dy1, dx1 * 2, dy1 * 2);
        if (i % 2 || j % 2) {
          tex(i % 2 && j % 2 ? 'dd' : i % 2 ? 'vd' : 'cd', cx, cy, 36 + 5 * end, 0.96);
          return;
        }
        let ij = '1in'[i / 2] + '1jm'[j / 2];
        let showW = (1 - e(56.54, 59.96)) * (on ? 1 - sel : 1);
        tex('w' + ij, cx, cy, 54 - low * 6, showW);
        if (!on && end > 0) formula('p' + ij, cx, cy, 55, e(69.24 + (i + j) * 0.35, 70.32 + (i + j) * 0.35));
        if (on) {
          tex('ink', x, y, 56 - 7 * low, sel * (1 - e(56.54, 59.96)));

          formula('prod', x, y, 62, e(68.4, 70.13));
        }
      });
    }
  tex('W', mx, my - h - 66, 70, (1 - low) * (1 - end));
  if (sel > 0) {
    tex('i', mx - w - 47, my, 54, sel * fade);
    tex('j', mx, my - h - 38, 52, e(34.6, 35.4) * fade);

    let a = sel * (1 - e(32.52, 33.19));
    tex('j', mx, my + h + 44, 55, a);
  }
  // Carry the selected entry to its own edge.
  let midway = bez(main, 0.52);
  if (t >= 15.8 && t < 33) {
    let k = e(16.3, 18.55);
    const q = [[mx, my], [mx + 144, my - 168], [midway[0] - 215, midway[1] - 135], midway];
    let a = win(t, 16.28, 19.54, 0.55);
    curve(q, Y, 2.5, a * 0.52, k);
    beam(q, k, Y, 1.45);
  }
  if (t <= 60.5) {
    let p = E(pin, 0.35, 0.82) * (1 - e(32.93, 34.3));
    let title = [midway[0] - 18, midway[1] - 92];
    let loc = arc([mx, my], title, pin, -82);

    tex('ij', ...loc, mix(49, 84, pin), p);
  }
  // Nodes are not replaced when the scene changes. Their labels become the factors.
  for (let sign of [0, 1]) {
    let pt = sign ? U : Z,
      col = sign ? G : C;
    let a = (sign ? light : 1) * fade;
    for (let k of cloud)
      if (k !== 0 && Math.abs(k) !== 1) {
        let [x, y] = pt(k);
        disk(x, y, 3, col, a * (0.74 + 0.22 * (1 - sel)));
      }
    for (let i = 0; i < 3; i++) {
      let [x, y] = pt(i - 1),
        hot = i === 1 ? sel : 0,
        r = 43 - 5 * low + hot * 13;
      let quiet = i === 1 ? 1 : 1 - 0.19 * sel;
      let ping = i === 1 ? (sign ? lightI : lightJ) : 0;
      node(x, y, r, col, a * quiet, 0.61 * hot + ping * 0.39);
      tex((sign ? 'DEF' : 'ABC')[i], x, y, 48 + hot * 15 - low * 5, a * quiet);
    }
  }
  // The local derivative is set in one TeX box; each term flies to its measured position.
  if (t > 32.6 && t < 60.2) {
    const s = 87,
      base = [962, 746],
      show = e(32.82, 35.78),
      alpha = 1 - e(57.89, 59.97);
    let first = slot('der:a', ...base, s),
      eq = slot('der:e', ...base, s),
      rhs = slot('der:b', ...base, s),
      z = slot('der:c', ...base, s);
    const origin = [midway[0] - 18, midway[1] - 92];
    let pos = bez([origin, [1335, 794], [1260, 740], first], show);

    tex('der:a', ...pos, 42 + 45 * show, show * alpha);
    tex('der:e', ...eq, s, e(37.12, 38.03) * alpha);
    if (t > 37.6 && t < 41.9) {
      let q = [
        [midway[0], midway[1] + 26],
        [midway[0] + 33, 568],
        [1111, 543],
        [eq[0] + 105, eq[1] - 15],
      ];
      let p = e(37.65, 40.61),
        a = win(t, 37.65, 41.75, 0.58);
      curve(q, Y, 2.4, a * 0.65, p);
      beam(q, p, Y);
      tip(q, Y, 12, a, p);
    }
    let pa = e(42.25, 45.6),
      pb = e(50.17, 53.35);
    let aq = [[bt[0] - 42, bt[1] + 109], [bt[0] - 224, bt[1] + 113], [1390, 735], rhs];
    let bq = [[at[0] + 63, at[1] + 52], [at[0] + 168, 550], [1281, 485], z];
    for (let [id, q, k, clr, n] of [
      ['der:b', aq, pa, P, 0],
      ['der:c', bq, pb, C, 1],
    ]) {
      let a = (n ? e(49.82, 50.55) : e(41.72, 42.79)) * alpha;
      const cur = bez(q, k);
      curve(q, clr, 2.5, a * (1 - k) * 0.65, k);

      tex(id, ...cur, mix(55, s, k), a);
    }
    let rise = win(t, 55.14, 58.41, 0.6);
    brace((rhs[0] + z[0]) / 2, 849, 292, 27, Y, rise);
  }
  // The column derivative and the transposed input generate the full outer product.
  if (t > 57.6) {
    let move = e(58.5, 62.6),
      x0 = mx - w - 113,
      top = my - h - 87;
    for (let i = 0; i < 3; i++) {
      let a = E(t, 58.95 + i * 0.2, 59.92 + i * 0.2);
      let zv = arc(
        Z(i - 1),
        [mx + (i - 1) * 1.84 * dx, top],
        E(t, 59.45 + i * 0.14, 63.56 + i * 0.35),
        -26,
        85,
      );
      let vv = arc(U(i - 1), [x0, my + (i - 1) * 1.83 * dy], move, 88, -45);
      tex('ABC'[i], ...zv, 64, a);
      tex(['v1', 'vi', 'vn'][i], ...vv, 62, a);
    }
    for (let k of [-1, 1]) {
      tex('vd', x0, my + k * dy, 41, act * 0.74);
      tex('cd', mx + k * dx, top, 41, fold * 0.74);
    }
    let paint = win(t, 64.18, 71.64, 1.18);
    let hor = path([x0 + 48, my], [mx + w - 10, my]);
    let ver = path([mx, top + 46], [mx, my + h - 8]);
    curve(hor, P, 3, paint * 0.55 * (1 - e(68.4, 69.1)), e(64.25, 67.87));
    beam(hor, e(64.25, 67.87), P, 1.1);
    curve(ver, C, 3, paint * 0.56 * (1 - e(68.4, 69.1)), e(66.05, 70.43));
    beam(ver, e(66.05, 70.43), C, 1.1);
    for (let j = 0; j < 3; j++)
      for (let i = 0; i < 3; i++) {
        if (i === 1 && j === 1) continue;
        let q = [mx + (j - 1) * dx * 1.84, my + (i - 1) * dy * 1.83],
          a = 68.23 + (i + j) * 0.7;
        beam(path([x0 + 47, q[1]], q), e(a, a + 1.18), P, 0.84);
        beam(path([q[0], top + 42], q), e(a, a + 1.18), C, 0.84);
      }
    formula('elem', 338, 352, 41, e(61.25, 63.06));
    let center = 338,
      sz = 51,
      q = e(63.9, 65.3);
    for (let [key, a] of [
      ['a', q],
      ['e', q],
      ['v', e(65.53, 66.98)],
      ['z', e(69.58, 71.04)],
    ]) {
      let id = 'outer:' + key,
        p = slot(id, center, 561, sz);
      if (key === 'z') p = arc([mx, top], p, a, -62);
      if (key === 'v') p = arc([x0, my], p, a, 77);
      tex(id, ...p, sz, a);
    }
    if (t > 62.5) {
      let a = e(62.51, 63.75);
      line(338, 423, 338, 476, W, 3, a);
      tip(path([338, 423], [338, 476]), W, 13, a);
    }
  }
}
module.exports = { init, draw };
