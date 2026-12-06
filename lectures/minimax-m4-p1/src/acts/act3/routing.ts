// Act 3.7–3.9 · Cinema v3: text-side stateful bias (Eq 9), visual hotspot question, Block-Wise Expert Choice (Eq 10).
import {
  Clock, Stage, P, at, arrow, check, clamp, col, cross, cycle, dial, dimTo, ease, hCtl, hPath, hash,
  ink, intervals, mix, mono, off, on, packet, ramp, sCtl, sPath, tex, texW, trace,
  vBe, vBlk, vCB, vGate, vS, type XY,
} from './kit';

// Shared 8-expert plane across 3.7 → 3.9: one origin and one rhythm.
const E = 8;
const EX = (e:number) => 990+102*e;
const BW = 54;

function expertAxis(g:Stage, baseY:number, a:number, lit:(e:number) => number = () => 1,
    colorOf:(e:number) => string = () => P.white) {
  if (a <= .002) return;
  g.line([920, baseY, 1775, baseY], P.white, 2, a, false, true);
  for (let e = 0; e < E; e++) {
    mono(g, 'E'+(e+1), EX(e), baseY+30, 22, a*mix(.38, 1, lit(e)), colorOf(e));
  }
}

// Shared 20-token mixed sequence across 3.8 → 3.9: T T | 8 Visual (B1) | T T | 4 Visual (B2) | T T T T.
const KIND = [0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 1, 1, 1, 1, 0, 0, 0, 0] as const;
const TW = 68, TP = 82, TX0 = 148;
const TX = (i:number) => TX0+TP*i;

function tokenRibbon(g:Stage, y:number, h:number, a:number, textDim:number, visGlow:number, f:number) {
  if (a <= .002) return;
  KIND.forEach((v, i) => {
    const show = a*ramp(f, 3*i, 20);
    if (show <= .002) return;
    if (v) {
      const c1 = hash(i, 3) > .5 ? P.blue : P.cyan;
      g.gradRect([TX(i), y, TW, h], c1, P.lightCyan, {a:show, line:P.white, st:1.25, glow:visGlow});
    } else {
      g.gradRect([TX(i), y, TW, h], P.axis, P.gloss, {a:show*textDim, line:P.gloss, st:1});
    }
  });
}

// ── 3.7 · Text Routing with Stateful Bias (Eq 9) ────────────────────────────
const S_AFF = [.62, .48, .71, .35, .55, .66, .40, .52];
const B_VAL = [0, .12, -.10, .05, .15, -.08, 0, .06];
const PICK = [0, 4]; // Top-2 of s + b (illustrative k = 2)
const SKEW = [1, 1, 1, 1, 1, 1, -1, 1, 1, -1, -1, -1];
const BASE7 = 716;

