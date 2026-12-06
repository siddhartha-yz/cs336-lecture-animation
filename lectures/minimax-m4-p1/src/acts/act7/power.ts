// Act 7.1–7.4: the power wall, the cross-operator externality, the throttling fork and the energy law.
import {
  Clock, Stage, P, OPS, arc, at, bezPts, clamp, col, cycle, dial, dimTo, ink, lin, mix, mono, off, on, packet, ramp,
  seg, stream, tex, texW, trace, vE, vK, vP, vf, type XY,
} from './kit';

/** Small arrowhead at `tip` pointing along (dx, dy). */
function head(g:Stage, tip:XY, dx:number, dy:number, color:string, a:number, s=12) {
  if (a <= 0) return;
  const l = Math.hypot(dx, dy) || 1, ux = dx/l, uy = dy/l;
  g.path([[tip[0]-s*ux-s*.5*uy, tip[1]-s*uy+s*.5*ux], tip, [tip[0]-s*ux+s*.5*uy, tip[1]-s*uy-s*.5*ux]], color, 2, a);
}
const fn = (n:number, x:(u:number) => number, y:(u:number) => number):XY[] =>
  Array.from({length:n+1}, (_, i) => [x(i/n), y(i/n)] as XY);

// ── 7.1 ─────────────────────────────────────────────────────────────────────
// One plot box: first a throughput-vs-time view that stalls on the power wall,
// then the same box becomes a per-layer clock oscilloscope.
const X0 = 170, X1 = 1130, YB = 770, YT = 240, ROOF = 300, WALL = 450, BOOST = 330;
const FL:XY = [1370, 410], SL:XY = [1680, 410], LR = 76, DC:XY = [1525, 640];
const lx = (u:number) => X0+40+(X1-X0-60)*u;
const qkvY = (u:number) => 600+7*Math.sin(u*23);
const msaY = (u:number) => BOOST+175*(1-Math.exp(-2.6*u));
const moeY = (u:number) => BOOST+12+220*(1-Math.exp(-2.2*u));

