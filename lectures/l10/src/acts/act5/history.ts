import {type Painter, type Point, type Stage, P, between, bracket, ease, math, mix, node, on, packet, term} from './ink';

// These positions are also the input to the next shot's compression operator.
export const historyX = (i: number) => 306 + i * 65;
export const positions = 18;
const needleIndex = 3, last = positions - 1, windowSize = 5;
const tokensY = 306, stateY = 631, forkX = 1518, stateX = 1261;

type Tracks = {
  cursor: number; needle: number; detail: number; state: number; query: number;
  updates: number; branches?: number; global?: number; broken?: number; read?: number;
};

function stateCells(g: Stage, updates: number, a: number) {
  const keys = [[1, .2, .5], [.2, .85, .4], [.55, .35, .9]];
  const values = [[.3, .9, .25, .6], [.8, .3, .7, .25], [.35, .5, .8, .75]];
  g.rect([stateX, stateY - 61, 192, 122], P.purple, 2.2, a, true);
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 4; c++) {
      let value = .13;
      for (let i = 0; i < keys.length; i++)
        value += .45 * keys[i][r] * values[i][c] * ease(updates - i);
      g.data([stateX + 12 + 43 * c, stateY - 48 + 34 * r, 38, 28], P.purple, value * a);
    }
  }
}

function tracks(g: Stage, t: Tracks) {
  const {cursor, needle, detail, state, query, updates, branches = 0, global = 0, broken = 0} = t;
  const first = cursor - windowSize + 1;
  const winLeft = historyX(first) - 30, winRight = historyX(cursor) + 30;
  for (let i = 0; i < positions; i++) {
    const x = historyX(i), arrived = ease(cursor - i + 1);
    const inside = ease(i - first + 1) * arrived;
    const historical = mix(.18, .9, inside * detail);
    g.line([x, tokensY + 61, x, tokensY + 69], P.axis, 1.3, 1, false, true);
    g.data([x - 20, tokensY - 21, 40, 42], P.cyan, historical * arrived);
  }
  g.line([historyX(0) - 25, tokensY + 62, historyX(last) + 28, tokensY + 62], P.axis, 1.5, 1, true, true);
  g.rect([winLeft, tokensY - 35, winRight - winLeft, 70], P.lightCyan, 2.7, detail, true);

  const nx = historyX(needleIndex);
  const n = .45 + .55 * needle;
  g.line([nx, tokensY - 91, nx, tokensY - 19], P.gold, 2.5, n, false, true);
  g.path([[nx, tokensY - 101], [nx + 8, tokensY - 87], [nx, tokensY - 73],
    [nx - 8, tokensY - 87], [nx, tokensY - 101]], P.gold, 2.8, n, true);
  g.dot(nx, tokensY, 7.5, P.gold, n, true);

  const lower: Point[] = [[historyX(0), stateY], [stateX - 10, stateY]];
  g.path(lower, P.purple, 2.5, state * (1 - branches), true);
  stateCells(g, updates, state);
  // The query only reaches the current read ports. It sends no signal through the state.
  const upperRead: Point[] = [[1583, 445], [forkX, 445], [forkX, tokensY - 59],
    [winRight - 17, tokensY - 59], [winRight - 17, tokensY - 37]];
  const lowerRead: Point[] = [[1583, 445], [forkX, 445], [forkX, stateY], [1458, stateY]];
  g.path(upperRead, P.gold, 2.1, query * detail, true);
  g.path(lowerRead, P.gold, 2.1, query * state, true);
  packet(g, upperRead, t.read ?? 0, P.gold, query);
  packet(g, lowerRead, t.read ?? 0, P.gold, query);
  node(g, 'q', 1584, 406, 116, 78, P.gold, query, 38);

  if (broken > 0) {
    // Two separated stubs are the unavailable direct read outside the window.
    const gap = 48 * broken;
    const y = 410;
    g.path([[winLeft, tokensY + 36], [winLeft, y], [nx + 214 + gap, y]], P.coral, 2.2, broken, true, true);
    g.path([[nx + 214 - gap, y], [nx, y], [nx, tokensY + 73]], P.coral, 2.2, broken * .75, true, true);
  }
  if (global > 0) {
    const path: Point[] = [[forkX, 445], [nx, 445], [nx, tokensY + 73]];
    g.path(path, P.cyan, 2.7, global, true);
    g.line([nx, tokensY + 94, nx, tokensY + 73], P.cyan, 2.7, global, true, true);
  }
}

