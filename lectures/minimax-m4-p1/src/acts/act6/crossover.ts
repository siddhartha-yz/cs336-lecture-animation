// 3rd & final warm .paper() literature slice (Scene 10): Fig 12 — INT8 Combine crossover & per-expert collapse.
import {
  P, at, check, clamp, ease, heroDot, ink, mix, off, on, surround, tex, trace, type Draw, type Stage,
  type XY,
} from './kit';

// Qualitative Fig 12 geometry: one local-expert workload unit scales both axes by local experts per GPU.
// The FFN compute roofline knee sits well past the INT8 Combine crossover.
const CROSSING = .38;
const KNEE = .72;
const ffnCurve = (u:number) => CROSSING+.07*(u-CROSSING)+.64*Math.max(0, u-KNEE);
const WIDTHS = [
  {ep:8, scale:1, color:P.purple},
  {ep:16, scale:.5, color:P.blue},
  {ep:32, scale:.25, color:P.orange},
] as const;

function drawPaperAxes(g:Stage, ox:number, oy:number, pw:number, ph:number, a:number) {
  if (a <= .002) return;
  for (let i = 1; i <= 4; i++) {
    const gy = oy-ph*(i/4);
    g.line([ox, gy, ox+pw, gy], P.axis, 1, .16*a);
  }
  g.line([ox, oy, ox+pw+12, oy], P.bg, 2.0, a, false, true);
  g.line([ox, oy, ox, oy-ph-12], P.bg, 2.0, a, false, true);
  g.path([[ox+pw+12, oy], [ox+pw+2, oy-5], [ox+pw+2, oy+5], [ox+pw+12, oy]], P.bg, 1.6, a);
  g.path([[ox, oy-ph-12], [ox-5, oy-ph-2], [ox+5, oy-ph-2], [ox, oy-ph-12]], P.bg, 1.6, a);
}

function drawFfnCurve(g:Stage, ox:number, oy:number, pw:number, ph:number, scale:number, color:string,
    t:number, a:number, crossA:number, r:number) {
  if (a <= .002 || t <= 0) return;
  const pt = (u:number, yVal:number):XY => [ox+pw*scale*u, oy-ph*scale*yVal];
  const pts:XY[] = Array.from({length:41}, (_, i) => {
    const u = i/40;
    return pt(u, ffnCurve(u));
  });
  g.path(trace(pts, t), color, 3.6, a, true);
  if (crossA > .002) {
    const [cx, cy] = pt(CROSSING, CROSSING);
    g.dot(cx, cy, r, color, a*crossA, true);
    g.dot(cx, cy, Math.max(2.4, r*.36), P.paper, a*crossA);
  }
}