export function powerWall(g:Stage, b:Clock) {
  const f = b.frame;
  g.camera(mix(1, 1.025, lin(f, at(b, 'tuning'), b.row.frames-at(b, 'tuning'))), 0, 0, [960, 500]);
  // A · chapter card.
  const card = clamp(f/16)*off(b, 'tuning', 36);
  if (card > 0) {
    const L = 470*ramp(f, 0, 50);
    g.line([960-L, 470, 960+L, 470], P.gold, 2.5, card, false, false, false, 10);
    ink(g, 'ACT 7', 960, 330, 104, card*ramp(f, 4, 30), P.white);
    ink(g, '§3.3.4 – §5.2 · pp. 23–30', 960, 410, 30, card*on(b, 'act', 30), P.gold, 'center', 'source');
    ink(g, '功耗墙、Fast MegaEngine 与 24K → 1M 演进', 960, 530, 44, card*on(b, 'act', 30), P.white);
    ink(g, 'Power Wall, Fast MegaEngine & 24K → 1M Evolution', 960, 600, 30, card*on(b, 'act', 40), P.gloss);
  }
  const hd = on(b, 'tuning', 30);
  ink(g, 'Power-Aware Kernel & Pipeline Optimization · 功耗感知核函数与流水线优化', 960, 110, 32, hd, P.white);
  // B · shared axes.
  const ax = hd;
  g.line([X0, YB, X1+14, YB], P.white, 2, ax, false, true);
  g.line([X0, YB, X0, YT-12], P.white, 2, ax, false, true);
  head(g, [X1+16, YB], 1, 0, P.white, ax);
  head(g, [X0, YT-14], 0, -1, P.white, ax);
  const A = on(b, 'tuning', 30)*off(b, 'shared', 40), Ad = A*dimTo(1-on(b, 'micro', 40), .3);
  const B = on(b, 'shared', 40);
  // Phase 1 labels.
  ink(g, 'Throughput · 吞吐', X0+16, YT-30, 24, A, P.gloss, 'left');
  ink(g, 'Sustained Prefill Time · 持续预填充时间', (X0+X1)/2, YB+40, 24, A, P.gloss);
  // Compute roof and the power wall below it.
  const roof = on(b, 'prefill', 30)*Ad, wall = on(b, 'wall', 30)*Ad;
  g.line([X0, ROOF, X1, ROOF], P.green, 2.5, roof, false, false, true, 6);
  ink(g, 'Compute Roofline · 算力屋顶', X1-10, ROOF-30, 24, roof, P.green, 'right');
  g.gradRect([X0+2, ROOF+4, X1-X0-4, WALL-ROOF-6], P.coral, P.bg, {dir:'y', a:.3*wall, line:P.bg, st:0, main:false});
  g.line([X0, WALL, X1, WALL], P.coral, 3.5, wall, false, false, false, 14);
  ink(g, 'Device Power Wall · 功耗墙', X0+24, WALL-30, 26, wall, P.coral, 'left');
  // Sustained prefill climbs, then stalls on the wall long before the roof.
  const ideal = (u:number) => YB-(YB-ROOF+10)*(1-Math.exp(-4*u));
  const real = fn(60, u => X0+(X1-X0)*u, u => Math.max(ideal(u), WALL));
  const ghost = fn(60, u => X0+(X1-X0)*u, ideal).filter(([, y]) => y < WALL+1);
  const climb = ramp(f, at(b, 'prefill'), 320);
  g.path(trace(real, climb), P.white, 4.5, Ad*on(b, 'prefill', 12), true, false, 12);
  g.path(ghost, P.green, 2, .55*Ad*on(b, 'wall', 50)*ramp(f, at(b, 'wall')+30, 40), false, true);
  const kx = X0+(X1-X0)*(-Math.log(1-(YB-WALL)/(YB-ROOF+10))/4);
  g.dot(kx, WALL, 12, P.gold, wall, true, 16);
  g.dot(kx, WALL, 4, P.white, wall);
  const gap = ramp(f, at(b, 'wall')+40, 40)*Ad;
  g.line([1000, WALL-10, 1000, ROOF+12], P.gold, 2, gap, true, false, true);
  ink(g, 'Roof Never Reached · 未及屋顶', 985, (WALL+ROOF)/2+20, 22, gap, P.gold, 'right');
  // C · isolated latencies stop adding up.
  const iso = on(b, 'isolated', 30)*off(b, 'loops', 40);
  if (iso > 0) {
    const RX = 1260, W1 = [130, 160, 150], W2 = [130, 189, 183], cs = [OPS.qkv, OPS.msa, OPS.moe], nm = ['QKV/O', 'MSA2', 'MoE'];
    ink(g, 'Isolated Kernels · 孤立测量', RX, 300, 24, iso, P.gloss, 'left');
    ink(g, 'Sustained Pipeline · 持续流水', RX, 450, 24, iso, P.gloss, 'left');
    const sus = ramp(f, at(b, 'isolated')+30, 70);
    let x1 = RX, x2 = RX;
    cs.forEach((c, i) => {
      g.gradRect([x1, 330, W1[i], 44], c, P.bg, {a:iso, line:c, st:1.5});
      ink(g, nm[i], x1+W1[i]/2, 352, 22, iso, P.white);
      const w = mix(W1[i], W2[i], sus);
      g.gradRect([x2, 480, w, 44], c, P.bg, {a:iso, line:c, st:1.5, glow:i ? 8*sus : 0});
      ink(g, nm[i], x2+w/2, 502, 22, iso, P.white);
      x1 += W1[i]; x2 += w;
    });
    g.line([x1, 320, x1, 536], P.white, 1.5, .8*iso, false, false, true);
    g.gradRect([x1, 484, Math.max(0, x2-x1), 36], P.coral, P.bg, {a:.7*iso*sus, line:P.coral, st:1});
    tex(g, '\\sum t_{\\text{isolated}} \\neq t_{\\text{pipeline}}', 1510, 615, 36,
      {a:iso*on(b, 'isolated', 16), write:on(b, 'isolated', 48), color:P.white});
    ink(g, 'Latencies Stop Adding Up · 延迟不再简单相加', 1510, 690, 24, iso*ramp(f, at(b, 'isolated')+60, 30), P.coral);
  }
  ink(g, 'Microbenchmarks · 微基准测试', 1525, 200, 24, on(b, 'micro', 30), P.gold);
  // D · two interacting power loops.
  const lp = on(b, 'loops', 30);
  if (lp > 0) {
    const ring = (c:XY, color:string, period:number, lit:number, en:string, zh:string) => {
      g.path(arc(c[0], c[1], LR, 0, 2*Math.PI, 72), P.axis, 3, .8*lp, true);
      const q = cycle(f, period)*2*Math.PI;
      g.path(arc(c[0], c[1], LR, q, q+1.15, 24), color, 6, lp*mix(.45, 1, lit), true, false, 12*lit);
      ink(g, en, c[0], 256, 24, lp*mix(.5, 1, lit), color);
      ink(g, zh, c[0], 300, 22, lp*mix(.5, 1, lit), P.gloss);
    };
    const fast = on(b, 'fast', 30), slow = on(b, 'slow', 30);
    ring(FL, P.lightCyan, 46, fast, 'Fast Protection', '快速保护环');
    ring(SL, P.purple, 320, slow, 'Slow Adaptive', '慢速自适应环');
    // Fast: instantaneous spikes clipped by a cap.
    const cap = on(b, 'spikes', 40), base = FL[1]+30, capV = .55;
    const v = (u:number) => .22+.08*Math.sin(u*19+f/6)+.85*Math.exp(-((u-.3)**2)/.004)+.75*Math.exp(-((u-.72)**2)/.003);
    const wave = fn(48, u => FL[0]-50+100*u, u => base-56*Math.min(v(u), mix(1.2, capV, cap)));
    g.path(wave, P.lightCyan, 2, lp*fast, false, false, 4);
    g.line([FL[0]-54, base-56*capV, FL[0]+54, base-56*capV], P.coral, 1.5, lp*cap, false, false, true);
    // Slow: three accumulating windows set the clock.
    const win = (i:number) => ramp(f, at(b, 'windows')+24*i, 60);
    [0, 1, 2].forEach(i => {
      const h = 52*mix(.25, [.55, .8, .65][i], win(i));
      g.gradRect([SL[0]-42+30*i, SL[1]+30-h, 22, h], P.purple, P.bg, {dir:'y', a:lp*slow, line:P.purple, st:1.2, main:false});
    });
    g.line([SL[0]-48, SL[1]-12, SL[0]+48, SL[1]-12], P.gold, 1.5, lp*on(b, 'windows', 30), false, false, true);
  }
  // E · both loops write one shared chip-wide frequency state.
  const sh = on(b, 'shared', 40), thr = ramp(f, at(b, 'qkv'), 360);
  if (sh > 0) {
    g.bezier([FL[0], FL[1]+LR+8], [FL[0], DC[1]-40], [DC[0]-90, DC[1]-110], [DC[0]-46, DC[1]-74], P.lightCyan, {st:2.5, a:sh, t:sh, arrow:true});
    g.bezier([SL[0], SL[1]+LR+8], [SL[0], DC[1]-40], [DC[0]+90, DC[1]-110], [DC[0]+46, DC[1]-74], P.purple, {st:2.5, a:sh, t:sh, arrow:true});
    dial(g, DC[0], DC[1], 60, mix(.96, .58, thr), P.gold, sh, sh);
    tex(g, vf, DC[0], DC[1], 34, {a:sh});
    ink(g, 'Shared Frequency State · 共享频率状态', DC[0], 760, 24, sh, P.gold);
    const bus = seg([DC[0]-82, DC[1]+20], [X1+10, 660], 20);
    g.path(bus, P.gold, 2.5, .8*sh, false, false, 8);
    head(g, [X1+10, 660], -1, 0, P.gold, sh);
    stream(g, f, at(b, 'shared')+20, bus, 70, 3, P.gold, sh, 'dot', 6);
  }
  // F · the layer oscilloscope.
  if (B > 0) {
    tex(g, vf, X0+16, YT-30, 34, {a:B, align:'left'});
    ink(g, 'Operating Clock · 工作频率', X0+16+texW(vf, 34)+18, YT-30, 24, B, P.gloss, 'left');
    ink(g, 'Layer 1', lx(0), YB+36, 24, B, P.gloss);
    ink(g, 'Layer Sequence · 层序', (X0+X1)/2, YB+36, 24, B, P.gloss);
    ink(g, 'Layer 68', lx(1), YB+36, 24, B, P.gloss);
    for (let k = 0; k <= 17; k++) g.line([lx(k/17), YB-6, lx(k/17), YB+6], P.white, 1.2, .6*B);
    g.line([X0, BOOST, X1, BOOST], P.gold, 2, B, false, false, true, 6);
    ink(g, 'Boost Clock · 标称睿频', X1-10, BOOST-30, 24, B, P.gold, 'right');
    const tq = ramp(f, at(b, 'qkv'), 180), td = ramp(f, at(b, 'drift'), 230), tm = ramp(f, at(b, 'msa'), 120);
    const qPts = fn(68, lx, qkvY), mPts = fn(68, lx, msaY), ePts = fn(68, lx, moeY);
    // The depressed-clock field between boost and the sliding MSA2 trace.
    const mDrawn = trace(mPts, td);
    if (mDrawn.length > 1) {
      const last = mDrawn[mDrawn.length-1];
      g.poly([...mDrawn, [last[0], BOOST], [lx(0), BOOST]], {fill:OPS.msa, fill2:P.bg, a:.9*B*on(b, 'drift', 40), fillAlpha:.2, main:false});
    }
    g.path(trace(qPts, tq), OPS.qkv, 5, B*on(b, 'qkv', 10), true, false, 12);
    g.path(mDrawn, OPS.msa, 5, B*on(b, 'drift', 10), true, false, 12);
    g.path(trace(ePts, tm), OPS.moe, 5, B*on(b, 'msa', 10), true, false, 12);
    g.dot(lx(0), qkvY(0), 9, OPS.qkv, B*on(b, 'layer', 24), true, 12);
    ink(g, 'Throttled from Layer 1 · 第 1 层起即压频', lx(0)+4, 650, 22, B*on(b, 'layer', 30), OPS.qkv, 'left');
    ink(g, 'Depressed Clocks · 频率逐层被拖低', lx(.55), 420, 22, B*on(b, 'drift', 40)*ramp(f, at(b, 'drift')+90, 30), OPS.msa);
    ink(g, 'QKV/O', X1+16, qkvY(1), 24, B*ramp(f, at(b, 'qkv')+150, 30), OPS.qkv, 'left');
    ink(g, 'MSA2', X1+16, msaY(1), 24, B*ramp(f, at(b, 'drift')+200, 30), OPS.msa, 'left');
    ink(g, 'MoE', X1+16, moeY(1), 24, B*ramp(f, at(b, 'msa')+100, 30), OPS.moe, 'left');
  }
}

