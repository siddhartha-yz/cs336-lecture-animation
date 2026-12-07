// Scenes 8-12: Task-Verifier Gap Question, Mill Isolation Loop, Author & Mechanical Gate, Blind Review, 28-Thread Fan-Out.
import {
  Clock,
  P,
  Stage,
  arc,
  checkMark,
  clamp,
  col,
  crossMark,
  cycle,
  focalDot,
  frameBox,
  gradBox,
  hCtl,
  hPath,
  ink,
  lerpBox,
  matteBox,
  mix,
  mono,
  padlock,
  ramp,
  span,
  spot,
  tex,
  tokenDot,
  type Bounds,
  type Ink,
  type XY,
} from './kit';

// ── Scene 8: task_verifier_gap_question (question, frames=1878, hold=180, stable=[905, 1597]) ─
// CRITICAL: Keep (960, 831)/(960, 843) & y=740..1080 completely clear for automatic 180f gold countdown!
export function taskVerifierGapQuestion(g: Stage, b: Clock) {
  const f = b.frame;
  const intro = b.intro(0.45);

  // Subtle top checklist of existing safeguards (588..1020), softly dimming when paradox hits (1176)
  const paradox = ramp(f, 1176, 42);
  const safeA = intro * mix(0.88, 0.3, paradox);
  const guards: readonly [string, number][] = [
    ['Random Paths', 588],
    ['Flaky Filter', 696],
    ['Git Sanitize', 786],
    ['Dual-Container', 954],
  ];
  for (let i = 0; i < guards.length; i++) {
    const [lbl, beat] = guards[i];
    const gx = 370 + i * 392;
    const on = ramp(f, beat, 26);
    checkMark(g, gx - 96, 108, 15, P.green, safeA * on);
    ink(g, lbl, gx + 4, 109, 21, safeA * spot(on, 0.34), P.gloss, 'center', 'gloss');
  }
  g.line([230, 144, 1690, 144], P.axis, 1, safeA * 0.45);

  // ── Two Floating Parallel Jewel-Gradient Regions Separated by Central Chasm (y = 216..668)
  // Left: True Spec covers y = 232..540 (all genuinely valid solutions)
  const leftX = 246;
  const leftW = 472;
  const specY0 = 232;
  const specH = 308;

  gradBox(g, [leftX, specY0, leftW, specH], P.cyan, P.green, intro, {
    dir: 'y',
    line: P.white,
    st: 1.4,
    fillAlpha: 0.24,
    main: true,
  });
  ink(g, 'True Spec', leftX + leftW / 2, specY0 - 30, 26, intro, P.cyan, 'center', 'anchor', 700);
  ink(g, '自然语言真实意图', leftX + leftW / 2, specY0 + specH / 2 - 8, 22, intro * 0.9, P.white, 'center', 'anchor');
  ink(g, 'Valid Behavior Space', leftX + leftW / 2, specY0 + specH / 2 + 28, 20, intro * 0.78, P.gloss, 'center', 'gloss');

  // Right: Test Suite covers y = 336..644 (shifted down: misses top of True Spec, admits bottom shortcuts!)
  const rightX = 1202;
  const rightW = 472;
  const testY0 = 336;
  const testH = 308;

  gradBox(g, [rightX, testY0, rightW, testH], P.blue, P.lightCyan, intro, {
    dir: 'y',
    line: P.white,
    st: 1.4,
    fillAlpha: 0.24,
    main: true,
  });
  ink(g, 'Test Suite', rightX + rightW / 2, testY0 - 30, 26, intro, P.white, 'center', 'anchor', 700);
  ink(g, '自动化测试判分边界', rightX + rightW / 2, testY0 + testH / 2 - 8, 22, intro * 0.9, P.white, 'center', 'anchor');
  ink(g, 'Executable Assertions', rightX + rightW / 2, testY0 + testH / 2 + 28, 20, intro * 0.78, P.gloss, 'center', 'gloss');

  // Subtle dashed alignment hairlines highlighting the vertical mismatch gap
  g.line([leftX + leftW, specY0, rightX, specY0], P.axis, 1.2, intro * 0.35, false, false, true);
  g.line([leftX + leftW, testY0 + testH, rightX, testY0 + testH], P.axis, 1.2, intro * 0.35, false, false, true);

  // Center Question Mark floating cleanly in open black space
  ink(g, '?', 960, 444, 72, intro * paradox, P.gold, 'center', 'question', 700);
  ink(g, 'Task–Verifier Gap', 960, 512, 22, intro * paradox * 0.9, P.gold, 'center', 'anchor', 700);

  // ── Upper Trajectory (y = 282): Valid Green Patch Bounces Off Narrow Test Wall -> False Negative (FN)
  const fnIn = intro * ramp(f, 1420, 44);
  if (fnIn > 0.004) {
    const fnY = 282;
    const hitX = rightX - 18;
    const pHit = ramp(f, 1445, 75);
    const curX = mix(leftX + leftW - 36, hitX, pHit);
    g.line([leftX + leftW - 36, fnY, curX, fnY], P.green, 3.0, fnIn, true);
    if (pHit > 0.04 && pHit < 0.98) {
      focalDot(g, curX, fnY, 6, P.green, fnIn, 6);
    }
    // Solid blocking lip above Test Suite (y = 232..334)
    g.line([rightX, specY0, rightX, testY0], P.coral, 4.0, fnIn);
    // Crisp bounce deflection arrow
    const bounce = ramp(f, 1520, 38);
    if (bounce > 0.01) {
      g.bezier([hitX, fnY], [hitX - 38, fnY - 12], [hitX - 58, fnY - 40], [hitX - 86, fnY - 56], P.coral, {
        st: 2.4,
        a: fnIn * bounce,
        t: bounce,
        arrow: true,
      });
      crossMark(g, rightX, fnY, 18, P.coral, fnIn * bounce);
    }
    ink(g, 'Valid Patch', 960, fnY - 30, 21, fnIn, P.green, 'center', 'anchor', 700);
    ink(g, 'FN 误杀正确解', rightX + 18, fnY, 22, fnIn * clamp(0.4 + 0.6 * bounce), P.coral, 'left', 'anchor', 700);
  }

  // ── Lower Trajectory (y = 594): Sneaky Coral Shortcut Slips Through Bottom Gap -> False Positive (FP)
  const fpIn = intro * ramp(f, 1620, 44);
  if (fpIn > 0.004) {
    const fpY = 594;
    const slip = ramp(f, 1650, 95);
    const startX = leftX + leftW - 36;
    const endX = rightX + 128;
    const curX = mix(startX, endX, slip);
    g.line([startX, fpY, curX, fpY], P.coral, 3.0, fpIn, true);
    if (slip > 0.04 && slip < 0.98) {
      focalDot(g, curX, fpY, 6, P.coral, fpIn, 6);
    }
    // Deceptive PASS check inside Test Suite bottom region (outside True Spec!)
    const passIn = ramp(f, 1740, 34);
    if (passIn > 0.01) {
      checkMark(g, endX + 26, fpY, 18, P.gold, fpIn * passIn);
      mono(g, 'PASS', endX + 54, fpY + 1, 22, fpIn * passIn, P.gold, 'left', 700);
    }
    ink(g, '作弊取巧', 960, fpY - 28, 21, fpIn, P.coral, 'center', 'anchor', 700);
    ink(g, 'FP Reward Hack', 960, fpY + 34, 21, fpIn * clamp(0.4 + 0.6 * passIn), P.gold, 'center', 'anchor', 700);
  }
}

