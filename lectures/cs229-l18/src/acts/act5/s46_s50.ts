// CS229-L18 Act 5 (Scenes 46-50): RLVR Objective & KL Tether, Token-Level Ratio & PG,
// Question #4 (Critic-Free Baseline), GRPO 8-Rollout Fan, and Concrete 8-Rollout Arithmetic.
import {
  crossfade,
  drawGlowDot,
  drawRing,
  on,
  off,
  phaseSwap,
  safeText,
} from '../../kit';
import {Clock, Stage, clamp, ease, mix, type Point} from '../../stage';
import {PALETTE as P} from '../../theme/palette';

// ============================================================================
// Scene 46: s46_rlvr_objective_and_kl_tether (2543f)
// Eq. 18.1 -> phaseSwap -> Eq. 18.2 (KL Tether) + Lower Policy Manifold Force Equilibrium
// ============================================================================
export function s46_rlvr_objective_and_kl_tether(g: Stage, b: Clock): void {
  const intro = b.intro(0.5);
  const objOn = on(b, 'obj', 48);
  const gammaOn = on(b, 'gamma', 44);
  const klSwap = on(b, 'kl', 54);
  const tetherOn = on(b, 'tether', 44);
  const debateOn = on(b, 'debate', 48);

  // Upper Equation Stage: Clean mutually exclusive phaseSwap from Eq. 18.1 to Eq. 18.2
  const [eq1Out, eq2In] = phaseSwap(klSwap);
  if (eq1Out > 0.01) {
    g.tex(`J_R(\\theta) = \\mathbb{E}_{x\\sim\\mathcal{D},\\, y\\sim\\pi_\\theta(\\cdot\\mid x)}\\!\\big[\\textcolor{${P.green}}{R(x, y)}\\big]`, 960, 155, 40, 'formula', {
      color: P.white,
      a: objOn * eq1Out,
      write: on(b, 'obj', 46),
    });
  }
  if (eq2In > 0.01) {
    g.tex(`J_\\beta(\\theta) = \\mathbb{E}_{x\\sim\\mathcal{D},\\, y\\sim\\pi_\\theta(\\cdot\\mid x)}\\!\\big[\\textcolor{${P.green}}{R(x, y)}\\big] - \\textcolor{${P.purple}}{\\beta}\\,\\mathbb{E}_{x\\sim\\mathcal{D}}\\!\\big[\\textcolor{${P.purple}}{D_{\\mathrm{KL}}(\\pi_\\theta \\,\\|\\, \\pi_{\\mathrm{ref}})}\\big]`, 960, 155, 34, 'formula', {
      color: P.white,
      a: eq2In,
      write: 1,
    });
  }

  // Discount factor gamma = 1 equal-credit strip (y = 268..315)
  const gamA = gammaOn * mix(1, 0.45, klSwap);
  if (gamA > 0.01) {
    g.tex(`\\textcolor{${P.gold}}{\\gamma = 1}`, 350, 286, 30, 'formula', {color: P.gold, a: gamA});
    for (let i = 0; i < 8; i++) {
      const bx = 490 + i * 112;
      g.gradRect([bx, 272, 82, 26], P.gold, P.cyan, {
        line: P.gold,
        st: 1.2,
        a: gamA * 0.85,
        main: true,
      });
      g.text('1.0', bx + 41, 285, 20, 'number', {color: P.bg, a: gamA, weight: 700});
    }
    safeText(g, 'Equal Token Credit', 1515, 286, 22, 'gloss', {color: P.gold, a: gamA});
  }

  // ---- LOWER STAGE: Policy Manifold Force Field (pi_ref <-- KL Tether -- pi_theta --> Verifier Attractor) ----
  const cy = 585;
  const refX = 355;
  const goalX = 1565;
  // Policy dot moves rightward toward verifier reward, held in equilibrium when KL tether engages
  const thetaX = mix(640, 1140, ease(clamp(objOn * 0.45 + gammaOn * 0.35))) - 145 * eq2In + 70 * debateOn;

  // Ambient manifold horizontal axis rail + upper/lower geodesic contour arcs framing the policy space
  g.line([175, cy, 1745, cy], P.axis, 1.5, intro * 0.45, false, true, true);
  g.bezier([210, cy - 155], [640, cy - 195], [1280, cy - 195], [1710, cy - 155], P.blue, {
    st: 1.4,
    a: intro * 0.28,
    dashed: true,
    main: true,
  });
  g.bezier([210, cy + 155], [640, cy + 195], [1280, cy + 195], [1710, cy + 155], P.blue, {
    st: 1.4,
    a: intro * 0.28,
    dashed: true,
    main: true,
  });

  // Left Anchor: Frozen Reference Policy pi_ref (concentric purple rings)
  const refVis = clamp(intro * 0.35 + eq2In * 0.65);
  for (let r = 1; r <= 3; r++) {
    drawRing(g, refX, cy, 34 * r, P.purple, {
      st: r === 1 ? 2.8 : 1.5,
      a: refVis * (0.9 - r * 0.22),
      glow: r === 1 ? 12 : 0,
      main: r === 3,
    });
  }
  drawGlowDot(g, refX, cy, 10, P.purple, {a: refVis, glow: 14});
  g.tex(`\\textcolor{${P.purple}}{\\pi_{\\mathrm{ref}}}`, refX, cy - 135, 34, 'formula', {color: P.purple, a: refVis});
  safeText(g, 'Frozen SFT Anchor', refX, cy + 135, 22, 'gloss', {color: P.purple, a: refVis * 0.88});

  // Right Attractor: High-Reward Verifier Basin (concentric emerald rings)
  const goalVis = clamp(intro * 0.55 + objOn * 0.45);
  for (let r = 1; r <= 3; r++) {
    drawRing(g, goalX, cy, 38 * r, P.green, {
      st: r === 1 ? 3.0 : 1.6,
      a: goalVis * (0.92 - r * 0.22),
      glow: r === 1 ? 14 : 0,
      main: r === 3,
    });
  }
  drawGlowDot(g, goalX, cy, 11, P.green, {a: goalVis, glow: 16});
  g.tex(`\\textcolor{${P.green}}{R(x, y) = 1}`, goalX, cy - 142, 32, 'formula', {color: P.green, a: goalVis});
  safeText(g, 'Verifier Reward Pull', goalX, cy + 142, 22, 'gloss', {color: P.green, a: goalVis * 0.88});

  // Rightward Emerald Reward Pull Force Arrow (pi_theta -> Verifier)
  g.line([thetaX + 36, cy, goalX - 122, cy], P.green, 3.8, goalVis * 0.9, true, true, false, 12);
  g.tex(`\\nabla_\\theta \\mathbb{E}[R]`, (thetaX + goalX) * 0.5, cy - 36, 26, 'formula', {
    color: P.green,
    a: objOn * 0.92,
  });

  // Leftward Purple Elastic Coiled KL Tether Spring (pi_ref <-> pi_theta)
  const springA = eq2In * mix(0.95, 0.45, debateOn);
  if (springA > 0.01) {
    const xStart = refX + 40;
    const xEnd = thetaX - 36;
    const coils = 12;
    const springPts: Point[] = [[xStart, cy]];
    for (let i = 1; i < coils * 2; i++) {
      const f = i / (coils * 2);
      const sx = mix(xStart, xEnd, f);
      const amp = mix(22, 13, debateOn);
      const sy = cy + (i % 2 === 0 ? -amp : amp);
      springPts.push([sx, sy]);
    }
    springPts.push([xEnd, cy]);
    g.path(springPts, P.purple, 3.0, springA, true, debateOn > 0.65, 10 * tetherOn);

    // Beta tension readout above spring
    const midSpring = (xStart + xEnd) * 0.5;
    g.tex(`-\\textcolor{${P.purple}}{\\beta}\\, D_{\\mathrm{KL}}`, midSpring, cy - 52, 28, 'formula', {
      color: P.purple,
      a: eq2In,
    });
    safeText(g, 'KL Tether', midSpring, cy + 54, 22, 'anchor', {
      color: P.purple,
      a: tetherOn * (1 - debateOn * 0.55),
    });
    if (debateOn > 0.01) {
      safeText(g, 'Debated Today', midSpring, cy + 88, 22, 'anchor', {
        color: P.gold,
        a: debateOn,
        weight: 700,
      });
    }
  }

  // Hero Cyan Policy Particle pi_theta
  drawRing(g, thetaX, cy, 28, P.cyan, {st: 3.4, a: intro, glow: 16, main: true});
  drawGlowDot(g, thetaX, cy, 12, P.cyan, {a: intro, glow: 18, main: true});
  g.tex(`\\textcolor{${P.cyan}}{\\pi_\\theta}`, thetaX, cy - 60, 36, 'formula', {color: P.cyan, a: intro});
}

