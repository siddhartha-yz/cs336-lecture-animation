// Act 1.10–1.12 · Cinema v3: volumetric compute ledger with glowing loss ribbon, non-saturating RL scaling cone, and 3D isometric roadmap.
import {drawCurve3D, drawGrid3D, makeCam3D, type Cam3D, type Vec3} from '../../cinema3d';
import {
  Clock, Stage, P, along, at, check, clamp, col, ink, lin, mix, on, ramp, sCtl, tex, trace, type XY,
} from './kit';

const proj = (cam:Cam3D, p:Vec3):XY => { const q = cam.project(p); return [q.x, q.y]; };

// ── 1.10 ────────────────────────────────────────────────────────────────────
// Unified compute scale: Pre-Training = 980 px (100%), Mid-Training = 196 px (20%), Post-Training = 206 px (21%).
const LX = 230, LY = 514, LH = 84, UNIT = 9.8, SEP = 8;
const PRE = 100*UNIT, MID = 20*UNIT, POST = 21*UNIT;
const MIDX = LX+PRE+SEP, POSTX = MIDX+MID+SEP, LEND = POSTX+POST;
function loss(u:number) { return .25+.75*Math.pow(1+12*u, -.55); }

export function ledger(g:Stage, b:Clock) {
  const f = b.frame, frame = ramp(f, 10, 40);
  g.camera(mix(1, 1.018, lin(f, 0, b.row.frames)), 0, 0, [960, 480]);

  const pre = ramp(f, at(b, 'pre'), 195);
  const mid = ramp(f, at(b, 'p20')-40, 70);
  const post = ramp(f, at(b, 'p21')-40, 70);

  // Dashed empty slots before each compute phase fills.
  g.rect([LX, LY, PRE, LH], P.axis, 1.5, frame*(1-pre), true, true);
  g.rect([MIDX, LY, MID, LH], P.axis, 1.5, on(b, 'mid')*(1-mid), true, true);
  g.rect([POSTX, LY, POST, LH], P.axis, 1.5, on(b, 'post')*(1-post), true, true);

  // Volumetric gradient ledger bars.
  if (pre > .005) g.gradRect([LX, LY, PRE*pre, LH], P.blue, P.cyan, {a:.9*clamp(pre*4), line:P.lightCyan, st:1.4, glow:8*pre});
  if (mid > .005) g.gradRect([MIDX, LY, MID*mid, LH], P.cyan, P.green, {a:.92*clamp(mid*4), line:P.white, st:1.4, glow:10*mid});
  if (post > .005) g.gradRect([POSTX, LY, POST*post, LH], P.gold, P.orange, {a:.94*clamp(post*4), line:P.white, st:1.5, glow:12*post});

  ink(g, 'Pre-Training · 预训练 · 100%', LX+PRE/2, LY+LH/2, 30, clamp((pre-.7)/.3), P.white);
  ink(g, '24K Sparse Attention from Scratch · 24K 稀疏注意力从零起步', LX+PRE/2, 636, 24, on(b, 'k24'), P.cyan);

  ink(g, 'Mid-Training · 中训', MIDX+MID/2, 636, 25, on(b, 'mid'), P.white);
  tex(g, `${col(P.green, '20\\%')}`, MIDX+MID/2, 686, 40, {a:on(b, 'p20', 18), write:on(b, 'p20', 44), glow:8});

  ink(g, 'Post-Training RL + MOPD · 后训练', POSTX+POST/2, 466, 25, on(b, 'post'), P.white);
  tex(g, `${col(P.gold, '21\\%')}`, POSTX+POST/2, 418, 40, {a:on(b, 'p21', 18), write:on(b, 'p21', 44), glow:10});

  // Sweeping zoom-ribbon dropping from Mid-Training bar into its 3 stage pills.
  const stg = on(b, 'stages');
  if (stg > .005) {
    g.zoomRibbon([MIDX+20, MIDX+MID-20, LY+LH+2], [MIDX+MID/2-210, MIDX+MID/2+210, 738], P.green, {
      fill2:P.cyan, a:stg, fillAlpha:.18, t:stg,
    });
  }
  ([['k192', '192K'], ['m1', '1M'], ['sft', 'SFT']] as const).forEach(([cue, s], i) => {
    const a = on(b, cue), x = MIDX+MID/2-210+150*i;
    if (a <= .002) return;
    g.glass([x, 740, 120, 56], P.green, .48*a, 8*a);
    g.gradRect([x+2, 742, 116, 4], P.green, P.lightCyan, {a:.9*a, line:P.green, st:0});
    ink(g, s, x+60, 768, 26, a, P.white, 'center', 'number');
    if (i < 2) g.line([x+124, 768, x+146, 768], P.green, 2, a, true);
  });
  ink(g, '3 Stages · 3 个阶段', MIDX+MID/2-238, 768, 23, stg, P.green, 'right');

  // Top · Dual-layer glowing Training Loss curve with shaded area polygon riding above the ledger.
  const u = clamp((PRE*pre+(MID+SEP)*mid+(POST+SEP)*post)/(LEND-LX));
  const pts:XY[] = [];
  for (let i = 0; i <= 84; i++) {
    const t = i/84;
    pts.push([LX+(LEND-LX)*t, 376-(loss(t)-.25)/.75*184]);
  }
  g.line([LX, 376, LEND, 376], P.axis, 1.2, .65*frame);
  g.line([LX, 376, LX, 174], P.axis, 1.2, .65*frame);
  const led = on(b, 'ledger');
  ink(g, 'Training Loss · 全程平滑训练损失', LX+16, 168, 24, led, P.lightCyan, 'left');

  const vis = trace(pts, u);
  if (vis.length >= 2 && led > .005) {
    const last = vis[vis.length-1];
    g.poly([[LX, 376], ...vis, [last[0], 376]], {fill:P.lightCyan, fill2:P.bg, a:led, fillAlpha:.18});
    g.path(vis, P.lightCyan, 3.6, led, true, false, 12);
    g.dot(last[0], last[1], 7.5, P.lightCyan, led, true, 14);
    g.dot(last[0], last[1], 3, P.white, led);
  }

  // Zero loss spikes verification plaque (wide padding so right edge has generous clearance).
  const z = on(b, 'zero');
  if (z > .005) {
    g.glass([1236, 152, 404, 72], P.green, .48*z, 12*z);
    g.gradRect([1238, 154, 400, 4], P.green, P.gold, {a:.92*z, line:P.green, st:0});
    check(g, 1262, 188, 20, P.green, z, 10);
    ink(g, '0 Loss Spikes · 0 次损失尖峰', 1300, 188, 23, z, P.white, 'left');
  }
  // Summary compute ratio formula at bottom-left.
  tex(g, `${col(P.cyan, '100\\%')} + ${col(P.green, '20\\%')} + ${col(P.gold, '21\\%')}`,
    450, 768, 34, {a:on(b, 'p21', 18), write:on(b, 'p21', 46), glow:10});
}

