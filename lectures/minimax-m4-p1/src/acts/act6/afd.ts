// Act 6.7–6.9: AFD colocation asymmetry (Eq 19), AFD aggregation math (Eq 20), and the EP16 vs EP32 question.
import {
  C_ATT, C_COMM, C_FFN, P, at, bez, cell, clamp, cross, dimTo, hCtl, hPath, heading, ink, intervals,
  mix, off, on, ramp, stream, tex, texW, trace, vBco, vBb, vBeta, vC, vDD, vGg, vIffn, vImax, vNe,
  vNh, vRA, vTA, vTC, vTF, type Draw, type XY,
} from './kit';

// ── 6.7 ─────────────────────────────────────────────────────────────────────
export const asymmetry:Draw = (g, b) => {
  const f = b.frame;
  const intro = clamp(f/18);
  heading(g, 'Attention–FFN Disaggregation · §3.3.3', '合置部署的批尺寸冲突与 Eq 19 路由专家算术强度', intro);

  const co = on(b, 'co', 34);
  const batch = on(b, 'batch', 34);
  const opp = on(b, 'opp', 74);
  const afd = on(b, 'afd', 36);
  const eqFade = off(b, 'eq', 42);
  const eq = on(b, 'eq', 48);

  // Phase A: Colocation batch-size tug-of-war.
  const openA = intro*eqFade;
  if (openA > .005) {
    const BX = 260, BW = 1400, BY = 416, BH = 44;
    ink(g, 'General Clusters · Concurrent Decoding · 通用集群高并发解码', 960, 214, 28, openA, P.gloss);
    // Batch-size spectrum bar (small cyan on left -> large purple on right).
    intervals(g, [BX, BY, BW, BH], 14, openA, {
      c1:C_ATT, c2:C_FFN, hi1:C_ATT, hi2:C_FFN, base:.32,
      lit:i => opp > .05 ? (i < 3 ? opp : i > 10 ? opp : 0) : (i === 6 || i === 7 ? batch : 0), glow:10,
    });
    ink(g, 'Small Micro-Batch · 小微批', BX, BY+82, 24, openA*Math.max(.35, co), C_ATT, 'left');
    ink(g, 'Large Expert Batch · 大专家批', BX+BW, BY+82, 24, openA*Math.max(.35, co), C_FFN, 'right');

    // Attention & MoE markers start apart with a center shackle, then pull violently to opposite poles.
    const ax = mix(720, 400, opp), mx = mix(1200, 1520, opp);
    if (co > 0) {
      ink(g, 'Attention · 注意力', ax, 326, 36, co*eqFade, C_ATT);
      ink(g, 'MoE FFN · 路由专家', mx, 326, 36, co*eqFade, C_FFN);
    }
    if (batch > 0) {
      g.line([ax, BY+BH/2, mx, BY+BH/2], P.gold, 3, batch*eqFade*(1-opp*.5), false, false, true);
      g.dot(ax, BY+BH/2, 13, C_ATT, batch*eqFade, true, 14*opp);
      g.dot(ax, BY+BH/2, 4.5, P.white, batch*eqFade);
      g.dot(mx, BY+BH/2, 13, C_FFN, batch*eqFade, true, 14*opp);
      g.dot(mx, BY+BH/2, 4.5, P.white, batch*eqFade);
      ink(g, 'Forced Shared Batch Size · 绑在同一批尺寸', 960, 560, 28, batch*eqFade*(1-afd*.4), P.white);
    }
    if (afd > 0) {
      g.line([620, 624, 1300, 624], P.gold, 2, afd*eqFade, false, false, false, 8);
      ink(g, 'AFD · Attention–FFN Disaggregation', 960, 684, 42, afd*eqFade, P.gold);
      ink(g, '注意力与前馈网络彻底解耦', 960, 742, 26, afd*eqFade, P.white);
    }
  }

  // Phase B: Eq 19 Arithmetic Intensity Saturation Curve + Colour-Linked LaTeX Write.
  if (eq <= .002) return;

  const fp4 = on(b, 'fp4', 32);
  const hOn = on(b, 'h', 28);
  const fOn = on(b, 'f', 28);
  const inten = on(b, 'intensity', 96);
  const maxOn = on(b, 'max', 42);
  const half = on(b, 'half', 44);
  const below = on(b, 'below', 44);
  const larger = on(b, 'larger', 78);
  const small = on(b, 'small', 44);

  // Left: Saturation Curve I_FFN(n_e) = I_max * n_e / (n_e + n_{1/2}).
  const GX = 160, GY = 708, GW = 750, GH = 446;
  const X = (u:number) => GX+GW*(u/4);
  const Y = (u:number) => GY-GH*(u/(1+u));

  // Shaded weight-bound flat latency zone (0 <= n_e <= n_{1/2}).
  if (below > 0) {
    g.gradRect([GX, GY-GH, GW/4, GH], P.blue, P.bg, {dir:'y', a:.26*below*eq, line:P.blue, st:1, main:true});
    ink(g, 'Weight-Bound', GX+GW/8, GY-GH+32, 22, below*eq, P.lightCyan);
    ink(g, 'Flat Latency', GX+GW/8, GY-GH+74, 20, below*eq, P.gloss);
  }

  // Axes.
  g.line([GX, GY, GX+GW+22, GY], P.white, 2, eq, false, true);
  g.line([GX, GY, GX, GY-GH-18], P.white, 2, eq, false, true);
  tex(g, `${vIffn}(${vNe})`, GX+12, GY-GH-46, 30, {a:eq, align:'left'});
  tex(g, vNe, GX+GW+28, GY, 30, {a:eq, align:'left'});
  ink(g, 'Tokens per Expert · 单专家词元负载', GX+GW*.62, GY+48, 22, eq, P.gloss);

  // I_max asymptote.
  if (maxOn > 0) {
    g.line([GX, GY-GH, GX+GW, GY-GH], P.green, 2, .85*maxOn*eq, false, false, true);
    tex(g, vImax, GX-18, GY-GH, 30, {a:maxOn*eq, align:'right'});
  }

  // Saturation curve + area glow.
  if (inten > 0) {
    const pts:XY[] = Array.from({length:81}, (_, i) => [X(4*i/80), Y(4*i/80)]);
    const drawn = trace(pts, inten);
    if (drawn.length >= 2) {
      g.poly([...drawn, [drawn[drawn.length-1][0], GY], [GX, GY]], {fill:C_FFN, fill2:P.bg, a:.22*eq, fillAlpha:1});
      g.path(drawn, C_FFN, 5, eq, true, false, 12*eq);
    }
  }

  // Half-saturation point n_{1/2}.
  if (half > 0) {
    const hx = X(1), hy = Y(1);
    g.line([GX, hy, hx, hy], P.gold, 2, half*eq, false, false, true);
    g.line([hx, hy, hx, GY], P.gold, 2, half*eq, false, false, true);
    g.dot(hx, hy, 9, P.gold, half*eq, true, 12*half);
    g.dot(hx, hy, 3.5, P.white, half*eq);
    tex(g, vNh, hx, GY+42, 28, {a:half*eq});
    tex(g, `\\tfrac{1}{2}${vImax}`, GX-18, hy, 26, {a:half*eq, align:'right', color:P.gold});
  }

  // FFN operating point gliding smoothly right inside weight-bound zone on `larger`.
  if (below > 0) {
    const uFFN = mix(.18, .92, larger);
    const fx = X(uFFN), fy = Y(uFFN);
    g.dot(fx, fy, 11, C_FFN, below*eq, true, 14*larger);
    g.dot(fx, fy, 4, P.white, below*eq);
    ink(g, 'FFN · 可吞大批量', fx+18, fy-32, 22, larger*eq, C_FFN, 'left');
  }
  // Attention pinned far left at tiny micro-batch on `small`.
  if (small > 0) {
    const ax = X(.12), ay = Y(.12);
    g.dot(ax, ay, 11, C_ATT, small*eq, true, 14*small);
    g.dot(ax, ay, 4, P.white, small*eq);
    ink(g, 'Attention · 小微批', ax+18, ay+28, 22, small*eq, C_ATT, 'left');
  }

  // Right column: Colour-linked Eq 19 derivation (100% real LaTeX Write).
  const RX = 1040;
  if (fp4 > 0) {
    g.data([RX-22, 198, 6, 44], C_FFN, fp4*eq);
    ink(g, 'Eq 19 · FP4 SwiGLU Routed Expert', RX, 220, 28, fp4*eq, C_FFN, 'left');
  }
  if (hOn > 0) tex(g, 'h = 7{,}168', RX, 294, 34, {a:hOn*eq, align:'left', write:on(b, 'h', 32)});
  if (fOn > 0) tex(g, 'f = 5{,}120', RX+280, 294, 34, {a:fOn*eq, align:'left', write:on(b, 'f', 32)});

  if (inten > 0) {
    tex(g, `${vC} = ${vBeta}\\,h + 2\\,${vBeta}\\,f + 2\\,h`, RX, 372, 30,
      {a:inten*eq, align:'left', write:on(b, 'intensity', 44)});
    tex(g, `${vIffn}(${vNe}) = \\frac{6\\,h\\,f\\,${vNe}}{3\\,${vBeta}\\,h\\,f + ${vC}\\,${vNe}}`, RX, 488, 44,
      {a:inten*eq, align:'left', write:on(b, 'intensity', 56), glow:8*inten});
  }
  if (maxOn > 0) {
    const eqSimp = `= ${vImax} \\cdot \\frac{${vNe}}{${vNe} + ${vNh}}`;
    tex(g, eqSimp, RX+60, 616, 48, {a:maxOn*eq, align:'left', write:on(b, 'max', 48), glow:12*maxOn});
    g.line([RX+60, 684, RX+60+texW(eqSimp, 48), 684], P.gold, 2.5, maxOn*eq, false, true, false, 10*maxOn);
  }
  if (larger > 0) {
    ink(g, 'FFN: Weight-Bound → Large Batch · 权重主导可放大批', RX, 756, 23, larger*eq, C_FFN, 'left');
  }
  if (small > 0) {
    ink(g, 'Attention: Latency-Bound → Small Micro-Batch · 低延迟需小微批', RX, 804, 23, small*eq, C_ATT, 'left');
  }
};