// ============================================================================
// Scene 47: s47_token_level_ratio_and_pg (2605f)
// Top: Eq. 18.3 Token-Level Policy Gradient
// Middle: Sequence y_1..y_T receiving shared terminal advantage + paired (pi_old, pi_theta) ratio bars
// Bottom: Eq. 18.4 Per-Token Likelihood Ratio r_t^{(i)}(theta)
// ============================================================================
export function s47_token_level_ratio_and_pg(g: Stage, b: Clock): void {
  const intro = b.intro(0.5);
  const pgOn = on(b, 'pg', 48);
  const sumOn = on(b, 'sum', 40);
  const advOn = on(b, 'adv', 48);
  const oldOn = on(b, 'oldPol', 48);
  const ratioOn = on(b, 'ratio', 48);

  // Top Equation: Eq. 18.3 Token-Level Policy Gradient (written cleanly before stableFrame 1350)
  g.tex(`\\nabla_\\theta J_R(\\theta) = \\mathbb{E}\\!\\left[\\sum_{t=1}^{T} \\textcolor{${P.gold}}{\\big(R(x, y) - b_t\\big)}\\,\\textcolor{${P.cyan}}{\\nabla_\\theta \\log \\pi_\\theta(y_t \\mid x, y_{<t})}\\right]`, 960, 136, 34, 'formula', {
    color: P.white,
    a: pgOn,
    write: on(b, 'pg', 46),
  });
  safeText(g, 'Eq. 18.3 · Token-Level Policy Gradient', 960, 74, 22, 'gloss', {color: P.gloss, a: pgOn * 0.8});

  // Middle Token Sequence Apparatus (7 representative token stations + Terminal Reward Node)
  const tokY = 552;
  const tokCount = 7;
  const xStart = 200;
  const xStep = 192;
  const termX = 1690;

  // Connecting backbone spine
  g.line([xStart, tokY, termX - 42, tokY], P.axis, 2.2, intro * 0.7, false, true);

  // Terminal reward origin node on far right
  drawRing(g, termX, tokY, 36, P.green, {st: 3.0, a: intro, glow: 14, main: true});
  drawGlowDot(g, termX, tokY, 10, P.green, {a: intro, glow: 14});
  g.tex(`\\textcolor{${P.green}}{R(x,y)}`, termX, tokY - 62, 26, 'formula', {color: P.green, a: intro});

  // Paired probability profiles (pi_old, pi_new) for each token position
  const probs: readonly {oldP: number; newP: number; latex: string}[] = [
    {oldP: 0.52, newP: 0.64, latex: 'y_1'},
    {oldP: 0.74, newP: 0.70, latex: 'y_2'},
    {oldP: 0.44, newP: 0.56, latex: 'y_3'},
    {oldP: 0.62, newP: 0.78, latex: 'y_4'},
    {oldP: 0.58, newP: 0.52, latex: 'y_5'},
    {oldP: 0.48, newP: 0.61, latex: 'y_6'},
    {oldP: 0.68, newP: 0.80, latex: 'y_T'},
  ];

  // Shared overhead broadcast bus (terminal advantage R(x,y) - b_t flowing to all tokens)
  const busY = 248;
  if (advOn > 0.01) {
    g.bezier(
      [termX, tokY - 40],
      [termX, busY],
      [termX - 90, busY],
      [xStart, busY],
      P.gold,
      {st: 2.8, a: advOn * 0.82, t: advOn, glow: 10, main: true},
    );
    g.tex(`\\textcolor{${P.gold}}{R(x, y) - b_t}`, 960, busY - 26, 26, 'formula', {
      color: P.gold,
      a: advOn,
    });
  }

  // Lower cyan policy-score accumulation bracket spanning y_1..y_T
  const scoreRailY = 636;
  g.path(
    [
      [xStart - 22, scoreRailY - 10],
      [xStart - 22, scoreRailY],
      [xStart + (tokCount - 1) * xStep + 22, scoreRailY],
      [xStart + (tokCount - 1) * xStep + 22, scoreRailY - 10],
    ],
    P.cyan,
    2.2,
    clamp(intro * 0.25 + sumOn * 0.55),
    true,
  );

  const maxBarH = 152;
  for (let i = 0; i < tokCount; i++) {
    const cx = xStart + i * xStep;
    const {oldP: pOld, newP: pNew, latex: lbl} = probs[i];
    const nodeA = ease((intro * 1.25 - i * 0.06) / 0.4);

    // Downward gold advantage drop arrow from broadcast bus to each token
    const dropT = ease((advOn - (tokCount - 1 - i) * 0.05) / 0.45);
    if (dropT > 0.01) {
      const dropBottom = mix(tokY - 26, tokY - maxBarH - 42, oldOn);
      g.line([cx, busY, cx, mix(busY, dropBottom, dropT)], P.gold, 1.8, dropT * 0.65, true, false, true);
    }

    // Token node circle + LaTeX label
    drawRing(g, cx, tokY, 22, P.cyan, {st: mix(2.0, 3.0, sumOn), a: nodeA, glow: 8 * sumOn, main: true});
    g.tex(lbl, cx, tokY + 46, 26, 'formula', {color: P.white, a: nodeA});

    // Paired mini probability bars rising above each token node (pi_old vs pi_theta)
    if (oldOn > 0.01) {
      const hOld = pOld * maxBarH * oldOn;
      const hNew = pNew * maxBarH * ratioOn;
      const barBaseY = tokY - 30;
      // Old policy bar (left, gloss/blue)
      g.gradRect([cx - 32, barBaseY - hOld, 26, hOld], P.axis, P.gloss, {
        dir: 'y',
        line: P.gloss,
        st: 1.2,
        a: oldOn * 0.85,
        main: true,
      });
      // New policy bar (right, cyan -> lightCyan)
      if (ratioOn > 0.01) {
        const up = pNew >= pOld;
        g.gradRect([cx + 4, barBaseY - hNew, 26, hNew], up ? P.cyan : P.coral, up ? P.lightCyan : P.orange, {
          dir: 'y',
          line: up ? P.cyan : P.coral,
          st: 1.4,
          a: ratioOn * 0.92,
          glow: 8 * ratioOn,
          main: true,
        });
        const rVal = (pNew / pOld).toFixed(2);
        g.text(rVal, cx, barBaseY - Math.max(hOld, hNew) - 20, 20, 'number', {
          color: up ? P.gold : P.coral,
          a: ratioOn,
        });
      }
    }
  }

  // Bar legend when paired bars are active
  if (oldOn > 0.1) {
    g.data([1440, 318, 18, 18], P.gloss, oldOn * 0.85);
    g.tex(`\\pi_{\\theta_{\\mathrm{old}}}`, 1498, 327, 24, 'formula', {color: P.gloss, a: oldOn, align: 'left'});
    if (ratioOn > 0.1) {
      g.data([1440, 358, 18, 18], P.cyan, ratioOn * 0.9);
      g.tex(`\\pi_\\theta`, 1498, 367, 24, 'formula', {color: P.cyan, a: ratioOn, align: 'left'});
    }
  }

  // Bottom Equation: Eq. 18.4 Per-Token Likelihood Ratio (finishes well before stableFrame 2380)
  g.tex(`\\textcolor{${P.gold}}{r_t^{(i)}(\\theta)} = \\frac{\\textcolor{${P.cyan}}{\\pi_\\theta(y_t^{(i)} \\mid x, y_{<t}^{(i)})}}{\\textcolor{${P.gloss}}{\\pi_{\\theta_{\\mathrm{old}}}(y_t^{(i)} \\mid x, y_{<t}^{(i)})}}`, 960, 768, 38, 'formula', {
    color: P.white,
    a: ratioOn,
    write: on(b, 'ratio', 48),
    glow: 10 * ratioOn,
  });
  safeText(g, 'PPO / CISPO Ready', 1640, 768, 22, 'anchor', {color: P.gold, a: ratioOn * 0.88});
}

