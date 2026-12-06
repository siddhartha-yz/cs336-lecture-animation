// Act 1.6 · Cinema v3: six agentic benchmarks — glowing FrontierCode-AA 2.0 leader bars, 5 telemetry tiles, and 6/6 SOTA dial.
import {Clock, Stage, P, at, check, clamp, col, counted, dial, ink, intervals, lin, mix, on, ramp, tex} from './kit';

// FrontierCode-AA 2.0 is the featured panel whose peer scores are printed in Fig 1a.
const PEERS:readonly [string, number, string, string][] = [
  ['MiniMax-M4', 33.0, P.coral, P.gold],
  ['DS V4.1', 28.2, P.blue, P.lightCyan],
  ['Kimi K3.1', 25.5, P.blue, P.cyan],
  ['GLM 5.3', 21.6, P.blue, P.gloss],
];
const BASE = 758, UNIT = 385/33;

type Tile = [cue:string, en:string, zh:string, value:number, decimals:number, fillFrac:number, c1:string, c2:string, x:number, y:number];
const TILES:Tile[] = [
  ['code', 'Code Arena · WebDev', '代码竞技场', 1725, 0, .94, P.cyan, P.lightCyan, 800, 176],
  ['agent', 'Agent Arena', '智能体竞技场', 1194, 0, .90, P.lightCyan, P.green, 1282, 176],
  ['post', 'Posttrain Bench v1.2', '后训练基准', 38.2, 1, .86, P.green, P.cyan, 800, 404],
  ['fin', 'Finance Agent v2.1', '金融智能体', 66.7, 1, .92, P.gold, P.orange, 1282, 404],
  ['design', 'Design Arena · HTML', '设计竞技场', 1440, 0, .88, P.purple, P.pink, 800, 632],
];

export function benchmarks(g:Stage, b:Clock) {
  const f = b.frame, frame = ramp(f, 10, 40), hand = on(b, 'arch', 42);
  g.camera(mix(1, 1.018, lin(f, 0, b.row.frames)), 0, 0, [960, 480]);

  ink(g, 'Figure 1a · 6 项核心智能体基准全面领先', 960, 118, 32, on(b, 'fig'), P.white);
  const barW = 300*on(b, 'fig', 42);
  g.line([960-barW, 146, 960+barW, 146], P.gold, 2, .75*on(b, 'fig'), false, false, false, 8);

  // Left Featured Panel · FrontierCode-AA 2.0 volumetric bar chart.
  const six = on(b, 'six'), fc = on(b, 'fc', 42), peers = on(b, 'sota', 42);
  g.glass([180, 176, 584, 658], P.coral, .42*frame, 10*frame);
  g.gradRect([182, 178, 580, 5], P.coral, P.gold, {a:.9*frame, line:P.coral, st:0});
  ink(g, 'FrontierCode-AA 2.0', 472, 224, 34, frame, P.white);
  ink(g, '前沿代码评测 · 开源第一', 472, 266, 23, frame, P.gloss);

  // Subtle horizontal reference gridlines (10, 20, 30).
  for (const v of [10, 20, 30]) {
    const yy = BASE-v*UNIT;
    g.line([218, yy, 728, yy], P.axis, 1, .35*frame, false, false, true);
    ink(g, String(v), 208, yy, 20, .7*frame, P.gloss, 'right', 'number');
  }
  g.line([218, BASE, 732, BASE], P.white, 2, frame, false, true);

  PEERS.forEach(([name, v, c1, c2], i) => {
    const cx = 286+124*i, grow = i ? peers : fc;
    const h = v*UNIT*grow;
    if (h > 1) {
      g.gradRect([cx-40, BASE-h, 80, h], c1, c2, {
        dir:'y', a:(i ? .78 : .96)*grow, line:i ? P.lightCyan : P.gold, st:i ? 1.2 : 2, glow:i ? 4*grow : 16*grow,
      });
    }
    ink(g, counted(v, grow, 1), cx, BASE-h-26, i ? 24 : 28, grow, i ? P.white : P.gold, 'center', 'number');
    ink(g, name, cx, 792, 20, six, i ? P.gloss : P.white, 'center', 'number');
  });

  // Glowing +4.8 lead bracket placed cleanly in the gap between DS V4.1 (right=450) and Kimi K3.1 (left=494).
  if (peers > .01) {
    const yTop = BASE-33.0*UNIT, y2 = BASE-28.2*UNIT;
    g.line([330, yTop, 472, yTop], P.gold, 1.8, peers, false, false, true);
    g.line([452, y2, 478, y2], P.gold, 1.5, .75*peers, false, false, true);
    g.line([472, yTop, 472, y2-2], P.gold, 2.2, peers, true, true, false, 8);
    tex(g, `${col(P.gold, '+4.8')}`, 472, yTop-24, 26, {a:on(b, 'sota', 18), write:on(b, 'sota', 44), glow:8});
  }

  // Right · 5 Luminous Benchmark Telemetry Cards.
  let lit = on(b, 'fc') > .5 ? 1 : 0;
  for (const [cue, en, zh, v, d, fillFrac, c1, c2, x, y] of TILES) {
    const a = on(b, cue), t = ramp(f, at(b, cue), 44);
    if (a > .5) lit++;
    g.rect([x, y, 444, 202], P.axis, 1.4, frame*(1-a), true, true);
    if (a > .005) {
      g.glass([x, y, 444, 202], c1, .42*a*(1-hand), 10*a*(1-hand));
      g.glass([x, y, 444, 202], P.gold, .42*a*hand, 10*a*hand);
      g.gradRect([x+2, y+2, 440, 5], c1, c2, {a:.92*a*(1-hand), line:c1, st:0, glow:6*a*(1-hand)});
      g.gradRect([x+2, y+2, 440, 5], P.gold, P.orange, {a:.92*a*hand, line:P.gold, st:0, glow:6*a*hand});
    }
    ink(g, en, x+24, y+38, 26, mix(.4, 1, a)*frame, P.white, 'left');
    ink(g, zh, x+24, y+76, 21, mix(.4, 1, a)*frame, P.gloss, 'left');
    ink(g, counted(v, t, d), x+24, y+134, 58, a, P.gold, 'left', 'number');
    check(g, x+256, y+134, 18, P.green, a, 8);
    ink(g, 'Open SOTA', x+292, y+134, 22, a, P.green, 'left');
    // Subtle 10-cell interval telemetry gauge along the card floor.
    intervals(g, [x+24, y+174, 396, 12], 10, a, {
      c1:P.axis, c2:P.axis, hi1:c1, hi2:c2, base:.25,
      lit:i => clamp(t*10*fillFrac-i), glow:6,
    });
  }

  // Bottom-Right · 6 / 6 Open-Weight SOTA Trophy Dial Tile.
  const tx = 1282, ty = 632, sota = on(b, 'sota');
  if (sota > .005) {
    g.glass([tx, ty, 444, 202], P.green, .46*sota, 12*sota);
    g.gradRect([tx+2, ty+2, 440, 5], P.green, P.gold, {a:.95*sota, line:P.green, st:0});
    dial(g, tx+102, ty+104, 52, lit/6, P.gold, sota, sota);
    ink(g, lit+'/6', tx+102, ty+104, 34, sota, P.gold, 'center', 'number');
    ink(g, 'Open-Weight SOTA', tx+296, ty+84, 26, sota, P.white);
    ink(g, '6 项全满贯 · 开源最佳', tx+296, ty+128, 23, sota, P.green);
  }
}
