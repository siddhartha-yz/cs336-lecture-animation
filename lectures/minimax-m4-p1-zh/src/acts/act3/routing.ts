// Act 3.7–3.9 · Refined 3Blue1Brown Cinema:
// Text stateful bias (Eq 9), Visual hotspot routing question (kind=question), Block-Wise Expert Choice reveal (Eq 10).
import {
  Clock, Stage, P, at, arrow, check, clamp, col, cross, crossGradBox, crossMono, cycle, dimTo, ease,
  gradBox, gradIntervals, hCtl, hPath, hash, ink, mix, mono, off, on, packet, pieGauge, ramp,
  sCtl, sPath, surround, tex, texW, trace, vBe, vBlk, vCB, vGate, vS, type XY,
} from './kit';

// Shared 8-expert coordinate plane across 3.7 → 3.9: one consistent mathematical stage.
const E = 8;
const EX = (e:number) => 992+102*e;
const BW = 52;

function expertAxis(g:Stage, baseY:number, a:number,
    lit:(e:number) => number = () => 1,
    toCol?:(e:number) => readonly [string, number]) {
  if (a <= .002) return;
  g.line([922, baseY, 1774, baseY], P.white, 1.6, a, false, true);
  for (let e = 0; e < E; e++) {
    const la = a*mix(.32, 1, lit(e));
    if (toCol) {
      const [c2, t] = toCol(e);
      crossMono(g, 'E'+(e+1), EX(e), baseY+28, 21, la, P.white, c2, t);
    } else {
      mono(g, 'E'+(e+1), EX(e), baseY+28, 21, la, P.white);
    }
  }
}

// Shared 20-token mixed sequence across 3.8 → 3.9: T T | 8 Visual (B1) | T T | 4 Visual (B2) | T T T T.
const KIND = [0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 1, 1, 1, 1, 0, 0, 0, 0] as const;
const TW = 68, TP = 82, TX0 = 148;
const TX = (i:number) => TX0+TP*i;

function tokenRibbon(g:Stage, y:number, h:number, a:number, textDim:number, f:number) {
  if (a <= .002) return;
  KIND.forEach((v, i) => {
    const show = a*ramp(f, 3*i, 20);
    if (show <= .002) return;
    if (v) {
      const c1 = hash(i, 3) > .5 ? P.blue : P.cyan;
      gradBox(g, [TX(i), y, TW, h], c1, P.lightCyan, show, {dir:'y', line:P.white, st:1.25, main:true});
    } else {
      gradBox(g, [TX(i), y, TW, h], P.axis, P.gloss, show*textDim, {dir:'y', line:P.gloss, st:1, fillAlpha:.48, main:true});
    }
  });
}

// ── 3.7 · Text Routing with Stateful Bias (Eq 9) ────────────────────────────
const S_AFF = [.62, .48, .71, .35, .55, .66, .40, .52];
const B_VAL = [0, .12, -.10, .05, .15, -.08, 0, .06];
const PICK = [0, 4]; // Top-2 of s + b
const SKEW = [1, 1, 1, 1, 1, 1, -1, 1, 1, -1, -1, -1];
const BASE7 = 716;

