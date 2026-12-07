// Refined 3B1B Cinema scenes for §3.3.3 AFD Asymmetry (Eq 19), Aggregation (Eq 20), and EP32 Question (Scenes 7–9).
import {
  P, along, at, axes, clamp, cross, cycle, dimTo, grad, heroDot, hPath, ink, mix, mono, on, stream,
  surround, tex, trace, vBb, vBco, vBeta, vC, vDD, vGg, vIffn, vImax, vNe, vNh, vRA, vTA, vTC,
  vTF, type Draw, type XY,
} from './kit';

// ── 6.7 afd_colocation_asymmetry_eq19 ────────────────────────────────────────
export const asymmetry:Draw = (g, b) => {
  const f = b.frame;
  const intro = clamp(f/22);

  const afdOn = on(b, 'afd', 32);
  const coOn = on(b, 'co', 36);
  const batchOn = on(b, 'batch', 34);
  const oppOn = on(b, 'opp', 40);
  const eqOn = on(b, 'eq', 34);
  const fp4On = on(b, 'fp4', 32);
  const hOn = on(b, 'h', 30);
  const fOn = on(b, 'f', 30);
  const intOn = on(b, 'intensity', 54);
  const maxOn = on(b, 'max', 38);
  const halfOn = on(b, 'half', 42);
  const belowOn = on(b, 'below', 44);
  const largeOn = on(b, 'larger', 44);
  const smallOn = on(b, 'small', 44);

  // Floating centered Eq (19) directly on pure black (3B1B Write animation, zero static floor).
  const eq19 = `${vIffn}(${vNe}) = \\frac{6 h f\\, ${vNe}}{3 ${vBeta} h f + ${vC}\\, ${vNe}} = ${vImax} \\cdot \\frac{${vNe}}{${vNe} + ${vNh}}`;
  tex(g, eq19, 960, 114, 38, {a:1, write:intOn});
  ink(g, 'Eq 19 (§3.3.3)', 1760, 82, 18, .40*Math.max(intro*.4, eqOn), P.gloss, 'right', 'source');

  // Crisp FP4 SwiGLU parameter line floating quietly beneath Eq 19 (no card!).
  if (fp4On > .005) {
    ink(g, 'FP4 SwiGLU Routed Expert', 690, 194, 22, fp4On, P.gloss, 'right');
    tex(g, 'h = 7{,}168', 740, 194, 24, {a:Math.max(fp4On*.4, hOn), color:P.white, align:'left'});
    tex(g, 'f = 5{,}120', 960, 194, 24, {a:Math.max(fp4On*.4, fOn), color:P.white, align:'left'});
    tex(g, `${vC} = ${vBeta} h + 2 ${vBeta} f + 2 h`, 1170, 194, 22, {a:Math.max(fp4On*.3, intOn), color:P.gloss, align:'left'});
  }

  // Hero apparatus: Hyperbolic arithmetic intensity curve I_FFN(n_e) on quiet 1px axes.
  const OX = 280, OY = 716, PW = 1340, PH = 420;
  const axA = Math.max(intro*.55, afdOn);
  axes(g, OX, OY, PW, PH, axA, {gridLines:4});

  tex(g, `${vIffn}(${vNe})`, OX-18, OY-PH-28, 28, {a:axA, align:'left'});
  ink(g, 'Tokens per Expert', OX+PW/2-36, OY+52, 24, axA, P.white, 'right');
  tex(g, vNe, OX+PW/2-18, OY+52, 26, {a:axA, align:'left'});

  // Normalized coordinates: x in [0, 5.5] measured in units of n_{1/2}; y = x / (x + 1) in [0, 1].
  const XMAX = 5.5;
  const pt = (u:number):XY => {
    const xVal = u*XMAX;
    const yVal = xVal/(xVal+1);
    return [OX+PW*u, OY-PH*yVal];
  };
  const curvePts:XY[] = Array.from({length:81}, (_, i) => pt(i/80));
  const halfU = 1/XMAX; // x = n_{1/2} -> y = 0.5 I_max
  const [hx, hy] = pt(halfU);

  // Horizontal dashed asymptote I_max (P.green).
  if (maxOn > .005) {
    const asyY = OY-PH;
    g.line([OX, asyY, OX+PW*maxOn, asyY], P.green, 2, .85*maxOn, false, true, true);
    tex(g, vImax, OX+PW+24, asyY, 28, {a:maxOn, align:'left'});
  }

  // Luminous vertical gradient polygon under Weight-Bound Flat Latency Regime (n_e < n_{1/2}).
  if (belowOn > .005) {
    const subPts:XY[] = [[OX, OY]];
    for (let i = 0; i <= 24; i++) subPts.push(pt(halfU*(i/24)));
    subPts.push([hx, OY]);
    g.poly(subPts, {fill:P.lightCyan, fill2:P.blue, a:belowOn, fillAlpha:.22, line:P.blue, st:0, main:true});
    ink(g, 'Weight-Bound', (OX+hx)/2, OY-76, 22, belowOn, P.lightCyan, 'center', 'anchor', 700);
    ink(g, '延迟平直', (OX+hx)/2, OY-42, 20, belowOn, P.gloss);
  }

  // Luminous vertical gradient wash under the hyperbolic saturation curve + crisp purple trace.
  const curveT = Math.max(intro*.15, Math.max(coOn*.55, intOn));
  const drawn = trace(curvePts, curveT);
  if (drawn.length >= 2) {
    g.poly([...drawn, [drawn[drawn.length-1][0], OY], [OX, OY]],
      {fill:P.purple, fill2:P.bg, a:.18*axA, fillAlpha:1, line:P.purple, st:0, main:false});
    g.path(drawn, P.purple, 3.8, axA, true);
  }

  // Vertical gold hairline at half-saturation scale n_{1/2}.
  if (halfOn > .005) {
    g.line([hx, OY, hx, hy], P.gold, 2.2, halfOn, false, true, true);
    g.line([OX, hy, hx, hy], P.gold, 1.5, .55*halfOn, false, false, true);
    g.dot(hx, hy, 7.5, P.gold, halfOn, true);
    g.dot(hx, hy, 3, P.bg, halfOn);
    tex(g, vNh, hx, OY+30, 26, {a:halfOn});
    tex(g, `\\tfrac{1}{2}${vImax}`, OX-16, hy, 22, {a:halfOn, align:'right'});
  }

  // Opposing operating points: Colocation ties them together; Attention wants LEFT (small b), FFN wants RIGHT (large n_e)!
  const attU = mix(.22, .065, Math.max(oppOn*.6, smallOn));
  const ffnU = mix(.22, .72, Math.max(oppOn*.6, largeOn));
  const [ax, ay] = pt(attU);
  const [fx, fy] = pt(ffnU);

  const markerA = Math.max(coOn, batchOn);
  if (markerA > .005) {
    // Tension tether under Colocation showing why forcing one batch size breaks both!
    const tetherA = markerA*(1-largeOn*.35);
    g.line([ax, ay, fx, fy], P.coral, 2, .70*tetherA, false, false, true);
    if (oppOn > .05 && largeOn < .9) {
      ink(g, '合置被迫共享批尺寸', (ax+fx)/2, Math.min(ay, fy)-46, 22,
        oppOn*(1-largeOn*.7), P.coral);
    }

    // Moving Hero Dot #1: Attention operating point (restrained focal glow = 6).
    heroDot(g, ax, ay, 10, P.lightCyan, markerA, {core:P.bg, glow:6});
    if (smallOn > .05 || oppOn > .1) {
      const sa = Math.max(oppOn*.7, smallOn);
      g.line([ax+14, ay-26, Math.max(OX+24, ax-46), ay-26], P.lightCyan, 2.4, sa, true);
      ink(g, 'Attention', OX+24, ay-84, 22, sa, P.lightCyan, 'left', 'anchor', 700);
      ink(g, '小微批低延迟', OX+24, ay-54, 20, sa*.9, P.gloss, 'left');
    }

    // Moving Hero Dot #2: MoE FFN operating point (restrained focal glow = 6).
    heroDot(g, fx, fy, 10, P.purple, markerA, {core:P.bg, glow:6});
    if (largeOn > .05 || oppOn > .1) {
      const la = Math.max(oppOn*.7, largeOn);
      g.line([fx-54, fy+36, fx+54, fy+36], P.purple, 2.4, la, true);
      ink(g, 'MoE FFN (渴望大批量)', fx, fy+66, 22, la, P.purple, 'center', 'anchor', 700);
      ink(g, 'Absorbs Larger Batches', fx, fy+96, 20, largeOn, P.gloss);
    }
  }
};

