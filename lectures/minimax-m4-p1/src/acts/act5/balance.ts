// Act 5.4–5.5 · Refined 3B1B Cinema Implementation:
// s04: Fig 8 Three-Tier Cascaded ViT Load Balancing (DP metadata -> Image LPT -> Adaptive Token ViT-CP)
// s05: Fig 9 MagiSparse Padding-Free CP & Dual-Branch Forward/Backward Communication Overlap
import {
  Clock, Stage, P, G, at, bezPts, braceH, cell, cite, clamp, col, dimTo, gradBlock,
  hGrid, ink, mix, on, rail, streamDots, surround, swapIn, swapOut, tex, vCost, vRatio, type GradPair,
} from './kit';

// ── s04 · vit_three_tier_load_balance_fig8 ───────────────────────────────────
export function balance(g:Stage, b:Clock) {
  const intro = b.intro(.5);
  const hugeA = on(b, 'huge', 30);
  const stallA = on(b, 'stall', 28);
  const casA = on(b, 'cascade', 32);
  const dpA = on(b, 'dp', 30);
  const assA = on(b, 'assign', 34);
  const rotOut = swapOut(b, 'rotate', 20, 10);
  const rotIn = swapIn(b, 'rotate', 24);
  const imgA = on(b, 'images', 32);
  const lptA = on(b, 'lpt', 34);
  const quadA = on(b, 'quadratic', 36);
  const tokA = on(b, 'token', 32);
  const cpOut = swapOut(b, 'cp', 18, 10);
  const cpIn = swapIn(b, 'cp', 22);
  const cpA = on(b, 'cp', 32);
  const maxA = on(b, 'max', 30);
  const thrA = on(b, 'threshold', 32);
  const staA = on(b, 'static', 28);

  cite(g, 'Fig 8', casA);

  // Floating top formulas directly on pure black (NO header bar, NO cards)
  if (quadA > .01) {
    tex(g, `\\text{Cost}(p) \\approx ${vCost}`, 560, 86, 34, {a:quadA, write:on(b, 'quadratic', 44)});
  }
  if (maxA > .01) {
    tex(g, `${vRatio}\\;\\Longrightarrow\\;${col(P.green, '\\text{ViT-CP} = 2')}`, 1320, 86, 34,
      {a:maxA, write:on(b, 'max', 44)});
  }

  // Spotlight envelopes across the 3 cascaded tiers (1.0 active vs 0.24 dimmed context)
  const f1 = Math.max(1-imgA*.76, staA*.42);
  const f2 = Math.max(imgA*(1-tokA*.76), staA*.48);
  const f3 = tokA;

  // Shared chart vertical geometry (baseline Y_BASE = 720, mean line Y_MEAN = 515)
  const Y_TOP = 240, Y_BASE = 720, Y_MEAN = 515, Y_THRESH = 412; // 1.5x mean = 308px above base -> y=412
  const COLW = 74, COL_STEP = 92;

  // Ultra-quiet horizontal reference hairlines cleanly away from bar labels & split text
  hGrid(g, 170, 1750, [295, 625], intro*.55);

  // Dashed gold Mean reference hairline across the entire stage
  g.line([170, Y_MEAN, 1750, Y_MEAN], P.gold, 1.4, intro*.72, false, true, true);
  ink(g, 'Mean', 156, Y_MEAN, 20, intro*.85, P.gold, 'right');

  // 1.5x Mean activation threshold hairline (lights up on max/threshold)
  if (maxA > .01) {
    g.line([170, Y_THRESH, 1750, Y_THRESH], P.coral, 1.5, maxA*.82, false, false, true);
    ink(g, '1.5×', 156, Y_THRESH, 20, maxA*.95, P.coral, 'right', 'number');
  }

  // Helper to paint one 4-rank stacked luminous gradient histogram directly on pure black
  type Seg = {h:number; fill:GradPair; label:string; fg:string};
  const drawChart = (x0:number, title:string, sub:string, accent:string, cols:Seg[][], a:number) => {
    if (a <= .004) return;
    const w = 3*COL_STEP + COLW;
    g.line([x0-10, Y_BASE, x0+w+10, Y_BASE], P.white, 1.5, a*.9, false, true);
    g.line([x0-10, Y_TOP, x0-10, Y_BASE], P.white, 1.2, a*.55, false, true);
    ink(g, title, x0+w/2, 180, 26, a, accent, 'center', 'anchor', 700);
    if (sub) ink(g, sub, x0+w/2, 212, 20, a*.82, P.gloss);

    cols.forEach((segs, r) => {
      const rx = x0 + r*COL_STEP;
      ink(g, `R${r}`, rx+COLW/2, Y_BASE+28, 21, a*.88, P.gloss, 'center', 'number');
      let curY = Y_BASE;
      for (const s of segs) {
        if (s.h <= 1) continue;
        curY -= s.h;
        gradBlock(g, [rx, curY, COLW, s.h], s.fill[0], s.fill[1], a, {dir:'y', fillAlpha:.92});
        if (s.label && s.h >= 34) {
          ink(g, s.label, rx+COLW/2, curY+s.h/2, 20, a, s.fg, 'center', 'anchor', 700);
        }
      }
    });
  };

  // ── Column 1 (x = 205..555): Skewed -> Tier 1: DP Sample Reassignment ───
  const a1 = intro*dimTo(f1, .24);
  const t1 = assA;
  const c1:Seg[][] = [
    [
      {h:308*Math.max(.35, hugeA), fill:G.coralOrange, label:'B', fg:P.bg},
      {h:mix(120, 0, t1)*Math.max(.35, hugeA), fill:G.blueCyan, label:'A', fg:P.bg},
    ],
    [
      {h:mix(48, 86, t1), fill:G.blueCyan, label:'C', fg:P.bg},
      {h:mix(0, 185, t1), fill:G.cyanGreen, label:'A', fg:P.bg},
    ],
    [
      {h:mix(56, 118, t1), fill:G.blueCyan, label:'D', fg:P.bg},
    ],
    [
      {h:mix(44, 108, t1), fill:G.blueCyan, label:'E', fg:P.bg},
    ],
  ];
  drawChart(205, 'Tier 1: DP Level', '', P.cyan, c1, a1);
  ink(g, 'Sample Reassign', 205+(3*COL_STEP+COLW)/2, 212, 20, a1*.84*rotOut, P.gloss);
  ink(g, 'Step Rotation', 205+(3*COL_STEP+COLW)/2, 212, 20, a1*.84*rotIn, P.gloss);

  // Stall annotation on R0 before cascade starts
  if (stallA > .01 && dpA < .95) {
    const sa = stallA*(1-dpA);
    surround(g, [200, Y_BASE-434, COLW+10, 440], P.coral, sa, 1.5);
    ink(g, 'Peer Stall', 205+COLW/2, Y_TOP-10, 20, sa, P.coral);
  }

  // ── Column 2 (x = 765..1115): Tier 2: Image-Level Min-Heap LPT ──────────
  const a2 = Math.max(casA*.26, imgA)*dimTo(f2, .24);
  const t2 = lptA;
  const c2:Seg[][] = [
    [
      {h:308, fill:G.coralOrange, label:'B', fg:P.bg},
    ],
    [
      {h:86, fill:G.blueCyan, label:'C', fg:P.bg},
      {h:mix(185, 86, t2), fill:G.cyanGreen, label:'A1', fg:P.bg},
    ],
    [
      {h:118, fill:G.blueCyan, label:'D', fg:P.bg},
      {h:mix(0, 56, t2), fill:G.blueCyan, label:'A2', fg:P.bg},
    ],
    [
      {h:108, fill:G.blueCyan, label:'E', fg:P.bg},
      {h:mix(0, 62, t2), fill:G.blueCyan, label:'A3', fg:P.bg},
    ],
  ];
  drawChart(765, 'Tier 2: Image LPT', 'Min-Heap Split', P.lightCyan, c2, a2);

  // Curved transfer arcs showing images A2, A3 migrating from R1 -> R2, R3
  if (t2 > .05) {
    const arcA = a2*t2;
    const xR1 = 765+COL_STEP+COLW/2;
    const xR2 = 765+2*COL_STEP+COLW/2;
    const xR3 = 765+3*COL_STEP+COLW/2;
    g.bezier([xR1, 485], [xR1+20, 425], [xR2-20, 425], [xR2, 535], P.lightCyan, {st:2, a:arcA, t:t2, arrow:true});
    g.bezier([xR1, 465], [xR1+45, 385], [xR3-45, 385], [xR3, 535], P.lightCyan, {st:2, a:arcA, t:t2, arrow:true});
  }

  // ── Column 3 (x = 1325..1675): Tier 3: Token-Level Virtual ViT-CP ───────
  const a3 = Math.max(casA*.24, tokA)*dimTo(f3, .24);
  const t3 = Math.max(cpA*.45, thrA);
  const splitH = mix(308, 154, t3);
  const movedH = mix(0, 154, t3);
  const c3:Seg[][] = [
    [
      {h:mix(0, 52, t3), fill:G.blueCyan, label:'', fg:P.bg},
      {h:splitH, fill:G.coralOrange, label:'', fg:P.bg},
    ],
    [
      {h:86, fill:G.blueCyan, label:'C', fg:P.bg},
      {h:119, fill:G.cyanGreen, label:'A1', fg:P.bg},
    ],
    [
      {h:118, fill:G.blueCyan, label:'D', fg:P.bg},
      {h:87, fill:G.blueCyan, label:'A2', fg:P.bg},
    ],
    [
      {h:mix(108, 51, t3), fill:G.blueCyan, label:'', fg:P.bg},
      {h:movedH, fill:G.blueGreen, label:'B2', fg:P.bg},
    ],
  ];
  drawChart(1325, 'Tier 3: Token ViT-CP', 'On-Demand Split', P.green, c3, a3);
  const b1Y = Y_BASE - mix(0, 52, t3) - splitH/2;
  // Strictly separated B -> B1 swap (zero overlap!)
  ink(g, 'B', 1325+COLW/2, b1Y, 20, a3*cpOut, P.bg, 'center', 'anchor', 700);
  ink(g, 'B1', 1325+COLW/2, b1Y, 20, a3*cpIn, P.bg, 'center', 'anchor', 700);

  // Crisp gold transfer arc from B1 (R0) -> B2 (R3) with restrained focal pulse dot
  if (t3 > .05) {
    const x0 = 1325 + COLW/2;
    const x3 = 1325 + 3*COL_STEP + COLW/2;
    g.bezier([x0, Y_BASE-210], [x0+70, 355], [x3-70, 355], [x3, Y_BASE-185], P.gold, {st:2.2, a:a3*t3, t:t3, arrow:true});
    const splitPath = bezPts([x0, Y_BASE-210], [x0+70, 355], [x3-70, 355], [x3, Y_BASE-185], 24);
    streamDots(g, b.frame, at(b, 'cp'), splitPath, 70, 1, P.gold, a3*t3, 5.5, 5.5);
    ink(g, 'Token Split (ViT-CP = 2)', (x0+x3)/2, 332, 20, a3*t3, P.gold);
    // 1.5px gold SurroundingRectangle spotlighting the flattened Tier 3 group once balanced
    if (thrA > .05) {
      surround(g, [1320, Y_MEAN-6, 3*COL_STEP+COLW+10, Y_BASE-Y_MEAN+12], P.gold, a3*thrA*.9, 1.5);
    }
  }

  // Quiet bottom brace under Tier 3 noting zero static CP overhead for balanced groups
  if (staA > .01) {
    braceH(g, 1325, 1325+3*COL_STEP+COLW, Y_BASE+46, 1, P.green, staA*.9);
    ink(g, '0 Static CP Cost', 1325+(3*COL_STEP+COLW)/2, Y_BASE+90, 21, staA, P.green);
  }

  // Clean horizontal progression arrows connecting Tier 1 -> Tier 2 -> Tier 3
  if (imgA > .05) g.line([595, 490, 720, 490], P.gloss, 2, imgA*.65, true);
  if (tokA > .05) g.line([1155, 490, 1280, 490], P.gloss, 2, tokA*.65, true);
}

