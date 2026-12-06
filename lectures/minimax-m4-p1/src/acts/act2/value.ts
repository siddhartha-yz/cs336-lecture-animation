// Act 2.3–2.5: Shared-KV MQA 128→1 fan-in, 3D RoPE rounding trap (question), and Paper Slice Eq 1.
import {drawAxes3D, drawCurve3D, drawGrid3D, makeCam3D, type Cam3D, type Vec3} from '../../cinema3d';
import {
  Clock, Stage, P, at, check, clamp, col, cross, dimTo, hPath, hRibbon, ink, intervals, lin, mix, on,
  ramp, stream, tex, texW, vCj, vHkv, vHq, vKj, vRj, vVj, type XY,
} from './kit';

const proj = (cam:Cam3D, p:Vec3):XY => { const q = cam.project(p); return [q.x, q.y]; };

// ── 2.3 ─────────────────────────────────────────────────────────────────────
export function sharedKv(g:Stage, b:Clock) {
  const f = b.frame;
  const base = clamp(f/18);
  g.camera(mix(1, 1.025, ramp(f, at(b, 'packing'), 900)), 0, 0, [960, 460]);

  // Top headline equation: H_q = 128 → H_kv = 1.
  const hqA = on(b, 'hq', 16), hkvA = on(b, 'hkv', 16);
  ink(g, 'Shared-KV Multi-Query Attention · 共享键值多查询注意力', 110, 88, 28, Math.max(base*.8, on(b, 'shared', 30)), P.white, 'left');
  tex(g, `${vHq} = 128`, 110, 146, 44, {align:'left', a:hqA, write:on(b, 'hq', 42), glow:8*hqA});
  tex(g, `\\longrightarrow\\; ${vHkv} = 1`, 110+texW(`${vHq} = 128`, 44)+20, 146, 44, {
    align:'left', a:hkvA, write:on(b, 'hkv', 42), glow:10*hkvA,
  });

  // Left-to-center: 128 query heads converging onto ONE shared 256-D vector c_j.
  const QX = 120, QY0 = 216, QY1 = 758, LINES = 32;
  const CX = 860, CY = 490, CW = 84, CH = 240;
  const qOn = Math.max(base*.45, on(b, 'q128', 36));
  const conv = on(b, 'share', 50);

  // Subtle vertical band representing all 128 query heads (grouped into 32 luminous rays).
  g.gradRect([QX, QY0, 26, QY1-QY0], P.cyan, P.blue, {dir:'y', a:qOn*.9, line:P.white, st:1.2, glow:8});
  for (let i = 0; i < LINES; i++) {
    const u = i/(LINES-1);
    const y0 = mix(QY0+8, QY1-8, u);
    const y1 = mix(CY-CH*.44, CY+CH*.44, u);
    const t = ramp(f, at(b, 'q128')+i*2, 42);
    const bright = i%4 === 0 ? .85 : .32;
    g.bezier([QX+28, y0], [450, y0], [560, y1], [CX-6, y1], i%4 === 0 ? P.cyan : P.blue, {
      st:i%4 === 0 ? 2.2 : 1.1, a:qOn*bright*mix(.4, 1, conv), t:Math.max(base*.4, t), glow:i%4 === 0 ? 6 : 0,
    });
    if (i%4 === 0 && conv > .3) {
      const p = hPath([QX+28, y0], [CX-6, y1], 24);
      stream(g, f, at(b, 'share')+i*5, p, 92, 1, P.cyan, conv*.9, 5);
    }
  }
  ink(g, '128 Query Heads', QX, 796, 24, qOn, P.cyan, 'left');
  ink(g, '128 个查询头', QX, 836, 20, qOn, P.gloss, 'left');

  // One shared 256-D vector column c_j.
  const cjA = Math.max(base*.35, on(b, 'one', 36));
  g.gradRect([CX, CY-CH/2, CW, CH], P.green, P.cyan, {dir:'y', a:cjA*.92, line:P.white, st:1.8, glow:16*on(b, 'cj', 30)});
  for (let r = 1; r < 8; r++) g.line([CX+2, CY-CH/2+r*CH/8, CX+CW-2, CY-CH/2+r*CH/8], P.white, .8, .35*cjA);
  tex(g, `${vCj}`, CX+CW/2, CY, 40, {a:on(b, 'cj', 24), color:P.bg});
  tex(g, `${vCj} \\in \\mathbb{R}^{256}`, CX+CW/2, CY-CH/2-38, 34, {
    a:on(b, 'dim', 16), write:on(b, 'dim', 44), glow:8*on(b, 'cj', 30),
  });
  ink(g, 'Shared K & V Source · 键值同源', CX+CW/2, CY+CH/2+34, 22, on(b, 'keys', 30), P.green);
  // Dual K & V badges branching softly right of c_j.
  const kvA = on(b, 'keys', 30);
  const kvV = on(b, 'values', 30);
  if (kvA > 0) {
    hRibbon(g, CX+CW, [CY-CH/2+12, CY-12], CX+CW+116, [CY-100, CY-44], P.cyan, {a:kvA*.8, fillAlpha:.22, t:kvA});
    tex(g, vKj, CX+CW+146, CY-72, 34, {a:kvA, align:'left', glow:8});
  }
  if (kvV > 0) {
    hRibbon(g, CX+CW, [CY+12, CY+CH/2-12], CX+CW+116, [CY+44, CY+100], P.green, {a:kvV*.8, fillAlpha:.22, t:kvV});
    tex(g, vVj, CX+CW+146, CY+72, 34, {a:kvV, align:'left', glow:8});
  }

  // Right theater: 4× KV memory collapse & >10× arithmetic intensity lift.
  const RX = 1170, RW = 600;
  const cutA = on(b, 'packing', 36), shrink = ramp(f, at(b, 'cuts'), 90);
  ink(g, 'Per-Token KV Cache · 单词元 KV 显存', RX, 198, 22, cutA, P.white, 'left');
  // MSA v1 baseline bar (4×).
  intervals(g, [RX, 238, RW, 44], 4, cutA*dimTo(1-shrink, .32), {
    c1:P.orange, c2:P.coral, hi1:P.coral, hi2:P.orange, base:.72,
  });
  ink(g, 'MSA v1 (4×)', RX+RW, 198, 20, cutA*dimTo(1-shrink, .4), P.coral, 'right');
  // MSA2 Shared-KV collapses smoothly from RW down to RW/4 (1×) via zoomRibbon!
  const wNow = mix(RW, RW/4, shrink);
  g.zoomRibbon([RX, RX+RW, 282], [RX, RX+wNow, 344], P.green, {
    fill2:P.cyan, line:P.green, st:1.4, a:.6*cutA*on(b, 'cuts', 24), fillAlpha:.16, t:on(b, 'cuts', 45),
  });
  g.gradRect([RX, 344, wNow, 48], P.cyan, P.green, {a:cutA*on(b, 'cuts', 24), line:P.white, st:1.5, glow:14*on(b, 'x4', 30)});
  ink(g, '1×', RX+wNow/2, 368, 24, on(b, 'x4', 30), P.bg, 'center', 'number', 700);
  tex(g, `4\\times\\;\\text{Smaller}`, RX+RW/4+32, 368, 38, {
    align:'left', a:on(b, 'x4', 16), write:on(b, 'x4', 44), color:P.gold, glow:12,
  });

  // Arithmetic intensity lift (>10×).
  const liftA = on(b, 'lifts', 36), liftT = ramp(f, at(b, 'lifts'), 120);
  ink(g, 'Arithmetic Intensity · 核函数算术强度', RX, 470, 24, liftA, P.white, 'left');
  const GX = RX, GY = 656, GW = RW, GH = 150;
  g.line([GX, GY, GX+GW, GY], P.axis, 1.5, liftA, false, true);
  g.line([GX, GY, GX, GY-GH], P.axis, 1.5, liftA, false, true);
  const curve:XY[] = Array.from({length:33}, (_, i) => {
    const u = i/32;
    return [GX+GW*u, GY-GH*(.08+.86*Math.pow(u, 2.2))];
  });
  const nPts = Math.max(2, Math.floor(2+30*liftT));
  const shown = curve.slice(0, nPts);
  g.poly([...shown, [shown[shown.length-1][0], GY], [GX, GY]], {fill:P.green, fill2:P.bg, a:liftA, fillAlpha:.22});
  g.path(shown, P.green, 4, liftA, true, false, 12);
  const tip = shown[shown.length-1];
  g.dot(tip[0], tip[1], 9, P.gold, liftA, true, 14);
  tex(g, '> 10\\times', GX+GW-26, GY-GH+14, 42, {
    align:'right', a:on(b, 'magnitude', 16), write:on(b, 'magnitude', 40), color:P.gold, glow:12,
  });

  // Bottom twin bonuses.
  const amA = on(b, 'amortizes', 30), trA = on(b, 'trims', 30);
  check(g, RX+12, 744, 22, P.cyan, amA);
  ink(g, 'Amortizes Softmax Cost · 摊薄 Softmax', RX+44, 744, 24, amA, P.white, 'left');
  check(g, RX+12, 796, 22, P.green, trA);
  ink(g, 'Trims Backward Traffic · 缩减反向流量', RX+44, 796, 24, trA, P.white, 'left');
}

