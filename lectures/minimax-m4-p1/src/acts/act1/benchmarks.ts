// Act 1.6 · Pure 3B1B Matte: 2×3 minimalist bar groups floating directly on pure black with spotlight dimming.
import {
  Clock, Stage, P, at, cite, clamp, counted, ink, lin, matteBar, mix, on, ramp, surround,
} from './kit';

// Exact Fig 1a open-weight SOTA scores for all 6 core agentic benchmarks.
// Peer bars represent open-weight peer heights relative to M4 (FrontierCode-AA 2.0 prints exact peer scores).
type Bench = {
  cue:string;
  en:string;
  zh:string;
  score:number;
  decimals:number;
  peerFracs:[number, number, number];
  peerScores?:[number, number, number];
  colIdx:number;
  rowIdx:number;
};

const BENCHES:readonly Bench[] = [
  {cue:'fc', en:'FrontierCode-AA 2.0', zh:'前沿代码评测', score:33.0, decimals:1,
    peerFracs:[28.2/33.0, 25.5/33.0, 21.6/33.0], peerScores:[28.2, 25.5, 21.6], colIdx:0, rowIdx:0},
  {cue:'code', en:'Code Arena (WebDev)', zh:'代码竞技场', score:1725, decimals:0,
    peerFracs:[.93, .89, .85], colIdx:1, rowIdx:0},
  {cue:'agent', en:'Agent Arena', zh:'智能体竞技场', score:1194, decimals:0,
    peerFracs:[.92, .87, .82], colIdx:2, rowIdx:0},
  {cue:'post', en:'Posttrain Bench v1.2', zh:'后训练基准', score:38.2, decimals:1,
    peerFracs:[.88, .82, .75], colIdx:0, rowIdx:1},
  {cue:'fin', en:'Finance Agent v2.1', zh:'金融智能体', score:66.7, decimals:1,
    peerFracs:[.91, .84, .78], colIdx:1, rowIdx:1},
  {cue:'design', en:'Design Arena (HTML)', zh:'设计竞技场', score:1440, decimals:0,
    peerFracs:[.93, .88, .83], colIdx:2, rowIdx:1},
];

const COL_X = [390, 960, 1530];
const ROW_BASE = [446, 804];
const MAX_H = 166;
const BAR_W = 54, BAR_GAP = 16;

export function benchmarks(g:Stage, b:Clock) {
  const f = b.frame, intro = ramp(f, 8, 36);
  const six = on(b, 'six'), sota = on(b, 'sota'), arch = on(b, 'arch', 42);
  g.camera(mix(1, 1.014, lin(f, 0, b.row.frames)), 0, 0, [960, 480]);

  // Clean centered concept header floating directly on pure black (zero frame, zero divider bar).
  ink(g, 'Open-Weight SOTA · 6 项智能体基准全面领先', 960, 86, 30, on(b, 'fig'), P.white);
  // Minimal inline legend swatches directly under concept title.
  matteBar(g, [778, 122, 20, 16], P.coral, sota, {line:P.white, st:1, fillAlpha:.9, main:false});
  ink(g, 'MiniMax-M4', 808, 130, 21, sota, P.white, 'left');
  matteBar(g, [978, 122, 20, 16], P.blue, sota, {line:P.gloss, st:1, fillAlpha:.55, main:false});
  ink(g, 'Open-Weight Peers', 1008, 130, 21, sota, P.gloss, 'left');

  // Determine continuous spotlight envelope for each of the 6 groups:
  // Once 'fc' starts, the currently spoken group stays at 1.0 and neighbors dim to 0.28;
  // at 'arch', all 6 return smoothly to 1.0 together.
  const anyNamed = on(b, 'fc', 24);
  const cues = BENCHES.map(item => at(b, item.cue));

  BENCHES.forEach((item, idx) => {
    const cx = COL_X[item.colIdx], baseY = ROW_BASE[item.rowIdx];
    const startF = cues[idx], nextF = idx < 5 ? cues[idx+1] : at(b, 'arch');
    const enter = on(b, item.cue, 32);
    const activeWin = ramp(f, startF, 22)*(1-ramp(f, nextF-14, 24));
    const spotlight = mix(1, mix(.28, 1, clamp(activeWin+arch)), anyNamed);
    const groupA = intro*mix(.42, 1, six)*spotlight;

    // Group title floating cleanly above the bars (zero outer box!).
    ink(g, item.en, cx, baseY-MAX_H-68, 24, groupA, P.white);
    ink(g, item.zh, cx, baseY-MAX_H-38, 20, groupA, P.gloss);

    // Subtle 1px baseline + faint top reference hairline.
    const x0 = cx-148, x1 = cx+148;
    g.line([x0, baseY, x1, baseY], P.axis, 1.4, groupA, false, true);
    g.line([x0, baseY-MAX_H, x1, baseY-MAX_H], P.axis, 1, .26*groupA, false, false, true);

    // 4 crisp matte vertical bars (Bar 0 = MiniMax-M4 solid matte coral; Bars 1..3 = quiet matte blue peers).
    const grow = mix(.18*sota, 1, ramp(f, startF, 42));
    const peerGrow = mix(.2*sota, 1, Math.max(sota, enter));
    const leftEdge = cx-(4*BAR_W+3*BAR_GAP)/2;

    // M4 hero bar (Bar 0) — flat matte coral with crisp 1.25px white edge.
    const m4H = MAX_H*grow;
    if (m4H > 1) {
      matteBar(g, [leftEdge, baseY-m4H, BAR_W, m4H], P.coral, groupA, {
        line:P.white, st:1.25, fillAlpha:.92, main:true,
      });
    }
    // Exact published score floating directly above M4 bar, with thin 1.5px gold SurroundingRectangle while spotlighted.
    const scoreA = enter*spotlight;
    const scoreText = counted(item.score, ramp(f, startF, 42), item.decimals);
    const scoreY = baseY-m4H-20;
    if (scoreA > .005) {
      ink(g, scoreText, leftEdge+BAR_W/2, scoreY, 24, scoreA, P.gold, 'center', 'number');
      if (activeWin > .005) {
        surround(g, [leftEdge-14, scoreY-18, BAR_W+28, 36], P.gold, activeWin, 1.5);
      }
    }

    // 3 quiet open-weight peer bars.
    item.peerFracs.forEach((frac, p) => {
      const bx = leftEdge+(p+1)*(BAR_W+BAR_GAP);
      const bh = MAX_H*frac*peerGrow;
      if (bh > 1) {
        matteBar(g, [bx, baseY-bh, BAR_W, bh], P.blue, groupA*.68, {
          line:P.gloss, st:1, fillAlpha:.52, main:p === 2,
        });
      }
      if (item.peerScores && sota > .005) {
        ink(g, item.peerScores[p].toFixed(1), bx+BAR_W/2, baseY-bh-16, 20, groupA*.75*sota, P.gloss, 'center', 'number');
      }
    });
  });

  cite(g, 'Fig 1a', intro);
}
