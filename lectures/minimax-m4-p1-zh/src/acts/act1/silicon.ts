// Act 1.3–1.5 · Refined 3B1B Cinema: luminous paired hardware bars, Fig 1b Pareto question, and 1,589 tps/chip reveal.
import {
  Clock, Stage, P, accentDot, along, arc, at, check, cite, clamp, col, counted, crossInk, gradBar,
  ink, lin, mix, off, on, ramp, surround, tex, trace, type XY,
} from './kit';

// ── 1.3: ascend_950dt_vs_gb300_specs ────────────────────────────────────────
// Four clean paired horizontal gradient bars directly on pure black (zero boxes):
// cool blue→lightCyan GB300 reference bar vs warm coral→orange / orange→gold Ascend 950DT fraction.
type Spec = [en:string, zh:string, pairText:string, ratio:number, ratioTex:string, c1:string, c2:string,
  show:string, c950:string, cgb:string, cr:string];
const SPECS:Spec[] = [
  ['HBM Capacity', '显存容量', '144 vs 288 GB', 144/288, '0.50\\times', P.coral, P.orange, 'memory', 'cap', 'cap2', 'r1'],
  ['HBM Bandwidth', '显存带宽', '4 vs 8 TB/s', 4/8, '0.50\\times', P.coral, P.orange, 'memory', 'bw', 'bw2', 'r2'],
  ['FP8 Peak', 'FP8 峰值', '1 vs 5 PF', 1/5, '0.20\\times', P.orange, P.gold, 'peak', 'fp8', 'fp8b', 'r3'],
  ['FP4 Peak', 'FP4 峰值', '2 vs 15 PF', 2/15, '0.13\\times', P.orange, P.gold, 'peak', 'fp4', 'fp4b', 'r4'],
];
const BX = 420, BW = 940;

export function specs(g:Stage, b:Clock) {
  const f = b.frame, intro = ramp(f, 0, 36);
  g.camera(mix(1, 1.014, lin(f, 0, b.row.frames)), 0, 0, [960, 480]);

  // Minimalist inline gradient legend floating directly on pure black (zero header rules, zero boxes).
  const hw = on(b, 'huawei'), nv = on(b, 'gb300');
  gradBar(g, [BX, 118, 28, 22], P.coral, P.orange, hw, {line:P.white, st:1, fillAlpha:.90, main:false});
  ink(g, 'Ascend 950DT', BX+42, 129, 25, hw, P.white, 'left');
  gradBar(g, [BX+300, 118, 28, 22], P.blue, P.lightCyan, nv, {line:P.gloss, st:1, fillAlpha:.45, main:false});
  ink(g, 'NVIDIA GB300', BX+342, 129, 25, nv, P.gloss, 'left');
  ink(g, '950DT / GB300', 1730, 129, 23, on(b, 'r1'), P.gold, 'center');

  // Subtle vertical baseline at 0, fractional 0.25/0.50/0.75 hairlines, and 1.0x reference.
  g.line([BX, 196, BX, 756], P.axis, 1.2, .65*intro);
  for (const frac of [.25, .5, .75]) {
    g.line([BX+BW*frac, 196, BX+BW*frac, 756], P.axis, 1, .18*intro, false, false, true);
  }
  g.line([BX+BW, 196, BX+BW, 756], P.axis, 1, .38*intro, false, false, true);

  SPECS.forEach(([en, zh, pairText, ratio, ratioTex, c1, c2, show, c950, cgb, cr], i) => {
    const yc = 252+152*i;
    const rowA = ramp(f, 6+14*i, 28)*mix(.5, 1, on(b, 'table'));
    const lit = on(b, show), g950 = on(b, c950, 40), ggb = on(b, cgb, 40), r = on(b, cr, 42);
    // Clean spotlight dimming: active row at 1.0, neighbors quiet at 0.42 until all 4 resolve at r4.
    const nextCue = i < 3 ? SPECS[i+1][8] : '';
    const settled = nextCue ? on(b, nextCue, 30) : 0;
    const focus = mix(.38, 1, lit)*mix(1, .46, settled*(1-on(b, 'r4', 30)));

    ink(g, en, BX-30, yc-15, 27, rowA*focus, P.white, 'right');
    ink(g, zh, BX-30, yc+21, 21, rowA*focus, P.gloss, 'right');

    // Subtle cool blue→lightCyan full bar for NVIDIA GB300 (1.00× reference).
    g.rect([BX, yc-24, BW, 48], P.axis, 1.2, rowA*(1-ggb)*.6, true, true);
    if (ggb > .005) {
      gradBar(g, [BX, yc-24, BW*ggb, 48], P.blue, P.lightCyan, ggb*focus, {
        dir:'x', line:P.gloss, st:1.15, fillAlpha:.34, main:true,
      });
    }
    // Luminous warm adjacent-hue fraction bar for Ascend 950DT overlaid from the same zero origin.
    if (g950 > .005) {
      gradBar(g, [BX, yc-24, BW*ratio*g950, 48], c1, c2, g950*focus, {
        dir:'x', line:P.white, st:1.3, fillAlpha:.90, main:true,
      });
    }

    // Crisp direct numeric comparison beside the bar + LaTeX ratio on the right.
    ink(g, pairText, BX+BW+26, yc, 24, Math.max(g950, ggb)*focus, P.white, 'left', 'number');
    tex(g, `${col(i === 3 ? P.coral : P.gold, ratioTex)}`, 1730, yc, 38, {
      a:on(b, cr, 18)*focus, write:on(b, cr, 42),
    });
    if (i === 3 && r > .005) {
      surround(g, [1652, yc-34, 156, 68], P.gold, r, 1.5);
    }
  });

  cite(g, 'Fig 1b', intro);
}

