// CS229-L16 Act 2 (Scenes 11-15): GQA Shared KV, Question #1, Asymmetric Memory, Ratio Examples, Matrix Formalization.
// 100% True 3B1B v4 Gold Standard (Pure English Canvas, Zero CJK, Zero Clutter, Zero Camera Jitter).
import {makeCam3D, drawGrid3D} from '../../cinema3d';
import {drawGlowDot, drawRing, on, off, phaseSwap, safeText} from '../../kit';
import {Clock, Stage, clamp, ease, mix, type Point} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {bezierPoint, drawBox3D, drawSpanBracket, drawWireBox3D, ramp} from './helpers';

// ---------------------------------------------------------------------------
// s11: Grouped-Query Attention — Shared KV Idea (n_h = 8 -> n_g = 2)
// ---------------------------------------------------------------------------
export function s11_gqa_shared_kv_idea(g: Stage, b: Clock): void {
  const enter = b.intro(0.5);
  const exit = b.exit(0.35);
  const env = enter * exit;

  const tGqa = on(b, 'intro_gqa', 44);
  const tMha = on(b, 'mha_private', 48);
  const tKeepQ = on(b, 'keep_q', 44);
  const tSlash = on(b, 'slash_kv', 66);
  const tDiv = on(b, 'ng_divides', 44);
  const tPart = on(b, 'partition', 56);

  // Understated pure-English stage caption (zero box/pill)
  safeText(g, 'Grouped-Query Attention', 960, 62, 30, 'anchor', {
    color: P.white,
    a: env * mix(0.65, 1, tGqa),
  });
  safeText(g, 'Ainslie et al., 2023 · Qwen · DeepSeek', 960, 96, 19, 'source', {
    color: P.gloss,
    a: env * tGqa * 0.85,
  });

  // Top bank: n_h = 8 distinct glowing cyan query tracks (Q_1 .. Q_8)
  const qCount = 8;
  const qW = 148;
  const qH = 74;
  const qY = 208;
  // Slightly widen the center gap between Q_1..Q_4 and Q_5..Q_8 when partitioned
  const qCenters: number[] = [];
  for (let i = 0; i < qCount; i++) {
    const baseX = 225 + i * 210;
    const shift = (i < 4 ? -28 : 28) * tPart;
    qCenters.push(baseX + shift);
  }

  // Top span brace for n_h = 8 query heads
  drawSpanBracket(g, qCenters[0] - qW * 0.5, qCenters[7] + qW * 0.5, 178, -1, P.cyan, env * mix(0.45, 0.95, tKeepQ), {
    depth: 13,
    st: 2.2,
    glow: tKeepQ * 6,
  });
  g.tex(`\\textcolor{${P.cyan}}{n_h = 8} \\; \\text{Query Heads}`, 960, 142, 26, 'formula', {
    a: env * mix(0.55, 1, tKeepQ),
    write: 1,
  });

  // Draw the 8 cyan query tracks
  for (let i = 0; i < qCount; i++) {
    const cx = qCenters[i];
    const x0 = cx - qW * 0.5;
    const itemA = env * ramp(b.frame, 18 + i * 9, 28);
    const qGlow = mix(4, 14, tKeepQ);
    g.gradRect([x0, qY, qW, qH], P.blue, P.cyan, {
      dir: 'y',
      line: P.lightCyan,
      st: mix(1.4, 2.2, tKeepQ),
      a: itemA * 0.92,
      glow: qGlow,
      main: true,
    });
    g.tex(`Q_{${i + 1}}`, cx, qY + qH * 0.5 + 2, 28, 'formula', {
      color: P.white,
      a: itemA,
      write: 1,
    });
  }

  // Group span brackets under Q_1..Q_4 and Q_5..Q_8
  if (tPart > 0.01) {
    drawSpanBracket(g, qCenters[0] - qW * 0.48, qCenters[3] + qW * 0.48, qY + qH + 14, 1, P.gold, env * tPart * 0.88, {
      depth: 11,
      st: 2,
    });
    drawSpanBracket(g, qCenters[4] - qW * 0.48, qCenters[7] + qW * 0.48, qY + qH + 14, 1, P.green, env * tPart * 0.88, {
      depth: 11,
      st: 2,
    });
  }

  // Lower bank: transitions smoothly from 8 private KV blocks -> 2 wide shared KV group rails
  const kvY = 556;
  const kvH = 148;
  const g1Left = 220;
  const g1Right = 890;
  const g2Left = 1030;
  const g2Right = 1700;

  // Phase 1: 8 private KV tracks (fade out smoothly as they converge during tSlash)
  const privA = env * mix(0.7, 1, tMha) * (1 - ease((tSlash - 0.12) / 0.72));
  if (privA > 0.01) {
    for (let i = 0; i < qCount; i++) {
      const grp = i < 4 ? 0 : 1;
      const targetCenter = grp === 0 ? (g1Left + g1Right) * 0.5 : (g2Left + g2Right) * 0.5;
      const startCenter = 225 + i * 210;
      const cx = mix(startCenter, targetCenter, ease(tSlash * 0.85));
      const w = mix(148, 175, tSlash);
      const x0 = cx - w * 0.5;
      // 1-to-1 vertical lines from Q_i to private K_i, V_i
      g.line([qCenters[i], qY + qH + 4, cx, kvY - 6], P.gloss, 2.0, privA * 0.75, true, false);
      g.gradRect([x0, kvY, w, 66], P.gold, P.orange, {
        dir: 'x',
        line: P.gold,
        st: 1.4,
        a: privA * 0.88,
        main: true,
      });
      g.gradRect([x0, kvY + 76, w, 66], P.green, P.blue, {
        dir: 'x',
        line: P.green,
        st: 1.4,
        a: privA * 0.88,
        main: true,
      });
      g.tex(`K_{${i + 1}}`, cx, kvY + 34, 24, 'formula', {color: P.bg, a: privA, write: 1});
      g.tex(`V_{${i + 1}}`, cx, kvY + 110, 24, 'formula', {color: P.bg, a: privA, write: 1});
    }
  }

  // Phase 2: 2 shared KV group rails (fade in smoothly as tSlash completes)
  const sharedA = env * ease((tSlash - 0.25) / 0.65);
  if (sharedA > 0.01) {
    const groups = [
      {left: g1Left, right: g1Right, idx: 1, accent: P.gold, qIndices: [0, 1, 2, 3]},
      {left: g2Left, right: g2Right, idx: 2, accent: P.green, qIndices: [4, 5, 6, 7]},
    ];

    for (const grp of groups) {
      const gx = grp.left;
      const gw = grp.right - grp.left;
      const gcx = (grp.left + grp.right) * 0.5;
      const qSpanLeft = qCenters[grp.qIndices[0]] - qW * 0.42;
      const qSpanRight = qCenters[grp.qIndices[3]] + qW * 0.42;

      // Converging luminous zoomRibbon funnel linking 4 query heads -> 1 shared KV rail
      g.zoomRibbon(
        [qSpanLeft, qSpanRight, qY + qH + 26],
        [gx + 28, grp.right - 28, kvY - 10],
        P.cyan,
        {
          fill2: grp.accent,
          line: P.lightCyan,
          st: 1.6,
          a: sharedA * mix(0.55, 0.92, tPart),
          fillAlpha: 0.22,
          t: mix(0.35, 1, tPart),
          glow: 8 * tPart,
          main: true,
        },
      );

      // Individual curved bezier filaments from each Q_i to the shared rail
      for (let k = 0; k < grp.qIndices.length; k++) {
        const qi = grp.qIndices[k];
        const p0: Point = [qCenters[qi], qY + qH + 26];
        const tx = mix(gx + 95, grp.right - 95, k / 3);
        const p1: Point = [tx, kvY - 8];
        const c1: Point = [p0[0], mix(p0[1], p1[1], 0.48)];
        const c2: Point = [p1[0], mix(p0[1], p1[1], 0.62)];
        g.bezier(p0, c1, c2, p1, P.lightCyan, {
          st: 2.2,
          a: sharedA * mix(0.55, 0.95, tPart),
          t: clamp(tSlash * 1.1),
          arrow: true,
          glow: 6 * tPart,
        });

        // Traveling luminous data bead along the filament during partition
        if (tPart > 0.2 && b.frame < 2520) {
          const u = ((b.frame - 2124) / 72 + k * 0.22) % 1;
          if (u >= 0 && u <= 1) {
            const pt = bezierPoint(p0, c1, c2, p1, u);
            drawGlowDot(g, pt[0], pt[1], 5.2, grp.accent, {
              a: sharedA * tPart * Math.sin(u * Math.PI),
              glow: 10,
            });
          }
        }
      }

      // Shared K rail (gold) & shared V rail (green)
      g.gradRect([gx, kvY, gw, 66], P.gold, P.orange, {
        dir: 'x',
        line: P.gold,
        st: 2.0,
        a: sharedA * 0.94,
        glow: 10,
        main: true,
      });
      g.gradRect([gx, kvY + 80, gw, 66], P.green, P.blue, {
        dir: 'x',
        line: P.green,
        st: 2.0,
        a: sharedA * 0.94,
        glow: 8,
        main: true,
      });

      g.tex(`\\text{Shared } K_{${grp.idx}}`, gcx, kvY + 34, 28, 'formula', {
        color: P.bg,
        a: sharedA,
        write: 1,
      });
      g.tex(`\\text{Shared } V_{${grp.idx}}`, gcx, kvY + 114, 28, 'formula', {
        color: P.bg,
        a: sharedA,
        write: 1,
      });
    }

    // Bottom span brace & divisibility equation
    drawSpanBracket(g, g1Left, g2Right, kvY + kvH + 18, 1, P.gold, sharedA * 0.9, {
      depth: 12,
      st: 2.2,
    });
    g.tex(`\\textcolor{${P.gold}}{n_g = 2} \\; \\text{KV Groups} \\qquad (\\textcolor{${P.gold}}{n_g} \\mid \\textcolor{${P.cyan}}{n_h})`, 960, 798, 30, 'formula', {
      a: sharedA * tDiv,
      write: on(b, 'ng_divides', 44),
    });
  }
  // Before slashing KV, show MHA 8-rail label smoothly fading out before shared groups appear
  const [mhaLabelOutA] = phaseSwap(tSlash);
  if (privA * mhaLabelOutA > 0.01) {
    g.tex(`\\textcolor{${P.gold}}{8} \\; \\text{Private } (K_i, V_i) \\text{ Sequences}`, 960, 772, 28, 'formula', {
      a: privA * mhaLabelOutA * 0.9,
      write: 1,
    });
  }
}

