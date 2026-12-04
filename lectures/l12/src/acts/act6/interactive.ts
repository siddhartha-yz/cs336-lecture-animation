import {Clock, Stage, P, before, glass, ink, mix, on, travel, type Point} from './geometry';

// Walkable runs from the LS20 frame in the ARC-AGI-3 technical report.
// Coordinates here describe the visible corridors and the detail window only.
const floor = [
  '#...#.....', '#.#....##.', '##......#.', '#...#.....', '..###.....',
  '..#.#.#...', '....###.#.', '#...#.....', '##....#...', '###...##..',
];
const pickups: Point[] = [[3, 3], [1, 7], [5, 9], [9, 9]];
const crop = {col: 5, row: 3, cols: 5, rows: 5};

function terrain(g: Stage, x: number, y: number, pitch: number, col: number, row: number,
    cols: number, rows: number, a: number) {
  g.rect([x, y, cols * pitch, rows * pitch], P.blue, 2, a, true);
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    if (floor[row + j][col + i] !== '.') continue;
    g.data([x + i * pitch + 1, y + j * pitch + 1, pitch - 2, pitch - 2], P.blue, .80 * a);
  }
  for (const [i, j] of pickups) {
    if (i < col || i >= col + cols || j < row || j >= row + rows) continue;
    const xx = x + (i - col + .5) * pitch, yy = y + (j - row + .5) * pitch;
    g.data([xx - .29 * pitch, yy - .29 * pitch, .58 * pitch, .58 * pitch], P.gold, .87 * a);
    g.data([xx - .09 * pitch, yy - .09 * pitch, .18 * pitch, .18 * pitch], P.bg, .90 * a);
  }
  // The multicolour key switch is visible in the same cell in both representations.
  const xx = x + (5 - col + .5) * pitch, yy = y + (5 - row + .5) * pitch;
  [P.magenta, P.green, P.lightCyan, P.orange].forEach((color, i) => {
    g.data([xx + (i % 2 - 1) * .29 * pitch, yy + (i < 2 ? -1 : 0) * .29 * pitch,
      .29 * pitch, .29 * pitch], color, .86 * a);
  });
}

function player(g: Stage, cx: number, cy: number, pitch: number, a: number) {
  g.data([cx - .42 * pitch, cy - .43 * pitch, .84 * pitch, .32 * pitch], P.orange, .88 * a);
  g.data([cx - .42 * pitch, cy - .11 * pitch, .84 * pitch, .54 * pitch], P.cyan, .88 * a);
}

function key(g: Stage, cx: number, cy: number, dx: number, dy: number, a: number) {
  glass(g, [cx - 22, cy - 22, 44, 44], P.lightCyan, mix(.62, 1, a));
  g.line([cx - dx * 10, cy - dy * 10, cx + dx * 10, cy + dy * 10], P.white, 2.4, 1, true);
  g.data([cx - 14, cy + 31, 28, 3], P.yellow, .87 * a);
}

