// Refined 3B1B Cinema scenes for §3.3.1 Domestic Supernode Kernels (Scenes 1–3).
import {
  P, at, axes, bez, braceH, check, clamp, dimTo, grad, heroDot, ink, matte, mix,
  mono, on, stream, surround, tex, trace, vM, vP, vS, vSj, type Draw, type XY,
} from './kit';

// ── 6.1 domestic_supernode_landscape ─────────────────────────────────────────
export const fabric:Draw = (g, b) => {
  const f = b.frame;
  const intro = clamp(f/24);

  const zhenwu = on(b, 'zhenwu', 32);
  const ascend = on(b, 'ascend', 32);
  const linkOn = on(b, 'link', 42);
  const compOn = on(b, 'compute', 32);
  const memOn = on(b, 'memory', 32);
  const balOn = on(b, 'balanced', 46);
  const threeOn = on(b, 'three', 30);
  const softOn = on(b, 'soft', 32);
  const idxOn = on(b, 'idx', 32);
  const tpOn = on(b, 'tp', 32);

  // Quiet top concept floating directly on pure black (no slide title bar or pill).
  const topA = Math.max(intro*.45, on(b, 'opening', 28));
  ink(g, 'Zhenwu M890  &  Ascend 950DT', 960, 96, 36, topA, P.white);
  ink(g, '§3.3.1', 1760, 82, 18, .40*on(b, 'section', 24), P.gloss, 'right', 'source');

  // Spotlight envelope: upper fabric stays vivid early, dims gently when the 3 optimizations enter.
  const fabricDim = mix(1, .42, threeOn);

  // Two symmetric 2×4 luminous gradient chip die lattices linked by high-bandwidth horizontal fabric.
  const drawCluster = (ox:number, oy:number, label:string, zh:string, c1:string, c2:string, border:string, focusA:number) => {
    const a = intro*dimTo(focusA, .28)*fabricDim;
    const cw = 72, ch = 56, gap = 14;
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 4; c++) {
        const x = ox+c*(cw+gap), y = oy+r*(ch+gap);
        const pulse = .74+.18*Math.sin(f*.06+r*1.7+c*.9);
        grad(g, [x, y, cw, ch], c1, c2, a,
          {dir:'y', fillAlpha:.26+.34*focusA*pulse, line:border, st:1, main:true});
        // Minimal internal die trace (zero glow).
        g.line([x+12, y+ch/2, x+cw-12, y+ch/2], P.white, 1, .38*a);
      }
    }
    ink(g, label, ox+(cw*4+gap*3)/2, oy-28, 24, a, P.white);
    ink(g, zh, ox+(cw*4+gap*3)/2, oy+ch*2+gap+26, 20, a*.85, P.gloss);
  };

  const LY = 216, LX = 230, RX = 1360;
  drawCluster(LX, LY, 'Zhenwu M890', '真武 M890 超节点', P.blue, P.lightCyan, P.lightCyan, Math.max(zhenwu, linkOn));
  drawCluster(RX, LY, 'Ascend 950DT', '昇腾 950DT 超节点', P.blue, P.cyan, P.cyan, Math.max(ascend, linkOn));

  // Braided supernode interconnect lanes directly on pure black + delicate luminous fabric tint.
  const bridgeX0 = LX+330+22, bridgeX1 = RX-22;
  const laneYs = [LY+22, LY+56, LY+92, LY+126];
  const linkA = Math.max(intro*.22, linkOn)*fabricDim;
  if (linkA > .005) {
    g.poly([[bridgeX0, LY+10], [bridgeX1, LY+10], [bridgeX1, LY+138], [bridgeX0, LY+138]],
      {fill:P.blue, fill2:P.cyan, a:.10*linkA, fillAlpha:1, line:P.cyan, st:0, main:false});
  }
  laneYs.forEach((ly, i) => {
    const linePts:XY[] = [[bridgeX0, ly], [bridgeX1, ly]];
    g.path(trace(linePts, Math.max(.25, linkOn)), P.lightCyan, 2, .72*linkA, i === 0 || i === 3);
    if (linkOn > .05) {
      const forward = i%2 === 0;
      const p:XY[] = forward ? [[bridgeX0, ly], [bridgeX1, ly]] : [[bridgeX1, ly], [bridgeX0, ly]];
      stream(g, f, at(b, 'link')+i*8, p, 42, 3, P.cyan, linkA, 4.8);
    }
  });
  ink(g, 'Ultra-Fast Inter-Device Fabric', 960, LY-46, 22, linkOn*fabricDim, P.lightCyan);
  ink(g, '卡间通信极快', 960, LY-16, 20, linkOn*fabricDim*.85, P.gloss);

  // Compute vs Memory BW balance lever below the interconnect bridge.
  const balA = Math.max(compOn, memOn)*fabricDim;
  if (balA > .005) {
    const cx = 960, cy = 468, halfW = 190;
    // Starts tilted (unbalanced) and smoothly levels out to 0 degrees at `balanced`.
    const tilt = mix(-.16, 0, balOn);
    const dx = halfW*Math.cos(tilt), dy = halfW*Math.sin(tilt);
    const lp:XY = [cx-dx, cy-dy], rp:XY = [cx+dx, cy+dy];
    // Fulcrum triangle.
    g.poly([[cx, cy+6], [cx-16, cy+34], [cx+16, cy+34]], {fill:P.axis, line:P.white, st:1.25, a:balA, fillAlpha:.65, main:true});
    g.line([lp[0], lp[1], rp[0], rp[1]], P.white, 2.4, balA, false, true);
    // Luminous adjacent-hue gradient weights on each side.
    grad(g, [lp[0]-42, lp[1]-34, 84, 30], P.blue, P.lightCyan, compOn*fabricDim, {fillAlpha:.88, line:P.white, st:1, main:true});
    ink(g, 'Compute', lp[0], lp[1]-52, 20, compOn*fabricDim, P.cyan);
    grad(g, [rp[0]-42, rp[1]-34, 84, 30], P.cyan, P.green, memOn*fabricDim, {fillAlpha:.88, line:P.white, st:1, main:true});
    ink(g, 'Memory BW', rp[0], rp[1]-52, 20, memOn*fabricDim, P.green);
    // Restrained focal hero dot on the leveled balance pivot.
    if (balOn > .05) {
      heroDot(g, cx, cy, 6.5, P.gold, balOn*fabricDim, {core:P.white, glow:6});
    }
    ink(g, '算力与带宽咬合极紧', cx, cy+62, 22, balOn*fabricDim, P.gold);
  }

  // Three floating critical-path optimizations below (NO dashboard cards — luminous index markers + hairlines).
  if (threeOn > .005) {
    const items = [
      {x:390, en:'Speculative Softmax', zh:'投机在线 Softmax', sub:'~10% MSA2 Speedup', c1:P.cyan, c2:P.green, color:P.green, t:softOn, next:idxOn},
      {x:960, en:'Standalone Indexer', zh:'独立两层前瞻索引器', sub:'-10% Latency (<2% Cost)', c1:P.purple, c2:P.magenta, color:P.purple, t:idxOn, next:tpOn},
      {x:1530, en:'Fused TP QK / O GEMM', zh:'融合张量并行矩阵乘', sub:'-8% Latency (0 HBM Trip)', c1:P.blue, c2:P.lightCyan, color:P.cyan, t:tpOn, next:0},
    ];
    const rowY = 668;
    // Quiet horizontal baseline spine.
    g.line([230, rowY-42, 1690, rowY-42], P.axis, 1.2, .35*threeOn, false, true);
    items.forEach((it, idx) => {
      // Spotlight each one as named, then bring all three up evenly near scene end.
      const settle = on(b, 'tp', 60);
      const activeOnly = it.t*(1-it.next);
      const focus = Math.max(it.t*(1-it.next*.72), settle);
      const a = threeOn*dimTo(focus, .24);
      // Luminous gradient index square + gliding 1.5px gold spotlight frame.
      grad(g, [it.x-22, rowY-64, 44, 44], it.c1, it.c2, a, {fillAlpha:.92, line:P.white, st:1, main:true});
      if (activeOnly > .05) {
        surround(g, [it.x-28, rowY-70, 56, 56], P.gold, activeOnly*(1-settle*.65), {st:1.5});
      }
      mono(g, String(idx+1), it.x, rowY-42, 24, a, idx === 1 ? P.white : P.bg);
      ink(g, it.en, it.x, rowY+14, 24, a, P.white, 'center', 'anchor', 700);
      ink(g, it.zh, it.x, rowY+48, 20, a*.85, P.gloss);
      ink(g, it.sub, it.x, rowY+84, 20, a*it.t, it.color);
    });
  }
};

