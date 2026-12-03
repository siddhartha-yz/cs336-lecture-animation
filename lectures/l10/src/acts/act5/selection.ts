import {historyX, positions} from './history';
import {type Painter, type Point, type Stage, P, between, bracket, ease, math, mix, node, on, packet, term} from './ink';

const m = 3; // A drawn group of consecutive positions; the model's group size remains symbolic.
const entries = positions / m;
const center = (j: number) => historyX(j * m + (m - 1) / 2);

function outputPositions(g: Stage, a: number, refine: number, read: number) {
  if (a <= 0) return;
  term(g, '扩散', 'Diffusion', 226, 108, a);
  const start = 406, step = 309, width = 237;
  const words = ['one', 'token', 'after', 'another'];
  math(g, 'xᵀ', start - 59, 252, 37, a, P.white, 'right');
  math(g, 'xᵗ', start - 59, 470, 37, a * refine, P.white, 'right');
  math(g, 'x⁰', start - 59, 704, 37, a * read, P.white, 'right');
  for (let i = 0; i < words.length; i++) {
    const left = start + step * i, mid = left + width / 2;
    // All output positions share one denoising time. There is no left-to-right reveal.
    for (let j = 0; j < 12; j++) {
      const jitter = Math.sin((i + 1) * 7 + j * 2.3);
      const height = 19 + (1 + jitter) * 31;
      g.data([left + 20 * j, 252 - height / 2, 14, height], P.purple, .87 * a);
      const midHeight = mix(height, 47, refine);
      g.data([left + 20 * j, 470 - midHeight / 2, 14, midHeight], P.cyan, .88 * a * refine);
    }
    g.line([mid, 318, mid, 398], P.purple, 2.3, a * mix(.28, 1, refine), true, true);
    g.line([mid, 534, mid, 619], P.cyan, 2.3, a * mix(.28, 1, read), true, true);
    g.rect([left, 659, width, 90], P.cyan, 1.6, a * .4 * (1 - read), true, true);
    node(g, words[i], left, 659, width, 90, P.cyan, a * read, 36);
  }
}

export const compressSelect: Painter = (g, b) => {
  const csa = 1 - on(b, 'diffusion', 42);
  const diffusion = on(b, 'diffusion', 48, 42);
  if (csa > 0) {
    const folding = between(b, 'group', 'entry');
    const scoring = between(b, 'cheap', 'score'), chosen = on(b, 'select', 38);
    const main = on(b, 'attention', 32), other = on(b, 'branch', 44);
    const compact = between(b, 'branch', 'heavy');
    const top = mix(306, 247, on(b, 'positions', 40)), entryY = 429;
    const firstX = historyX(0), lastX = historyX(positions - 1);
    term(g, '压缩', 'Compression', 226, 89, csa * (1 - on(b, 'cheap', 23)));
    term(g, '稀疏选择', 'Sparse selection', 226, 94, csa * on(b, 'cheap', 30, 24));
    math(g, 'DeepSeek-V4', 1712, 101, 32, csa, P.white, 'right');
    for (let i = 0; i < positions; i++) {
      const x = historyX(i), group = Math.floor(i / m), joint = center(group);
      g.data([x - 20, top - 20, 40, 40], P.cyan, csa * mix(.9, .36, folding));
      const path: Point[] = [[x, top + 24], [x, top + 69], [joint, entryY - 31]];
      g.path(path, P.cyan, 1.6, csa * folding * .66, true);
      if (folding > 0 && folding < 1) {
        const fx = mix(x, joint, folding), fy = mix(top, entryY, folding);
        g.data([fx - 12, fy - 10, 24, 20], P.lightCyan, .9 * csa * ease(folding / .12) * ease((1 - folding) / .16));
      }
    }
    bracket(g, firstX - 23, historyX(m - 1) + 23, top - 53, P.gold, csa * (1 - other), 12);
    math(g, 'm', center(0), top - 98, 31, csa * (1 - other), P.gold);
    const heights = [31, 72, 42, 23, 85, 50];
    for (let j = 0; j < entries; j++) {
      const x = center(j), keep = j === 1 || j === 4;
      const ink = csa * folding * (keep ? 1 : mix(1, .2, chosen));
      g.data([x - 41, entryY - 21, 82, 42], P.purple, .91 * ink);
      g.data([x - 15, 567 - heights[j] * scoring, 30, heights[j] * scoring], keep ? P.gold : P.cyan,
        .9 * scoring * ink);
      g.line([x - 35, 573, x + 35, 573], P.axis, 1.6, csa * scoring);
      if (keep) {
        const route: Point[] = [[x, 584], [x, 615], [832, 667], [832, 694]];
        g.path(route, P.gold, 2.6, csa * chosen, true);
        packet(g, route, between(b, 'select', 'attention'), P.gold, csa);
        packet(g, route, between(b, 'less', 'matters'), P.lightCyan, csa);
      }
    }
    math(g, 'xᵢ', firstX - 49, top, 32, csa, P.white, 'right');
    math(g, 'cⱼ', firstX - 49, entryY, 32, csa * folding, P.white, 'right');
    math(g, 'sⱼ', firstX - 49, 538, 32, csa * scoring, P.white, 'right');
    node(g, 'Attention', 707, 699, 250, 81, P.gold, csa * (.24 + .76 * main), 35);
    // HCA takes its input from the original history, independently of the CSA index.
    const heavyX = 1626, heavyY = 532;
    bracket(g, firstX - 22, lastX + 22, top - 65, P.purple, csa * other, 12);
    const route: Point[] = [[lastX + 22, top - 65], [heavyX, top - 65], [heavyX, heavyY - 52]];
    g.path(route, P.purple, 2.4, csa * other, true, true);
    packet(g, route, compact, P.purple, csa);
    for (let i = 0; i < 2; i++) {
      const x = heavyX - 40 + i * 80;
      g.line([heavyX, heavyY - 52, x, heavyY - 23], P.purple, 2, csa * other, false, true);
      g.data([x - 33, heavyY - 17, 66, 34], P.purple, .89 * other * csa);
    }
    math(g, 'HCA', heavyX, heavyY + 75, 32, csa * other);
    math(g, 'CSA', 832, 833, 28, csa * on(b, 'sparse'), P.gold);
  }
  outputPositions(g, diffusion, between(b, 'change', 'generated'), between(b, 'generated', 'strictly'));
};
