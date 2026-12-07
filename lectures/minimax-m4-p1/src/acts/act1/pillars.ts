// Act 1.7–1.9 · Refined 3B1B Cinema: luminous gradient MSA2+MFlashKV compression, power-wall climb, and 28-ray MOPD.
import {
  Clock, Stage, P, accentDot, along, at, brace, cite, clamp, col, crossGradBar, crossInk, cycle,
  gradBar, hCtl, hPath, ink, lin, mattePacket, mix, on, ramp, sCtl, sPath, surround, tex,
} from './kit';

// ── 1.7: pillar_one_msa2_mflashkv ───────────────────────────────────────────
// Wide gradient KV stack compresses 4× into luminous blue→lightCyan MSA2 Shared-KV while cold blocks
// glide asynchronously down to a spacious emerald SSD Pool, physically shattering the dashed HBM wall.
export function pillarOne(g:Stage, b:Clock) {
  const f = b.frame;
  g.camera(mix(1, 1.014, lin(f, 0, b.row.frames)), 0, 0, [960, 480]);

  // Top centered conceptual formula floating directly on pure black (zero frame, zero header rule).
  tex(g, `${col(P.cyan, '\\text{MSA2}')} \\;\\big(\\tfrac{1}{4}\\,\\text{KV}\\big) \\;+\\; ${col(P.green, '\\text{MFlashKV}')} \\;\\big(4\\,\\text{KiB SSD}\\big)`,
    960, 96, 34, {a:on(b, 'msa2', 20), write:on(b, 'msa2', 46)});

  // Dashed coral HBM Capacity Wall across y = 216 that physically splits open on 'freeing'.
  const wallA = on(b, 'wall', 32), freeStart = at(b, 'freeing'), free = ramp(f, freeStart, 48);
  const gap = 520*free;
  const wallFade = wallA*(1-.72*free);
  // Strict 10f dark separation between outgoing HBM Capacity Wall label and incoming Concurrency Freed label.
  const wallLabelA = wallA*(1-ramp(f, freeStart, 16));
  const freedLabelA = ramp(f, freeStart+26, 22);
  if (wallFade > .005) {
    g.line([280, 216, 960-gap, 216], P.coral, 2.4, wallFade, false, true, true);
    g.line([960+gap, 216, 1640, 216], P.coral, 2.4, wallFade, false, true, true);
    if (free > .02) {
      g.line([960-gap, 208, 960-gap, 224], P.coral, 2, wallFade);
      g.line([960+gap, 208, 960+gap, 224], P.coral, 2, wallFade);
    }
  }
  if (wallLabelA > .002) ink(g, 'HBM Capacity Wall', 960, 186, 22, wallLabelA, P.coral);
  if (freedLabelA > .002) ink(g, 'Concurrency Freed', 960, 186, 23, freedLabelA, P.green);

  // Upper stage: 8 wide gradient KV blocks (1120px) compressing 4× into 280px luminous MSA2 Shared-KV.
  const kvA = ramp(f, 24, 34), sh = ramp(f, at(b, 'shrink')+6, 56);
  const fullX = 360, fullW = 1120, yTop = 266, barH = 112;
  const curW = mix(fullW, fullW/4, sh);
  const blocks = 8, bw = curW/blocks;

  // Quiet ghost outline showing the original 4× footprint after compression.
  if (sh > .01) {
    g.rect([fullX, yTop, fullW, barH], P.axis, 1.2, .45*sh*kvA, false, true);
    brace(g, fullX+curW+8, fullX+fullW, yTop+barH+10, 1, P.gloss, sh);
    ink(g, '75% HBM Freed', fullX+curW+(fullW-curW)/2, yTop+barH+42, 21, sh, P.gloss);
  }

  for (let i = 0; i < blocks; i++) {
    const bx = fullX+i*bw;
    crossGradBar(g, [bx, yTop, bw-2, barH], [P.gold, P.orange], [P.lightCyan, P.blue], sh, kvA, {
      dir:'y', line:P.white, st:1.25, fillAlpha:.88, main:i === 0 || i === blocks-1,
    });
  }
  ink(g, 'Full KV Cache', fullX+fullW/2, yTop+barH/2, 25, kvA*(1-clamp(sh*3)), P.white);

  // Clean MSA2 Shared-KV + Hot Index labels once compressed.
  const msaShow = ramp(f, at(b, 'shrink')+44, 24);
  ink(g, 'MSA2 Shared-KV', fullX+curW/2, yTop-22, 23, msaShow, P.cyan);
  tex(g, `${col(P.white, '4\\times')}`, fullX+curW/2, yTop+barH/2, 34, {a:msaShow, write:on(b, 'shrink', 48)});

  // Slim luminous gold→orange Hot Index strip beside compressed Shared-KV.
  const idxA = on(b, 'prefetch');
  if (idxA > .005) {
    gradBar(g, [fullX+curW+34, yTop+26, 176, 56], P.gold, P.orange, idxA, {
      dir:'x', line:P.white, st:1.25, fillAlpha:.88, main:false,
    });
    ink(g, 'Hot Index', fullX+curW+122, yTop+54, 21, idxA, P.bg, 'center', 'anchor', 700);
  }

  // Lower stage: Spacious emerald SSD Pool (2 rows × 16 crisp 4 KiB gradient page blocks).
  const ssd = on(b, 'kib', 34);
  const sx0 = 320, sy0 = 602, sw = 1280, shH = 166;
  if (ssd > .005) {
    g.rect([sx0, sy0, sw, shH], P.green, 1.8, ssd, true);
    const cols = 16, rows = 2, pw = (sw-44)/cols, ph = (shH-36)/rows;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const a = ramp(f, at(b, 'kib')+1.8*(c+cols*r), 20);
      if (a <= .005) continue;
      const hi = ((c+r*5)%7 === 0) ? on(b, 'prefetch') : 0;
      const box:[number, number, number, number] = [sx0+22+c*pw+3, sy0+18+r*ph+3, pw-6, ph-6];
      crossGradBar(g, box, [P.green, P.blue], [P.lightCyan, P.green], hi, a, {
        dir:'y', line:P.white, st:1, fillAlpha:mix(.78, .92, hi), main:false,
      });
    }
    ink(g, '4 KiB SSD Pool', 960, sy0+shH+32, 23, ssd, P.green);
  }

  // Asynchronous curved paths between HBM and SSD Pool (1 restrained focal dot on primary prefetch packet).
  const offA = on(b, 'offload'), preA = on(b, 'prefetch');
  if (offA > .005) {
    const [p0, c1, c2, p1] = sCtl([500, yTop+barH+8], [560, sy0-10]);
    g.bezier(p0, c1, c2, p1, P.orange, {st:2.4, a:offA, t:offA, arrow:true});
    const path = sPath([500, yTop+barH+8], [560, sy0-10], 24);
    for (let k = 0; k < 3; k++) mattePacket(g, path, cycle(f-at(b, 'offload'), 66, k/3), P.orange, offA, 6);
    ink(g, 'Cold Offload', 476, 496, 22, offA, P.orange, 'right');
  }
  if (preA > .005) {
    const [p0, c1, c2, p1] = sCtl([1280, sy0-10], [1160, yTop+barH+8]);
    g.bezier(p0, c1, c2, p1, P.lightCyan, {st:2.4, a:preA, t:preA, arrow:true});
    const path = sPath([1280, sy0-10], [1160, yTop+barH+8], 24);
    for (let k = 0; k < 3; k++) {
      const u = cycle(f-at(b, 'prefetch'), 58, k/3);
      if (k === 0) {
        const env = clamp(u/.06)*clamp((1-u)/.06)*preA;
        if (env > .005) {
          const [px, py] = along(path, u);
          accentDot(g, px, py, 6.4, P.lightCyan, env, 6);
        }
      } else {
        mattePacket(g, path, u, P.lightCyan, preA, 5.8);
      }
    }
    ink(g, '2-Layer Prefetch', 1296, 480, 22, on(b, 'layers'), P.lightCyan, 'left');
    ink(g, 'Zero Latency Penalty', 1296, 518, 21, on(b, 'latency'), P.green, 'left');
  }

  // Quiet MFlashKV anchor label when introduced.
  ink(g, 'MFlashKV Storage Engine', 1456, yTop+54, 23, on(b, 'mflash'), P.lightCyan, 'right');
}