// ── Scene 9: mill_four_stage_loop_reveal (frames=2323, stable=[1079, 1975]) ─────────────────
export function millFourStageLoopReveal(g: Stage, b: Clock) {
  const f = b.frame;
  const intro = b.intro(0.45);

  // Subtle floating concept heading
  ink(g, 'Mill Automated Refinement', 960, 74, 34, intro, P.white, 'center', 'anchor', 700);
  ink(g, '三隔离智能体与双确定性规则门', 960, 108, 20, intro * 0.85, P.gloss, 'center', 'gloss');

  // ── Top Pinned Fixed Anchors: instruction.md (Fixed) & environment/ (Fixed)
  const pinIn = intro * ramp(f, 924, 40);
  const pinA = intro * mix(0.45, 1.0, pinIn);

  matteBox(g, [470, 146, 360, 62], P.blue, pinA, {line: P.white, st: 1.35, fillAlpha: 0.24, main: true});
  padlock(g, 506, 177, 17, P.lightCyan, pinA);
  mono(g, 'instruction.md', 658, 170, 21, pinA, P.white, 'center', 700);
  ink(g, '冻结题面', 658, 196, 18, pinA * 0.88, P.lightCyan, 'center', 'source');

  matteBox(g, [1090, 146, 360, 62], P.blue, pinA, {line: P.white, st: 1.35, fillAlpha: 0.24, main: true});
  padlock(g, 1126, 177, 17, P.lightCyan, pinA);
  mono(g, 'environment/', 1278, 170, 21, pinA, P.white, 'center', 700);
  ink(g, '冻结环境', 1278, 196, 18, pinA * 0.88, P.lightCyan, 'center', 'source');

  // Mutable focus targets directly beneath: tests/ + traps/ + alternatives/
  const testOn = ramp(f, 1230, 34);
  const trapOn = ramp(f, 1464, 30);
  const altOn = ramp(f, 1518, 30);

  matteBox(g, [850, 238, 220, 50], P.gold, intro * spot(testOn, 0.34), {
    line: P.white,
    st: 1.4,
    fillAlpha: 0.86,
    main: true,
  });
  mono(g, 'tests/', 960, 264, 22, intro * spot(testOn, 0.34), P.bg, 'center', 700);

  matteBox(g, [560, 242, 220, 44], P.coral, intro * spot(trapOn, 0.28), {
    line: P.white,
    st: 1.25,
    fillAlpha: 0.24,
    main: false,
  });
  mono(g, 'traps/', 670, 265, 20, intro * spot(trapOn, 0.28), P.coral, 'center', 700);

  matteBox(g, [1140, 242, 220, 44], P.green, intro * spot(altOn, 0.28), {
    line: P.white,
    st: 1.25,
    fillAlpha: 0.24,
    main: false,
  });
  mono(g, 'alternatives/', 1250, 265, 20, intro * spot(altOn, 0.28), P.green, 'center', 700);

  // Quiet horizontal divider beneath fixed anchors
  g.line([210, 314, 1710, 314], P.axis, 1, intro * 0.36);

  // ── Three Air-Gapped Agent Rooms Separated by Crisp Vertical Dashed Isolation Curtains
  const isoIn = ramp(f, 1674, 38);
  const wAuthor = span(f, 1818, 1884, 20, 24);
  const wSolver = span(f, 1884, 1938, 20, 24);
  const wReviewer = span(f, 1938, 2046, 20, 24);
  const gatePhase = ramp(f, 2046, 32);
  const preIso = 1 - ramp(f, 1818, 22);
  const settleAll = ramp(f, 2260, 36);

  const aAuthor = intro * spot(clamp(wAuthor + preIso * 0.85 + settleAll), 0.24);
  const aSolver = intro * spot(clamp(wSolver + preIso * 0.85 + settleAll), 0.24);
  const aReviewer = intro * spot(clamp(wReviewer + preIso * 0.85 + settleAll), 0.24);

  // Two razor-sharp vertical dashed isolation curtains (NO boxes around rooms!)
  const curtainA = intro * clamp(0.42 + 0.58 * isoIn);
  g.line([704, 344, 704, 608], P.white, 2.0, curtainA, false, true, true);
  g.line([1216, 344, 1216, 608], P.white, 2.0, curtainA, false, true, true);
  ink(g, 'Context Barrier', 704, 332, 18, curtainA * 0.85, P.gloss, 'center', 'source');
  ink(g, 'Context Barrier', 1216, 332, 18, curtainA * 0.85, P.gloss, 'center', 'source');

  // Gliding 1.5px gold Manim SurroundingRectangle tracking Author -> Solver -> Reviewer
  const roomCx = mix(mix(438, 960, ramp(f, 1872, 26)), 1482, ramp(f, 1926, 26));
  const roomTrackA = intro * span(f, 1812, 2054, 20, 26) * 0.86;
  if (roomTrackA > 0.004) {
    frameBox(g, [roomCx - 156, 404, 312, 176], P.gold, roomTrackA, {st: 1.5});
  }

  const rooms: readonly [number, string, string, string, Ink, Ink, number][] = [
    [438, 'Author', '需求拆解与测试精修', 'Blind Alt + Traps', P.blue, P.lightCyan, aAuthor],
    [960, 'Solver', '屏蔽测试独立求解', 'Tests Hidden', P.cyan, P.green, aSolver],
    [1482, 'Reviewer', '盲审缺陷与作弊分类', 'No Author Notes', P.purple, P.magenta, aReviewer],
  ];
  for (const [cx, name, zh, note, c1, c2, a] of rooms) {
    gradBox(g, [cx - 144, 416, 288, 74], c1, c2, a, {
      dir: 'x',
      line: P.white,
      st: 1.4,
      fillAlpha: 0.9,
      main: true,
    });
    ink(g, name, cx, 454, 28, a, P.bg, 'center', 'anchor', 700);
    ink(g, zh, cx, 524, 20, a * 0.92, P.white, 'center', 'gloss');
    ink(g, note, cx, 558, 20, a * 0.8, c1, 'center', 'anchor');
  }

  // ── Two Agent-Free Deterministic Rule Modules Below (y = 668..748)
  const aGate = intro * spot(clamp(ramp(f, 2170, 28) + (1 - gatePhase) * 0.4), 0.34);
  const aCtrl = intro * spot(clamp(ramp(f, 2240, 28) + (1 - gatePhase) * 0.4), 0.34);

  // Mechanical Gate between Author and Solver
  gradBox(g, [524, 668, 340, 76], P.gold, P.orange, aGate, {dir: 'x', line: P.gold, st: 1.4, fillAlpha: 0.2, main: true});
  ink(g, 'Mechanical Gate', 694, 696, 23, aGate, P.gold, 'center', 'anchor', 700);
  ink(g, '无智能体规则门禁', 694, 726, 20, aGate * 0.88, P.gloss, 'center', 'gloss');

  // Controller after Reviewer
  gradBox(g, [1056, 668, 340, 76], P.blue, P.lightCyan, aCtrl, {dir: 'x', line: P.lightCyan, st: 1.4, fillAlpha: 0.2, main: true});
  ink(g, 'Controller', 1226, 696, 23, aCtrl, P.lightCyan, 'center', 'anchor', 700);
  ink(g, '无智能体状态分流', 1226, 726, 20, aCtrl * 0.88, P.gloss, 'center', 'gloss');

  // Orbiting flow arcs connecting the full 4-stage loop (restrained glow=6 on 2 alternating pulses)
  const flowA = intro * ramp(f, 700, 48);
  const arcs: readonly [XY, XY, XY, XY, Ink][] = [
    [[438, 578], [438, 706], [486, 706], [520, 706], P.cyan],
    [[868, 706], [960, 706], [960, 624], [960, 578], P.gold],
    [[1106, 453], [1216, 453], [1264, 453], [1334, 453], P.green],
    [[1482, 578], [1482, 706], [1434, 706], [1400, 706], P.purple],
  ];
  for (let i = 0; i < arcs.length; i++) {
    const [p0, c1, c2, p1, color] = arcs[i];
    g.bezier(p0, c1, c2, p1, color, {st: 2.0, a: flowA * 0.78, t: flowA, arrow: true});
    const pts: XY[] = Array.from({length: 25}, (_, k) => {
      const t = k / 24;
      const u = 1 - t;
      return [
        u * u * u * p0[0] + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t * t * t * p1[0],
        u * u * u * p0[1] + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t * t * t * p1[1],
      ];
    });
    tokenDot(g, pts, cycle(f, 120, i * 0.25), color, flowA * 0.92, 5.2, i === 0 || i === 2 ? 6 : 0);
  }
}