// ── 1.11 ────────────────────────────────────────────────────────────────────
const SX0 = 270, SX1 = 1480, SY0 = 754, SY1 = 212;
const sx = (v:number) => SX0+v/100*(SX1-SX0);
const sy = (v:number) => SY0-(v-50)/20*(SY0-SY1);
const RUNS:readonly [number, number][] = [
  [1, 53], [10, 55.2], [20, 56.9], [30, 58.3], [40, 59.5], [50, 60.6],
  [60, 61.6], [70, 62.5], [80, 63.4], [90, 64.2], [100, 65],
];

export function scaling(g:Stage, b:Clock) {
  const f = b.frame, axes = ramp(f, 10, 40);
  g.camera(mix(1, 1.02, lin(f, 0, b.row.frames)), 0, 0, [960, 480]);

  // Axes with crisp arrowheads and subtle gridlines.
  g.line([SX0, SY0, SX1+248, SY0], P.white, 2.2, axes, false, true);
  g.line([SX0, SY0, SX0, SY1-14], P.white, 2.2, axes, false, true);
  g.path([[SX1+248, SY0], [SX1+234, SY0-7], [SX1+234, SY0+7], [SX1+248, SY0]], P.white, 2, axes);
  g.path([[SX0, SY1-14], [SX0-7, SY1], [SX0+7, SY1], [SX0, SY1-14]], P.white, 2, axes);

  [50, 55, 60, 65, 70].forEach(v => {
    const yy = sy(v);
    if (v > 50) g.line([SX0+1, yy, SX1, yy], P.axis, 1, .3*axes);
    g.line([SX0-8, yy, SX0, yy], P.white, 1.5, axes);
    ink(g, String(v), SX0-20, yy, 22, axes, P.gloss, 'right', 'number');
  });
  if (on(b, 'past60') > .005) {
    g.line([SX0+1, sy(60), SX1, sy(60)], P.gold, 2.2, on(b, 'past60'), false, true, true, 8);
  }
  const ticks:readonly [number, string][] = [[1, 'x1'], [20, 'x20'], [40, 'x40'], [60, 'x60'], [80, 'x100'], [100, 'x100']];
  ticks.forEach(([v, cue]) => {
    g.line([sx(v), SY0, sx(v), SY0+8], P.white, 1.5, axes);
    ink(g, v+'×', sx(v), SY0+34, 22, mix(.45, 1, on(b, cue))*axes, P.white, 'center', 'number');
  });
  ink(g, 'Relative RL Compute · 相对 RL 算力倍数', (SX0+SX1)/2, 834, 24, on(b, 'rel'), P.white);
  ink(g, 'Composite Benchmark Index · 综合基准指数', SX0, 166, 25, on(b, 'index'), P.white, 'left');

  // Pen position advances smoothly through the spoken multiples.
  const keys:readonly [string, number][] = [['x1', 1], ['x20', 20], ['x40', 40], ['x60', 60], ['x100', 100]];
  let pen = 0;
  for (let i = 0; i < keys.length; i++) {
    const [cue, v] = keys[i], start = at(b, cue);
    if (i === 0) pen = v*ramp(f, start-20, 20);
    else { const [pc, pv] = keys[i-1]; pen = Math.max(pen, mix(pv, v, ramp(f, at(b, pc), start-at(b, pc)))); }
  }
  const pts:XY[] = RUNS.map(([x, y]) => [sx(x), sy(y)]);
  const visible:XY[] = [];
  for (let i = 0; i < pts.length; i++) {
    if (RUNS[i][0] <= pen) visible.push(pts[i]);
    else {
      if (i && pen > RUNS[i-1][0]) {
        const k = (pen-RUNS[i-1][0])/(RUNS[i][0]-RUNS[i-1][0]);
        visible.push([mix(pts[i-1][0], pts[i][0], k), mix(pts[i-1][1], pts[i][1], k)]);
      }
      break;
    }
  }

  // Shaded coral area ribbon + glowing curve + radiant nodes.
  if (visible.length >= 2) {
    const last = visible[visible.length-1];
    g.poly([[visible[0][0], SY0], ...visible, [last[0], SY0]], {fill:P.coral, fill2:P.bg, a:1, fillAlpha:.22});
    g.path(visible, P.coral, 4.2, 1, true, false, 14);
    g.dot(last[0], last[1], 8, P.gold, 1, true, 16);
    g.dot(last[0], last[1], 3.2, P.white, 1);
  }
  RUNS.forEach(([x], i) => {
    const a = clamp((pen-x)/3+1);
    if (a <= .005) return;
    g.dot(pts[i][0], pts[i][1], 7, P.coral, a, true, 8*a);
    g.dot(pts[i][0], pts[i][1], 2.8, P.white, a);
  });

  ink(g, 'Small Scale · 小规模', 420, 694, 22, on(b, 'x20'), P.gloss, 'left');
  ink(g, 'Large Scale · 大规模', 1200, 536, 22, on(b, 'x60'), P.gloss, 'center');
  ink(g, 'No Saturation · 尚无饱和迹象', 1460, 290, 25, on(b, 'sat'), P.gold, 'right');
  tex(g, `${col(P.coral, '1\\times')} \\longrightarrow ${col(P.gold, '100\\times')}`,
    540, 258, 36, {a:on(b, 'x100', 18), write:on(b, 'x100', 46), glow:10});

  // Unexplored golden compute frontier band & glowing dashed projection cone.
  const band = on(b, 'unexplored'), dash = on(b, 'dashed'), buy = on(b, 'buying');
  if (band > .005) {
    g.gradRect([1502, SY1, 222, SY0-SY1], P.gold, P.bg, {dir:'y', a:.22*band, line:P.gold, st:1.4, glow:8*band});
    ink(g, 'Unexplored', 1613, 668, 25, band, P.gold);
    ink(g, '未探索算力区', 1613, 710, 22, band, P.white);
  }
  const projPts:XY[] = [];
  const projUpper:XY[] = [], projLower:XY[] = [];
  for (let i = 0; i <= 20; i++) {
    const v = 100+17.5*i/20;
    const baseY = 65+.12*(v-100);
    projPts.push([sx(v), sy(baseY)]);
    projUpper.push([sx(v), sy(baseY+.045*(v-100))]);
    projLower.push([sx(v), sy(baseY-.035*(v-100))]);
  }
  const tDash = ramp(f, at(b, 'dashed'), 62);
  if (tDash > .01) {
    const shown = trace(projPts, tDash);
    const up = trace(projUpper, tDash), lo = trace(projLower, tDash).slice().reverse();
    if (up.length >= 2 && lo.length >= 2) {
      g.poly([...up, ...lo], {fill:P.gold, fill2:P.orange, a:dash, fillAlpha:.18});
    }
    g.path(shown, P.gold, mix(3.4, 5, buy), dash, true, true, 14*mix(.5, 1, buy));
    if (shown.length >= 2) {
      const [x1, y1] = shown[shown.length-2], [x2, y2] = shown[shown.length-1];
      g.line([x1, y1, x2, y2], P.gold, mix(3.4, 5, buy), dash*ramp(f, at(b, 'dashed')+40, 20), true, true, false, 12);
    }
  }

  // Two levers buying extra frontier compute, connected via glowing Bézier curves.
  ([
    ['serving', 'Serving Efficiency · 推理效率', 588, P.cyan],
    ['synth', 'Task Synthesis · 任务合成', 670, P.lightCyan],
  ] as const).forEach(([cue, s, y, c]) => {
    const a = on(b, cue);
    if (a <= .002) return;
    g.glass([1018, y, 424, 64], c, .44*a, 8*a);
    g.gradRect([1018, y, 7, 64], c, P.gold, {a:.92*a, line:c, st:0});
    ink(g, s, 1234, y+32, 24, a, P.white);
  });
  const ext = on(b, 'extra');
  if (ext > .005) {
    const [p0, c1, c2, p1] = sCtl([1446, 650], [1602, 412]);
    g.bezier(p0, c1, c2, p1, P.gold, {st:2.8, a:.9*ext, t:ext, arrow:true, glow:12});
  }
}

