// Act 6.11–6.12: AFD companion optimizations (cross-micro-batch shared expert fusion, INT8 combine, two-level balance)
// and eliminated stalls hitting the 3D TDP power wall bridging into Act 7.
import {drawAxes3D, drawCurve3D, drawGrid3D, drawSurfaces3D, makeCam3D, type Cam3D, type Vec3} from '../../cinema3d';
import {
  C_ATT, C_COMM, C_FFN, P, at, cell, check, clamp, dial, hCtl, hPath, heading, ink, intervals,
  lin, mix, on, ramp, sCtl, stream, type Draw, type XY,
} from './kit';

const proj = (cam:Cam3D, p:Vec3):XY => { const q = cam.project(p); return [q.x, q.y]; };

// ── 6.11 ────────────────────────────────────────────────────────────────────
export const sharedExpert:Draw = (g, b) => {
  const f = b.frame;
  const intro = clamp(f/18);
  heading(g, 'AFD Companion Optimizations · §3.3.3', '跨微批共享专家融合、INT8 Combine 与两级均衡', intro);

  // Stagger ramps cleanly along spoken beats (several cut.json cues share frame 1440).
  const fusion = on(b, 'fusion', 36);
  const local = on(b, 'local', 42);
  const remote = on(b, 'remote', 38);
  const disp = on(b, 'dispatch', 38);
  const ffn = ramp(f, at(b, 'dispatch')+64, 42);
  const comb = ramp(f, at(b, 'dispatch')+124, 42);
  const next = ramp(f, at(b, 'dispatch')+165, 42);
  const inputs = ramp(f, at(b, 'dispatch')+190, 40);
  const fuse = ramp(f, at(b, 'dispatch')+310, 66);
  const gemm = ramp(f, at(b, 'ffn')-24, 46);
  const reads = ramp(f, at(b, 'ffn')+24, 44);
  const small = ramp(f, at(b, 'ffn')+138, 44);
  const int8 = ramp(f, at(b, 'int8')-36, 44);
  const halve = on(b, 'halve', 56);
  const bal = on(b, 'balance', 44);
  const run = on(b, 'runtime', 44);

  // ── Upper Arch: Remote Routed Expert Path (Dispatch -> EP16 FFN -> INT8 Combine) ──
  const UY = 248, NODE_W = 248, NODE_H = 54;
  const UX = [520, 960, 1400];
  ink(g, 'Remote Routed Path · 远端路由专家', 120, 184, 24, Math.max(intro*.35, remote), C_FFN, 'left');

  const routeNodes = [
    {label:'Dispatch · 分发', a:disp, c1:P.purple, c2:P.magenta},
    {label:'EP16 FFN · 计算', a:ffn, c1:P.purple, c2:P.magenta},
    {label:'INT8 Combine · 汇聚', a:comb, c1:P.orange, c2:P.gold},
  ] as const;

  routeNodes.forEach(({label, a, c1, c2}, i) => {
    const x = UX[i]-NODE_W/2;
    if (a > 0) {
      cell(g, [x, UY-NODE_H/2, NODE_W, NODE_H], c1, c2, label, a,
        {size:21, labelInk:i === 2 ? P.bg : P.white, glow:8*a});
    } else {
      g.rect([x, UY-NODE_H/2, NODE_W, NODE_H], P.axis, 1.4, .28*intro, false, true);
    }
    if (i < 2 && routeNodes[i+1].a > 0) {
      const aL = routeNodes[i+1].a;
      const p0:XY = [UX[i]+NODE_W/2+4, UY], p1:XY = [UX[i+1]-NODE_W/2-4, UY];
      const [a0, c01, c02, a1] = hCtl(p0, p1);
      g.bezier(a0, c01, c02, a1, C_FFN, {st:2.8, a:aL, t:aL, arrow:true, glow:6*aL});
      stream(g, f, at(b, 'dispatch')+40+i*50, hPath(p0, p1, 20), 66, 2, P.magenta, aL, 5);
    }
  });

  // Upper path sweeps down into the golden Next-Layer sync node.
  const SYNC:XY = [1696, 444];
  if (next > 0) {
    const [p0, c1, c2, p1] = sCtl([UX[2]+NODE_W/2+4, UY], [SYNC[0], SYNC[1]-18]);
    g.bezier(p0, c1, c2, p1, C_COMM, {st:3, a:next, t:next, arrow:true, glow:8*next, main:true});
    stream(g, f, at(b, 'dispatch')+180, [p0, [1640, UY], [SYNC[0], 310], [SYNC[0], SYNC[1]-18]], 78, 2, P.gold, next, 5);
    g.dot(SYNC[0], SYNC[1], 13, P.gold, next, true, 16*next);
    g.dot(SYNC[0], SYNC[1], 4.5, P.white, next);
    ink(g, 'Next Layer', SYNC[0], SYNC[1]+42, 22, next, P.gold);
    ink(g, '下一层汇合', SYNC[0], SYNC[1]+84, 20, next, P.gloss);
  }

  // ── Lower Hero Stage: Local Shared Expert Cross-Micro-Batch Fusion ──
  const MX = 120, MY_LIST = [368, 444, 520];
  const LX = 600, LY = 348, LW = 860, LH = 192;

  // Attention rank local shared-expert frame (skeleton visible early!).
  g.rect([LX, LY, LW, LH], local > .1 ? P.green : P.axis, 2.2, Math.max(intro*.5, local), true, local < .1, 12*gemm);
  ink(g, 'Local Shared Expert (On Attention Rank) · 本地常驻共享专家', LX+26, LY+30, 24, Math.max(intro*.5, local), P.green, 'left');

  // Three micro-batch inputs converge via glowing S-lanes + zoomRibbon into ONE fused GEMM!
  const inA = Math.max(intro*.35, Math.max(fusion*.6, inputs));
  MY_LIST.forEach((my, i) => {
    cell(g, [MX, my-20, 176, 40], P.blue, C_ATT, `Micro-Batch ${i+1}`, inA, {size:20});
    const laneA = Math.max(inA*.4, fuse);
    const [p0, c1, c2, p1] = hCtl([MX+180, my], [LX-6, 444+(i-1)*18]);
    g.bezier(p0, c1, c2, p1, C_ATT, {st:2.5, a:laneA, t:Math.max(.35, fuse), arrow:i === 1, glow:8*fuse});
    if (fuse > .1) {
      stream(g, f, at(b, 'dispatch')+310+i*18, hPath([MX+180, my], [LX-6, 444+(i-1)*18], 24), 66, 2, C_ATT, fuse, 5);
    }
  });
  ink(g, 'Fuse Across Micro-Batches · 跨微批汇聚', 450, 566, 22, Math.max(fusion*.5, fuse), C_ATT);

  // Single fused GEMM bar inside the local shared expert (dark ink on bright green->cyan gradient).
  if (gemm > 0) {
    intervals(g, [LX+26, LY+68, LW-52, 64], 6, gemm, {
      c1:P.green, c2:P.cyan, hi1:P.green, hi2:P.lightCyan, base:.45, lit:() => .92, glow:12,
    });
    ink(g, '1 Fused Large GEMM · 合并为单次大矩阵乘', LX+LW/2, LY+100, 24, gemm, P.bg, 'center', 'anchor', 700);
    // Handoff to Next Layer sync node.
    const [p0, c1, c2, p1] = hCtl([LX+LW+6, 444], [SYNC[0]-18, SYNC[1]]);
    g.bezier(p0, c1, c2, p1, P.green, {st:3.2, a:gemm, t:gemm, arrow:true, glow:10*gemm, main:true});
  }
  if (reads > 0) {
    check(g, LX+240, LY+162, 18, P.green, reads);
    ink(g, 'Amortizes Weight Reads · 大幅摊薄权重读取', LX+268, LY+162, 22, reads, P.green, 'left');
  }

  // ── Bottom Rail: Three Companion Levers (optical bars, zero flat glass cards) ──
  g.line([120, 620, 1800, 620], P.axis, 1.2, .5*Math.max(intro*.3, small));

  // Lever 1: Small-Batch MSA2 Kernels.
  const YL = 690;
  if (small > 0) {
    ink(g, '01 · Small-Batch MSA2', 120, YL-26, 24, small, C_ATT, 'left');
    intervals(g, [120, YL, 460, 34], 8, small, {c1:P.blue, c2:C_ATT, hi1:P.cyan, hi2:P.green, base:.35, lit:i => i < 6 ? .88 : .3, glow:8});
    ink(g, '小批饱和调优注意力核', 120, YL+62, 21, small, P.gloss, 'left');
  }

  // Lever 2: INT8 Combine halving traffic from 16-bit -> 0.5×!
  if (int8 > 0) {
    const CX = 700, CW = 480;
    ink(g, '02 · INT8 Combine', CX, YL-26, 24, int8, C_COMM, 'left');
    // 16-bit ghost frame vs shrinking INT8 gradient bar (physically halves on `halve`!).
    g.rect([CX, YL, CW, 34], P.axis, 1.5, int8*.75, true, true);
    const wInt = CW*mix(1, .5, halve);
    cell(g, [CX, YL, wInt, 34], P.orange, P.green, halve > .35 ? 'INT8 · 0.5×' : '16-bit', int8, {size:20, glow:10*halve});
    ink(g, '16-bit → 0.5× 通信减半', CX, YL+62, 21, Math.max(int8*.5, halve), P.green, 'left');
  }

  // Lever 3: Two-Level Balancing (coarse pool ratio + runtime flat-regime tuning).
  if (bal > 0) {
    const BX = 1300, BW = 480;
    ink(g, '03 · Two-Level Balancing', BX, YL-26, 24, bal, P.lightCyan, 'left');
    // Coarse pool split bar + runtime tuning slider glowing in the center.
    g.gradRect([BX, YL, BW*.48, 34], P.blue, C_ATT, {a:.85*bal, line:P.white, st:1.2});
    g.gradRect([BX+BW*.52, YL, BW*.48, 34], P.purple, P.magenta, {a:.85*bal, line:P.white, st:1.2});
    const slide = BX+BW*.5+42*Math.sin(f*.06)*run;
    if (run > 0) {
      g.line([slide, YL-8, slide, YL+42], P.gold, 3, run, false, false, false, 10*run);
      g.dot(slide, YL+17, 7, P.gold, run, false, 10*run);
    }
    ink(g, '粗粒度池配比 + 运行时平缓区微调', BX, YL+62, 21, Math.max(bal*.6, run), P.gloss, 'left');
  }
};

