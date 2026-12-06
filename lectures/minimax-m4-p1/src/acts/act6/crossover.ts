// Act 6.10 (3rd & final paper slice): Fig 12 — INT8 Combine crossover & per-expert collapse locking EP16 sweet spot.
import {
  P, check, clamp, ink, mix, off, on, tex, trace, type Draw, type Stage, type XY,
} from './kit';

// Qualitative Fig 12 geometry: one local-expert workload unit scales both axes
// by the number of resident experts. The FFN compute knee sits well past the Combine crossing.
const CROSSING = .38;
const KNEE = .72;
const ffnCurve = (u:number) => CROSSING+.07*(u-CROSSING)+.64*Math.max(0, u-KNEE);
const WIDTHS = [
  {ep:8, scale:1, color:P.purple},
  {ep:16, scale:.5, color:P.blue},
  {ep:32, scale:.25, color:P.orange},
] as const;

function drawPanelAxes(g:Stage, ox:number, oy:number, pw:number, ph:number, a:number) {
  if (a <= 0) return;
  for (let i = 1; i <= 4; i++) {
    const gy = oy-ph*(i/4);
    g.line([ox, gy, ox+pw, gy], P.axis, 1, .24*a);
  }
  g.line([ox, oy, ox+pw+14, oy], P.bg, 2.2, a, false, true);
  g.line([ox, oy, ox, oy-ph-14], P.bg, 2.2, a, false, true);
  g.path([[ox+pw+14, oy], [ox+pw+2, oy-6], [ox+pw+2, oy+6], [ox+pw+14, oy]], P.bg, 1.8, a);
  g.path([[ox, oy-ph-14], [ox-6, oy-ph-2], [ox+6, oy-ph-2], [ox, oy-ph-14]], P.bg, 1.8, a);
}

function drawFfnCurve(g:Stage, ox:number, oy:number, pw:number, ph:number, scale:number, color:string,
    t:number, a:number, crossA:number, r:number) {
  if (a <= 0 || t <= 0) return;
  const pt = (u:number, yVal:number):XY => [ox+pw*scale*u, oy-ph*scale*yVal];
  const pts:XY[] = Array.from({length:41}, (_, i) => {
    const u = i/40;
    return pt(u, ffnCurve(u));
  });
  g.path(trace(pts, t), color, 3.8, a, true);
  if (crossA > 0) {
    const [cx, cy] = pt(CROSSING, CROSSING);
    g.dot(cx, cy, r, color, a*crossA, true);
    g.dot(cx, cy, Math.max(2.5, r*.38), P.paper, a*crossA);
  }
}