// ── Scene 10: mill_author_and_mechanical_gate (frames=2129, stable=[986, 1809]) ─────────────
export function millAuthorAndMechanicalGate(g: Stage, b: Clock) {
  const f = b.frame;
  const intro = b.intro(0.45);

  // Spotlight shift: Left Authoring (0..1500) -> Right Mechanical Gate (1500..2129)
  const gateFocus = ramp(f, 1510, 44);
  const aLeft = intro * spot(1 - gateFocus, 0.26);
  const aRight = intro * spot(gateFocus, 0.34);

  // Quiet vertical center hairline separating Authoring (left) from Mechanical Gate (right)
  g.line([936, 156, 936, 756], P.axis, 1.2, intro * 0.38);

  // ── Left Apparatus: Author + Living Blind Curtain (NO banned "Phase A/B" labels!)
  ink(g, 'Requirement-Driven Authoring', 520, 128, 27, aLeft, P.cyan, 'center', 'anchor', 700);
  const openCurtain = ramp(f, 1086, 62); // Curtain physically slides open at 1116!

  // Strictly sequenced mode subtitle (>= 20f clean dark breath between blind fade-out and trap fade-in)
  const blindSubA = aLeft * (1 - ramp(f, 1070, 22));
  const trapSubA = aLeft * ramp(f, 1114, 24);
  ink(g, '盲写独立替代解', 520, 166, 20, blindSubA, P.green, 'center', 'gloss');
  ink(g, '揭幕构造单需求陷阱', 520, 166, 20, trapSubA, P.coral, 'center', 'gloss');

  // Top visible inputs: instruction.md + base repo
  matteBox(g, [186, 214, 306, 56], P.blue, aLeft, {line: P.white, st: 1.25, fillAlpha: 0.24, main: true});
  mono(g, 'instruction.md', 339, 243, 21, aLeft, P.white, 'center', 700);
  matteBox(g, [524, 214, 306, 56], P.blue, aLeft, {line: P.white, st: 1.25, fillAlpha: 0.24, main: true});
  mono(g, 'base repo', 677, 243, 21, aLeft, P.white, 'center', 700);

  // Middle Reference Patch & Tests behind a PHYSICAL SLIDING MATTE CURTAIN
  const refX = 186;
  const refY = 324;
  const refW = 644;
  const refH = 114;

  // Strictly sequence blind label fade-out (f=1068..1090) BEFORE revealed reference labels appear (f=1116..1142)
  const blindTxtA = aLeft * (1 - ramp(f, 1068, 22));
  const refTextA = aLeft * ramp(f, 1116, 26);

  // Underlying Reference Patch & Original Tests (boxes emerge with curtain, text appears after blind label clears!)
  matteBox(g, [refX, refY, 306, refH], P.cyan, aLeft * openCurtain, {
    line: P.white,
    st: 1.35,
    fillAlpha: 0.24,
    main: false,
  });
  ink(g, 'Reference Patch', refX + 153, refY + 46, 22, refTextA, P.cyan, 'center', 'anchor', 700);
  ink(g, '参考实现补丁', refX + 153, refY + 80, 20, refTextA * 0.88, P.gloss, 'center', 'gloss');

  matteBox(g, [refX + 338, refY, 306, refH], P.gold, aLeft * openCurtain, {
    line: P.white,
    st: 1.35,
    fillAlpha: 0.24,
    main: false,
  });
  ink(g, 'Original Tests', refX + 491, refY + 46, 22, refTextA, P.gold, 'center', 'anchor', 700);
  ink(g, '回归测试补强', refX + 491, refY + 80, 20, refTextA * 0.88, P.gloss, 'center', 'gloss');

  // Sliding Blind Curtain covering the Reference block during Blind Authoring
  const curtW = refW * (1 - openCurtain);
  if (curtW > 2) {
    const cx0 = refX + refW - curtW;
    matteBox(g, [cx0, refY, curtW, refH], P.axis, aLeft * (1 - openCurtain * 0.2), {
      line: P.white,
      st: 1.4,
      fillAlpha: 0.52,
      main: true,
    });
    if (blindTxtA > 0.004) {
      ink(g, '盲隔参考答案', refX + refW / 2, refY + refH / 2 + 1, 22, blindTxtA, P.white, 'center', 'anchor', 700);
    }
  }

  // Requirement decomposition + Independent Alternative (bottom-left, lights at 756..966)
  const altIn = ramp(f, 890, 44);
  gradBox(g, [186, 514, 296, 194], P.cyan, P.green, aLeft * spot(altIn, 0.34), {
    dir: 'y',
    line: P.white,
    st: 1.35,
    fillAlpha: 0.22,
    main: true,
  });
  gradBox(g, [186, 514, 296, 42], P.cyan, P.green, aLeft * spot(altIn, 0.34), {
    dir: 'x',
    line: P.white,
    st: 1.25,
    fillAlpha: 0.92,
    main: false,
  });
  ink(g, 'Independent Alt', 334, 536, 22, aLeft * spot(altIn, 0.34), P.bg, 'center', 'anchor', 700);
  ink(g, 'Explicit + Implied Reqs', 334, 600, 20, aLeft * spot(altIn, 0.34), P.white, 'center', 'anchor');
  ink(g, '独立替代解', 334, 646, 20, aLeft * spot(altIn, 0.34) * 0.9, P.green, 'center', 'gloss');

  // Single-Requirement Traps (bottom-right of left half, peel out at 1360..1460)
  const trapsIn = ramp(f, 1340, 44);
  const trapLabels = ['Trap 1 (−Req 1)', 'Trap 2 (−Req 2)', 'Trap 3 (−Implied)'];
  for (let i = 0; i < 3; i++) {
    const ty = 514 + i * 68;
    const tOn = ramp(f, 1350 + i * 32, 26);
    const ta = aLeft * spot(clamp(trapsIn * tOn), 0.26);
    gradBox(g, [516, ty, 314, 56], P.coral, P.orange, ta, {dir: 'x', line: P.white, st: 1.3, fillAlpha: 0.26, main: i === 2});
    mono(g, trapLabels[i], 673, ty + 29, 20, ta, P.coral, 'center', 700);
  }

  // ── Right Apparatus: 4 Crisp Centered Manim Invariant Equations (Agent-Free Mechanical Gate)
  ink(g, 'Mechanical Gate', 1380, 128, 27, aRight, P.gold, 'center', 'anchor', 700);
  ink(g, '无智能体四重机械真值门禁', 1380, 166, 20, aRight * 0.88, P.gloss, 'center', 'gloss');

  // 4 clean horizontal rails + Manim equations (zero outer boxes!)
  // Carefully timed so NONE is half-written on stableFrames = [986, 1809]!
  const invs: readonly [string, number, number, string, Ink][] = [
    [`${col(P.cyan, '\\text{Ref}')} \\times 2 \\;=\\; ${col(P.green, '1')}`, 1732, 1786, 'Determinism', P.green],
    [`${col(P.gloss, '\\text{No-op}')} \\;=\\; ${col(P.coral, '0')}`, 1824, 1878, 'Non-Trivial', P.coral],
    [`\\forall\\,${col(P.coral, '\\text{Trap}')} \\;=\\; ${col(P.coral, '0')}`, 1924, 1978, 'FP ↓', P.coral],
    [`\\forall\\,${col(P.green, '\\text{Alt}')} \\;=\\; ${col(P.green, '1')}`, 2016, 2070, 'FN ↓', P.green],
  ];

  const gateEndAll = ramp(f, 2085, 34);
  // Smoothly gliding 1.5px gold Manim SurroundingRectangle down rows 0 -> 1 -> 2 -> 3
  const invRowY =
    266 +
    124 * ramp(f, 1812, 26) +
    124 * ramp(f, 1912, 26) +
    124 * ramp(f, 2004, 26);
  const invTrackA = aRight * ramp(f, 1720, 24) * (1 - gateEndAll * 0.72);
  if (invTrackA > 0.004) {
    frameBox(g, [1002, invRowY - 44, 760, 88], P.gold, invTrackA, {st: 1.5});
  }

  for (let i = 0; i < 4; i++) {
    const [latex, writeStart, tickBeat, tag, tagColor] = invs[i];
    const ry = 266 + i * 124;
    const nextStart = i < 3 ? invs[i + 1][1] : 2200;
    const rowSpot = span(f, writeStart - 10, nextStart, 22, 24);
    const rowA = aRight * spot(clamp(rowSpot + gateEndAll), 0.28);

    // Subtle Manim hairline beneath each equation row
    g.line([1008, ry + 54, 1756, ry + 54], P.axis, 1.2, aRight * 0.48, false, i === 0 || i === 3);
    // Clean index marker on left (restrained glow=6 ONLY on currently active invariant row)
    const dotA = aRight * clamp(0.42 + 0.58 * ramp(f, writeStart, 24));
    g.dot(1028, ry, 6.5, tagColor, dotA, i === 0 || i === 3, rowSpot > 0.2 ? 6 * rowSpot * dotA : 0);

    // Crisp Manim equation (starts write at 0, completes in 44f, never stalled!)
    const w = ramp(f, writeStart, 44);
    tex(g, latex, 1296, ry, 36, {a: rowA, write: w});

    // Green verification tick + quiet semantic tag on right
    const tick = ramp(f, tickBeat, 22);
    checkMark(g, 1582, ry, 19, P.green, aRight * tick);
    ink(g, tag, 1744, ry + 1, 21, aRight * clamp(0.28 + 0.72 * tick), tagColor, 'right', 'anchor', 700);
  }

  // Fail loopback note quietly below
  ink(g, '任一失配自动重修', 1380, 744, 20, aRight * 0.78, P.gloss, 'center', 'gloss');
}