// ── 7.2 ─────────────────────────────────────────────────────────────────────
// Two runs on one time axis: baseline vs a duration-matched low-power placeholder.
const TX0 = 330, WP = 270, WM = 300, WE = 290;
const TRACKS = [250, 570] as const;

export function ablation(g:Stage, b:Clock) {
  const f = b.frame;
  g.camera(mix(1, 1.02, lin(f, 0, b.row.frames)), 0, 0, [960, 500]);
  ink(g, 'Duration-Matched Power Ablation · 等时低功耗占位消融', 960, 110, 32, clamp(f/18), P.white);
  const gain = ramp(f, at(b, 'gain'), 90), s = mix(1, 1/1.1, gain);
  TRACKS.forEach((y0, k) => {
    const live = k ? on(b, 'matched', 30) : clamp(f/18);
    const by = y0+50, bh = 56, py = y0+200, lim = y0+150;
    // Row labels: colour-linked to the clock and power symbols.
    ink(g, k ? 'Placeholder' : 'Baseline', 300, by+10, 24, live, P.white, 'right');
    ink(g, k ? '等时占位' : '基线', 300, by+50, 20, live, P.gloss, 'right');
    tex(g, vf, 300, y0+14, 30, {a:live, align:'right'});
    tex(g, vP, 300, y0+166, 30, {a:live, align:'right'});
    // Blocks.
    const sc = k ? s : 1, xm = TX0+WP, xe = xm+WM*sc, xEnd = xe+WE*sc;
    const projA = k ? on(b, 'placeholder', 30) : on(b, 'projection', 30)*.4+live*.6;
    g.gradRect([TX0, by, WP, bh], k ? P.blue : OPS.qkv, k ? P.lightCyan : P.orange, {a:live*projA, glow:k ? 0 : 8*on(b, 'projection', 30)});
    ink(g, k ? 'Low-Power · 低功耗' : 'QKV/O Proj', TX0+WP/2, by+bh/2, 22, live*projA, P.bg);
    const dn = k ? on(b, 'msa', 30) : live, dm = k ? on(b, 'moe', 30) : live;
    g.gradRect([xm, by, WM*sc, bh], OPS.msa, P.blue, {a:live*dn, glow:k ? 10*gain : 0});
    ink(g, 'MSA2', xm+WM*sc/2, by+bh/2, 22, live*dn, P.bg);
    g.gradRect([xe, by, WE*sc, bh], OPS.moe, P.lightCyan, {a:live*dm, glow:k ? 10*gain : 0});
    ink(g, 'MoE', xe+WE*sc/2, by+bh/2, 22, live*dm, P.bg);
    g.line([TX0, by+bh+8, TX0+WP+WM+WE+20, by+bh+8], P.axis, 1.5, .7*live);
    // Power trace under the blocks, with the limit line.
    const pw = (x:number) => {
      if (x < TX0+WP) return k ? y0+178 : y0+124;
      return x < xe ? y0+166 : y0+162;
    };
    const xs = Array.from({length:61}, (_, i) => mix(TX0, xEnd, i/60));
    const top = xs.map(x => [x, pw(x)] as XY);
    g.poly([...top, [xEnd, py], [TX0, py]], {fill:P.orange, fill2:P.bg, a:live*.9, fillAlpha:.32});
    g.path(top, P.orange, 2, live, false, false, 4);
    g.line([TX0, lim, TX0+WP+WM+WE+20, lim], P.coral, 1.8, live, false, false, true);
    if (!k) {
      const over = on(b, 'projection', 30)*live;
      g.poly([[TX0, y0+124], [TX0+WP, y0+124], [TX0+WP, lim], [TX0, lim]], {fill:P.coral, a:over, fillAlpha:.55, line:P.coral, st:1.5, glow:10});
      ink(g, 'Power Limit · 功耗阈值', TX0+WP+WM+WE+20, lim, 20, live, P.coral, 'left');
    } else {
      ink(g, 'Below Power Limit · 低于功耗阈值', TX0+WP/2, y0+222, 20, on(b, 'threshold', 30), P.green);
    }
    // Clock trace: the projection drags the shared clock down and it stays depressed.
    const ck = (x:number) => {
      if (k) return y0+8+3*Math.exp(-((x-TX0-WP/2)**2)/4000);
      if (x < TX0) return y0+6;
      const d = clamp((x-TX0)/60);
      return mix(y0+6, y0+38, d)-10*clamp((x-TX0-WP)/(WM+WE));
    };
    const cPts = Array.from({length:61}, (_, i) => { const x = mix(TX0-20, xEnd, i/60); return [x, ck(x)] as XY; });
    const run = ramp(f, at(b, k ? 'placeholder' : 'baseline'), 420);
    g.path(trace(cPts, run), P.gold, 3.5, live, true, false, 10);
  });
  // Same duration: the two projection slots line up exactly.
  const mt = on(b, 'matched', 30);
  for (const x of [TX0, TX0+WP]) g.line([x, 300, x, 676], P.lightCyan, 1.5, .8*mt, false, false, true);
  ink(g, 'Same Duration · 同样时长', TX0+WP/2, 586-36, 22, mt, P.lightCyan);
  // Unchanged downstream code.
  const un = on(b, 'unchanged', 30);
  g.path([[TX0+WP+6, 528], [TX0+WP+6, 516], [TX0+WP+WM+WE, 516], [TX0+WP+WM+WE, 528]], P.white, 1.5, .8*un);
  ink(g, 'Unchanged Downstream · 下游代码原样', TX0+WP+(WM+WE)/2, 490, 22, un, P.white);
  // End markers: the placeholder run finishes earlier.
  const endB = TX0+WP+WM+WE, endP = TX0+WP+(WM+WE)*s;
  g.line([endB, 290, endB, 690], P.axis, 1.5, .8*on(b, 'unchanged', 30), false, false, true);
  g.line([endP, 610, endP, 690], P.green, 3, on(b, 'gain', 30), false, false, false, 10);
  g.gradRect([endP, 624, Math.max(0, endB-endP), 48], P.green, P.bg, {a:.6*on(b, 'gain', 30), line:P.green, st:1, main:false});
  ink(g, 'Higher Clock · 更高时钟', endB+20, 590, 22, on(b, 'clock', 30), P.gold, 'left');
  // The hidden bill: coral packets ride from the projection to its successors.
  const bill = on(b, 'upstream', 30);
  if (bill > 0) {
    const arcP = bezPts([TX0+WP/2, 296], [TX0+WP/2, 196], [TX0+WP+WM*.6, 196], [TX0+WP+WM*.6, 296], 30);
    const arcQ = bezPts([TX0+WP/2, 296], [TX0+WP/2, 176], [TX0+WP+WM+WE*.5, 176], [TX0+WP+WM+WE*.5, 296], 30);
    g.path(trace(arcP, ramp(f, at(b, 'upstream'), 50)), P.coral, 2, .8*bill, false, true);
    g.path(trace(arcQ, ramp(f, at(b, 'upstream')+20, 50)), P.coral, 2, .8*bill, false, true);
    stream(g, f, at(b, 'successors'), arcP, 80, 2, P.coral, bill, 'dot', 6);
    stream(g, f, at(b, 'successors')+20, arcQ, 96, 2, P.coral, bill, 'dot', 6);
    ink(g, 'Hidden Bill → Successors · 隐形账单传给后续算子', 960, 168, 22, on(b, 'successors', 30), P.coral, 'left');
  }
  // Right gauge: downstream speed, baseline vs placeholder.
  const ga = on(b, 'unchanged', 30), H = 300, GB = 700;
  ink(g, 'Downstream Speed · 下游速度', 1615, 250, 22, ga, P.gloss);
  g.gradRect([1500, GB-H, 90, H], P.axis, P.bg, {dir:'y', a:ga, line:P.gloss, st:1.5});
  const hp = H*mix(1, 1.1, gain);
  g.gradRect([1640, GB-H, 90, H], OPS.msa, P.bg, {dir:'y', a:ga, line:OPS.msa, st:1.5});
  g.gradRect([1640, GB-hp, 90, hp-H], P.green, P.green, {a:ga*gain, line:P.white, st:1.2, glow:12*gain});
  g.line([1480, GB, 1750, GB], P.white, 2, ga);
  ink(g, 'Baseline', 1545, GB+30, 20, ga, P.gloss);
  ink(g, 'Placeholder', 1685, GB+30, 20, ga, P.gloss);
  tex(g, '\\approx 10\\%', 1685, 320, 46, {a:on(b, 'gain', 16), write:on(b, 'gain', 40), color:P.gold, glow:12*on(b, 'clock', 30)});
  ink(g, 'Beats Skipping Projections · 胜过直接跳过投影', 1615, 790, 22, on(b, 'skip', 30), P.gold);
  // The concept plate.
  const ex = on(b, 'externality', 40);
  ink(g, 'Cross-Operator Power Externality · 跨算子功耗外部性', 760, 836, 32, ex, P.gold);
  g.line([760-380*ex, 862, 760+380*ex, 862], P.gold, 2, ex, false, false, false, 10);
}

