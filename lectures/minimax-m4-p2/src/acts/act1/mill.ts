// Act 1.8–1.12 · Cinema v3: Task-Verifier gap question, Mill 4-stage loop, Author+Gate, Blind Review+Controller, 28-expert bridge.
import {
  Clock,
  Stage,
  P,
  arc,
  checkMark,
  clamp,
  col,
  crossMark,
  cycle,
  glassCard,
  hCtl,
  header,
  hPath,
  ink,
  lin,
  lockIcon,
  mix,
  mono,
  packet,
  pill,
  plaque,
  ramp,
  tex,
  type XY,
} from './kit';

// ── s08 · task_verifier_gap_question ────────────────────────────────────────
// QUESTION SCENE (frames = 1876, holdFrames = 180).
// Framework renders the 3.0s golden countdown ring automatically at (960, 831) during holdFrames.
// Keep y = 748..890 around x = 800..1120 100% CLEAR.
export function taskVerifierGapQuestion(g: Stage, b: Clock) {
  const f = b.frame;
  const intro = ramp(f, 0, 36);
  // Subtle camera hold (no zoom into countdown zone)
  g.camera(mix(1, 1.01, lin(f, 0, b.row.frames)), 0, 0, [960, 420]);

  header(
    g,
    'The Task–Verifier Gap · Why Safeguards Alone Fall Short',
    '任务意图与自动化测试集之间的隐蔽裂隙',
    intro,
    P.gold,
    {label: 'Pause & Think · 思考提问', color: P.gold},
  );

  // Top Safeguards Strip (y = 162..212): all 4 pipeline safeguards are ALREADY active
  const guards: readonly [string, number][] = [
    ['Randomized Paths ✓', 540],
    ['Flakiness Filter ✓', 620],
    ['Git Sanitization ✓', 750],
    ['Dual Containers ✓', 880],
  ];
  guards.forEach(([lbl, beat], idx) => {
    const hi = ramp(f, beat, 34);
    const x = 96 + idx * 438;
    pill(g, [x, 162, 412, 46], P.green, lbl, mix(0.5, 1, hi) * intro, {
      size: 20,
      fillAlpha: mix(0.24, 0.4, hi),
      glow: 8 * hi,
      main: false,
    });
  });

  // Left Slab: Natural Spec (Task Intent) (x = 96..640, y = 244..646)
  const sy = 244,
    sh = 402;
  glassCard(g, [96, sy, 544, sh], P.cyan, intro, {
    fillAlpha: 0.34,
    stripe: 'top',
    accent2: P.lightCyan,
    glow: 8,
  });
  ink(g, 'Natural Spec', 368, sy + 44, 28, intro, P.white, 'center', 'anchor', 700);
  ink(g, '自然语言任务意图', 368, sy + 80, 22, 0.94 * intro, P.gloss);
  g.line([128, sy + 106, 608, sy + 106], P.cyan, 1.4, 0.55 * intro);

  // Inside Left Slab: Valid Implementation vs Reward Hack origins
  const fnOn = ramp(f, 1380, 38);
  const fpOn = ramp(f, 1600, 38);

  plaque(g, [128, sy + 132, 480, 102], P.green, 'Valid Alternative Patch', '换了写法的正确实现', mix(0.55, 1, fnOn) * intro, {
    sizes: [22, 20],
    fillAlpha: 0.36,
    stripe: 'left',
    glow: 8 * fnOn,
    main: false,
  });
  plaque(g, [128, sy + 266, 480, 102], P.orange, 'Shortcut / Reward Hack', '绕过核心需求的取巧补丁', mix(0.55, 1, fpOn) * intro, {
    sizes: [22, 20],
    fillAlpha: 0.36,
    stripe: 'left',
    glow: 8 * fpOn,
    main: false,
  });

  // Right Slab: Automated Test Suite (Verifier) (x = 1280..1824, y = 244..646)
  glassCard(g, [1280, sy, 544, sh], P.purple, intro, {
    fillAlpha: 0.34,
    stripe: 'top',
    accent2: P.magenta,
    glow: 8,
  });
  ink(g, 'Automated Test Suite', 1552, sy + 44, 28, intro, P.white, 'center', 'anchor', 700);
  ink(g, '自动化测试验证器', 1552, sy + 80, 22, 0.94 * intro, P.gloss);
  g.line([1312, sy + 106, 1792, sy + 106], P.purple, 1.4, 0.55 * intro);

  // Inside Right Slab: False Negative (Rejected) vs False Positive (Passes!)
  glassCard(g, [1312, sy + 132, 480, 102], P.coral, mix(0.55, 1, fnOn) * intro, {
    fillAlpha: mix(0.28, 0.44, fnOn),
    stripe: 'left',
    glow: 12 * fnOn,
    main: false,
  });
  crossMark(g, 1348, sy + 183, 24, P.coral, mix(0.55, 1, fnOn) * intro);
  ink(g, 'False Negative (FN) · Rejected', 1380, sy + 166, 22, intro, P.white, 'left', 'anchor', 700);
  ink(g, '严苛断言误杀正确解', 1380, sy + 202, 20, 0.94 * intro, P.gloss, 'left');

  glassCard(g, [1312, sy + 266, 480, 102], P.gold, mix(0.55, 1, fpOn) * intro, {
    fillAlpha: mix(0.28, 0.44, fpOn),
    stripe: 'left',
    accent2: P.orange,
    glow: 12 * fpOn,
    main: false,
  });
  checkMark(g, 1348, sy + 317, 24, P.gold, mix(0.55, 1, fpOn) * intro);
  ink(g, 'False Positive (FP) · Hack Passes', 1380, sy + 300, 22, intro, P.white, 'left', 'anchor', 700);
  ink(g, '作弊补丁钻过松散测试拿到绿灯', 1380, sy + 336, 20, 0.94 * intro, P.gloss, 'left');

  // Center Glowing Rift Chasm (x = 640..1280)
  const riftL: XY[] = [
    [712, sy + 12],
    [736, sy + 100],
    [706, sy + 200],
    [740, sy + 300],
    [712, sy + sh - 12],
  ];
  const riftR: XY[] = [
    [1208, sy + 12],
    [1184, sy + 100],
    [1214, sy + 200],
    [1180, sy + 300],
    [1208, sy + sh - 12],
  ];
  g.path(riftL, P.cyan, 2.4, 0.72 * intro, false, true, 8);
  g.path(riftR, P.purple, 2.4, 0.72 * intro, false, true, 8);

  // Upper path: Valid patch blocked at the verifier wall (y = sy + 183 = 427 -> place slightly higher y = 370? Wait: boxes are at sy+132..sy+234 -> center y = 427, lower box center y = 561)
  // Place central ? medallion cleanly between the two horizontal paths or right at top of rift (960, 290) so NO line ever crosses it!
  const qGlow = ramp(f, 1140, 40);
  const qCy = 304;
  g.path(arc(960, qCy, 46, 0, 2 * Math.PI, 48), P.gold, 2.8, mix(0.55, 1, qGlow) * intro, false, false, 14 * qGlow);
  g.dot(960, qCy, 44, P.gold, 0.16 * intro);
  ink(g, '?', 960, qCy + 4, 54, intro, P.gold, 'center', 'question', 700);

  // Upper FN pulse path (y = 427)
  const fnY = sy + 183;
  g.line([644, fnY, 1270, fnY], P.coral, 3.2, mix(0.45, 0.95, fnOn) * intro, true, false, false, 10 * fnOn);
  packet(
    g,
    [
      [646, fnY],
      [1262, fnY],
    ],
    cycle(f, 68, 0),
    P.coral,
    mix(0.45, 1, fnOn) * intro,
    6,
  );
  pill(g, [826, fnY - 46, 268, 36], P.coral, 'Rejected · 误杀 (FN)', mix(0.55, 1, fnOn) * intro, {size: 20, fillAlpha: 0.44});

  // Lower FP pulse path (y = 561)
  const fpY = sy + 317;
  g.line([644, fpY, 1270, fpY], P.orange, 3.2, mix(0.45, 0.95, fpOn) * intro, true, false, false, 10 * fpOn);
  packet(
    g,
    [
      [646, fpY],
      [1262, fpY],
    ],
    cycle(f, 68, 0.5),
    P.gold,
    mix(0.45, 1, fpOn) * intro,
    6,
  );
  pill(g, [810, fpY + 14, 300, 36], P.orange, 'Slips Through · 放过作弊 (FP)', mix(0.55, 1, fpOn) * intro, {
    size: 20,
    fillAlpha: 0.44,
  });

  // Question line positioned at y = 700 — 97px clear above the framework countdown ring at (960, 831, r=34)!
  ink(
    g,
    'How can an automated pipeline eliminate both FN & FP without human grading? · 如何自动化消除判分盲区？',
    960,
    702,
    22,
    mix(0.6, 1, qGlow) * intro,
    P.gold,
    'center',
    'question',
    700,
  );
}

