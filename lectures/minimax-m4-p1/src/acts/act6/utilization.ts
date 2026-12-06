// Pure 3B1B matte scenes (Scenes 11–12): AFD Shared-Expert Fusion & Utilization Hitting the Device Power Limit.
import {
  P, at, axes, braceH, check, clamp, dimTo, ease, hPath, ink, matte, mix, on, stream, surround,
  tex, trace, vGg, vRA, type Draw, type XY,
} from './kit';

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
  const SX = 240, RX = 1620;
  const topY = 236, botY = 446;
  const mbLabels = ['MB 1', 'MB 2', 'MB 3', 'MB 4'];
  const mbW = 92, mbH = 44, mbGap = 14;

  // Source staggered micro-batches on left (Attention Rank output).
  const srcX = SX;
  ink(g, 'Attention Rank', srcX+mbW/2, 166, 22, topA, P.lightCyan, 'center', 'anchor', 700);
  mbLabels.forEach((lbl, i) => {
    const my = 204+i*(mbH+mbGap);
    matte(g, [srcX, my, mbW, mbH], P.lightCyan, topA, {fillAlpha:.84, main:true});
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
  matte(g, [dispX, topY-trackH/2, dispW, trackH], P.orange, remA, {fillAlpha:.82, main:true});
  ink(g, 'Dispatch', dispX+dispW/2, topY, 22, remA, P.bg, 'center', 'anchor', 700);

  g.line([dispX+dispW+6, topY, ffnX-6, topY], P.purple, 2, remA, true);
  matte(g, [ffnX, topY-trackH/2, ffnW, trackH], P.purple, remA, {fillAlpha:.84, main:true});
  ink(g, 'Remote EP16 FFN', ffnX+ffnW/2, topY, 22, remA, P.white, 'center', 'anchor', 700);

  g.line([ffnX+ffnW+6, topY, cmbX-6, topY], P.orange, 2, Math.max(remA*.6, combOn), true);
  matte(g, [cmbX, topY-trackH/2, cmbW, trackH], P.orange, Math.max(remA*.6, combOn), {fillAlpha:.84, main:true});
  ink(g, 'INT8 Combine', cmbX+cmbW/2, topY, 22, Math.max(remA*.6, combOn), P.bg, 'center', 'anchor', 700);

  // Rendezvous point (Next Layer Input = Remote Routed + Local Shared).
  const rendY = 340;
  const pRemEnd = hPath([cmbX+cmbW+6, topY], [sumX-8, rendY-12], 24);
  g.path(trace(pRemEnd, Math.max(remA*.5, combOn)), P.orange, 2.2, Math.max(remA*.5, combOn));
  matte(g, [sumX, rendY-36, sumW, 72], P.blue, Math.max(topA*.4, combOn), {fillAlpha:.84, main:true});
  ink(g, 'Next Layer', sumX+sumW/2, rendY-10, 22, Math.max(topA*.4, combOn), P.white, 'center', 'anchor', 700);
  ink(g, '汇合相加', sumX+sumW/2, rendY+18, 20, Math.max(topA*.4, combOn), P.gold);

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
      matte(g, [bx, botY-30, 78, 60], P.green, uA, {fillAlpha:.70, main:true});
      ink(g, `W×1`, bx+39, botY, 20, uA, P.bg);
    }
  }
  if (fusedIn > .005) {
    const fA = locA*fusedIn;
    matte(g, [fusedX, botY-fusedH/2, fusedW, fusedH], P.green, fA, {fillAlpha:.88, main:true});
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
    matte(g, [lx+90, ly+50, barW, 28], P.orange, int8On, {fillAlpha:.86, main:true});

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
    matte(g, [flatX0, railY-12, flatX1-flatX0, 24], P.blue, Math.max(balOn*.5, runOn),
      {fillAlpha:.28, line:P.blue, st:1.2, main:true});
    const knobX = mix(flatX0+30, flatX1-30, .5+.38*Math.sin(f*.055));
    g.dot(knobX, railY, 9, P.gold, Math.max(balOn*.6, runOn), true);
    g.dot(knobX, railY, 3.5, P.bg, Math.max(balOn*.6, runOn));
    ink(g, 'Runtime Micro-Batch Tuning (Flat FFN Regime)', rx+rw/2, railY+42, 20,
      Math.max(balOn*.5, runOn), P.gold);
  }
};