export function textRouter(g:Stage, b:Clock) {
  const f = b.frame;
  const intro = clamp(f/18);
  const modA = on(b, 'modality', 28);
  const txtOn = on(b, 'text', 32);

  // Subtle camera breath toward the active workspace.
  g.camera(mix(1, 1.012, ramp(f, at(b, 'bounded'), 560)), 0, 0, [960, 450]);

  // Header & top modality-separated sequence strip (visible immediately from frame 18).
  ink(g, 'Modality-Separated MoE · 模态分离路由', 960, 72, 32, intro*mix(.7, 1, on(b, 'moe', 28)), P.white);
  const visFade = dimTo(1-txtOn, .24);
  intervals(g, [120, 114, 796, 40], 10, intro,
    {c1:P.blue, c2:P.cyan, hi1:P.cyan, hi2:P.lightCyan, base:.42, lit:i => txtOn*(i === 4 ? 1 : .42), glow:10});
  intervals(g, [996, 114, 796, 40], 10, intro*visFade,
    {c1:P.blue, c2:P.purple, base:.38, lit:() => 0});
  g.line([956, 108, 956, 160], P.gold, 2.5, intro*mix(.4, 1, modA), false, false, false, 8*modA);
  ink(g, 'Text Tokens · 文本词元', 120, 178, 22, intro*mix(.6, 1, txtOn), P.cyan, 'left');
  ink(g, 'Visual Tokens · 视觉词元', 1792, 178, 22, intro*visFade, P.gloss, 'right');

  // Flowing bezier trunk from active text token into the 8-expert routing manifold.
  const exA = intro*mix(.35, 1, on(b, 'each', 30));
  const pk = on(b, 'picks', 32);
  const rn = on(b, 'renorm', 36);
  const hub:XY = [1347, 250];
  const srcPt:XY = [120+4.5*(796/10), 154];
  const [ta, tc1, tc2, td] = sCtl(srcPt, hub);
  const trunkT = on(b, 'each', 40);
  g.bezier(ta, tc1, tc2, td, P.cyan, {st:2.5, a:.72*trunkT, t:trunkT, glow:8});
  const trunkPath = sPath(srcPt, hub, 28);
  for (let j = 0; j < 2; j++) {
    packet(g, trunkPath, cycle(f, 78, j/2), P.cyan, trunkT*on(b, 'sigmoid', 24), 6.5);
  }
  g.dot(hub[0], hub[1], 7, P.gold, trunkT, false, 12);
  g.dot(hub[0], hub[1], 3, P.white, trunkT);

  // Fan-out lanes from router hub to each expert column.
  for (let e = 0; e < E; e++) {
    const sel = PICK.includes(e);
    const dst:XY = [EX(e), 438];
    const [la, lc1, lc2, ld] = sCtl(hub, dst);
    const laneA = trunkT*(sel ? mix(.42, .95, pk) : mix(.38, .14, pk));
    const laneCol = sel && pk > .25 ? P.gold : P.lightCyan;
    g.bezier(la, lc1, lc2, ld, laneCol, {st:sel ? mix(1.4, 2.6, pk) : 1.2, a:laneA, t:trunkT, glow:sel ? 10*pk : 0});
    g.dot(dst[0], dst[1], sel ? mix(3.5, 5.5, pk) : 3, laneCol, laneA, false, sel ? 10*pk : 0);
    if (sel && pk > .1) {
      const lp = sPath(hub, dst, 24);
      packet(g, lp, cycle(f, 68, e*.17), P.gold, pk, 6);
    }
  }

  // Left column: Eq 9 written beat by beat with colour-linked symbols (no glass cards).
  const L = 116;
  const accent = (y:number, c:string, a:number) => g.data([L-24, y-22, 6, 44], c, a);

  ink(g, 'Eq 9 · Stateful Bias Routing · 有状态偏置路由', L, 232, 24, on(b, 'eq9', 26), P.gold, 'left');

  const eqS = `${vS} = \\sigma(\\ell_{i,e})`;
  const aSig = on(b, 'sigmoid', 16);
  accent(294, P.cyan, aSig);
  tex(g, eqS, L, 294, 38, {align:'left', a:aSig, write:on(b, 'sigmoid', 42)});
  ink(g, '无偏置亲和力 · Bias-Free', L+texW(eqS, 38)+24, 294, 22, on(b, 'aff', 26), P.gloss, 'left');

  const eqTop = `\\operatorname{TopK}_{e}\\!(${vS} + ${vBe},\\, k)`;
  const aTop = on(b, 'topk', 16);
  accent(368, P.orange, aTop);
  tex(g, eqTop, L, 368, 36, {align:'left', a:aTop, write:on(b, 'topk', 44)});
  ink(g, '加偏置选专家 · Select', L+texW(eqTop, 36)+24, 368, 22, on(b, 'adjusted', 26), P.gloss, 'left');

  const eqGate = `${vGate} = \\frac{${vS}}{\\sum_{e' \\in \\mathcal{S}_{i}} ${col(P.cyan, 's_{i,e\'}')}}`;
  const aRn = on(b, 'renorm', 16);
  accent(462, P.gold, aRn);
  tex(g, eqGate, L, 462, 36, {align:'left', a:aRn, write:on(b, 'renorm', 48), glow:10*on(b, 'gating', 30)});
  ink(g, '无偏置归一化门控', L+texW(eqGate, 36)+24, 462, 22, on(b, 'bfree2', 26), P.gold, 'left');

  // Right column: 8 expert columns — affinity gradient bars, orange bias caps, golden bias-free gates.
  expertAxis(g, BASE7, exA, e => PICK.includes(e) ? 1 : 1-.6*pk, e => PICK.includes(e) && pk > .3 ? P.gold : P.white);
  const biasEnv = on(b, 'plus', 30)*(1-.7*rn);
  for (let e = 0; e < E; e++) {
    const x = EX(e)-BW/2, sel = PICK.includes(e), dim = sel ? 1 : 1-.58*pk;
    const hs = 280*S_AFF[e]*ramp(f, at(b, 'bfree')+6*e, 32);
    if (hs > 1) {
      g.gradRect([x, BASE7-hs, BW, hs], P.blue, P.cyan, {dir:'y', a:exA*dim, glow:sel ? 10*pk : 0});
    }
    const hb = 280*B_VAL[e];
    if (B_VAL[e] > 0 && biasEnv > .01) {
      g.gradRect([x, BASE7-hs-hb, BW, hb], P.orange, P.gold, {dir:'y', a:biasEnv*dim, glow:8*biasEnv});
    } else if (B_VAL[e] < 0 && biasEnv > .01) {
      g.rect([x+2, BASE7-hs, BW-4, -hb], P.coral, 2, biasEnv*dim, false, true);
    }
    if (sel && pk > .01) {
      const topH = 280*(S_AFF[e]+B_VAL[e]);
      g.rect([x-5, BASE7-topH-6, BW+10, topH+6], P.gold, 2.5, pk*(1-.55*rn), false, false, 10*pk);
      check(g, EX(e), BASE7-topH-26, 22, P.gold, pk);
      const share = S_AFF[e]/(S_AFF[0]+S_AFF[4]);
      const hg = 220*share*rn;
      if (hg > 1) {
        g.gradRect([x+BW+6, BASE7-hg, 14, hg], P.gold, P.yellow, {dir:'y', a:rn, glow:12*rn});
      }
    }
  }

  // Clean bottom-right legend (aligned with the 3 symbols, >= 22px spacing).
  const legY = 804;
  g.gradRect([940, legY-9, 24, 18], P.blue, P.cyan, {a:exA});
  tex(g, vS, 976, legY, 26, {align:'left', a:exA});
  ink(g, '亲和力', 976+texW(vS, 26)+22, legY, 22, exA, P.gloss, 'left');

  const aPlus = on(b, 'plus', 26);
  g.gradRect([1200, legY-9, 24, 18], P.orange, P.gold, {a:aPlus});
  tex(g, vBe, 1236, legY, 26, {align:'left', a:aPlus});
  ink(g, '状态偏置', 1236+texW(vBe, 26)+22, legY, 22, aPlus, P.gloss, 'left');

  g.gradRect([1480, legY-9, 24, 18], P.gold, P.yellow, {a:rn});
  tex(g, vGate, 1516, legY, 26, {align:'left', a:rn});
  ink(g, '无偏置门控', 1516+texW(vGate, 26)+22, legY, 22, rn, P.gold, 'left');

  // Bottom-left: Bounded Signed Imbalance Counter (spring track + step-size dial + skew pulse strip).
  const bc = on(b, 'bounded', 34);
  if (bc > .005) {
    ink(g, 'Bounded Signed Imbalance Counter · 有界符号不平衡计数器', L, 560, 23, bc, P.lightCyan, 'left');
    const GX = 408, GY = 660, UNIT = 54, LIM = 4;
    const xL = GX-LIM*UNIT, xR = GX+LIM*UNIT;
    g.gradRect([xL, GY-7, xR-xL, 14], P.blue, P.orange, {a:.22*bc, line:P.axis, st:1});
    g.line([xL-14, GY, xR+14, GY], P.axis, 1.5, bc, false, false);
    for (let k = -LIM; k <= LIM; k++) {
      const tx = GX+k*UNIT;
      g.line([tx, GY-(k ? 8 : 16), tx, GY+(k ? 8 : 16)], k ? P.gloss : P.white, k ? 1.2 : 2, .75*bc);
    }
    // Hard cap stops.
    const capA = on(b, 'cap', 26)*bc;
    for (const s of [-1, 1]) {
      const sx = GX+s*(LIM*UNIT+10);
      g.line([sx, GY-26, sx, GY+26], P.lightCyan, 4, bc, false, true, false, 10*capA);
      tex(g, s < 0 ? '-\\text{cap}' : '+\\text{cap}', sx, GY-44, 24, {a:capA, color:P.lightCyan});
    }
    // Continuous eased needle across the signed skew history.
    const start = at(b, 'persistent'), PER = 42;
    const vals:number[] = [0];
    for (let n = 0, prev = 0, c = 0; n < SKEW.length; n++) {
      c = SKEW[n] === prev ? Math.min(c+1, LIM) : 0;
      if (SKEW[n] === prev || n === 0) c = Math.max(c, 1);
      prev = SKEW[n];
      vals.push(SKEW[n]*c);
    }
    let idx = 0;
    while (idx < SKEW.length && f >= start+PER*(idx+1)) idx++;
    const u = ease((f-start-PER*idx)/18);
    const cur = f < start ? 0 : mix(vals[idx], vals[Math.min(idx+1, SKEW.length)], u);
    const nx = GX+cur*UNIT;
    if (Math.abs(cur) > .02) {
      const x0 = Math.min(GX, nx), w = Math.abs(nx-GX);
      g.gradRect([x0, GY-5, w, 10], cur > 0 ? P.orange : P.cyan, P.gold, {a:bc*on(b, 'persistent', 20), glow:8});
    }
    g.dot(nx, GY, 12, P.gold, bc*on(b, 'persistent', 20), true, 14);
    g.dot(nx, GY, 4.5, P.white, bc*on(b, 'persistent', 20));

    // Step-magnitude dial on the right of the track.
    const grA = on(b, 'grows', 28)*bc;
    const dialR = 40, dialX = 766, dialY = GY;
    dial(g, dialX, dialY, dialR, Math.abs(cur)/LIM, P.gold, grA, clamp(Math.abs(cur)/LIM));
    tex(g, `|\\Delta ${vBe}|`, dialX, dialY, 22, {a:grA, color:P.gold});
    ink(g, '步长上限', dialX, dialY+dialR+28, 20, capA, P.lightCyan);

    // Skew impulse timeline below the track.
    SKEW.forEach((s, i) => {
      const x = 148+46*i, a = bc*ramp(f, start+PER*i, 12);
      const now = clamp(1-Math.abs(f-start-PER*i-20)/24);
      const rev = i > 0 && s !== SKEW[i-1];
      const colI = rev ? P.coral : now > 0 ? P.gold : P.gloss;
      g.line([x, 748-13*s, x, 748+13*s], colI, 2.5, a*mix(.55, 1, now), true, false, false, rev ? 8*now : 0);
    });
    ink(g, 'Reversal → Reset + Nudge · 反转清零并反向微调', L, 804, 22, on(b, 'reversal', 28)*bc, P.coral, 'left');
  }

  ink(g, 'MiniMax-M4 · §2.4.1 · Eq 9 (pp. 9–10)', 1840, 856, 18, intro, P.gloss, 'right', 'source');
}