// ── 7.3 (question) ──────────────────────────────────────────────────────────
// A fork: dodge the wall (cap / serialize) or accept throttling and cut E_op.
const FORK:XY = [520, 480];
const UP = [...bezPts(FORK, [700, 480], [720, 270], [980, 270], 30), ...seg([980, 270], [1450, 270], 16).slice(1)];
const DN = [...bezPts(FORK, [700, 480], [720, 690], [980, 690], 30), ...seg([980, 690], [1450, 690], 16).slice(1)];
const LANE = seg([110, 480], FORK, 20);
const DU:XY = [1600, 270], DD:XY = [1600, 690];

export function fork(g:Stage, b:Clock) {
  const f = b.frame, a0 = clamp(f/18);
  ink(g, 'Power Wall → Engineering Reflex · 功耗墙下的工程直觉', 960, 104, 30, a0*off(b, 'which', 30), P.white);
  ink(g, 'Which Wins End-to-End? · 哪条路线真能提速？', 960, 104, 38, on(b, 'which', 30), P.gold, 'center', 'question');
  // Incoming lane with the power wall and a sagging shared clock.
  g.path(LANE, P.white, 5, a0, true, false, 8);
  stream(g, f, 0, LANE, 90, 4, P.white, a0, 'dot', 6);
  const w = on(b, 'wall', 30);
  g.gradRect([340, 380, 26, 200], P.coral, P.bg, {dir:'x', a:w, line:P.coral, st:1.5, glow:10});
  ink(g, 'Power Wall · 功耗墙', 353, 350, 22, w, P.coral);
  const ck = on(b, 'clock', 30);
  dial(g, 240, 300, 46, mix(.95, .6, ramp(f, at(b, 'clock'), 120)), P.gold, ck, ck);
  tex(g, vf, 240, 300, 28, {a:ck});
  ink(g, '≈10% Slower Downstream · 下游拖慢约 10%', 330, 600, 22, on(b, 'loss', 30), P.coral);
  // The fork opens.
  const fk = on(b, 'reflex', 40);
  g.path(trace(UP, fk), OPS.qkv, 5, fk > 0 ? 1 : 0, true, false, 10);
  g.path(trace(DN, fk), P.green, 5, fk > 0 ? 1 : 0, true, false, 10);
  // Upper road · cap active compute units, serialize the pipeline, keep boost.
  const cap = on(b, 'cap', 30), ser = on(b, 'serial', 40);
  for (let i = 0; i < 10; i++) for (let j = 0; j < 2; j++) {
    const x = 1040+28*i, y = 302+28*j, idle = i >= 5 ? cap : 0;
    g.data([x, y, 22, 22], idle > .5 ? P.axis : OPS.qkv, fk*mix(.9, .35, idle));
  }
  ink(g, 'Cap Active CUs · 限制活跃计算单元', 1176, 390, 22, cap, P.white);
  ink(g, 'Serialize Pipeline · 流水串行化', 1176, 428, 22, ser, P.white);
  stream(g, f, at(b, 'reflex')+30, UP, 150, 1, P.white, fk, 'block');
  stream(g, f, at(b, 'reflex')+30+75, UP, 150, 1, P.white, fk*(1-ser), 'block');
  ink(g, 'Stay Below Limit at Boost · 留在红线下保睿频', 1176, 222, 22, on(b, 'boost', 30), P.gold);
  dial(g, DU[0], DU[1], 60, .9, OPS.qkv, fk*on(b, 'cap', 30), on(b, 'boost', 30));
  ink(g, 'Hard Cap / Serialization · 主动限核 / 串行化', DU[0], 170, 24, on(b, 'cap', 30), OPS.qkv);
  // Lower road · accept throttling, cut energy per operation inside the kernels.
  const acc = on(b, 'accept', 30), en = on(b, 'energy', 40);
  stream(g, f, at(b, 'reflex')+30, DN, 190, 3, P.white, fk, 'block');
  dial(g, 1100, 600, 34, mix(.9, .62, ramp(f, at(b, 'accept'), 90)), P.gold, acc, acc);
  ink(g, 'Throttle · 降频', 1160, 600, 22, acc, P.gold, 'left');
  tex(g, vE, 1040-12, 640, 30, {a:en, align:'right'});
  g.gradRect([1040, 628, mix(200, 110, ramp(f, at(b, 'energy'), 80)), 24], P.green, P.bg, {a:en, line:P.green, st:1.2, glow:8*en});
  dial(g, DD[0], DD[1], 60, .9, P.green, fk*acc, acc);
  ink(g, 'Accept Throttling · 顺应硬件降频', DD[0], 784, 24, acc, P.green);
  tex(g, `+\\;\\text{cut}\\;${vE}`, DD[0], 836, 28, {a:en});
  // The question hangs over both finish lines.
  const q = on(b, 'which', 30);
  ink(g, 'End-to-End Latency · 端到端延迟', DD[0], 480, 22, q, P.gloss);
  tex(g, '?', DU[0], DU[1], 56, {a:q, write:on(b, 'which', 30), color:P.gold, glow:12*on(b, 'wins', 30)});
  tex(g, '?', DD[0], DD[1], 56, {a:q, write:on(b, 'which', 30), color:P.gold, glow:12*on(b, 'wins', 30)});
}