// ── 1.8: pillar_two_power_wall_stack ────────────────────────────────────────
// Luminous horizontal gradient utilization bar climbing past MagiSparse, AFD, Power-Aware Tuning, and
// Fast MegaEngine right up to a crisp coral dashed Hardware Power Wall across heterogeneous silicon tiles.
type StageBar = {cue:string; en:string; frac:number; c1:string; c2:string; topLabel:boolean};
const SEGMENTS:readonly StageBar[] = [
  {cue:'sparse', en:'Sparse Backbone', frac:.22, c1:P.blue, c2:P.cyan, topLabel:true},
  {cue:'magi', en:'MagiSparse', frac:.19, c1:P.cyan, c2:P.lightCyan, topLabel:false},
  {cue:'afd', en:'AFD', frac:.19, c1:P.lightCyan, c2:P.green, topLabel:true},
  {cue:'tuning', en:'Power-Aware Tuning', frac:.20, c1:P.green, c2:P.gold, topLabel:false},
  {cue:'mega', en:'Fast MegaEngine', frac:.20, c1:P.gold, c2:P.orange, topLabel:true},
];

export function pillarTwo(g:Stage, b:Clock) {
  const f = b.frame, intro = ramp(f, 0, 36);
  g.camera(mix(1, 1.014, lin(f, 0, b.row.frames)), 0, 0, [960, 480]);

  const bx0 = 240, bx1 = 1560, bwTotal = bx1-bx0;
  const barY = 368, barH = 92;
  const wallA = on(b, 'compute', 32), pushed = on(b, 'push', 44);
  const closeStalls = on(b, 'stalls', 36), closeBubbles = on(b, 'bubbles', 36);

  // Top floating precision indicators (BF16 · FP8 · FP4) directly on pure black.
  (['bf16', 'fp8', 'fp4'] as const).forEach((cue, i) => {
    const a = on(b, cue, 26), x = 720+240*i;
    ink(g, cue.toUpperCase(), x, 118, 26, a, P.purple, 'center', 'number');
    if (i < 2) g.dot(x+120, 118, 3, P.axis, on(b, cue, 26));
  });
  ink(g, 'Mixed Precision', 960, 156, 20, on(b, 'bf16'), P.gloss);

  // Quiet horizontal track outline from 0% up to the Hardware Power Wall.
  g.rect([bx0, barY, bwTotal, barH], P.axis, 1.2, .45*intro, true, true);
  ink(g, '0%', bx0, barY+barH+26, 20, intro, P.gloss, 'center', 'number');

  // Crisp coral dashed Hardware Power Wall ceiling at x = bx1 (1560), cleanly below labels (y >= 248).
  g.line([bx1, 248, bx1, 594], P.coral, 2.8, wallA*(1-pushed), false, true, true);
  g.line([bx1, 248, bx1, 594], P.gold, 2.8, wallA*pushed, false, true, true);
  crossInk(g, 'Hardware Power Wall', bx1, 210, 25, wallA, P.coral, P.gold, pushed, 'center');
  if (pushed > .005) {
    ink(g, '100%', bx1, 616, 21, pushed, P.gold, 'center', 'number');
  }

  // Horizontal luminous gradient utilization segments climbing stage-by-stage; gaps close smoothly!
  const stallGap = 16*(1-closeStalls), bubbleGap = 16*(1-closeBubbles);
  let curX = bx0;
  SEGMENTS.forEach((seg, i) => {
    const a = on(b, seg.cue, 38);
    const gapBefore = i === 1 || i === 2 ? stallGap : i === 3 || i === 4 ? bubbleGap : 0;
    const xStart = curX+(a > .01 ? gapBefore*a : 0);
    // Reserve exact total width when all gaps close so Fast MegaEngine kisses bx1 cleanly on 'push'.
    const rawW = bwTotal*seg.frac;
    const usableScale = (bwTotal-2*stallGap-2*bubbleGap)/bwTotal;
    const w = rawW*mix(usableScale, 1, pushed)*a;

    if (w > 1) {
      gradBar(g, [xStart, barY, w, barH], seg.c1, seg.c2, a, {
        dir:'x', line:P.white, st:1.3, fillAlpha:.88, main:true,
      });
      // Alternating crisp leader ticks above and below for generous clearance.
      const cx = xStart+w/2;
      if (seg.topLabel) {
        g.line([cx, barY-8, cx, barY-38], seg.c1, 1.4, a);
        ink(g, seg.en, cx, barY-60, 23, a, P.white);
      } else {
        g.line([cx, barY+barH+8, cx, barY+barH+38], seg.c1, 1.4, a);
        ink(g, seg.en, cx, barY+barH+62, 23, a, P.white);
      }
    }
    curX = xStart+w;
  });

  // Thin yellow SurroundingRectangle lightly accenting the Power Wall contact when pushed flush.
  if (pushed > .005) {
    surround(g, [bx1-18, barY-10, 36, barH+20], P.gold, pushed, 1.5);
  }

  // Below: Luminous Heterogeneous & Domestic Silicon Tiles directly on pure black (zero glass!).
  const hetero = on(b, 'hetero', 32), dom = on(b, 'domestic', 32);
  const TILES:readonly [string, string, string, string, number, number][] = [
    ['NVIDIA GB300', 'Heterogeneous', P.blue, P.lightCyan, 460, hetero],
    ['Ascend 950DT', 'Domestic', P.coral, P.orange, 960, dom],
    ['Zhenwu M890', 'Domestic', P.orange, P.gold, 1460, dom],
  ];
  TILES.forEach(([name, tag, c1, c2, cx, a]) => {
    if (a <= .005) return;
    const tx = cx-110, ty = 674, tw = 220, th = 84;
    gradBar(g, [tx, ty, tw, th], c1, c2, a, {dir:'x', line:P.white, st:1.25, fillAlpha:.24, main:true});
    gradBar(g, [tx, ty, 12, th], c1, c2, a, {dir:'y', line:P.white, st:0, fillAlpha:.92, main:false});
    ink(g, name, cx+4, ty+30, 22, a, P.white, 'center', 'number');
    ink(g, tag, cx+4, ty+60, 20, a, P.gloss);
    // Clean vertical feed line upward to the utilization bar.
    g.line([cx, ty-6, cx, barY+barH+102], c2, 1.4, .65*a, true);
  });
}