// ── 3.8 · Visual Hotspot Routing Question (kind = question) ─────────────────
// Keep x ∈ [850, 1070], y > 740 completely clear for the 3.0s gold countdown ring at (960, 831) r=38.
const HOT = [.18, 1, .20, .15, .95, .22, .12, .17];
const BASE8 = 590, CAP8 = 420;

export function hotspot(g:Stage, b:Clock) {
  const f = b.frame;
  const intro = clamp(f/18);
  const vis = on(b, 'visual', 32);
  const alike = on(b, 'alike', 32);
  const qA = on(b, 'strictly', 36);

  // Top mixed token ribbon (shared continuity into 3.9).
  ink(g, 'Mixed Sequence · 混合输入序列', 148, 76, 23, intro, P.gloss, 'left');
  ink(g, 'High Visual Similarity · 视觉词元高度同质', 1774, 76, 23, alike, P.cyan, 'right');
  tokenRibbon(g, 106, 42, intro, mix(1, .32, vis), 10*alike, f);

  // Left-upper: Token-Choice Router manifold fed by S zoom-ribbon from the 8 visual patches.
  const rtA = on(b, 'router', 32);
  const RX = 148, RY = 244, RW = 368, RH = 74;
  g.zoomRibbon([TX(2), TX(9)+TW, 148], [RX, RX+RW, RY], P.cyan,
    {fill2:P.blue, line:P.cyan, st:1.4, a:.55*rtA, fillAlpha:.12, t:rtA});
  g.gradRect([RX, RY, RW, RH], P.blue, P.cyan, {a:.88*rtA, line:P.white, st:1.5, glow:8*rtA});
  ink(g, 'Token-Choice Router', RX+RW/2, RY+24, 22, rtA, P.bg, 'center', 'anchor', 700);
  ink(g, '词元选专家', RX+RW/2, RY+52, 20, rtA, P.bg, 'center', 'anchor', 700);

  // Right: 8-expert plane — starts smooth, then visual herding drives E2 & E5 through the roof.
  const ld = on(b, 'tc', 48), hot = on(b, 'hot', 64), balA = on(b, 'balance', 28);
  expertAxis(g, BASE8, intro, e => HOT[e] > .5 ? 1 : mix(1, .45, hot),
    e => HOT[e] > .5 && hot > .35 ? P.coral : P.white);
  g.line([920, CAP8, 1775, CAP8], P.white, 2, intro*mix(.35, 1, balA), false, false, true);
  ink(g, 'Capacity · 容量上限', 1774, CAP8-24, 21, balA, P.white, 'right');

  for (let e = 0; e < E; e++) {
    const big = HOT[e] > .5;
    const hBase = 104+16*Math.sin(e*1.7);
    const hTarget = big ? 290 : 240*HOT[e];
    const h = mix(hBase, hTarget, ld*(big ? mix(.2, 1, hot) : 1));
    const c1 = big ? P.orange : P.blue;
    const c2 = big ? P.coral : P.cyan;
    const x = EX(e)-BW/2;
    if (big) {
      g.gradRect([x, BASE8-h, BW, h], P.blue, P.cyan, {dir:'y', a:intro*(1-hot)});
      g.gradRect([x, BASE8-h, BW, h], c1, c2, {dir:'y', a:intro*hot, glow:16*hot});
    } else {
      g.gradRect([x, BASE8-h, BW, h], P.blue, P.cyan, {dir:'y', a:intro*mix(.85, .52, hot)});
    }
  }

  // Glowing coral bezier herding lanes from the Token-Choice manifold straight into E2 and E5.
  const herd = on(b, 'hot', 34);
  if (herd > .005) {
    for (const e of [1, 4]) {
      const p0:XY = [RX+RW+2, RY+RH/2], p1:XY = [EX(e)-30, 344];
      const [ha, hc1, hc2, hd] = hCtl(p0, p1);
      g.bezier(ha, hc1, hc2, hd, P.coral, {st:2.5, a:.82*herd, t:herd, arrow:true, glow:10});
      const hp = hPath(p0, p1, 28);
      for (let j = 0; j < 3; j++) {
        packet(g, hp, cycle(f, 66, j/3+e*.13), P.cyan, herd*off(b, 'switch', 36), 6.5);
      }
    }
  }
  ink(g, 'Severe Expert Hotspots · 严重专家热点', 1350, 224, 28, on(b, 'severe', 28)*off(b, 'strictly', 32), P.coral);

  // Corrupted text bias feedback loop (triggered strictly on `corrupt` = 984, NOT `biases` = 48).
  const tcA = on(b, 'tc', 30), cr = on(b, 'corrupt', 36);
  const BY = 398;
  ink(g, 'Text Bias State · 文本偏置状态', RX, BY-32, 22, tcA, P.gloss, 'left');
  tex(g, vBe, RX-22, BY+14, 30, {align:'right', a:tcA});
  intervals(g, [RX, BY, RW, 28], 8, tcA,
    {c1:P.blue, c2:P.green, hi1:P.orange, hi2:P.coral, base:.55, lit:i => cr*(i === 1 || i === 4 ? 1 : .35), glow:12});
  if (cr > .005) {
    const p0:XY = [EX(1)-30, 446], p1:XY = [RX+RW+10, BY+14];
    const [ca, cc1, cc2, cd] = hCtl(p0, p1);
    g.bezier(ca, cc1, cc2, cd, P.coral, {st:2.5, a:cr, t:cr, arrow:true, dashed:true, glow:10});
    const cp = hPath(p0, p1, 24);
    for (let j = 0; j < 2; j++) {
      packet(g, cp, cycle(f, 72, j/2), P.coral, cr*off(b, 'strictly', 36), 6);
    }
    ink(g, 'Corrupted by Visual Hotspots · 热点逆向污染', RX, BY+56, 22, cr, P.coral, 'left');
  }

  // Left-lower: Naive Sequence-Wide Expert Choice → Causal Leakage (entirely x <= 770, clear of countdown).
  const sw = on(b, 'seqwide', 36), leak = on(b, 'future', 36), vio = on(b, 'violate', 28);
  if (sw > .005) {
    ink(g, 'Sequence-Wide Expert Choice · 跨整序列专家选词元', 148, 526, 23, sw, P.white, 'left');
    const SX = 148, SY = 626, SW = 44, SP = 52;
    for (let i = 0; i < 12; i++) {
      const a = sw*ramp(f, at(b, 'seqwide')+4*i, 20);
      const x = SX+i*SP;
      if (i === 4) g.gradRect([x, SY, SW, 36], P.gold, P.orange, {a, glow:10});
      else if (i < 4) g.gradRect([x, SY, SW, 36], P.blue, P.cyan, {a:.85*a});
      else g.gradRect([x, SY, SW, 36], P.axis, P.gloss, {a:.42*a, line:P.axis, st:1});
    }
    ink(g, 'Past · 过去', SX+2*SP-6, SY+58, 20, sw, P.cyan);
    ink(g, 'Future · 未来', SX+8.5*SP, SY+58, 20, sw, P.gloss);
    for (const t of [8, 10]) {
      const x0 = SX+4*SP+SW/2, x1 = SX+t*SP+SW/2;
      const pts:XY[] = Array.from({length:25}, (_, k) => {
        const u = k/24;
        return [mix(x1, x0, u), SY-6-52*Math.sin(Math.PI*u)] as XY;
      });
      g.path(trace(pts, leak), P.coral, 2.5, leak, false, true, 8*leak);
    }
    cross(g, SX+7*SP+SW/2, SY-42, 16, P.coral, vio, vio);
    ink(g, 'Causal Leakage · 偷看未来导致因果泄漏', 456, 738, 25, on(b, 'causality', 28), P.coral);
  }

  // Question prompt: giant gold ? above experts, and prompt strictly right of x = 1090 (clear of timer).
  if (qA > .005) {
    ink(g, '?', 1350, 224, 80, qA, P.gold, 'center', 'question');
    g.data([1100, 684, 6, 108], P.gold, qA, 14*qA);
    ink(g, 'Bound Load + Zero Leakage → ?', 1126, 712, 30, qA, P.gold, 'left', 'question');
    ink(g, '无泄漏如何硬性封顶视觉负载？', 1126, 766, 24, on(b, 'guarantee', 28), P.white, 'left');
  }

  ink(g, 'MiniMax-M4 · Fig 3 top-right (p. 10)', 1840, 856, 18, intro, P.gloss, 'right', 'source');
}