// ── 2.4 (QUESTION) ──────────────────────────────────────────────────────────
// Keep x ∈ [850, 1070], y > 740 completely clear for the 3.0s gold countdown arc!
export function voRope(g:Stage, b:Clock) {
  const f = b.frame;
  const base = clamp(f/18);

  // Header.
  ink(g, 'The VO-RoPE Quantization Trap · 低精度旋转抵消难题', 960, 74, 34, Math.max(base*.85, on(b, 'snag', 30)), P.white);

  // Left/Center-Left: 3D Perspective RoPE Rotary Plane (makeCam3D, slow graceful turn).
  const yaw = mix(-.78, -.44, lin(f, 0, b.row.frames));
  const cam = makeCam3D({yaw, pitch:.44, dist:6.6, cx:540, cy:460, scale:980, target:[0, 0, .35]});
  drawGrid3D(g, cam, {xRange:[-1.8, 1.8], yRange:[-1.8, 1.8], stepX:.6, stepY:.6, a:.28*base, borderAlpha:.75*base});
  drawAxes3D(g, cam, {xRange:[-1.8, 2.05], yRange:[-1.8, 2.05], zRange:[0, 1.65], origin:[-1.8, -1.8, 0], ticks:0, a:.8*base});

  // Base vector c_j along +X on the rotary plane.
  const rLen = 1.48;
  const ang = 1.08*ramp(f, at(b, 'rope'), 75);
  const o2 = proj(cam, [0, 0, 0]);
  const cEnd = proj(cam, [rLen, 0, 0]);
  g.line([o2[0], o2[1], cEnd[0], cEnd[1]], P.green, 4, base, true, true, false, 10);
  g.dot(cEnd[0], cEnd[1], 7, P.green, base, true, 8);

  // Forward RoPE rotation arc R_j and rotated key vector R_j c_j.
  const ropeA = on(b, 'rope', 30);
  const rEnd3:Vec3 = [rLen*Math.cos(ang), rLen*Math.sin(ang), 0];
  const rEnd = proj(cam, rEnd3);
  if (ropeA > 0) {
    const fArc:Vec3[] = Array.from({length:28}, (_, i) => {
      const q = ang*i/27;
      return [rLen*Math.cos(q), rLen*Math.sin(q), .01] as Vec3;
    });
    drawCurve3D(g, cam, fArc, P.orange, {st:3.5, a:ropeA, glow:10, main:true});
    g.line([o2[0], o2[1], rEnd[0], rEnd[1]], P.cyan, 4, ropeA, true, true, false, 10);
    g.dot(rEnd[0], rEnd[1], 8, P.cyan, ropeA, true, 10);
  }

  // Ideal VO-RoPE inverse rotation R_j^{-1} sweeps smoothly back toward c_j.
  const invT = ramp(f, at(b, 'inversely'), 90);
  const invA = on(b, 'vorope', 30);
  const brkA = on(b, 'brk', 36);
  if (invA > 0 && invT > 0) {
    const iArc:Vec3[] = Array.from({length:28}, (_, i) => {
      const q = mix(ang, 0, invT*i/27);
      return [1.22*Math.cos(q), 1.22*Math.sin(q), .04] as Vec3;
    });
    drawCurve3D(g, cam, iArc, P.purple, {st:3, a:invA*dimTo(1-brkA, .45), dashed:true, glow:8});
  }

  // BF16 / FP8 Quantization snap grid + giant vertical Outlier Channel spike + missed inverse landing!
  const qSnap = on(b, 'bf16', 36);
  if (qSnap > 0) {
    // Coarse discrete quantization lattice dots on the rotary plane.
    for (let gx = -1.2; gx <= 1.21; gx += .6) {
      for (let gy = -1.2; gy <= 1.21; gy += .6) {
        const p = proj(cam, [gx, gy, 0]);
        g.dot(p[0], p[1], 3.2, P.coral, .48*qSnap);
      }
    }
    // Giant vertical outlier channel spike at the rotated point.
    const spikeTop = proj(cam, [rEnd3[0], rEnd3[1], 1.42*qSnap]);
    g.line([rEnd[0], rEnd[1], spikeTop[0], spikeTop[1]], P.coral, 4.5, qSnap, true, true, false, 14);
    g.dot(spikeTop[0], spikeTop[1], 8, P.coral, qSnap, true, 14);

    // Quantized point Q(R_j c_j) snapped off the circle → inverse rotation misses c_j!
    const q3:Vec3 = [1.2, 1.2, 0];
    const qp = proj(cam, q3);
    g.line([rEnd[0], rEnd[1], qp[0], qp[1]], P.coral, 2.5, qSnap, false, false, true);
    g.dot(qp[0], qp[1], 8, P.coral, qSnap, true, 12);

    // Rotate q3 back by -ang → lands at err3 ≠ [rLen, 0, 0]!
    const err3:Vec3 = [
      q3[0]*Math.cos(-ang)-q3[1]*Math.sin(-ang),
      q3[0]*Math.sin(-ang)+q3[1]*Math.cos(-ang),
      0,
    ];
    const errArc:Vec3[] = Array.from({length:28}, (_, i) => {
      const q = -ang*i/27;
      return [
        q3[0]*Math.cos(q)-q3[1]*Math.sin(q),
        q3[0]*Math.sin(q)+q3[1]*Math.cos(q),
        .03,
      ] as Vec3;
    });
    drawCurve3D(g, cam, errArc, P.coral, {st:3.5, a:on(b, 'fp8', 36), glow:12, main:true});
    const ep = proj(cam, err3);
    g.dot(ep[0], ep[1], 9, P.gold, on(b, 'fp8', 36), true, 14);
    // Residual error vector between true c_j and R_j^{-1} Q(R_j c_j).
    g.line([cEnd[0], cEnd[1], ep[0], ep[1]], P.gold, 3.5, on(b, 'fp8', 36), true, true, false, 12);
  }

  // Margin call-outs with thin leader lines (zero overlap with 3D plane, clear of bottom center!).
  const call = (s:string, lx:number, ly:number, sx:number, sy:number, p:Vec3, a:number, color:string, align:'left'|'center'|'right'='center') => {
    if (a <= 0) return;
    const [tx, ty] = proj(cam, p);
    ink(g, s, lx, ly, 22, a, color, align);
    g.line([sx, sy, tx, ty], color, 1.4, .75*a);
    g.dot(tx, ty, 4, color, a);
  };
  call('Original Vector · 原向量', 150, 686, 220, 666, [rLen, 0, 0], base, P.green, 'left');
  call('Rotated Key · 旋转键', 150, 214, 260, 230, rEnd3, ropeA, P.cyan, 'left');
  call('Outlier + Quantization · 离群舍入', 540, 144, 540, 168, [rEnd3[0], rEnd3[1], 1.38], qSnap, P.coral, 'center');
  call('Residual Error · 残差失真', 150, 742, 340, 730, [1.68, -.46, 0], on(b, 'fp8', 36), P.gold, 'left');

  // Right derivation column (x = 1040..1800, safely clear of bottom-center countdown!).
  const RX = 1070;
  g.line([RX-22, 474, 1740, 474], P.axis, 1.4, .45*base, false, true);
  // Step 1: Key rotation & value position leakage.
  const leakA = on(b, 'leaks', 24);
  g.data([RX-22, 168, 6, 120], P.cyan, Math.max(base*.35, on(b, 'rope', 24)), 8);
  tex(g, `${vKj} = ${vRj}\\,${vCj}`, RX, 198, 44, {align:'left', a:on(b, 'rope', 16), write:on(b, 'rope', 44)});
  ink(g, 'Position Leakage in V · 位置相位泄漏', RX, 268, 24, leakA, P.coral, 'left');

  // Step 2: Ideal VO-RoPE cancellation.
  const exactA = on(b, 'exact', 16), exactDim = dimTo(1-brkA, .48);
  g.data([RX-22, 330, 6, 114], P.purple, on(b, 'vorope', 24)*exactDim, 8);
  ink(g, 'VO-RoPE · Exact Arithmetic (精确算术)', RX, 348, 24, on(b, 'vorope', 30)*exactDim, P.purple, 'left');
  tex(g, `${vRj}^{-1}\\,${vRj}\\,${vCj} = ${vCj}`, RX, 412, 46, {
    align:'left', a:exactA*exactDim, write:on(b, 'exact', 48), glow:8*on(b, 'identity', 30)*(1-brkA),
  });
  check(g, RX+texW(`${vRj}^{-1}\\,${vRj}\\,${vCj} = ${vCj}`, 46)+36, 412, 22, P.green, on(b, 'identity', 24)*exactDim);

  // Step 3: Low-precision BF16/FP8 breakage + Question climax.
  const qBoxA = on(b, 'brk', 20);
  g.data([RX-22, 496, 6, 152], P.coral, qBoxA, 10);
  ink(g, 'BF16 / FP8 Low Precision · 低精度训练', RX, 514, 26, on(b, 'bf16', 24), P.coral, 'left');
  const trapLatex = `${vRj}^{-1}\\,${col(P.coral, 'Q')}(${vRj}\\,${vCj}) \\;${col(P.gold, '\\neq')}\\; ${vCj}`;
  tex(g, trapLatex, RX, 586, 52, {
    align:'left', a:qBoxA, write:on(b, 'brk', 52), glow:14*on(b, 'fp8', 30),
  });
  const selfA = on(b, 'self', 24);
  tex(g, `\\text{At } ${col(P.gold, 'j = i')} \\;:\\; \\text{Why Does Cancellation Break?}`, RX, 678, 32, {
    align:'left', a:selfA, write:on(b, 'self', 48), color:P.gold, glow:12*on(b, 'j', 24),
  });
  ink(g, '自注意位置 j = i 为何悄悄崩坏？', RX, 728, 26, on(b, 'j', 24), P.gold, 'left');
}

