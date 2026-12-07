// 3rd & final warm .paper() literature slice (Scene 10): Fig 12 — INT8 Combine crossover & per-expert collapse.
import {PAPER_INK} from '../../paper-texture';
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
  {ep:8, scale:1, color:PAPER_INK.iris},
  {ep:16, scale:.5, color:PAPER_INK.prussian},
  {ep:32, scale:.25, color:PAPER_INK.ochre},
] as const;

function drawPaperAxes(g:Stage, ox:number, oy:number, pw:number, ph:number, a:number) {
  if (a <= .002) return;
  for (let i = 1; i <= 4; i++) {
    const gy = oy-ph*(i/4);
    g.line([ox, gy, ox+pw, gy], PAPER_INK.faintRule, 1, .28*a);
  }
  g.line([ox, oy, ox+pw+12, oy], PAPER_INK.carbon, 2.0, a, false, true);
  g.line([ox, oy, ox, oy-ph-12], PAPER_INK.carbon, 2.0, a, false, true);
  g.path([[ox+pw+12, oy], [ox+pw+2, oy-5], [ox+pw+2, oy+5], [ox+pw+12, oy]], PAPER_INK.carbon, 1.6, a);
  g.path([[ox, oy-ph-12], [ox-5, oy-ph-2], [ox+5, oy-ph-2], [ox, oy-ph-12]], PAPER_INK.carbon, 1.6, a);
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

  // 3rd and final archival 300gsm warm cotton-paper literature slice.
  // Edges: x=[100..1820], y=[108..864] -> generous margins on all 4 sides & 84.9% height.
  g.paper([100, 108, 1720, 756], a, 610);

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

  // Academic figure caption, inline legend, and archival booktabs top rule.
  ink(g, 'Fig 12: INT8 Combine Crossover & Per-Expert Normalization', 164, 152, 28,
    Math.max(a*.8, on(b, 'paper', 28)), PAPER_INK.carbon, 'left', 'anchor', 700);
  g.booktabsRule(160, 1760, 184, PAPER_INK.faintRule, {a, t:clamp(f/26), double:true, seed:6101});

  // Clean inline print legend (right side, well inside x=1760).
  g.line([1120, 152, 1168, 152], PAPER_INK.carbon, 3.2, a);
  ink(g, 'FFN', 1180, 152, 20, a, PAPER_INK.carbon, 'left');
  g.line([1242, 152, 1292, 152], PAPER_INK.vermilion, 3.0, a, false, false, true);
  ink(g, 'INT8 Combine', 1304, 152, 20, a, PAPER_INK.vermilion, 'left');
  WIDTHS.forEach(({ep, color}, i) => {
    const sx = 1488+i*88;
    const swA = i === 2 ? Math.max(a*.25, ep32) : Math.max(a*.4, width);
    g.dot(sx, 152, 6.5, color, swA*a);
    ink(g, `EP${ep}`, sx+14, 152, 20, swA*a, PAPER_INK.carbon, 'left');
  });

  // Panel geometry: PW=550, OX_A=190 (ends 740), OX_B=1090 (ends 1640 -> 180px margin to paper edge 1820!).
  const OY = 642, PW = 550, PH = 330;
  const OX_A = 190, OX_B = 1090;

  // ── Panel (a): Per-Layer Time vs Tokens / Rank ──
  const aLeft = Math.max(a*.35, left);
  ink(g, '(a) Per-Layer Time', OX_A, 226, 24, aLeft, PAPER_INK.carbon, 'left', 'anchor', 700);
  drawPaperAxes(g, OX_A, OY, PW, PH, aLeft);
  ink(g, 'Time', OX_A+10, OY-PH-26, 20, aLeft, PAPER_INK.sepia, 'left');
  ink(g, 'Tokens / Rank', OX_A+PW/2, OY+40, 20, aLeft, PAPER_INK.sepia);

  if (combine > .002) {
    const combA:XY[] = [[OX_A, OY], [OX_A+PW, OY-PH]];
    g.path(trace(combA, combine), PAPER_INK.vermilion, 3.0, aLeft, true, true);
  }
  WIDTHS.forEach(({ep, scale, color}, j) => {
    const t = j === 2 ? ep32 : width;
    drawFfnCurve(g, OX_A, OY, PW, PH, scale, color, t, aLeft, crossOn, 7);
    if (t > .4) {
      if (ep === 32) {
        const lx = OX_A+PW*scale+12, ly = OY-PH*scale*ffnCurve(1)+4;
        ink(g, `EP${ep}`, lx, ly, 20, aLeft*t, color, 'left', 'anchor', 700);
      } else {
        const lx = OX_A+PW*scale*.84, ly = OY-PH*scale*ffnCurve(.84)-18;
        ink(g, `EP${ep}`, lx, ly, 20, aLeft*t, color, 'center', 'anchor', 700);
      }
    }
  });
  // Crisp dashed projection hairlines from EP16 crossover dot to Panel (a) axes.
  if (crossOn > .005 && width > .5) {
    const x16 = OX_A+PW*.5*CROSSING, y16 = OY-PH*.5*CROSSING;
    g.line([x16, OY, x16, y16], PAPER_INK.prussian, 1.3, .55*crossOn*aLeft, false, false, true);
    g.line([OX_A, y16, x16, y16], PAPER_INK.prussian, 1.3, .55*crossOn*aLeft, false, false, true);
  }
  if (crossOn > .005 && ep32 > .3) {
    const x8 = OX_A+PW*CROSSING, y8 = OY-PH*CROSSING;
    const x32 = OX_A+PW*.25*CROSSING, y32 = OY-PH*.25*CROSSING;
    g.line([x8-26, y8-20, x32-10, y32-34], PAPER_INK.carbon, 2.0, crossOn*ep32, true);
    ink(g, 'Time Halves', OX_A+156, OY-244, 21, crossOn*ep32, PAPER_INK.carbon, 'center', 'anchor', 700);
  }

  // ── Center Normalization Bridge (Panel a -> Panel b) ──
  if (norm > .002) {
    const bx0 = OX_A+PW+32, bx1 = OX_B-44;
    g.line([bx0, 476, bx1, 476], PAPER_INK.prussian, 2.6, norm, true);
    ink(g, '÷ Local Experts', (bx0+bx1)/2, 444, 20, norm, PAPER_INK.prussian, 'center', 'anchor', 700);
  }

  // ── Panel (b): Normalized Time / Local Expert vs Mean Tokens / Expert ──
  if (norm > .002) {
    ink(g, '(b) Normalized per Local Expert', OX_B, 226, 24, norm, PAPER_INK.carbon, 'left', 'anchor', 700);
    drawPaperAxes(g, OX_B, OY, PW, PH, norm);
    ink(g, 'Time / Expert', OX_B+10, OY-PH-26, 20, norm, PAPER_INK.sepia, 'left');
    ink(g, 'Mean Tokens / Expert', OX_B+PW/2+58, OY+40, 20, Math.max(norm*.5, tokens), PAPER_INK.sepia, 'right');
    tex(g, 'n_{e}', OX_B+PW/2+76, OY+40, 22, {a:Math.max(norm*.5, tokens), color:PAPER_INK.carbon, align:'left'});

    const xCross = OX_B+PW*CROSSING, yCross = OY-PH*CROSSING;
    const xKnee = OX_B+PW*KNEE, yKnee = OY-PH*ffnCurve(KNEE);
    if (roof > .002) {
      // Archival watercolor tint between Combine crossover and Compute Roofline knee.
      g.poly([[xCross, OY], [xCross, yCross], [xKnee, yKnee], [xKnee, OY]],
        {fill:PAPER_INK.ochreWash, fill2:PAPER_INK.goldWash, a:roof*norm, fillAlpha:.18, line:PAPER_INK.ochre, st:0});
      g.line([xKnee, OY, xKnee, OY-PH+6], PAPER_INK.carbon, 2.0, roof*norm, false, false, true);
      // Generous right margin: anchored comfortably inside paper edge (x=1640 << 1820)!
      ink(g, 'Compute Roofline', xKnee, OY-PH-26, 20, roof*norm, PAPER_INK.carbon, 'center', 'anchor', 700);
      ink(g, 'Combine Hits First', (xCross+xKnee)/2, OY-38, 20, roof*norm, PAPER_INK.vermilion, 'center', 'anchor', 700);
    }

    // Invariant dashed INT8 Combine line.
    g.path([[OX_B, OY], [OX_B+PW, OY-PH]], PAPER_INK.vermilion, 3.0, norm*combine, true, true);

    // Three EP curves smoothly glide & collapse onto ONE identical curve!
    WIDTHS.forEach(({scale, color}, j) => {
      const s = mix(scale, 1, collapse);
      const r = mix(6.5, 12-j*2.5, collapse);
      drawFfnCurve(g, OX_B, OY, PW, PH, s, color, 1, norm, Math.max(crossOn*.6, same), r);
    });

    if (same > .002) {
      // Crisp dashed vertical AND horizontal projection hairlines from the collapsed crossover to both axes.
      g.line([xCross, OY, xCross, yCross], PAPER_INK.vermilion, 1.6, same*norm, false, false, true);
      g.line([OX_B, yCross, xCross, yCross], PAPER_INK.vermilion, 1.4, .65*same*norm, false, false, true);
      heroDot(g, xCross, yCross, 9.5, PAPER_INK.vermilion, same*norm, {core:P.paper, glow:0});
      surround(g, [xCross-18, yCross-18, 36, 36], PAPER_INK.ochre, same*norm, {st:1.5});
      g.watercolor([xCross-76, yCross-92, 176, 9], PAPER_INK.vermilionWash,
        {a:same*norm, t:same, style:'underline', seed:6103});
      ink(g, 'Identical Limit', xCross+12, yCross-106, 22, same*norm, PAPER_INK.vermilion, 'center', 'anchor', 700);
      g.line([xCross, yCross-22, xCross, yCross-78], PAPER_INK.vermilion, 1.5, same*norm, false, false, true);
    }
  }

  // ── Bottom Diagnosis -> Archival Watercolor EP16 Sweet Spot Takeaway ──
  const BY = 744;
  if (prior > .005) {
    if (zero > .002) ink(g, 'EP32: 0 Extra Tokens / Expert', 420, BY, 22, zero*prior, PAPER_INK.carbon);
    if (half > .002) ink(g, '½ Crossover Time', 970, BY, 22, half*prior, PAPER_INK.vermilion);
    if (smaller > .002) ink(g, 'Attention Micro-Batch Drops', 1480, BY, 22, smaller*prior, PAPER_INK.vermilion);
  }
  if (sweet > .002) {
    g.watercolor([590, BY-27, 740, 54], PAPER_INK.prussianWash, {a:sweet, t:sweet, style:'wash', seed:6104});
    g.watercolor([590, BY-27, 9, 54], PAPER_INK.prussian, {a:sweet, t:sweet, style:'bar', seed:6105});
    check(g, 646, BY, 17, PAPER_INK.emerald, sweet);
    ink(g, 'EP16 Sweet Spot: Low Latency + Full Attention', 674, BY, 25, sweet, PAPER_INK.carbon, 'left', 'anchor', 700);
  }

  // Subtle archival booktabs footer rule & quiet academic source footnote.
  g.booktabsRule(160, 1760, 804, PAPER_INK.faintRule, {a:a*.85, t:clamp(f/30), double:false, seed:6106});
  ink(g, 'MiniMax-M4 §3.3.3 (Fig 12 & Eq 19–20)', 1756, 834, 18, a, PAPER_INK.sepia, 'right', 'source');
};
