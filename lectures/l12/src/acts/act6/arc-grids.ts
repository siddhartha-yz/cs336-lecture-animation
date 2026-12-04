import {Clock, Stage, P, ease, grid, ink, mix, on, travel, before} from './geometry';

// ARC Prize's arc-task-grids.jpg, in lecture order. Each triple gives the top-left
// of a 2×2 cluster and the missing corner (row-major). Input and answer share the map.
type Cluster = [col: number, row: number, missing: number];
const first: Cluster[] = [[1, 1, 1], [4, 3, 2]];
const second: Cluster[] = [[4, 0, 2], [2, 2, 1], [3, 5, 0]];
const test: Cluster[] = [[5, 0, 2], [0, 1, 3], [3, 3, 1], [0, 5, 0]];

function puzzle(g: Stage, x: number, y: number, pitch: number, groups: Cluster[],
    givens: number, added: number, outline = 1) {
  grid(g, x, y, 7, 7, pitch, outline);
  groups.forEach(([col, row, missing], i) => {
    for (let k = 0; k < 4; k++) {
      const yellow = k === missing;
      const a = yellow ? ease((added * 1.6 - .16 * i) / 1.08) : givens;
      const cx = x + (col + k % 2 + .5) * pitch;
      const cy = y + (row + (k < 2 ? 0 : 1) + .5) * pitch;
      const side = pitch - 1.8;
      // Each new cell blooms about its own center, staying registered to the grid.
      const w = yellow ? side * mix(.38, 1, a) : side;
      g.data([cx - w / 2, cy - w / 2, w, w], yellow ? P.yellow : P.magenta, .88 * a);
    }
  });
}

function demonstrations(g: Stage, topInk: number, lowerInk: number, topAnswer: number, lowerAnswer: number) {
  const rows: [number, Cluster[], number, number][] = [[194, first, topInk, topAnswer], [480, second, lowerInk, lowerAnswer]];
  for (const [y, groups, a, answer] of rows) {
    const pitch = 32;
    puzzle(g, 252, y, pitch, groups, a, 0);
    puzzle(g, 613, y, pitch, groups, a, answer);
    g.line([502, y + 112, 586, y + 112], P.lightCyan, 2.6, .82, true, true);
  }
  ink(g, 'Input', 364, 151, 29);
  ink(g, 'Output', 725, 151, 29);
}

const inputX = 963, answerX = 1374, testTop = 290, testPitch = 44;
function testPair(g: Stage, lift: number, given: number, copy: number, missing: number, slot: number, waiting = 0) {
  const y = mix(testTop, 202, lift), pitch = mix(testPitch, 37, lift);
  puzzle(g, inputX, y, pitch, test, given, 0);
  g.line([inputX + 7 * pitch + 19, y + 3.5 * pitch, answerX - 21, y + 3.5 * pitch],
    P.lightCyan, 2.7, 1, true, true);
  g.rect([answerX, y, 7 * pitch, 7 * pitch], P.blue, 1.5, waiting, true, true);
  g.rect([answerX, y, 7 * pitch, 7 * pitch], P.gold, 2, slot, true, true);
  ink(g, '?', answerX + 3.5 * pitch, y + 3.5 * pitch, 113, slot, P.gold, 'center', 'question');
  if (copy > 0) puzzle(g, answerX, y, pitch, test, copy, missing, copy);
}

export function gridQuestion(g: Stage, b: Clock) {
  const examples = on(b, 'examples', 70), pairs = on(b, 'pairs', 64);
  demonstrations(g, mix(.42, 1, on(b, 'puzzle')), mix(.2, 1, examples), examples, pairs);
  const fresh = on(b, 'fresh', 52);
  testPair(g, 0, fresh, 0, 0, fresh, .46 * (1 - fresh));
  ink(g, '独一无二 · Every Puzzle a Snowflake', 252, 91, 33, on(b, 'snowflake'), P.white, 'left');
  ink(g, '无字图对 · Zero Text, Pure Grid Pairs', 545, 762, 31, on(b, 'noText'), P.lightCyan);
  ink(g, 'ARC-AGI-1', 1320, 226, 38, on(b, 'edition'));
  ink(g, '填格规律？ · What Rule Fills the Grid?', 1320, 683, 34, on(b, 'question'), P.white);
  // The shared question compositor freezes this pose. Leave its (960,831) timer lane free.
}

// Two objects from the lower demonstration of arc-agi-2-unsolved-1.png. Its
// own key maps a closed hole to green and a solid component to red.
const solid = ['...XX....', '.XXXXXX..', '.XXXXXXX.', '.XXXXXXX.', 'XXXXXXXX.', '.XXXXXX..', '...XX....'];
const hollow = ['.......XX.', '.XXXXXXXX.', '.XXX..XXX.', 'XXX...XXXX', 'XXX...XXXX', '.XX...XXXX', '.XXXXXXXX.', '..XX......'];

function object(g: Stage, pattern: string[], x: number, y: number, color: typeof P[keyof typeof P], a: number) {
  const pitch = 9;
  pattern.forEach((row, j) => {
    for (let i = 0; i < row.length; i++) if (row[i] === 'X')
      g.data([x + i * pitch, y + j * pitch, pitch - .8, pitch - .8], color, .86 * a);
  });
}

function secondEdition(g: Stage, base: number, colors: number) {
  const examples: [number, number][] = [[1013, 0], [1403, colors]];
  for (const [x, recolor] of examples) {
    g.rect([x, 551, 246, 140], P.blue, 1.5, base, true);
    // The source key couples colour to topology before either object is recoloured.
    for (let row = 0; row < 3; row++) for (let col = 0; col < 3; col++) {
      g.data([x + 20 + col * 6, 559 + row * 6, 5.5, 5.5], P.coral, .86 * base);
      if (row !== 1 || col !== 1)
        g.data([x + 46 + col * 6, 559 + row * 6, 5.5, 5.5], P.green, .86 * base);
    }
    object(g, solid, x + 22, 592, P.white, base * (1 - recolor));
    object(g, hollow, x + 134, 578, P.white, base * (1 - recolor));
    object(g, solid, x + 22, 592, P.coral, base * recolor);
    object(g, hollow, x + 134, 578, P.green, base * recolor);
  }
  g.line([1281, 621, 1376, 621], P.lightCyan, 2.5, base, true, true);
}

export function yellowRectangle(g: Stage, b: Clock) {
  demonstrations(g, 1, 1, 1, 1);
  const copy = on(b, 'inspect', 52), fill = travel(b, 'fill', 'rectangle');
  const lift = on(b, 'secondEdition', 72);
  testPair(g, lift, 1, copy, fill, before(b, 'inspect', 34));
  ink(g, 'ARC-AGI-1', 1320, mix(226, 139, lift), 38);
  ink(g, '补齐矩形 · Fill Yellow Into Rectangle', 252, 91, 34, on(b, 'fill'), P.yellow, 'left');
  ink(g, '无需知识或语法 · Zero Facts or Grammar Needed', 545, 762, 29, on(b, 'grammar'));
  secondEdition(g, on(b, 'secondEdition', 66), on(b, 'transform', 60));
  ink(g, '多步几何 · ARC-AGI-2 Deepens Rules', 1330, 746, 31, on(b, 'multiStep'), P.lightCyan);
}