// ── 6.8 ─────────────────────────────────────────────────────────────────────
export const aggregate:Draw = (g, b) => {
  const f = b.frame;
  const intro = clamp(f/18);
  heading(g, 'AFD Aggregation Math · Eq 20', '合置两难对比与注意力–FFN 解耦微批流水线', intro);

  const co = on(b, 'co', 34);
  const kOn = on(b, 'k', 28);
  const eOn = on(b, 'e', 28);
  const mean = on(b, 'mean', 36);
  const slo = on(b, 'slo', 34);
  const fan = on(b, 'fan', 34);
  const afd = on(b, 'afd', 42);
  const rank = on(b, 'rank', 38);
  const group = on(b, 'group', 44);
  const ep = on(b, 'ep', 38);
  const eq = on(b, 'eq', 34);
  const ratio = on(b, 'ratio', 34);
  const steady = on(b, 'steady', 34);
  const maxOn = on(b, 'max', 34);

  // Left Column: Colocation Dilemma (dims slightly once AFD takes center stage).
  const coDim = dimTo(1-afd*.45, .48);
  const LX = 92, LY = 186, LW = 568, LH = 428;
  const coA = Math.max(intro*.45, co)*coDim;
  g.rect([LX, LY, LW, LH], P.axis, 2, coA, true);
  g.data([LX, LY, 6, 48], P.coral, coA);
  ink(g, 'Colocation · 合置部署', LX+26, LY+30, 30, coA, P.white, 'left');

  if (kOn > 0) tex(g, 'K = 4', LX+140, LY+100, 30, {a:kOn*coDim, write:on(b, 'k', 28), color:C_ATT});
  if (eOn > 0) tex(g, 'E = 384', LX+412, LY+100, 30, {a:eOn*coDim, write:on(b, 'e', 28), color:C_ATT});
  if (mean > 0) {
    tex(g, `n_{e}^{\\text{co}} = \\frac{s\\,K\\,${vDD}\\,${vBco}}{E}`, LX+LW/2, LY+196, 40,
      {a:mean*coDim, write:on(b, 'mean', 48)});
  }
  if (slo > 0) {
    cross(g, LX+32, LY+306, 8, P.coral, slo*coDim);
    tex(g, `${vBco} \\uparrow`, LX+58, LY+306, 28, {a:slo*coDim, align:'left'});
    ink(g, 'Breaks Latency SLO · 撞穿延迟红线', LX+146, LY+306, 22, slo*coDim, P.coral, 'left');
  }
  if (fan > 0) {
    cross(g, LX+32, LY+370, 8, C_COMM, fan*coDim);
    tex(g, `${vDD} \\uparrow`, LX+58, LY+370, 28, {a:fan*coDim, align:'left'});
    ink(g, 'Explodes Fan-Out · 引爆通信扇出', LX+146, LY+370, 22, fan*coDim, C_COMM, 'left');
  }

  // Bottom-Left: Steady-State Pipeline Interval max(T_A, T_F, T_C).
  if (steady > 0) {
    g.rect([LX, 668, LW, 152], P.green, 2, steady, true, false, 10*maxOn);
    ink(g, 'Steady-State Interval · 稳态流水节拍', LX+LW/2, 704, 24, steady, P.green);
    if (maxOn > 0) {
      tex(g, `\\max(${vTA},\\; ${vTF},\\; ${vTC})`, LX+LW/2, 766, 40,
        {a:maxOn, write:on(b, 'max', 44), glow:10*maxOn});
    }
  }

  // Right Hero Stage: AFD Disaggregated Pools (Attention Pool -> Fixed EP16 FFN Groups).
  const AX = 716, AW = 266, FX = 1326, FW = 474;
  if (afd > 0) {
    ink(g, 'Attention Pool · 注意力池', AX+AW/2, 206, 26, afd, C_ATT);
    ink(g, 'Fixed EP16 FFN Groups · 固定宽度 FFN 组', FX+FW/2, 206, 26, afd, C_FFN);
  }

  // 6 compact small-batch attention ranks.
  const rankA = Math.max(afd*.4, rank);
  if (rankA > 0) {
    for (let i = 0; i < 6; i++) {
      const ry = 248+i*54;
      intervals(g, [AX, ry, AW, 36], 6, rankA, {
        c1:P.blue, c2:C_ATT, hi1:P.cyan, hi2:C_ATT, base:.38,
        lit:k => .22+.68*clamp(Math.sin(f*.065+k*.95+i*.8)*.5+.5), glow:6,
      });
      // Glowing bezier aggregation lanes into 2 EP16 FFN groups.
      if (group > 0) {
        const dstY = i < 3 ? 326+(i-1)*24 : 494+(i-4)*24;
        const [p0, c1, c2, p1] = hCtl([AX+AW+4, ry+18], [FX-6, dstY]);
        g.bezier(p0, c1, c2, p1, C_ATT, {st:2.2, a:.72*group, t:group, arrow:true, glow:6*group});
        const pts = hPath([AX+AW+4, ry+18], [FX-6, dstY], 24);
        stream(g, f, at(b, 'group')+i*12, pts, 74, 2, P.gold, group, 5);
      }
    }
    tex(g, vRA, AX+58, 608, 30, {a:rankA});
    ink(g, 'Small-Batch Ranks', AX+114, 608, 22, rankA, P.gloss, 'left');
  }

  // Two fixed-width EP16 FFN groups (16 cells each, 2 rows x 8).
  if (group > 0) {
    [264, 432].forEach((gy, gi) => {
      g.rect([FX, gy, FW, 122], C_FFN, 2.2, group, true, false, 10*ep);
      ink(g, `EP16 Group ${gi+1}`, FX+18, gy+22, 20, Math.max(group*.6, ep), P.gloss, 'left');
      if (ep > 0) {
        intervals(g, [FX+18, gy+42, FW-36, 28], 8, ep, {c1:P.purple, c2:P.magenta, hi1:P.magenta, hi2:P.gold, base:.45, lit:k => (k+gi)%4 === 0 ? .8 : .2, glow:6});
        intervals(g, [FX+18, gy+78, FW-36, 28], 8, ep, {c1:P.purple, c2:P.magenta, hi1:P.magenta, hi2:P.gold, base:.45, lit:k => (k+gi+2)%4 === 0 ? .8 : .2, glow:6});
      }
    });
    tex(g, `R_{F} = 16\\,${vGg}`, FX+FW/2, 608, 30, {a:ep, write:on(b, 'ep', 32)});
  }

  // Bottom-Right: Colour-Linked Eq 20 with 3B1B Write!
  if (eq > 0) {
    const EX = 720, EY = 760;
    ink(g, 'Eq 20', EX, 658, 22, eq, P.gold, 'left');
    const eqMain = `n_{e}^{\\text{AFD}} = \\frac{s\\,K\\,${vBb}\\,(${vRA}/${vGg})}{E}`;
    tex(g, eqMain, EX, EY, 44, {a:eq, align:'left', write:on(b, 'eq', 54), glow:8*eq});
    if (ratio > 0) {
      const simX = EX+texW(eqMain, 44)+28;
      const eqApprox = `\\approx \\frac{${vBb}\\,${vRA}}{12\\,${vGg}}`;
      tex(g, eqApprox, simX, EY, 46, {a:ratio, align:'left', write:on(b, 'ratio', 46), glow:14*ratio});
      g.line([simX, EY+62, simX+texW(eqApprox, 46), EY+62], P.gold, 2.5, ratio, false, true, false, 10*ratio);
    }
  }
};

