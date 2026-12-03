import {P, Stage, at, brace, ease, heading, math, mix, ribbon, span, type Scene} from './ink';
import {C, W, beta, bytes} from './model';

export const memoryPlot = {x: 282, right: 1178, base: 720, top: 204, scale: 8.5, strip: 215, stripWidth: 34};
const p = memoryPlot;
const xFor = (batch: number) => p.x + (p.right - p.x) * batch / 32;
const yFor = (n: number) => p.base - n / 1e9 * p.scale;
export const interceptY = yFor(W);

export function weightStrip(g: Stage, a = 1) {
  g.data([p.strip, interceptY, p.stripWidth, p.base - interceptY], P.cyan, .87 * a);
}

export function memoryAxes(g: Stage, a: number, gb: number, time: number) {
  g.line([p.x, p.top, p.x, p.base], P.axis, 1.6, a, false, true);
  g.line([p.x, p.base, p.right + 26, p.base], P.axis, 1.6, a, true, true);
  math(g, 'B', p.right + 68, p.base, 28, P.white, a);
  for (const b of [0, 8, 16, 24, 32]) {
    const x = xFor(b);
    g.line([x, p.base, x, p.base + 9], P.axis, 1.5, a);
    math(g, String(b), x, p.base + 44, 25, P.white, a);
  }
  // The right-hand ruler measures the identical height before and after division by β.
  const ruler = p.right + 26;
  g.line([ruler, p.top, ruler, p.base - 22], P.axis, 1.3, a * .7);
  for (const amount of [20, 40]) {
    const y = yFor(amount * 1e9);
    g.line([ruler - 4, y, ruler + 5, y], P.axis, 1.5, a);
    math(g, amount + ' GB', ruler + 30, y, 25, P.lightCyan, gb * a, 'left');
    math(g, (amount * 1e9 / beta).toFixed(5) + ' s', ruler + 30, y, 25, P.gold, time * a, 'left');
  }
  g.line([p.strip + p.stripWidth, interceptY, p.right, interceptY], P.cyan, 1.6, .55 * a, false, true, true);
  g.dot(p.x, interceptY, 6, P.lightCyan, a, true);
}

export function cacheStairs(g: Stage, batch: number, a: number, tangent = 0) {
  const dx = xFor(1) - p.x, dy = interceptY - yFor(bytes(1));
  for (let i = 0; i < 32; i++) {
    const part = Math.min(1, Math.max(0, batch - i));
    if (part <= 0) continue;
    const y = yFor(bytes(i + part)), ink = .87 * a * ease(part * 3);
    g.data([xFor(i), y, dx * part, dy * part], P.purple, ink);
    g.data([xFor(batch) - 17, y, 17, dy * part], P.purple, ink);
  }
  g.line([p.x, interceptY, xFor(batch), yFor(bytes(batch))], P.purple, 2.5, a, false, true);
  const lo = Math.max(0, batch - 3), hi = Math.min(32, batch + 3);
  g.line([xFor(lo), yFor(bytes(lo)), xFor(hi), yFor(bytes(hi))], P.gold, 3.5, tangent * a);
  g.dot(xFor(batch), yFor(bytes(batch)), 6, P.gold, a, true);
  g.line([xFor(batch), yFor(bytes(batch)) + 12, xFor(batch), p.base - 3], P.gold, 1.4, .63 * a, false, false, true);
}

export const privateCache: Scene = (g, b) => {
  heading(g, b, ['权重截距', 'Weight intercept'], ['缓存斜率', 'Cache slope'], 'slope');
  const climb = span(b, 'copy', 'slope'), two = span(b, 'two', 'prompts');
  const count = mix(mix(1, 32, climb), 2, two);
  weightStrip(g);
  memoryAxes(g, 1, 1, 0);
  const intercept = at(b, 'intercept') * (1 - at(b, 'slope')) + at(b, 'multiply') * (1 - at(b, 'two'));
  g.line([p.strip, interceptY, p.strip + p.stripWidth, interceptY], P.gold, 3, intercept);
  g.dot(p.x, interceptY, 7, P.gold, intercept, true);
  cacheStairs(g, count, at(b, 'copy'), at(b, 'slope'));
  math(g, 'W', 180, interceptY + 43, 37, P.lightCyan, 1, 'right');
  math(g, 'M = W + BC', 1516, 276, 51);
  math(g, 'B = ' + Math.round(count), 1516, 387, 39, P.gold);
  const change = at(b, 'prompts', 18), individual = ease(change * 2 - 1);
  math(g, 'C = ΔM / ΔB', 1516, 535, 40, P.purple, at(b, 'slope') * (1 - ease(change * 2)));
  for (const [i, y] of [514, 620].entries()) {
    const left = 1415;
    math(g, i ? 'KV₂' : 'KV₁', left - 29, y + 16, 30, P.white, individual, 'right');
    ribbon(g, left, y, 245, 32, 8, P.purple, individual);
    // Equal storage widths, independent contents for the two prompts.
    const chosen = i ? [0, 3, 4, 7] : [1, 2, 5, 6];
    chosen.forEach(k => g.data([left + 245 * k / 8 + 2, y + 4, 245 / 8 - 4, 24],
      P.lightCyan, .82 * individual * at(b, 'keys')));
  }
  brace(g, 1415, 1660, 692, P.purple, individual);
  math(g, 'C', 1538, 737, 34, P.purple, individual);
};