export function textRouter(g:Stage, b:Clock) {
  const f = b.frame, intro = clamp(f/20);
  const modA = on(b, 'modality', 28);
  const txtOn = on(b, 'text', 32);

  // Top minimalist modality split directly on black (zero slide header).
  const visFade = dimTo(1-txtOn, .24);
  gradIntervals(g, [140, 88, 770, 36], 10, intro, {
    c1:P.blue, c2:P.cyan, hi1:P.cyan, hi2:P.lightCyan, base:.38, hi:.96,
    lit:i => txtOn*(i === 4 ? 1 : .38), main:true,
  });
  gradIntervals(g, [1010, 88, 770, 36], 10, intro*visFade, {
    c1:P.blue, c2:P.purple, hi1:P.purple, hi2:P.magenta, base:.34, lit:() => 0, main:true,
  });
  g.line([960, 80, 960, 134], P.gold, 2.2, intro*mix(.4, 1, modA));
  ink(g, 'Text', 140, 150, 21, intro*mix(.55, 1, txtOn), P.cyan, 'left');
  ink(g, 'Visual', 1780, 150, 21, intro*visFade, P.gloss, 'right');

  // Clean matte Bezier fan from active text token into the 8-expert plane (smooth dual-layer color crossfade).
  const exA = intro*mix(.34, 1, on(b, 'each', 30));
  const pk = on(b, 'picks', 32);
  const rn = on(b, 'renorm', 36);
  const hub:XY = [1348, 224];
  const srcPt:XY = [140+4.5*(770/10), 126];
  const trunkT = on(b, 'each', 40);
  g.bezier(...sCtl(srcPt, hub), P.cyan, {st:2, a:.75*trunkT, t:trunkT});
  const trunkPath = sPath(srcPt, hub, 26);
  for (let j = 0; j < 2; j++) {
    packet(g, trunkPath, cycle(f, 78, j/2), P.cyan, trunkT*on(b, 'sigmoid', 24), 5.5);
  }
  g.dot(hub[0], hub[1], 5.5, P.gold, trunkT);

  for (let e = 0; e < E; e++) {
    const sel = PICK.includes(e);
    const dst:XY = [EX(e), 420];
    const ctl = sCtl(hub, dst);
    if (sel) {
      g.bezier(...ctl, P.lightCyan, {st:1.4, a:.42*trunkT*(1-pk), t:trunkT});
      g.bezier(...ctl, P.gold, {st:2.2, a:.9*trunkT*pk, t:trunkT});
      g.dot(dst[0], dst[1], 4.5, P.gold, trunkT*pk);
      if (pk > .1) packet(g, sPath(hub, dst, 22), cycle(f, 68, e*.17), P.gold, pk, 5);
    } else {
      g.bezier(...ctl, P.lightCyan, {st:1.1, a:trunkT*mix(.35, .14, pk), t:trunkT});
    }
  }

  // Left: Eq 9 written beat by beat directly on pure black (zero boxes, zero decorative accent bars).
  const L = 140;
  const eqS = `${vS} = \\sigma(\\ell_{i,e})`;
  tex(g, eqS, L, 250, 38, {align:'left', a:on(b, 'sigmoid', 16), write:on(b, 'sigmoid', 42)});
  ink(g, '无偏置亲和力', L+texW(eqS, 38)+24, 250, 21, on(b, 'aff', 26), P.gloss, 'left');

  const eqTop = `\\operatorname{TopK}_{e}\\!(${vS} + ${vBe},\\, k)`;
  tex(g, eqTop, L, 336, 36, {align:'left', a:on(b, 'topk', 16), write:on(b, 'topk', 44)});
  ink(g, '加偏置选专家', L+texW(eqTop, 36)+24, 336, 21, on(b, 'adjusted', 26), P.gloss, 'left');

  const eqGate = `${vGate} = \\frac{${vS}}{\\sum_{e' \\in \\mathcal{S}_{i}} ${col(P.cyan, 's_{i,e\'}')}}`;
  const aRn = on(b, 'renorm', 16), gt = on(b, 'gating', 28);
  tex(g, eqGate, L, 444, 36, {align:'left', a:aRn, write:on(b, 'renorm', 48)});
  surround(g, [L-14, 396, texW(eqGate, 36)+28, 96], P.gold, gt, {st:1.5});
  ink(g, '无偏置归一化门控', L+texW(eqGate, 36)+28, 444, 21, on(b, 'bfree2', 26), P.gold, 'left');

  // Right: 8 expert luminous gradient columns — spotlight dimming (inactive dimmed to 0.25), smooth crossfade labels.
  expertAxis(g, BASE7, exA, e => PICK.includes(e) ? 1 : 1-.7*pk, e => [P.gold, PICK.includes(e) ? pk : 0]);
  const biasEnv = on(b, 'plus', 30)*(1-.75*rn);
  for (let e = 0; e < E; e++) {
    const x = EX(e)-BW/2, sel = PICK.includes(e), dim = sel ? 1 : mix(1, .25, pk);
    const hs = 280*S_AFF[e]*ramp(f, at(b, 'bfree')+6*e, 32);
    if (hs > 1) gradBox(g, [x, BASE7-hs, BW, hs], P.blue, P.lightCyan, exA*dim, {dir:'y', line:P.white, st:1.2, main:true});
    const hb = 280*B_VAL[e];
    if (B_VAL[e] > 0 && biasEnv > .01) {
      gradBox(g, [x, BASE7-hs-hb, BW, hb], P.gold, P.orange, biasEnv*dim, {dir:'y', line:P.white, st:1.1, main:true});
    } else if (B_VAL[e] < 0 && biasEnv > .01) {
      surround(g, [x+2, BASE7-hs, BW-4, -hb], P.coral, biasEnv*dim, {st:1.6, dashed:true});
    }
    if (sel && pk > .01) {
      const topH = 280*(S_AFF[e]+B_VAL[e]);
      surround(g, [x-5, BASE7-topH-6, BW+10, topH+6], P.gold, pk*(1-.6*rn), {st:1.8});
      check(g, EX(e), BASE7-topH-26, 20, P.gold, pk);
      const share = S_AFF[e]/(S_AFF[0]+S_AFF[4]);
      const hg = 220*share*rn;
      if (hg > 1) gradBox(g, [x+BW+6, BASE7-hg, 14, hg], P.gold, P.orange, rn, {dir:'y', line:P.white, st:1, main:true});
    }
  }

  // Compact bottom-right legend aligned with the 3 color variables.
  const legY = 804;
  gradBox(g, [944, legY-8, 22, 16], P.blue, P.lightCyan, exA, {dir:'y', line:P.white, st:1, main:false});
  tex(g, vS, 976, legY, 24, {align:'left', a:exA});
  ink(g, '亲和力', 976+texW(vS, 24)+18, legY, 21, exA, P.gloss, 'left');

  const aPlus = on(b, 'plus', 26);
  gradBox(g, [1204, legY-8, 22, 16], P.gold, P.orange, aPlus, {dir:'y', line:P.white, st:1, main:false});
  tex(g, vBe, 1236, legY, 24, {align:'left', a:aPlus});
  ink(g, '偏置', 1236+texW(vBe, 24)+18, legY, 21, aPlus, P.gloss, 'left');

  gradBox(g, [1456, legY-8, 22, 16], P.gold, P.orange, rn, {dir:'y', line:P.white, st:1, main:false});
  tex(g, vGate, 1488, legY, 24, {align:'left', a:rn});
  ink(g, '无偏置门控', 1488+texW(vGate, 24)+18, legY, 21, rn, P.gold, 'left');

  // Bottom-left: Bounded Signed Imbalance Counter + minimalist 3B1B pieGauge for |Δb_e|.
  const bc = on(b, 'bounded', 34);
  if (bc > .005) {
    ink(g, 'Bounded Signed Imbalance Counter · 有界符号计数器', L, 560, 22, bc, P.lightCyan, 'left');
    const GX = 408, GY = 660, UNIT = 52, LIM = 4;
    const xL = GX-LIM*UNIT, xR = GX+LIM*UNIT;
    g.line([xL-14, GY, xR+14, GY], P.axis, 1.5, bc);
    for (let k = -LIM; k <= LIM; k++) {
      const tx = GX+k*UNIT;
      g.line([tx, GY-(k ? 7 : 15), tx, GY+(k ? 7 : 15)], k ? P.gloss : P.white, k ? 1.1 : 1.8, .75*bc);
    }
    const capA = on(b, 'cap', 26)*bc;
    for (const s of [-1, 1]) {
      const sx = GX+s*(LIM*UNIT+10);
      g.line([sx, GY-24, sx, GY+24], P.lightCyan, 3, bc, false, true);
      tex(g, s < 0 ? '-\\text{cap}' : '+\\text{cap}', sx, GY-42, 22, {a:capA, color:P.lightCyan});
    }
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
    const pers = on(b, 'persistent', 20);
    if (Math.abs(cur) > .02) {
      const x0 = Math.min(GX, nx), w = Math.abs(nx-GX);
      const posFrac = clamp((cur+.15)/.3);
      crossGradBox(g, [x0, GY-5, w, 10], [P.blue, P.lightCyan], [P.gold, P.orange], posFrac, bc*pers, {
        dir:'x', line:P.white, st:.8, main:false,
      });
    }
    g.dot(nx, GY, 9, P.gold, bc*pers, true, 6);
    g.dot(nx, GY, 3.2, P.white, bc*pers);

    // Crisp 3B1B p1_10.png-style circular pie gauge showing step magnitude |Δb_e|.
    const grA = on(b, 'grows', 28)*bc;
    const dialX = 758, dialY = GY, dialR = 34;
    pieGauge(g, dialX, dialY, dialR, Math.abs(cur)/LIM, P.gold, grA, {fill2:P.orange});
    tex(g, `|\\Delta ${vBe}|`, dialX, dialY+dialR+28, 22, {a:grA, color:P.gold});

    SKEW.forEach((s, i) => {
      const x = 156+46*i, a = bc*ramp(f, start+PER*i, 12);
      const now = clamp(1-Math.abs(f-start-PER*i-20)/24);
      const rev = i > 0 && s !== SKEW[i-1];
      if (rev) g.line([x, 744-12*s, x, 744+12*s], P.coral, 2.2, a, true);
      else {
        g.line([x, 744-12*s, x, 744+12*s], P.gloss, 2, a*(1-now)*.6, true);
        g.line([x, 744-12*s, x, 744+12*s], P.gold, 2.2, a*now, true);
      }
    });
    ink(g, '反转清零回弹', L, 804, 21, on(b, 'reversal', 28)*bc, P.coral, 'left');
  }

  ink(g, 'Eq 9', 1840, 856, 18, intro*.4, P.gloss, 'right', 'source');
}