// ── 1.9: pillar_three_scale_out_scale_in ────────────────────────────────────
// Pure geometric elegance on #000000: one SFT origin point fanning out into 28 crisp colored
// specialist rays across 7+ Domains, then sweeping cleanly back through MOPD into one MiniMax-M4 point.
const DOMAINS:readonly [en:string, color:string, cue:string][] = [
  ['Coding', P.cyan, 'coding'],
  ['Science', P.green, 'science'],
  ['Design', P.pink, 'design'],
  ['Comp. Use', P.blue, 'cu'],
  ['Agent', P.orange, 'agentd'],
  ['Math', P.purple, ''],
  ['Multimodal', P.magenta, ''],
];

export function pillarThree(g:Stage, b:Clock) {
  const f = b.frame, intro = ramp(f, 0, 36);
  g.camera(mix(1, 1.014, lin(f, 0, b.row.frames)), 0, 0, [960, 480]);

  const ox = 216, oy = 486; // Single SFT origin point
  const mxL = 776, mxR = 1046; // Clean zero-line-crossing black corridor for the 7 domain labels
  const lx = 1430, ly = 486; // MOPD convergence diamond lens
  const ux = 1684, uy = 486; // Unified MiniMax-M4 point

  // Centered minimal LaTeX flow floating cleanly at top (zero box, zero header line).
  tex(g, `\\text{SFT} \\;\\xrightarrow{\\;${col(P.cyan, '\\text{Scale-Out}')}\\;}\\; ${col(P.gold, '28')}\\,\\text{Specialists} \\;\\xrightarrow{\\;${col(P.gold, '\\text{MOPD}')}\\;}\\; ${col(P.green, '\\text{MiniMax-M4}')}`,
    960, 96, 32, {a:on(b, 'scales', 20), write:on(b, 'scales', 48)});

  const out = on(b, 'out', 42), clusters = on(b, 'clusters', 36);
  const scaleIn = on(b, 'scalein', 44), mopd = on(b, 'mopd', 36), one = on(b, 'one', 36);

  // Left: One crisp SFT origin point.
  const sftA = Math.max(intro, on(b, 'scales'));
  g.dot(ox, oy, 11, P.lightCyan, sftA, true);
  g.dot(ox, oy, 4, P.white, sftA);
  ink(g, 'SFT', ox, oy-34, 26, sftA, P.white);
  ink(g, 'Cold-Start', ox, oy+34, 20, sftA, P.gloss);

  // 7 domain clusters × 4 specialist rays = 28 crisp geometric rays fanning out and back in!
  const yStart = 186, yEnd = 786, domainSpan = (yEnd-yStart)/7;

  DOMAINS.forEach(([en, color, cue], d) => {
    const domCenterY = yStart+(d+.5)*domainSpan;
    const named = cue ? on(b, cue, 24) : 0;
    const labelA = Math.max(clusters*.7, named)*mix(.75, 1, on(b, 'seven'));

    for (let j = 0; j < 4; j++) {
      const k = d*4+j;
      const ny = yStart+d*domainSpan+14+j*18;
      const rayGrow = ramp(f, at(b, 'out')+4.5*k, 38);
      const nodeGrow = ramp(f, at(b, 'train')+3*k, 26);

      // Scale-Out ray from SFT origin (ox, oy) → specialist node (mxL, ny).
      if (rayGrow > .005) {
        const [p0, c1, c2, p1] = hCtl([ox+14, oy], [mxL-8, ny]);
        g.bezier(p0, c1, c2, p1, color, {
          st:mix(1.4, 2.2, named), a:mix(.52, .95, Math.max(named, nodeGrow))*rayGrow, t:rayGrow,
          main:k === 0 || k === 27,
        });
      }
      // Crisp specialist node at (mxL, ny).
      if (nodeGrow > .005) {
        g.dot(mxL, ny, 4.4, color, nodeGrow, k === 0 || k === 27);
      }

      // Scale-In ray sweeping smoothly from (mxR, ny) → MOPD lens (lx, ly).
      const inGrow = ramp(f, at(b, 'scalein')+3.2*k, 38);
      if (inGrow > .005) {
        g.dot(mxR, ny, 3.6, color, inGrow);
        const [q0, qc1, qc2, q1] = hCtl([mxR+8, ny], [lx-28, ly]);
        g.bezier(q0, qc1, qc2, q1, color, {st:1.4, a:.70*inGrow, t:inGrow});
        const u = (f-at(b, 'all28')-2.2*k)/66;
        if (u > 0 && u < 1) {
          mattePacket(g, hPath([mxR+8, ny], [lx-28, ly], 22), u, color, inGrow, 4.5);
        }
      }
    }

    // Crisp pure-English domain label floating cleanly in the pure-black corridor.
    if (labelA > .005) {
      crossInk(g, en, (mxL+mxR)/2, domCenterY, 22, labelA, color, P.white, named, 'center');
      if (named > .01 && scaleIn < .99) {
        surround(g, [mxL+28, domCenterY-20, mxR-mxL-56, 40], color, named*(1-scaleIn), 1.4);
      }
    }
  });

  // Clean count labels floating above/below the fan.
  ink(g, '7+ Domains / 28 Experts', (mxL+mxR)/2, 834, 21, on(b, 'n28'), P.gloss);
  ink(g, 'Scale-Out', (ox+mxL)/2-20, 210, 24, out, P.cyan);
  ink(g, 'Scale-In', (mxR+lx)/2+16, 210, 24, scaleIn, P.gold);

  // MOPD luminous dual-tone geometric convergence diamond lens at (lx, ly).
  if (scaleIn > .005) {
    const r = 28;
    g.poly([[lx, ly-r], [lx+r, ly], [lx, ly+r], [lx-r, ly]], {
      fill:P.gold, fill2:P.orange, line:P.white, st:1.8, a:scaleIn, fillAlpha:mix(.28, .88, mopd), main:true,
    });
    ink(g, 'MOPD', lx, ly-50, 25, Math.max(scaleIn*.7, mopd), P.gold);
    ink(g, 'On-Policy Distill', lx, ly+54, 20, mopd, P.gloss);
  }

  // Unified MiniMax-M4 output point at (ux, uy) with restrained focal glow (glow = 6).
  if (one > .005) {
    g.line([lx+32, ly, ux-20, uy], P.gold, 2.8, one, true, true);
    accentDot(g, ux, uy, 14, P.green, one, 6);
    surround(g, [ux-84, uy-64, 168, 42], P.gold, on(b, 'model'), 1.5);
    ink(g, 'MiniMax-M4', ux, uy-43, 24, one, P.white);
    ink(g, 'One Unified Model', ux, uy+42, 20, on(b, 'model'), P.green);
  }

  cite(g, 'Fig 2 (left)', intro);
}
