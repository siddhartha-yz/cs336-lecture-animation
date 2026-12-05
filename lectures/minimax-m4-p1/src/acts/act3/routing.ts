// Act 3.7–3.9: text-side stateful bias (Eq 9), the visual hotspot question, Block-Wise Expert Choice (Eq 10).
import {Clock, Stage, P, at, arrow, check, chip, clamp, cross, cycle, ease, hash, ink, mix, on, off, packet,
  ramp, trace, type XY} from './kit';

// Shared expert plane: 8 experts, one origin and one scale across 3.7 → 3.9.
const E = 8, EX = (e:number) => 950+100*e, BASE = 600, BW = 56, CAP = 460;
function experts(g:Stage, a:number, lit:(e:number) => number = () => 1) {
  g.line([890, BASE, 1710, BASE], P.white, 1.5, a, true);
  for (let e = 0; e < E; e++) ink(g, 'E' + (e+1), EX(e), BASE+28, 22, a*mix(.45, 1, lit(e)), P.white, 'center', 'number');
}
// Token strip shared by 3.8 → 3.9: T T | 8 visual (B₁) | T T | 4 visual (B₂) | T T T T.
const KIND = [0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 1, 1, 1, 1, 0, 0, 0, 0];
const TX = (i:number) => 200+76*i;
function strip(g:Stage, a:number, textA:number, b:Clock, f:number) {
  KIND.forEach((v, i) => {
    const tone = v ? (hash(i, 3) > .5 ? P.cyan : P.blue) : P.gloss;
    g.data([TX(i), 150, 60, 40], tone, .85*a*(v ? 1 : textA)*ramp(f, 4*i, 20));
  });
}

