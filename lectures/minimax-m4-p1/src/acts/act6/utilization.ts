// Refined 3B1B Cinema scenes (Scenes 11–12): AFD Shared-Expert Fusion & Restored 3D TDP Power Wall.
import {drawAxes3D, drawCurve3D, drawGrid3D, drawSurfaces3D, makeCam3D, type Cam3D, type Vec3} from '../../cinema3d';
import {
  P, at, braceH, check, clamp, dial, ease, grad, heroDot, hPath, ink, intervals, lin, matte, mix,
  mono, on, stream, surround, tex, trace, vGg, vRA, type Draw, type XY,
} from './kit';

const proj = (cam:Cam3D, p:Vec3):XY => { const q = cam.project(p); return [q.x, q.y]; };

// ── 6.11 afd_shared_expert_fusion_int8 ───────────────────────────────────────
export const sharedExpert:Draw = (g, b) => {
  const f = b.frame;
  const intro = clamp(f/22);

  const fusOn = on(b, 'fusion', 34);
  const locOn = on(b, 'local', 34);
  const remOn = on(b, 'remote', 42);
  const ffnOn = on(b, 'ffn', 46);
  const combOn = on(b, 'combine', 42);
  const int8On = on(b, 'int8', 36);
  const halveOn = on(b, 'halve', 46);
  const balOn = on(b, 'balance', 42);
  const runOn = on(b, 'runtime', 42);

  // Quiet top concept floating directly on pure black (zero slide header bar).
  ink(g, 'AFD Net Throughput: Micro-Batch Fusion & INT8 Combine', 960, 92, 30,
    Math.max(intro*.5, fusOn), P.white);

  // Spotlight balance: upper rendezvous leads early; lower companions join cleanly for stableFrames.
  const topA = Math.max(intro*.55, fusOn);

  // ── UPPER HERO APPARATUS: Remote Routed Path vs Local Shared-Expert Fusion (y=165..545) ──
  const SX = 240;
  const topY = 236, botY = 446;
  const mbLabels = ['MB 1', 'MB 2', 'MB 3', 'MB 4'];
  const mbW = 92, mbH = 44, mbGap = 14;

  // Source staggered micro-batches on left (Attention Rank output).
  const srcX = SX;
  ink(g, 'Attention Rank', srcX+mbW/2, 166, 22, topA, P.lightCyan, 'center', 'anchor', 700);
  mbLabels.forEach((lbl, i) => {
    const my = 204+i*(mbH+mbGap);
    grad(g, [srcX, my, mbW, mbH], P.blue, P.lightCyan, topA, {fillAlpha:.90, line:P.white, st:1, main:true});
    ink(g, lbl, srcX+mbW/2, my+mbH/2, 20, topA, P.bg, 'center', 'anchor', 700);
  });

  // Upper track: Remote Dispatch -> FFN -> INT8 Combine (longer latency loop!).
  const remA = Math.max(topA*.35, remOn);
  const dispX = 480, dispW = 200;
  const ffnX = 760, ffnW = 250;
  const cmbX = 1090, cmbW = 230;
  const sumX = 1440, sumW = 190;
  const trackH = 62;

  ink(g, 'Remote Routed Path (远端路由路径)', 900, topY-54, 22, remA, P.purple);
  // Crisp connections from Attention Rank -> Dispatch -> FFN -> Combine -> Next Layer Sum.
  g.line([srcX+mbW+8, 226, dispX-8, topY], P.orange, 2, remA, true);
  grad(g, [dispX, topY-trackH/2, dispW, trackH], P.gold, P.orange, remA, {fillAlpha:.90, line:P.white, st:1, main:true});
  ink(g, 'Dispatch', dispX+dispW/2, topY, 22, remA, P.bg, 'center', 'anchor', 700);

  g.line([dispX+dispW+6, topY, ffnX-6, topY], P.purple, 2, remA, true);
  grad(g, [ffnX, topY-trackH/2, ffnW, trackH], P.purple, P.magenta, remA, {fillAlpha:.90, line:P.white, st:1, main:true});
  ink(g, 'Remote EP16 FFN', ffnX+ffnW/2, topY, 22, remA, P.white, 'center', 'anchor', 700);

  const cmbA = Math.max(remA*.6, combOn);
  g.line([ffnX+ffnW+6, topY, cmbX-6, topY], P.orange, 2, cmbA, true);
  grad(g, [cmbX, topY-trackH/2, cmbW, trackH], P.gold, P.orange, cmbA, {fillAlpha:.90, line:P.white, st:1, main:true});
  ink(g, 'INT8 Combine', cmbX+cmbW/2, topY, 22, cmbA, P.bg, 'center', 'anchor', 700);

  // Rendezvous point (Next Layer Input = Remote Routed + Local Shared).
  const rendY = 340;
  const pRemEnd = hPath([cmbX+cmbW+6, topY], [sumX-8, rendY-12], 24);
  g.path(trace(pRemEnd, Math.max(remA*.5, combOn)), P.orange, 2.2, Math.max(remA*.5, combOn));
  const sumA = Math.max(topA*.4, combOn);
  grad(g, [sumX, rendY-36, sumW, 72], P.blue, P.cyan, sumA, {fillAlpha:.28, line:P.lightCyan, st:1.4, main:true});
  ink(g, 'Next Layer', sumX+sumW/2, rendY-10, 22, sumA, P.white, 'center', 'anchor', 700);
  ink(g, '汇合相加', sumX+sumW/2, rendY+18, 20, sumA, P.gold);

  // Lower track: Local Shared Expert on Attention Rank — 4 micro-batches physically merge into ONE wide GEMM!
  const locA = Math.max(topA*.45, locOn);
  const fuseT = ffnOn; // smooth merge progress 0 -> 1
  const fusedX = 760, fusedW = 360, fusedH = 74;

  // Individual micro-batch inputs converge along crisp S-curves into ONE fused GEMM slab!
  mbLabels.forEach((_, i) => {
    const startY = 204+i*(mbH+mbGap)+mbH/2;
    const endY = botY+(i-1.5)*mix(24, 10, fuseT);
    const p = hPath([srcX+mbW+8, startY], [fusedX-8, endY], 26);
    g.path(trace(p, locA), P.green, 1.8, .72*locA);
    if (locOn > .1) {
      stream(g, f, at(b, 'local')+i*14, p, 64, 2, P.green, locA, 4.6);
    }
  });

  // Unfused 4 small weight reads strictly finish fading out >= 10f BEFORE 1 big fused GEMM label enters!
  const ffnF = at(b, 'ffn');
  const unfusedOut = clamp(1-(f-ffnF)/16);
  const fusedIn = ease((f-(ffnF+26))/24);
  if (unfusedOut > .005) {
    const uA = locA*unfusedOut;
    for (let i = 0; i < 4; i++) {
      const bx = fusedX+i*92;
      grad(g, [bx, botY-30, 78, 60], P.blue, P.green, uA, {fillAlpha:.80, line:P.white, st:1, main:true});
      ink(g, `W×1`, bx+39, botY, 20, uA, P.bg, 'center', 'anchor', 700);
    }
  }
  if (fusedIn > .005) {
    const fA = locA*fusedIn;
    grad(g, [fusedX, botY-fusedH/2, fusedW, fusedH], P.cyan, P.green, fA, {fillAlpha:.94, line:P.white, st:1, main:true});
    surround(g, [fusedX-5, botY-fusedH/2-5, fusedW+10, fusedH+10], P.gold, fA, {st:1.5});
    ink(g, '1 Fused Shared-Expert GEMM', fusedX+fusedW/2, botY-12, 22, fA, P.bg, 'center', 'anchor', 700);
    ink(g, '4 微批合一  摊薄权重读取', fusedX+fusedW/2, botY+18, 20, fA, P.bg);
  }
  ink(g, 'Local Shared Expert (Waits for Remote Path)', fusedX+fusedW/2, botY+fusedH/2+32, 20, locA, P.green);

  // Output from Local Shared Expert joins Next Layer rendezvous.
  const pLocEnd = hPath([fusedX+fusedW+8, botY], [sumX-8, rendY+12], 24);
  g.path(trace(pLocEnd, Math.max(locA*.5, ffnOn)), P.green, 2.2, Math.max(locA*.5, ffnOn));

  // Quiet horizontal separator before bottom companion mechanisms (zero boxed cards!).
  g.line([240, 566, 1680, 566], P.axis, 1, .30*Math.max(int8On, balOn));

  // ── LOWER LEFT: INT8 Combine (0.5× Traffic) + Small-Batch MSA2 (x=240..900, y=610..820) ──
  if (int8On > .005) {
    const lx = 260, ly = 640, fullW = 460;
    const barW = mix(fullW, fullW*.5, halveOn);
    ink(g, 'Small-Batch MSA2  +  INT8 Combine', lx, ly-30, 24, int8On, P.white, 'left', 'anchor', 700);

    ink(g, '16-bit', lx, ly+18, 20, int8On*.75, P.gloss, 'left');
    matte(g, [lx+90, ly+4, fullW, 28], P.axis, int8On*.65, {fillAlpha:.55, line:P.gloss, st:1, main:true});

    ink(g, 'INT8', lx, ly+64, 20, int8On, P.orange, 'left', 'anchor', 700);
    // Smoothly crossfade gold->orange into cyan->green as INT8 halves traffic (luminous adjacent hues!).
    grad(g, [lx+90, ly+50, barW, 28], P.gold, P.orange, int8On*(1-halveOn), {fillAlpha:.92, line:P.white, st:1, main:true});
    grad(g, [lx+90, ly+50, barW, 28], P.cyan, P.green, int8On*halveOn, {fillAlpha:.92, line:P.white, st:1, main:true});

    braceH(g, lx+90+fullW*.5, lx+90+fullW, ly+86, 1, P.green, halveOn);
    ink(g, '0.5× Traffic (通信减半)', lx+90+fullW*.75, ly+122, 22, halveOn, P.green, 'center', 'anchor', 700);
  }

  // Quiet vertical separator between bottom left & bottom right.
  g.line([960, 594, 960, 818], P.axis, 1, .28*balOn);

  // ── LOWER RIGHT: Two-Level Balancing (x=1010..1680, y=610..820) ──
  if (balOn > .005) {
    const rx = 1020, ry = 640, rw = 620;
    ink(g, 'Two-Level Balancing (两级均衡)', rx, ry-30, 24, balOn, P.white, 'left', 'anchor', 700);

    // Coarse level: pool ratio R_A : 16g.
    ink(g, 'Coarse Pool Ratio', rx, ry+22, 20, balOn, P.lightCyan, 'left');
    tex(g, `${vRA} : 16${vGg}`, rx+220, ry+22, 24, {a:balOn, color:P.white, align:'left'});

    // Fine level: runtime micro-batch slider gently oscillating inside the flat weight-bound region!
    const railY = ry+88;
    const flatX0 = rx+120, flatX1 = rx+rw-140;
    g.line([rx, railY, rx+rw, railY], P.axis, 2, .75*balOn);
    grad(g, [flatX0, railY-12, flatX1-flatX0, 24], P.blue, P.lightCyan, Math.max(balOn*.5, runOn),
      {fillAlpha:.32, line:P.lightCyan, st:1, main:true});
    const knobX = mix(flatX0+30, flatX1-30, .5+.38*Math.sin(f*.055));
    // 1 restrained focal hero dot on the live tuning slider (glow = 6).
    heroDot(g, knobX, railY, 9, P.gold, Math.max(balOn*.6, runOn), {core:P.bg, glow:6});
    ink(g, 'Runtime Micro-Batch Tuning (Flat FFN Regime)', rx+rw/2, railY+42, 20,
      Math.max(balOn*.5, runOn), P.gold);
  }
};