// ---------------------------------------------------------------------------
// s12: Question Scene #1 — Why Shrink K & V, Not Q? (180f Golden Countdown)
// STRICT CLEARANCE: all marks stay in y <= 740 so (880..1040, 770..885) is spotless!
// ---------------------------------------------------------------------------
export function s12_why_shrink_kv_not_q_question(g: Stage, b: Clock): void {
  // Question scene freezes at shot.frames - 1 during the 180f golden countdown hold;
  // never fade out on b.exit() so the frozen visual stays 100% crisp during the 3s hold!
  const env = b.intro(0.45);

  const tDiag = on(b, 'asym_diagram', 44);
  const tQ = on(b, 'q_untouched', 44);
  const tCompress = on(b, 'focus', 58);
  const tEq = on(b, 'same_eq', 48);
  const tAsk = on(b, 'why_ask', 44);

  // Top self-attention symmetry formula (writes smoothly on `same_eq`)
  g.tex(
    `\\mathrm{Attention}(\\textcolor{${P.cyan}}{Q},\\,\\textcolor{${P.gold}}{K},\\,\\textcolor{${P.green}}{V}) = \\mathrm{softmax}\\!\\left(\\frac{\\textcolor{${P.cyan}}{Q}\\,\\textcolor{${P.gold}}{K}^\\top}{c}\\right)\\textcolor{${P.green}}{V}`,
    960,
    126,
    34,
    'formula',
    {
      a: env * tEq,
      write: on(b, 'same_eq', 48),
      glow: 6 * tEq,
    },
  );

  // Fulcrum & tilted balance beam (centered in upper canvas y <= 730)
  const fx = 960;
  const fy = 626;
  // Beam tilts slightly left-heavy (down on left, up on right) as KV compresses
  const tilt = mix(0, 0.085, tCompress);
  const halfBeam = 510;
  const leftEnd: Point = [fx - Math.cos(tilt) * halfBeam, fy + Math.sin(tilt) * halfBeam];
  const rightEnd: Point = [fx + Math.cos(tilt) * halfBeam, fy - Math.sin(tilt) * halfBeam];

  // Fulcrum triangle (strictly y <= 718)
  const beamA = env * mix(0.4, 1, tDiag);
  g.poly(
    [
      [fx, fy + 8],
      [fx - 46, 704],
      [fx + 46, 704],
    ],
    {
      fill: P.axis,
      line: P.gloss,
      st: 2.2,
      a: beamA * 0.72,
      fillAlpha: 0.35,
      main: true,
    },
  );
  g.line([fx - 96, 706, fx + 96, 706], P.gloss, 2.6, beamA * 0.85, false, true);

  // Balance beam & pivot jewel
  g.line([leftEnd[0], leftEnd[1], rightEnd[0], rightEnd[1]], P.white, 3.6, beamA, false, true, false, 6);
  drawGlowDot(g, fx, fy, 8, P.gold, {a: beamA, glow: 12});

  // Left Pan: n_h = 8 FULL cyan Query rails (completely untouched)
  const lPanCx = leftEnd[0];
  const lPanBaseY = leftEnd[1] - 18;
  const barW = 370;
  const barH = 26;
  const barGap = 11;

  g.line([lPanCx - barW * 0.54, lPanBaseY, lPanCx + barW * 0.54, lPanBaseY], P.cyan, 3.0, beamA * 0.9, false, true);
  for (let i = 0; i < 8; i++) {
    const by = lPanBaseY - 12 - (i + 1) * (barH + barGap) + barGap;
    g.gradRect([lPanCx - barW * 0.5, by, barW, barH], P.blue, P.cyan, {
      dir: 'x',
      line: P.lightCyan,
      st: 1.4,
      a: env * mix(0.55, 0.95, tQ),
      glow: 8 * tQ,
      main: true,
    });
  }
  safeText(g, 'Full Q Heads', lPanCx, 198, 28, 'anchor', {
    color: P.cyan,
    a: env * mix(0.65, 1, tQ),
    weight: 700,
  });
  g.tex(`\\textcolor{${P.cyan}}{n_h} \\; \\text{Query Rails}`, lPanCx, 234, 24, 'formula', {
    a: env * mix(0.65, 1, tQ),
    write: 1,
  });

  // Right Pan: K (gold) & V (green) rails compress from 8 -> 2
  const rPanCx = rightEnd[0];
  const rPanBaseY = rightEnd[1] - 18;
  g.line([rPanCx - barW * 0.54, rPanBaseY, rPanCx + barW * 0.54, rPanBaseY], P.gold, 3.0, beamA * 0.9, false, true);

  for (let i = 0; i < 8; i++) {
    const fullY = rPanBaseY - 12 - (i + 1) * (barH + barGap) + barGap;
    if (i < 2) {
      // Surviving n_g = 2 compressed K & V split bars
      const halfW = (barW - 14) * 0.5;
      g.gradRect([rPanCx - barW * 0.5, fullY, halfW, barH], P.gold, P.orange, {
        dir: 'x',
        line: P.gold,
        st: 1.6,
        a: env * 0.95,
        glow: 10 * tCompress,
        main: true,
      });
      g.gradRect([rPanCx + 7, fullY, halfW, barH], P.green, P.blue, {
        dir: 'x',
        line: P.green,
        st: 1.6,
        a: env * 0.95,
        glow: 8 * tCompress,
        main: true,
      });
    } else {
      // Removed 6 KV rows: fade solid fill out and leave crisp dashed freed-slot outline
      const solidA = env * (1 - tCompress) * 0.85;
      const ghostA = env * tCompress * 0.36;
      if (solidA > 0.01) {
        const halfW = (barW - 14) * 0.5;
        g.data([rPanCx - barW * 0.5, fullY, halfW, barH], P.gold, solidA);
        g.data([rPanCx + 7, fullY, halfW, barH], P.green, solidA);
      }
      if (ghostA > 0.01) {
        g.rect([rPanCx - barW * 0.5, fullY, barW, barH], P.axis, 1.5, ghostA, false, true);
      }
    }
  }

  safeText(g, 'Compressed K & V', rPanCx, 198, 28, 'anchor', {
    color: P.gold,
    a: env * mix(0.65, 1, tCompress),
    weight: 700,
  });
  g.tex(`\\textcolor{${P.gold}}{n_g} \\; \\text{Shared Groups}`, rPanCx, 234, 24, 'formula', {
    a: env * mix(0.65, 1, tCompress),
    write: 1,
  });

  // Central Socratic Question Ring (completely settled before freeze; y = 412, well above y = 740)
  const qRingA = env * tAsk;
  if (qRingA > 0.01) {
    drawRing(g, fx, 405, 56, P.gold, {st: 3.4, a: qRingA, glow: 16, main: true});
    drawRing(g, fx, 405, 70, P.gold, {st: 1.4, a: qRingA * 0.4, glow: 8});
    g.tex(`\\textcolor{${P.gold}}{?}`, fx, 408, 60, 'question', {a: qRingA, write: 1, glow: 12});

    // Clean comparison arrows from center question emblem to Q (left) and K,V (right)
    g.line([fx - 84, 405, lPanCx + barW * 0.5 + 22, 405], P.cyan, 2.4, qRingA * 0.88, true, false, true, 6);
    g.line([fx + 84, 405, rPanCx - barW * 0.5 - 22, 405], P.gold, 2.4, qRingA * 0.88, true, false, true, 6);

    safeText(g, 'Keep All', fx - 146, 376, 22, 'gloss', {color: P.lightCyan, a: qRingA});
    safeText(g, 'Shrink', fx + 146, 376, 22, 'gloss', {color: P.gold, a: qRingA});
  }
}