// ── 6.2 speculative_online_softmax_10pct ─────────────────────────────────────
export const softmax:Draw = (g, b) => {
  const f = b.frame;
  const intro = clamp(f/22);

  const scoresOn = on(b, 'scores', 36);
  const topOn = on(b, 'top', 32);
  const sortT = on(b, 'sort', 54);
  const firstOn = on(b, 'first', 32);
  const maxOn = on(b, 'max', 42);
  const invOn = on(b, 'invariant', 48);
  const denomOn = on(b, 'denom', 32);
  const expOn = on(b, 'exp', 42);
  const skipOn = on(b, 'skip', 46);
  const rescaleOn = on(b, 'rescale', 36);
  const fallOn = on(b, 'fallback', 42);
  const exactOn = on(b, 'exact', 32);
  const speedOn = on(b, 'speed', 42);
  const pctOn = on(b, 'percent', 30);

  // Centered floating LaTeX formula directly on pure black (3B1B Write animation, zero static floor).
  const eqLatex = `\\operatorname{softmax}(${vS}, V) = \\frac{\\sum_{j} \\exp(${vSj} - ${vM})\\, V_{j}}{\\sum_{j} \\exp(${vSj} - ${vM})}`;
  tex(g, eqLatex, 960, 114, 42, {a:1, write:invOn});
  if (denomOn > .005) {
    ink(g, '分子分母同享参考值 m', 960, 186, 21, denomOn, P.gold);
  }

  // Hero apparatus: Descending Top-128 luminous gradient score bars (16 representative bars).
  const N = 16;
  const OX = 250, OY = 640, PW = 1220, PH = 350;
  const baseA = Math.max(intro*.4, scoresOn);
  axes(g, OX, OY, PW, PH, baseA, {gridLines:4});
  ink(g, 'Score S', OX-18, OY-PH-24, 22, baseA, P.cyan, 'left');
  ink(g, 'Selected Top-128 KV Blocks (按索引降序)', OX+PW/2, OY+46, 22, Math.max(baseA*.5, topOn), P.gloss);

  // Representative unsorted vs descending heights (Block 1 holds true running max m!).
  const descH = [.90, .80, .74, .69, .64, .58, .54, .49, .45, .41, .38, .35, .32, .29, .26, .23];
  const unsortOrder = [5, 11, 2, 14, 0, 8, 12, 3, 9, 1, 15, 6, 10, 4, 13, 7];

  const barStep = PW/N;
  const barW = barStep-14;
  const mY = OY-PH*descH[0];

  // Sweep spotlight during `expOn` across bars 0..15.
  const expWave = expOn*N;
  // Rare violation spike on bar 11 during `fallback` -> cleanly restores to exact swept state at `exact`.
  const violEnv = fallOn*(1-exactOn);

  for (let i = 0; i < N; i++) {
    const startSlot = unsortOrder.indexOf(i);
    const slot = mix(startSlot, i, sortT);
    const bx = OX+16+slot*barStep;
    let hNorm = descH[i];
    if (i === 11) hNorm = mix(descH[i], .98, violEnv);
    const bh = PH*hNorm;
    const by = OY-bh;

    // Spotlight dimming: Block 1 shines when `first` fires; others smoothly stay legible luminous bars.
    const isFirst = i === 0;
    const spotlight = isFirst ? 1 : dimTo(1-firstOn*.55+expOn*.55, .34);
    const a = baseA*spotlight;

    // Smooth crossfade vertical gradients without threshold ternary.
    if (isFirst) {
      grad(g, [bx, by, barW, bh], P.lightCyan, P.blue, a*(1-maxOn), {dir:'y', fillAlpha:.90, line:P.white, st:1, main:true});
      grad(g, [bx, by, barW, bh], P.gold, P.orange, a*maxOn, {dir:'y', fillAlpha:.94, line:P.white, st:1, main:true});
      if (firstOn > .05) {
        surround(g, [bx-4, by-4, barW+8, bh+8], P.gold, Math.max(firstOn*(1-expOn*.6), maxOn*.65), {st:1.5});
      }
    } else if (i === 11 && violEnv > .005) {
      grad(g, [bx, by, barW, bh], P.green, P.cyan, a*(1-violEnv), {dir:'y', fillAlpha:.88, line:P.white, st:1, main:true});
      grad(g, [bx, by, barW, bh], P.coral, P.orange, a*violEnv, {dir:'y', fillAlpha:.92, line:P.white, st:1, main:true});
    } else {
      const swept = clamp(expWave-i);
      grad(g, [bx, by, barW, bh], P.lightCyan, P.blue, a*(1-swept*.78), {dir:'y', fillAlpha:.84, line:P.white, st:1, main:true});
      grad(g, [bx, by, barW, bh], P.green, P.cyan, a*swept*.78, {dir:'y', fillAlpha:.88, line:P.white, st:1, main:true});
    }

    // Subtle S_j - m gap hairline down from the gold reference line once expOn starts.
    if (!isFirst && expOn > .05 && by > mY+8) {
      g.line([bx+barW/2, mY, bx+barW/2, by], P.gold, 1.1, .35*expOn, false, false, true);
    }

    // Crisp block labels underneath key bars.
    if (i === 0) mono(g, 'B1', bx+barW/2, OY+18, 20, a, P.gold);
    else if (i === 1) mono(g, 'B2', bx+barW/2, OY+18, 20, a*sortT, P.gloss);
    else if (i === 15) mono(g, 'B128', bx+barW/2, OY+18, 20, a*sortT, P.gloss);
  }

  // Razor-sharp horizontal gold reference line `m` shooting from Block 1 across all 128 blocks.
  if (maxOn > .005) {
    const xEnd = mix(OX+16+barW, OX+PW+20, maxOn);
    g.line([OX, mY, xEnd, mY], P.gold, 2.4, maxOn, false, true, true);
    heroDot(g, OX+16+barW/2, mY, 6.5, P.gold, maxOn, {core:P.white, glow:6});
    tex(g, vM, OX+PW+42, mY, 34, {a:maxOn, align:'left'});
    ink(g, 'Block 1 Max', OX+18, mY-28, 20, maxOn, P.gold, 'left');
  }

  // Sweeping crisp green skip arc over Blocks 2..128 (bypassing Per-Block Max & Rescale).
  if (skipOn > .005) {
    const xStart = OX+16+barStep+barW/2;
    const xEnd = OX+16+15*barStep+barW/2;
    const arcY = mY-52;
    const p0:XY = [xStart, mY-10], c1:XY = [mix(xStart, xEnd, .25), arcY-52];
    const c2:XY = [mix(xStart, xEnd, .75), arcY-52], p1:XY = [xEnd, mY-10];
    g.bezier(p0, c1, c2, p1, P.green, {st:3, a:skipOn, t:skipOn, arrow:true, main:true});
    if (skipOn < .98) {
      const [bxTip, byTip] = bez(p0, c1, c2, p1, skipOn);
      heroDot(g, bxTip, byTip, 6.5, P.green, skipOn, {core:P.white, glow:6});
    }
    const skipMid = (xStart+xEnd)/2;
    tex(g, `${vP} = \\exp(${vS} - ${vM})`, skipMid, arcY-54, 26, {a:expOn*skipOn});
    // Crossed-out skipped ops cleanly floating INSIDE the open arch above mY (zero vertical line crossings!).
    const opsY = mY-34;
    ink(g, 'Max Reduction', skipMid-185, opsY, 20, rescaleOn*.78, P.gloss);
    g.line([skipMid-256, opsY, skipMid-114, opsY], P.coral, 2, rescaleOn);
    ink(g, 'Output Rescaling', skipMid+75, opsY, 20, rescaleOn*.78, P.gloss);
    g.line([skipMid-8, opsY, skipMid+158, opsY], P.coral, 2, rescaleOn);
  }

  // Right-side rare-violation exact fallback indicator (floating cleanly on black, zero box).
  if (fallOn > .005) {
    const rx = 1660;
    const vx = OX+16+11*barStep+barW/2;
    const vy = OY-PH*.98;
    if (violEnv > .05) {
      g.bezier([vx, vy-6], [vx+80, vy-50], [rx-90, 390], [rx-70, 420], P.coral, {st:2, a:violEnv, t:fallOn, arrow:true, dashed:true});
    }
    ink(g, 'On Violation', rx, 446, 22, fallOn, P.coral);
    ink(g, 'Full Online Update', rx, 478, 20, fallOn, P.gloss);
    if (exactOn > .005) {
      check(g, rx-76, 530, 16, P.green, exactOn);
      ink(g, 'Exact Accuracy', rx+14, 530, 22, exactOn, P.green);
      ink(g, '精度完全无损', rx, 562, 20, exactOn*.85, P.gloss);
    }
  }

  // Bottom sleek comparative speedup bar (~10% MSA2 Kernel Speedup).
  if (speedOn > .005) {
    const sy = 758, sx = 460, fullW = 760, fastW = fullW*.90;
    const specW = mix(fullW, fastW, speedOn);
    ink(g, 'Standard', sx-22, sy+12, 20, speedOn*.7, P.gloss, 'right');
    matte(g, [sx, sy, fullW, 24], P.axis, speedOn*.65, {fillAlpha:.55, line:P.gloss, st:1, main:true});
    ink(g, 'Speculative', sx-22, sy+50, 20, speedOn, P.green, 'right');
    grad(g, [sx, sy+38, specW, 24], P.cyan, P.green, speedOn, {fillAlpha:.92, line:P.white, st:1, main:true});
    // Bracket showing ~10% saved time.
    braceH(g, sx+fastW, sx+fullW, sy+68, 1, P.gold, pctOn);
    ink(g, '~10% Faster', sx+fullW+24, sy+34, 24, Math.max(speedOn*.5, pctOn), P.gold, 'left', 'anchor', 700);
    ink(g, 'MSA2 提速约 10%', sx+fullW+24, sy+66, 20, Math.max(speedOn*.5, pctOn)*.9, P.gloss, 'left');
  }
};