// ============================================================================
// Scene 48: s48_critic_free_baseline_question (kind: "question", 2665f + 180f hold)
// QUESTION #4: KEEP (880..1040, 770..885) SPOTLESS PURE BLACK for the 180f gold countdown arc!
// ============================================================================
export function s48_critic_free_baseline_question(g: Stage, b: Clock): void {
  const intro = b.intro(0.5);
  const baseOn = on(b, 'baseline', 42);
  const criticOn = on(b, 'critic', 54);
  const doubleOn = on(b, 'double', 48);
  const promptOn = on(b, 'promptX', 48);
  const qOn = on(b, 'question', 42);

  // ---- LEFT TOWER: Actor LLM pi_theta (Cyan 10-layer neural stack, x = 150..540, y = 175..615) ----
  const lx = 150;
  const tw = 390;
  const topY = 178;
  const layers = 10;
  const layerH = 34;
  const layerGap = 10;

  safeText(g, 'Actor LLM', lx + tw * 0.5, 118, 30, 'anchor', {color: P.cyan, a: intro, weight: 700});
  g.tex(`\\textcolor{${P.cyan}}{\\pi_\\theta}`, lx + tw * 0.5, 152, 26, 'formula', {color: P.cyan, a: intro});

  for (let i = 0; i < layers; i++) {
    const y = topY + i * (layerH + layerGap);
    const lA = ease((intro * 1.3 - i * 0.04) / 0.45);
    g.gradRect([lx, y, tw, layerH], P.blue, P.cyan, {
      line: P.cyan,
      st: 1.5,
      a: lA * 0.78,
      glow: i === 0 || i === layers - 1 ? 8 : 0,
      main: true,
    });
  }
  // Left VRAM gauge (strictly y <= 695, far left of center countdown zone!)
  const gaugeY = 648;
  g.rect([lx, gaugeY, tw, 32], P.axis, 1.6, intro * 0.8, true);
  g.gradRect([lx + 3, gaugeY + 3, (tw - 6) * 0.5, 26], P.blue, P.cyan, {
    line: P.cyan,
    st: 0.8,
    a: intro * 0.9,
    main: false,
  });
  safeText(g, '1x Model Memory', lx + tw * 0.5, gaugeY + 56, 22, 'number', {color: P.cyan, a: intro});

  // ---- RIGHT TOWER: Mirror-Copied Critic Value Network V_phi (Coral, x = 1380..1770, y = 175..615) ----
  const rx = 1380;
  const critVis = clamp(intro * 0.2 + criticOn * 0.8);

  safeText(g, 'Critic Network', rx + tw * 0.5, 118, 30, 'anchor', {color: P.coral, a: critVis, weight: 700});
  g.tex(`\\textcolor{${P.coral}}{V_\\phi(s_t)}`, rx + tw * 0.5, 152, 26, 'formula', {color: P.coral, a: critVis});

  for (let i = 0; i < layers; i++) {
    const y = topY + i * (layerH + layerGap);
    const lA = ease((criticOn * 1.35 - i * 0.05) / 0.45);
    g.gradRect([rx, y, tw, layerH], P.coral, P.orange, {
      line: P.coral,
      st: mix(1.4, 2.2, doubleOn),
      a: lA * mix(0.68, 0.88, doubleOn),
      glow: 10 * doubleOn,
      main: true,
    });
  }

  // Instability noise waveform overlay on Critic tower when `double` hits (deterministic static shape at end of speech)
  if (doubleOn > 0.01) {
    const noisePts: Point[] = [];
    for (let i = 0; i <= 28; i++) {
      const f = i / 28;
      const nx = mix(rx + 24, rx + tw - 24, f);
      const ny = 400 + Math.sin(i * 2.7) * 42 * doubleOn + Math.cos(i * 4.1) * 24 * doubleOn;
      noisePts.push([nx, ny]);
    }
    g.path(noisePts, P.gold, 2.4, doubleOn * 0.85, false, false, 10);
  }

  // Right VRAM gauge spiking crimson 2x Memory (far right, y <= 705)
  g.rect([rx, gaugeY, tw, 32], P.coral, 1.8, critVis * 0.9, true);
  g.gradRect([rx + 3, gaugeY + 3, (tw - 6) * mix(0.5, 1.0, doubleOn), 26], P.orange, P.coral, {
    line: P.coral,
    st: 0.8,
    a: critVis * 0.95,
    glow: 12 * doubleOn,
    main: false,
  });
  safeText(g, '2x Memory + Instability', rx + tw * 0.5, gaugeY + 56, 22, 'number', {
    color: P.coral,
    a: clamp(critVis * 0.4 + doubleOn * 0.6),
    weight: 700,
  });

  // ---- CENTER STAGE (strictly y <= 650 so (800..1120, 720..890) is 100% SPOTLESS PURE BLACK!) ----
  const cx = 960;
  const cy = 435;

  // Question headline cleanly above center stage
  safeText(g, 'Critic-Free Baseline?', cx, 118, 42, 'question', {
    color: P.gold,
    a: clamp(baseOn * 0.35 + qOn * 0.65),
    weight: 700,
  });

  // Central fixed prompt orb x (crisp ring + razor-sharp white x on velvet black core)
  const orbVis = clamp(baseOn * 0.45 + promptOn * 0.55);
  drawRing(g, cx, cy, 42, P.gold, {st: 3.4, a: orbVis, glow: 16, main: true});
  g.tex(`\\textcolor{${P.white}}{x}`, cx, cy, 34, 'formula', {color: P.white, a: orbVis});
  safeText(g, 'Fixed Prompt', cx, cy + 72, 22, 'gloss', {color: P.gold, a: promptOn * 0.9});

  // 8 dashed exploration rays fanning from prompt x (strictly staying in y in [220..635], NEVER touching y > 700!)
  const rayAngles = [-2.55, -2.15, -1.78, -1.36, -0.98, -0.58, 0.38, 2.76];
  for (let i = 0; i < rayAngles.length; i++) {
    const ang = rayAngles[i];
    const rLen = mix(0, 215, ease((promptOn - i * 0.04) / 0.6));
    if (rLen > 12) {
      const x1 = cx + Math.cos(ang) * 48;
      const y1 = cy + Math.sin(ang) * 48;
      const x2 = cx + Math.cos(ang) * (48 + rLen);
      const y2 = Math.min(625, cy + Math.sin(ang) * (48 + rLen));
      g.line([x1, y1, x2, y2], P.gold, 2.2, promptOn * 0.72, true, false, true, 8);
    }
  }

  // Central mathematical question formula (strictly at y = 638, leaving 130+ px of pure black above the timer arc at y = 831!)
  g.tex(`b(x) = \\textcolor{${P.gold}}{\\, ?}`, cx, 638, 46, 'formula', {
    color: P.white,
    a: qOn,
    write: on(b, 'question', 40),
    glow: 12 * qOn,
  });
}

