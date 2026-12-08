// Act 2.3–2.5: Shared-KV MQA 128→1 fan-in, 3D VO-RoPE rounding trap (question), and archival Paper Card #1 (Eq 1).
import {drawAxes3D, drawCurve3D, drawGrid3D, drawSurface3D, makeCam3D, type Cam3D, type Vec3} from '../../cinema3d';
import {PAPER_INK} from '../../paper-texture';
import {
  Clock, Stage, P, at, braceH, braceV, check, clamp, col, cross, crossGradBox, dimTo, glideRect,
  gradBox, hPath, ink, lin, matteBox, mix, on, ramp, stream, surroundingRect, tex, texW, trace,
  vCj, vHkv, vHq, vKj, vRj, vVj, type Bounds, type XY,
} from './kit';

const proj = (cam:Cam3D, p:Vec3):XY => { const q = cam.project(p); return [q.x, q.y]; };

// ── 2.3 · Shared-KV MQA (128 Query Heads → 1 Shared 256-D Vector) ───────────
export function sharedKv(g:Stage, b:Clock) {
  const f = b.frame;
  const base = clamp(f/20);

  // Top centered floating mathematical identity directly on pure black (no slide header!).
  const hqA = Math.max(base*.8, on(b, 'hq', 20));
  const hkvA = on(b, 'hkv', 20);
  const dimA = on(b, 'dim', 20);
  const wLeft = texW(`H_{q} = 128`, 40);
  const wMid = texW(`\\longrightarrow\\; H_{kv} = 1`, 40);
  const wDim = texW(`,\\quad c_{j} \\in \\mathbb{R}^{256}`, 36);
  const topX = 960-(wLeft+wMid+wDim+50)/2;
  tex(g, `${vHq} = 128`, topX, 92, 40, {align:'left', a:hqA, write:Math.max(clamp(f/42), on(b, 'hq', 40))});
  tex(g, `\\longrightarrow\\; ${vHkv} = 1`, topX+wLeft+18, 92, 40, {
    align:'left', a:hkvA, write:on(b, 'hkv', 42),
  });
  tex(g, `,\\quad ${vCj} \\in \\mathbb{R}^{256}`, topX+wLeft+wMid+32, 92, 36, {
    align:'left', a:dimA, write:on(b, 'dim', 42),
  });
  // Gliding 1.5px Manim term frame: H_q=128 → H_kv=1 → c_j ∈ R^256!
  const bHq:Bounds = [topX-10, 62, wLeft+20, 60];
  const bHkv:Bounds = [topX+wLeft+60, 62, wMid-40, 60];
  const bDim:Bounds = [topX+wLeft+wMid+56, 62, wDim-18, 60];
  const g1 = on(b, 'hkv', 36), g2 = on(b, 'dim', 36), gOut = 1-on(b, 'packing', 36);
  if (hqA > .005 && gOut > .005) {
    const m01:Bounds = [mix(bHq[0], bHkv[0], g1), 62, mix(bHq[2], bHkv[2], g1), 60];
    glideRect(g, m01, bDim, g2, P.gold, hqA*gOut*.78, 1.5);
  }

  // Left-to-center: 128 query heads fanning cleanly into ONE matte shared 256-D vector c_j.
  const QX = 176, QY0 = 210, QY1 = 746, LINES = 32;
  const CX = 768, CY = 478, CW = 74, CH = 264;
  const qOn = Math.max(base*.55, on(b, 'q128', 36));
  const conv = on(b, 'share', 48);

  // Slim luminous query head column (H_q = 128).
  gradBox(g, [QX, QY0, 22, QY1-QY0], P.blue, P.lightCyan, qOn, {dir:'y', fillAlpha:.88, edge:P.white, st:1.25, main:true});
  for (let i = 0; i < LINES; i++) {
    const u = i/(LINES-1);
    const y0 = mix(QY0+8, QY1-8, u);
    const y1 = mix(CY-CH*.44, CY+CH*.44, u);
    const t = ramp(f, at(b, 'q128')+i*2, 40);
    const major = i%4 === 0;
    g.bezier([QX+24, y0], [430, y0], [520, y1], [CX-6, y1], major ? P.cyan : P.blue, {
      st:major ? 1.8 : .95, a:qOn*(major ? .82 : .28)*mix(.45, 1, conv), t:Math.max(base*.45, t),
    });
    if (major && conv > .35) {
      stream(g, f, at(b, 'share')+i*5, hPath([QX+24, y0], [CX-6, y1], 24), 96, 1, P.cyan, conv*.88, 4.5);
    }
  }
  ink(g, '128 Query Heads', QX, 784, 22, qOn, P.cyan, 'left');

  // One shared luminous 256-D vector column c_j (c_j floats cleanly ABOVE column on pure black — zero line-thru!).
  const cjA = Math.max(base*.4, on(b, 'one', 36));
  gradBox(g, [CX, CY-CH/2, CW, CH], P.blue, P.green, cjA, {dir:'y', fillAlpha:.90, edge:P.white, st:1.4, main:true});
  for (let r = 1; r < 8; r++) g.line([CX+2, CY-CH/2+r*CH/8, CX+CW-2, CY-CH/2+r*CH/8], P.white, .8, .35*cjA);
  const cjLabA = Math.max(cjA*.65, on(b, 'cj', 24));
  tex(g, `${vCj}`, CX+CW/2, CY-CH/2-30, 36, {a:cjLabA, color:P.green});
  surroundingRect(g, [CX+CW/2-28, CY-CH/2-54, 56, 46], P.green, on(b, 'cj', 30)*(1-on(b, 'packing', 36))*.8, 1.5);
  braceV(g, CY-CH/2, CY+CH/2, CX-14, -1, P.gloss, on(b, 'dim', 30)*.8, 14);
  ink(g, '256-D', CX-42, CY, 20, on(b, 'dim', 30), P.gloss, 'right', 'number');
  ink(g, 'Shared K & V', CX+CW/2, CY+CH/2+34, 20, on(b, 'keys', 30), P.green);

  // Clean outgoing K and V vector arrows (no bulky ribbons!).
  const kvK = on(b, 'keys', 30), kvV = on(b, 'values', 30);
  if (kvK > .005) {
    g.bezier([CX+CW+4, CY-CH*.24], [CX+CW+48, CY-CH*.24], [CX+CW+56, CY-72], [CX+CW+96, CY-72], P.cyan, {
      st:2.2, a:kvK, t:kvK, arrow:true,
    });
    tex(g, vKj, CX+CW+114, CY-72, 32, {a:kvK, align:'left'});
  }
  if (kvV > .005) {
    g.bezier([CX+CW+4, CY+CH*.24], [CX+CW+48, CY+CH*.24], [CX+CW+56, CY+72], [CX+CW+96, CY+72], P.green, {
      st:2.2, a:kvV, t:kvV, arrow:true,
    });
    tex(g, vVj, CX+CW+114, CY+72, 32, {a:kvV, align:'left'});
  }

  // ── RIGHT-UPPER: Physical 4-column KV Footprint collapsing into 1 crisp shared column! ──
  const RX = 1140, RY = 216, COL_W = 86, COL_H = 158, GAP = 30;
  const cutA = on(b, 'packing', 36);
  const shrink = ramp(f, at(b, 'cuts'), 96);
  const x4A = on(b, 'x4', 28);
  if (cutA > .005) {
    ink(g, 'Per-Token KV', RX, RY-28, 22, cutA, P.gloss, 'left');
    // Subtle ghost footprints of the 3 eliminated columns once collapsed.
    for (let i = 1; i < 4; i++) {
      const gx = RX+i*(COL_W+GAP);
      g.rect([gx, RY, COL_W, COL_H], P.axis, 1.2, cutA*shrink*.42, false, true);
    }
    // 4 luminous columns physically slide into column 0 and smoothly crossfade coral→orange → cyan→green!
    for (let i = 3; i >= 0; i--) {
      const startX = RX+i*(COL_W+GAP);
      const curX = mix(startX, RX, shrink);
      const colA = i === 0 ? cutA : cutA*(1-shrink*.82);
      crossGradBox(g, [curX, RY, COL_W, COL_H], [P.coral, P.orange], [P.cyan, P.green], shrink, colA, {
        dir:'y', fillAlpha:.90, edge:P.white, st:1.35, main:true,
      });
    }
    ink(g, '1×', RX+COL_W/2, RY+COL_H/2, 26, x4A, P.bg, 'center', 'number', 700);
    braceH(g, RX, RX+4*COL_W+3*GAP, RY+COL_H+12, 1, P.axis, cutA*dimTo(1-shrink, .45), 14);
    ink(g, 'MSA v1 (4×)', RX+2*COL_W+1.5*GAP, RY+COL_H+44, 20, cutA*dimTo(1-shrink, .38), P.coral);

    const x4Tex = `4\\times\\;\\text{Smaller}`;
    const x4W = texW(x4Tex, 36);
    tex(g, x4Tex, RX+COL_W+44, RY+COL_H/2, 36, {
      align:'left', a:x4A, write:on(b, 'x4', 44), color:P.gold,
    });
    surroundingRect(g, [RX+COL_W+32, RY+COL_H/2-28, x4W+24, 56], P.gold, x4A*.85, 1.5);
  }

  // ── RIGHT-LOWER: Clean hairline Arithmetic Intensity curve (continuous float trace!) ──
  const liftA = on(b, 'lifts', 36), liftT = ramp(f, at(b, 'lifts'), 110);
  if (liftA > .005) {
    const GX = RX, GY = 668, GW = 540, GH = 156;
    ink(g, 'Arithmetic Intensity', GX, GY-GH-26, 22, liftA, P.gloss, 'left');
    g.line([GX, GY, GX+GW, GY], P.axis, 1.4, liftA, false, true);
    g.line([GX, GY, GX, GY-GH], P.axis, 1.4, liftA, false, true);
    const fullCurve:XY[] = Array.from({length:41}, (_, i) => {
      const u = i/40;
      return [GX+GW*u, GY-GH*(.08+.86*Math.pow(u, 2.2))];
    });
    const shown = trace(fullCurve, liftT);
    if (shown.length >= 2) {
      g.poly([...shown, [shown[shown.length-1][0], GY], [GX, GY]], {fill:P.green, fill2:P.cyan, a:liftA, fillAlpha:.24, main:false});
      g.path(shown, P.green, 3, liftA, true);
      const tip = shown[shown.length-1];
      g.dot(tip[0], tip[1], 6.5, P.gold, liftA, true);
    }
    tex(g, '> 10\\times', GX+GW-42, GY-GH+12, 40, {
      align:'right', a:on(b, 'magnitude', 18), write:on(b, 'magnitude', 40), color:P.gold,
    });
  }

  // Concise bottom bonuses (no cards).
  const amA = on(b, 'amortizes', 30), trA = on(b, 'trims', 30);
  check(g, RX+10, 742, 20, P.cyan, amA);
  ink(g, 'Amortized Softmax', RX+38, 742, 22, amA, P.white, 'left');
  check(g, RX+10, 788, 20, P.green, trA);
  ink(g, 'Less Backward Traffic', RX+38, 788, 22, trA, P.white, 'left');
}