// ── 2.5 (PAPER SLICE 1/3) ───────────────────────────────────────────────────
export function eqOne(g:Stage, b:Clock) {
  const f = b.frame, a = clamp(f/16);
  g.paper([110, 108, 1700, 762], a);

  // Header & citation.
  ink(g, '§2.1 · VO-RoPE 低精度舍入误差与 Eq 1 去旋转 Value', 158, 158, 32, a, P.bg, 'left', 'anchor', 700);
  ink(g, 'Rotary-Free Value Reveal', 1762, 158, 24, a, P.axis, 'right');
  g.line([158, 192, 1762, 192], P.axis, 1.2, .45*a);

  // Top-Left: Outlier channel inside a rotary pair under BF16/FP8 mantissa grid.
  const topDim = dimTo(1-on(b, 'eq1', 45), .45);
  const bx = 176, by = 224;
  ink(g, 'Rotary Pair + Outlier Channel · 旋转成对离群通道', bx, by-4, 22, on(b, 'when', 30)*a*topDim, P.bg, 'left', 'anchor', 700);
  // Two channels: one massive outlier (coral) + one small signal (blue).
  const outA = on(b, 'outlier', 30)*a*topDim;
  const rndA = on(b, 'rounding', 30)*a*topDim;
  g.line([bx, by+186, bx+660, by+186], P.bg, 1.5, a*topDim, false, true);
  // Pre-quantization tall outlier bar + small partner bar.
  g.data([bx+48, by+72, 56, 114], P.coral, .9*outA);
  g.data([bx+118, by+160, 56, 26], P.blue, .9*outA);
  ink(g, 'Outlier', bx+76, by+52, 20, outA, P.coral);
  ink(g, 'Normal', bx+146, by+206, 20, outA, P.blue);
  // Coarse BF16/FP8 quantization gate in the middle.
  g.line([bx+220, by+118, bx+308, by+118], P.bg, 2.5, outA, true);
  g.rect([bx+316, by+62, 118, 116], P.coral, 2.2, rndA, true, true);
  ink(g, 'BF16/FP8', bx+375, by+104, 22, rndA, P.coral, 'center', 'number', 700);
  ink(g, '舍入截断', bx+375, by+142, 20, rndA, P.bg);
  g.line([bx+442, by+118, bx+512, by+118], P.bg, 2.5, rndA, true);
  // Post-inverse: small partner destroyed!
  const undA = on(b, 'inverse', 30)*a*topDim;
  g.data([bx+526, by+58, 56, 120], P.coral, .85*undA);
  g.rect([bx+596, by+152, 56, 26], P.coral, 2, undA, false, true);
  cross(g, bx+624, by+165, 11, P.coral, undA);
  ink(g, 'Lost · 失真', bx+624, by+198, 20, undA, P.coral);

  // Top-Right: Relative Value gradient error spiking at self-attention j = i.
  const gx = 980, gy = 224, gw = 740, gh = 178;
  const errA = on(b, 'error', 36)*a*topDim;
  ink(g, 'Value Gradient Relative Error · 末尾词元梯度相对误差', gx, gy+12, 22, errA, P.bg, 'left', 'anchor', 700);
  g.line([gx, gy+gh, gx+gw, gy+gh], P.bg, 1.8, errA, false, true);
  g.line([gx, gy+gh, gx, gy+42], P.bg, 1.8, errA, false, true);
  const errCurve:XY[] = Array.from({length:36}, (_, k) => {
    const u = k/35;
    const spike = .08+.86*Math.pow(u, 6.5);
    return [gx+gw*u, gy+gh-(gh-50)*spike];
  });
  const eGrow = ramp(f, at(b, 'self'), 80);
  if (eGrow > 0) {
    const nE = Math.max(2, Math.floor(2+33*eGrow));
    const sub = errCurve.slice(0, nE);
    g.poly([...sub, [sub[sub.length-1][0], gy+gh], [gx, gy+gh]], {fill:P.coral, fill2:P.paper, a:errA, fillAlpha:.35});
    g.path(sub, P.coral, 3.5, errA, true);
  }
  const peak = errCurve[35];
  g.dot(peak[0], peak[1], 8, P.coral, on(b, 'jeqi', 24)*topDim, true);
  tex(g, 'j = i', peak[0]-12, gy+gh+24, 26, {align:'right', a:on(b, 'jeqi', 24)*topDim, color:P.coral});
  ink(g, 'Trailing Token Spike · 自注意尖峰', peak[0]-26, peak[1]+10, 22, on(b, 'trailing', 24)*topDim, P.coral, 'right');

  // Divider between diagnosis (top) and Eq 1 cure (bottom).
  const eqA = on(b, 'eq1', 28)*a;
  g.line([158, 456, 1762, 456], P.axis, 1.5, .6*eqA);

  // Bottom half: Eq 1 — Clean slice of the single 256-D shared vector c_j.
  ink(g, 'Eq 1 · Rotary-Free Value Design (去旋转 192 维 Value)', 158, 488, 26, eqA, P.bg, 'left', 'anchor', 700);
  const SX = 176, SY = 532, SW = 680, SH = 62;
  const w64 = SW*.25, w192 = SW*.75;
  const d64A = on(b, 'd64', 30)*a, d192A = on(b, 'd192', 30)*a;
  // c_j = [ c_j^R (64) | c_j^N (192) ].
  g.data([SX, SY, w64, SH], P.orange, .88*Math.max(eqA*.5, d64A));
  g.data([SX+w64, SY, w192, SH], P.green, .88*Math.max(eqA*.5, d192A));
  g.rect([SX, SY, SW, SH], P.bg, 2, eqA, true);
  g.line([SX+w64, SY, SX+w64, SY+SH], P.bg, 2, eqA);
  tex(g, 'c_{j}^{R}\\;(64)', SX+w64/2, SY+SH/2, 26, {a:Math.max(eqA*.6, d64A), color:P.bg});
  tex(g, 'c_{j}^{N}\\;(192)', SX+w64+w192/2, SY+SH/2, 28, {a:Math.max(eqA*.6, d192A), color:P.bg});
  ink(g, 'RoPE Only on 64 Dims', SX+w64/2, SY+SH+28, 20, on(b, 'rope', 24)*a, P.orange);
  ink(g, '192 Non-Rotary Dims · 纯非旋转子空间', SX+w64+w192/2, SY+SH+28, 22, on(b, 'nonrot', 24)*a, P.bg);

  // S-ribbons down to Key (full 256) and Value (192 only).
  const keyA = on(b, 'd256', 30)*a, valA = on(b, 'values', 30)*a;
  g.zoomRibbon([SX, SX+SW, SY+SH+48], [SX, SX+SW, 700], P.blue, {
    fill2:P.cyan, line:P.blue, st:1.4, a:.45*keyA, fillAlpha:.14, t:keyA,
  });
  g.data([SX, 700, w64, 44], P.orange, .88*keyA);
  g.data([SX+w64, 700, w192, 44], P.blue, .85*keyA);
  g.rect([SX, 700, SW, 44], P.bg, 1.6, keyA, true);
  ink(g, 'Full 256-D Key', SX+SW/2, 722, 22, keyA, P.white, 'center', 'anchor', 700);

  g.data([SX+w64, 764, w192, 44], P.green, .92*valA);
  g.rect([SX+w64, 764, w192, 44], P.bg, 1.8, valA, true);
  ink(g, 'Pure 192-D Rotary-Free Value', SX+w64+w192/2, 786, 22, valA, P.bg, 'center', 'anchor', 700);

  // Right side: Crisp Eq 1 LaTeX written in archival ink + palette accents.
  const EX = 948;
  const eq1K = `k_{j} = [\\,${col(P.orange, 'R_{j}\\,c_{j}^{R}')}\\,;\\; ${col(P.blue, 'c_{j}^{N}')}\\,] \\in \\mathbb{R}^{256}`;
  const eq1V = `v_{j} = ${col(P.green, 'c_{j}^{N}')} \\in \\mathbb{R}^{192}`;
  tex(g, `c_{j} = [\\,${col(P.orange, 'c_{j}^{R}')}\\,;\\; ${col(P.green, 'c_{j}^{N}')}\\,] \\in \\mathbb{R}^{256}`, EX, 548, 36, {
    align:'left', a:eqA, write:on(b, 'eq1', 44), color:P.bg,
  });
  tex(g, eq1K, EX, 636, 38, {
    align:'left', a:on(b, 'd256', 16)*a, write:on(b, 'd256', 44), color:P.bg,
  });
  tex(g, eq1V, EX, 722, 44, {
    align:'left', a:on(b, 'd192', 16)*a, write:on(b, 'd192', 44), color:P.bg,
  });

  // Zero-extra-byte victory bar.
  const zA = on(b, 'zero', 30)*a;
  check(g, EX+12, 796, 22, P.green, zA);
  ink(g, 'Zero Inverse RoPE · Zero Outlier Truncation · +0 B KV', EX+44, 796, 24, zA, P.bg, 'left', 'anchor', 700);
  ink(g, 'MiniMax-M4 §2.1 · Fig 3 & Eq 1', 1762, 846, 18, a, P.bg, 'right', 'source');
}