export const crossover:Draw = (g, b) => {
  const f = b.frame;
  const a = clamp(f/18);

  // 3rd and final warm paper literature slice (#F2F1EC + 1px #C8C6BE).
  // Edges: x=[100..1820], y=[108..864] -> generous margins on all 4 sides & 84.9% height.
  g.paper([100, 108, 1720, 756], a);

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
  const sweet = ease((f-(at(b, 'sweet')+6))/28);
  const prior = off(b, 'sweet', 24);

  // Academic figure caption & inline legend inside generous top margin (y=156).
  ink(g, 'Fig 12: INT8 Combine Crossover & Per-Expert Normalization', 172, 156, 30,
    Math.max(a*.8, on(b, 'paper', 28)), P.bg, 'left', 'anchor', 700);

  // Clean inline print legend (right side, well inside x=1748).
  g.line([1120, 156, 1168, 156], P.bg, 3.2, a);
  ink(g, 'FFN', 1180, 156, 20, a, P.bg, 'left');
  g.line([1242, 156, 1292, 156], P.coral, 3.0, a, false, false, true);
  ink(g, 'INT8 Combine', 1304, 156, 20, a, P.coral, 'left');
  WIDTHS.forEach(({ep, color}, i) => {
    const sx = 1484+i*88;
    const swA = i === 2 ? Math.max(a*.25, ep32) : Math.max(a*.4, width);
    g.dot(sx, 156, 6.5, color, swA*a);
    ink(g, `EP${ep}`, sx+14, 156, 20, swA*a, P.bg, 'left');
  });

  // Panel geometry: PW=550, OX_A=190 (ends 740), OX_B=1090 (ends 1640 -> 180px margin to paper edge 1820!).
  const OY = 642, PW = 550, PH = 330;
  const OX_A = 190, OX_B = 1090;

  // ── Panel (a): Per-Layer Time vs Tokens / Rank ──
  const aLeft = Math.max(a*.35, left);
  ink(g, '(a) Per-Layer Time', OX_A, 224, 24, aLeft, P.bg, 'left', 'anchor', 700);
  drawPaperAxes(g, OX_A, OY, PW, PH, aLeft);
  ink(g, 'Time', OX_A+10, OY-PH-26, 20, aLeft, P.bg, 'left');
  ink(g, 'Tokens / Rank', OX_A+PW/2, OY+40, 20, aLeft, P.bg);

  if (combine > .002) {
    const combA:XY[] = [[OX_A, OY], [OX_A+PW, OY-PH]];
    g.path(trace(combA, combine), P.coral, 3.0, aLeft, true, true);
  }
  WIDTHS.forEach(({ep, scale, color}, j) => {
    const t = j === 2 ? ep32 : width;
    drawFfnCurve(g, OX_A, OY, PW, PH, scale, color, t, aLeft, crossOn, 7);
    if (t > .4) {
      if (ep === 32) {
        const lx = OX_A+PW*scale+12, ly = OY-PH*scale*ffnCurve(1)+4;
        ink(g, `EP${ep}`, lx, ly, 20, aLeft*t, color, 'left');
      } else {
        const lx = OX_A+PW*scale*.84, ly = OY-PH*scale*ffnCurve(.84)-18;
        ink(g, `EP${ep}`, lx, ly, 20, aLeft*t, color);
      }
    }
  });
  // Crisp dashed projection hairlines from EP16 crossover dot to Panel (a) axes.
  if (crossOn > .005 && width > .5) {
    const x16 = OX_A+PW*.5*CROSSING, y16 = OY-PH*.5*CROSSING;
    g.line([x16, OY, x16, y16], P.blue, 1.3, .55*crossOn*aLeft, false, false, true);
    g.line([OX_A, y16, x16, y16], P.blue, 1.3, .55*crossOn*aLeft, false, false, true);
  }
  if (crossOn > .005 && ep32 > .3) {
    const x8 = OX_A+PW*CROSSING, y8 = OY-PH*CROSSING;
    const x32 = OX_A+PW*.25*CROSSING, y32 = OY-PH*.25*CROSSING;
    g.line([x8-26, y8-20, x32-10, y32-34], P.bg, 2.0, crossOn*ep32, true);
    ink(g, 'Time Halves', OX_A+156, OY-256, 20, crossOn*ep32, P.bg, 'center', 'anchor', 700);
    ink(g, '耗时折半', OX_A+156, OY-228, 20, crossOn*ep32*.85, P.bg);
  }

  // ── Center Normalization Bridge (Panel a -> Panel b) ──
  if (norm > .002) {
    const bx0 = OX_A+PW+32, bx1 = OX_B-44;
    g.line([bx0, 476, bx1, 476], P.blue, 2.6, norm, true);
    ink(g, '÷ Local Experts', (bx0+bx1)/2, 442, 20, norm, P.blue);
    ink(g, '单专家归一化', (bx0+bx1)/2, 510, 20, norm, P.bg);
  }

  // ── Panel (b): Normalized Time / Local Expert vs Mean Tokens / Expert ──
  if (norm > .002) {
    ink(g, '(b) Normalized per Local Expert', OX_B, 224, 24, norm, P.bg, 'left', 'anchor', 700);
    drawPaperAxes(g, OX_B, OY, PW, PH, norm);
    ink(g, 'Time / Expert', OX_B+10, OY-PH-26, 20, norm, P.bg, 'left');
    ink(g, 'Mean Tokens / Expert', OX_B+PW/2+58, OY+40, 20, Math.max(norm*.5, tokens), P.bg, 'right');
    tex(g, 'n_{e}', OX_B+PW/2+76, OY+40, 22, {a:Math.max(norm*.5, tokens), color:P.bg, align:'left'});

    const xCross = OX_B+PW*CROSSING, yCross = OY-PH*CROSSING;
    const xKnee = OX_B+PW*KNEE, yKnee = OY-PH*ffnCurve(KNEE);
    if (roof > .002) {
      // Archival two-tone tint between Combine crossover and Compute Roofline knee.
      g.poly([[xCross, OY], [xCross, yCross], [xKnee, yKnee], [xKnee, OY]],
        {fill:P.orange, fill2:P.gold, a:roof*norm, fillAlpha:.15, line:P.orange, st:0});
      g.line([xKnee, OY, xKnee, OY-PH+6], P.bg, 2.0, roof*norm, false, false, true);
      // Generous right margin: anchored comfortably inside paper edge (x=1640 << 1820)!
      ink(g, 'Compute Roofline', xKnee, OY-PH-26, 20, roof*norm, P.bg, 'center', 'anchor', 700);
      ink(g, 'Combine Hits First', (xCross+xKnee)/2, OY-38, 20, roof*norm, P.coral);
    }

    // Invariant dashed INT8 Combine line.
    g.path([[OX_B, OY], [OX_B+PW, OY-PH]], P.coral, 3.0, norm*combine, true, true);

    // Three EP curves smoothly glide & collapse onto ONE identical curve!
    WIDTHS.forEach(({scale, color}, j) => {
      const s = mix(scale, 1, collapse);
      const r = mix(6.5, 12-j*2.5, collapse);
      drawFfnCurve(g, OX_B, OY, PW, PH, s, color, 1, norm, Math.max(crossOn*.6, same), r);
    });

    if (same > .002) {
      // Crisp dashed vertical AND horizontal projection hairlines from the collapsed crossover to both axes.
      g.line([xCross, OY, xCross, yCross], P.coral, 1.6, same*norm, false, false, true);
      g.line([OX_B, yCross, xCross, yCross], P.coral, 1.4, .65*same*norm, false, false, true);
      heroDot(g, xCross, yCross, 9.5, P.coral, same*norm, {core:P.paper, glow:5.5});
      surround(g, [xCross-18, yCross-18, 36, 36], P.gold, same*norm, {st:1.5});
      ink(g, 'Identical Limit', xCross+12, yCross-124, 22, same*norm, P.coral, 'center', 'anchor', 700);
      ink(g, '三线合一', xCross+12, yCross-96, 20, same*norm*.9, P.coral);
      g.line([xCross, yCross-22, xCross, yCross-78], P.coral, 1.5, same*norm, false, false, true);
    }
  }

  // ── Bottom Diagnosis -> Crisp EP16 Sweet Spot Takeaway ──
  const BY = 746;
  if (prior > .005) {
    if (zero > .002) ink(g, 'EP32: 0 Extra Tokens / Expert', 420, BY, 22, zero*prior, P.bg);
    if (half > .002) ink(g, '½ Crossover Time', 970, BY, 22, half*prior, P.coral);
    if (smaller > .002) ink(g, 'Attention Micro-Batch Drops', 1480, BY, 22, smaller*prior, P.coral);
  }
  if (sweet > .002) {
    surround(g, [440, BY-26, 1040, 52], P.blue, sweet, {st:1.8, main:true});
    check(g, 492, BY, 18, P.green, sweet);
    ink(g, 'EP16 Sweet Spot: 兼顾低延迟与注意力高效饱和区', 974, BY, 26, sweet, P.bg, 'center', 'anchor', 700);
  }

  // Quiet academic print source footnote well inside bottom-right margin.
  ink(g, 'MiniMax-M4 §3.3.3 (Fig 12 & Eq 19–20)', 1748, 836, 18, a, P.bg, 'right', 'source');
};