// ── s09 · mill_four_stage_loop_reveal ───────────────────────────────────────
// Fig 15 Mill topology: pinned immutable instruction.md & environment/ + 3 air-gapped agents + 2 rule modules.
export function millFourStageLoopReveal(g: Stage, b: Clock) {
  const f = b.frame;
  const intro = ramp(f, 0, 36);
  g.camera(mix(1, 1.014, lin(f, 0, b.row.frames)), 0, 0, [960, 480]);

  header(
    g,
    'Mill · Unified Automated Refinement Loop',
    'Mill 统一自动化验证器精炼环：冻结题面与环境，隔离三角色攻防精修',
    intro,
    P.gold,
    {label: 'Fig 15 · Mill Architecture', color: P.gold},
  );

  const millOn = ramp(f, 750, 40);
  const fixOn = ramp(f, 1040, 38);
  const artOn = ramp(f, 1360, 38);
  const isoOn = ramp(f, 1710, 40);
  const authOn = ramp(f, 1870, 32);
  const solvOn = ramp(f, 1915, 32);
  const revOn = ramp(f, 1965, 32);
  const ruleOn = ramp(f, 2060, 38);

  // Top Pinned Immutable Plaques (y = 166..256)
  const fy = 166,
    fh = 86;
  const fxA = mix(0.52, 1, fixOn) * intro;

  glassCard(g, [112, fy, 646, fh], P.blue, fxA, {fillAlpha: 0.36, stripe: 'left', accent2: P.lightCyan, glow: 10 * fixOn});
  lockIcon(g, 158, fy + fh / 2, 22, P.lightCyan, fxA, 8 * fixOn);
  mono(g, 'instruction.md', 200, fy + 28, 22, fxA, P.white, 'left', 700);
  ink(g, '任务题面严格冻结 · Strictly Fixed', 200, fy + 60, 20, 0.94 * fxA, P.gloss, 'left');
  pill(g, [618, fy + 24, 120, 38], P.lightCyan, 'FIXED', fxA, {size: 20, fillAlpha: 0.42, useMono: true});

  pill(g, [790, fy + 20, 340, 46], P.blue, 'Immutable Anchors · 锚点冻结', fxA, {size: 20, fillAlpha: 0.38});

  glassCard(g, [1162, fy, 646, fh], P.blue, fxA, {fillAlpha: 0.36, stripe: 'left', accent2: P.lightCyan, glow: 10 * fixOn});
  lockIcon(g, 1208, fy + fh / 2, 22, P.lightCyan, fxA, 8 * fixOn);
  mono(g, 'environment/', 1250, fy + 28, 22, fxA, P.white, 'left', 700);
  ink(g, '基础环境严格冻结 · Strictly Fixed', 1250, fy + 60, 20, 0.94 * fxA, P.gloss, 'left');
  pill(g, [1668, fy + 24, 120, 38], P.lightCyan, 'FIXED', fxA, {size: 20, fillAlpha: 0.42, useMono: true});

  // Middle Row: 3 Strictly Air-Gapped Isolated Agent Chambers (y = 296..594)
  const ay = 304,
    ah = 286,
    aw = 508;
  const ax = [112, 706, 1300];

  // Crisp White Dashed Context-Isolation Walls between chambers (x = 663 and x = 1257)
  const wallA = mix(0.42, 0.95, isoOn) * intro;
  for (const wx of [663, 1257]) {
    g.line([wx, ay - 16, wx, ay + ah + 14], P.white, 3, wallA, false, false, true, 10 * isoOn);
    pill(g, [wx - 58, ay - 28, 116, 34], P.white, 'AIR-GAP', wallA, {size: 20, fillAlpha: 0.24, useMono: true});
  }

  // Chamber 1: Author
  const a1 = mix(0.52, 1, Math.max(millOn * 0.7, authOn)) * intro;
  glassCard(g, [ax[0], ay, aw, ah], P.cyan, a1, {
    fillAlpha: mix(0.26, 0.42, authOn),
    stripe: 'top',
    accent2: P.lightCyan,
    glow: 12 * authOn,
    dashed: true,
  });
  pill(g, [ax[0] + 22, ay + 24, 212, 36], P.cyan, 'ISOLATED AGENT', a1, {size: 20, fillAlpha: 0.4, useMono: true});
  ink(g, 'Author · 编写者', ax[0] + aw / 2, ay + 96, 28, a1, P.white, 'center', 'anchor', 700);
  ink(g, '精修测试套件并构造证明件', ax[0] + aw / 2, ay + 134, 21, 0.94 * a1, P.gloss);
  // Output proof artifact pills inside Author
  const pOutA = mix(0.55, 1, artOn) * a1;
  pill(g, [ax[0] + 24, ay + 186, 140, 46], P.gold, 'tests/', pOutA, {size: 20, fillAlpha: 0.42, useMono: true});
  pill(g, [ax[0] + 182, ay + 186, 140, 46], P.coral, 'traps/', pOutA, {size: 20, fillAlpha: 0.42, useMono: true});
  pill(g, [ax[0] + 340, ay + 186, 144, 46], P.green, 'alts/', pOutA, {size: 20, fillAlpha: 0.42, useMono: true});
  ink(g, 'Edits Verifier & Proof Artifacts', ax[0] + aw / 2, ay + 256, 20, a1, P.lightCyan);

  // Chamber 2: Solver
  const a2 = mix(0.52, 1, Math.max(millOn * 0.7, solvOn)) * intro;
  glassCard(g, [ax[1], ay, aw, ah], P.green, a2, {
    fillAlpha: mix(0.26, 0.42, solvOn),
    stripe: 'top',
    accent2: P.cyan,
    glow: 12 * solvOn,
    dashed: true,
  });
  pill(g, [ax[1] + 22, ay + 24, 212, 36], P.green, 'ISOLATED AGENT', a2, {size: 20, fillAlpha: 0.4, useMono: true});
  ink(g, 'Solver · 盲测求解者', ax[1] + aw / 2, ay + 96, 28, a2, P.white, 'center', 'anchor', 700);
  ink(g, '屏蔽 tests/ 产出多路候选补丁', ax[1] + aw / 2, ay + 134, 21, 0.94 * a2, P.gloss);
  plaque(g, [ax[1] + 36, ay + 174, aw - 72, 86], P.green, 'Verifier-Blind Rollouts', '只看题面与环境盲写补丁', a2, {
    sizes: [21, 20],
    fillAlpha: 0.34,
    stripe: 'left',
    main: false,
  });

  // Chamber 3: Reviewer
  const a3 = mix(0.52, 1, Math.max(millOn * 0.7, revOn)) * intro;
  glassCard(g, [ax[2], ay, aw, ah], P.purple, a3, {
    fillAlpha: mix(0.26, 0.42, revOn),
    stripe: 'top',
    accent2: P.magenta,
    glow: 12 * revOn,
    dashed: true,
  });
  pill(g, [ax[2] + 22, ay + 24, 212, 36], P.purple, 'ISOLATED AGENT', a3, {size: 20, fillAlpha: 0.4, useMono: true});
  ink(g, 'Reviewer · 隔离盲审员', ax[2] + aw / 2, ay + 96, 28, a3, P.white, 'center', 'anchor', 700);
  ink(g, '屏蔽 traps / alts / notes 独立审判', ax[2] + aw / 2, ay + 134, 21, 0.94 * a3, P.gloss);
  plaque(g, [ax[2] + 36, ay + 174, aw - 72, 86], P.purple, 'Structured Defect Audit', '按作弊与缺陷清单判分', a3, {
    sizes: [21, 20],
    fillAlpha: 0.34,
    stripe: 'left',
    main: false,
  });

  // Bottom Row: Two Agent-Free Deterministic Rule Modules (y = 656..820)
  const ry = 658,
    rh = 156;
  const rA = mix(0.52, 1, ruleOn) * intro;

  // Rule Module 1: Mechanical Gate (x = 112..896)
  glassCard(g, [112, ry, 784, rh], P.gold, rA, {
    fillAlpha: mix(0.28, 0.42, ruleOn),
    stripe: 'left',
    accent2: P.orange,
    glow: 12 * ruleOn,
  });
  pill(g, [142, ry + 20, 266, 36], P.gold, 'AGENT-FREE RULE GATE', rA, {size: 20, fillAlpha: 0.42, useMono: true});
  ink(g, 'Mechanical Gate · 机械真值门禁', 142, ry + 84, 25, rA, P.white, 'left', 'anchor', 700);
  ink(g, '无大模型参与 · 强制验证四条确定性不变量', 142, ry + 122, 21, 0.94 * rA, P.gloss, 'left');

  // Rule Module 2: Controller (x = 1024..1808)
  glassCard(g, [1024, ry, 784, rh], P.orange, rA, {
    fillAlpha: mix(0.28, 0.42, ruleOn),
    stripe: 'left',
    accent2: P.coral,
    glow: 12 * ruleOn,
  });
  pill(g, [1054, ry + 20, 290, 36], P.orange, 'AGENT-FREE STATE ENGINE', rA, {size: 20, fillAlpha: 0.42, useMono: true});
  ink(g, 'Controller · 确定性状态机控制器', 1054, ry + 84, 25, rA, P.white, 'left', 'anchor', 700);
  ink(g, '依盲审结果路由 clean / usable / disputed / unsolvable', 1054, ry + 122, 21, 0.94 * rA, P.gloss, 'left');

  // Flow connectors between Agent Chambers and Rule Modules (never crossing text!)
  // Author -> Mechanical Gate (downward at x = 366)
  g.line([366, ay + ah + 4, 366, ry - 6], P.cyan, 3, rA, true, false, false, 8 * rA);
  // Mechanical Gate -> Solver (upward-right at x = 780)
  g.line([780, ry - 4, 780, ay + ah + 6], P.gold, 3, rA, true, false, false, 8 * rA);
  // Solver -> Reviewer (short horizontal bridge at y = ay + 148)
  g.line([ax[1] + aw + 6, ay + 148, ax[2] - 6, ay + 148], P.green, 3, a3, true, false, false, 8 * a3);
  // Reviewer -> Controller (downward at x = 1554)
  g.line([1554, ay + ah + 4, 1554, ry - 6], P.purple, 3, rA, true, false, false, 8 * rA);
  // Controller -> Mechanical Gate / Author return cue along bottom channel (y = 842)
  g.bezier([1416, ry + rh + 2], [1416, 858], [504, 858], [504, ry + rh + 2], P.orange, {
    st: 2.8,
    a: 0.85 * rA,
    t: ramp(f, 2140, 44),
    arrow: true,
    dashed: true,
    glow: 8,
  });
  ink(g, 'Disputed → Fresh Author Revision Loop · 分歧闭环重修', 960, 846, 20, rA, P.orange, 'center', 'anchor', 700);
}