// ============================================================================
// Scene 49: s49_grpo_group_relative_baseline (2636f)
// Critic dissolves away -> Prompt x fans into G = 8 parallel trajectories -> Verifier -> Gold Group Mean R_bar(x)
// ============================================================================
export function s49_grpo_group_relative_baseline(g: Stage, b: Clock): void {
  const intro = b.intro(0.5);
  const grpoOn = on(b, 'grpo', 42);
  const criticGone = off(b, 'dissolve', 48);
  const fanOn = on(b, 'sample8', 54);
  const scoreOn = on(b, 'score', 48);
  const meanOn = on(b, 'mean', 48);
  const validOn = on(b, 'valid', 42);

  // Subtle continuity echo: ghost of Coral Critic Tower dissolving cleanly to zero at `dissolve`
  const ghostA = intro * criticGone * 0.34;
  if (ghostA > 0.01) {
    for (let i = 0; i < 8; i++) {
      g.rect([1400, 210 + i * 52, 340, 36], P.coral, 1.5, ghostA, false, true);
    }
    safeText(g, 'No Critic Network', 1570, 172, 24, 'gloss', {color: P.coral, a: ghostA * 1.6});
  }

  // Top Header & GRPO Mean Formula
  safeText(g, 'GRPO · DeepSeekMath (2024)', 360, 96, 28, 'anchor', {
    color: P.gold,
    a: grpoOn,
    weight: 700,
  });
  g.tex(`b(x) = \\textcolor{${P.gold}}{\\bar{R}(x)} = \\frac{1}{G}\\sum_{j=1}^{G} R(x, y^{(j)})`, 1220, 98, 34, 'formula', {
    color: P.white,
    a: meanOn,
    write: on(b, 'mean', 46),
    glow: 10 * meanOn,
  });

  // Left Prompt Origin x
  const px = 170;
  const py = 490;
  drawRing(g, px, py, 36, P.gold, {st: 3.2, a: intro, glow: 14, main: true});
  drawGlowDot(g, px, py, 10, P.gold, {a: intro, glow: 14});
  g.tex('x', px, py, 30, 'formula', {color: P.white, a: intro});
  safeText(g, 'Prompt', px, py - 60, 22, 'gloss', {color: P.gold, a: intro * 0.9});
  g.tex(`\\pi_{\\theta_{\\mathrm{old}}}`, px + 145, py - 190, 28, 'formula', {
    color: P.cyan,
    a: fanOn,
  });

  // G = 8 Parallel Rollout Trajectories (3 successes, 5 failures -> mean = 3/8 = 0.375)
  const rewards = [1, 0, 1, 0, 0, 1, 0, 0];
  const verX = 1090;
  const yTop = 210;
  const yBot = 770;

  // Vertical Verifier Gate Spine
  g.line([verX, yTop - 26, verX, yBot + 26], P.cyan, 2.2, clamp(fanOn * 0.4 + scoreOn * 0.6) * 0.75, false, true, true);
  safeText(g, 'Verifier', verX, yTop - 46, 22, 'anchor', {color: P.cyan, a: scoreOn, weight: 700});

  for (let i = 0; i < 8; i++) {
    const ty = mix(yTop, yBot, i / 7);
    const isWin = rewards[i] === 1;
    const laneT = ease((clamp(intro * 0.2 + fanOn * 0.8) - i * 0.04) / 0.65);

    const p0: Point = [px + 38, py];
    const c1: Point = [px + 250, py];
    const c2: Point = [verX - 310, ty];
    const p1: Point = [verX - 18, ty];

    // Smooth color crossfade from neutral cyan rollout -> green/coral scored trajectory
    const [neutralA, scoredA] = crossfade(scoreOn);
    const targetCol = isWin ? P.green : P.coral;

    g.bezier(p0, c1, c2, p1, P.cyan, {
      st: 2.6,
      a: laneT * (neutralA * 0.85 + 0.08),
      t: laneT,
      main: i === 0 || i === 7,
    });
    if (scoredA > 0.01) {
      g.bezier(p0, c1, c2, p1, targetCol, {
        st: isWin ? 3.8 : 2.2,
        a: laneT * scoredA * (isWin ? 0.95 : 0.62),
        t: laneT,
        glow: isWin ? 12 * scoredA : 0,
        main: i === 0 || i === 7,
      });
    }

    // Trajectory index label y^{(i)}
    g.tex(`y^{(${i + 1})}`, 865, ty - 20, 22, 'formula', {
      color: P.gloss,
      a: laneT * 0.85,
    });

    // Reward node & score badge on right of Verifier
    if (scoreOn > 0.05) {
      drawGlowDot(g, verX, ty, isWin ? 8 : 6, targetCol, {a: scoreOn, glow: isWin ? 12 : 6});
      g.tex(`\\textcolor{${targetCol}}{R_{${i + 1}} = ${rewards[i]}}`, verX + 86, ty, 24, 'formula', {
        color: targetCol,
        a: scoreOn,
      });
    }
  }

  // Far-Right Empirical Group Mean Gauge (x = 1365..1790, y = 230..750)
  const gx0 = 1385;
  const gx1 = 1765;
  const gyTop = 250; // R = 1
  const gyBot = 710; // R = 0
  const gaugeVis = clamp(scoreOn * 0.5 + meanOn * 0.5);

  // Axis for R in [0, 1]
  g.line([gx0, gyBot, gx1, gyBot], P.axis, 1.8, gaugeVis * 0.75, false, true);
  g.line([gx0, gyTop, gx1, gyTop], P.axis, 1.4, gaugeVis * 0.55, false, false, true);
  g.text('0', gx0 - 22, gyBot, 22, 'number', {color: P.coral, a: gaugeVis, align: 'right'});
  g.text('1', gx0 - 22, gyTop, 22, 'number', {color: P.green, a: gaugeVis, align: 'right'});

  // Plot all 8 empirical reward dots on the gauge
  for (let i = 0; i < 8; i++) {
    const dx = mix(gx0 + 36, gx1 - 36, i / 7);
    const isWin = rewards[i] === 1;
    const dy = isWin ? gyTop : gyBot;
    drawGlowDot(g, dx, dy, 8.5, isWin ? P.green : P.coral, {
      a: scoreOn * 0.92,
      glow: isWin ? 12 : 6,
      main: i === 0 || i === 7,
    });
  }

  // Warm Gold Horizontal Group Mean Line R_bar = 3/8 = 0.375
  const meanVal = 3 / 8;
  const meanY = mix(gyBot, gyTop, meanVal);
  if (meanOn > 0.01) {
    const lineEnd = mix(gx0 - 10, gx1 + 16, meanOn);
    g.line([gx0 - 10, meanY, lineEnd, meanY], P.gold, 4.2, meanOn, false, true, false, 16);
    g.tex(`\\textcolor{${P.gold}}{\\bar{R}(x)}`, gx1 - 60, meanY - 34, 30, 'formula', {
      color: P.gold,
      a: meanOn,
    });
    // Vertical residual stems from each rollout to R_bar
    for (let i = 0; i < 8; i++) {
      const dx = mix(gx0 + 36, gx1 - 36, i / 7);
      const isWin = rewards[i] === 1;
      const dy = isWin ? gyTop : gyBot;
      g.line([dx, meanY, dx, mix(meanY, dy, meanOn)], isWin ? P.green : P.coral, 2.4, meanOn * 0.72, false, false);
    }
  }

  // Bottom validity callout
  safeText(g, 'Depends Purely on Prompt x', 1575, 782, 23, 'anchor', {
    color: P.gold,
    a: validOn,
    weight: 700,
  });
}