// ── Scene 11: mill_blind_review_and_controller (frames=2219, stable=[1029, 1886]) ────────────
export function millBlindReviewAndController(g: Stage, b: Clock) {
  const f = b.frame;
  const intro = b.intro(0.45);

  // Spotlight flow: Solver(198..580) -> Reviewer & Taxonomy(580..1770) -> Controller(1770..2219)
  const wSol = span(f, 180, 590, 26, 28);
  const wRev = span(f, 590, 1785, 26, 28);
  const wCtrl = ramp(f, 1785, 28);
  const pre = 1 - ramp(f, 180, 26);
  const aSol = intro * spot(clamp(wSol + pre), 0.24);
  const aRev = intro * spot(clamp(wRev + pre), 0.24);
  const aCtrl = intro * spot(clamp(wCtrl + pre), 0.24);

  // ── Left Zone (x = 152..502): Verifier-Blind Solver x N
  ink(g, 'Solver × N', 324, 154, 26, aSol, P.green, 'center', 'anchor', 700);
  ink(g, '屏蔽测试独立采样', 324, 188, 20, aSol * 0.85, P.gloss, 'center', 'gloss');

  // Hidden verifier dashed block at top-left
  matteBox(g, [212, 232, 224, 54], P.coral, aSol * 0.55, {line: P.coral, st: 1.4, fillAlpha: 0.14, main: true});
  mono(g, 'tests/ (Hidden)', 324, 260, 20, aSol * 0.82, P.coral, 'center', 700);

  // 4 parallel matte candidate patch streams gliding silently rightward
  for (let i = 0; i < 4; i++) {
    const py = 352 + i * 78;
    g.line([164, py, 542, py], P.axis, 1.4, aSol * 0.65, true, i === 0 || i === 3);
    mono(g, `p${i + 1}`, 176, py - 22, 20, aSol * 0.88, P.green, 'left', 700);
    const u = cycle(f, 130, i * 0.25);
    const px = mix(196, 488, u);
    const env = aSol * clamp(u / 0.12) * clamp((1 - u) / 0.12);
    matteBox(g, [px, py - 14, 42, 28], P.green, env, {line: P.white, st: 1.1, fillAlpha: 0.86, main: false});
  }

  // ── Center Zone (x = 582..1234): Isolated Reviewer Magnifying Lens + 7 Taxonomy Checks + 3 Open Buckets
  ink(g, 'Blind Reviewer', 908, 154, 26, aRev, P.purple, 'center', 'anchor', 700);
  ink(g, 'No Traps, Alts, or Notes', 908, 188, 20, aRev * clamp(0.35 + 0.65 * ramp(f, 714, 30)), P.gloss, 'center', 'gloss');

  // Living minimalist vector magnifying glass with subtle jewel lens tint sweeping over the inspection strip
  const sweep = Math.sin(cycle(f, 220) * Math.PI * 2);
  const lensX = 908 + sweep * 130;
  const lensY = 336;
  const lensR = 64;
  g.poly(arc(lensX, lensY, lensR, 0, 2 * Math.PI, 40).slice(0, -1), {
    fill: P.purple,
    fill2: P.magenta,
    line: P.white,
    st: 2.2,
    a: aRev,
    fillAlpha: 0.18,
    main: true,
  });
  // Angled lens handle
  g.line([lensX + lensR * 0.72, lensY + lensR * 0.72, lensX + lensR * 1.45, lensY + lensR * 1.45], P.white, 4.2, aRev);

  // 7 compact taxonomy check items sweeping sequentially at 1146..1524
  const taxo: readonly [string, number][] = [
    ['Leak', 1146],
    ['Flaky', 1182],
    ['Strict', 1230],
    ['Build', 1290],
    ['Files', 1362],
    ['Net', 1428],
    ['Tamper', 1506],
  ];
  const tx0 = 612;
  const tStep = 98;
  const ty = 468;
  g.line([tx0 - 16, ty, tx0 + 6 * tStep + 16, ty], P.axis, 1.2, aRev * 0.5);
  for (let i = 0; i < taxo.length; i++) {
    const [lbl, beat] = taxo[i];
    const tx = tx0 + i * tStep;
    const on = ramp(f, beat, 24);
    const dotA = aRev * spot(on, 0.32);
    g.dot(tx, ty, mix(6, 9, on), P.purple, dotA);
    if (on > 0.01) g.dot(tx, ty, 4, P.white, aRev * on);
    ink(g, lbl, tx, ty + 30, 20, dotA, P.white, 'center', 'anchor');
  }

  // 3 Open U-shaped jewel grading buckets below (correct / FN / FP)
  const buckets: readonly [string, Ink, Ink, number, number][] = [
    ['correct', P.cyan, P.green, 1638, 3],
    ['FN', P.gold, P.orange, 1662, 2],
    ['FP', P.coral, P.orange, 1728, 2],
  ];
  for (let i = 0; i < 3; i++) {
    const [lbl, c1, c2, beat, count] = buckets[i];
    const color = i === 0 ? P.green : c1;
    const bx = 636 + i * 204;
    const by = 582;
    const bw = 136;
    const bh = 96;
    const on = ramp(f, beat, 28);
    const ba = aRev * spot(on, 0.34);
    // Open U-shaped tray (left wall, bottom floor, right wall — zero top lid!)
    g.path(
      [
        [bx, by],
        [bx, by + bh],
        [bx + bw, by + bh],
        [bx + bw, by],
      ],
      color,
      2.2,
      ba,
      true,
    );
    // Stacked jewel trial tokens inside each bucket
    for (let k = 0; k < count; k++) {
      const kOn = clamp((on - k * 0.22) / 0.45);
      const ky = by + bh - 22 - k * 24 - (1 - kOn) * 32;
      if (kOn > 0.01) {
        gradBox(g, [bx + 18, ky, bw - 36, 18], c1, c2, ba * kOn, {dir: 'x', line: P.white, st: 1, fillAlpha: 0.9, main: false});
      }
    }
    mono(g, lbl, bx + bw / 2, by + bh + 30, 22, ba, color, 'center', 700);
  }

  // ── Right Zone (x = 1326..1768): Minimalist 4-Branch Controller State Diagram
  ink(g, 'Controller', 1546, 154, 26, aCtrl, P.lightCyan, 'center', 'anchor', 700);
  ink(g, '四态确定性分流', 1546, 188, 20, aCtrl * 0.85, P.gloss, 'center', 'gloss');

  const nodeX = 1322;
  const nodeY = 472;
  g.line([1242, nodeY, nodeX - 16, nodeY], P.white, 1.8, intro * 0.7, true);
  // Single restrained focal router hub dot (glow=6)
  g.dot(nodeX, nodeY, 12, P.lightCyan, aCtrl, true, 6 * aCtrl);
  g.dot(nodeX, nodeY, 5, P.bg, aCtrl);

  const branches: readonly [string, string, Ink, Ink, number, number][] = [
    ['clean', '直出发布', P.cyan, P.green, 272, 1938],
    ['usable', '留档兜底', P.blue, P.lightCyan, 404, 1962],
    ['disputed', '重开返修', P.gold, P.orange, 536, 2028],
    ['unsolvable', '剔除出池', P.coral, P.orange, 668, 2154],
  ];

  // Gliding 1.5px gold Manim SurroundingRectangle down the 4 Controller state branches
  const ctrlTrackY =
    272 +
    132 * ramp(f, 1956, 22) +
    132 * ramp(f, 2020, 24) +
    132 * ramp(f, 2144, 24);
  const ctrlTrackA = aCtrl * ramp(f, 1928, 22) * 0.88;
  if (ctrlTrackA > 0.004) {
    frameBox(g, [1504, ctrlTrackY - 40, 262, 80], P.gold, ctrlTrackA, {st: 1.5});
  }

  for (let i = 0; i < 4; i++) {
    const [lbl, zh, c1, c2, by, beat] = branches[i];
    const color = i === 0 ? P.green : i === 2 ? P.orange : c1;
    const on = ramp(f, beat, 26);
    const ba = aCtrl * spot(on, 0.36);
    const [p0, c1p, c2p, p1] = hCtl([nodeX + 12, nodeY], [1500, by]);
    g.bezier(p0, c1p, c2p, p1, color, {st: 2.2, a: ba, t: clamp(0.45 + 0.55 * on), arrow: true, main: i === 0 || i === 3});
    gradBox(g, [1512, by - 32, 246, 64], c1, c2, ba, {dir: 'x', line: P.white, st: 1.35, fillAlpha: 0.26, main: i === 0 || i === 3});
    mono(g, lbl, 1635, by - 8, 22, ba, color, 'center', 700);
    ink(g, zh, 1635, by + 20, 18, ba * 0.88, P.gloss, 'center', 'source');
  }
}