// ── 1.4 / 1.5 shared Fig 1b Pareto Plane ────────────────────────────────────
// x: Per-User Speed 75–150 tps/user; y: Per-Chip Throughput 0–2.5k tps/chip.
// Bottom leaves (960, 831..843) and y=890..1080 100% pure black for question timer & subtitles.
const X0 = 510, X1 = 1600, Y0 = 696, Y1 = 176;
const px = (x:number) => X0+(x-75)/75*(X1-X0);
const py = (y:number) => Y0-y/2500*(Y0-Y1);
type Curve = [name:string, y100:number, k:number];
const GB300:Curve[] = [
  ['DS-V4-Pro 1.6T', 1650, .016],
  ['GLM-5.3 0.75T', 1610, .019],
  ['Kimi K3.1 2.8T', 1540, .014],
];
const GB200:Curve[] = [['a', 1180, .016], ['b', 1000, .018], ['c', 820, .020]];
const M4:Curve = ['M4', 1589, .0175];
const X100 = px(100);

function frontier([, y100, k]:Curve):XY[] {
  const pts:XY[] = [];
  for (let x = 75; x <= 150.001; x += 1.5) {
    const y = y100*Math.exp(-k*(x-100));
    if (y <= 2380) pts.push([px(x), py(y)]);
  }
  return pts;
}

function bandPoly(upper:Curve, lower:Curve, t:number):XY[] {
  const top = trace(frontier(upper), clamp(t));
  const bot = trace(frontier(lower), clamp(t)).slice().reverse();
  return top.length >= 2 && bot.length >= 2 ? [...top, ...bot] : [];
}

type PlaneReveal = {axes:number; g200:number; g300:number; line:number; peerDim?:number; g200Dim?:number};

function paretoPlane(g:Stage, r:PlaneReveal) {
  const {axes, g200, g300, line, peerDim = 1, g200Dim = 1} = r;
  // Quiet horizontal gridlines (1px P.axis at alpha 0.28) + sparse clean major tick labels (0, 1k, 2k).
  [0, 500, 1000, 1500, 2000, 2500].forEach((v, i) => {
    const y = py(v);
    if (i) g.line([X0+1, y, X1, y], P.axis, 1, (v%1000 === 0 ? .32 : .18)*axes);
    g.line([X0-(v%1000 === 0 ? 7 : 4), y, X0, y], P.white, v%1000 === 0 ? 1.5 : 1, axes);
    if (v%1000 === 0) ink(g, i ? (v/1000)+'k' : '0', X0-18, y, 21, axes, P.gloss, 'right', 'number');
  });
  // Crisp axes with minimal arrowheads.
  g.line([X0, Y0, X1+16, Y0], P.white, 2, axes, true, true);
  g.line([X0, Y0, X0, Y1-16], P.white, 2, axes, true, true);

  [75, 100, 125, 150].forEach(v => {
    g.line([px(v), Y0, px(v), Y0+7], P.white, 1.5, axes);
    ink(g, String(v), px(v), Y0+30, 21, axes, v === 100 ? P.gold : P.gloss, 'center', 'number');
  });
  ink(g, '单卡吞吐 (tps/chip)', X0, 126, 23, axes, P.white, 'left');
  // Right-aligned X-axis title keeps x=960, y=800..885 completely empty for the countdown ring.
  ink(g, '单用户速度 (tps/user)', X1, 760, 22, axes, P.gloss, 'right');

  // Quiet dashed GB200 baselines.
  GB200.forEach((c, i) => {
    const pts = trace(frontier(c), clamp(g200*1.15-.08*i));
    g.path(pts, P.gloss, 1.8, (g200 > 0 ? .58 : 0)*g200Dim, true, true);
  });
  ink(g, 'GB200', px(138), py(620)+18, 20, g200*.75*g200Dim, P.gloss, 'left');

  // Subtle shaded GB300 Pareto envelope for depth (zero glow) + crisp cyan peer curves.
  if (g300 > .05) {
    const band = bandPoly(GB300[0], GB300[2], g300);
    if (band.length >= 4) {
      g.poly(band, {fill:P.lightCyan, fill2:P.blue, a:g300*peerDim, fillAlpha:.11, main:false});
    }
  }
  GB300.forEach((c, i) => {
    const pts = trace(frontier(c), clamp(g300*1.15-.08*i));
    g.path(pts, P.lightCyan, 2.4, (g300 > 0 ? .90 : 0)*peerDim, true, false);
  });
  // Directly attached GB300 peer labels cleanly stacked on the right (y spaced by 34px, zero overlap).
  const peerLabelY = [py(1650)-16, py(1420), py(1180)+8];
  ink(g, 'GB300', X1+16, peerLabelY[0]-36, 21, g300*peerDim, P.white, 'left');
  GB300.forEach(([name], i) => {
    ink(g, name, X1+16, peerLabelY[i], 20, g300*peerDim, P.lightCyan, 'left', 'number');
  });

  // Clean vertical dashed golden latency target at 100 tps/user.
  if (line > .005) {
    g.line([X100, Y0, X100, Y1+12], P.gold, 1.8, line, false, true, true);
    ink(g, '100 tps/user', X100+14, Y1+20, 21, line, P.gold, 'left', 'number');
  }
}

