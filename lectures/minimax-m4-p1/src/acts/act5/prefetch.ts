// Act 5.6–5.7: Fig 10a MoE Stall Question (holdFrames=180), Fig 10b KL Backward Prefetch Reveal.
import {
  Clock, Stage, P, at, between, bezPts, check, clamp, col, hPath, ink, mix, off, on,
  rail, ramp, stream, tex, trace, vKL, type XY,
} from './kit';

const X0 = 330, X1 = 1740;
const Y_COMP = 262, Y_KV = 402, Y_MOE = 542, BH = 82;

function lanes(g:Stage, a:number) {
  ink(g, 'Compute', X0-24, Y_COMP+BH/2, 26, a, P.white, 'right');
  ink(g, 'KV Exchange', X0-24, Y_KV+BH/2, 24, a, P.lightCyan, 'right');
  ink(g, 'MoE Comm', X0-24, Y_MOE+BH/2, 25, a, P.coral, 'right');
  rail(g, X0, X1, 668, a);
}

function bubbleBox(g:Stage, x:number, y:number, w:number, label:string, a:number) {
  if (a <= .005) return;
  g.rect([x, y, w, BH], P.gloss, 2, a, true, true);
  // Subtle diagonal hatch inside exposed idle bubble.
  const step = 34;
  for (let hx = x+18; hx < x+w-8; hx += step) {
    const xEnd = Math.min(x+w-4, hx+22);
    g.line([hx, y+BH-6, xEnd, y+6], P.axis, 1.2, a*.35);
  }
  ink(g, label, x+w/2, y+BH/2, 24, a, P.gloss);
}