// ── 6.8 afd_aggregation_math_eq20 ────────────────────────────────────────────
export const aggregate:Draw = (g, b) => {
  const f = b.frame;
  const intro = clamp(f/22);

  const coOn = on(b, 'co', 30);
  const kOn = on(b, 'k', 28);
  const eOn = on(b, 'e', 28);
  const meanOn = on(b, 'mean', 44);
  const sloOn = on(b, 'slo', 36);
  const fanOn = on(b, 'fan', 36);
  const afdOn = on(b, 'afd', 42);
  const rankOn = on(b, 'rank', 38);
  const grpOn = on(b, 'group', 38);
  const epOn = on(b, 'ep', 34);
  const eqOn = on(b, 'eq', 50);
  const ratioOn = on(b, 'ratio', 36);
  const steadyOn = on(b, 'steady', 38);
  const maxOn = on(b, 'max', 36);

  // Spotlight balance: Left shines early, dims smoothly during AFD reveal, settles clearly at end.
  const settle = on(b, 'max', 48);
  const leftFocus = mix(1, mix(.32, .68, settle), afdOn);
  const rightFocus = afdOn;

  // Quiet vertical divider directly on pure black (ZERO outer cards!).
  g.line([820, 108, 820, 818], P.axis, 1.2, .32*Math.max(intro*.4, afdOn), false, true);
  ink(g, 'Eq 20 (§3.3.3)', 1760, 82, 18, .40*eqOn, P.gloss, 'right', 'source');

  // ── LEFT SIDE: Colocation (x=130..770) ──
  const LCX = 450;
  const la = Math.max(intro*.55, coOn)*leftFocus;
  ink(g, 'Colocation (合置模式)', LCX, 106, 30, la, P.white, 'center', 'anchor', 700);

  const coLatex = `n_{e}^{\\mathrm{co}} = \\frac{s\\, K\\, ${vDD}\\, ${vBco}}{E}`;
  tex(g, coLatex, LCX, 198, 36, {a:leftFocus, write:meanOn});
  tex(g, 'K = 4,\\;\\; E = 384', LCX, 266, 24, {a:Math.max(kOn, eOn)*leftFocus, color:P.gloss});

  // 2×4 coupled GPUs (each rank holds BOTH Attention & MoE with luminous gradients).
  const gx0 = 216, gy0 = 338, cw = 104, ch = 76, gap = 16;
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < 4; c++) {
      const x = gx0+c*(cw+gap), y = gy0+r*(ch+gap);
      grad(g, [x, y, cw, ch/2-2], P.blue, P.lightCyan, la, {fillAlpha:.88, line:P.white, st:1, main:true});
      grad(g, [x, y+ch/2+2, cw, ch/2-2], P.purple, P.magenta, la, {fillAlpha:.88, line:P.white, st:1, main:true});
      if (r === 0 && c === 0) {
        ink(g, 'Attn', x+cw/2, y+ch/4-1, 20, la, P.bg, 'center', 'anchor', 700);
        ink(g, 'MoE', x+cw/2, y+3*ch/4+1, 20, la, P.white, 'center', 'anchor', 700);
      }
    }
  }

  // Two colocation dilemmas floating quietly underneath (no boxed cards!).
  if (sloOn > .005) {
    cross(g, 232, 574, 12, P.coral, sloOn*leftFocus);
    tex(g, `${vBco} \\uparrow`, 262, 574, 24, {a:sloOn*leftFocus, align:'left'});
    ink(g, 'Breaks Latency SLO (撞破延迟红线)', 352, 574, 22, sloOn*leftFocus, P.coral, 'left');
  }
  if (fanOn > .005) {
    cross(g, 232, 636, 12, P.coral, fanOn*leftFocus);
    tex(g, `${vDD} \\uparrow`, 262, 636, 24, {a:fanOn*leftFocus, align:'left'});
    ink(g, 'Dispatch / Combine Fan-Out Explodes', 340, 636, 22, fanOn*leftFocus, P.coral, 'left');
    ink(g, '跨节点通信扇出爆炸', 340, 670, 20, fanOn*leftFocus*.85, P.gloss, 'left');
  }

  // ── RIGHT SIDE: AFD Disaggregated Pools & Eq (20) (x=880..1760) ──
  if (rightFocus > .005) {
    const RCX = 1320;
    ink(g, 'AFD: Attention–FFN Disaggregation', RCX, 106, 30, rightFocus, P.white, 'center', 'anchor', 700);

    // Floating Eq (20) with 3B1B Write animation + gold SurroundingRectangle around b R_A / 12 g!
    const eq20 = `n_{e}^{\\mathrm{AFD}} = \\frac{s\\, K\\, ${vBb}\\,(${vRA}/${vGg})}{E} \\approx \\frac{${vBb}\\,${vRA}}{12\\,${vGg}}`;
    tex(g, eq20, RCX, 198, 36, {a:rightFocus, write:eqOn});
    if (ratioOn > .005) {
      surround(g, [RCX+182, 152, 146, 92], P.gold, ratioOn*rightFocus, {st:1.5});
    }

    // Left column: R_A Attention ranks (small micro-batch b).
    const ax = 930, aw = 148, ah = 46, agap = 12;
    const rankYs = [312, 370, 428, 486, 544];
    const rA = Math.max(rightFocus*.45, rankOn);
    ink(g, 'Attention Pool', ax+aw/2, 280, 22, rA, P.lightCyan, 'center', 'anchor', 700);
    rankYs.forEach((ry, i) => {
      const ra = rA*clamp(rA*1.5-i*.12);
      grad(g, [ax, ry, aw, ah], P.blue, P.lightCyan, ra, {fillAlpha:.90, line:P.white, st:1, main:true});
      ink(g, `Attn ${i+1}`, ax+aw/2, ry+ah/2, 20, ra, P.bg, 'center', 'anchor', 700);
    });
    tex(g, `${vRA}\\text{ ranks }(${vBb})`, ax+aw/2, 622, 22, {a:rA, color:P.lightCyan});

    // Right column: g fixed-width EP16 FFN groups (total 16g GPUs).
    const fx = 1470, fw = 240, fh = 96;
    const grpYs = [338, 488];
    const gA = Math.max(rightFocus*.4, grpOn);
    ink(g, 'FFN Pool (16g GPUs)', fx+fw/2, 280, 22, gA, P.purple, 'center', 'anchor', 700);
    grpYs.forEach((gy, j) => {
      grad(g, [fx, gy, fw, fh], P.purple, P.magenta, gA, {fillAlpha:.90, line:P.white, st:1, main:true});
      surround(g, [fx-4, gy-4, fw+8, fh+8], P.cyan, epOn*gA, {st:1.6});
      ink(g, `EP16 Group ${j+1}`, fx+fw/2, gy+fh/2-14, 22, gA, P.white, 'center', 'anchor', 700);
      ink(g, '固定宽度 EP16', fx+fw/2, gy+fh/2+18, 20, Math.max(gA*.5, epOn), P.gold);
    });
    tex(g, `${vGg}\\text{ groups }\\times 16`, fx+fw/2, 622, 22, {a:gA, color:P.purple});

    // Lively S-curve token aggregation funnel from R_A Attention ranks -> g EP16 FFN groups!
    const flowA = Math.max(rankOn*.7, grpOn);
    if (flowA > .005) {
      rankYs.forEach((ry, i) => {
        const targetGy = grpYs[i < 3 ? 0 : 1]+fh/2+(i%3-1)*20;
        const p = hPath([ax+aw+6, ry+ah/2], [fx-8, targetGy], 26);
        g.path(trace(p, flowA), P.orange, 1.8, .65*flowA);
        stream(g, f, at(b, 'rank')+i*12, p, 58, 2, P.gold, flowA, 4.6);
        // 1 restrained focal hero bead on the center funnel lane.
        if (i === 2 && flowA > .2) {
          const u = cycle(Math.max(0, f-(at(b, 'rank')+24)), 58);
          const env = clamp(u/.08)*clamp((1-u)/.08)*flowA;
          const [bx, by] = along(p, u);
          heroDot(g, bx, by, 6.5, P.gold, env, {core:P.white, glow:6});
        }
      });
      ink(g, 'Token Aggregation', (ax+aw+fx)/2, 304, 20, flowA, P.orange);
      ink(g, '微批流水聚合', (ax+aw+fx)/2, 608, 20, flowA, P.gloss);
    }

    // Bottom steady-state pipeline cadence floating cleanly directly on black.
    if (steadyOn > .005) {
      ink(g, 'Steady-State Interval (稳态流水节拍)', RCX, 706, 22, steadyOn, P.gloss);
      tex(g, `\\Delta t = \\max(${vTA},\\; ${vTF},\\; ${vTC})`, RCX, 766, 36, {a:steadyOn, write:maxOn});
      if (maxOn > .4) {
        surround(g, [RCX-210, 734, 420, 64], P.gold, clamp((maxOn-.4)/.5)*steadyOn*.75, {st:1.5});
      }
    }
  }
};