// ---------------------------------------------------------------------------
// s13: Asymmetric KV Memory Answer — 3D Decoding Footprint (1 Step of Q vs T Steps of K & V)
// ---------------------------------------------------------------------------
export function s13_asymmetric_kv_memory_answer(g: Stage, b: Clock): void {
  const enter = b.intro(0.45);
  const exit = b.exit(0.35);
  const env = enter * exit;

  const tPrefill = on(b, 'prefill', 44);
  const tDecode = on(b, 'decoding', 60);
  const tKvHist = on(b, 'kv_history', 56);
  const tShrinkKv = on(b, 'shrink_kv', 64);
  const tShrinkQ = on(b, 'shrink_q', 48);

  // Deterministic locked 3D perspective camera (zero sinusoidal oscillation!)
  const cam = makeCam3D({
    yaw: -0.54,
    pitch: 0.34,
    dist: 6.4,
    cx: 960,
    cy: 472,
    scale: 980,
    target: [0.15, 0, 0.72],
  });

  // Ground reference grid in 3D space
  drawGrid3D(g, cam, {
    xRange: [-2.6, 2.9],
    yRange: [-0.9, 0.9],
    z: 0,
    stepX: 0.55,
    stepY: 0.45,
    color: P.blue,
    borderColor: P.axis,
    a: env * 0.24,
    borderAlpha: 0.55,
    main: true,
  });

  // --- LEFT 3D ZONE: Query Tensor Q (Prefill T steps -> Decoding 1 razor-thin sliver q_t) ---
  // During prefill, ghost columns q_1..q_{t-1} appear, then smoothly vanish at decoding!
  const qPastA = env * tPrefill * (1 - tDecode);
  if (qPastA > 0.01) {
    for (let s = 0; s < 5; s++) {
      const sx0 = -2.35 + s * 0.16;
      drawBox3D(g, cam, sx0, sx0 + 0.12, -0.55, 0.55, 0, 1.55, P.blue, {
        line: P.lightCyan,
        st: 1.0,
        a: qPastA * 0.48,
        fillAlpha: 0.42,
        main: false,
      });
    }
  }

  // Discarded ghost outline during decoding
  const qGhostA = env * tDecode * 0.32;
  if (qGhostA > 0.01) {
    drawWireBox3D(g, cam, -2.35, -1.58, -0.55, 0.55, 0, 1.55, P.axis, qGhostA, {st: 1.2, dashed: true});
  }

  // Single current query slice q_t (1 x d_h x n_h): razor-thin cyan slab
  const qHeight = mix(1.55, 1.55, 1); // stays intact under GQA!
  drawBox3D(g, cam, -1.52, -1.36, -0.55, 0.55, 0, qHeight, P.cyan, {
    fill2: P.lightCyan,
    line: P.white,
    st: 1.8,
    a: env * 0.96,
    fillAlpha: 0.88,
    glow: 10,
    main: true,
  });

  // Brief coral highlight showing shrinking Q barely saves any footprint
  if (tShrinkQ > 0.01) {
    drawWireBox3D(g, cam, -1.54, -1.34, -0.58, 0.58, 0.45, 1.57, P.coral, env * tShrinkQ * 0.85, {
      st: 2.0,
      dashed: true,
    });
  }

  // --- RIGHT 3D ZONE: Massive Length-T KV Cache Prism (K gold + V green) ---
  // Extends dynamically along X as tKvHist rises, then compresses vertically (Z: 1.55 -> 0.42) on tShrinkKv!
  const kvLen = mix(1.45, 3.05, tKvHist);
  const kvX0 = -0.32;
  const kvX1 = kvX0 + kvLen;
  const fullZ = 1.55;
  const curZ = mix(fullZ, fullZ * 0.25, tShrinkKv);

  // Original full-height wireframe silhouette showing massive freed KV HBM memory
  if (tShrinkKv > 0.02) {
    drawWireBox3D(g, cam, kvX0, kvX1, -0.68, 0.68, curZ, fullZ, P.gold, env * tShrinkKv * 0.52, {
      st: 1.6,
      dashed: true,
      main: true,
    });
  }

  // K half (back Y in [0.06, 0.66]) in Gold/Orange + V half (front Y in [-0.66, -0.06]) in Green/Blue
  drawBox3D(g, cam, kvX0, kvX1, 0.06, 0.66, 0, curZ, P.gold, {
    fill2: P.orange,
    line: P.gold,
    st: 1.5,
    a: env * 0.92,
    fillAlpha: 0.82,
    glow: 8,
    main: true,
  });
  drawBox3D(g, cam, kvX0, kvX1, -0.66, -0.06, 0, curZ, P.green, {
    fill2: P.blue,
    line: P.green,
    st: 1.5,
    a: env * 0.92,
    fillAlpha: 0.82,
    glow: 6,
    main: true,
  });

  // Subtle time-step slice ticks along the K/V prism front face
  const slices = 8;
  for (let i = 1; i < slices; i++) {
    const sx = mix(kvX0, kvX1, i / slices);
    const pBot = cam.project([sx, -0.66, 0]);
    const pTop = cam.project([sx, -0.66, curZ]);
    if (pBot.visible && pTop.visible) {
      g.line([pBot.x, pBot.y, pTop.x, pTop.y], P.bg, 1.3, env * 0.55, false, false);
    }
  }

  // --- Clean Annotations & Dimensional Callouts ---
  // Left label: 1 Step of Q
  safeText(g, '1 Step of Q', 410, 124, 30, 'anchor', {color: P.cyan, a: env, weight: 700});
  g.tex(`\\textcolor{${P.cyan}}{q_t}: \\; 1 \\times d_h \\times n_h`, 410, 166, 28, 'formula', {
    a: env * mix(0.45, 1, tDecode),
    write: 1,
  });
  if (tShrinkQ > 0.01) {
    safeText(g, 'Negligible Memory Saved', 410, 212, 22, 'gloss', {color: P.coral, a: env * tShrinkQ});
  }

  // Right label: T Steps of K & V
  safeText(g, 'T Steps of K & V', 1350, 124, 30, 'anchor', {color: P.gold, a: env, weight: 700});
  const [outEqA, inEqA] = phaseSwap(tShrinkKv);
  if (outEqA > 0.01) {
    g.tex(`\\text{MHA Cache: } 2\\,T \\cdot d_h \\cdot \\textcolor{${P.gold}}{n_h}`, 1350, 166, 28, 'formula', {
      a: env * outEqA,
      write: 1,
    });
  }
  if (inEqA > 0.01) {
    g.tex(`\\text{GQA Cache: } 2\\,T \\cdot d_h \\cdot \\textcolor{${P.green}}{n_g} = \\frac{1}{\\tau}\\,\\text{MHA}`, 1350, 166, 28, 'formula', {
      a: env * inEqA,
      write: 1,
      glow: 6,
    });
  }

  // Bottom comparative memory bar meter (y = 755..845, well inside SAFE.bottom)
  const barY = 776;
  const barX0 = 260;
  const barMaxW = 1320;
  // Q footprint bar (tiny 18px sliver)
  safeText(g, 'Q Slice', barX0 - 20, barY + 11, 22, 'anchor', {color: P.cyan, a: env, align: 'right'});
  g.data([barX0, barY, 18, 22], P.cyan, env * 0.95, 8);
  g.tex(`O(1)`, barX0 + 46, barY + 11, 22, 'formula', {color: P.lightCyan, a: env, align: 'left', write: 1});

  // KV Cache footprint bar (giant bar collapsing by 1/tau on tShrinkKv)
  const kvBarY = 816;
  const kvFullW = barMaxW * mix(0.45, 1.0, tKvHist);
  const kvCurW = mix(kvFullW, kvFullW * 0.25, tShrinkKv);
  safeText(g, 'KV Cache', barX0 - 20, kvBarY + 13, 22, 'anchor', {color: P.gold, a: env, align: 'right'});
  g.rect([barX0, kvBarY, kvFullW, 26], P.axis, 1.5, env * 0.55, false, true);
  g.gradRect([barX0, kvBarY, kvCurW, 26], P.gold, P.green, {
    dir: 'x',
    line: P.gold,
    st: 1.5,
    a: env * 0.94,
    glow: 8,
    main: true,
  });
  const [otOutA, otInA] = phaseSwap(tShrinkKv);
  if (otOutA > 0.01) {
    g.tex(`O(T)`, barX0 + kvFullW + 24, kvBarY + 13, 24, 'formula', {
      color: P.gold,
      a: env * otOutA,
      align: 'left',
      write: 1,
    });
  }
  if (otInA > 0.01) {
    g.tex(`\\frac{1}{\\tau}\\,O(T)`, barX0 + kvFullW + 24, kvBarY + 13, 24, 'formula', {
      color: P.green,
      a: env * otInA,
      align: 'left',
      write: 1,
    });
  }
}