// ── 6.9 (Question scene: keep x ∈ [850, 1070], y > 740 completely EMPTY for timer) ──
export const epQuestion:Draw = (g, b) => {
  const f = b.frame;
  const intro = clamp(f/18);
  heading(g, 'Why Fix FFN Groups at EP16?', 'FFN 每层权重读取耗时阶梯 · 为何不继续扩至 EP32？', intro);

  const fix = on(b, 'fix', 34);
  const ep16 = on(b, 'ep16', 36);
  const rule = on(b, 'rule', 36);
  const dou = on(b, 'double', 72);
  const read = on(b, 'read', 34);
  const halve = on(b, 'halve', 60);
  const why = on(b, 'why', 34);
  const ep32 = on(b, 'ep32', 44);
  const again = on(b, 'again', 30);

  // Baseline kept well above y = 740 so center bottom stays 100% clear for the gold countdown arc!
  const BASE = 656;
  const XS = [400, 960, 1520];
  const HS = [352, 176, 88];
  const BW = 264;

  g.line([180, BASE, 1740, BASE], P.white, 2.2, intro, false, true);
  ink(g, 'FFN Weight-Read Latency · 单层权重读取耗时', 180, 212, 24, intro, P.gloss, 'left');
  g.line([180, BASE, 180, 244], P.white, 2, intro, false, true);

  // EP8 Column (2× height, 8 weight blocks, caps decode speed).
  const a8 = Math.max(intro*.35, rule);
  if (a8 > 0) {
    const h = HS[0]*Math.max(.18, dou);
    g.rect([XS[0]-BW/2, BASE-HS[0], BW, HS[0]], P.coral, 2, a8, true);
    if (dou > .02) {
      intervals(g, [XS[0]-BW/2+4, BASE-h+4, BW-8, Math.max(8, h-8)], 8, dou, {
        c1:P.purple, c2:P.coral, hi1:P.coral, hi2:P.orange, base:.48, lit:() => .85, glow:8,
      });
    }
    ink(g, 'EP8', XS[0], BASE+38, 32, a8, P.coral);
    if (read > 0) {
      ink(g, '2×', XS[0], BASE-HS[0]-42, 44, read, P.coral, 'center', 'number', 700);
      cross(g, XS[0]-116, BASE+92, 9, P.coral, read);
      ink(g, 'Doubles Read · 耗时翻倍', XS[0]-92, BASE+92, 22, read, P.coral, 'left');
    }
  }

  // EP16 Column (1× height, halves latency). Keep NOTHING below y=724 at x=960!
  const a16 = Math.max(intro*.35, Math.max(fix, ep16));
  if (a16 > 0) {
    const h = HS[1]*Math.max(.22, halve);
    g.rect([XS[1]-BW/2, BASE-HS[1], BW, HS[1]], C_ATT, 2.4, a16, true, false, 10*halve);
    if (halve > .02) {
      intervals(g, [XS[1]-BW/2+4, BASE-h+4, BW-8, Math.max(8, h-8)], 4, halve, {
        c1:P.blue, c2:C_ATT, hi1:P.cyan, hi2:P.green, base:.48, lit:() => .9, glow:10,
      });
    }
    ink(g, 'EP16', XS[1], BASE+38, 32, a16, C_ATT);
    if (halve > 0) {
      ink(g, '1×', XS[1], BASE-HS[1]-42, 44, halve, C_ATT, 'center', 'number', 700);
      // Sweeping cyan descent arc from EP8 top to EP16 top.
      const [p0, c1, c2, p1] = hCtl([XS[0]+BW/2+10, BASE-HS[0]+18], [XS[1]-BW/2-10, BASE-HS[1]+18]);
      g.bezier(p0, c1, c2, p1, P.green, {st:3.2, a:halve, t:halve, arrow:true, glow:10*halve, main:true});
      ink(g, '−50% FFN Time · 延迟砍半', (XS[0]+XS[1])/2, BASE-HS[0]+48, 22, halve, P.green);
    }
  }

  // EP32 Ghost Column (0.5× dashed gold hypothesis + giant glowing question mark).
  if (ep32 > 0 || why > 0) {
    const a32 = Math.max(why*.55, ep32);
    g.rect([XS[2]-BW/2, BASE-HS[2], BW, HS[2]], P.gold, 2.6, a32, true, true, 12*ep32);
    g.gradRect([XS[2]-BW/2+4, BASE-HS[2]+4, BW-8, HS[2]-8], P.gold, P.orange, {a:.16*a32, line:P.gold, st:0});
    ink(g, 'EP32', XS[2], BASE+38, 32, a32, P.gold);
    // Dashed gold descent arc from EP16 top to EP32 top.
    const [p0, c1, c2, p1] = hCtl([XS[1]+BW/2+10, BASE-HS[1]+18], [XS[2]-BW/2-10, BASE-HS[2]+18]);
    g.bezier(p0, c1, c2, p1, P.gold, {st:3.2, a:a32, t:a32, arrow:true, dashed:true, glow:10*a32, main:true});
    ink(g, '−50% Again? · 再砍半？', (XS[1]+XS[2])/2, BASE-HS[1]-14, 22, a32, P.gold);
    tex(g, '\\mathbf{?}', XS[2], BASE-HS[2]-58, 72, {a:why, write:on(b, 'why', 32), color:P.gold, glow:16*why});
    ink(g, 'Faster Serving? · 解码更快？', XS[2], BASE+92, 22, ep32, P.gold);
  }

  // Top-right question prompt.
  if (again > 0) {
    ink(g, 'Halve FFN Time Again → Faster Decoding? · FFN 再减半，解码也会更快吗？', 1740, 212, 26, again, P.gold, 'right');
  }
};