// ── 3.8 · Visual Hotspot Routing Question (kind = question) ─────────────────
// Keep x ∈ [820, 1100], y >= 680 AND y = 890..1080 100% CLEAR for automatic 180f gold timer at (960, 831)!
const HOT = [.18, 1, .20, .15, .95, .22, .12, .17];
const BASE8 = 574, CAP8 = 408;

export function hotspot(g:Stage, b:Clock) {
  const f = b.frame, intro = clamp(f/20);
  const vis = on(b, 'visual', 32);
  const alike = on(b, 'alike', 32);
  const qA = on(b, 'strictly', 36);

  // Top mixed token ribbon floating directly on pure black.
  ink(g, 'Mixed Sequence', 148, 74, 21, intro, P.gloss, 'left');
  ink(g, '视觉词元高度同质', 1774, 74, 21, alike, P.cyan, 'right');
  tokenRibbon(g, 104, 40, intro, mix(1, .28, vis), f);

  // Left-upper: compact Token-Choice Router gradient block + luminous S-ribbon from visual tokens.
  const rtA = on(b, 'router', 32);
  const RX = 148, RY = 240, RW = 348, RH = 68;
  g.zoomRibbon([TX(2), TX(9)+TW, 146], [RX, RX+RW, RY], P.blue, {
    fill2:P.lightCyan, line:P.cyan, st:1.25, a:.52*rtA, fillAlpha:.12, t:rtA,
  });
  gradBox(g, [RX, RY, RW, RH], P.blue, P.lightCyan, rtA, {dir:'y', line:P.white, st:1.4, main:true});
  ink(g, 'Token-Choice', RX+RW/2, RY+34, 22, rtA, P.bg, 'center', 'anchor', 700);

  // Right: 8-expert luminous gradient bars — visual herding pushes E2 & E5 through the capacity hairline!
  const ld = on(b, 'tc', 48), hot = on(b, 'hot', 64), balA = on(b, 'balance', 28);
  expertAxis(g, BASE8, intro, e => HOT[e] > .5 ? 1 : mix(1, .34, hot),
    e => [P.coral, HOT[e] > .5 ? hot : 0]);
  g.line([922, CAP8, 1774, CAP8], P.white, 1.6, intro*mix(.35, 1, balA), false, false, true);
  ink(g, 'Capacity', 1774, CAP8-22, 20, balA, P.white, 'right');

  for (let e = 0; e < E; e++) {
    const big = HOT[e] > .5;
    const hBase = 102+16*Math.sin(e*1.7);
    const hTarget = big ? 286 : 232*HOT[e];
    const h = mix(hBase, hTarget, ld*(big ? mix(.2, 1, hot) : 1));
    const x = EX(e)-BW/2;
    if (big) {
      crossGradBox(g, [x, BASE8-h, BW, h], [P.blue, P.lightCyan], [P.coral, P.orange], hot, intro, {
        dir:'y', line:P.white, st:1.25, main:true,
      });
    } else {
      gradBox(g, [x, BASE8-h, BW, h], P.blue, P.lightCyan, intro*mix(.88, .32, hot), {
        dir:'y', line:P.white, st:1.1, main:true,
      });
    }
  }

  // Luminous coral herding curves from Token-Choice straight into E2 and E5.
  const herd = on(b, 'hot', 34);
  if (herd > .005) {
    for (const e of [1, 4]) {
      const p0:XY = [RX+RW+4, RY+RH/2], p1:XY = [EX(e)-28, 336];
      g.bezier(...hCtl(p0, p1), P.coral, {st:2.2, a:.85*herd, t:herd, arrow:true});
      const hp = hPath(p0, p1, 26);
      for (let j = 0; j < 3; j++) {
        packet(g, hp, cycle(f, 66, j/3+e*.13), P.cyan, herd*off(b, 'switch', 36), 5.5, e === 1 && j === 0 ? 6 : 0);
      }
    }
  }
  ink(g, 'Severe Expert Hotspots · 严重热点', 1350, 212, 26, on(b, 'severe', 28)*off(b, 'strictly', 32), P.coral);

  // Corrupted text bias state b_e (triggered strictly on `corrupt`).
  const tcA = on(b, 'tc', 30), cr = on(b, 'corrupt', 36);
  const BY = 386;
  ink(g, 'Text Bias', RX, BY-28, 21, tcA, P.gloss, 'left');
  tex(g, vBe, RX-18, BY+14, 28, {align:'right', a:tcA});
  gradIntervals(g, [RX, BY, RW, 28], 8, tcA, {
    c1:P.cyan, c2:P.green, hi1:P.coral, hi2:P.orange, base:.56, hi:.96,
    lit:i => cr*(i === 1 || i === 4 ? 1 : .3), main:true,
  });
  if (cr > .005) {
    const p0:XY = [EX(1)-28, 434], p1:XY = [RX+RW+8, BY+14];
    g.bezier(...hCtl(p0, p1), P.coral, {st:2.2, a:cr, t:cr, arrow:true, dashed:true});
    const cp = hPath(p0, p1, 22);
    for (let j = 0; j < 2; j++) packet(g, cp, cycle(f, 72, j/2), P.coral, cr*off(b, 'strictly', 36), 5);
    ink(g, '视觉热点逆向污染', RX, BY+54, 21, cr, P.coral, 'left');
  }

  // Left-lower: Naive Sequence-Wide Expert Choice → Causal Leakage (strictly x <= 770, zero collision with timer).
  const sw = on(b, 'seqwide', 36), leak = on(b, 'future', 36), vio = on(b, 'violate', 28);
  if (sw > .005) {
    ink(g, 'Sequence-Wide Expert Choice', 148, 514, 22, sw, P.white, 'left');
    const SX = 148, SY = 610, SW = 44, SP = 52;
    for (let i = 0; i < 12; i++) {
      const a = sw*ramp(f, at(b, 'seqwide')+4*i, 20), x = SX+i*SP;
      const [c1, c2] = i === 4 ? [P.gold, P.orange] : i < 4 ? [P.blue, P.lightCyan] : [P.axis, P.gloss];
      gradBox(g, [x, SY, SW, 34], c1, c2, a, {dir:'y', line:P.white, st:1.1, fillAlpha:i > 4 ? .42 : 1, main:true});
    }
    ink(g, 'Past', SX+2*SP-6, SY+56, 20, sw, P.cyan);
    ink(g, 'Future', SX+8.5*SP, SY+56, 20, sw, P.gloss);
    for (const t of [8, 10]) {
      const x0 = SX+4*SP+SW/2, x1 = SX+t*SP+SW/2;
      const pts:XY[] = Array.from({length:25}, (_, k) => {
        const u = k/24;
        return [mix(x1, x0, u), SY-6-48*Math.sin(Math.PI*u)] as XY;
      });
      g.path(trace(pts, leak), P.coral, 2.2, leak, false, true);
    }
    cross(g, SX+7*SP+SW/2, SY-38, 14, P.coral, vio, vio);
    ink(g, 'Causal Leakage · 因果泄漏', 456, 718, 23, on(b, 'causality', 28), P.coral);
  }

  // Question prompt: giant matte gold ? above experts, prompt cleanly right of x = 1120 (timer at (960, 831) wide open!).
  if (qA > .005) {
    ink(g, '?', 1350, 206, 80, qA, P.gold, 'center', 'question');
    ink(g, 'Bound Load + Zero Leakage → ?', 1134, 690, 29, qA, P.gold, 'left', 'question');
    ink(g, '无泄漏如何硬性封顶视觉负载？', 1134, 742, 23, on(b, 'guarantee', 28), P.white, 'left');
  }

  ink(g, 'Fig 3', 1840, 856, 18, intro*.4, P.gloss, 'right', 'source');
}