// ── 3.7 ─────────────────────────────────────────────────────────────────────
const S = [.62, .48, .71, .35, .55, .66, .40, .52];
const B = [0, .12, -.10, .05, .15, -.08, 0, .06];
const PICK = [0, 4]; // top-2 of s + b (illustrative k = 2)
const SKEW = [1, 1, 1, 1, 1, 1, -1, 1, 1, -1, -1, -1];
export function textRouter(g:Stage, b:Clock) {
  const f = b.frame, intro = ramp(f, 0, 40);
  ink(g, 'Modality-Separated MoE · 模态分离 MoE', 960, 132, 30, on(b, 'moe', 40), P.white);
  chip(g, [160, 176, 400, 68], P.gloss, 'Text Tokens · 文本词元', on(b, 'text'), 24, .4);
  chip(g, [1360, 176, 400, 68], P.cyan, 'Visual Tokens · 视觉词元', on(b, 'modality')*.45, 24, .25, P.gloss);
  // Eq 9.
  ink(g, 'Eq 9 · Stateful Bias Routing · 有状态偏置路由', 160, 290, 24, on(b, 'eq9'), P.gold, 'left');
  ink(g, 'sᵢₑ = σ(ℓᵢₑ)', 160, 350, 32, on(b, 'sigmoid'), P.white, 'left', 'formula');
  ink(g, 'Bias-Free Affinity · 无偏置亲和力', 470, 350, 22, on(b, 'aff'), P.gloss, 'left');
  ink(g, 'TopKₑ(sᵢₑ + bₑ, k)', 160, 420, 32, on(b, 'topk'), P.white, 'left', 'formula');
  ink(g, 'Select · 选专家', 470, 420, 22, on(b, 'adjusted'), P.gloss, 'left');
  ink(g, 'gᵢₑ = sᵢₑ / Σ sᵢₑ', 160, 490, 32, on(b, 'renorm'), P.green, 'left', 'formula');
  ink(g, 'Gate: Bias-Free Only · 门控只用无偏置分数', 450, 490, 22, on(b, 'bfree2'), P.gloss, 'left');
  // Expert columns.
  const ex = on(b, 'each', 40), pk = on(b, 'picks', 30), rn = on(b, 'renorm', 40);
  experts(g, ex, e => PICK.includes(e) ? 1 : 1-.6*pk);
  for (let e = 0; e < E; e++) {
    const x = EX(e)-BW/2, sel = PICK.includes(e), dim = sel ? 1 : 1-.55*pk;
    const hs = 300*S[e]*ramp(f, at(b, 'bfree')+6*e, 30);
    g.data([x, BASE-hs, BW, hs], P.lightCyan, .86*ex*dim);
    const bias = on(b, 'plus', 30)*(1-.75*rn), hb = 300*B[e];
    if (B[e] > 0) g.data([x, BASE-hs-hb, BW, hb], P.gold, .9*bias*dim);
    if (B[e] < 0) g.rect([x, BASE-hs, BW, -hb], P.coral, 2, bias*dim, true, true);
    if (sel) {
      g.rect([x-6, BASE-300*(S[e]+B[e])-8, BW+12, 300*(S[e]+B[e])+8], P.gold, 2.5, pk*(1-rn*.6), true);
      check(g, EX(e)-14, BASE-300*(S[e]+B[e])-34, 28, P.gold, pk);
      // Normalized gate from bias-free scores only.
      const share = S[e]/(S[0]+S[4]);
      g.data([x+BW+4, BASE-220*share*rn, 14, 220*share*rn], P.green, .9*rn);
    }
  }
  // Legend.
  const lg = on(b, 'each', 40);
  const items:[string, string, number][] = [['sᵢₑ · 亲和力', P.lightCyan, lg], ['bₑ · 偏置', P.gold, on(b, 'plus')], ['gᵢₑ · 门控', P.green, rn]];
  items.forEach(([s, c, a], i) => {
    g.data([930+i*270, 268, 28, 20], c, .9*a);
    ink(g, s, 983+i*270, 278, 22, a, P.white, 'left', 'formula');
  });
  // Bounded signed imbalance counter: same-direction skew grows the step to a cap; a reversal resets it.
  const bc = on(b, 'bounded', 40);
  ink(g, 'Bounded Signed Imbalance Counter · 有界符号不平衡计数器', 160, 569, 24, bc, P.lightCyan, 'left');
  const GX = 470, UNIT = 54, LIM = 4;
  g.line([GX-LIM*UNIT-20, 676, GX+LIM*UNIT+20, 676], P.axis, 2, bc, true);
  for (const s of [-1, 1]) {
    g.line([GX+s*(LIM*UNIT+10), 650, GX+s*(LIM*UNIT+10), 702], P.lightCyan, 4, bc, true);
    ink(g, s < 0 ? '−cap' : '+cap', GX+s*(LIM*UNIT+10), 618, 22, on(b, 'cap')*bc, P.lightCyan, 'center', 'formula');
  }
  g.line([GX, 664, GX, 688], P.white, 1.5, bc);
  // Integer step state is a table lookup; the needle eases between consecutive states.
  const start = at(b, 'persistent'), PER = 40;
  const vals:number[] = [0];
  for (let n = 0, prev = 0, c = 0; n < SKEW.length; n++) {
    c = SKEW[n] === prev ? Math.min(c+1, LIM) : 0;
    if (SKEW[n] === prev || n === 0) c = Math.max(c, 1);
    prev = SKEW[n];
    vals.push(SKEW[n]*c);
  }
  let n = 0;
  while (n < SKEW.length && f >= start+PER*(n+1)) n++;
  const u = ease((f-start-PER*n)/18), cur = f < start ? 0 : mix(vals[n], vals[Math.min(n+1, SKEW.length)], u);
  g.dot(GX+cur*UNIT, 676, 13, P.gold, bc*on(b, 'persistent'), true);
  ink(g, 'Δbₑ Step · 修正步长', 160, 744, 22, on(b, 'grows')*bc, P.white, 'left');
  g.data([400, 732, 70*Math.abs(cur), 24], P.gold, .88*on(b, 'grows')*bc);
  g.line([400+70*LIM, 724, 400+70*LIM, 764], P.lightCyan, 3, on(b, 'cap')*bc);
  // Skew history.
  SKEW.forEach((s, i) => {
    const x = 200+48*i, a = bc*ramp(f, start+PER*i, 12), now = clamp(1-Math.abs(f-start-PER*i-20)/24);
    const rev = i > 0 && s !== SKEW[i-1];
    g.line([x, 806-12*s, x, 806+12*s], rev ? P.coral : now > 0 ? P.gold : P.gloss, 2.5, a*mix(.6, 1, now), true);
  });
  ink(g, 'Reversal → Reset + Nudge · 反转即复位回弹', 800, 806, 22, on(b, 'reversal')*bc, P.coral, 'left');
  ink(g, 'MiniMax-M4 · §2.4.1 · Eq 9 (pp. 9–10)', 1840, 852, 20, intro, P.gloss, 'right', 'source');
}