export const windowQuestion: Painter = (g, b) => {
  const detail = .44 + .56 * on(b, 'window', 29);
  const state = .28 + .72 * on(b, 'linear', 38);
  const cursor = 4 + 6 * between(b, 'older', 'outside') + 7 * between(b, 'context', 'long');
  const updates = between(b, 'adds', 'running') + between(b, 'running', 'distant') + between(b, 'distant', 'context');
  const q = on(b, 'question', 36);
  term(g, '局部细节', 'Local detail', 226, 120, detail);
  term(g, '历史状态', 'History state', 226, 523, state);
  tracks(g, {cursor, needle: on(b, 'needle', 30), detail, state, query: .24 + .76 * q, updates,
    read: between(b, 'length', 'retrieve')});
  for (let i = 0; i < 3; i++) {
    const u = updates - i;
    if (u > 0 && u < 1) {
      const path: Point[] = [[historyX(0), stateY], [stateX - 8, stateY]];
      packet(g, path, u, P.lightCyan, 1, 9);
    }
  }
  const equation = on(b, 'adds', 33) * (1 - on(b, 'suppose', 36));
  math(g, 'Sₜ = Sₜ₋₁ + kₜ vₜᵀ', 828, 720, 40, equation);
  bracket(g, stateX, stateX + 192, 723, P.purple, on(b, 'growing', 35) * (1 - on(b, 'suppose', 36)));
};

export const needleAndState: Painter = (g, b) => {
  const learnt = on(b, 'recurrent', 45), final = on(b, 'local', 28);
  const options = learnt * (1 - final);
  const local = on(b, 'local', 21) * (1 - on(b, 'global', 23));
  const full = on(b, 'global', 26) * (1 - on(b, 'compressed', 31));
  const compressed = on(b, 'compressed', 31);
  const coexist = on(b, 'coexist', 50);
  const near = on(b, 'window', 40) * (1 - learnt);
  const detail = mix(1, .28 + .72 * Math.max(local, coexist), final) * (1 - .7 * options);
  const state = mix(1, .3 + .7 * compressed, final) * (1 - .75 * near);
  tracks(g, {cursor: last, needle: 1, updates: 3, query: 1, detail, state, branches: options,
    broken: on(b, 'cannot', 47) * (1 - learnt), global: Math.max(full, coexist * .81)});
  packet(g, [[historyX(0), stateY], [stateX - 8, stateY]], between(b, 'summary', 'item'),
    P.gold, 1 - between(b, 'lose', 'item'), 8);

  const oldTerms = 1 - on(b, 'window', 26);
  term(g, '局部细节', 'Local detail', 226, 120, oldTerms);
  term(g, '历史状态', 'History state', 226, 523, oldTerms);
  const titles = 1 - on(b, 'access', 30);
  term(g, '查找', 'Retrieval', 226, 120, on(b, 'window', 31, 27) * titles);
  term(g, '递推', 'Recurrence', 226, 523, learnt * titles);

  const bifurcate = 731;
  const shared: Point[] = [[historyX(0), stateY], [bifurcate, stateY]];
  g.path(shared, P.purple, 2.5, options, true);
  const retain: Point[] = [[bifurcate, stateY], [bifurcate + 65, 575], [1090, 575], [stateX - 8, stateY - 20]];
  const overwrite: Point[] = [[bifurcate, stateY], [bifurcate + 65, 692], [1090, 692], [stateX - 8, stateY + 20]];
  g.path(retain, P.purple, 2.6, options, true);
  g.path(overwrite, P.coral, 2.4, options, true, true);
  math(g, 'retain', 950, 530, 27, options * on(b, 'learn'), P.white);
  math(g, 'overwrite', 950, 741, 27, options * on(b, 'retain'), P.white);
  packet(g, retain, between(b, 'learn', 'cutoff'), P.gold, options);
  packet(g, overwrite, between(b, 'better', 'needle'), P.gold, options);
  math(g, 'Mamba', 308, 756, 30, options * on(b, 'mamba', 20), P.white, 'left');
  math(g, 'DeltaNet', 456, 756, 30, options * on(b, 'delta', 20), P.white, 'left');
  // The window and the full-history path are different reads of the same needle.
  math(g, 'local', 1440, 190, 28, local * titles, P.lightCyan);
  math(g, 'global', 1010, 410, 28, Math.max(full, coexist) * titles, P.lightCyan);
  math(g, 'state', 1355, 752, 28, compressed * titles, P.purple);
};