// ── 1.12 ────────────────────────────────────────────────────────────────────
// 3D isometric architectural ascent + 6 glowing Cinema v3 stage plaques + Part 2 portal, pushing into Act 2 at 'enter'.
const STEPS:readonly [string, string, string, string, string][] = [
  ['a2', 'Act 2 · MSA2', '稀疏注意力四大机制', P.cyan, P.blue],
  ['a3', 'Act 3 · Vision · Muon · FP4 QAT', '原生多模态 · 10 步 Muon · 视觉路由', P.lightCyan, P.cyan],
  ['a4', 'Act 4 · Roofline · 4 KiB SSD', '硬件 Roofline 与 4 KiB 页对齐', P.green, P.cyan],
  ['a5', 'Act 5 · Training Infrastructure', '大规模稀疏训练底座与容错', P.gold, P.green],
  ['a67', 'Act 6 · Supernode · MFlashKV', '国产超节点 · AFD 解耦与异步卸载', P.orange, P.gold],
  ['a67', 'Act 7 · Power Wall · MegaEngine', '直抵功耗墙 · 24K→1M 全景演进', P.coral, P.orange],
];

const SW = 492, SH = 82;
const stepX = (i:number) => 758+82*i;
const stepY = (i:number) => 756-94*i;

export function roadmap(g:Stage, b:Clock) {
  const f = b.frame, intro = ramp(f, 0, 40);
  const push = ramp(f, at(b, 'enter')-56, 74);
  if (push > 0) g.camera(1+.16*push, 0, 0, [stepX(0)+SW/2, stepY(0)+SH/2]);

  // Left · 3D Perspective Five-Layer Architectural Tower mirroring the 6 Part 1 acts.
  const yaw = mix(-.76, -.44, lin(f, 0, b.row.frames));
  const cam = makeCam3D({yaw, pitch:.34, dist:6.7, cx:410, cy:560, scale:860, target:[0, 0, 1.15]});
  drawGrid3D(g, cam, {
    xRange:[-1.5, 1.5], yRange:[-1.5, 1.5], z:0, stepX:.5, stepY:.5,
    color:P.blue, borderColor:P.cyan, a:.26*intro, borderAlpha:.72*intro,
  });

  // Left title header above the 3D architectural stack.
  ink(g, 'Part 1 · 上集全景路线', 130, 146, 44, on(b, 'part1'), P.white, 'left');
  ink(g, 'Sections 1–5 · 技术报告第 1 至第 5 章（78 Pages）', 130, 202, 24, on(b, 'sections'), P.gloss, 'left');
  const ruleW = 360*on(b, 'report', 44);
  g.line([130, 232, 130+ruleW, 232], P.gold, 2.2, on(b, 'report'), false, true, false, 10);

  // Render the 6 3D glowing translucent slabs + right-hand architectural plaques + Bézier tethers.
  STEPS.forEach(([cue, en, zh, c1, c2], i) => {
    const a = ramp(f, at(b, cue)+(i === 5 ? 36 : 0), 28);
    const z = .18+i*.34;
    const hw = 1.08-.05*i, hd = .86-.04*i;
    const p00 = proj(cam, [-hw, -hd, z]), p10 = proj(cam, [hw, -hd, z]);
    const p11 = proj(cam, [hw, hd, z]), p01 = proj(cam, [-hw, hd, z]);
    g.poly([p00, p10, p11, p01], {
      fill:P.blue,
      fill2:P.bg,
      line:P.axis,
      st:1,
      a:.34*(1-a)*intro,
      fillAlpha:.1,
    });
    if (a > .005) {
      g.poly([p00, p10, p11, p01], {
        fill:c1,
        fill2:P.bg,
        line:c1,
        st:2,
        a:a*intro,
        fillAlpha:.36,
        glow:10*a,
      });
    }

    // Right-hand plaque & glowing Bézier tether from the 3D slab's right corner.
    const x = stepX(i), y = stepY(i);
    if (a > .005) {
      const anchor = proj(cam, [hw, 0, z]);
      g.bezier(anchor, [mix(anchor[0], x, .45), anchor[1]], [mix(anchor[0], x, .6), y+SH/2], [x-8, y+SH/2], c1, {
        st:1.8, a:.72*a, t:a, glow:6,
      });
    }
    g.rect([x, y, SW, SH], P.axis, 1.4, ramp(f, 4+10*i, 28)*(1-a), true, true);
    if (a > .005) {
      g.glass([x, y, SW, SH], c1, .46*a, 10*a);
      g.gradRect([x, y, 8, SH], c1, c2, {a:.95*a, line:c1, st:0});
      ink(g, en, x+24, y+28, 22, a, P.white, 'left');
      ink(g, zh, x+24, y+61, 20, a, P.gloss, 'left');
    }
  });

  // Top dashed purple Part 2 portal floating above Act 7.
  const gate = on(b, 'part2');
  if (gate > .005) {
    const zTop = .18+6*.34;
    const ring:Vec3[] = [[-.76, -.6, zTop], [.76, -.6, zTop], [.76, .6, zTop], [-.76, .6, zTop], [-.76, -.6, zTop]];
    drawCurve3D(g, cam, ring, P.purple, {st:2.2, a:.9*gate, dashed:true, glow:10});
    const gx = stepX(5), gy = stepY(6);
    g.glass([gx, gy, SW, SH], P.purple, .32*gate, 10*gate);
    g.rect([gx, gy, SW, SH], P.purple, 2, gate, true, true);
    ink(g, 'Part 2 · 下集预告', gx+24, gy+28, 22, gate, P.purple, 'left');
    ink(g, 'MSynth · 28 Experts · MOPD · Forge', gx+24, gy+61, 20, gate, P.white, 'left');
  }
}