// ── 3.8 ─────────────────────────────────────────────────────────────────────
// Token-choice routing of near-identical patches herds them onto E2 and E5.
const HOT = [.18, 1, .2, .15, .95, .22, .12, .17];
export function hotspot(g:Stage, b:Clock) {
  const f = b.frame, intro = ramp(f, 0, 40);
  const vis = on(b, 'visual', 40);
  strip(g, intro, mix(1, .35, vis), b, f);
  ink(g, 'High Visual Similarity · 视觉词元高度同质', 940, 236, 22, on(b, 'alike')*off(b, 'strictly'), P.cyan, 'left');
  chip(g, [160, 270, 380, 72], P.cyan, 'Token-Choice Router · 词元选专家', on(b, 'router'), 21, .4);
  for (let i = 2; i < 10; i += 3) arrow(g, [TX(i)+30, 196], [mix(TX(i)+30, 350, .7), 262], on(b, 'router', 30), P.cyan, .7, 1.5);
  // Load bars climb; the two hot experts blow past capacity.
  const ld = on(b, 'tc', 60), hot = on(b, 'hot', 60);
  experts(g, intro, e => HOT[e] > .5 ? 1 : .6);
  g.line([890, CAP, 1710, CAP], P.white, 2, on(b, 'balance'), false, true);
  ink(g, 'Capacity · 容量', 1700, 430, 22, on(b, 'balance'), P.white, 'right');
  for (let e = 0; e < E; e++) {
    const big = HOT[e] > .5, h = big ? mix(60, 270, hot)*ld : 270*HOT[e]*ld;
    g.data([EX(e)-BW/2, BASE-h, BW, h], big ? P.coral : P.cyan, .86*intro*ld);
  }
  const herd = on(b, 'hot', 30);
  for (const e of [1, 4]) {
    arrow(g, [540, 306], [EX(e)-34, 352], herd, P.coral, .8, 2);
    for (let j = 0; j < 3; j++) packet(g, [[540, 306], [EX(e)-34, 352]], cycle(f, 70, j/3+e*.1), P.cyan, herd*off(b, 'switch', 40), 6);
  }
  ink(g, 'Severe Expert Hotspots · 严重专家热点', 1250, 289, 26, on(b, 'severe')*off(b, 'strictly', 30), P.coral);
  // Hotspot statistics leak back into the text-side bias state.
  const cr = on(b, 'corrupt', 40);
  chip(g, [160, 400, 380, 72], cr > .5 ? P.coral : P.gloss, 'Text Bias bₑ · 文本偏置状态', on(b, 'tc'), 22, mix(.3, .45, cr));
  arrow(g, [EX(1)-34, 400], [552, 436], cr, P.coral, 1, 2.5, true);
  ink(g, 'Corrupted · 被污染', 350, 506, 22, on(b, 'biases'), P.coral);
  // Sequence-wide expert choice would let token i compete with future tokens.
  const sw = on(b, 'seqwide', 40), leak = on(b, 'future', 30);
  ink(g, 'Sequence-Wide Expert Choice · 跨整序列专家选词元', 160, 554, 22, sw, P.white, 'left');
  for (let i = 0; i < 12; i++) {
    const x = 170+46*i, now = i === 4;
    g.data([x, 640, 34, 34], now ? P.gold : i > 4 ? P.axis : P.cyan, .85*sw*ramp(f, at(b, 'seqwide')+4*i, 20));
  }
  for (const t of [8, 10]) {
    const pts:XY[] = Array.from({length:25}, (_, k) => {
      const u = k/24, x0 = 170+46*4+17, x1 = 170+46*t+17;
      return [mix(x0, x1, u), 632-46*Math.sin(Math.PI*u)] as XY;
    });
    g.path(trace(pts, leak), P.coral, 2.5, leak, false, true);
  }
  cross(g, 170+46*7+17, 600, 14, P.coral, on(b, 'violate'), ramp(f, at(b, 'violate'), 24));
  ink(g, 'Causal Leakage · 因果泄漏', 440, 712, 24, on(b, 'causality'), P.coral);
  // The question.
  const q = on(b, 'strictly', 40);
  ink(g, '?', 1200, 250, 84, on(b, 'strictly', 40), P.gold, 'center', 'question');
  ink(g, 'Bound Visual Load + Zero Causal Leakage → ?', 1070, 712, 30, q, P.gold, 'left', 'question');
  ink(g, '无泄漏如何封顶负载？', 1070, 760, 26, on(b, 'guarantee'), P.gloss, 'left');
  ink(g, 'MiniMax-M4 · Fig 3 top-right (p. 10)', 1840, 852, 20, intro*(1-q), P.gloss, 'right', 'source');
}