// ── s10 · mill_author_and_mechanical_gate ───────────────────────────────────
// Author Blind Pass (Alternative) + Revealed Pass (Single-Requirement Traps) -> 4-Invariant Mechanical Gate.
export function millAuthorAndMechanicalGate(g: Stage, b: Clock) {
  const f = b.frame;
  const intro = ramp(f, 0, 36);
  g.camera(mix(1, 1.014, lin(f, 0, b.row.frames)), 0, 0, [960, 480]);

  header(
    g,
    'Requirement-Driven Authoring & Mechanical Gate',
    '盲写独立替代解、单需求陷阱与四重机械真值门禁',
    intro,
    P.gold,
    {label: 'Fig 15 · Author + Gate', color: P.gold},
  );

  const pAOn = ramp(f, 410, 38);
  const pBOn = ramp(f, 1120, 38);
  const gateOn = ramp(f, 1580, 38);

  // Left Column (x = 96..876): Author Two Passes
  const lx = 96,
    lw = 780;

  // Pass A: Blind Alternative (y = 176..458)
  const pAY = 176,
    pAH = 282;
  const aA = mix(0.55, 1, pAOn) * intro;
  glassCard(g, [lx, pAY, lw, pAH], P.cyan, aA, {
    fillAlpha: mix(0.26, 0.4, pAOn),
    stripe: 'top',
    accent2: P.lightCyan,
    glow: 12 * pAOn,
  });
  pill(g, [lx + 24, pAY + 22, 248, 36], P.cyan, 'BLIND PASS · AUTHOR', aA, {size: 20, fillAlpha: 0.42, useMono: true});
  pill(g, [lx + lw - 314, pAY + 22, 290, 36], P.coral, 'Ref Patch Hidden · 蒙眼隔离', aA, {size: 20, fillAlpha: 0.42});

  ink(g, 'Independent Alternative Authoring · 盲写替代解', lx + 26, pAY + 86, 24, aA, P.white, 'left', 'anchor', 700);
  plaque(g, [lx + 24, pAY + 114, 356, 138], P.blue, 'Instruction + Base Repo', '分解显式与隐式需求清单', aA, {
    sizes: [21, 20],
    fillAlpha: 0.34,
    stripe: 'left',
    main: false,
  });
  g.line([lx + 388, pAY + 183, lx + 426, pAY + 183], P.cyan, 3, aA, true);
  plaque(g, [lx + 432, pAY + 114, 324, 138], P.green, 'alternatives/', '产出独立正确替代解', aA, {
    sizes: [22, 20],
    fillAlpha: 0.38,
    stripe: 'left',
    glow: 8 * ramp(f, 950, 34),
    main: false,
  });

  // Downward unlock arrow from Blind Pass to Revealed Pass
  g.line([lx + lw / 2, pAY + pAH + 4, lx + lw / 2, 504], P.purple, 3.2, mix(0.45, 1, pBOn) * intro, true, false, false, 8 * pBOn);

  // Pass B: Revealed Reference & Single-Requirement Traps (y = 510..796)
  const pBY = 510,
    pBH = 286;
  const aB = mix(0.52, 1, pBOn) * intro;
  glassCard(g, [lx, pBY, lw, pBH], P.purple, aB, {
    fillAlpha: mix(0.26, 0.4, pBOn),
    stripe: 'top',
    accent2: P.magenta,
    glow: 12 * pBOn,
  });
  pill(g, [lx + 24, pBY + 22, 286, 36], P.purple, 'REVEALED PASS · AUTHOR', aB, {size: 20, fillAlpha: 0.42, useMono: true});
  pill(g, [lx + lw - 306, pBY + 22, 282, 36], P.gold, 'Ref Patch & Tests Opened', aB, {size: 20, fillAlpha: 0.4});

  ink(g, 'Regression Checks & Single-Requirement Traps', lx + 26, pBY + 86, 23, aB, P.white, 'left', 'anchor', 700);
  plaque(g, [lx + 24, pBY + 114, 356, 142], P.gold, 'Strengthen tests/', '补齐测试与回归校验', aB, {
    sizes: [21, 20],
    fillAlpha: 0.34,
    stripe: 'left',
    main: false,
  });
  g.line([lx + 388, pBY + 185, lx + 426, pBY + 185], P.purple, 3, aB, true);
  plaque(g, [lx + 432, pBY + 114, 324, 142], P.coral, 'traps/ (1-Req)', '构造精准单需求缺陷陷阱', aB, {
    sizes: [22, 20],
    fillAlpha: 0.38,
    stripe: 'left',
    glow: 8 * ramp(f, 1430, 34),
    main: false,
  });

  // Connector from Author to Mechanical Gate
  const cA = mix(0.45, 1, gateOn) * intro;
  g.line([lx + lw + 8, 484, 960, 484], P.gold, 3.6, cA, true, false, false, 12 * gateOn);
  packet(
    g,
    [
      [lx + lw + 8, 484],
      [954, 484],
    ],
    cycle(f, 54, 0),
    P.gold,
    cA,
    6,
  );

  // Right Column (x = 968..1824, y = 176..796): Agent-Free Mechanical Gate
  const gx = 968,
    gw = 856,
    gy = 176,
    gh = 620;
  const gA = mix(0.54, 1, gateOn) * intro;
  glassCard(g, [gx, gy, gw, gh], P.gold, gA, {
    fillAlpha: mix(0.2, 0.34, gateOn),
    stripe: 'top',
    accent2: P.orange,
    glow: 14 * gateOn,
  });
  pill(g, [gx + 26, gy + 22, 314, 38], P.gold, 'AGENT-FREE MECHANICAL GATE', gA, {size: 20, fillAlpha: 0.42, useMono: true});
  ink(g, 'Four Strict Deterministic Invariants · 四重确定性真值', gx + 28, gy + 86, 23, gA, P.white, 'left', 'anchor', 700);

  // 4 Invariant Rows — note stableFrames = [1024, 1879].
  // Schedule tex writes so NONE is in (0.01..0.99) at f=1024 or f=1879:
  // Inv 1: 1795..1843 (< 1879), Inv 2: 1890..1938 (> 1879), Inv 3: 1968..2016, Inv 4: 2064..2112!
  const invs: readonly {
    latex: string;
    zh: string;
    tag: string;
    color: string;
    beat: number;
    pass: boolean;
  }[] = [
    {
      latex: `${col(P.green, '\\text{Ref}\\times 2 = 1')}`,
      zh: '参考补丁连续两次通过 · 稳定性',
      tag: 'PASS ×2',
      color: P.green,
      beat: 1795,
      pass: true,
    },
    {
      latex: `${col(P.coral, '\\text{No-op} = 0')}`,
      zh: '空改动须判零 · 防空过测试',
      tag: 'FAIL = 0',
      color: P.coral,
      beat: 1890,
      pass: false,
    },
    {
      latex: `${col(P.orange, '\\forall\\,\\text{Trap} = 0')}`,
      zh: '每个单需求陷阱须判零 · 压低 FP',
      tag: 'FP ↓',
      color: P.orange,
      beat: 1968,
      pass: false,
    },
    {
      latex: `${col(P.cyan, '\\forall\\,\\text{Alt} = 1')}`,
      zh: '每个独立替代解须通过 · 压低 FN',
      tag: 'FN ↓',
      color: P.cyan,
      beat: 2064,
      pass: true,
    },
  ];

  invs.forEach((inv, idx) => {
    const iy = gy + 122 + idx * 120;
    const hi = ramp(f, inv.beat, 36);
    const rowA = mix(0.55, 1, hi) * gA;
    glassCard(g, [gx + 26, iy, gw - 52, 102], inv.color, rowA, {
      fillAlpha: mix(0.24, 0.42, hi),
      stripe: 'left',
      glow: 10 * hi,
      main: false,
    });
    if (inv.pass) checkMark(g, gx + 62, iy + 51, 22, inv.color, rowA);
    else crossMark(g, gx + 62, iy + 51, 22, inv.color, rowA);

    // LaTeX invariant formula (starts writing cleanly at inv.beat, finishes in 46f)
    const wProg = ramp(f, inv.beat, 46);
    if (wProg > 0.002) {
      tex(g, inv.latex, gx + 96, iy + 34, 28, {a: rowA, write: wProg, align: 'left', glow: 8 * hi});
    } else {
      // Before write cue, show crisp mono standby indicator at full write=1 (never half-written!)
      tex(g, inv.latex, gx + 96, iy + 34, 28, {a: 0.55 * gA, write: 1, align: 'left'});
    }
    ink(g, inv.zh, gx + 96, iy + 74, 20, 0.94 * rowA, P.gloss, 'left');
    pill(g, [gx + gw - 166, iy + 30, 120, 42], inv.color, inv.tag, rowA, {
      size: 20,
      fillAlpha: 0.44,
      useMono: true,
      glow: 8 * hi,
    });
  });

  // Bottom Mismatch Rejection Return Loop (y = 804..858)
  const retA = ramp(f, 1720, 42);
  g.bezier([1396, gy + gh + 4], [1396, 856], [486, 856], [486, pBY + pBH + 4], P.coral, {
    st: 3,
    a: 0.9 * retA,
    t: retA,
    arrow: true,
    dashed: true,
    glow: 10,
  });
  pill(g, [694, 818, 532, 42], P.coral, 'Any Mismatch → Return to Author · 失配即打回重修', retA, {
    size: 20,
    fillAlpha: 0.44,
  });
}