// ── 2.4 (QUESTION) · VO-RoPE Rounding Trap ──────────────────────────────────
// Keep x ∈ [840, 1080], y > 730 and y > 885 completely clear for the 3.0s gold countdown arc!
export function voRope(g:Stage, b:Clock) {
  const f = b.frame;
  const base = clamp(f/20);

  // Top centered floating mathematical equation on pure black (strict 10f non-overlap breath!).
  const exactA = on(b, 'exact', 20);
  const brkF = at(b, 'brk');
  const idOut = 1-ramp(f, brkF-22, 22);
  const brkA = ramp(f, brkF+10, 24);
  const idLatex = `${vRj}^{-1}\\,${vRj}\\,${vCj} = ${vCj}`;
  const trapLatex = `${vRj}^{-1}\\,${col(P.coral, 'Q')}(${vRj}\\,${vCj}) \\;${col(P.gold, '\\neq')}\\; ${vCj}`;

  // Clean fade-out completes 10 frames BEFORE broken inequality fades & writes in (0 overlap!).
  tex(g, idLatex, 960, 84, 42, {a:exactA*idOut, write:on(b, 'exact', 46)});
  tex(g, trapLatex, 960, 84, 46, {a:brkA, write:ramp(f, brkF+10, 46)});
  const tw = texW(`R_{j}^{-1}\\,Q(R_{j}\\,c_{j}) \\;\\neq\\; c_{j}`, 46);
  surroundingRect(g, [960-tw/2-22, 48, tw+44, 72], P.gold, on(b, 'fp8', 30)*.9, 1.6);

  // Left-Center: Luminous dual-tone shaded 3D RoPE rotary plane (makeCam3D + drawSurface3D).
  const yaw = mix(-.76, -.46, lin(f, 0, b.row.frames));
  const cam = makeCam3D({yaw, pitch:.44, dist:6.6, cx:530, cy:456, scale:960, target:[0, 0, .32]});
  drawSurface3D(g, cam, (_u, _v) => 0, [-1.8, 1.8], [-1.8, 1.8], {
    nu:12, nv:12, color:P.blue, color2:P.lightCyan, wireColor:P.cyan, wireSt:.55,
    a:.32*base, shadeStrength:.42,
    opacityFn:(u, v, _z, shade) => clamp((.16+.22*Math.exp(-(u*u+v*v)/2.4))*shade)*base,
    main:true,
  });
  drawGrid3D(g, cam, {
    xRange:[-1.8, 1.8], yRange:[-1.8, 1.8], stepX:.6, stepY:.6,
    color:P.blue, borderColor:P.lightCyan, a:.34*base, borderAlpha:.78*base, st:1.1, main:true,
  });
  drawAxes3D(g, cam, {
    xRange:[-1.8, 2.0], yRange:[-1.8, 2.0], zRange:[0, 1.75],
    origin:[-1.8, -1.8, 0], ticks:0, color:P.lightCyan, a:.74*base, st:1.7, main:true,
  });

  // Base vector c_j along +X on the rotary plane.
  const rLen = 1.48;
  const ang = 1.08*ramp(f, at(b, 'rope'), 75);
  const o2 = proj(cam, [0, 0, 0]);
  const cEnd = proj(cam, [rLen, 0, 0]);
  g.line([o2[0], o2[1], cEnd[0], cEnd[1]], P.green, 3.4, base, true, true);
  g.dot(cEnd[0], cEnd[1], 6, P.green, base, true);

  // Forward RoPE rotation arc R_j, dual-tone swept sector, and rotated key vector R_j c_j.
  const ropeA = on(b, 'rope', 30);
  const rEnd3:Vec3 = [rLen*Math.cos(ang), rLen*Math.sin(ang), 0];
  const rEnd = proj(cam, rEnd3);
  if (ropeA > .005) {
    const fArc:Vec3[] = Array.from({length:28}, (_, i) => {
      const q = ang*i/27;
      return [rLen*Math.cos(q), rLen*Math.sin(q), .01] as Vec3;
    });
    if (ang > .02) {
      const wedge:XY[] = [o2, ...fArc.map(p => proj(cam, p))];
      g.poly(wedge, {fill:P.cyan, fill2:P.blue, a:ropeA, fillAlpha:.22, main:false});
    }
    drawCurve3D(g, cam, fArc, P.orange, {st:3.0, a:ropeA, main:true});
    g.line([o2[0], o2[1], rEnd[0], rEnd[1]], P.cyan, 3.4, ropeA, true, true);
    // Restrained focal accent bead (glow = 6 on the active rotated key tip ONLY).
    g.dot(rEnd[0], rEnd[1], 7.5, P.cyan, ropeA, true, 6);
    g.dot(rEnd[0], rEnd[1], 2.8, P.white, ropeA, true);
  }

  // Ideal VO-RoPE inverse rotation R_j^{-1} sweeps smoothly back toward c_j.
  const invT = ramp(f, at(b, 'inversely'), 88);
  const invA = on(b, 'vorope', 30);
  if (invA > .005 && invT > .005) {
    const iArc:Vec3[] = Array.from({length:28}, (_, i) => {
      const q = mix(ang, 0, invT*i/27);
      return [1.22*Math.cos(q), 1.22*Math.sin(q), .04] as Vec3;
    });
    drawCurve3D(g, cam, iArc, P.purple, {st:2.4, a:invA*dimTo(1-brkA, .28), dashed:true});
  }

  // BF16 / FP8 Quantization lattice + vertical outlier spike + missed inverse landing!
  const qSnap = on(b, 'bf16', 36);
  const fp8A = on(b, 'fp8', 36);
  if (qSnap > .005) {
    for (let gx = -1.2; gx <= 1.21; gx += .6) {
      for (let gy = -1.2; gy <= 1.21; gy += .6) {
        const p = proj(cam, [gx, gy, 0]);
        g.dot(p[0], p[1], 2.8, P.coral, .46*qSnap);
      }
    }
    const spikeTop = proj(cam, [rEnd3[0], rEnd3[1], 1.38*qSnap]);
    g.line([rEnd[0], rEnd[1], spikeTop[0], spikeTop[1]], P.coral, 3.6, qSnap, true, true);
    g.dot(spikeTop[0], spikeTop[1], 6.5, P.coral, qSnap, true);

    const q3:Vec3 = [1.2, 1.2, 0];
    const qp = proj(cam, q3);
    g.line([rEnd[0], rEnd[1], qp[0], qp[1]], P.coral, 2.2, qSnap, false, false, true);
    g.dot(qp[0], qp[1], 6.5, P.coral, qSnap, true);

    const err3:Vec3 = [
      q3[0]*Math.cos(-ang)-q3[1]*Math.sin(-ang),
      q3[0]*Math.sin(-ang)+q3[1]*Math.cos(-ang),
      0,
    ];
    const errArc:Vec3[] = Array.from({length:28}, (_, i) => {
      const q = -ang*i/27;
      return [q3[0]*Math.cos(q)-q3[1]*Math.sin(q), q3[0]*Math.sin(q)+q3[1]*Math.cos(q), .03] as Vec3;
    });
    drawCurve3D(g, cam, errArc, P.coral, {st:3, a:fp8A, main:true});
    const ep = proj(cam, err3);
    if (fp8A > .005) {
      g.poly([o2, cEnd, ep], {fill:P.gold, fill2:P.orange, a:fp8A, fillAlpha:.22, main:false});
    }
    g.dot(ep[0], ep[1], 7, P.gold, fp8A, true);
    g.line([cEnd[0], cEnd[1], ep[0], ep[1]], P.gold, 3, fp8A, true, true);
  }

  // Crisp margin callouts with thin leader hairlines (never crossing bottom center!).
  const call = (s:string, lx:number, ly:number, sx:number, sy:number, p:Vec3, a:number, color:string, align:'left'|'center'|'right'='left') => {
    if (a <= .005) return;
    const [tx, ty] = proj(cam, p);
    ink(g, s, lx, ly, 20, a, color, align);
    g.line([sx, sy, tx, ty], color, 1.2, .68*a);
    g.dot(tx, ty, 3.5, color, a);
  };
  call('Original Vector', 100, 676, 250, 656, [rLen, 0, 0], base, P.green, 'left');
  call('Rotated Key', 100, 224, 240, 240, rEnd3, ropeA, P.cyan, 'left');
  call('Outlier Rounding', 530, 166, 530, 188, [rEnd3[0], rEnd3[1], 1.36], qSnap, P.coral, 'center');
  call('Residual Error', 100, 728, 286, 716, [1.66, -.44, 0], fp8A, P.gold, 'left');

  // Right derivation column floating directly on #000000 (ZERO boxes, ZERO accent stripes, clear of countdown!).
  const RX = 1090;
  const leakA = on(b, 'leaks', 28);
  const step1Dim = dimTo(1-invA*.55, .28);
  tex(g, `${vKj} = ${vRj}\\,${vCj}`, RX, 224, 40, {align:'left', a:on(b, 'rope', 20)*step1Dim, write:on(b, 'rope', 44)});
  ink(g, 'Phase Leakage', RX, 282, 22, leakA*step1Dim, P.coral, 'left');

  const exactDim = dimTo(1-brkA, .24);
  ink(g, 'VO-RoPE Exact', RX, 366, 22, invA*exactDim, P.purple, 'left');
  tex(g, idLatex, RX, 424, 40, {align:'left', a:exactA*exactDim, write:on(b, 'exact', 46)});
  const idW = texW(`R_{j}^{-1}\\,R_{j}\\,c_{j} = c_{j}`, 40);
  surroundingRect(g, [RX-12, 394, idW+24, 60], P.purple, on(b, 'identity', 28)*(1-brkA)*.78, 1.5);
  check(g, RX+idW+30, 424, 20, P.green, on(b, 'identity', 24)*exactDim);

  g.line([RX, 492, 1740, 492], P.axis, 1.1, .45*Math.max(base*.4, brkA), false, true);

  ink(g, 'BF16 / FP8 Training', RX, 540, 24, qSnap, P.coral, 'left');
  const selfA = on(b, 'self', 28);
  tex(g, `\\text{At } ${col(P.gold, 'j = i')}:`, RX, 610, 34, {
    align:'left', a:selfA, write:on(b, 'self', 36), color:P.gold,
  });
  ink(g, 'Why Does Cancellation Break?', RX, 668, 30, on(b, 'j', 24), P.gold, 'left', 'anchor', 700);
}