export function interactivePuzzles(g: Stage, b: Clock) {
  const x = 252, y = 197, pitch = 39;
  const down = travel(b, 'explore', 'controls'), right = travel(b, 'controls', 'uncover');
  const up = travel(b, 'uncover', 'hidden'), left = travel(b, 'hidden', 'online');
  const next = travel(b, 'online', 'frontier');
  const col = 8 + right - left - next, row = 4 + down - up;
  terrain(g, x, y, pitch, 0, 0, 10, 10, mix(.53, 1, travel(b, 'cycle', 'launch')));
  player(g, x + (col + .5) * pitch, y + (row + .5) * pitch, pitch, 1);
  g.rect([x + 2, y + 2, pitch - 4, pitch - 4], P.lightCyan, 1.5, .92, true);
  g.path([[x + 10, y + 12], [x + 26, y + 12], [x + 26, y + 28]], P.cyan, 5, .92);
  g.rect([x + 2, y + 9 * pitch + 2, pitch - 4, pitch - 4], P.orange, 1.5, .9, true);
  g.path([[x + 11, y + 9 * pitch + 26], [x + 24, y + 9 * pitch + 26], [x + 24, y + 9 * pitch + 11]], P.coral, 6, .9);
  ink(g, '交互游戏 · ARC-AGI-3 Interactive Game', x, 120, 36, mix(.76, 1, on(b, 'launch')), P.white, 'left');
  key(g, 315, 663, 0, -1, Math.sin(Math.PI * up));
  key(g, 397, 663, 0, 1, Math.sin(Math.PI * down));
  key(g, 479, 663, -1, 0, Math.max(Math.sin(Math.PI * left), Math.sin(Math.PI * next)));
  key(g, 561, 663, 1, 0, Math.sin(Math.PI * right));
  const zoom = on(b, 'pixels', 60), ascii = on(b, 'ascii', 54);
  const detailX = 908, detailY = 281, step = 47, asciiX = 1384;
  const sx = x + crop.col * pitch, sy = y + crop.row * pitch;
  g.rect([sx, sy, crop.cols * pitch, crop.rows * pitch], P.lightCyan, 2.1, zoom, true, true);
  for (const [a, z] of [[sy, detailY], [sy + crop.rows * pitch, detailY + crop.rows * step]])
    g.line([x + 10 * pitch + 12, a, detailX - 18, z], P.lightCyan, 1.4, .75 * zoom, false, true, true);
  const pair = on(b, 'static', 58), prior = before(b, 'pixels');
  terrain(g, detailX, detailY, step, crop.col, crop.row, crop.cols, crop.rows, mix(.52, 1, pair));
  player(g, detailX + (mix(8, col, zoom) - crop.col + .5) * step,
    detailY + (mix(4, row, zoom) - crop.row + .5) * step, step, mix(.65, 1, pair));
  ink(g, 'Before move', detailX + 2.5 * step, 227, 31, prior);
  ink(g, 'After move', asciiX + 2.5 * step, 227, 31, before(b, 'ascii'));
  ink(g, 'Pixel grid', detailX + 2.5 * step, 227, 34, zoom);
  ink(g, 'ASCII', asciiX + 2.5 * step, 227, 34, ascii);
  g.line([1172, 389, 1353, 389], P.lightCyan, 2.2, .84, true, true);
  g.line([1353, 408, 1172, 408], P.lightCyan, 2.2, .84 * ascii, true, true);
  const sceneInk = before(b, 'ascii', 34) * mix(.52, 1, pair);
  if (sceneInk > 0) {
    terrain(g, asciiX, detailY, step, crop.col, crop.row, crop.cols, crop.rows, sceneInk);
    player(g, asciiX + (col - crop.col + .5) * step, detailY + (row - crop.row + .5) * step, step, sceneInk);
  }
  g.rect([asciiX - 6, detailY - 6, 5 * step + 12, 5 * step + 12], P.purple, 1.7, .85 * ascii, true);
  // The question about encoding follows the four moves. Read the same settled world window.
  for (let j = 0; j < crop.rows; j++) for (let i = 0; i < crop.cols; i++) {
    const wx = crop.col + i, wy = crop.row + j;
    const char = wx === 7 && wy === 4 ? '@' : wx === 5 && wy === 5 ? '+' : floor[wy][wx];
    const color = char === '@' ? P.cyan : char === '+' ? P.gold : P.white;
    g.text(char, asciiX + (i + .5) * step, detailY + (j + .5) * step, 30, 'sample',
      {font: 'mono', color, a: ascii * (char === '#' ? .76 : 1)});
  }
  ink(g, '@ player', asciiX + 42, 554, 22, ascii, P.cyan);
  ink(g, '+ switch', asciiX + 187, 554, 22, ascii, P.gold);
  ink(g, '空间结构 · Pixels or ASCII: Spatial Logic', 1266, 614, 33, on(b, 'spatial'));
  const fell = travel(b, 'plunge', 'low'), score = on(b, 'scores');
  const low = 862, high = 1640, railY = 699;
  g.line([low, railY, high, railY], P.axis, 2.4, 1, false, true);
  g.data([low, railY - 4, 102, 8], P.coral, .85 * score);
  const mark = mix(high - 72, low + 26, fell);
  g.path([[mark - 8, railY - 22], [mark, railY - 12], [mark + 8, railY - 22]],
    P.white, 2.8, score, true);
  ink(g, '初期得分极低 · Scores Plunge Back Low', low, 762, 31, on(b, 'low'), P.coral, 'left');
}