// ── 5.6 · Fig 10a Exposed MoE Stall (QUESTION: keep x∈[850,1070], y>740 empty!) ──
export function stall(g:Stage, b:Clock) {
  const f = b.frame;
  const skel = clamp(f/18);
  const fig = Math.max(skel*.75, on(b, 'figure', 26));
  const comb = on(b, 'combined', 28);
  const disp = on(b, 'dispatch', 28);
  const stalls = on(b, 'stalls', 28);
  const wait = on(b, 'wait', 28);
  const kv = on(b, 'kv', 28);
  const attn = on(b, 'attn', 28);
  const kl = on(b, 'kl', 28);
  const insp = on(b, 'inspect', 28);
  const hid = on(b, 'hidden', 28);
  const exch = on(b, 'exchange', 28);
  const bar = on(b, 'barrier', 28);
  const idle = on(b, 'idle', 28);

  ink(g, 'Fig 10a · Exposed MoE Dispatch Barrier', 180, 84, 32, skel, P.white, 'left');
  ink(g, '跨节点反向分发暴露算力空洞', 1740, 84, 26, skel, P.gloss, 'right');

  // Context banner above the chart (crossfades cleanly into the gold question hook).
  const qAsk = hid;
  ink(g, 'Core-Attention Recomputation · 核心注意力重算', 960, 152, 26,
    on(b, 'recompute', 28)*off(b, 'load', 26), P.lightCyan);
  ink(g, 'Inter-Node MoE Load Imbalance · 跨节点负载不均', 960, 152, 26,
    on(b, 'load', 28)*off(b, 'hidden', 26), P.coral);
  ink(g, 'Why Must KL Backward Wait for MoE? · KL 反向非得等 MoE 吗？', 960, 148, 30, qAsk, P.gold);

  lanes(g, fig);

  // MLP Forward brick on Compute stream.
  g.gradRect([X0, Y_COMP, 240, BH], P.blue, P.cyan, {a:Math.max(skel*.6, comb), line:P.white, st:1.3});
  ink(g, 'MLP Fwd', X0+120, Y_COMP+BH/2, 24, Math.max(skel*.6, comb), P.bg, 'center', 'anchor', 700);

  // Long stalled MoE Dispatch Backward brick on MoE Comm stream.
  const moeW = 685;
  if (disp > .005) {
    g.gradRect([X0, Y_MOE, moeW, BH], P.coral, P.orange, {a:disp, line:P.white, st:1.4, glow:10*bar});
    ink(g, 'MoE Dispatch Backward', X0+moeW/2, Y_MOE+BH/2, 25, disp, P.bg, 'center', 'anchor', 700);
    const moeLane:XY[] = [[X0+16, Y_MOE+BH+14], [X0+moeW-16, Y_MOE+BH+14]];
    stream(g, f, at(b, 'dispatch'), moeLane, 108, 4, P.coral, disp, 6);
  }

  // Barrier guide line rising from MoE Dispatch end up to Compute.
  if (stalls > .005) {
    g.line([X0+moeW, Y_COMP+BH+8, X0+moeW, Y_MOE-8], P.coral, 2.5, stalls, false, true, true, 8*bar);
  }

  // Exposed idle bubbles #1 and #2.
  bubbleBox(g, X0+252, Y_COMP, 433, 'Wait for MoE', wait);
  bubbleBox(g, X0+697, Y_COMP, 192, 'Wait KV', kv);

  // Main KV Exchange running after MoE finishes.
  if (kv > .005) {
    g.gradRect([X0+697, Y_KV, 192, BH], P.cyan, P.bg, {a:kv*.92, line:P.lightCyan, st:1.8, glow:8*exch});
    ink(g, 'Main KV', X0+697+96, Y_KV+BH/2, 23, kv, P.lightCyan);
    g.line([X0+889, Y_COMP+BH+8, X0+889, Y_KV-8], P.lightCyan, 2, kv*.8, false, false, true);
  }

  // Downstream Attention Recompute & Indexer KL Backward.
  if (attn > .005) {
    g.gradRect([X0+901, Y_COMP, 224, BH], P.blue, P.cyan, {a:attn, line:P.white, st:1.3});
    ink(g, 'Attn Recomp', X0+901+112, Y_COMP+BH/2, 22, attn, P.bg, 'center', 'anchor', 700);
  }
  if (kl > .005) {
    const klX = X0+1137, klW = 273;
    g.gradRect([klX, Y_COMP, klW, BH], P.purple, P.magenta,
      {a:kl, line:insp > .2 ? P.gold : P.white, st:mix(1.4, 2.8, insp), glow:14*insp});
    ink(g, 'Indexer KL Bwd', klX+klW/2, Y_COMP+BH/2, 24, kl, P.bg, 'center', 'anchor', 700);
  }

  // Question arcs: can we pull BOTH Indexer KL Backward and Main KV ahead of the MoE barrier?
  if (hid > .01) {
    const klArc = bezPts([X0+1273, Y_COMP-6], [X0+1150, 178], [X0+760, 178], [X0+480, Y_COMP-10], 30);
    g.path(trace(klArc, hid), P.gold, 3, hid, false, true, 10);
    g.dot(X0+480, Y_COMP-10, 6, P.gold, hid, false, 8);
    tex(g, `${vKL}\\;\\xrightarrow{\\;?\\;}`, X0+1273, 214, 34, {a:hid, write:on(b, 'hidden', 36), color:P.gold, glow:10});
  }
  if (exch > .01) {
    const kvArc = bezPts([X0+793, Y_KV+BH+6], [X0+680, 520], [X0+540, 520], [X0+450, Y_KV+BH+6], 24);
    g.path(trace(kvArc, exch), P.gold, 2.8, exch, false, true, 8);
    g.dot(X0+450, Y_KV+BH+6, 5.5, P.gold, exch, false, 6);
  }
  // Idle bubble emphasis bracket above the two gaps (y = 244, zero overlap with anything).
  if (idle > .01) {
    g.path([[X0+252, 248], [X0+252, 236], [X0+889, 236], [X0+889, 248]], P.gold, 2.2, idle);
    ink(g, 'Erase Idle Gaps? · 填平空洞？', X0+570, 216, 22, idle, P.gold);
  }

  // Note: y > 710 is intentionally 100% empty so the gold countdown ring at (960, 831) sits in clean black space!
}