// ── 2.5 · PAPER CARD #1 of 3 (Museum Textbook Style · Eq 1 Rotary-Free Value) ─
export function eqOne(g:Stage, b:Clock) {
  const f = b.frame, a = clamp(f/20);
  // Warm 300gsm archival cotton paper sheet with generous >= 64px inner margins, zero neon!
  g.paper([110, 108, 1700, 758], a);

  // Subtle textbook section running label & citation (no heavy slide bar).
  g.watercolor([172, 152, 238, 8], PAPER_INK.prussianWash, {a:a*.72, t:clamp(f/36), style:'underline', seed:250});
  ink(g, '§2.1  Rotary-Free Value', 178, 142, 22, a*.84, PAPER_INK.sepia, 'left', 'source');
  ink(g, 'MiniMax-M4 §2.1  (Fig 3, Eq 1)', 1742, 838, 18, a*.78, PAPER_INK.sepia, 'right', 'source');

  // ── UPPER HALF: Why VO-RoPE Fails (dims cleanly to 0.24 once Eq 1 arrives) ──
  const eqA = on(b, 'eq1', 36);
  const topDim = dimTo(1-eqA, .24);

  // Upper-Left: Rotary pair (outlier + normal) passing through BF16/FP8 rounding gate.
  const bx = 180, by = 186;
  const outA = on(b, 'outlier', 30)*a*topDim;
  const rndA = on(b, 'rounding', 30)*a*topDim;
  const undA = on(b, 'inverse', 30)*a*topDim;
  ink(g, 'Rotary Pair', bx, by, 22, on(b, 'when', 30)*a*topDim, PAPER_INK.carbon, 'left', 'anchor', 700);
  g.line([bx, by+188, bx+640, by+188], PAPER_INK.carbon, 1.4, a*topDim, false, true);

  // Pre-quantization: tall outlier (coral) + small partner (blue).
  matteBox(g, [bx+36, by+70, 52, 118], P.coral, outA, {fillAlpha:.86, edge:PAPER_INK.carbon, st:1.2, main:true});
  matteBox(g, [bx+102, by+162, 52, 26], P.blue, outA, {fillAlpha:.86, edge:PAPER_INK.carbon, st:1.2, main:true});
  ink(g, 'Outlier', bx+62, by+50, 20, outA, PAPER_INK.vermilion);
  ink(g, 'Normal', bx+128, by+210, 20, outA, PAPER_INK.prussian);

  // Dashed BF16/FP8 rounding gate.
  g.line([bx+194, by+124, bx+280, by+124], PAPER_INK.carbon, 2, outA, true);
  g.watercolor([bx+292, by+76, 120, 96], PAPER_INK.vermilionWash, {a:rndA*.55, t:on(b, 'rounding', 36), style:'wash', seed:253});
  g.rect([bx+290, by+74, 124, 100], PAPER_INK.vermilion, 1.8, rndA, true, true);
  ink(g, 'BF16 / FP8', bx+352, by+112, 20, rndA, PAPER_INK.vermilion, 'center', 'number', 700);
  ink(g, 'Rounding', bx+352, by+148, 20, rndA, PAPER_INK.carbon);
  g.line([bx+424, by+124, bx+494, by+124], PAPER_INK.carbon, 2, rndA, true);

  // Post-inverse: small partner irreversibly destroyed!
  matteBox(g, [bx+506, by+66, 52, 122], P.coral, undA, {fillAlpha:.82, edge:PAPER_INK.carbon, st:1.2, main:true});
  g.rect([bx+572, by+162, 52, 26], PAPER_INK.vermilion, 1.6, undA, false, true);
  cross(g, bx+598, by+175, 10, PAPER_INK.vermilion, undA);
  ink(g, 'Corrupted', bx+598, by+210, 20, undA, PAPER_INK.vermilion);

  // Upper-Right: Archival-ink relative Value gradient error spiking at j = i (smooth float trace!).
  const gx = 960, gy = 186, gw = 760, gh = 188;
  const errA = on(b, 'error', 36)*a*topDim;
  ink(g, 'Value Grad Error', gx, gy, 22, errA, PAPER_INK.carbon, 'left', 'anchor', 700);
  g.line([gx, gy+gh, gx+gw, gy+gh], PAPER_INK.carbon, 1.5, errA, false, true);
  g.line([gx, gy+gh, gx, gy+36], PAPER_INK.carbon, 1.5, errA, false, true);
  const errCurve:XY[] = Array.from({length:41}, (_, k) => {
    const u = k/40;
    const spike = .08+.86*Math.pow(u, 6.5);
    return [gx+gw*u, gy+gh-(gh-44)*spike];
  });
  const eGrow = ramp(f, at(b, 'self'), 80);
  const shownE = trace(errCurve, eGrow);
  if (shownE.length >= 2) {
    g.poly([...shownE, [shownE[shownE.length-1][0], gy+gh], [gx, gy+gh]], {fill:P.coral, a:errA, fillAlpha:.22, main:false});
    g.path(shownE, PAPER_INK.vermilion, 3, errA, true);
  }
  const peak = errCurve[40];
  g.dot(peak[0], peak[1], 7, PAPER_INK.vermilion, on(b, 'jeqi', 24)*topDim, true);
  tex(g, 'j = i', peak[0]-8, gy+gh+24, 24, {align:'right', a:on(b, 'jeqi', 24)*topDim, color:PAPER_INK.vermilion});
  ink(g, 'Self-Attn Spike', peak[0]-22, peak[1]+10, 20, on(b, 'trailing', 24)*topDim, PAPER_INK.vermilion, 'right');

  // Archival double booktabs rule separating problem diagnosis from Eq 1 solution.
  g.booktabsRule(178, 1742, 428, PAPER_INK.faintRule, {a:eqA*a*.85, t:on(b, 'eq1', 42), double:true});

  // ── LOWER HALF: Eq 1 — Clean 256-D Split into 64 RoPE + 192 Untouched Value ──
  const SX = 180, SY = 502, SW = 660, SH = 56;
  const w64 = SW*.25, w192 = SW*.75;
  const d64A = on(b, 'd64', 30)*a;
  const d192A = on(b, 'd192', 30)*a;
  const splitGap = 14*on(b, 'd64', 44);

  // Single 256-D bar physically cleaving cleanly into 64 orange (RoPE) + 192 green (Non-Rotary) with Manim curly braces!
  const x64a = SX, x64b = SX+w64-splitGap*.3;
  const x192a = SX+w64+splitGap*.7, x192b = SX+SW;
  matteBox(g, [x64a, SY, x64b-x64a, SH], P.orange, Math.max(eqA*.55, d64A)*a, {fillAlpha:.86, edge:PAPER_INK.carbon, st:1.5, main:true});
  matteBox(g, [x192a, SY, x192b-x192a, SH], P.green, Math.max(eqA*.55, d192A)*a, {fillAlpha:.86, edge:PAPER_INK.carbon, st:1.5, main:true});
  tex(g, 'c_{j}^{R}\\;(64)', (x64a+x64b)/2, SY+SH/2, 24, {a:Math.max(eqA*.6, d64A)*a, color:PAPER_INK.carbon});
  tex(g, 'c_{j}^{N}\\;(192)', (x192a+x192b)/2, SY+SH/2, 26, {a:Math.max(eqA*.6, d192A)*a, color:PAPER_INK.carbon});
  braceH(g, x64a, x64b, SY-6, -1, PAPER_INK.ochre, on(b, 'rope', 28)*a, 12);
  braceH(g, x192a, x192b, SY-6, -1, PAPER_INK.emerald, on(b, 'nonrot', 28)*a, 12);
  ink(g, '64 RoPE', (x64a+x64b)/2, SY-36, 20, on(b, 'rope', 24)*a, PAPER_INK.ochre);
  ink(g, '192 Non-Rotary', (x192a+x192b)/2, SY-36, 20, on(b, 'nonrot', 24)*a, PAPER_INK.emerald);

  // Clean vertical drop lines into Full 256-D Key and Pure 192-D Rotary-Free Value!
  const keyA = on(b, 'd256', 30)*a, valA = on(b, 'values', 30)*a;
  if (keyA > .005) {
    g.line([SX+w64/2, SY+SH+4, SX+w64/2, 624], PAPER_INK.ochre, 1.8, keyA, true);
    g.line([SX+w64+w192*.25, SY+SH+4, SX+w64+w192*.25, 624], PAPER_INK.prussian, 1.8, keyA, true);
    matteBox(g, [SX, 632, w64, 46], P.orange, keyA, {fillAlpha:.86, edge:PAPER_INK.carbon, st:1.4, main:true});
    matteBox(g, [SX+w64, 632, w192, 46], P.blue, keyA, {fillAlpha:.82, edge:PAPER_INK.carbon, st:1.4, main:true});
    ink(g, 'Full 256-D Key', SX+SW/2, 655, 22, keyA, PAPER_INK.carbon, 'center', 'anchor', 700);
  }
  if (valA > .005) {
    g.line([SX+w64+w192*.65, SY+SH+4, SX+w64+w192*.65, 720], PAPER_INK.emerald, 2.2, valA, true);
    matteBox(g, [SX+w64, 728, w192, 48], P.green, valA, {fillAlpha:.90, edge:PAPER_INK.carbon, st:1.6, main:true});
    ink(g, '192-D Rotary-Free Value', SX+w64+w192/2, 752, 22, valA, PAPER_INK.carbon, 'center', 'anchor', 700);
  }

  // Lower-Right: Crisp archival-ink Eq 1 LaTeX with translucent emerald watercolor highlight & gliding frame!
  const EX = 948;
  const eq1C = `c_{j} = [\\,${col(PAPER_INK.ochre, 'c_{j}^{R}')}\\,;\\; ${col(PAPER_INK.emerald, 'c_{j}^{N}')}\\,] \\in \\mathbb{R}^{256}`;
  const eq1K = `k_{j} = [\\,${col(PAPER_INK.ochre, 'R_{j}\\,c_{j}^{R}')}\\,;\\; ${col(PAPER_INK.prussian, 'c_{j}^{N}')}\\,] \\in \\mathbb{R}^{256}`;
  const eq1V = `v_{j} = ${col(PAPER_INK.emerald, 'c_{j}^{N}')} \\in \\mathbb{R}^{192}`;
  const d256A = on(b, 'd256', 24)*a;
  const cw = texW(`c_{j} = [\\,c_{j}^{R}\\,;\\; c_{j}^{N}\\,] \\in \\mathbb{R}^{256}`, 34);
  const kw = texW(`k_{j} = [\\,R_{j}\\,c_{j}^{R}\\,;\\; c_{j}^{N}\\,] \\in \\mathbb{R}^{256}`, 36);
  const vw = texW(`v_{j} = c_{j}^{N} \\in \\mathbb{R}^{192}`, 42);
  g.watercolor([EX-12, 676, vw+24, 56], PAPER_INK.emeraldWash, {a:d192A*.88, t:on(b, 'd192', 44), style:'wash', seed:251});
  tex(g, eq1C, EX, 522, 34, {align:'left', a:eqA*a, write:on(b, 'eq1', 44), color:PAPER_INK.carbon});
  tex(g, eq1K, EX, 610, 36, {align:'left', a:on(b, 'd256', 18)*a, write:on(b, 'd256', 44), color:PAPER_INK.carbon});
  tex(g, eq1V, EX, 704, 42, {align:'left', a:d192A, write:on(b, 'd192', 44), color:PAPER_INK.carbon});
  const bc:Bounds = [EX-14, 494, cw+28, 56];
  const bk:Bounds = [EX-14, 580, kw+28, 58];
  const bv:Bounds = [EX-14, 672, vw+28, 64];
  const midCK:Bounds = [EX-14, mix(bc[1], bk[1], d256A), mix(bc[2], bk[2], d256A), mix(bc[3], bk[3], d256A)];
  glideRect(g, midCK, bv, d192A, PAPER_INK.emerald, eqA*a*.85, 1.6);

  const zA = on(b, 'zero', 30)*a;
  g.watercolor([EX+32, 792, 286, 8], PAPER_INK.emeraldWash, {a:zA*.85, t:on(b, 'zero', 36), style:'underline', seed:252});
  check(g, EX+10, 782, 20, PAPER_INK.emerald, zA);
  ink(g, 'Zero Inverse RoPE (+0 B KV)', EX+38, 782, 22, zA, PAPER_INK.carbon, 'left', 'anchor', 700);
}