// ── 7.4 ─────────────────────────────────────────────────────────────────────
// The energy law on a plot: P_dyn ∝ f^κ, divide by f, E_op ∝ f^(κ−1).
const KAP = 2.6, U1 = 1.03, UT = .7;
const PX = (u:number) => 170+620*u, PY = (v:number) => 610-380*v;
const Pd = (u:number) => u**KAP, Eo = (u:number, m=1) => u**(KAP-m);
const BX = 350, BW = 510, LW = 1260;

export function energy(g:Stage, b:Clock) {
  const f = b.frame;
  g.camera(mix(1, 1.02, lin(f, 0, b.row.frames)), 0, 0, [960, 480]);
  const ax = clamp(f/18);
  // Axes.
  g.line([170, 610, 850, 610], P.white, 2, ax, false, true);
  g.line([170, 610, 170, 180], P.white, 2, ax, false, true);
  head(g, [852, 610], 1, 0, P.white, ax);
  head(g, [170, 178], 0, -1, P.white, ax);
  tex(g, vf, 886, 606, 36, {a:ax, align:'left'});
  ink(g, 'Normalized · 归一化', 190, 172, 22, ax, P.gloss, 'left');
  const ub = on(b, 'dynamic', 30);
  g.line([PX(1), 600, PX(1), 620], P.white, 2, ub);
  ink(g, 'Boost · 睿频', PX(1), 652, 22, ub, P.gold);
  // P_dyn curve, then the ÷ f morph sweeps out the field down to E_op.
  const pc = ramp(f, at(b, 'dynamic'), 70), m = ramp(f, at(b, 'energy'), 90), ea = on(b, 'energy', 20);
  const pPts = fn(60, u => PX(U1*u), u => PY(Pd(U1*u)));
  const mPts = fn(60, u => PX(U1*u), u => PY(Eo(U1*u, m)));
  if (ea > 0) g.poly([...mPts, ...[...pPts].reverse()], {fill:P.orange, fill2:P.green, a:ea, fillAlpha:.2, main:false});
  g.path(trace(pPts, pc), P.orange, 5, pc > 0 ? 1 : 0, true, false, 14);
  g.path(mPts, P.green, 5, ea, true, false, 14);
  tex(g, vP, PX(.8)+30, PY(Pd(.8))+44, 34, {a:on(b, 'dynamic', 30), align:'left'});
  tex(g, vE, PX(.42)-14, PY(Eo(.42))-40, 34, {a:ramp(f, at(b, 'energy')+60, 30), align:'right'});
  tex(g, `\\div\\, ${vf}`, PX(.62)-20, PY(.6), 30, {a:ea*off(b, 'accept', 40), align:'right'});
  // Accepting throttling: the operating point slides down; the energy saved per op lights up.
  const acc = on(b, 'accept', 30), u = mix(1, UT, ramp(f, at(b, 'accept'), 120));
  if (acc > 0) {
    const span = fn(30, t => PX(mix(u, 1, t)), t => PY(Pd(mix(u, 1, t))));
    const espan = fn(30, t => PX(mix(u, 1, t)), t => PY(Eo(mix(u, 1, t))));
    g.poly([...span, [PX(1), PY(1)], [PX(u), PY(1)]], {fill:P.orange, a:acc, fillAlpha:.12, main:false});
    g.poly([...espan, [PX(1), PY(1)], [PX(u), PY(1)]], {fill:P.green, fill2:P.lightCyan, a:acc, fillAlpha:.42, line:P.green, st:1.5, glow:14, main:false});
    g.line([PX(u), 610, PX(u), PY(Eo(u))], P.gold, 1.8, .85*acc, false, false, true);
    g.line([PX(u), PY(1), PX(1), PY(1)], P.white, 1.2, .6*acc, false, false, true);
    g.dot(PX(u), PY(Pd(u)), 11, P.orange, acc, true, 12);
    g.dot(PX(u), PY(Eo(u)), 11, P.green, acc, true, 12);
    g.dot(PX(u), 610, 7, P.gold, acc);
    const done = ramp(f, at(b, 'accept')+120, 30);
    ink(g, 'Throttled · 降频', PX(UT), 652, 22, done, P.gold);
    tex(g, `\\Delta ${vE}`, PX(UT)-18, PY(.93)-4, 34, {a:done, align:'right', glow:8});
    ink(g, 'Energy Saved per Op · 单次能耗下降', PX(UT)-18, PY(.93)+46, 20, done, P.green, 'right');
  }
  // Freed power raises downstream clocks.
  const bo = on(b, 'boost', 30);
  if (bo > 0) {
    const ud = mix(.8, .9, ramp(f, at(b, 'boost'), 90));
    g.dot(PX(ud), 610, 9, OPS.msa, bo, true, 12);
    g.line([PX(.8), 594, PX(ud), 594], OPS.msa, 2.5, bo, false, false, false, 8);
    head(g, [PX(ud)+4, 594], 1, 0, OPS.msa, bo*clamp((ud-.8)*40));
    ink(g, 'Downstream Clock ↑ · 下游提频', PX(.85), 562, 20, bo, OPS.msa);
  }
  // Formulas, colour-linked to the curves.
  const FX = 980, F1 = `${vP} \\propto ${vf}^{${vK}}`, F2 = `${vE} \\propto \\frac{${vP}}{${vf}}`;
  tex(g, F1, FX, 200, 56, {align:'left', a:on(b, 'dynamic', 16), write:on(b, 'dynamic', 48), glow:10*on(b, 'exponent', 30)});
  tex(g, `${vK} > 2`, FX+texW(F1, 56)+48, 200, 44, {align:'left', a:on(b, 'exponent', 16), write:on(b, 'exponent', 36)});
  tex(g, F2, FX, 330, 56, {align:'left', a:on(b, 'energy', 16), write:on(b, 'energy', 48)});
  const e2 = at(b, 'energy')+150;
  tex(g, `\\propto ${vf}^{${vK}-1}`, FX+texW(F2, 56)+24, 330, 56,
    {align:'left', a:ramp(f, e2, 16), write:ramp(f, e2, 48), glow:12*ramp(f, at(b, 'accept'), 30)});
  ink(g, 'Physics Favors Throttling · 物理定律支持降频', FX, 432, 28, acc, P.green, 'left');
  // Energy-centric tuning moves: three chips.
  const chips = [['Tile Ordering', '瓦片排序', 'tile'], ['Layout Transforms', '数据布局变换', 'layout'], ['Cooperative Reuse', '协同复用', 'reuse']] as const;
  chips.forEach(([en, zh, cue], i) => {
    const x = FX+273*i, lit = on(b, cue, 30), dimmed = .25+.75*lit;
    g.gradRect([x, 490, 255, 84], P.green, P.lightCyan, {a:on(b, 'tile', 30)*dimmed, glow:8*lit});
    ink(g, en, x+128, 513, 22, on(b, 'tile', 30), P.bg);
    ink(g, zh, x+128, 553, 20, on(b, 'tile', 30), P.bg);
  });
  const tr = on(b, 'traffic', 30);
  ink(g, 'Off-Chip Traffic ↓ in Attention O Projection · 注意力 O 投影片外访存下降', FX, 612, 20, tr, P.gloss, 'left');
  // Bar A · hard caps or serialization: the constrained kernel itself slows 60–150%.
  const ca = on(b, 'cap', 30), rg = ramp(f, at(b, 'regression'), 80), ad = dimTo(1-on(b, 'tile', 40), .35);
  ink(g, 'Hard Cap · 限核', BX-20, 694, 22, ca*ad, OPS.qkv, 'right');
  g.gradRect([BX, 676, BW*mix(1, 1.6, rg), 36], OPS.qkv, P.orange, {a:ca*ad, glow:6*rg});
  g.line([BX+BW, 668, BX+BW, 720], P.white, 1.5, ca*ad, false, false, true);
  ink(g, '1×', BX+BW/2, 694, 22, ca*ad, P.bg, 'center', 'number');
  const rng = on(b, 'regression', 40)*ad;
  g.gradRect([BX+BW*1.6, 678, BW*.9, 32], OPS.qkv, P.bg, {a:.55*rng, line:OPS.qkv, st:1.5, main:false});
  tex(g, '+60\\%', BX+BW*1.6, 742, 26, {a:rng, color:OPS.qkv});
  tex(g, '+150\\%', BX+BW*2.5, 742, 26, {a:rng, color:OPS.qkv});
  ink(g, 'Strict Regression · 严格负优化', BX+BW*2.05, 694, 22, on(b, 'strict', 30)*ad, P.white, 'center', 'anchor', 700);
  // Bar B · multi-layer prefill latency drops nearly 6%; over half comes from downstream.
  const ba = on(b, 'tile', 30), lat = ramp(f, at(b, 'latency'), 70), cut = .06*LW;
  ink(g, 'Energy Tuning · 能效调优', BX-20, 796, 22, ba, P.green, 'right');
  g.gradRect([BX, 778, LW-cut*lat, 36], P.blue, P.green, {a:ba, glow:6*lat});
  if (lat > 0) {
    const x0 = BX+LW-cut, half = on(b, 'half', 30);
    g.rect([x0, 778, cut, 36], P.gold, 2, lat, false, false, 10);
    g.gradRect([x0, 780, cut*.5, 32], P.purple, P.purple, {a:.55*half, line:P.purple, st:0, main:false});
    g.gradRect([x0+cut*.5, 780, cut*.5, 32], OPS.msa, OPS.moe, {a:.9*half, line:P.white, st:1, main:false, glow:8*half});
    g.line([x0+cut*.5, 772, x0+cut*.5, 820], P.white, 1.5, half);
    tex(g, '\\approx 6\\%', BX+LW+20, 796, 32, {align:'left', a:on(b, 'latency', 16), write:on(b, 'latency', 40), color:P.gold, glow:10});
    ink(g, 'Over Half from Faster Downstream · 过半收益来自下游', BX+LW, 848, 20, half, OPS.msa, 'right');
  }
  // ABBA: alternating end-to-end measurement order.
  const ab = on(b, 'validate', 30);
  ['A', 'B', 'B', 'A'].forEach((s, i) => {
    const lit = ramp(f, at(b, 'abba')+10*i, 20);
    g.data([BX+34*i, 834, 28, 26], s === 'A' ? P.lightCyan : P.gold, ab*mix(.4, 1, lit));
    mono(g, s, BX+14+34*i, 847, 20, ab, P.bg);
  });
  ink(g, 'ABBA Order · 交替顺序端到端评测', BX+150, 847, 20, ab, P.gloss, 'left');
}
// (kept for the shared legacy import surface)
void packet; void col;