// ── s05 · magisparse_cp_dual_branch_overlap_fig9 ─────────────────────────────
export function branchOverlap(g:Stage, b:Clock) {
  const f = b.frame;
  const intro = b.intro(.5);
  const magiA = on(b, 'magi', 30);
  const idxA = on(b, 'index', 28);
  const sprA = on(b, 'sparse', 28);
  const klA = on(b, 'kl', 28);
  const balA = on(b, 'balanced', 32);
  const zeroA = on(b, 'zero', 28);
  const topoA = on(b, 'topology', 28);
  const p1Out = swapOut(b, 'fig', 24, 12);
  const figA = swapIn(b, 'fig', 32);
  const fwdA = on(b, 'forward', 30);
  const ikA = on(b, 'ik', 30);
  const mainA = on(b, 'main', 28);
  const kvA = on(b, 'kv', 30);
  const scA = on(b, 'score', 28);
  const bwdA = on(b, 'backward', 32);
  const hisA = on(b, 'history', 28);
  const dkA = on(b, 'dk', 28);
  const dkvA = on(b, 'dkv', 28);
  const ovlA = on(b, 'overlap', 30);

  cite(g, 'Fig 9', figA);

  // Top centered floating concept equation directly on pure black
  const topTex = `\\text{MagiSparse CP}\\;:\\;${col(P.cyan, '\\text{Main Branch}')}\\;\\parallel\\;${col(P.purple, '\\text{Index Branch}')}`;
  tex(g, topTex, 960, 82, 38, {a:Math.max(intro*.82, magiA), write:on(b, 'context', 44)});

  // ── Phase 1 (0 .. fig-12): Padding-Free 1M-Token CP Partition ───────────
  const p1A = intro*p1Out;
  if (p1A > .005) {
    const SX = 210, SY = 320, SH = 78;
    const segs = [92, 118, 84, 81, 108, 76, 114, 77, 98, 92, 95, 90, 122, 74, 88, 91];
    const paletteSeq = [P.cyan, P.blue, P.green, P.lightCyan];
    const gradSeq:GradPair[] = [G.blueCyan, G.cyanGreen, G.blueGreen, G.blueCyan];
    let cx = SX;
    segs.forEach((w, i) => {
      const rankIdx = Math.floor(i/4);
      const sa = p1A*clamp((f - i*4)/24);
      const [c1, c2] = gradSeq[rankIdx];
      gradBlock(g, [cx, SY, w-2, SH], c1, c2, sa, {fillAlpha:.92});
      cx += w;
    });
    for (let r = 0; r < 4; r++) {
      const rx0 = SX + r*375, rx1 = rx0 + 373;
      braceH(g, rx0+4, rx1-4, SY+SH+10, 1, paletteSeq[r], p1A*Math.max(.35, balA));
      ink(g, `CP Rank ${r}`, (rx0+rx1)/2, SY+SH+50, 21, p1A*Math.max(.35, balA), paletteSeq[r]);
    }
    if (zeroA > .01) {
      ink(g, '0-Padding Balance', 960, SY-36, 26, p1A*zeroA, P.green);
    }

    const stages:readonly [string, string, number, number][] = [
      ['Indexer', P.purple, idxA, 480],
      ['Sparse Attn', P.cyan, sprA, 960],
      ['KL Divergence', P.gold, klA, 1440],
    ];
    for (const [label, cFill, sa, cxPos] of stages) {
      if (sa <= .01) continue;
      cell(g, [cxPos-155, 540, 310, 64], p1A*sa, {line:cFill, st:1.5});
      ink(g, label, cxPos, 572, 24, p1A*sa, cFill);
    }
    if (sprA > .05) g.line([642, 572, 795, 572], P.gloss, 1.8, p1A*sprA, true);
    if (klA > .05) g.line([1122, 572, 1275, 572], P.gloss, 1.8, p1A*klA, true);
    if (topoA > .01) {
      ink(g, 'Topology-Aware Comm', 960, 675, 24, p1A*topoA, P.lightCyan);
    }
  }

  // ── Phase 2 (fig@1008 .. end): Fig 9 Forward & Backward Dual-Branch Overlap ─
  if (figA > .005) {
    const X0 = 300, X1 = 1720;
    const BH = 68;
    const aFwd = figA*dimTo(1 - bwdA*.62, .38);
    const aBwd = Math.max(figA*.24, bwdA)*dimTo(bwdA, .26);

    // ── UPPER SECTION: Forward Dual-Branch Overlap (y = 205..425) ──────────
    const YFC = 215, YFT = 315;
    ink(g, 'Forward', 155, (YFC+YFT+BH)/2, 27, aFwd, P.white, 'right', 'anchor', 700);
    ink(g, 'Compute', X0-20, YFC+BH/2, 20, aFwd*.85, P.gloss, 'right');
    ink(g, 'Transfer', X0-20, YFT+BH/2, 20, aFwd*.85, P.gloss, 'right');
    g.line([X0, YFC+BH+8, X1, YFC+BH+8], P.axis, 1, aFwd*.32, false, true);
    g.line([X0, YFT+BH+8, X1, YFT+BH+8], P.axis, 1, aFwd*.32, false, true);

    const w1 = 440, x1 = X0;
    const p1F = Math.max(fwdA*.6, mainA, ikA);
    gradBlock(g, [x1, YFC, w1, BH], P.blue, P.lightCyan, aFwd*Math.max(.45, p1F), {fillAlpha:.92});
    ink(g, 'Main Q/K/V Proj', x1+w1/2, YFC+BH/2, 22, aFwd*Math.max(.45, p1F), P.bg, 'center', 'anchor', 700);
    if (ikA > .01) {
      gradBlock(g, [x1, YFT, w1, BH], P.purple, P.magenta, aFwd*ikA, {fillAlpha:.90});
      ink(g, 'Index K Exchange', x1+w1/2, YFT+BH/2, 22, aFwd*ikA, P.bg, 'center', 'anchor', 700);
      g.line([x1, YFC+BH, x1, YFT], P.gold, 1.4, aFwd*ikA*.75, false, false, true);
      g.line([x1+w1, YFC+BH, x1+w1, YFT], P.gold, 1.4, aFwd*ikA*.75, false, false, true);
    }

    const w2 = 450, x2 = x1 + w1 + 16;
    const p2F = Math.max(fwdA*.5, kvA, scA);
    gradBlock(g, [x2, YFC, w2, BH], P.purple, P.magenta, aFwd*Math.max(.45, p2F), {fillAlpha:.92});
    ink(g, 'Index Scoring + TopK', x2+w2/2, YFC+BH/2, 22, aFwd*Math.max(.45, p2F), P.bg, 'center', 'anchor', 700);
    if (kvA > .01) {
      gradBlock(g, [x2, YFT, w2, BH], P.blue, P.lightCyan, aFwd*kvA, {fillAlpha:.92});
      ink(g, 'Main KV Exchange', x2+w2/2, YFT+BH/2, 22, aFwd*kvA, P.bg, 'center', 'anchor', 700);
      g.line([x2, YFC+BH, x2, YFT], P.gold, 1.4, aFwd*kvA*.75, false, false, true);
      g.line([x2+w2, YFC+BH, x2+w2, YFT], P.gold, 1.4, aFwd*kvA*.75, false, false, true);
    }

    const w3 = X1 - (x2 + w2 + 16), x3 = x2 + w2 + 16;
    gradBlock(g, [x3, YFC, w3, BH], P.cyan, P.green, aFwd*Math.max(.45, scA), {fillAlpha:.92});
    ink(g, 'Main Sparse Attn + KL', x3+w3/2, YFC+BH/2, 22, aFwd*Math.max(.45, scA), P.bg, 'center', 'anchor', 700);

    // Quiet single horizontal hairline between Forward & Backward
    g.line([170, 456, 1750, 456], P.axis, 1, figA*.38);

    // ── LOWER SECTION: Backward Cross-Branch Overlap (y = 510..730) ────────
    const YBC = 510, YBT = 610;
    ink(g, 'Backward', 155, (YBC+YBT+BH)/2, 27, aBwd, P.white, 'right', 'anchor', 700);
    ink(g, 'Compute', X0-20, YBC+BH/2, 20, aBwd*.85, P.gloss, 'right');
    ink(g, 'Transfer', X0-20, YBT+BH/2, 20, aBwd*.85, P.gloss, 'right');
    g.line([X0, YBC+BH+8, X1, YBC+BH+8], P.axis, 1, aBwd*.32, false, true);
    g.line([X0, YBT+BH+8, X1, YBT+BH+8], P.axis, 1, aBwd*.32, false, true);

    const bw1 = 440, bx1 = X0;
    gradBlock(g, [bx1, YBC, bw1, BH], P.cyan, P.green, aBwd*Math.max(.4, hisA), {fillAlpha:.92});
    ink(g, 'Main Sparse Bwd', bx1+bw1/2, YBC+BH/2, 22, aBwd*Math.max(.4, hisA), P.bg, 'center', 'anchor', 700);
    if (hisA > .01) {
      gradBlock(g, [bx1, YBT, bw1, BH], P.purple, P.magenta, aBwd*hisA, {fillAlpha:.90});
      ink(g, 'Index History Exchange', bx1+bw1/2, YBT+BH/2, 22, aBwd*hisA, P.bg, 'center', 'anchor', 700);
      g.line([bx1, YBC+BH, bx1, YBT], P.gold, 1.4, aBwd*hisA*.75, false, false, true);
      g.line([bx1+bw1, YBC+BH, bx1+bw1, YBT], P.gold, 1.4, aBwd*hisA*.75, false, false, true);
    }

    const bw2 = 450, bx2 = bx1 + bw1 + 16;
    gradBlock(g, [bx2, YBC, bw2, BH], P.purple, P.magenta, aBwd*Math.max(.4, dkvA), {fillAlpha:.92});
    ink(g, 'Index KL Bwd', bx2+bw2/2, YBC+BH/2, 22, aBwd*Math.max(.4, dkvA), P.bg, 'center', 'anchor', 700);
    if (dkvA > .01) {
      gradBlock(g, [bx2, YBT, bw2, BH], P.gold, P.orange, aBwd*dkvA, {fillAlpha:.94});
      ink(g, 'Main dKV Reduce', bx2+bw2/2, YBT+BH/2, 22, aBwd*dkvA, P.bg, 'center', 'anchor', 700);
      g.line([bx2, YBC+BH, bx2, YBT], P.gold, 1.4, aBwd*dkvA*.75, false, false, true);
      g.line([bx2+bw2, YBC+BH, bx2+bw2, YBT], P.gold, 1.4, aBwd*dkvA*.75, false, false, true);
    }

    const bw3 = X1 - (bx2 + bw2 + 16), bx3 = bx2 + bw2 + 16;
    gradBlock(g, [bx3, YBC, bw3, BH], P.blue, P.lightCyan, aBwd*Math.max(.4, dkA), {fillAlpha:.92});
    ink(g, 'Main QKV Bwd', bx3+bw3/2, YBC+BH/2, 22, aBwd*Math.max(.4, dkA), P.bg, 'center', 'anchor', 700);
    if (dkA > .01) {
      gradBlock(g, [bx3, YBT, bw3, BH], P.blue, P.green, aBwd*dkA, {fillAlpha:.92});
      ink(g, 'Index dK Reduce', bx3+bw3/2, YBT+BH/2, 22, aBwd*dkA, P.bg, 'center', 'anchor', 700);
      g.line([bx3, YBC+BH, bx3, YBT], P.gold, 1.4, aBwd*dkA*.75, false, false, true);
      g.line([bx3+bw3, YBC+BH, bx3+bw3, YBT], P.gold, 1.4, aBwd*dkA*.75, false, false, true);
    }

    // Gliding 1.5px gold SurroundingRectangle tracking active hidden-comm pair
    if (ikA > .01) {
      const boxH = (YFT+BH) - YFC + 10;
      let sx = mix(x1, x2, kvA), sy = YFC - 5, sw = mix(w1, w2, kvA);
      sx = mix(sx, bx1, hisA); sy = mix(sy, YBC - 5, hisA); sw = mix(sw, bw1, hisA);
      sx = mix(sx, bx2, dkvA); sw = mix(sw, bw2, dkvA);
      sx = mix(sx, bx3, dkA); sw = mix(sw, bw3, dkA);
      surround(g, [sx-5, sy, sw+10, boxH], P.gold, figA*ikA*(1-ovlA*.35)*.92, 1.5);
    }

    rail(g, X0, X1, YBT+BH+28, figA*.75, P.axis);
    if (ovlA > .01) {
      braceH(g, X0, X1, YBT+BH+36, 1, P.gold, ovlA*.9);
      ink(g, 'Cross-Branch Overlap', (X0+X1)/2, YBT+BH+76, 23, ovlA, P.gold);
    }
  }
}
