import {P, Stage, brace, clamp, ease, math, mix, openPoint, ribbon, type XY} from './ink';
import {fit, ms, rate} from './model';

const left = 961, right = 1700, timeBase = 405, rateBase = 708;
const batchMax = (zoom: number) => mix(80, 280, zoom);
const xAt = (batch: number, zoom: number) => mix(left, right, batch / batchMax(zoom));
const timeY = (ms: number, zoom: number) => timeBase - 193 * ms / mix(30, 80, zoom);
const rateY = (tokens: number, zoom: number) => rateBase - 192 * tokens / mix(3200, 4000, zoom);

function batchTicks(g: Stage, base: number, zoom: number, a: number) {
  for (const n of [0, 32, 64, 128, 256]) {
    const visible = n === 32 ? 1 - zoom : clamp((batchMax(zoom) - n) / 12);
    const x = xAt(n, zoom);
    g.line([x, base, x, base + 7], P.axis, 1.4, a * visible);
    math(g, String(n), x, base + 40, 25, P.white, a * visible);
  }
  math(g, 'B', right + 53, base, 30, P.white, a);
}

export function plots(g: Stage, zoom: number, solid: number, end: number, t: number, r: number) {
  const tTop = timeBase - 193, rTop = rateBase - 192;
  for (const [base, top, a] of [[timeBase, tTop, t], [rateBase, rTop, r]]) {
    g.path([[left, top], [left, base], [right + 12, base]], P.axis, 1.6, a, true);
  }
  math(g, 't  (ms/步)', left, 162, 32, P.gold, t, 'left');
  math(g, 'R  (tokens/s)', left, 463, 32, P.lightCyan, ease(2 * r - 1), 'left');
  for (const n of [10, 20, 40, 60]) {
    const y = timeY(n, zoom), a = t * ease((y - tTop) / 24) * (n === 10 ? 1 - ease(zoom * 2.8) : 1);
    g.line([left - 7, y, left, y], P.axis, 1.6, a);
    math(g, String(n), left - 27, y, 23, P.white, a, 'right');
  }
  for (const n of [1000, 2000, 3000]) {
    const y = rateY(n, zoom), a = r * ease((y - rTop) / 24);
    g.line([left - 7, y, left, y], P.axis, 1.6, a);
    math(g, String(n), left - 27, y, 23, P.white, a, 'right');
  }
  batchTicks(g, timeBase, zoom, t * (1 - ease(r * 2)));
  batchTicks(g, rateBase, zoom, r);
  function segment(lo: number, hi: number, dashed: boolean) {
    if (hi <= lo) return;
    g.line([xAt(lo, zoom), timeY(ms(lo), zoom), xAt(hi, zoom), timeY(ms(hi), zoom)],
      dashed ? P.coral : P.gold, 3.3, t, false, true, dashed);
    const points: XY[] = Array.from({length: 45}, (_, i) => {
      const b = mix(lo, hi, i / 44);
      return [xAt(b, zoom), rateY(rate(b), zoom)];
    });
    g.path(points, dashed ? P.coral : P.lightCyan, 3.3, r, true, dashed);
  }
  segment(0, Math.min(fit, solid), false);
  segment(fit, end, true);
}

export function cursor(g: Stage, batch: number, zoom: number, alpha: number, lower = 1) {
  const x = xAt(batch, zoom);
  g.line([x, 209, x, timeBase], P.lightCyan, 1.4, alpha * .54, false, false, true);
  g.line([x, 514, x, rateBase], P.lightCyan, 1.4, alpha * lower * .54, false, false, true);
}

export function points(g: Stage, batch: number, zoom: number, time: number, output: number,
  style: 'known' | 'question' | 'beyond' = 'known') {
  const known = style === 'known', dashed = style === 'beyond';
  const other = dashed ? P.coral : P.white;
  const x = xAt(batch, zoom), radius = dashed ? 10 : 6.8;
  openPoint(g, x, timeY(ms(batch), zoom), radius, known ? P.gold : other, time, dashed);
  openPoint(g, x, rateY(rate(batch), zoom), radius, known ? P.lightCyan : other, output, dashed);
}

export function plotReadings(g: Stage, time: string, rate: string, t: number, r: number, color?: string) {
  math(g, time, right, 162, 38, color ?? P.gold, t, 'right');
  math(g, rate, right, 463, 38, color ?? P.lightCyan, r, 'right');
}

export const station = 724;
export const departure = (batch: number) => station - 17.6 * ms(batch);

type Deck = {a?: number; read?: number; output?: number; sweep?: number; individual?: number; weight?: number; take?: number};
export function requests(g: Stage, batch: number,
  {a = 1, read = 0, output = 0, sweep = 0, individual = 0, weight = 1, take = 0}: Deck = {}) {
  if (a <= 0) return;
  const start = departure(batch), packing = ease((batch - 8) / 40);
  const pitch = Math.min(42, 344 / Math.max(1, batch - 2));
  ribbon(g, 219, 178, 400, 22, 12, P.cyan, a * weight);
  math(g, 'W', 184, 188, 33, P.lightCyan, a * weight, 'right');
  g.line([station, 234, station, 703], P.lightCyan, 2.2, .83 * a, false, true);
  for (let i = 0; i < 64; i++) {
    const arriving = ease(batch - i), alpha = arriving * a;
    if (alpha <= 0) continue;
    const y = i === 0 ? 284 : 342 + (i - 1) * pitch;
    const tone = i === 0 ? P.gold : P.purple;
    const h = i === 0 ? 14 : mix(12, 2.3, packing);
    const dim = i === 0 ? 1 : mix(1, .23, individual);
    // All S=1024 stripes have the same length, even while their durations change.
    g.data([start - 144, y - h / 2, 125, h], i === 0 ? P.cyan : P.purple, .86 * alpha * dim);
    g.line([start, y, station, y], tone, i === 0 ? 2.4 : 1.3, alpha * dim * .52, false, true);
    const pen = mix(start, station, read);
    if (read > 0 && read < 1) g.dot(pen, y, i === 0 ? 6.5 : mix(4, 1.8, packing), tone,
      alpha * dim * ease(read / .08) * ease((1 - read) / .08));
    const r = i === 0 ? 7.2 : mix(5, 2.25, packing);
    const tokenX = i === 0 ? mix(station, 132, take) : station;
    const tokenY = i === 0 ? mix(y, 235, take) - 19 * Math.sin(Math.PI * take) : y;
    // Count the already-synchronous outputs in space after the common arrival.
    const passed = ease(sweep * batch - i);
    g.dot(tokenX, tokenY, r * (1 + .18 * passed), tone, alpha * output * dim * mix(.82, 1, passed), true);
  }
  const row = sweep * (batch - 1);
  const tallyY = row < 1 ? mix(284, 342, row) : 342 + (row - 1) * pitch;
  const tally = a * ease(sweep / .06) * ease((1 - sweep) / .06);
  g.line([station + 14, tallyY, station + 43, tallyY], P.lightCyan, 3, tally);
  math(g, '#1', 139, 284, 27, P.gold, a, 'right');
  brace(g, start, station, 733, P.gold, a);
}