// ── Scene 12: msynth_to_28_experts_bridge (frames=1856, stable=[874, 1577]) ────────────────
// ZERO chapter-number meta-text anywhere! Pure organic flow into 28 specialist threads.
export function msynthTo28ExpertsBridge(g: Stage, b: Clock) {
  const f = b.frame;
  const intro = b.intro(0.45);

  // Top centered formula over the 28-thread fan (writes 1698..1742, clean on stableFrames=[874, 1577])
  tex(g, `${col(P.gold, '28')}\\;\\text{Parallel Domain Specialists}`, 1320, 96, 36, {
    a: intro * ramp(f, 1692, 20),
    write: ramp(f, 1698, 44),
  });

  // ── Left Intake Streams: Broad + Targeted -> Mill Sieve
  const intakeA = intro * spot(1 - ramp(f, 1140, 44), 0.42);
  const inBroadY = 344;
  const inTargY = 532;
  const millX = 438;
  const resX0 = 548;
  const resW = 286;
  const resY0 = 264;
  const resH = 356;

  ink(g, 'Broad Pool', 246, inBroadY - 26, 22, intakeA, P.cyan, 'center', 'anchor', 700);
  g.line([164, inBroadY, millX - 24, inBroadY + 46], P.cyan, 2.2, intakeA * 0.85, true, true);
  // 2 hero intake pulses with restrained focal glow=6
  tokenDot(g, [[164, inBroadY], [millX - 24, inBroadY + 46]], cycle(f, 100), P.cyan, intakeA, 5.5, 6);

  ink(g, 'Targeted', 246, inTargY + 34, 22, intakeA, P.gold, 'center', 'anchor', 700);
  g.line([164, inTargY, millX - 24, inTargY - 46], P.gold, 2.2, intakeA * 0.85, true, true);
  tokenDot(g, [[164, inTargY], [millX - 24, inTargY - 46]], cycle(f, 100, 0.5), P.gold, intakeA, 5.5, 6);

  // Compact Mill vertical gate (purple -> magenta jewel gradient)
  gradBox(g, [millX - 18, 364, 36, 152], P.purple, P.magenta, intakeA, {dir: 'y', line: P.white, st: 1.35, fillAlpha: 0.9, main: true});
  ink(g, 'Mill', millX, 340, 21, intakeA, P.purple, 'center', 'anchor', 700);
  g.line([millX + 20, 440, resX0 - 12, 440], P.white, 2, intakeA * 0.8, true);

  // ── Center Open Reservoir: Clean Verified Harbor Jewel Blocks Stacking Upward
  const resY1 = resY0 + resH;
  // Open U-shaped reservoir walls with a center bottom sieve gap for dropping unsolvables!
  g.path([[resX0, resY0], [resX0, resY1], [resX0 + 92, resY1]], P.white, 2.2, intro * 0.9, true);
  g.path([[resX0 + resW - 92, resY1], [resX0 + resW, resY1], [resX0 + resW, resY0]], P.white, 2.2, intro * 0.9, true);
  g.line([resX0 + 96, resY1, resX0 + resW - 96, resY1], P.coral, 1.5, intro * 0.6, false, false, true);

  ink(g, 'Verified Harbor Pool', resX0 + resW / 2, resY0 - 30, 23, intro, P.white, 'center', 'anchor', 700);

  // Clean verified jewel blocks stacking smoothly upward (5 rows x 4 cols = 20 luminous gradient blocks)
  const stackGrow = clamp(0.32 + 0.68 * ramp(f, 320, 380));
  const blockPairs: readonly [Ink, Ink][] = [
    [P.cyan, P.green],
    [P.blue, P.lightCyan],
    [P.gold, P.orange],
    [P.purple, P.magenta],
  ];
  const bCols = 4;
  const bRows = 5;
  const bw = (resW - 36) / bCols;
  const bh = 48;
  for (let r = 0; r < bRows; r++) {
    for (let c = 0; c < bCols; c++) {
      const idx = r * bCols + c;
      const appear = clamp((stackGrow * 20 - idx) / 1.4);
      if (appear <= 0.01) continue;
      const bx = resX0 + 18 + c * bw + 3;
      const by = resY1 - 16 - (r + 1) * (bh + 6) - (1 - appear) * 28;
      const [c1, c2] = blockPairs[(r + c) % blockPairs.length];
      gradBox(g, [bx, by, bw - 6, bh], c1, c2, intro * appear * 0.92, {
        dir: 'x',
        line: P.white,
        st: 1.15,
        fillAlpha: 0.88,
        main: r === 0 && c === 0,
      });
    }
  }

  // Coral Unsolvable blocks dropping cleanly straight out the bottom trapdoor (740..1020)
  const dropPhase = ramp(f, 750, 210);
  const dropVis = intro * span(f, 720, 1080, 28, 38);
  if (dropVis > 0.004) {
    for (let k = 0; k < 3; k++) {
      const localT = clamp((dropPhase * 1.4 - k * 0.2));
      const ux = resX0 + resW / 2 + (k - 1) * 34;
      const uy = mix(resY1 - 6, resY1 + 116, localT);
      const ua = dropVis * (1 - localT * 0.72);
      matteBox(g, [ux - 14, uy, 28, 22], P.coral, ua, {line: P.white, st: 1.1, fillAlpha: 0.9, main: false});
    }
    ink(g, '不可解题前置剔除', resX0 + resW / 2, resY1 + 148, 20, dropVis, P.coral, 'center', 'gloss');
  }

  // ── Right Organic 28-Thread Fan-Out (7 + 5 + 4 + 4 + 4 + 4 = 28 exact threads!)
  const domainGroups: readonly [string, string, number, Ink, number][] = [
    ['Coding', '代码', 7, P.cyan, 1200],
    ['Cowork', '协同', 5, P.green, 1278],
    ['Computer Use', '桌面', 4, P.gold, 1302],
    ['Science', '科学', 4, P.purple, 1368],
    ['Finance', '金融', 4, P.lightCyan, 1410],
    ['Security', '安全', 4, P.coral, 1482],
  ];

  const fanX0 = resX0 + resW + 10;
  const fanX1 = 1528;
  const fanTop = 186;
  const fanBot = 768;
  const totalThreads = 28;
  const allThreadsOn = ramp(f, 1660, 44);

  // Track group vertical centers for gliding 1.5px gold Manim SurroundingRectangle
  const groupBoxes: Bounds[] = [];
  let threadIdx = 0;
  for (let gIdx = 0; gIdx < domainGroups.length; gIdx++) {
    const [en, zh, count, color, beat] = domainGroups[gIdx];
    const gOn = clamp(ramp(f, beat, 34) + allThreadsOn);
    const startIdx = threadIdx;
    const endIdx = threadIdx + count - 1;

    for (let k = 0; k < count; k++) {
      const u = threadIdx / (totalThreads - 1);
      const sy = mix(resY0 + 36, resY1 - 36, u);
      const ey = mix(fanTop, fanBot, u);
      const [p0, c1, c2, p1] = hCtl([fanX0, sy], [fanX1, ey]);

      // Dim structural preview before 1200 -> bursts alive cleanly per domain!
      const ta = intro * mix(0.2, 0.92, gOn);
      g.bezier(p0, c1, c2, p1, color, {
        st: mix(1.2, 2.0, gOn),
        a: ta,
        main: threadIdx === 0 || threadIdx === totalThreads - 1,
      });

      // Crisp matte task dots flowing outward once each domain illuminates
      if (gOn > 0.15 && k % 2 === 0) {
        tokenDot(g, hPath([fanX0, sy], [fanX1, ey]), cycle(f, 95, (threadIdx * 0.13) % 1), color, intro * gOn, 4.4);
      }
      threadIdx++;
    }

    // Domain group bracket & stacked bilingual typography on right (zero middot spam!)
    const y0 = mix(fanTop, fanBot, startIdx / (totalThreads - 1));
    const y1 = mix(fanTop, fanBot, endIdx / (totalThreads - 1));
    const ym = (y0 + y1) * 0.5;
    groupBoxes.push([fanX1 + 6, ym - 32, 214, 66]);
    const la = intro * spot(gOn, 0.24);
    g.line([fanX1 + 14, y0, fanX1 + 14, y1], color, 2.4, la, false, gIdx === 0 || gIdx === domainGroups.length - 1);
    ink(g, en, fanX1 + 30, ym - 12, 21, la, color, 'left', 'anchor', 700);
    ink(g, zh, fanX1 + 30, ym + 16, 20, la * 0.86, P.gloss, 'left', 'gloss');
  }

  // Gliding 1.5px gold Manim SurroundingRectangle sweeping down the 6 domain labels (1195..1650)
  let domBox = groupBoxes[0];
  for (let i = 1; i < domainGroups.length; i++) {
    domBox = lerpBox(domBox, groupBoxes[i], ramp(f, domainGroups[i][4] - 8, 24));
  }
  const domTrackA = intro * span(f, 1192, 1658, 22, 34) * 0.82;
  if (domTrackA > 0.004) {
    frameBox(g, domBox, P.gold, domTrackA, {st: 1.5});
  }
}