// ── 3.9 · Block-Wise Expert Choice Reveal (Eq 10) ───────────────────────────
const CB_SHOW = 2;
const CX = 198, CY = 286, CC = 52;
const BASE9 = 602;

function rankedScore(e:number, t:number) { return hash(e+11, t); }
function picks(e:number) {
  return Array.from({length:8}, (_, t) => t)
    .sort((p, q) => rankedScore(e, q)-rankedScore(e, p))
    .slice(0, CB_SHOW);
}

export function blockChoice(g:Stage, b:Clock) {
  const f = b.frame, intro = clamp(f/20);
  const lock1 = on(b, 'maximal', 34);
  const lock2 = on(b, 'contig', 34);
  const bd = on(b, 'inside', 36);
  const pk = on(b, 'picks', 36);
  const normA = on(b, 'normalize', 32);
  const flat = ramp(f, at(b, 'capping'), 90);

  // Zero slide header! Exact same 20-token mixed ribbon from 3.8 at top on pure black.
  tokenRibbon(g, 86, 38, intro, mix(.28, 1, on(b, 'text', 36)), f);

  // Crisp 2px emerald Manim frames locking maximal contiguous visual blocks B_1 and B_2.
  const b1x0 = TX(2)-6, b1x1 = TX(9)+TW+6;
  const b2x0 = TX(12)-6, b2x1 = TX(15)+TW+6;
  surround(g, [b1x0, 80, b1x1-b1x0, 50], P.green, lock1, {st:2.2, main:true});
  surround(g, [b2x0, 80, b2x1-b2x0, 50], P.green, lock2, {st:2.2, main:true});

  const defA = on(b, 'defines', 28);
  const b1Mid = (b1x0+b1x1)/2, b2Mid = (b2x0+b2x1)/2;
  tex(g, col(P.green, 'B_{1}'), b1Mid, 156, 26, {a:defA});
  tex(g, col(P.green, 'B_{2}'), b2Mid, 156, 26, {a:defA});

  // Luminous two-tone S-ribbon opening Visual Block B_1 down into the 8×8 Expert-Choice matrix.
  g.zoomRibbon([b1x0, b1x1, 130], [CX, CX+8*CC, CY], P.cyan, {
    fill2:P.green, line:P.green, st:1.35, a:.58*bd, fillAlpha:.12, t:bd,
  });

  // Left: 8×8 jewel-gradient Expert-Choice board for B_1 (rows = experts, columns = tokens in B_1).
  const bxW = texW(col(P.green, 'B_{1}'), 24);
  tex(g, col(P.green, 'B_{1}'), CX, CY-28, 24, {align:'left', a:bd});
  ink(g, '块内专家反向选词元', CX+bxW+22, CY-28, 21, bd, P.white, 'left');

  for (let e = 0; e < E; e++) {
    mono(g, 'E'+(e+1), CX-22, CY+e*CC+CC/2, 20, bd, P.gloss, 'right');
    const chosen = picks(e);
    for (let t = 0; t < 8; t++) {
      const x = CX+t*CC, y = CY+e*CC, sel = chosen.includes(t);
      const sc = rankedScore(e, t);
      gradBox(g, [x+3, y+3, CC-6, CC-6], P.blue, P.lightCyan, bd*(.16+.24*sc), {
        dir:'y', line:P.axis, st:.9, main:false,
      });
      if (sel) {
        const hit = pk*ramp(f, at(b, 'picks')+6*e, 24);
        gradBox(g, [x+3, y+3, CC-6, CC-6], P.cyan, P.green, hit, {
          dir:'y', line:P.white, st:1.35, main:true,
        });
      }
    }
  }
  surround(g, [CX-4, CY-4, 8*CC+8, 8*CC+8], P.green, lock1*bd, {st:2, main:true});

  // Thin 1.8px Manim gold SurroundingRectangle highlighting one token column on normalization.
  if (normA > .01) surround(g, [CX+3*CC, CY-2, CC, 8*CC+4], P.gold, normA, {st:1.8});

  // Bottom-left: Per-token EC gate normalization + zero-leakage confirmation.
  const eqEC = `${col(P.gold, 'g^{\\text{EC}}_{i,e}')} = \\frac{${vS}}{\\sum_{e' \\ni i} ${col(P.cyan, 's_{i,e\'}')}}`;
  tex(g, eqEC, CX, 756, 30, {align:'left', a:on(b, 'normalize', 16), write:on(b, 'normalize', 44)});
  ink(g, '跨选中专家归一化', CX+texW(eqEC, 30)+20, 756, 21, on(b, 'selecting', 26), P.gloss, 'left');

  const lkA = on(b, 'leakage', 28);
  check(g, CX+10, 826, 20, P.green, lkA);
  ink(g, 'Zero Causal Leakage · 零跨块因果泄漏', CX+36, 826, 22, lkA, P.green, 'left');

  // Right-upper: Floating Eq 10 directly on pure black (zero frame).
  const eq10 = `${vCB} = \\min\\!\\left(\\left\\lceil \\frac{k\\,|${vBlk}|}{E} \\right\\rceil,\\; |${vBlk}|\\right)`;
  tex(g, eq10, 888, 226, 40, {align:'left', a:on(b, 'cb', 16), write:on(b, 'cb', 52)});
  ink(g, '视觉负载数学封顶', 888, 304, 22, on(b, 'ceiling', 28), P.gloss, 'left');

  // Right-middle: Exact 8 expert bars smoothly flattening & crossfading into jewel cyan → green gradients!
  expertAxis(g, BASE9, intro, () => 1, () => [P.green, flat]);
  const oldCapY = BASE9-166, newCapY = BASE9-136;
  // Retire old dashed cap cleanly before Hard Cap + c_B labels appear 30px above newCapY (zero line-thru!).
  const oldCapA = intro*clamp(1-flat*3.2)*.65;
  const capLabA = clamp((flat-.36)/.45);
  g.line([922, oldCapY, 1774, oldCapY], P.white, 1.3, oldCapA, false, false, true);
  g.line([922, newCapY, 1774, newCapY], P.green, 2.2, flat, false, true);
  const cbW = texW(vCB, 26);
  tex(g, vCB, 1774-cbW, newCapY-30, 26, {align:'left', a:capLabA});
  ink(g, 'Hard Cap', 1774-cbW-18, newCapY-30, 21, capLabA, P.green, 'right');

  for (let e = 0; e < E; e++) {
    const big = HOT[e] > .5;
    const h0 = big ? 224 : 200*HOT[e];
    const h = mix(h0, 136, flat);
    const x = EX(e)-BW/2;
    crossGradBox(g, [x, BASE9-h, BW, h], big ? [P.coral, P.orange] : [P.blue, P.lightCyan], [P.cyan, P.green], flat, intro, {
      dir:'y', line:P.white, st:1.25, main:true,
    });
  }

  // Right-lower: Modality Isolation Wall — visual stats stopped cleanly, text-only stats drive b_e & L_aux.
  const wall = on(b, 'text', 32), visBlk = on(b, 'vision', 28), pert = on(b, 'perturbs', 24);
  if (wall > .005) {
    const WX = 1144, WY = 744;
    g.line([WX, 694, WX, 796], P.gold, 3, wall, false, true);
    if (visBlk > .005) {
      arrow(g, [888, WY], [WX-24, WY], visBlk, P.cyan, .85*visBlk, 2.2);
      packet(g, [[888, WY], [WX-40, WY]], cycle(f, 70), P.cyan, visBlk*(1-.65*pert), 5.5, 6);
      cross(g, WX-30, WY, 12, P.coral, pert, pert);
      ink(g, 'Visual', 1002, WY-28, 21, visBlk, P.cyan);
    }
    ink(g, 'Text-Only →', WX+28, 724, 23, wall, P.white, 'left');
    tex(g, `${vBe}\\;\\&\\;\\mathcal{L}_{\\text{aux}}`, WX+194, 724, 27, {
      align:'left', a:on(b, 'be', 16), write:on(b, 'be', 36),
    });
    ink(g, '仅文本更新偏置与辅助损失', WX+28, 770, 21, on(b, 'aux', 26), P.gloss, 'left');
  }

  ink(g, 'Eq 10, Fig 3', 1840, 856, 18, intro*.4, P.gloss, 'right', 'source');
}