// ── 3.9 · Block-Wise Expert Choice Reveal (Eq 10) ───────────────────────────
const CB_SHOW = 2;
const CX = 198, CY = 294, CC = 52;
const BASE9 = 602;

function rankedScore(e:number, t:number) { return hash(e+11, t); }
function picks(e:number) {
  return Array.from({length:8}, (_, t) => t)
    .sort((p, q) => rankedScore(e, q)-rankedScore(e, p))
    .slice(0, CB_SHOW);
}

export function blockChoice(g:Stage, b:Clock) {
  const f = b.frame;
  const intro = clamp(f/18);
  const lock1 = on(b, 'maximal', 34);
  const lock2 = on(b, 'contig', 34);
  const bd = on(b, 'inside', 36);
  const pk = on(b, 'picks', 36);
  const normA = on(b, 'normalize', 32);
  const flat = ramp(f, at(b, 'capping'), 90);

  // Header & exact same 20-token sequence strip from 3.8.
  ink(g, 'Block-Wise Expert Choice · 视觉块级专家选择', 148, 72, 28, intro*mix(.6, 1, on(b, 'bw', 28)), P.white, 'left');
  ink(g, 'Eq 10 · Fig 3 top-right', 1774, 72, 22, intro, P.gold, 'right');
  tokenRibbon(g, 102, 40, intro, mix(.32, 1, on(b, 'text', 36)), 6*lock1, f);

  // Lock each maximal contiguous visual span as an isolated visual block.
  const b1x0 = TX(2)-6, b1x1 = TX(9)+TW+6;
  const b2x0 = TX(12)-6, b2x1 = TX(15)+TW+6;
  g.rect([b1x0, 96, b1x1-b1x0, 52], P.green, 3, lock1, true, false, 12*lock1);
  g.rect([b2x0, 96, b2x1-b2x0, 52], P.green, 3, lock2, true, false, 12*lock2);

  const defA = on(b, 'defines', 28);
  const b1Mid = (b1x0+b1x1)/2, b2Mid = (b2x0+b2x1)/2;
  const b1W = texW(col(P.green, 'B_{1}'), 26);
  ink(g, 'Visual Block', b1Mid-b1W/2-8, 168, 22, defA, P.green, 'right');
  tex(g, col(P.green, 'B_{1}'), b1Mid+b1W/2+6, 168, 26, {a:defA, align:'center'});
  const b2W = texW(col(P.green, 'B_{2}'), 26);
  ink(g, 'Visual Block', b2Mid-b2W/2-8, 168, 22, defA, P.green, 'right');
  tex(g, col(P.green, 'B_{2}'), b2Mid+b2W/2+6, 168, 26, {a:defA, align:'center'});

  // Part-3 S zoom-ribbon expanding Visual Block B_1 down into the 8×8 Expert-Choice board.
  g.zoomRibbon([b1x0, b1x1, 148], [CX, CX+8*CC, CY], P.green,
    {fill2:P.cyan, line:P.green, st:1.4, a:.62*bd, fillAlpha:.11, t:bd});

  // Left: 8×8 Expert-Choice matrix for B_1 (rows = experts, columns = tokens in B_1).
  const bxW = texW(col(P.green, 'B_{1}'), 24);
  tex(g, col(P.green, 'B_{1}'), CX, CY-28, 24, {align:'left', a:bd});
  ink(g, '块内专家反向选词元 · Experts Pick Top Tokens', CX+bxW+24, CY-28, 22, bd, P.white, 'left');

  for (let e = 0; e < E; e++) {
    mono(g, 'E'+(e+1), CX-24, CY+e*CC+CC/2, 20, bd, P.gloss, 'right');
    const chosen = picks(e);
    for (let t = 0; t < 8; t++) {
      const x = CX+t*CC, y = CY+e*CC, sel = chosen.includes(t);
      const sc = rankedScore(e, t);
      g.gradRect([x+3, y+3, CC-6, CC-6], P.blue, P.cyan, {a:bd*(.12+.22*sc), line:P.axis, st:.9});
      if (sel) {
        const hit = pk*ramp(f, at(b, 'picks')+6*e, 24);
        g.gradRect([x+3, y+3, CC-6, CC-6], P.cyan, P.green, {a:hit, line:P.white, st:1.5, glow:10*hit});
      }
    }
  }
  g.rect([CX-4, CY-4, 8*CC+8, 8*CC+8], P.green, 2.5, lock1*bd, true, false, 8*bd);

  // Per-token normalization highlight on column 3.
  if (normA > .01) {
    const colX = CX+3*CC;
    g.rect([colX, CY-2, CC, 8*CC+4], P.gold, 2.5, normA, false, false, 12*normA);
  }

  // Bottom-left: per-token EC gate renormalization equation + zero-leakage guarantee.
  const eqEC = `${col(P.gold, 'g^{\\text{EC}}_{i,e}')} = \\frac{${vS}}{\\sum_{e' \\ni i} ${col(P.cyan, 's_{i,e\'}')}}`;
  const aNorm = on(b, 'normalize', 16);
  g.data([CX-24, 744, 6, 48], P.gold, aNorm);
  tex(g, eqEC, CX, 768, 30, {align:'left', a:aNorm, write:on(b, 'normalize', 44)});
  ink(g, '跨选中专家归一化 · Per-Token', CX+texW(eqEC, 30)+20, 768, 22, on(b, 'selecting', 26), P.gloss, 'left');

  const lkA = on(b, 'leakage', 28);
  check(g, CX+10, 836, 22, P.green, lkA);
  ink(g, 'Zero Cross-Block Causal Leakage · 天然零跨块因果泄漏', CX+34, 836, 23, lkA, P.green, 'left');

  // Right-upper: Eq 10 written on cue.
  const eq10 = `${vCB} = \\min\\!\\left(\\left\\lceil \\frac{k\\,|${vBlk}|}{E} \\right\\rceil,\\; |${vBlk}|\\right)`;
  const a10 = on(b, 'cb', 16);
  g.data([824, 232, 6, 56], P.green, a10);
  tex(g, eq10, 848, 260, 38, {align:'left', a:a10, write:on(b, 'cb', 52), glow:10*on(b, 'ceiling', 30)});
  ink(g, 'Hard Visual Capacity Cap · 视觉负载数学封顶', 848, 340, 23, on(b, 'ceiling', 28), P.gloss, 'left');

  // Right-middle: the exact 8 expert bars from 3.8 flattening onto the green hard cap c_B.
  expertAxis(g, BASE9, intro, () => 1, () => flat > .5 ? P.green : P.white);
  const oldCapY = BASE9-166;
  const newCapY = BASE9-136;
  g.line([920, oldCapY, 1775, oldCapY], P.white, 1.5, intro*(1-flat)*.7, false, false, true);
  g.line([920, newCapY, 1775, newCapY], P.green, 2.5, flat, false, true, false, 10*flat);
  const cbW = texW(vCB, 26);
  tex(g, vCB, 1774-cbW, newCapY-28, 26, {align:'left', a:flat});
  ink(g, 'Hard Cap · 严格封顶', 1774-cbW-24, newCapY-28, 22, flat, P.green, 'right');

  for (let e = 0; e < E; e++) {
    const big = HOT[e] > .5;
    const h0 = big ? 224 : 204*HOT[e];
    const h = mix(h0, 136, flat);
    const x = EX(e)-BW/2;
    if (1-flat > .005) {
      g.gradRect([x, BASE9-h, BW, h], big ? P.orange : P.blue, big ? P.coral : P.cyan,
        {dir:'y', a:intro*(1-flat), glow:big ? 12*(1-flat) : 0});
    }
    if (flat > .005) {
      g.gradRect([x, BASE9-h, BW, h], P.cyan, P.green, {dir:'y', a:intro*flat, glow:10*flat});
    }
  }

  // Right-lower: Modality Isolation Firewall — visual stats blocked, text-only stats drive b_e & aux loss.
  const wall = on(b, 'text', 32), visBlk = on(b, 'vision', 28), pert = on(b, 'perturbs', 24);
  if (wall > .005) {
    const WX = 1140, WY = 748;
    // Gold firewall barrier.
    g.line([WX, 694, WX, 804], P.gold, 4, wall, false, true, false, 14*wall);
    // Blocked visual lane arriving from left.
    if (visBlk > .005) {
      arrow(g, [848, WY], [WX-24, WY], visBlk, P.cyan, .85*visBlk, 2.5);
      packet(g, [[848, WY], [WX-42, WY]], cycle(f, 70), P.cyan, visBlk*(1-.6*pert), 6);
      cross(g, WX-30, WY, 13, P.coral, pert, pert);
      ink(g, 'Visual · 视觉', 974, WY-30, 22, visBlk, P.cyan);
    }
    // Text-only lane to the right of the firewall.
    g.data([WX+26, 706, 6, 86], P.gold, wall);
    const pre = 'Text-Only Stats →';
    ink(g, pre, WX+48, 728, 24, wall, P.white, 'left');
    tex(g, `${vBe}\\;\\&\\;\\mathcal{L}_{\\text{aux}}`, WX+304, 728, 28,
      {align:'left', a:on(b, 'be', 16), write:on(b, 'be', 36)});
    ink(g, '仅文本词元更新偏置与辅助损失 · Isolated', WX+48, 774, 22, on(b, 'aux', 26), P.gloss, 'left');
  }

  ink(g, 'MiniMax-M4 · Eq 10 & Fig 3 (p. 10)', 1840, 856, 18, intro, P.gloss, 'right', 'source');
}