export const crossover:Draw = (g, b) => {
  const f = b.frame;
  const a = clamp(f/18);

  // 3rd and final warm paper literature slice (#F2F1EC + PAPER_EDGE).
  g.paper([110, 108, 1700, 762], a);

  const left = on(b, 'a', 36);
  const width = on(b, 'width', 68);
  const ep32 = on(b, 'ep32', 56);
  const crossOn = on(b, 'cross', 38);
  const combine = on(b, 'combine', 68);
  const norm = on(b, 'norm', 64);
  const tokens = on(b, 'tokens', 36);
  const collapse = on(b, 'collapse', 88);
  const same = on(b, 'same', 40);
  const roof = on(b, 'roof', 42);
  const zero = on(b, 'zero', 34);
  const half = on(b, 'half', 34);
  const smaller = on(b, 'smaller', 34);
  const sweet = on(b, 'sweet', 32);
  const prior = off(b, 'sweet', 24);

  // Header + clean dark-ink legend on paper.
  ink(g, 'Fig 12 · INT8 Combine 通信交叉点与单专家归一化坍缩', 158, 162, 34, Math.max(a*.8, on(b, 'paper', 28)), P.bg, 'left', 'anchor', 700);

  // Legend row (top-right).
  g.line([1120, 162, 1172, 162], P.bg, 3.5, a);
  ink(g, 'FFN', 1186, 162, 22, a, P.bg, 'left');
  g.line([1262, 162, 1318, 162], P.coral, 3.2, a, false, false, true);
  ink(g, 'INT8 Combine', 1332, 162, 22, a, P.coral, 'left');

  // EP width colour swatches.
  WIDTHS.forEach(({ep, color}, i) => {
    const sx = 1528+i*86;
    const swA = i === 2 ? Math.max(a*.25, ep32) : Math.max(a*.4, width);
    g.dot(sx, 162, 7, color, swA*a);
    ink(g, `EP${ep}`, sx+16, 162, 22, swA*a, P.bg, 'left');
  });

  // Panel geometry.
  const OY = 656, PW = 610, PH = 340;
  const OX_A = 190, OX_B = 1100;

  // ── Panel (a): Per-Layer Time vs Tokens / Rank ──
  const aLeft = Math.max(a*.35, left);
  ink(g, '(a) Per-Layer Time · 每层耗时', OX_A, 222, 26, aLeft, P.bg, 'left', 'anchor', 700);
  drawPanelAxes(g, OX_A, OY, PW, PH, aLeft);
  ink(g, 'Time · 耗时', OX_A+10, OY-PH-28, 20, aLeft, P.bg, 'left');
  ink(g, 'Tokens / Rank · 每卡词元数', OX_A+PW/2, OY+40, 22, aLeft, P.bg);

  // INT8 Combine linear communication line (same slope in both panels!).
  if (combine > 0) {
    const combA:XY[] = [[OX_A, OY], [OX_A+PW, OY-PH]];
    g.path(trace(combA, combine), P.coral, 3.2, aLeft, true, true);
  }
  WIDTHS.forEach(({ep, scale, color}, j) => {
    const t = j === 2 ? ep32 : width;
    drawFfnCurve(g, OX_A, OY, PW, PH, scale, color, t, aLeft, crossOn, 7.5);
    if (t > .4) {
      const lx = OX_A+PW*scale*.84, ly = OY-PH*scale*ffnCurve(.84)-18;
      ink(g, `EP${ep}`, lx, ly, 20, aLeft*t, color);
    }
  });
  // Arrow showing crossover moving down-left as EP widens.
  if (crossOn > 0 && ep32 > .3) {
    const x8 = OX_A+PW*CROSSING, y8 = OY-PH*CROSSING;
    const x32 = OX_A+PW*.25*CROSSING, y32 = OY-PH*.25*CROSSING;
    g.line([x8-28, y8-22, x32-12, y32-38], P.bg, 2.2, crossOn*ep32, true);
    ink(g, 'Time Halves · 耗时折半', OX_A+160, OY-248, 20, crossOn*ep32, P.bg);
  }

  // ── Center Normalization Bridge (Panel a -> Panel b) ──
  if (norm > 0) {
    const bx0 = OX_A+PW+30, bx1 = OX_B-42;
    g.line([bx0, 480, bx1, 480], P.blue, 2.8, norm, true);
    ink(g, '÷ Local Experts', (bx0+bx1)/2, 446, 20, norm, P.blue);
    ink(g, '单专家归一化', (bx0+bx1)/2, 514, 20, norm, P.bg);
  }

  // ── Panel (b): Normalized Time / Local Expert vs Mean Tokens / Expert ──
  if (norm > 0) {
    ink(g, '(b) Normalized per Local Expert · 单专家归一化', OX_B, 222, 26, norm, P.bg, 'left', 'anchor', 700);
    drawPanelAxes(g, OX_B, OY, PW, PH, norm);
    ink(g, 'Time / Expert · 单专家耗时', OX_B+10, OY-PH-28, 20, norm, P.bg, 'left');
    ink(g, 'Mean Tokens / Expert', OX_B+PW/2+68, OY+40, 22, Math.max(norm*.5, tokens), P.bg, 'right');
    tex(g, 'n_{e}', OX_B+PW/2+94, OY+40, 24, {a:Math.max(norm*.5, tokens), color:P.bg, align:'left'});

    // Shaded gap between Combine crossover and Compute Roofline knee!
    const xCross = OX_B+PW*CROSSING, yCross = OY-PH*CROSSING;
    const xKnee = OX_B+PW*KNEE, yKnee = OY-PH*ffnCurve(KNEE);
    if (roof > 0) {
      g.poly([[xCross, OY], [xCross, yCross], [xKnee, yKnee], [xKnee, OY]],
        {fill:P.orange, a:.16*roof*norm, line:P.orange, st:0});
      g.line([xKnee, OY, xKnee, OY-PH+8], P.bg, 2, roof*norm, false, false, true);
      ink(g, 'Compute Roofline · 算力屋顶', OX_B+PW+30, OY-PH-28, 20, roof*norm, P.bg, 'right');
      ink(g, 'Combine Hits First', (xCross+xKnee)/2, OY-42, 20, roof*norm, P.coral);
    }

    // Dashed INT8 Combine line (invariant slope!).
    g.path([[OX_B, OY], [OX_B+PW, OY-PH]], P.coral, 3.2, norm*combine, true, true);

    // Three curves smoothly glide and collapse into ONE curve!
    WIDTHS.forEach(({scale, color}, j) => {
      const s = mix(scale, 1, collapse);
      const r = mix(7, 13-j*3, collapse);
      drawFfnCurve(g, OX_B, OY, PW, PH, s, color, 1, norm, Math.max(crossOn*.6, same), r);
    });

    if (same > 0) {
      g.dot(xCross, yCross, 15, P.gold, same*.38*norm, false);
      g.line([xCross, OY, xCross, yCross], P.coral, 1.8, same*norm, false, false, true);
      ink(g, 'Identical Limit · 三线合一上限', xCross+12, yCross-116, 22, same*norm, P.coral, 'center', 'anchor', 700);
      g.line([xCross, yCross-18, xCross, yCross-92], P.coral, 1.8, same*norm, false, false, true);
    }
  }

  // ── Bottom Diagnosis -> EP16 Sweet Spot Banner ──
  const BY = 744;
  if (prior > .005) {
    if (zero > 0) ink(g, 'EP32: 0 Extra Tokens / Expert · 不增单专家批次', 420, BY, 23, zero*prior, P.bg);
    if (half > 0) ink(g, '½ Crossover Time · 交叉时间折半', 970, BY, 23, half*prior, P.coral);
    if (smaller > 0) ink(g, 'Attention Micro-Batch Drops · 注意力跌出饱和区', 1480, BY, 23, smaller*prior, P.coral);
  }
  if (sweet > 0) {
    g.rect([430, BY-28, 1060, 56], P.blue, 2.5, sweet, true);
    check(g, 480, BY, 20, P.green, sweet);
    ink(g, 'EP16 Sweet Spot · 兼顾低延迟与注意力高效饱和区', 972, BY, 28, sweet, P.bg, 'center', 'anchor', 700);
  }

  // Source footnote (18px, role='source').
  ink(g, 'MiniMax-M4 §3.3.3 · Fig 12 & Eq 19–20', 1770, 844, 18, a, P.bg, 'right', 'source');
};