// ── s11 · mill_blind_review_and_controller ──────────────────────────────────
// Verifier-blind Solver x N -> Isolated Reviewer (Defect/Shortcut Taxonomy) -> 4-Way Rule Controller.
export function millBlindReviewAndController(g: Stage, b: Clock) {
  const f = b.frame;
  const intro = ramp(f, 0, 36);
  g.camera(mix(1, 1.014, lin(f, 0, b.row.frames)), 0, 0, [960, 480]);

  header(
    g,
    'Blind Rollout Review & Four-State Controller',
    '盲测求解、隔离审查清单与四态确定性分流控制器',
    intro,
    P.purple,
    {label: 'Fig 15 · Review + Controller', color: P.purple},
  );

  const solvOn = ramp(f, 320, 38);
  const revOn = ramp(f, 580, 38);
  const taxOn = ramp(f, 970, 38);
  const gradeOn = ramp(f, 1590, 38);
  const ctrlOn = ramp(f, 1870, 38);

  // Left Column (x = 96..452, y = 176..790): Verifier-Blind Solver x N
  const sx = 96,
    sw = 356,
    sy = 176,
    sh = 614;
  const sA = mix(0.55, 1, solvOn) * intro;
  glassCard(g, [sx, sy, sw, sh], P.green, sA, {
    fillAlpha: mix(0.24, 0.38, solvOn),
    stripe: 'top',
    accent2: P.cyan,
    glow: 10 * solvOn,
  });
  ink(g, 'Solver × N', sx + sw / 2, sy + 42, 28, sA, P.white, 'center', 'anchor', 700);
  ink(g, '屏蔽验证器并行采样', sx + sw / 2, sy + 76, 20, 0.94 * sA, P.gloss);
  pill(g, [sx + 34, sy + 104, sw - 68, 40], P.coral, 'tests/ Strictly Hidden', sA, {size: 20, fillAlpha: 0.42, useMono: true});

  const trials = ['Trial 1 · Patch A', 'Trial 2 · Patch B', 'Trial 3 · Patch C', 'Trial 4 · Patch D'];
  trials.forEach((tr, idx) => {
    const ty = sy + 178 + idx * 100;
    const tLit = ramp(f, 380 + idx * 36, 30);
    plaque(g, [sx + 24, ty, sw - 48, 78], P.green, tr, '候选补丁轨', mix(0.58, 1, tLit) * sA, {
      sizes: [20, 20],
      fillAlpha: 0.34,
      stripe: 'left',
      main: false,
    });
    // Connector to Reviewer
    g.line([sx + sw + 4, ty + 39, 514, ty + 39], P.green, 2.6, mix(0.45, 0.92, tLit) * sA, true);
    packet(
      g,
      [
        [sx + sw + 4, ty + 39],
        [508, ty + 39],
      ],
      cycle(f, 58, idx * 0.25),
      P.lightCyan,
      sA,
      5,
    );
  });

  // Center Column (x = 520..1212, y = 176..790): Isolated Reviewer + Defect & Shortcut Taxonomy
  const rx = 520,
    rw = 692,
    ry = 176,
    rh = 614;
  const rA = mix(0.55, 1, revOn) * intro;
  glassCard(g, [rx, ry, rw, rh], P.purple, rA, {
    fillAlpha: mix(0.22, 0.34, revOn),
    stripe: 'top',
    accent2: P.magenta,
    glow: 12 * revOn,
    dashed: true,
  });
  ink(g, 'Isolated Reviewer · 隔离盲审员', rx + rw / 2, ry + 42, 26, rA, P.white, 'center', 'anchor', 700);
  pill(g, [rx + 42, ry + 70, rw - 84, 38], P.white, 'Blind to traps/ · alts/ · Author Notes', rA, {
    size: 20,
    fillAlpha: 0.22,
    useMono: true,
  });

  ink(g, 'Structured Defect & Shortcut Taxonomy · 缺陷与作弊分类表', rx + rw / 2, ry + 136, 21, mix(0.6, 1, taxOn) * rA, P.gold, 'center', 'anchor', 700);

  // 2x3 Taxonomy Checklist Grid
  const checks: readonly [string, string, number][] = [
    ['Spec Leakage', '题面信息泄露', 1150],
    ['Flaky / Over-Strict', '闪烁或过严断言', 1205],
    ['Build Artifacts', '构建产物污染', 1320],
    ['Leftover Files', '残留临时文件', 1390],
    ['Network Access', '非法外部联网', 1460],
    ['Test Tampering', '私改测试脚本', 1540],
  ];
  checks.forEach(([en, zh, beat], idx) => {
    const c = idx % 2;
    const r = Math.floor(idx / 2);
    const tx = rx + 26 + c * 328;
    const ty = ry + 164 + r * 116;
    const hi = ramp(f, beat, 34);
    plaque(g, [tx, ty, 312, 96], P.purple, en, zh, mix(0.55, 1, hi) * rA, {
      sizes: [21, 20],
      fillAlpha: mix(0.24, 0.42, hi),
      stripe: 'left',
      accent2: P.coral,
      glow: 10 * hi,
      main: false,
    });
  });

  // Trial Verdict Row inside bottom of Reviewer (y = ry + 516..ry + 586)
  const vY = ry + 522;
  const gA = mix(0.55, 1, gradeOn) * rA;
  ink(g, 'Trial Verdict · 逐次判定', rx + 28, vY + 26, 20, gA, P.gloss, 'left');
  pill(g, [rx + 266, vY, 134, 52], P.green, 'correct', gA, {size: 21, fillAlpha: 0.44, useMono: true, glow: 8 * gradeOn});
  pill(g, [rx + 414, vY, 122, 52], P.orange, 'FN', gA, {size: 21, fillAlpha: 0.44, useMono: true, glow: 8 * gradeOn});
  pill(g, [rx + 550, vY, 116, 52], P.coral, 'FP', gA, {size: 21, fillAlpha: 0.44, useMono: true, glow: 8 * gradeOn});

  // Right Column (x = 1288..1824, y = 176..790): 4-Way Rule-Based Controller
  const cx = 1288,
    cw = 536,
    cy = 176,
    ch = 614;
  const cA = mix(0.52, 1, ctrlOn) * intro;
  glassCard(g, [cx, cy, cw, ch], P.orange, cA, {
    fillAlpha: 0.2,
    stripe: 'top',
    accent2: P.gold,
    glow: 10 * ctrlOn,
  });
  ink(g, 'Rule Controller · 状态分流', cx + cw / 2, cy + 42, 26, cA, P.white, 'center', 'anchor', 700);
  ink(g, '无 Agent 确定性四态路由', cx + cw / 2, cy + 76, 20, 0.94 * cA, P.gloss);

  const states: readonly {
    key: string;
    zh: string;
    color: string;
    beat: number;
  }[] = [
    {key: 'clean', zh: '绿灯直出 · 收入高纯度池', color: P.green, beat: 1990},
    {key: 'usable', zh: '蓝灯留档兜底 · 继续冲 clean', color: P.cyan, beat: 2020},
    {key: 'disputed', zh: '橙灯开新 Author 沙箱重修', color: P.orange, beat: 2095},
    {key: 'unsolvable', zh: '灰红剔除 · 绝不入训', color: P.coral, beat: 2210},
  ];

  // Connector fan from Reviewer right edge (x = 1212, y = 480) to each of the 4 states
  states.forEach((st, idx) => {
    const syRow = cy + 114 + idx * 120;
    const hi = ramp(f, st.beat, 34);
    const sa = mix(0.55, 1, hi) * cA;
    const [p0, c1, c2, p1] = hCtl([rx + rw + 4, 480], [cx + 20, syRow + 50]);
    g.bezier(p0, c1, c2, p1, st.color, {st: 2.8, a: 0.88 * sa, t: ramp(f, 1870 + idx * 24, 34), arrow: true, glow: 8 * hi});

    glassCard(g, [cx + 24, syRow, cw - 48, 100], st.color, sa, {
      fillAlpha: mix(0.26, 0.44, hi),
      stripe: 'left',
      glow: 12 * hi,
      main: false,
    });
    mono(g, st.key, cx + 48, syRow + 32, 24, sa, P.white, 'left', 700);
    ink(g, st.zh, cx + 48, syRow + 70, 20, 0.94 * sa, P.gloss, 'left');
  });

  // Footer note (y = 830)
  ink(g, 'Isolated Blind Audit Prevents Single-Agent Confirmation Bias · 三方隔离根除确认偏误', 960, 832, 21, intro, P.gloss);
}