// ── 6.12 eliminated_stalls_hit_power_wall_bridge ─────────────────────────────
// Pure causal continuity into cross-operator power physics (zero chapter meta-labels).
export const powerWall:Draw = (g, b) => {
  const f = b.frame;
  const intro = clamp(f/22);

  const stallT = on(b, 'stalls', 48);
  const ssdT = on(b, 'ssd', 48);
  const bubT = on(b, 'bubbles', 50);
  const busyT = on(b, 'busy', 48);
  const sustT = on(b, 'sustain', 44);
  const barOn = on(b, 'barrier', 42);
  const roofOn = on(b, 'roof', 36);
  const powOn = on(b, 'power', 46);
  const extOn = on(b, 'external', 36);
  const chnOn = on(b, 'chain', 36);
  const trnOn = on(b, 'train', 36);

  // Quiet top conceptual anchor (zero chapter announcements).
  ink(g, 'Sustained Utilization  vs  Device Power Limit', 960, 92, 32, Math.max(intro*.5, busyT), P.white);

  // Hero chart: Accelerator Utilization climbing as stalls disappear, colliding with coral TDP ceiling!
  const OX = 270, OY = 690, PW = 1380, PH = 490;
  const axA = Math.max(intro*.65, stallT);
  axes(g, OX, OY, PW, PH, axA, {gridLines:4});

  ink(g, 'Utilization', OX-16, OY-PH-26, 22, axA, P.white, 'left');
  ink(g, 'Execution Timeline', OX+PW/2, OY+44, 22, axA, P.gloss);

  // Top Compute Roofline (100% dashed white ceiling at y = OY - PH).
  const roofY = OY-PH;
  g.line([OX, roofY, OX+PW, roofY], P.white, 2, .75*Math.max(axA*.45, roofOn), false, true, true);
  ink(g, 'Compute Roofline (算力屋顶)', OX+PW-12, roofY-24, 22, Math.max(axA*.45, roofOn), P.white, 'right');

  // Coral Device Power Limit (TDP) ceiling cutting across BELOW Compute Roofline!
  const powerFrac = .76;
  const powerY = OY-PH*powerFrac;

  // Dynamic utilization curve: starts with 3 deep bottleneck dips; each vanishes smoothly on cue!
  // Dip 1 (u ≈ 0.22): Memory Stalls -> cleared by MSA2 (`stallT`)
  // Dip 2 (u ≈ 0.48): HBM / SSD Ceiling -> cleared by MFlashKV (`ssdT`)
  // Dip 3 (u ≈ 0.74): Pipeline Bubbles -> cleared by AFD + Fused Kernels (`bubT`)
  const N = 120;
  const gauss = (u:number, mu:number, sig:number) => Math.exp(-((u-mu)*(u-mu))/(2*sig*sig));
  const targetBase = mix(.62, .94, busyT);

  const curvePts:XY[] = [];
  const capActive = Math.max(barOn*.35, powOn);
  for (let i = 0; i <= N; i++) {
    const u = i/N;
    let util = targetBase;
    util -= .36*(1-stallT)*gauss(u, .22, .055);
    util -= .34*(1-ssdT)*gauss(u, .48, .055);
    util -= .30*(1-bubT)*gauss(u, .74, .055);
    // Subtle alive ripple in sustained workload.
    util += .012*Math.sin(u*28-f*.08);
    // When the coral Device Power Limit activates, the sustained curve slams flat against powerFrac!
    const clamped = Math.min(util, powerFrac);
    const finalUtil = clamp(mix(util, clamped, capActive));
    curvePts.push([OX+PW*u, OY-PH*finalUtil]);
  }

  // Flat matte fill beneath utilization curve.
  const areaPts:XY[] = [[OX, OY], ...curvePts, [OX+PW, OY]];
  g.poly(areaPts, {fill:P.cyan, a:axA*(1-powOn*.45), fillAlpha:.16, line:P.cyan, st:0, main:true});
  g.poly(areaPts, {fill:P.coral, a:axA*powOn*.55, fillAlpha:.12, line:P.coral, st:0, main:false});

  // Utilization trace smoothly crossfading from Cyan -> Gold/Coral as it strikes the Power Wall.
  g.path(curvePts, P.cyan, 3.8, axA*(1-powOn), true);
  g.path(curvePts, P.gold, 3.8, axA*powOn, true);

  // Label the 3 eliminated stalls cleanly above/inside each dip as they fade out & get checked off!
  const stalls = [
    {u:.22, en:'Memory Stalls', fix:'MSA2', c:P.cyan, t:stallT},
    {u:.48, en:'HBM / SSD Wait', fix:'MFlashKV', c:P.green, t:ssdT},
    {u:.74, en:'Pipeline Bubbles', fix:'AFD + Fused', c:P.purple, t:bubT},
  ];
  stalls.forEach(s => {
    const sx = OX+PW*s.u;
    // Positioned cleanly ABOVE gridline y=568 (at y=536) and BELOW y=568 (at y=618) with decoupled fades!
    const dipA = axA*clamp(1-s.t*2.2);
    if (dipA > .01) {
      ink(g, s.en, sx, OY-154, 20, dipA, s.c);
    }
    const doneA = clamp((s.t-.55)/.35)*(1-powOn*.45);
    if (doneA > .01) {
      check(g, sx-64, OY-72, 13, P.green, doneA);
      ink(g, `${s.fix} Cleared`, sx+14, OY-72, 20, doneA, s.c);
    }
  });

  // Unreachable coral shaded band between Device Power Limit and Compute Roofline!
  if (barOn > .005) {
    const bandA = Math.max(barOn*.6, powOn);
    g.poly([[OX, roofY], [OX+PW, roofY], [OX+PW, powerY], [OX, powerY]],
      {fill:P.coral, a:bandA, fillAlpha:.16, line:P.coral, st:0, main:true});
    // Razor-sharp horizontal coral Device Power Limit ceiling slicing across the canvas!
    const wallX1 = OX+PW*Math.max(barOn, powOn);
    g.line([OX, powerY, wallX1, powerY], P.coral, 4.2, bandA, false, true);
    ink(g, 'Device Power Limit (芯片功耗墙)', OX+PW/2, (roofY+powerY)/2, 28,
      Math.max(barOn*.5, powOn), P.coral, 'center', 'anchor', 700);
    ink(g, 'Blocked Before Compute Roofline', OX+PW-12, powerY+30, 20, powOn, P.coral, 'right');
  }

  // Three quiet causal forward pointers below the axis (zero chapter meta-labels).
  if (extOn > .005) {
    const cy = 796;
    const items = [
      {x:430, en:'Cross-Operator Power Externalities', zh:'跨算子功耗外部性', c:P.coral, t:extOn},
      {x:960, en:'136-Kernel Fast MegaEngine', zh:'136 核零同步链', c:P.gold, t:chnOn},
      {x:1490, en:'24K → 1M Training Evolution', zh:'预训中训全貌', c:P.cyan, t:trnOn},
    ];
    items.forEach(it => {
      if (it.t <= .005) return;
      g.dot(it.x-172, cy, 5.5, it.c, it.t);
      ink(g, it.en, it.x+8, cy, 21, it.t, P.white, 'center', 'anchor', 700);
      ink(g, it.zh, it.x+8, cy+34, 20, it.t*.85, P.gloss);
    });
  }
};