// ── 6.12 eliminated_stalls_hit_power_wall_bridge ─────────────────────────────
// Restored Signature 3D Roofline + Crimson TDP Power Wall stage (zero PPT header, zero Act-N signpost).
const Z_ROOF = 1.48;
const Z_TDP = 1.00;
const gX = (u:number) => -2.0+4.0*u;
const gY = (v:number) => -1.3+2.6*v;

export const powerWall:Draw = (g, b) => {
  const f = b.frame;
  const intro = clamp(f/20);

  const stalls = on(b, 'stalls', 56);
  const ssd = on(b, 'ssd', 64);
  const bubbles = on(b, 'bubbles', 60);
  const busy = on(b, 'busy', 68);
  const sustain = on(b, 'sustain', 64);
  const barrier = on(b, 'barrier', 64);
  const roof = on(b, 'roof', 44);
  const power = on(b, 'power', 46);
  const ext = on(b, 'external', 36);
  const chain = on(b, 'chain', 36);
  const train = on(b, 'train', 36);

  // Quiet top conceptual anchor directly on pure black (zero slide title bar, zero Act-N signpost).
  ink(g, 'Sustained Utilization  vs  Device Power Limit', 960, 84, 32, Math.max(intro*.55, busy), P.white);

  // ── Left Column (x=100..830): Three Bottleneck Tracks Collapsing Smoothly to Zero Bubbles ──
  const rows = [
    {en:'Memory Stalls', zh:'显存停顿', fix:'MSA2', t:stalls, y:214},
    {en:'HBM Ceiling', zh:'显存容量', fix:'MFlashKV', t:ssd, y:330},
    {en:'Pipeline Bubbles', zh:'流水气泡', fix:'AFD + Fused', t:bubbles, y:446},
  ] as const;

  const TX = 296, CW = 44, GAP = 6, HOLE = 72;
  rows.forEach(({en, zh, fix, t, y}) => {
    ink(g, en, 100, y-16, 21, intro, P.white, 'left', 'anchor', 700);
    ink(g, zh, 100, y+18, 20, intro*.85, P.gloss, 'left');
    // 6 luminous compute cells; coral idle hole between cell 2 & 3 collapses smoothly to 0 via float mix!
    const hole = HOLE*(1-t);
    for (let j = 0; j < 6; j++) {
      const cx = TX+j*(CW+GAP)+(j >= 3 ? hole : 0);
      // Smooth adjacent-hue gradient crossfade from blue->lightCyan to cyan->green (zero ternary hard cut!).
      grad(g, [cx, y-18, CW, 36], P.blue, P.lightCyan, intro*(1-t), {fillAlpha:.90, line:P.white, st:1, main:true});
      grad(g, [cx, y-18, CW, 36], P.cyan, P.green, intro*t, {fillAlpha:.92, line:P.white, st:1, main:true});
    }
    if (hole > 2) {
      g.rect([TX+3*(CW+GAP)-GAP+2, y-18, hole-4, 36], P.coral, 1.5, intro*(1-t), true, true);
    }
    if (t > .12) {
      const endX = TX+6*(CW+GAP)+hole+12;
      check(g, endX+8, y, 15, P.green, t);
      ink(g, fix, endX+28, y, 20, t, P.green, 'left', 'anchor', 700);
    }
  });

  // Left-Lower Utilization Dial + Luminous Gradient Interval Track climbing toward ~100%.
  const util = clamp(.20+.20*stalls+.20*ssd+.22*bubbles+.18*busy);
  const DY = 594;
  // Smooth arc crossfade from cyan -> green as utilization climbs (zero ternary hard cut!).
  dial(g, 158, DY, 42, util, P.cyan, intro*(1-busy), busy, 0);
  dial(g, 158, DY, 42, util, P.green, intro*busy, busy, 0);
  mono(g, `${Math.round(util*100)}%`, 158, DY, 24, intro, P.white);
  ink(g, 'Sustained Utilization (持续满转利用率)', 230, DY-22, 22, intro, P.white, 'left', 'anchor', 700);
  intervals(g, [230, DY+4, 470, 28], 12, intro, {
    c1:P.blue, c2:P.lightCyan, hi1:P.cyan, hi2:P.green, base:.28,
    lit:i => clamp(util*12-i),
  });

  // ── Right Hero Stage: Restored 3D Roofline + Crimson TDP Power Wall Plane (cinema3d.ts) ──
  const yaw = mix(-.68, -.42, lin(f, 0, b.row.frames));
  const cam = makeCam3D({yaw, pitch:.38, dist:7.6, cx:1220, cy:432, scale:920, target:[0, 0, .68]});

  drawGrid3D(g, cam, {xRange:[-2, 2], yRange:[-1.3, 1.3], stepX:.8, stepY:.65, a:.28*intro, borderAlpha:.72*intro});
  drawAxes3D(g, cam, {xRange:[-2, 2.2], yRange:[-1.3, 1.5], zRange:[0, 1.72], origin:[-2, -1.3, 0], ticks:0, a:.85*intro});

  // Translucent painter-sorted 3D ceiling planes: green Compute Roofline (top) & coral TDP Power Wall (below!).
  drawSurfaces3D(g, cam, [
    {
      fn:(u, v) => [gX(u), gY(v), Z_ROOF], uRange:[0, 1], vRange:[0, 1],
      opts:{nu:14, nv:12, color:P.green, color2:P.cyan, wireColor:P.green, wireSt:.6, yMaxScreen:710, a:.44*roof},
    },
    {
      fn:(u, v) => [gX(u), gY(v), Z_TDP], uRange:[0, 1], vRange:[0, 1],
      opts:{nu:14, nv:12, color:P.coral, color2:P.orange, wireColor:P.coral, wireSt:.75, yMaxScreen:710, a:.58*power},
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
    // Smooth curve crossfade Cyan -> Gold as power wall activates (zero ternary hard cut!).
    drawCurve3D(g, cam, traj, P.cyan, {st:4.2, a:intro*(1-power), main:true});
    drawCurve3D(g, cam, traj, P.gold, {st:4.2, a:intro*power, main:true});
    // Floor shadow projection.
    drawCurve3D(g, cam, traj.map(([x, y]) => [x, y, 0] as Vec3), P.cyan, {st:1.6, a:.45*intro, dashed:true});
    const head = traj[traj.length-1];
    const [hx, hy] = proj(cam, head);
    const [fx, fy] = proj(cam, [head[0], head[1], 0]);
    g.line([hx, hy, fx, fy], P.gold, 1.5, .65*intro, false, false, true);
    // Moving Hero Dot #1 at trajectory head (restrained focal glow = 6, smooth Cyan -> Coral crossfade).
    heroDot(g, hx, hy, 10, P.cyan, intro*(1-power), {core:P.white, glow:6});
    heroDot(g, hx, hy, 10, P.coral, intro*power, {core:P.white, glow:6});
  }

  // Clean right-margin callouts with thin leader lines (strictly clear of the 3D mesh & right edge!).
  if (roof > .005) {
    const anchor = proj(cam, [gX(1), gY(.85), Z_ROOF]);
    g.line([anchor[0], anchor[1], 1512, 184], P.green, 1.6, roof, false, false, true);
    g.dot(anchor[0], anchor[1], 5, P.green, roof);
    ink(g, 'Compute Roofline', 1524, 174, 22, roof, P.green, 'left', 'anchor', 700);
    ink(g, '算力屋顶', 1524, 206, 20, roof*.9, P.gloss, 'left');
  }
  if (power > .005) {
    const hitPt = proj(cam, [gX(.67), gY(.5), Z_TDP]);
    // Hero Impact Dot #2 at TDP collision point (restrained focal glow = 6).
    heroDot(g, hitPt[0], hitPt[1], 9, P.coral, power, {core:P.white, glow:6*power});
    g.line([hitPt[0], hitPt[1], 1512, 354], P.coral, 1.8, power, false, false, true);
    ink(g, 'Device Power Limit (TDP)', 1524, 336, 22, power, P.coral, 'left', 'anchor', 700);
    ink(g, '芯片功耗墙 (先于屋顶拦路)', 1524, 368, 20, power, P.orange, 'left');
  }

  // ── Quiet Causal Forward Pointers Below Divider (strictly ZERO Act-N signpost!) ──
  if (ext > .005) {
    g.line([100, 728, 1820, 728], P.axis, 1.2, .35*ext, false, true);
    const cy = 786;
    const items = [
      {x:410, en:'Cross-Operator Power Externalities', zh:'跨算子功耗外部性', c:P.coral, t:ext},
      {x:960, en:'136-Kernel Fast MegaEngine', zh:'136 核零同步链', c:P.gold, t:chain},
      {x:1510, en:'24K → 1M Training Evolution', zh:'预训中训全貌', c:P.cyan, t:train},
    ];
    items.forEach(it => {
      if (it.t <= .005) return;
      g.dot(it.x-172, cy, 5.5, it.c, it.t);
      ink(g, it.en, it.x+8, cy, 21, it.t, P.white, 'center', 'anchor', 700);
      ink(g, it.zh, it.x+8, cy+34, 20, it.t*.85, P.gloss);
    });
  }
};