// ============================================================================
// Scene 50: s50_grpo_concrete_eight_rollouts (2737f)
// Tengyu Ma's Exact Eight-Rollout Arithmetic:
// Upper: Hard Prompt [1,0,0,0,0,0,0,0] -> R_bar = 1/8 -> +7/8 vs -1/8
// Lower: Medium Prompt [1,1,1,1,0,0,0,0] -> R_bar = 0.5 -> +0.5 vs -0.5
// Right: Eq. 18.7 Normalized Advantage A_hat_i & Token Broadcast
// ============================================================================
export function s50_grpo_concrete_eight_rollouts(g: Stage, b: Clock): void {
  const intro = b.intro(0.5);
  const hardOn = on(b, 'hard', 45);
  const hardMeanOn = on(b, 'hardMean', 45);
  const hardAdvOn = on(b, 'hardAdv', 54);
  const medOn = on(b, 'med', 48);
  const medMeanOn = on(b, 'medMean', 54);
  const normOn = on(b, 'norm', 48);
  const bcastOn = on(b, 'broadcast', 48);

  const drawEightTrack = (cfg: {
    title: string;
    rewards: readonly number[];
    meanVal: number;
    meanTex: string;
    posLbl: string;
    negLbl: string;
    baseY: number;
    scaleH: number;
    vis: number;
    meanVis: number;
    advVis: number;
  }) => {
    const {title, rewards, meanVal, meanTex, posLbl, negLbl, baseY, scaleH, vis, meanVis, advVis} = cfg;
    if (vis <= 0.01) return;

    const x0 = 135;
    const x1 = 1095;
    const colW = 74;

    safeText(g, title, x0, baseY - scaleH - 42, 26, 'anchor', {
      color: P.white,
      a: vis,
      align: 'left',
      weight: 700,
    });
    g.tex(meanTex, x1, baseY - scaleH - 40, 28, 'formula', {
      color: P.gold,
      a: meanVis,
      align: 'right',
    });

    // Zero / baseline axis
    g.line([x0 - 15, baseY, x1 + 15, baseY], P.gloss, 2.0, vis * 0.8, false, true);
    g.text('0', x0 - 30, baseY, 20, 'number', {color: P.gloss, a: vis, align: 'right'});

    // Golden mean reference line (shifts smoothly onto the 0 axis as we subtract R_bar!)
    const meanLineY = mix(baseY - meanVal * scaleH, baseY, advVis);
    if (meanVis > 0.01) {
      g.line([x0 - 10, meanLineY, x1 + 10, meanLineY], P.gold, 2.8, meanVis * mix(0.95, 0.55, advVis), false, false, true, 10);
    }

    for (let i = 0; i < 8; i++) {
      const cx = mix(x0 + 55, x1 - 55, i / 7);
      const r = rewards[i];
      const adv = r - meanVal;
      // Smoothly morph height from raw reward r -> centered advantage (r - R_bar)
      const val = mix(r, adv, advVis);
      const barH = Math.abs(val) * scaleH;
      const isPos = val >= 0;
      const colTop = isPos ? P.green : P.coral;
      const colBot = isPos ? P.cyan : P.orange;

      if (barH > 2) {
        const yTopBar = isPos ? baseY - barH : baseY;
        g.gradRect([cx - colW * 0.5, yTopBar, colW, barH], colTop, colBot, {
          dir: 'y',
          line: colTop,
          st: 1.8,
          a: vis * 0.92,
          glow: isPos ? 12 * advVis : 6 * advVis,
          main: true,
        });
      } else {
        // Zero-reward dot before subtraction
        drawGlowDot(g, cx, baseY, 5.5, P.axis, {a: vis * (1 - advVis)});
      }

      // Raw binary label (fades out as advantage label fades in)
      const rawA = vis * (1 - advVis);
      if (rawA > 0.02) {
        g.text(String(r), cx, isPos ? baseY - barH - 22 : baseY - 22, 22, 'number', {
          color: r === 1 ? P.green : P.gloss,
          a: rawA,
        });
      }
      // Advantage readout (+7/8, -1/8 or +0.5, -0.5)
      if (advVis > 0.02) {
        const lblY = isPos ? baseY - barH - 22 : baseY + barH + 24;
        g.text(r === 1 ? posLbl : negLbl, cx, lblY, 22, 'number', {
          color: r === 1 ? P.green : P.coral,
          a: advVis,
          weight: r === 1 ? 700 : 400,
        });
      }
    }
  };

  // ---- UPPER WORKBENCH: Hard Prompt [1, 0, 0, 0, 0, 0, 0, 0] ----
  drawEightTrack({
    title: 'Hard Prompt · 1/8 Correct',
    rewards: [1, 0, 0, 0, 0, 0, 0, 0],
    meanVal: 1 / 8,
    meanTex: `\\textcolor{${P.gold}}{\\bar{R} = \\tfrac{1}{8}}`,
    posLbl: '+7/8',
    negLbl: '-1/8',
    baseY: 325,
    scaleH: 175,
    vis: clamp(intro * 0.45 + hardOn * 0.55),
    meanVis: hardMeanOn,
    advVis: hardAdvOn,
  });

  // Subtle horizontal separator between Hard and Medium workbenches
  g.line([120, 442, 1110, 442], P.axis, 1.2, medOn * 0.45, false, false, true);

  // ---- LOWER WORKBENCH: Medium Prompt [1, 1, 1, 1, 0, 0, 0, 0] ----
  // Subtle standby axis rail is visible from intro so the twin workbench structure is anchored immediately.
  const medRailVis = clamp(intro * 0.24 + medOn * 0.76);
  g.line([120, 675, 1110, 675], P.axis, 1.8, medRailVis * 0.75, false, true);
  drawEightTrack({
    title: 'Medium Prompt · 4/8 Correct',
    rewards: [1, 1, 1, 1, 0, 0, 0, 0],
    meanVal: 0.5,
    meanTex: `\\textcolor{${P.gold}}{\\bar{R} = 0.5}`,
    posLbl: '+0.5',
    negLbl: '-0.5',
    baseY: 675,
    scaleH: 155,
    vis: medOn,
    meanVis: medMeanOn,
    advVis: medMeanOn,
  });

  // ---- RIGHT PANEL: Eq. 18.7 Standardized Advantage & Sequence-Wide Broadcast ----
  const rx = 1190;
  g.line([rx, 115, rx, 795], P.axis, 1.4, clamp(intro * 0.25 + normOn * 0.75) * 0.45, false, false, true);

  const panelCx = 1525;
  safeText(g, 'Eq. 18.7 · Group Advantage', panelCx, 138, 25, 'anchor', {
    color: P.gold,
    a: normOn,
    weight: 700,
  });

  // Standardized GRPO Advantage Formula (finishes well before stableFrame 2600)
  g.tex(`\\textcolor{${P.gold}}{\\hat{A}_i} = \\frac{R_i - \\bar{R}}{\\textcolor{${P.cyan}}{s_R + \\epsilon}}`, panelCx, 275, 46, 'formula', {
    color: P.white,
    a: normOn,
    write: on(b, 'norm', 46),
    glow: 12 * normOn,
  });

  // Sequence-wide broadcast diagram: A_hat_i fanning down to every token in completion i
  if (bcastOn > 0.01) {
    const srcX = panelCx;
    const srcY = 425;
    drawRing(g, srcX, srcY, 32, P.gold, {st: 3.0, a: bcastOn, glow: 14, main: true});
    g.tex(`\\textcolor{${P.gold}}{\\hat{A}_i}`, srcX, srcY, 28, 'formula', {color: P.gold, a: bcastOn});

    const tokY = 640;
    const tokLabels: readonly {latex: string}[] = [
      {latex: 'y_1^{(i)}'},
      {latex: 'y_2^{(i)}'},
      {latex: 'y_3^{(i)}'},
      {latex: '\\cdots'},
      {latex: 'y_T^{(i)}'},
    ];
    for (let k = 0; k < tokLabels.length; k++) {
      const tx = mix(1275, 1775, k / (tokLabels.length - 1));
      const dropA = ease((bcastOn - k * 0.06) / 0.5);
      g.bezier(
        [srcX, srcY + 34],
        [srcX, srcY + 110],
        [tx, tokY - 95],
        [tx, tokY - 34],
        P.gold,
        {st: 2.4, a: dropA * 0.88, t: dropA, arrow: true, glow: 10, main: true},
      );
      g.rect([tx - 40, tokY - 26, 80, 52], P.cyan, 2.0, dropA * 0.9, true);
      g.tex(tokLabels[k].latex, tx, tokY, 22, 'formula', {color: P.white, a: dropA});
    }
    safeText(g, 'Broadcast Across All Tokens', panelCx, 725, 22, 'gloss', {
      color: P.gold,
      a: bcastOn * 0.9,
    });
  }
}
