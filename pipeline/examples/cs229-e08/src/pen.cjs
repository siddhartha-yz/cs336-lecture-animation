const { createCanvas, loadImage, render } = require('./base.cjs');
const { PALETTE } = require('./theme/palette.ts');
const { white: W, gold: Y, lightCyan: C, cyan: B, pink: P, green: G, purple: L, bg: K } = PALETTE;
const cv = createCanvas(1920, 1080),
  c = cv.getContext('2d'),
  tau = 2 * Math.PI,
  T = String.raw;
const clamp = (x) => Math.min(1, Math.max(0, x)),
  mix = (a, b, p) => a + (b - a) * p,
  E = (t, a, b) => {
    let p = clamp((t - a) / (b - a));
    return p * p * p * (10 - 15 * p + 6 * p * p);
  },
  win = (t, a, b, d = 0.6) => E(t, a, a + d) * (1 - E(t, b - d, b)),
  pulse = (t, a, d) => Math.sin(Math.PI * clamp((t - a) / d)) ** 2;
const arc = (a, b, p, dy = 0, dx = 0) => [
  mix(a[0], b[0], p) + 4 * p * (1 - p) * dx,
  mix(a[1], b[1], p) + 4 * p * (1 - p) * dy,
];
const book = new Map();
async function prep(label, s, colors) {
  let svg = render(s).replace('stroke-width="0"', 'stroke-width="15"');
  if (svg.includes('merror')) throw Error(s);
  let [, , w, h] = svg
    .match(/viewBox="(.*?)"/)[1]
    .split(' ')
    .map(Number);
  const multi = typeof colors === 'object';
  for (let [name, col] of Object.entries(multi ? colors : { a: colors })) {
    let key = multi ? label + ':' + name : label;
    const k = (4 * 104) / 1000,
      iw = Math.ceil(w * k),
      ih = Math.ceil(h * k);
    let text = svg
      .replace(/currentColor/g, col)
      .replace(/width="[^"]*"/, 'width="' + iw + '"')
      .replace(/height="[^"]*"/, 'height="' + ih + '"');
    if (multi) text = text.replace(/class=" (\w+)"/g, (a, g) => (g === name ? '' : 'opacity="0"'));
    let img = await loadImage(Buffer.from(text)),
      tmp = createCanvas(iw, ih),
      cc = tmp.getContext('2d');
    cc.drawImage(img, 0, 0);
    let data = tmp.data(),
      x0 = iw,
      x1 = 0,
      y0 = ih,
      y1 = 0;
    for (let y = 0; y < ih; y++)
      for (let x = 0; x < iw; x++)
        if (data[(y * iw + x) * 4 + 3] > 5) {
          x0 = Math.min(x0, x);
          x1 = Math.max(x, x1);
          y0 = Math.min(y0, y);
          y1 = Math.max(y, y1);
        }
    if (x0 >= x1) throw Error(key + ' missing');
    const ww = x1 - x0 + 1,
      hh = y1 - y0 + 1;
    let plane = createCanvas(ww + 8, hh + 8);
    plane.getContext('2d').drawImage(tmp, 4 - x0, 4 - y0);
    book.set(key, {
      plane,
      col,
      w: (ww + 8) / 416,
      h: (hh + 8) / 416,
      ox: (x1 + x0 + 1 - iw) / 2 / 416,
      oy: (y1 + y0 + 1 - ih) / 2 / 416,
    });
  }
}
function slot(id, x, y, sz) {
  let a = book.get(id);
  return [x + a.ox * sz, y + a.oy * sz];
}
function tex(id, x, y, sz, a = 1, rot = 0) {
  if (a < 0.001) return;
  const m = book.get(id);
  if (!m) throw Error(id);
  const w = m.w * sz,
    h = m.h * sz;
  if (a > 0.15 && (x - w / 2 < 47 || x + w / 2 > 1873 || y - h / 2 < 0 || y + h / 2 >= 890))
    throw Error([id, x, y, w, h]);
  c.save();
  c.globalAlpha *= clamp(a);
  c.translate(x, y);
  if (rot) c.rotate(rot);
  c.drawImage(m.plane, -w / 2, -h / 2, w, h);
  c.restore();
}
function formula(label, x, y, sz, a = 1) {
  for (let key of book.keys()) if (key.startsWith(label + ':')) tex(key, ...slot(key, x, y, sz), sz, a);
}
function start() {
  c.globalAlpha = 1;
  c.fillStyle = K;
  c.fillRect(0, 0, 1920, 1080);
  c.imageSmoothingQuality = 'high';
  c.lineCap = c.lineJoin = 'round';
}
function scope(a, fn) {
  if (a < 0.001) return;
  c.save();
  c.globalAlpha *= clamp(a);
  fn();
  c.restore();
}
function stroke(col, w, a = 1) {
  scope(a, () => {
    c.strokeStyle = col;
    c.lineWidth = w;
    c.stroke();
  });
}
function disk(x, y, r, col, a = 1) {
  scope(a, () => {
    c.beginPath();
    c.arc(x, y, r, 0, tau);
    c.fillStyle = col;
    c.fill();
  });
}
function line(x, y, u, v, col, w = 3, a = 1) {
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(u, v);
  stroke(col, w, a);
}
function grad(x, y, u, v, from, to) {
  let g = c.createLinearGradient(x, y, u, v);
  g.addColorStop(0, from);
  g.addColorStop(1, to);
  return g;
}
function ring(x, y, r, col, w = 3, a = 1, p = 1, ang = -Math.PI / 2) {
  c.beginPath();
  c.arc(x, y, r, ang, ang + tau * clamp(p));
  stroke(col, w, a);
}
function node(x, y, r, col, a = 1, hot = 0, draw = 1) {
  scope(a, () => {
    disk(x, y, r, K);
    disk(x, y, r, col, 0.42 + 0.3 * hot);
    ring(x, y, r, col, 5 + hot * 2, 1, draw);
    ring(x, y, r - 3, W, 1.7, 0.88, draw);
  });
}
function path(a, b, bend = 0.48) {
  let d = (b[0] - a[0]) * bend;
  return [a, [a[0] + d, a[1]], [b[0] - d, b[1]], b];
}
function bez(q, p) {
  let a = 1 - p;
  return [0, 1].map(
    (i) => a * a * a * q[0][i] + 3 * p * a * a * q[1][i] + 3 * p * p * a * q[2][i] + p * p * p * q[3][i],
  );
}
function curve(q, col, w = 3, a = 1, end = 1, from = 0) {
  if (end < 0.001 || a < 0.001 || end <= from) return;
  c.beginPath();
  c.moveTo(...bez(q, from));
  if (from === 0 && end === 1) c.bezierCurveTo(...q[1], ...q[2], ...q[3]);
  else for (let i = 1; i <= 54; i++) c.lineTo(...bez(q, mix(from, end, i / 54)));
  stroke(col, w, a);
}
// Pass a single broad stroke along a connection, with no head, dots or light bloom.
function beam(q, p, col, sz = 1, a = 1) {
  if (p <= 0 || p >= 1) return;
  let k = p * 1.54;
  curve(q, col, 5.2 * sz, a * 0.93, Math.min(1, k), Math.max(0, k - 0.54));
}
function tip(q, col, sz = 13, a = 1, p = 1) {
  let [x, y] = bez(q, p),
    [u, v] = bez(q, Math.max(0, p - 0.008)),
    ang = Math.atan2(y - v, x - u);
  scope(a, () => {
    c.save();
    c.translate(x, y);
    c.rotate(ang);
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(-sz * 1.5, -sz * 0.61);
    c.lineTo(-sz * 1.2, 0);
    c.lineTo(-sz * 1.5, sz * 0.61);
    c.closePath();
    c.fillStyle = col;
    c.fill();
    c.restore();
  });
}
function brace(x, y, w, h, col, a = 1) {
  scope(a, () => {
    c.beginPath();
    c.moveTo(x - w / 2, y);
    let d = h * 0.57;
    c.bezierCurveTo(x - w * 0.49, y + d * 1.14, x - w * 0.45, y + d, x - w * 0.31, y + d);
    c.bezierCurveTo(x - w * 0.1, y + d, x - w * 0.04, y + d, x, y + h);
    c.bezierCurveTo(x + w * 0.04, y + d, x + w * 0.1, y + d, x + w * 0.31, y + d);
    c.bezierCurveTo(x + w * 0.45, y + d, x + w * 0.49, y + d * 1.14, x + w / 2, y);
    stroke(col, 3.7);
  });
}
module.exports = {
  W,
  Y,
  C,
  B,
  P,
  G,
  L,
  K,
  cv,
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
  start,
  scope,
  stroke,
  disk,
  line,
  grad,
  ring,
  node,
  path,
  bez,
  curve,
  beam,
  tip,
  brace,
};