// ── 6.12 ────────────────────────────────────────────────────────────────────
// 3D Roofline + Crimson TDP Power Wall plane.
const Z_ROOF = 1.48;
const Z_TDP = 1.00;
const gX = (u:number) => -2.0+4.0*u;
const gY = (v:number) => -1.3+2.6*v;

export const powerWall:Draw = (g, b) => {
  const f = b.frame;
  const intro = clamp(f/18);
  heading(g, 'Stalls Eliminated → The Power Wall', '三大障碍清零逼近满载，未及算力屋顶先撞芯片功耗墙', intro);

  const stalls = on(b, 'stalls', 62);
  const ssd = on(b, 'ssd', 72);
  const bubbles = on(b, 'bubbles', 68);
  const busy = on(b, 'busy', 78);
  const sustain = on(b, 'sustain', 76);
  const barrier = on(b, 'barrier', 72);
  const roof = on(b, 'roof', 46);
  const power = on(b, 'power', 46);
  const act7 = on(b, 'act', 36);
  const ext = on(b, 'external', 34);
  const chain = on(b, 'chain', 34);
  const train = on(b, 'train', 34);

  // ── Left Column: Three Bottleneck Tracks Collapsing Smoothly to Zero Bubbles ──
  const rows = [
    {en:'Memory Stalls', zh:'显存停顿', fix:'MSA2', t:stalls, y:214},
    {en:'HBM Ceiling', zh:'显存容量', fix:'MFlashKV', t:ssd, y:336},
    {en:'Pipeline Bubbles', zh:'流水气泡', fix:'AFD + Fused', t:bubbles, y:458},
  ] as const;

  const TX = 340, CW = 56, GAP = 8, HOLE = 94;
  rows.forEach(({en, zh, fix, t, y}) => {
    ink(g, en, 110, y-20, 23, intro, P.white, 'left');
    ink(g, zh, 110, y+22, 20, intro, P.gloss, 'left');
    // 6 compute cells; the red idle hole between cell 2 & 3 collapses smoothly to 0 via float mix!
    const hole = HOLE*(1-t);
    for (let j = 0; j < 6; j++) {
      const cx = TX+j*(CW+GAP)+(j >= 3 ? hole : 0);
      g.gradRect([cx, y-18, CW, 36], t > .5 ? P.cyan : P.blue, t > .5 ? P.green : P.cyan,
        {a:.9*intro, line:P.white, st:1.2, glow:6*t});
    }
    if (hole > 2) {
      g.rect([TX+3*(CW+GAP)-GAP+2, y-18, hole-4, 36], P.coral, 1.6, intro*(1-t), true, true);
    }
    if (t > .15) {
      const endX = TX+6*(CW+GAP)+hole+16;
      check(g, endX+10, y, 18, P.green, t);
      ink(g, fix, endX+34, y, 21, t, P.green, 'left');
    }
  });

  // Left-Lower Utilization Dial + Progress Track climbing toward ~100%.
  const util = clamp(.20+.20*stalls+.20*ssd+.22*bubbles+.18*busy);
  const DY = 602;
  dial(g, 176, DY, 46, util, util > .85 ? P.green : P.cyan, intro, busy);
  ink(g, `${Math.round(util*100)}%`, 176, DY, 26, intro, P.white, 'center', 'number', 700);
  ink(g, 'Sustained Utilization · 持续满转利用率', 256, DY-20, 24, intro, P.white, 'left');
  intervals(g, [256, DY+6, 480, 30], 12, intro, {
    c1:P.blue, c2:P.cyan, hi1:P.cyan, hi2:P.green, base:.28,
    lit:i => clamp(util*12-i), glow:8,
  });

  // ── Right Hero Stage: 3D Roofline + Crimson TDP Power Wall Plane ──
  const yaw = mix(-.68, -.42, lin(f, 0, b.row.frames));
  const cam = makeCam3D({yaw, pitch:.38, dist:7.6, cx:1310, cy:438, scale:980, target:[0, 0, .68]});

  drawGrid3D(g, cam, {xRange:[-2, 2], yRange:[-1.3, 1.3], stepX:.8, stepY:.65, a:.28*intro, borderAlpha:.72*intro});
  drawAxes3D(g, cam, {xRange:[-2, 2.2], yRange:[-1.3, 1.5], zRange:[0, 1.72], origin:[-2, -1.3, 0], ticks:0, a:.85*intro});

  // Translucent 3D ceiling planes: green Compute Roofline (top) & crimson TDP Power Wall (slicing below it!).
  drawSurfaces3D(g, cam, [
    {
      fn:(u, v) => [gX(u), gY(v), Z_ROOF], uRange:[0, 1], vRange:[0, 1],
      opts:{nu:14, nv:12, color:P.green, wireColor:P.green, wireSt:.6, yMaxScreen:720, a:.45*roof},
    },
    {
      fn:(u, v) => [gX(u), gY(v), Z_TDP], uRange:[0, 1], vRange:[0, 1],
      opts:{nu:14, nv:12, color:P.coral, wireColor:P.coral, wireSt:.75, yMaxScreen:720, a:.58*power},
    },
  ]);

  // 3D climbing utilization curve: rises steeply, then hits Z_TDP and clamps flat along the power wall!
  const climb = clamp(.15+.16*stalls+.16*ssd+.16*bubbles+.18*busy+.10*sustain+.09*barrier);
  const N_PTS = 48;
  const traj:Vec3[] = [];
  for (let i = 0; i <= N_PTS; i++) {
    const s = climb*(i/N_PTS);
    const zRaw = .12+1.32*s;
    const zClamped = Math.min(Z_TDP, zRaw);
    traj.push([gX(s), gY(.5), zClamped]);
  }
  if (traj.length >= 2) {
    drawCurve3D(g, cam, traj, power > .3 ? P.gold : P.cyan, {st:4.5, a:intro, glow:12, main:true});
    // Floor shadow projection.
    drawCurve3D(g, cam, traj.map(([x, y]) => [x, y, 0] as Vec3), P.cyan, {st:1.6, a:.45*intro, dashed:true});
    const head = traj[traj.length-1];
    const [hx, hy] = proj(cam, head);
    const [fx, fy] = proj(cam, [head[0], head[1], 0]);
    g.line([hx, hy, fx, fy], P.gold, 1.5, .65*intro, false, false, true);
    g.dot(hx, hy, 12, power > .3 ? P.coral : P.cyan, intro, true, 16);
    g.dot(hx, hy, 4, P.white, intro);
  }

  // Clean margin call-outs with thin leader lines (never colliding with the 3D mesh!).
  if (roof > 0) {
    const anchor = proj(cam, [gX(1), gY(.85), Z_ROOF]);
    g.line([anchor[0], anchor[1], 1490, 186], P.green, 1.6, roof, false, false, true);
    g.dot(anchor[0], anchor[1], 5, P.green, roof);
    ink(g, 'Compute Roofline · 算力屋顶', 1502, 186, 23, roof, P.green, 'left');
  }
  if (power > 0) {
    const hitPt = proj(cam, [gX(.67), gY(.5), Z_TDP]);
    g.dot(hitPt[0], hitPt[1], 10, P.coral, power, true, 16*power);
    g.line([hitPt[0], hitPt[1], 1470, 356], P.coral, 2, power, false, false, true);
    ink(g, 'Hardware Power Limit (TDP)', 1482, 336, 24, power, P.coral, 'left', 'anchor', 700);
    ink(g, '芯片热设计功耗墙 · 先于屋顶拦路', 1482, 382, 20, power, P.orange, 'left');
  }

  // ── Bottom Bridge into Act 7 Finale ──
  if (act7 > 0) {
    const BY = 782;
    g.line([110, 720, 1810, 720], P.gold, 1.6, .65*act7, false, true, false, 8*act7);
    cell(g, [110, BY-24, 152, 48], P.gold, P.orange, 'ACT 7', act7, {size:26, glow:12*act7});
    const nextItems = [
      {a:ext, x:340, c:P.coral, en:'Power Externalities', zh:'跨算子功耗外部性'},
      {a:chain, x:840, c:P.cyan, en:'136-Kernel Fast MegaEngine', zh:'136 核零同步链'},
      {a:train, x:1390, c:P.green, en:'24K → 1M Training', zh:'预训中训全貌'},
    ] as const;
    nextItems.forEach(({a, x, c, en, zh}) => {
      if (a <= 0) return;
      g.dot(x, BY, 8, c, a, true, 10*a);
      ink(g, en, x+24, BY-22, 23, a, P.white, 'left');
      ink(g, zh, x+24, BY+22, 20, a, c, 'left');
    });
  }
};