// ── 6.9 why_not_ep32_question (kind: question, holdFrames: 180) ──────────────
// Countdown ring auto-renders at (960, 831) r=34 — keep y > 730 spaciously clear!
export const epQuestion:Draw = (g, b) => {
  const f = b.frame;
  const intro = clamp(f/22);

  const fixOn = on(b, 'fix', 32);
  const ep16On = on(b, 'ep16', 36);
  const ruleOn = on(b, 'rule', 36);
  const dblOn = on(b, 'double', 36);
  const readOn = on(b, 'read', 34);
  const halveOn = on(b, 'halve', 42);
  const whyOn = on(b, 'why', 40);
  const ep32On = on(b, 'ep32', 42);
  const againOn = on(b, 'again', 34);

  // Floating centered prompt directly on pure black (zero header rule).
  ink(g, 'Why Fix FFN Groups Strictly at EP16?', 960, 96, 36, Math.max(intro*.45, fixOn), P.white, 'center', 'anchor', 700);
  ink(g, '既然 EP8 → EP16 耗时折半，为何不扩至 EP32？', 960, 146, 24, whyOn, P.gold);

  // Clean horizontal reference gridlines & baseline (y=240..646, leaving y=730..890 100% open!).
  const OX = 280, OY = 646, PW = 1360, PH = 380;
  const baseA = Math.max(intro*.6, fixOn);
  axes(g, OX, OY, PW, PH, baseA, {gridLines:4});
  ink(g, 'FFN Weight-Read Latency', OX-16, OY-PH-26, 22, baseA, P.gloss, 'left');

  // Three descending luminous gradient steps: EP8 (2x), EP16 (1x), EP32 (0.5x?).
  const bw = 270;
  const x8 = 360, x16 = 825, x32 = 1290;
  const h8 = 340, h16 = 170, h32 = 85;

  // Crisp Y-axis reference ticks & whisper-quiet dashed projection hairlines broken cleanly around bars.
  mono(g, '2×', OX-18, OY-h8, 20, baseA*.85, P.purple, 'right');
  mono(g, '1×', OX-18, OY-h16, 20, Math.max(baseA*.5, ep16On), P.cyan, 'right');
  mono(g, '0.5×', OX-18, OY-h32, 20, Math.max(baseA*.25, whyOn), P.gold, 'right');
  g.line([OX, OY-h8, x8-4, OY-h8], P.purple, 1.2, .45*baseA, false, false, true);
  const a16Guide = .45*Math.max(baseA*.4, ep16On);
  g.line([OX, OY-h16, x8-4, OY-h16], P.cyan, 1.2, a16Guide, false, false, true);
  g.line([x8+bw+4, OY-h16, x16-4, OY-h16], P.cyan, 1.2, a16Guide, false, false, true);
  if (whyOn > .05) {
    const a32Guide = .35*whyOn;
    g.line([OX, OY-h32, x8-4, OY-h32], P.gold, 1.2, a32Guide, false, false, true);
    g.line([x8+bw+4, OY-h32, x16-4, OY-h32], P.gold, 1.2, a32Guide, false, false, true);
    g.line([x16+bw+4, OY-h32, x32-4, OY-h32], P.gold, 1.2, a32Guide, false, false, true);
  }

  // Spotlight evolution: EP8 dims slightly once ruled out; EP16 stays crisp; EP32 spotlights on question!
  const a8 = baseA*dimTo(1-ruleOn*.45+dblOn*.35-halveOn*.40, .42);
  const a16 = Math.max(baseA*.55, ep16On)*dimTo(1-whyOn*.22, .65);
  const a32 = Math.max(baseA*.28, Math.max(whyOn*.75, ep32On));

  // Bar 1: EP8 (2x FFN weight read — luminous purple->magenta vertical gradient).
  grad(g, [x8, OY-h8, bw, h8], P.purple, P.magenta, a8, {dir:'y', fillAlpha:.84, line:P.white, st:1, main:true});
  ink(g, 'EP8', x8+bw/2, OY+36, 28, a8, P.purple, 'center', 'anchor', 700);
  ink(g, '48 Experts / GPU', x8+bw/2, OY-h8+44, 22, a8, P.white, 'center', 'anchor', 700);
  ink(g, '2× Weight Read', x8+bw/2, OY-h8+84, 24, Math.max(a8*.5, dblOn), P.gold, 'center', 'anchor', 700);
  ink(g, '权重读取翻倍', x8+bw/2, OY-h8+120, 20, readOn*a8, P.white);
  if (ruleOn > .05) {
    cross(g, x8+bw-28, OY-h8+28, 14, P.gold, ruleOn);
  }

  // Bar 2: EP16 (1x FFN weight read — luminous blue->lightCyan vertical gradient).
  grad(g, [x16, OY-h16, bw, h16], P.lightCyan, P.blue, a16, {dir:'y', fillAlpha:.90, line:P.white, st:1, main:true});
  surround(g, [x16-5, OY-h16-5, bw+10, h16+10], P.cyan, ep16On, {st:1.8});
  ink(g, 'EP16', x16+bw/2, OY+36, 28, a16, P.cyan, 'center', 'anchor', 700);
  ink(g, '24 Experts / GPU', x16+bw/2, OY-h16+48, 22, a16, P.bg, 'center', 'anchor', 700);
  ink(g, '½ FFN Latency', x16+bw/2, OY-h16+88, 22, Math.max(a16*.5, halveOn), P.bg, 'center', 'anchor', 700);

  // Smooth ÷2 halving arc from EP8 -> EP16!
  if (halveOn > .005) {
    g.bezier([x8+bw+8, OY-h8+36], [x8+bw+100, OY-h8+26], [x16-80, OY-h16-54], [x16-8, OY-h16-8],
      P.green, {st:2.6, a:halveOn, t:halveOn, arrow:true, main:true});
    ink(g, '÷ 2 Time', (x8+bw+x16)/2+48, OY-h8+48, 24, halveOn, P.green, 'center', 'anchor', 700);
  }

  // Bar 3: EP32 (0.5x? — translucent luminous gold->orange preview + crisp dashed gold frame).
  grad(g, [x32, OY-h32, bw, h32], P.gold, P.orange, a32, {dir:'y', fillAlpha:.28, line:'', st:0, main:true});
  surround(g, [x32, OY-h32, bw, h32], P.gold, a32, {st:2, dashed:true});
  ink(g, 'EP32', x32+bw/2, OY+36, 28, a32, P.gold, 'center', 'anchor', 700);
  ink(g, '12 Experts / GPU', x32+bw/2, OY-h32+28, 20, a32, P.white);
  ink(g, '½ Again?', x32+bw/2, OY-h32+60, 22, Math.max(a32*.4, againOn), P.gold, 'center', 'anchor', 700);

  // Smooth ÷2 ? arc from EP16 -> EP32!
  if (whyOn > .005) {
    g.bezier([x16+bw+8, OY-h16+16], [x16+bw+96, OY-h16+10], [x32-84, OY-h32-44], [x32-8, OY-h32-8],
      P.gold, {st:2.6, a:whyOn, t:whyOn, arrow:true, dashed:true, main:true});
    ink(g, '÷ 2 ?', (x16+bw+x32)/2+16, OY-h16-14, 24, whyOn, P.gold, 'center', 'anchor', 700);
  }

  // Large crisp matte gold question mark floating cleanly above EP32 bar (gentle sinusoidal hover).
  if (whyOn > .005) {
    const hoverY = 398+6*Math.sin(f*.06);
    ink(g, '?', x32+bw/2, hoverY, 108, Math.max(whyOn*.8, ep32On), P.gold, 'center', 'question', 700);
    ink(g, 'Faster Serving?', x32+bw/2, hoverY+84, 24, Math.max(whyOn*.5, againOn), P.gold);
  }
};
