// Act 1.6: six agentic benchmarks — one featured comparison with the published peer scores, five readouts.
import {Clock, Stage, P, check, counted, ink, mix, on, ramp, at} from './kit';

// FrontierCode-AA 2.0 is the one panel whose peer scores are printed in Fig 1a.
const PEERS:[string, number, string][] = [
  ['MiniMax-M4', 33.0, P.coral], ['DS V4.1', 28.2, P.gloss], ['Kimi K3.1', 25.5, P.gloss], ['GLM 5.3', 21.6, P.gloss],
];
const BASE = 760, UNIT = 400/33;
type Tile = [cue:string, en:string, zh:string, value:number, decimals:number, x:number, y:number];
const TILES:Tile[] = [
  ['code', 'Code Arena · WebDev', '代码竞技场', 1725, 0, 800, 180],
  ['agent', 'Agent Arena', '智能体竞技场', 1194, 0, 1280, 180],
  ['post', 'Posttrain Bench v1.2', '后训练基准', 38.2, 1, 800, 400],
  ['fin', 'Finance Agent v2.1', '金融智能体', 66.7, 1, 1280, 400],
  ['design', 'Design Arena · HTML', '设计竞技场', 1440, 0, 800, 620],
];
export function benchmarks(g:Stage, b:Clock) {
  const f = b.frame, frame = ramp(f, 10, 40), hand = on(b, 'arch', 40);
  ink(g, 'Figure 1a · 6 项核心智能体基准', 960, 130, 30, on(b, 'fig'), P.white);
  // Featured panel.
  const six = on(b, 'six');
  g.glass([200, 180, 560, 650], P.coral, .42*frame);
  ink(g, 'FrontierCode-AA 2.0', 480, 226, 34, frame);
  ink(g, '前沿代码评测', 480, 270, 24, frame, P.gloss);
  g.line([230, BASE, 730, BASE], P.white, 1.5, frame, false, true);
  PEERS.forEach(([name, v, c], i) => {
    const cx = 290+120*i, grow = i ? on(b, 'sota', 40) : on(b, 'fc', 40);
    const h = v*UNIT*grow;
    g.data([cx-42, BASE-h, 84, h], c, .88*grow);
    ink(g, counted(v, grow, 1), cx, BASE-h-27, 24, grow, i ? P.white : P.gold, 'center', 'number');
    ink(g, name, cx, 790, 20, six, i ? P.gloss : P.white, 'center', 'number');
  });
  // Five readouts; each lands on its spoken value.
  let lit = on(b, 'fc') > .5 ? 1 : 0;
  for (const [cue, en, zh, v, d, x, y] of TILES) {
    const a = on(b, cue), t = ramp(f, at(b, cue), 40);
    if (a > .5) lit++;
    g.rect([x, y, 440, 200], P.axis, 1.5, frame*(1-a), true);
    g.glass([x, y, 440, 200], P.lightCyan, .42*a*(1-hand));
    g.glass([x, y, 440, 200], P.gold, .42*a*hand);
    ink(g, en, x+24, y+40, 28, mix(.4, 1, a)*frame, P.white, 'left');
    ink(g, zh, x+24, y+82, 22, mix(.4, 1, a)*frame, P.gloss, 'left');
    ink(g, counted(v, t, d), x+24, y+148, 60, a, P.gold, 'left', 'number');
    check(g, 250+x, y+150, 18, P.green, a);
    ink(g, 'Open SOTA', x+288, y+150, 22, a, P.green, 'left');
  }
  // Tally tile.
  const tx = 1280, ty = 620, sota = on(b, 'sota');
  g.glass([tx, ty, 440, 200], P.green, .42*sota);
  ink(g, lit+' / 6', tx+220, ty+76, 64, sota, P.gold, 'center', 'number');
  ink(g, 'Open-Weight SOTA · 开源最佳', tx+220, ty+150, 24, sota, P.white);
}
