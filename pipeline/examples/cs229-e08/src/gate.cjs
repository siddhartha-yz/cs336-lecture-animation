// S08 05:30–06:28: two appearances in the formula, one addition in the circuit.
const {
  W,
  Y,
  C,
  B,
  G,
  L,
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
  book,
  slot,
  formula,
  scope,
  disk,
  ring,
  node,
  path,
  curve,
  beam,
  tip,
  brace,
} = require('./pen.cjs');
async function init() {
  for (let [k, s, col] of [
    ['x1', 'x_1', C],
    ['x2', 'x_2', B],
    ['x3', 'x_3', G],
    ['x4', 'x_4', L],
    ['add', '+', K],
    ['mul', '\\times', K],
    ['plus', '+', Y],
    ['sum', T`\class{a}{x_1}\class{o}{+}\class{b}{x_2}`, { a: C, o: W, b: B }],
    ['gold', 'x_1+x_2', Y],
    ['high', T`\class{l}{(}\class{g}{x_1+x_2}\class{r}{)}\class{x}{x_3}`, { l: W, g: Y, r: W, x: G }],
    ['low', T`\class{g}{x_1+x_2}\class{o}{+}\class{x}{x_4}`, { g: Y, o: W, x: L }],
  ])
    await prep(k, s, col);
}
function port(p, a, boost = 0, r = 14) {
  // Only the mathematical junction gets a solid dot; input labels sit on bare paths.
  disk(...p, r * 0.83 + boost * 2, Y, a);
  ring(...p, r * 0.83 + boost * 2, W, 1.75, a);
}
function gate(p, col, r, s, a, hot) {
  scope(a, () => {
    disk(...p, r, K);
    disk(...p, r, col, 0.96);
    ring(...p, r, W, 2.7);
    tex(s, ...p, r * (1.21 + 0.2 * hot));
  });
}
function pipe(q, col, end, a, width = 4, flash = [], t = 0) {
  if (end <= 0 || a <= 0) return;
  curve(q, col, width * 1.43, a, end);

  for (let [s, d] of flash) beam(q, E(t, s, s + d), col, 1.24, a);
}
function draw(t) {
  const e = (a, b) => E(t, a, b),
    intro = 1 - e(0.42, 1.69),
    stage = e(17.45, 21.3),
    unfold = e(35.9, 38.93),
    split = e(56.69, 60.95) * (1 - e(70.57, 73.52));
  const zoom = 1 - stage,
    mac = 1 - e(4.45, 9.72),
    wide = stage * (1 - unfold);
  const lead = win(t, 46.12, 56.6, 1.47),
    shadow = 1 - 0.22 * lead;
  const hot = pulse(t, 14.9, 2.78) + pulse(t, 50.1, 2.97) + pulse(t, 72.5, 2.87);
  const rx = 196 + 120 * zoom + 411 * mac,
    cy = 450 + wide * 90;
  const gx = 490 + 309 * zoom + 314 * mac,
    hubx = 856 + 538 * zoom;
  const height = 179 + 51 * zoom;
  const r = 65 + 35 * zoom - 10 * split;
  const arc1 = E(t, 4.46, 8.58),
    arc2 = e(9.05, 11.64);
  const build = e(11.2, 13.65);
  const ypos = (d) => cy + split * d * 202;
  const baseX = 1663,
    upY = 247 + wide * 96,
    loY = 659;
  // Initially the complete structure is just visible; the active computation then pulls into focus.
  if (intro > 0) {
    scope(0.94 * intro, () => {
      const a = [860, 450];
      for (let d of [-1, 1]) {
        let q = path(a, [1240, 450 + d * 208]);
        curve(q, Y, 4, 0.86);
        curve(path([896, 450 + d * 355], [1240, 450 + d * 208]), d < 0 ? G : L, 3.7, 0.81);
        gate([1240, 450 + d * 208], d < 0 ? G : L, 57, d < 0 ? 'mul' : 'add', 1, 0);
        tex(d < 0 ? 'x3' : 'x4', 813, 450 + d * 355, 78);
        curve(path([1299, 450 + d * 208], [1410, 450 + d * 208]), d < 0 ? G : L, 5, 1);
        formula(d < 0 ? 'high' : 'low', 1647, 450 + d * 208, 77);
      }
      port(a, 1);
      tex('gold', 755, 362, 81);
    });
  }
  const startScale = e(0.61, 2.89),
    macX = mix(196, rx, startScale),
    macY = mix(267, cy - height, startScale) + mac * startScale * height;
  const anchor1 = [macX, macY],
    anchor2 = [rx, cy + height];
  if (t < 4.45) {
    scope(intro * 0.94, () => {
      const q = [495, 450];
      curve(path([196, 267], q), C, 4);
      curve(path([196, 629], q), B, 4);
      curve(path(q, [860, 450]), Y, 4);
      tex('x2', 102, 629, 78);
      gate(q, Y, 65, 'add', 1, 0);
    });
  }
  const ghost = win(t, 2.38, 12.86, 1.45);
  if (ghost > 0) {
    scope(ghost * 0.71, () => {
      let a = [gx, cy],
        b = [rx, cy + height];
      curve(path(anchor1, a), C, 3.5, 1 - arc1);
      curve(path(b, a), B, 3.5, 1 - arc2);
      curve(path(a, [hubx, cy]), Y, 3.5);
      port([hubx, cy], 1);
      gate(a, Y, r, 'add', 1 - e(11.05, 11.8), 0);
    });
  }
  // Representing two formula trees does not introduce a second circuit.
  for (let d of [1, -1]) {
    let replica = d === 1;
    if (replica && split < 0.001) continue;
    const copy = replica ? E(split, 0.41, 0.73) : 1;
    scope(copy, () => {
      let y = ypos(d),
        p = [gx, y],
        hub = [hubx, y],
        hh = mix(height, 85, split);
      let one = split > 0 ? [rx, y - hh] : anchor1,
        two = [rx, y + hh];
      if (replica) one[1] = Math.max(one[1], cy + 45);
      let qq = [path(one, p, 0.53), path(two, p, 0.53)],
        aa = shadow * (1 - 0.17 * split) * (replica ? E(split, 0.5, 0.82) : 1);
      let left1 = macX - 89,
        left2 = rx - 88;
      if (t >= 4.45 || split) {
        pipe(
          qq[0],
          C,
          arc1,
          aa,
          4.6,
          [
            [7.3, 1.68],
            [12.55, 1.85],
            [14.48, 1.56],
            [47.26, 1.87],
            [61.65 + d * 0.32, 1.66],
            [66.4 + d * 0.47, 1.55],
            [71.58, 1.9],
          ],
          t,
        );
        pipe(
          qq[1],
          B,
          arc2,
          aa,
          4.6,
          [
            [10.7, 1.7],
            [12.9, 1.49],
            [14.48, 1.56],
            [47.26, 1.87],
            [61.65 + d * 0.32, 1.66],
            [66.4 + d * 0.47, 1.55],
            [71.58, 1.9],
          ],
          t,
        );
      }
      let xx = mix(96, 132, zoom) + mac * 47;
      if (t < 4.45) xx = mix(78, 174, startScale);
      let colA = (1 - 0.14 * lead) * (replica ? E(split, 0.58, 0.78) : 1);

      tex(
        'x1',
        t < 4.45 ? macX - 94 - 45 * startScale + 28 * e(3.18, 4.45) : left1 - 22 * zoom,
        one[1],
        xx,
        colA,
      );

      tex('x2', left2 - 22 * zoom, two[1], xx, e(8.65, 9.88) * colA);
      const flash =
        pulse(t, 12.1, 2.14) +
        pulse(t, 15.35, 1.91) +
        pulse(t, 48.48, 2.98) +
        pulse(t, 62.4 + d * 0.3, 1.93) +
        pulse(t, 67 + d * 0.45, 2.1) +
        pulse(t, 72.63, 1.9);
      const trunk = path([gx + r - 1, y], hub);
      pipe(
        trunk,
        Y,
        e(14.69, 16.22),
        1,
        5.2,
        [
          [15.76, 1.48],
          [22.55, 1.26],
          [30.06, 1.22],
          [37.94, 1.43],
          [49.06, 1.4],
          [52.4, 1.08],
          [63.18 + d * 0.33, 1.2],
          [68.02 + d * 0.47, 1.47],
          [73.48, 0.93],
        ],
        t,
      );
      if (t >= 4.45) {
        gate(p, Y, r * mix(0.64, 1, build), 'add', build, flash);
      }
      if (t < 17.89) {
        const a = e(14.3, 15.87);
        for (let [point, id, delta] of [
          [one, 'sum:a', -73],
          [two, 'sum:b', 73],
        ]) {
          let v = arc(point, [gx, y], a, delta);
          if (a > 0 && a < 1)
            tex(id, ...v, mix(90, 42, a), Math.sin(Math.PI * a) ** 0.74 * (1 - E(a, 0.58, 0.82)));
        }
      }
      let sz = 84 + 43 * zoom - 14 * split;
      let lx = hubx - 90 - 80 * zoom - 49 * split,
        ly = y - 85 - 16 * zoom;
      let ap = e(15.73, 17.24),
        gold = e(17.46, 18.85);
      if (ap > 0) {
        let l = arc([gx + r + 45, y - 32], [lx, ly], ap, -42);

        formula('sum', ...l, sz * (0.62 + 0.38 * ap), ap * (1 - gold));
        tex('gold', ...l, sz * (0.62 + 0.38 * ap), ap * gold);
      }
      port(hub, e(15.7, 16.39), hot, 16);
      if (t > 46 && t < 56.6) {
        let focus = win(t, 46.35, 55.76, 1.16);
        brace(lx, ly - 54, 289, -41, Y, focus);
      }
    });
  }
  // The shared node splits off to the two actual classroom operations.
  for (let idx = 0; idx < 2; idx++) {
    let top = !idx,
      d = top ? -1 : 1,
      y = top ? upY : loY,
      q = [1228, y];
    let branched = e(top ? 21.42 : 36.39, top ? 24.67 : 39.06);
    let input = e(top ? 18.56 : 38.44, top ? 20.64 : 40.32);
    if (!input && !branched) continue;
    const col = top ? G : L,
      id = top ? 'x3' : 'x4',
      key = top ? 'high' : 'low',
      source = [866, top ? 94 + wide * 31 : 808],
      hub = [hubx, top ? ypos(-1) : ypos(1)];
    let gateP = top ? e(25.93, 27.45) : e(37.19, 38.88);
    const q1 = path(hub, q, 0.47),
      q2 = path(source, q, 0.47),
      gp = top ? pulse(t, 26, 2.37) + pulse(t, 30.58, 2.32) : pulse(t, 38, 1.64) + pulse(t, 41.05, 2.37);
    const out = path([q[0] + 63, y], [1394, y]);
    let a = 1 - 0.19 * lead;
    let op = top ? e(29.86, 31.91) : e(41.2, 43.13);
    const joined = top ? 1 : E(split, 0.41, 0.73);
    if (joined < 1) pipe(path([hubx, ypos(-1)], q, 0.47), Y, branched, 1 - joined, 4.6, [], t);
    pipe(
      q1,
      Y,
      branched,
      joined,
      4.6,
      [
        [top ? 23.2 : 38.37, 1.6],
        [top ? 29.4 : 40.19, 1.7],
        [50.39, 1.74],
        [53.39, 1.43],
        [64.29 + d * 0.27, 1.42],
        [69.1 + d * 0.46, 1.3],
        [74.33, 1.47],
      ],
      t,
    );
    pipe(
      q2,
      col,
      top ? e(21.84, 25.56) : e(39.02, 40.65),
      a,
      4.5,
      [
        [top ? 26.67 : 39.71, 1.27],
        [top ? 29.4 : 40.39, 1.68],
        [64.29 + d * 0.27, 1.42],
        [74.33, 1.47],
      ],
      t,
    );

    tex(id, source[0] - 80, source[1], 78, input * a);
    gate(q, col, 63 * (0.6 + 0.4 * gateP), top ? 'mul' : 'add', gateP * (1 - 0.27 * lead), gp);
    pipe(
      out,
      col,
      op,
      a,
      4.6,
      [
        [top ? 31.44 : 42.03, 1.2],
        [52, 1.03],
        [54.75, 1.32],
        [65.45 + d * 0.26, 1.3],
        [75.43, 0.81],
      ],
      t,
    );
    if (op > 0) {
      tip(out, col, 15, op * a, op);
      let fx = baseX - 16,
        fs = top ? 80 : 78;
      const parts = top ? ['g', 'x', 'l', 'r'] : ['g', 'x', 'o'];
      for (let part of parts) {
        let symbol = key + ':' + part,
          goal = slot(symbol, fx, y, fs);
        let delay = part === 'x' ? 0.61 : 0;
        let p = e((top ? 31.62 : 41.97) + delay, (top ? 34.02 : 44.49) + delay);
        let origin = part === 'g' ? [hubx - 74, ypos(d) - 85] : part === 'x' ? source : q;
        let xy = arc(origin, goal, p, part === 'g' ? (top ? -203 : -48) : d * 66);
        let alpha = p;
        if (part === 'l' || part === 'r' || part === 'o') {
          xy = goal;
          alpha = E(p, 0.93, 1);
        }
        if (part === 'x') {
          xy = arc(source, goal, p, d * 37);
          alpha = E(p, 0.04, 0.63);
        }
        let emph = part === 'g' ? 1 : 1 - 0.32 * lead;
        tex(symbol, ...xy, fs, alpha * emph);
      }
      let [xg, yg] = slot(key + ':g', fx, y, fs),
        mark = win(t, 46.55, 56.34, 1) + win(t, 61.23, 70.61, 1);
      brace(xg, yg + d * 58, book.get(key + ':g').w * fs + 15, 38 * d, Y, mark);
      if (mark > 0) {
        let end = [xg, yg + d * 110],
          s = [hubx - 83, ypos(d) - 145];
        let path1 = top
          ? [s, [s[0] + 133, s[1] - 161], [xg - 222, 36], end]
          : [[hubx, ypos(d) + 47], [hubx + 125, ypos(d) + 213], [xg - 244, 851], end];
        if (t > 61)
          path1 = top
            ? [[hubx - 232, ypos(d) - 115], [664, -22], [xg - 215, 20], end]
            : [[hubx - 133, ypos(d) + 54], [1016, ypos(d) + d * 177], [xg - 204, yg + d * 217], end];
        const ratio = t > 61 ? e(62.02, 64.26) : e(51.7, 53.77);
        scope(mark * 0.62, () => {
          c.setLineDash([7, 13]);
          curve(path1, Y, 2.47, 1, ratio);
          c.setLineDash([]);
        });
        if (ratio > 0.1) tip(path1, Y, 12, mark * 0.79, ratio);
      }
    }
  }
}
module.exports = { init, draw };