// ---------------------------------------------------------------------------
// s14: GQA Group Ratio Examples — tau = n_h / n_g (4->2 and 100->2 = 50x)
// ---------------------------------------------------------------------------
export function s14_gqa_group_ratio_examples(g: Stage, b: Clock): void {
  const enter = b.intro(0.45);
  const exit = b.exit(0.35);
  const env = enter * exit;

  const tDef = on(b, 'def_tau', 44);
  const tBoard = on(b, 'whiteboard', 50);
  const tScale = on(b, 'scale_100', 54);
  const tFifty = on(b, 'fifty_fold', 52);

  // Top Hero Ratio Definition
  g.tex(`\\textcolor{${P.gold}}{\\tau} = \\frac{\\textcolor{${P.cyan}}{n_h}}{\\textcolor{${P.green}}{n_g}}`, 960, 102, 46, 'formula', {
    a: env * tDef,
    write: on(b, 'def_tau', 44),
    glow: 10 * tDef,
  });

  // =========================================================================
  // UPPER TIER: Whiteboard Example (n_h = 4, n_g = 2, tau = 2)
  // Occupies lush centered stage before tScale, then glides smoothly upward!
  // =========================================================================
  const upA = env * mix(0.28, 1, tBoard);
  const upTopY = mix(240, 198, tScale);
  const upBotY = mix(576, 362, tScale);
  const upMidY = (upTopY + upBotY) * 0.5;

  // Left equation readout
  safeText(g, 'Whiteboard Case', 255, upTopY + 28, 25, 'anchor', {color: P.gloss, a: upA});
  g.tex(`\\textcolor{${P.cyan}}{n_h = 4}, \\; \\textcolor{${P.green}}{n_g = 2}`, 255, upMidY - 12, 30, 'formula', {
    a: upA,
    write: 1,
  });
  g.tex(`\\Rightarrow \\; \\textcolor{${P.gold}}{\\tau = 2}`, 255, upMidY + 46, 34, 'formula', {
    a: upA * tBoard,
    write: on(b, 'whiteboard', 44),
    glow: 6 * tBoard,
  });

  // Right visual: 4 cyan queries -> 2 gold/green KV rails
  const q4x = [590, 810, 1140, 1360];
  const kv2x = [700, 1250];
  for (let i = 0; i < 4; i++) {
    const cx = q4x[i];
    const grp = i < 2 ? 0 : 1;
    const gx = kv2x[grp];
    g.gradRect([cx - 72, upTopY, 144, 54], P.blue, P.cyan, {
      dir: 'y',
      line: P.lightCyan,
      st: 1.6,
      a: upA * 0.94,
      glow: 6,
      main: true,
    });
    g.tex(`Q_{${i + 1}}`, cx, upTopY + 28, 26, 'formula', {color: P.white, a: upA, write: 1});
    // Smooth bezier convergence
    const p0: Point = [cx, upTopY + 56];
    const p1: Point = [gx + (i % 2 === 0 ? -54 : 54), upBotY - 4];
    const ctrlY1 = mix(p0[1], p1[1], 0.45);
    const ctrlY2 = mix(p0[1], p1[1], 0.62);
    g.bezier(p0, [p0[0], ctrlY1], [p1[0], ctrlY2], p1, P.lightCyan, {
      st: 2.6,
      a: upA * 0.9,
      t: clamp(tBoard * 1.15),
      arrow: true,
      glow: 6,
    });
  }
  for (let s = 0; s < 2; s++) {
    const gx = kv2x[s];
    g.zoomRibbon(
      [q4x[s * 2] - 54, q4x[s * 2 + 1] + 54, upTopY + 56],
      [gx - 138, gx + 138, upBotY],
      P.cyan,
      {
        fill2: s === 0 ? P.gold : P.green,
        line: P.lightCyan,
        st: 1.2,
        a: upA * 0.72,
        fillAlpha: 0.2,
        t: tBoard,
        main: true,
      },
    );
    g.gradRect([gx - 152, upBotY, 304, 58], P.gold, P.green, {
      dir: 'x',
      line: P.gold,
      st: 1.8,
      a: upA * 0.94,
      glow: 8,
      main: true,
    });
    g.tex(`(K_{${s + 1}},\\,V_{${s + 1}})`, gx, upBotY + 30, 26, 'formula', {color: P.bg, a: upA, write: 1});
  }

  // Rightmost 2x KV Reduction mini-meter (aligns vertically with the upper tier)
  const uMeterX = 1585;
  const uMeterH = upBotY + 58 - upTopY;
  const uMeterW = 64;
  const uFillH = mix(uMeterH, uMeterH * 0.5, tBoard);
  g.rect([uMeterX, upTopY, uMeterW, uMeterH], P.axis, 1.6, upA * 0.65, true, true);
  g.gradRect([uMeterX, upTopY + uMeterH - uFillH, uMeterW, uFillH], P.gold, P.green, {
    dir: 'y',
    line: P.gold,
    st: 1.6,
    a: upA * 0.92,
    glow: 8 * tBoard,
    main: true,
  });
  g.tex(`\\textcolor{${P.gold}}{2\\times}`, uMeterX + uMeterW * 0.5, upTopY - 22, 26, 'formula', {
    a: upA * tBoard,
    write: 1,
  });

  // Clean horizontal divider (fades in smoothly with lower tier)
  g.line([140, 462, 1780, 462], P.axis, 1.4, env * tScale * 0.45, false, false);

  // =========================================================================
  // LOWER TIER: Tengyu Ma's Classroom Scale (n_h = 100, n_g = 2, tau = 50)
  // =========================================================================
  const loA = env * tScale;
  if (loA > 0.01) {
    const loTopY = 528;
    const loBotY = 746;

    safeText(g, 'Classroom Scale', 280, 564, 24, 'anchor', {color: P.gloss, a: loA});
    g.tex(`\\textcolor{${P.cyan}}{n_h = 100}, \\; \\textcolor{${P.green}}{n_g = 2}`, 280, 616, 30, 'formula', {
      a: loA,
      write: 1,
    });
    g.tex(`\\Rightarrow \\; \\textcolor{${P.gold}}{\\tau = 50}`, 280, 674, 34, 'formula', {
      a: loA,
      write: on(b, 'scale_100', 44),
      glow: 10,
    });

    // Two dense 50-strand optical fiber cyan bundles converging into 2 shared KV rails
    const bundleCenters = [750, 1210];
    const strandsPerGroup = 25; // crisp visual representation of 50 densely packed strands
    for (let s = 0; s < 2; s++) {
      const cx = bundleCenters[s];
      const topLeft = cx - 185;
      const topRight = cx + 185;
      const botLeft = cx - 115;
      const botRight = cx + 115;

      // Luminous fan ribbon backdrop
      g.zoomRibbon([topLeft, topRight, loTopY + 38], [botLeft, botRight, loBotY], P.cyan, {
        fill2: s === 0 ? P.gold : P.green,
        line: P.lightCyan,
        st: 1.5,
        a: loA * 0.85,
        fillAlpha: 0.22,
        t: tScale,
        glow: 8,
        main: true,
      });

      // Individual optical strands
      for (let k = 0; k < strandsPerGroup; k++) {
        const frac = k / (strandsPerGroup - 1);
        const sx = mix(topLeft + 6, topRight - 6, frac);
        const tx = mix(botLeft + 10, botRight - 10, frac);
        g.bezier(
          [sx, loTopY + 38],
          [sx, mix(loTopY + 38, loBotY, 0.45)],
          [tx, mix(loTopY + 38, loBotY, 0.65)],
          [tx, loBotY - 2],
          P.lightCyan,
          {st: 1.15, a: loA * 0.48, t: tScale},
        );
      }

      // Top 50-head cyan header rail
      g.gradRect([topLeft, loTopY, topRight - topLeft, 36], P.blue, P.cyan, {
        dir: 'x',
        line: P.lightCyan,
        st: 1.6,
        a: loA * 0.94,
        glow: 8,
        main: true,
      });
      g.tex(`50 \\; \\text{Query Heads}`, cx, loTopY + 19, 22, 'formula', {color: P.white, a: loA, write: 1});

      // Bottom shared KV rail
      g.gradRect([botLeft - 15, loBotY, botRight - botLeft + 30, 56], P.gold, P.green, {
        dir: 'x',
        line: P.gold,
        st: 1.8,
        a: loA * 0.96,
        glow: 10,
        main: true,
      });
      g.tex(`(K_{${s + 1}},\\,V_{${s + 1}})`, cx, loBotY + 29, 26, 'formula', {color: P.bg, a: loA, write: 1});
    }

    // Rightmost 50x KV Reduction vertical meter
    const meterX = 1585;
    const meterTop = 532;
    const meterH = 264;
    const meterW = 64;
    const curFillH = mix(meterH, Math.max(10, meterH / 50), tFifty);

    g.rect([meterX, meterTop, meterW, meterH], P.axis, 1.6, loA * 0.68, false, true);
    g.gradRect([meterX, meterTop + meterH - curFillH, meterW, curFillH], P.gold, P.green, {
      dir: 'y',
      line: P.gold,
      st: 1.6,
      a: loA * 0.96,
      glow: 12 * tFifty,
      main: true,
    });
    safeText(g, '50x KV Reduction', meterX + meterW * 0.5, meterTop - 22, 23, 'anchor', {
      color: P.gold,
      a: loA * mix(0.4, 1, tFifty),
      weight: 700,
    });
    g.tex(`\\frac{1}{50}`, meterX + meterW * 0.5, meterTop + meterH + 34, 28, 'formula', {
      color: P.green,
      a: loA * tFifty,
      write: 1,
    });
  }
}