// ── 5.7 · Fig 10b Forward-Only KL Dependency & Prefetch Schedule Reveal ───────
export function prefetch(g:Stage, b:Clock) {
  const f = b.frame;
  const skel = clamp(f/18);
  const dep = off(b, 'fig', 34);

  // ── PHASE A (0..750f): Causal Dependency Graph — Severing Downstream Gradient Link ──
  if (dep > .005) {
    ink(g, 'Detached Index Branch · 索引分支梯度解耦', 180, 92, 32, skel*dep, P.white, 'left');
    ink(g, 'Fig 10b · Insight', 1740, 92, 24, skel*dep, P.gold, 'right', 'source');

    const fwdIn = Math.max(skel*.45, on(b, 'forward', 26))*dep;
    const stats = Math.max(skel*.45, on(b, 'stats', 26))*dep;
    const klA = Math.max(skel*.65, on(b, 'kl', 26))*dep;
    const det = on(b, 'detach', 40);
    const depA = on(b, 'depends', 26)*dep;

    // Left inputs: Forward Tensors (green) & Saved Statistics (gold).
    g.gradRect([200, 226, 360, 86], P.cyan, P.green, {a:fwdIn, line:P.white, st:1.4, glow:8*on(b, 'forward', 24)});
    ink(g, 'Forward Tensors · 前向张量', 380, 269, 24, fwdIn, P.bg, 'center', 'anchor', 700);

    g.gradRect([200, 440, 360, 86], P.gold, P.orange, {a:stats, line:P.white, st:1.4, glow:8*on(b, 'stats', 24)});
    ink(g, 'Saved Statistics · 保存统计量', 380, 483, 24, stats, P.bg, 'center', 'anchor', 700);

    // Center focus node: Indexer KL Backward.
    g.gradRect([810, 314, 350, 124], P.purple, P.magenta, {a:klA, line:P.white, st:1.8, glow:12*klA});
    ink(g, 'Indexer KL Backward', 985, 350, 26, klA, P.bg, 'center', 'anchor', 700);
    ink(g, '索引器 KL 反向计算', 985, 404, 21, klA, P.bg, 'center', 'anchor', 400);

    // Glowing bezier data lanes from Forward Tensors & Stats -> KL Backward.
    const laneTop = hPath([560, 269], [810, 352], 24);
    const laneBot = hPath([560, 483], [810, 400], 24);
    g.path(laneTop, P.green, 3.2, Math.max(fwdIn*.6, depA), true, false, 8*depA);
    g.path(laneBot, P.gold, 3.2, Math.max(stats*.6, depA), true, false, 8*depA);
    stream(g, f, at(b, 'forward'), laneTop, 72, 3, P.green, fwdIn, 6.5);
    stream(g, f, at(b, 'stats'), laneBot, 72, 3, P.gold, stats, 6.5);

    // Right node: Downstream Attention Gradient — dims as the fake dependency snaps!
    const downDim = mix(1, .28, det)*dep;
    g.gradRect([1400, 318, 320, 116], P.blue, P.bg, {a:Math.max(skel*.6, 1)*downDim, line:P.blue, st:1.8});
    ink(g, 'Downstream Attn Grad', 1560, 352, 22, downDim, P.gloss);
    ink(g, '下游注意力反向梯度', 1560, 402, 20, downDim, P.gloss);

    // Snapping link + glowing gold causal shear.
    g.line([1166, 376, mix(1394, 1228, det), 376], P.axis, 3, dep*.85, false, true, true);
    g.line([1394, 376, mix(1394, 1332, det), 376], P.axis, 3, dep*.85, false, true, true);
    if (det > .02) {
      const sx = 1280, sy = 376;
      g.line([sx-24, sy-30, sx+24, sy+30], P.gold, 4.5, dep*det, false, false, false, 14);
      g.line([sx-24, sy+30, sx+24, sy-30], P.gold, 4.5, dep*det, false, false, false, 14);
      ink(g, 'Detached · 梯度断开', sx, sy-56, 22, dep*det, P.gold);
    }

    // Colour-linked LaTeX Write expressing exact forward-only causal independence!
    const eqLatex = `${vKL} = f(${col(P.green, 'X_{\\text{fwd}}')},\\,${col(P.gold, '\\text{Stats}')}) \\;\\perp\\; ${col(P.axis, '\\nabla\\text{Attn}_{\\text{down}}')}`;
    tex(g, eqLatex, 960, 646, 44, {a:on(b, 'depends', 16)*dep, write:on(b, 'depends', 52), glow:10*on(b, 'downstream', 24)});
    ink(g, 'Needs Zero Downstream Attention Gradients · 无需等待下游梯度', 960, 728, 26,
      on(b, 'downstream', 28)*dep, P.gold);
  }

  // ── PHASE B (750..2075f): Fig 10b Live Morph Schedule — Erasing Both Stalls ──
  const fig = on(b, 'fig', 30);
  if (fig <= .002) return;

  ink(g, 'Fig 10b · KL Backward Prefetch Schedule', 180, 88, 32, fig, P.white, 'left');
  ink(g, '前移投影重算与 KL 反向，彻底填平空洞', 1740, 88, 26, fig, P.gloss, 'right');

  lanes(g, fig);

  const shift = between(b, 'proj', 'front');
  const kvMove = between(b, 'k', 'mlp');
  const slide = between(b, 'sparse', 'fill');
  const oldBub = fig*off(b, 'proj', 26);
  const oldBub2 = fig*off(b, 'sparse', 24);

  // Fading ghosts of the two old exposed stalls.
  bubbleBox(g, X0+252, Y_COMP, 433, 'Wait for MoE', oldBub);
  bubbleBox(g, X0+697, Y_COMP, 192, 'Wait KV', oldBub2);

  // 1) Projection Recompute glides straight to the front!
  const projA = on(b, 'proj', 24);
  if (projA > .005) {
    const px = mix(X0+900, X0, shift);
    const py = mix(172, Y_COMP, between(b, 'front', 'mlp'));
    g.gradRect([px, py, 206, BH], P.lightCyan, P.cyan, {a:projA, line:P.white, st:1.3, glow:6*shift});
    ink(g, 'QKV Recomp', px+103, py+BH/2, 22, projA, P.bg, 'center', 'anchor', 700);
  }

  // 2) MLP Forward slides right behind QKV Recompute.
  const mlpX = mix(X0, X0+218, shift), mlpW = 242;
  g.gradRect([mlpX, Y_COMP, mlpW, BH], P.blue, P.cyan, {a:fig, line:P.white, st:1.3});
  ink(g, 'MLP Fwd', mlpX+mlpW/2, Y_COMP+BH/2, 24, fig, P.bg, 'center', 'anchor', 700);

  // 3) K + KV Exchange glides directly underneath MLP Forward, connected by glowing overlap ribbon!
  const kA = on(b, 'k', 24);
  if (kA > .005) {
    const kx = mix(X0+697, X0+218, kvMove);
    if (kvMove > .15) {
      g.zoomRibbon([mlpX+4, mlpX+mlpW-4, Y_COMP+BH], [kx+4, kx+mlpW-4, Y_KV], P.lightCyan,
        {fill2:P.cyan, line:P.lightCyan, st:1, a:kA*kvMove*.65, fillAlpha:.14});
    }
    g.gradRect([kx, Y_KV, mlpW, BH], P.cyan, P.bg, {a:kA*.92, line:P.lightCyan, st:1.8});
    ink(g, 'K + KV Exch', kx+mlpW/2, Y_KV+BH/2, 23, kA, P.lightCyan);
  }

  // 4) MoE Dispatch Backward sits at X0+472..X0+1040 (width 568).
  const moeX = X0+472, moeW = 568;
  const dispA = Math.max(fig*.75, on(b, 'dispatch', 24));
  g.gradRect([moeX, Y_MOE, moeW, BH], P.coral, P.orange, {a:dispA, line:P.white, st:1.4});
  ink(g, 'MoE Dispatch Backward', moeX+moeW/2, Y_MOE+BH/2, 24, dispA, P.bg, 'center', 'anchor', 700);

  // 5) Sparse Attn Recompute + Indexer KL Backward slide cleanly over the entire MoE window!
  const spA = on(b, 'sparse', 24);
  const idxA = on(b, 'indexer', 24);
  const spX = mix(X0+901, moeX, slide), spW = 266;
  const klX = mix(X0+1137, moeX+spW+12, slide), klW = moeW-spW-12;

  if (slide > .15 && Math.max(spA, idxA) > .01) {
    g.zoomRibbon([moeX+4, moeX+moeW-4, Y_COMP+BH], [moeX+4, moeX+moeW-4, Y_MOE], P.green,
      {fill2:P.purple, line:P.green, st:1.2, a:slide*Math.max(spA, idxA)*.55, fillAlpha:.11});
  }
  if (spA > .005) {
    g.gradRect([spX, Y_COMP, spW, BH], P.blue, P.cyan, {a:spA, line:P.white, st:1.3, glow:6*slide});
    ink(g, 'Sparse Recomp', spX+spW/2, Y_COMP+BH/2, 22, spA, P.bg, 'center', 'anchor', 700);
  }
  if (idxA > .005) {
    g.gradRect([klX, Y_COMP, klW, BH], P.purple, P.magenta, {a:idxA, line:P.white, st:1.5, glow:12*slide});
    ink(g, 'Indexer KL Bwd', klX+klW/2, Y_COMP+BH/2, 23, idxA, P.bg, 'center', 'anchor', 700);
  }

  // 6) Right segment: Main Attn Backward + overlapped dK/dKV Reduction (prefetched tensors ready!).
  const mX = moeX+moeW+12, mW = X1-mX;
  const mainA = on(b, 'main', 26);
  const readyA = on(b, 'ready', 26);
  const dkA = on(b, 'dk', 24);
  const dkvA = on(b, 'dkv', 24);

  if (mainA > .005) {
    g.gradRect([mX, Y_COMP, mW, BH], P.blue, P.cyan, {a:mainA, line:P.white, st:1.4, glow:8*readyA});
    ink(g, 'Main Attn Bwd', mX+mW/2, Y_COMP+BH/2, 23, mainA, P.bg, 'center', 'anchor', 700);
  }
  if (Math.max(dkA, dkvA) > .005) {
    const redA = Math.max(dkA, dkvA);
    g.zoomRibbon([mX+4, mX+mW-4, Y_COMP+BH], [mX+4, mX+mW-4, Y_KV], P.green,
      {fill2:P.cyan, line:P.green, st:1, a:redA*.6, fillAlpha:.13});
    g.gradRect([mX, Y_KV, mW, BH], P.cyan, P.green, {a:redA, line:P.white, st:1.4, glow:8*dkvA});
    ink(g, 'dK + dKV Reduce', mX+mW/2, Y_KV+BH/2, 23, redA, P.bg, 'center', 'anchor', 700);
  }
  if (readyA > .01) {
    check(g, mX+26, Y_MOE+BH/2, 22, P.green, readyA);
    ink(g, 'Prefetched Ready · 预取就位', mX+52, Y_MOE+BH/2, 22, readyA, P.green, 'left');
  }

  // Bottom payoff equation: Exposed Wait = 0!
  const ovl = on(b, 'overlap', 24);
  tex(g, `\\text{Exposed Wait} = ${col(P.green, '0')}`, 960, 756, 44,
    {a:ovl, write:on(b, 'overlap', 42), glow:14*ovl});
  ink(g, '两处阻塞空洞彻底归零 · Both MoE & KV Stalls Erased', 960, 826, 25, ovl, P.green);
}