// ── 1.4: ascend_950dt_matches_gb300_question (kind=question, holdFrames=180) ──
export function puzzle(g:Stage, b:Clock) {
  const f = b.frame;
  paretoPlane(g, {
    axes:ramp(f, 12, 36),
    g200:ramp(f, at(b, 'striking'), 84),
    g300:ramp(f, at(b, 'emerges'), 84),
    line:on(b, 'hundred'),
  });

  // Left: Minimalist floating hardware-deficit recap directly on pure black (luminous gradient mini-bars).
  const chips:readonly [string, string, number, string, string][] = [
    ['hbm', 'HBM Cap   0.50×', .50, P.coral, P.orange],
    ['bw', 'HBM BW    0.50×', .50, P.coral, P.orange],
    ['fp4', 'FP4 Peak  0.13×', .133, P.orange, P.gold],
  ];
  chips.forEach(([cue, label, frac, c1, c2], i) => {
    const a = on(b, cue), y = 220+80*i;
    if (a <= .002) return;
    ink(g, label, 126, y, 22, a, c1, 'left', 'number');
    g.rect([126, y+20, 278, 10], P.axis, .8, .35*a, false);
    gradBar(g, [126, y+20, 278*frac*a, 10], c1, c2, a, {
      dir:'x', line:P.white, st:.8, fillAlpha:.90, main:false,
    });
  });

  const m = on(b, 'm4'), big = on(b, 'size');
  if (m > .005) {
    ink(g, 'MiniMax-M4 (950DT)', 265, 492, 22, m, P.white);
    tex(g, `${col(P.gold, '2.74\\,\\text{T}')}`, 265, 562, 60, {a:on(b, 'size', 18), write:on(b, 'size', 44)});
    ink(g, '总参数', 265, 618, 21, big, P.gloss);
  }

  // Quiet golden '?' hovering cleanly at (100 tps/user, 1,589 tps/chip) — zero glow!
  const q = on(b, 'how'), yTarget = py(1589);
  if (q > .005) {
    const breathe = .5+.5*Math.sin((f-at(b, 'how'))/20);
    g.dot(X100, yTarget, 29, P.bg, q);
    g.path(arc(X100, yTarget, 29+2.5*breathe, 0, 2*Math.PI, 44), P.gold, 2.2, q, true);
    ink(g, '?', X100, yTarget, 34, q, P.gold, 'center', 'question');
  }
  const match = on(b, 'match');
  if (match > .005) {
    GB300.forEach(c => g.path(frontier(c), P.lightCyan, 3.4, .5*match));
  }

  cite(g, 'Fig 1b', ramp(f, 12, 36), 1820, 126);
}