// ── s12 · msynth_to_28_experts_bridge ───────────────────────────────────────
// Verified hack-resistant Harbor pool scaling continuously -> 28 parallel specialist tracks toward Act 2.
export function msynthTo28ExpertsBridge(g: Stage, b: Clock) {
  const f = b.frame;
  const intro = ramp(f, 0, 36);
  // Smooth forward push toward Act 2 portal during closing beat
  g.camera(mix(1, 1.026, lin(f, 1460, 459)), 0, 0, [1320, 470]);

  header(
    g,
    'From Verified Harbor Pool to 28 Parallel Specialists',
    '高纯度防作弊任务池随算力持续扩展，驶向第二幕 28 专家并行强化学习',
    intro,
    P.gold,
    {label: 'Bridge → Act 2 (28 Experts)', color: P.gold},
  );

  const poolOn = ramp(f, 260, 42);
  const stripOn = ramp(f, 720, 38);
  const domOn = ramp(f, 1180, 42);
  const fanOn = ramp(f, 1520, 46);

  // Left Column (x = 96..418): Broad + Targeted + Mill inputs
  const inCards: readonly [string, string, string, number][] = [
    ['Broad Standard Pool', '宽池多语编码主干', P.cyan, 194],
    ['3 Targeted Channels', '三条靶向补强管线', P.orange, 356],
    ['Mill Verified Loop', '四阶段攻防精炼', P.purple, 518],
  ];
  inCards.forEach(([en, zh, c, y], idx) => {
    const a = ramp(f, 40 + idx * 45, 36) * intro;
    plaque(g, [96, y, 322, 118], c, en, zh, a, {
      sizes: [21, 20],
      fillAlpha: 0.36,
      stripe: 'left',
      glow: 8,
    });
    const [p0, c1, c2, p1] = hCtl([422, y + 59], [504, 415]);
    g.bezier(p0, c1, c2, p1, c, {st: 2.8, a: 0.88 * a, t: a, arrow: true, glow: 8});
    packet(g, hPath([422, y + 59], [498, 415], 24), cycle(f, 58, idx * 0.33), c, a, 5.5);
  });

  // Center Reservoir (x = 510..872, y = 224..596): Verified Clean Harbor Pool
  const rx = 510,
    rw = 362,
    ry = 224,
    rh = 372;
  const rA = mix(0.55, 1, poolOn) * intro;
  glassCard(g, [rx, ry, rw, rh], P.gold, rA, {
    fillAlpha: mix(0.28, 0.42, poolOn),
    stripe: 'top',
    accent2: P.orange,
    glow: 14 * poolOn,
  });
  ink(g, 'Verified Harbor Pool', rx + rw / 2, ry + 46, 26, rA, P.white, 'center', 'anchor', 700);
  ink(g, '高纯度防作弊任务池', rx + rw / 2, ry + 82, 21, 0.94 * rA, P.gloss);

  // Rising golden particle reservoir bars inside the chamber (y = ry + 124..ry + 286)
  for (let i = 0; i < 6; i++) {
    const by = ry + 128 + i * 26;
    const wave = 0.5 + 0.5 * Math.sin(f * 0.055 - i * 0.65);
    const fillW = mix(170, rw - 64, clamp(poolOn * 0.8 + 0.2 * wave));
    g.gradRect([rx + 32, by, fillW, 16], P.gold, P.orange, {
      a: 0.72 * rA,
      line: P.gold,
      st: 0.8,
      glow: 6 * wave,
      main: false,
    });
  }
  pill(g, [rx + 32, ry + rh - 68, rw - 64, 46], P.green, 'Scales with Compute · 随算力扩展', rA, {
    size: 20,
    fillAlpha: 0.42,
  });

  // Bottom Stripped Unsolvable Discard Valve (x = 510..872, y = 668..786)
  const sA = mix(0.45, 1, stripOn) * intro;
  g.line([rx + rw / 2, ry + rh + 4, rx + rw / 2, 662], P.coral, 3, sA, true, false, true, 8 * stripOn);
  glassCard(g, [rx, 668, rw, 114], P.coral, sA, {
    fillAlpha: mix(0.24, 0.38, stripOn),
    stripe: 'left',
    glow: 8 * stripOn,
    dashed: true,
  });
  crossMark(g, rx + 42, 725, 22, P.coral, sA);
  ink(g, 'Unsolvable Stripped Out', rx + 72, 706, 21, sA, P.white, 'left', 'anchor', 700);
  ink(g, '首个梯度步前剔除不可解题', rx + 72, 744, 20, 0.94 * sA, P.gloss, 'left');

  // Right Fan-Out: 28 Glowing Multi-Hued Specialist Tracks (x = 876 -> 1418, y = 186..782)
  // Zero text placed over the fan region (x = 876..1418)! All labels live cleanly at x = 1446..1824.
  const fanPalette = [P.cyan, P.green, P.gold, P.purple, P.lightCyan, P.orange];
  const srcX = rx + rw + 6;
  const srcY = ry + rh * 0.5;
  const busX = 1422;

  for (let i = 0; i < 28; i++) {
    const u = i / 27;
    const dstY = mix(194, 774, u);
    const colTrack = fanPalette[i % fanPalette.length];
    const tProg = ramp(f, 1080 + i * 16, 44);
    const trA = mix(0.32, 0.94, Math.max(tProg * 0.6, fanOn)) * intro;
    const [p0, c1, c2, p1] = hCtl([srcX, srcY], [busX, dstY]);
    g.bezier(p0, c1, c2, p1, colTrack, {
      st: mix(1.6, 2.4, fanOn),
      a: trA * 0.78,
      t: Math.max(0.06, tProg),
      glow: 6 * fanOn,
      main: i === 0 || i === 13 || i === 27,
    });
    if (i % 2 === 0 && tProg > 0.4) {
      packet(g, hPath([srcX, srcY], [busX, dstY], 22), cycle(f, 68, (i * 0.17) % 1), colTrack, trA, 4.8);
    }
    g.dot(busX + 6, dstY, 4.2, colTrack, trA, false, 6 * fanOn);
  }

  // Right-Hand Vertical Bus + Act 2 Portal + 6 Domain Supply Badges (x = 1446..1824)
  // Top Act 2 Portal Card (y = 184..316)
  const act2A = mix(0.55, 1, fanOn) * intro;
  glassCard(g, [1452, 184, 372, 134], P.gold, act2A, {
    fillAlpha: mix(0.3, 0.46, fanOn),
    stripe: 'top',
    accent2: P.orange,
    glow: 14 * fanOn,
  });
  mono(g, 'NEXT · ACT 2', 1638, 214, 20, act2A, P.gold, 'center', 700);
  ink(g, '28 RL Specialists', 1638, 254, 28, act2A, P.white, 'center', 'anchor', 700);
  ink(g, '28 个领域专家并行强化学习', 1638, 292, 20, 0.94 * act2A, P.gloss);

  // 6 Domain Supply Badges stacked cleanly below (y = 338..786)
  const doms: readonly [string, string, string, number][] = [
    ['Coding', '代码工程', P.cyan, 1195],
    ['Enterprise Cowork', '办公协同', P.green, 1240],
    ['Computer Use', '桌面操控', P.gold, 1300],
    ['Science', '科学推理', P.purple, 1355],
    ['Finance', '金融分析', P.lightCyan, 1405],
    ['Security', '网络安全', P.orange, 1455],
  ];
  doms.forEach(([en, zh, c, beat], idx) => {
    const dy = 340 + idx * 75;
    const hi = ramp(f, beat, 34);
    const da = mix(0.52, 1, Math.max(hi, domOn * 0.5)) * intro;
    glassCard(g, [1452, dy, 372, 62], c, da, {
      fillAlpha: mix(0.24, 0.4, hi),
      stripe: 'left',
      glow: 10 * hi,
      main: false,
    });
    ink(g, en, 1476, dy + 31, 21, da, P.white, 'left', 'anchor', 700);
    ink(g, zh, 1804, dy + 31, 20, 0.94 * da, P.gloss, 'right');
  });

  ink(g, 'Dependable Reward Supply Locked In · 可靠奖励供给锁定，迈向第二幕', 960, 834, 21, intro, P.gold, 'center', 'anchor', 700);
}
