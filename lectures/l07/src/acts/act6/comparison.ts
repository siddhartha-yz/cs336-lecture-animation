import {Stage, P, label, term, appear, position, type Scene, type Ink} from './ink';

const columns = [
  {model: 'DDP / FSDP', zh: '批次', en: 'Batch', ink: P.cyan,
    cells: [['Unchanged forward'], ['All-Reduce / step', 'RS + AG / layer'], ['Critical batch size'], ['InfiniBand / RoCE']]},
  {model: 'TP', zh: '宽度', en: 'Width', ink: P.purple,
    cells: [['Within a layer'], ['AG or AR / layer'], ['Per-layer sync latency'], ['NVLink / NVSwitch']]},
  {model: 'PP', zh: '深度', en: 'Depth', ink: P.green,
    cells: [['Between layers'], ['send / recv', 'per boundary'], ['Pipeline bubbles'], ['Inter-node / WAN']]},
] as const;
const dimensions = [['改动', 'Code'], ['通信', 'Primitive'], ['瓶颈', 'Limit'], ['互联', 'Fabric']];

function partition(g: Stage, x: number, y: number, axis: number, ink: Ink, a: number) {
  if (axis === 2) {
    for (let i = 0; i < 4; i++) g.glass([x + 15 * i + (i > 1 ? 9 : 0), y + 4, 12, 47], ink, a);
    return;
  }
  for (let i = 0; i < 4; i++) {
    if (axis === 0) g.glass([x, y + i * 14, 66, 10], ink, a);
    else g.glass([x + i * 17, y, 13, 52], ink, a);
  }
}

export const threeAxes: Scene = (g, b) => {
  term(g, '并行轴', 'Axes of parallelism', 204, 121, 51);
  const data = appear(b, 'data', 40), tensor = appear(b, 'tp', 40), pipe = appear(b, 'pp', 40);
  const together = appear(b, 'async', 60);
  const focus = [data * (1 - tensor), tensor * (1 - pipe), pipe];
  const rowH = 115, pitch = 134, y0 = 306;
  const pointers = [
    position(b, [['model', 0], ['critical', 2]]),
    position(b, [['width', 0], ['link', 3]]),
    position(b, [['depth', 0], ['nodes', 3], ['p2p', 1], ['bubble', 2]]),
  ];
  dimensions.forEach(([zh, en], i) => {
    const y = y0 + i * pitch + rowH / 2;
    g.text(zh, 358, y - 22, 29, 'anchor', {align: 'right'});
    if (g.bilingual) label(g, en, 358, y + 23, 24, P.lightCyan, 1, 'right');
  });
  columns.forEach((col, i) => {
    const x = 399 + 439 * i, w = 413, cx = x + w / 2;
    const a = .21 + .79 * Math.max(focus[i], together);
    partition(g, x + 37, 219, i, col.ink, .65 + .35 * a);
    label(g, col.model, x + 141, 222, 35, col.ink, 1, 'left');
    term(g, col.zh, col.en, x + 141, 274, 27, P.white, 1);
    col.cells.forEach((lines, row) => {
      const y = y0 + row * pitch, cy = y + rowH / 2;
      g.glass([x, y, w, rowH], col.ink, a);
      lines.forEach((s, j) => label(g, s, cx, cy + (j - (lines.length - 1) / 2) * 48,
        lines.length === 1 ? 32 : 28, P.white, a));
    });
    const y = y0 + rowH / 2 + pitch * pointers[i];
    g.line([x + 13, y - 17, x + 13, y + 17], col.ink, 4, focus[i] * (1 - together));
  });
};