// ── 3.9 ─────────────────────────────────────────────────────────────────────
// Inside block B₁ (8 tokens), every expert picks its own top-c_B tokens; capacity is identical.
const CB = 2, CX = 230, CY = 330, CC = 52;
function picks(e:number) {
  const ranked = Array.from({length:8}, (_, t) => t).sort((p, q) => hash(e+11, q)-hash(e+11, p));
  return ranked.slice(0, CB);
}
export function blockChoice(g:Stage, b:Clock) {
  const f = b.frame, intro = ramp(f, 0, 40);
  strip(g, intro, .35+.65*on(b, 'text'), b, f);
  // Lock each maximal contiguous visual run as a block.
  const lock = on(b, 'maximal', 40);
  g.rect([TX(2)-8, 142, TX(9)-TX(2)+76, 56], P.green, 3, lock, true);
  g.rect([TX(12)-8, 142, TX(15)-TX(12)+76, 56], P.green, 3, on(b, 'contig', 40), true);
  ink(g, 'Visual Block B₁', (TX(2)+TX(9)+60)/2, 228, 22, on(b, 'defines'), P.green);
  ink(g, 'Visual Block B₂', (TX(12)+TX(15)+60)/2, 228, 22, on(b, 'defines'), P.green);
  // Expert-choice board for B₁: rows = experts, columns = tokens.
  const bd = on(b, 'inside', 40), pk = on(b, 'picks', 40);
  ink(g, 'Experts Pick Tokens in B₁ · 块内专家选词元', CX, 290, 22, bd, P.white, 'left');
  for (let e = 0; e < E; e++) {
    ink(g, 'E' + (e+1), CX-28, CY+e*CC+CC/2, 20, bd, P.gloss, 'right', 'number');
    const chosen = picks(e);
    for (let t = 0; t < 8; t++) {
      const x = CX+t*CC, y = CY+e*CC, sel = chosen.includes(t);
      g.rect([x+3, y+3, CC-6, CC-6], P.axis, 1, bd*.7, true);
      if (sel) g.data([x+3, y+3, CC-6, CC-6], P.green, .88*pk*ramp(f, at(b, 'picks')+5*e, 20));
    }
  }
  g.rect([CX-4, CY-4, 8*CC+8, 8*CC+8], P.green, 2, lock*bd, true);
  // Eq 10.
  const eq = on(b, 'cb', 40);
  ink(g, 'c_B = min(⌈k·|B| / E⌉, |B|)', 1300, 279, 36, eq, P.gold, 'center', 'formula');
  ink(g, 'Eq 10 · Block-Wise Expert Choice · 块级专家选择', 1300, 333, 22, on(b, 'ceiling', 40), P.white);
  // Load bars: the 3.8 hotspots flatten onto the hard cap.
  const flat = ramp(f, at(b, 'capping'), 90);
  experts(g, intro);
  g.line([890, CAP, 1710, CAP], P.white, 2, intro*(1-flat), false, true);
  const capY = BASE-150;
  g.line([890, capY, 1710, capY], P.green, 2.5, flat, false, true);
  ink(g, 'Hard Cap c_B · 严格封顶', 1700, capY-30, 22, flat, P.green, 'right');
  for (let e = 0; e < E; e++) {
    const big = HOT[e] > .5, h0 = big ? 270 : 270*HOT[e], h = mix(h0, 150, flat);
    g.data([EX(e)-BW/2, BASE-h, BW, h], big ? P.coral : P.cyan, .86*intro*(1-flat));
    g.data([EX(e)-BW/2, BASE-h, BW, h], P.green, .86*intro*flat);
  }
  // Per-token renormalization, zero leakage, modality wall.
  ink(g, 'Per-Token Gate Renorm · 词元跨选中专家归一化', CX, 790, 22, on(b, 'normalize'), P.white, 'left');
  ink(g, 'Zero Cross-Block Leakage · 无跨块因果泄漏', CX, 834, 24, on(b, 'leakage'), P.green, 'left');
  const wall = on(b, 'text', 40);
  g.line([1120, 680, 1120, 800], P.gold, 3, wall, true, true);
  g.glass([1160, 685, 600, 108], P.gloss, .32*wall);
  ink(g, 'Text-Only Load Stats → bₑ & Aux Loss', 1460, 722, 22, wall, P.white);
  ink(g, '仅文本词元更新偏置与辅助损失', 1460, 763, 22, on(b, 'aux'), P.gloss);
  arrow(g, [900, 740], [1098, 740], on(b, 'vision', 30), P.cyan, .8, 2);
  cross(g, 1080, 740, 10, P.coral, on(b, 'perturbs'), ramp(f, at(b, 'perturbs'), 20));
  ink(g, 'Vision', 900, 712, 22, on(b, 'vision', 30), P.cyan, 'left');
  ink(g, 'MiniMax-M4 · Eq 10 & Fig 3 (p. 10)', 1840, 852, 20, intro, P.gloss, 'right', 'source');
}