// ---------------------------------------------------------------------------
// s15: GQA Matrix Formalization — Section 17.4 (Eq. 17.32 & Eq. 17.34)
// ---------------------------------------------------------------------------
export function s15_gqa_matrix_formalization(g: Stage, b: Clock): void {
  const enter = b.intro(0.45);
  const exit = b.exit(0.35);
  const env = enter * exit;

  const tQ = on(b, 'stack_q', 44);
  const tKv = on(b, 'stack_kv', 44);
  const tEq32 = on(b, 'focus', 48);
  const tStep = on(b, 'step_index', 40);
  const tEq34 = on(b, 'eq_1734', 52);
  const tOut = on(b, 'outputs_from_caches', 48);

  // --- TOP BAND (y = 86..268): Stacked Matrix Notation Q_j vs K_s, V_s ---
  // Left stack: Q_1 .. Q_{n_h}
  const qA = env * mix(0.25, 1, tQ);
  for (let i = 3; i >= 0; i--) {
    const ox = 230 + i * 18;
    const oy = 114 + i * 14;
    g.gradRect([ox, oy, 118, 92], P.blue, P.cyan, {
      dir: 'y',
      line: P.lightCyan,
      st: 1.5,
      a: qA * (0.48 + (3 - i) * 0.16),
      glow: i === 0 ? 8 : 0,
      main: true,
    });
  }
  g.tex(`Q_j`, 289, 162, 34, 'formula', {color: P.white, a: qA, write: 1});
  g.tex(`\\textcolor{${P.cyan}}{Q_j} \\in \\mathbb{R}^{T \\times d_h}, \\quad j \\in \\{1, \\dots, n_h\\}`, 590, 174, 28, 'formula', {
    a: qA,
    write: on(b, 'stack_q', 44),
  });

  // Right stack: K_s, V_s
  const kvA = env * mix(0.18, 1, tKv);
  for (let i = 1; i >= 0; i--) {
    const ox = 1145 + i * 18;
    const oy = 122 + i * 16;
    g.gradRect([ox, oy, 72, 92], P.gold, P.orange, {
      dir: 'y',
      line: P.gold,
      st: 1.5,
      a: kvA * (0.62 + (1 - i) * 0.3),
      glow: i === 0 ? 8 : 0,
      main: true,
    });
    g.gradRect([ox + 82, oy, 72, 92], P.green, P.blue, {
      dir: 'y',
      line: P.green,
      st: 1.5,
      a: kvA * (0.62 + (1 - i) * 0.3),
      glow: i === 0 ? 6 : 0,
      main: true,
    });
  }
  g.tex(`K_s`, 1181, 168, 28, 'formula', {color: P.bg, a: kvA, write: 1});
  g.tex(`V_s`, 1263, 168, 28, 'formula', {color: P.bg, a: kvA, write: 1});
  g.tex(`\\textcolor{${P.gold}}{K_s},\\,\\textcolor{${P.green}}{V_s}, \\quad s \\in \\{1, \\dots, n_g\\}`, 1545, 174, 28, 'formula', {
    a: kvA,
    write: on(b, 'stack_kv', 44),
  });

  // --- MIDDLE BAND (y = 316..540): Eq. 17.32 + Live Animated Index Pointer ---
  const eq32A = env * tEq32;
  if (eq32A > 0.01) {
    safeText(g, 'Group Index g(j)', 460, 344, 23, 'anchor', {color: P.gloss, a: eq32A});
    g.tex(
      `g(\\textcolor{${P.cyan}}{j}) = \\left\\lfloor \\frac{\\textcolor{${P.cyan}}{j} - 1}{\\textcolor{${P.gold}}{\\tau}} \\right\\rfloor + 1`,
      460,
      432,
      40,
      'formula',
      {
        a: eq32A,
        write: on(b, 'focus', 48),
        glow: 8,
      },
    );
    safeText(g, 'Eq. 17.32', 460, 504, 20, 'source', {color: P.gloss, a: eq32A * 0.85});

    // Live animated index-mapping widget (j = 1, 2, 3, 4 -> s = 1, 1, 2, 2 for tau = 2)
    const jxs = [1040, 1210, 1430, 1600];
    const sxs = [1125, 1515];
    const jy = 362;
    const sy = 496;

    // Continuous floating-point sweep across j = 0 -> 1 -> 2 -> 3 (settles smoothly on j = 2.0 before stableFrame)
    const rawStep = clamp((b.frame - 1284) / 260) * 3;
    const smoothPos = ease(rawStep / 3) * 3; // 0..3 continuous

    // Draw all 4 static links first, then highlight active smoothly by Gaussian proximity
    for (let idx = 0; idx < 4; idx++) {
      const grp = idx < 2 ? 0 : 1;
      const proximity = Math.exp(-Math.pow((smoothPos - idx) / 0.42, 2)) * tStep;
      const p0: Point = [jxs[idx], jy + 32];
      const p1: Point = [sxs[grp], sy - 28];

      g.bezier(p0, [p0[0], 430], [p1[0], 430], p1, P.axis, {st: 2.0, a: eq32A * 0.55});
      if (proximity > 0.02) {
        g.bezier(p0, [p0[0], 430], [p1[0], 430], p1, grp === 0 ? P.gold : P.green, {
          st: 3.4,
          a: eq32A * proximity,
          arrow: true,
          glow: 12 * proximity,
        });
      }

      // Query index node
      drawRing(g, jxs[idx], jy, 31, P.cyan, {
        st: mix(2.0, 3.6, proximity),
        a: eq32A * mix(0.65, 1, proximity),
        glow: 10 * proximity,
        main: true,
      });
      g.tex(`j=${idx + 1}`, jxs[idx], jy + 1, 20, 'formula', {color: P.white, a: eq32A, write: 1});
    }

    // Group index nodes s = 1, s = 2
    for (let s = 0; s < 2; s++) {
      const grpProx = Math.max(
        Math.exp(-Math.pow((smoothPos - s * 2) / 0.45, 2)),
        Math.exp(-Math.pow((smoothPos - (s * 2 + 1)) / 0.45, 2)),
      ) * tStep;
      const col = s === 0 ? P.gold : P.green;
      g.gradRect([sxs[s] - 66, sy - 24, 132, 48], col, s === 0 ? P.orange : P.blue, {
        dir: 'x',
        line: col,
        st: mix(1.6, 2.8, grpProx),
        a: eq32A * mix(0.72, 1, grpProx),
        glow: 12 * grpProx,
        main: true,
      });
      g.tex(`s = ${s + 1}`, sxs[s], sy + 1, 24, 'formula', {color: P.bg, a: eq32A, write: 1});
    }

    // Smooth gliding golden cursor above j nodes (pure floating-point x!)
    if (tStep > 0.01) {
      const seg = Math.min(2, Math.floor(smoothPos));
      const frac = smoothPos - seg;
      const cursorX = mix(jxs[seg], jxs[seg + 1], frac);
      drawGlowDot(g, cursorX, jy - 46, 6.5, P.gold, {a: eq32A * tStep, glow: 12});
    }
  }

  // --- BOTTOM HERO BAND (y = 588..855): Eq. 17.34 Shared KV Lookup ---
  const eq34A = env * tEq34;
  if (eq34A > 0.01) {
    g.line([180, 560, 1740, 560], P.axis, 1.3, eq34A * 0.42, false, false);
    safeText(g, 'Shared KV Lookup', 960, 592, 23, 'anchor', {color: P.gloss, a: eq34A});

    g.tex(`\\textcolor{${P.lightCyan}}{H_j^{\\mathrm{out}}} = \\mathrm{softmax}_{\\mathrm{row}}\\!\\left(\\frac{\\textcolor{${P.cyan}}{Q_j}\\,\\textcolor{${P.gold}}{K_{g(j)}^\\top}}{c} + M\\right)\\textcolor{${P.green}}{V_{g(j)}}`, 960, 682, 38, 'formula', {
      a: eq34A,
      write: on(b, 'eq_1734', 52),
      glow: 10,
    });
    safeText(g, 'Eq. 17.34 · CS229 Notes §17.4', 960, 774, 20, 'source', {
      color: P.gloss,
      a: eq34A * 0.85,
    });

    // Bottom synthesis: n_h outputs from n_g caches
    if (tOut > 0.01) {
      g.tex(`\\textcolor{${P.lightCyan}}{n_h \\; \\text{Outputs}} \\quad \\longleftarrow \\quad \\textcolor{${P.gold}}{n_g \\; \\text{KV Caches}}`, 960, 832, 30, 'formula', {
        a: env * tOut,
        write: on(b, 'outputs_from_caches', 44),
        glow: 8 * tOut,
      });
    }
  }
}