// ── 1.5: ascend_950dt_1589_tps_reveal ───────────────────────────────────────
export function reveal(g:Stage, b:Clock) {
  const f = b.frame;
  const beatDim = mix(1, .35, on(b, 'beats', 28)*off(b, 'matches', 28));
  paretoPlane(g, {axes:1, g200:1, g300:1, line:1, g200Dim:beatDim});

  // Crisp coral curve for MiniMax-M4 on Ascend 950DT shooting past all GB200 baselines.
  const draw = ramp(f, at(b, 'm4'), Math.max(30, at(b, 'hits')-at(b, 'm4')));
  const m4Pts = frontier(M4), part = trace(m4Pts, draw);
  const curveA = clamp(draw*8), pin = on(b, 'hits');
  if (part.length >= 2) {
    g.path(part, P.coral, 3.8, curveA, true, false);
    if (draw < .99 && pin <= .005) {
      const tip = along(m4Pts, draw);
      accentDot(g, tip[0], tip[1], 6.5, P.gold, curveA, 6);
    }
  }

  // Exact landing point (100 tps/user, 1,589 tps/chip) + single restrained focal glow (glow = 6.5).
  const y1589 = py(1589);
  if (pin > .005) {
    g.line([X0, y1589, X100-8, y1589], P.gold, 1.2, .65*pin, false, false, true);
    g.dot(X0, y1589, 3.8, P.gold, pin);
    accentDot(g, X100, y1589, 7.6, P.gold, pin, 6.5);
    // Clean callout cleanly above-right of the pinned dot with 1.5px Manim SurroundingRectangle.
    const bx = X100+26, by = y1589-92;
    g.line([X100+8, y1589-8, bx+10, by+52], P.gold, 1.4, pin);
    surround(g, [bx, by, 250, 52], P.gold, pin, 1.5);
    ink(g, '1,589 tps/chip', bx+125, by+26, 26, pin, P.gold, 'center', 'number');
  }

  // Spotlight checks next to each named GB300 peer on the right.
  const peerLabelY = [py(1650)-16, py(1420), py(1180)+8];
  (['ds', 'glm', 'kimi'] as const).forEach((cue, i) => {
    const ca = on(b, cue);
    if (ca > .005) check(g, X1-12, peerLabelY[i], 14, P.gold, ca);
  });

  // Left: Clean floating hero count-up + phase-swapped checklist → luminous gradient comparison bars.
  const countT = ramp(f, at(b, 'hits'), 66), heroA = on(b, 'speed');
  if (heroA > .005) {
    ink(g, counted(1589, countT), 265, 228, 86, heroA, P.gold, 'center', 'number');
    ink(g, 'tps/chip (Ascend 950DT)', 265, 300, 22, heroA, P.white, 'center', 'number');
  }

  // Phase 1 checkmarks fade cleanly to 0 with 10f separation BEFORE Phase 2 utilization bars appear.
  const checksOut = 1-ramp(f, at(b, 'peak')-26, 16);
  const beatsA = on(b, 'beats')*checksOut, matchA = on(b, 'matches')*checksOut;
  if (beatsA > .005) {
    check(g, 118, 412, 15, P.green, beatsA);
    ink(g, 'Beats All GB200', 148, 412, 22, beatsA, P.white, 'left');
  }
  if (matchA > .005) {
    check(g, 118, 464, 15, P.green, matchA);
    ink(g, 'Matches GB300 Peers', 148, 464, 22, matchA, P.white, 'left');
  }

  // Phase 2: Stark luminous gradient bar comparison (0.13× datasheet FP4 vs ≈ 1.0× delivered throughput).
  const pk = on(b, 'peak'), ut = on(b, 'util');
  if (pk > .005) {
    ink(g, 'FP4 峰值 0.13×', 118, 424, 21, pk, P.coral, 'left', 'number');
    g.rect([118, 446, 300, 26], P.axis, 1, .35*pk, false);
    gradBar(g, [118, 446, 300*(2/15)*pk, 26], P.coral, P.orange, pk, {
      dir:'x', line:P.white, st:1.2, fillAlpha:.90, main:false,
    });

    ink(g, '实测吞吐 ≈ 1.00× GB300', 118, 514, 21, pk, P.green, 'left', 'number');
    gradBar(g, [118, 536, 300*pk, 32], P.cyan, P.green, pk, {
      dir:'x', line:P.white, st:1.3, fillAlpha:.88, main:false,
    });
  }
  tex(g, `${col(P.coral, '0.13\\times')} \\;\\longrightarrow\\; ${col(P.green, '\\approx 1.0\\times')}`,
    265, 642, 32, {a:on(b, 'util', 18), write:on(b, 'util', 46)});
  ink(g, '有效利用率', 265, 694, 22, ut, P.gold);

  cite(g, 'SemiAnalysis InferenceX (Fig 1b)', heroA, 1820, 854);
}