// ── 6.3 standalone_indexer_and_fused_tp_gemm ─────────────────────────────────
export const gemm:Draw = (g, b) => {
  const f = b.frame;
  const intro = clamp(f/22);

  const serialOn = on(b, 'serial', 32);
  const fastOn = on(b, 'fast', 32);
  const lookOn = on(b, 'look', 32);
  const standT = on(b, 'standalone', 54);
  const latOn = on(b, 'lat', 36);
  const costOn = on(b, 'cost', 32);
  const smallOn = on(b, 'small', 40);
  const dpOn = on(b, 'dp', 40);
  const normOn = on(b, 'norm', 36);
  const ropeOn = on(b, 'rope', 32);
  const fp8On = on(b, 'fp8', 32);
  const kvOn = on(b, 'kv', 32);
  const qkFuse = on(b, 'qk', 52);
  const outFuse = on(b, 'rs', 52);
  const gainOn = on(b, 'gain', 36);

  // Spotlight dimming between top (Indexer) and bottom (Fused TP GEMM), both readable at stableFrames.
  const settle = on(b, 'gain', 48);
  const topFocus = mix(1, mix(.30, .82, settle), smallOn);
  const botFocus = smallOn;

  // ── UPPER TRACK: Standalone 2-Layer Lookahead Indexer (-10% Latency) ──
  const UX = 310, UY1 = 158, UY2 = 252, BH = 58;
  const uA = Math.max(intro*.45, serialOn)*topFocus;

  ink(g, 'Main Device', UX-24, UY1+BH/2, 22, uA, P.white, 'right');
  ink(g, 'Standalone', UX-24, UY2+BH/2, 22, uA*Math.max(.22, standT), P.purple, 'right');
  // Quiet horizontal track dividers broken cleanly around sliding Indexer block so no line ever slices text!
  const divY1 = UY1+BH+18;
  const commW = mix(150, 62, fastOn);
  const idxW = 240, mainW = 740;
  const idxX = mix(UX+commW+6, UX+4, standT);
  const idxY = mix(UY1, UY2, standT);
  if (idxY < divY1 && idxY+BH > divY1) {
    if (idxX-10 > UX) g.line([UX, divY1, idxX-10, divY1], P.axis, 1, .28*uA);
    g.line([idxX+idxW+10, divY1, 1660, divY1], P.axis, 1, .28*uA);
  } else {
    g.line([UX, divY1, 1660, divY1], P.axis, 1, .28*uA);
  }
  g.line([UX, UY2+BH+14, 1660, UY2+BH+14], P.axis, 1, .26*uA*Math.max(.25, standT));

  // Tiny Comm sliver shrinks because supernode interconnect is already ultra-fast.
  grad(g, [UX, UY1, commW, BH], P.gold, P.orange, uA, {fillAlpha:.90, line:P.white, st:1, main:true});
  ink(g, 'Comm', UX+commW/2, UY1+BH/2, 20, uA, P.bg, 'center', 'anchor', 700);

  // Indexer block physically slides from serialized on Main Device down to parallel Standalone Device!
  grad(g, [idxX, idxY, idxW, BH], P.purple, P.magenta, Math.max(uA*.6, lookOn*topFocus), {fillAlpha:.90, line:P.white, st:1, main:true});
  ink(g, '2-Layer Indexer', idxX+idxW/2, idxY+BH/2, 20, Math.max(uA*.6, lookOn*topFocus), P.white, 'center', 'anchor', 700);

  // Main Attention + MoE block slides smoothly LEFT once Indexer moves off the critical path!
  const mainX = mix(UX+commW+idxW+12, UX+commW+6, standT);
  grad(g, [mainX, UY1, mainW, BH], P.blue, P.lightCyan, uA, {fillAlpha:.90, line:P.white, st:1, main:true});
  ink(g, 'Attn + MoE Critical Path', mainX+mainW/2, UY1+BH/2, 22, uA, P.bg, 'center', 'anchor', 700);

  // Saved latency gap measured by crisp curly brace!
  if (latOn > .005) {
    const oldEnd = UX+commW+idxW+12+mainW;
    const newEnd = UX+commW+6+mainW;
    g.line([oldEnd, UY1-10, oldEnd, UY1+BH+4], P.axis, 1.5, latOn*topFocus, false, false, true);
    braceH(g, newEnd, oldEnd, UY1-16, -1, P.green, latOn*topFocus);
    ink(g, '-10% Latency', (newEnd+oldEnd)/2, UY1-46, 24, latOn*topFocus, P.green, 'center', 'anchor', 700);
    ink(g, '<2% Throughput Cost', (newEnd+oldEnd)/2, UY2+BH/2, 20, costOn*topFocus, P.gloss);
  }

  // Quiet horizontal divider between upper & lower mechanisms.
  g.line([230, 388, 1690, 388], P.axis, 1, .28*Math.max(uA, botFocus));

  // ── LOWER TRACK: Fused TP QK/O GEMM (Zero HBM Round Trips, -8% Latency) ──
  if (botFocus > .005) {
    const LX = 230, LY = 486, H = 68, hbmY = 742;
    ink(g, 'Small-Batch TP Decode (小批张量并行解码)', 960, 434, 24, botFocus, P.white);

    // Thin HBM memory rail at bottom.
    g.line([LX, hbmY, 1690, hbmY], P.axis, 2, .75*botFocus, false, true);
    ink(g, 'HBM', LX-24, hbmY, 22, botFocus, P.gloss, 'right');

    // Stage A: DP→TP Preprocess overlapped with Comm.
    const dpW = 200;
    grad(g, [LX, LY, dpW, H], P.blue, P.cyan, botFocus, {fillAlpha:.28, line:P.lightCyan, st:1.2, main:true});
    ink(g, 'DP→TP', LX+dpW/2, LY+22, 20, botFocus, P.white, 'center', 'anchor', 700);
    ink(g, 'Overlap Comm', LX+dpW/2, LY+48, 20, Math.max(botFocus*.4, dpOn), P.gold);

    // Stage B: QK GEMM + RMSNorm + RoPE + FP8 + KV Write physically welding into ONE fused slab!
    const parts = [
      {label:'QK GEMM', w:156, c1:P.blue, c2:P.cyan, t:botFocus},
      {label:'RMSNorm', w:126, c1:P.blue, c2:P.lightCyan, t:Math.max(botFocus*.5, normOn)},
      {label:'RoPE', w:92, c1:P.cyan, c2:P.lightCyan, t:Math.max(botFocus*.5, ropeOn)},
      {label:'FP8', w:86, c1:P.gold, c2:P.orange, t:Math.max(botFocus*.5, fp8On)},
      {label:'KV Write', w:114, c1:P.cyan, c2:P.green, t:Math.max(botFocus*.5, kvOn)},
    ];
    const gapB = mix(34, 0, qkFuse);
    const qkTripA = botFocus*clamp(1-qkFuse*2.4);
    const qkLblA = botFocus*clamp((qkFuse-.58)/.34);
    let cx = LX+dpW+28;
    const qkStartX = cx;
    parts.forEach((p, idx) => {
      grad(g, [cx, LY, p.w, H], p.c1, p.c2, p.t*botFocus, {fillAlpha:.90, line:P.white, st:1, main:true});
      ink(g, p.label, cx+p.w/2, LY+H/2, 20, p.t*botFocus, P.bg, 'center', 'anchor', 700);
      // Unfused coral HBM round-trip arrows finish fading cleanly BEFORE the fused label enters!
      if (idx < parts.length-1 && qkTripA > .005) {
        const ax = cx+p.w+gapB/2;
        g.line([ax-5, LY+H+6, ax-5, hbmY-8], P.coral, 1.8, qkTripA, true);
        g.line([ax+5, hbmY-8, ax+5, LY+H+6], P.coral, 1.8, qkTripA, true);
      }
      cx += p.w+gapB;
    });
    const qkEndX = cx-gapB;
    if (qkFuse > .05) {
      surround(g, [qkStartX-4, LY-4, qkEndX-qkStartX+8, H+8], P.cyan, qkFuse*botFocus, {st:1.8});
    }
    if (qkLblA > .005) {
      ink(g, 'Fused QK Kernel (零中间访存)', (qkStartX+qkEndX)/2, LY+H+34, 20, qkLblA, P.cyan);
    }

    // Stage C: O GEMM + Reduce-Scatter welding together!
    const oGap = mix(38, 0, outFuse);
    const oTripA = botFocus*clamp(1-outFuse*2.4);
    const oLblA = botFocus*clamp((outFuse-.58)/.34);
    const oX = mix(1270, qkEndX+42, qkFuse);
    const oW = 148, rsW = 180;
    grad(g, [oX, LY, oW, H], P.purple, P.magenta, botFocus, {fillAlpha:.90, line:P.white, st:1, main:true});
    ink(g, 'O GEMM', oX+oW/2, LY+H/2, 20, botFocus, P.white, 'center', 'anchor', 700);
    if (oTripA > .005) {
      const ax = oX+oW+oGap/2;
      g.line([ax-5, LY+H+6, ax-5, hbmY-8], P.coral, 1.8, oTripA, true);
      g.line([ax+5, hbmY-8, ax+5, LY+H+6], P.coral, 1.8, oTripA, true);
    }
    const rsX = oX+oW+oGap;
    grad(g, [rsX, LY, rsW, H], P.gold, P.orange, botFocus, {fillAlpha:.90, line:P.white, st:1, main:true});
    ink(g, 'Reduce-Scatter', rsX+rsW/2, LY+H/2, 20, botFocus, P.bg, 'center', 'anchor', 700);
    if (outFuse > .05) {
      surround(g, [oX-4, LY-4, oW+oGap+rsW+8, H+8], P.purple, outFuse*botFocus, {st:1.8});
    }
    if (oLblA > .005) {
      ink(g, 'Fused O + RS', oX+(oW+oGap+rsW)/2, LY+H+34, 20, oLblA, P.purple);
    }

    // Final saved latency brace & HBM zero-trip confirmation.
    if (gainOn > .005) {
      const fusedEnd = rsX+rsW;
      const unfusedEnd = 1660;
      g.line([unfusedEnd, LY-8, unfusedEnd, LY+H+4], P.axis, 1.5, gainOn*botFocus, false, false, true);
      if (unfusedEnd > fusedEnd+24) {
        braceH(g, fusedEnd, unfusedEnd, LY-14, -1, P.green, gainOn*botFocus);
        ink(g, '-8% Latency', (fusedEnd+unfusedEnd)/2, LY-42, 24, gainOn*botFocus, P.green, 'center', 'anchor', 700);
      }
      check(g, 748, hbmY+44, 15, P.green, gainOn*botFocus);
      ink(g, 'Zero HBM Round Trips (消除 HBM 往返再降 ~8%)', 980, hbmY+44, 24, gainOn*botFocus, P.green);
    }
  }
};
