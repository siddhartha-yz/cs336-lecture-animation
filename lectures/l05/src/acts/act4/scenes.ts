import {type ActPainter} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {captionStrip} from '../../scaffold';

// A100 SXM, 80 GB model. L1 capacity here includes configurable shared memory.
const tiers = [
  ['Registers', '256 KB / SM', 680, P.gold],
  ['L1 / Shared SRAM', '192 KB / SM', 880, P.purple],
  ['L2 Cache', '40 MB', 1080, P.cyan],
  ['HBM2e', '80 GB', 1280, P.blue],
] as const;

export const paintAct4: ActPainter = (g, b, row) => {
  if (row.id !== 'four_tier_gpu_memory_pyramid') return captionStrip(g, b, P.blue);

  g.text('四级存储金字塔', 960, 137, 59, 'anchor');
  g.text('A100 SXM  ·  Memory hierarchy', 960, 214, 36, 'anchor', {font: 'math', color: P.lightCyan});
  tiers.forEach(([name, capacity, width, color], i) => {
    const x = 960 - width / 2, y = 282 + i * 112;
    g.glass([x, y, width, 90], color);
    g.text(name, x + 35, y + 45, 36, 'anchor', {align: 'left', font: 'math'});
    g.text(capacity, x + width - 35, y + 45, 36, 'number', {align: 'right', font: 'math'});
  });
  return [g.pose];
};
