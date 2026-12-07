// Act 5.6–5.7 · Refined 3B1B Cinema Implementation:
// s06: Fig 10a MoE Dispatch-Backward Stall Question (kind=question, holdFrames=180; y <= 750 strictly!)
// s07: Fig 10b KL Backward Prefetch Reveal (Forward-Only Dependency -> Physical Glide Erasing Both Stalls)
import {
  Clock, Stage, P, at, braceH, cell, cite, clamp, col, dimTo, gradBlock, ink, mix, on, rail,
  streamDots, surround, swapIn, swapOut, tex, vKL,
} from './kit';

// ── s06 · moe_stall_kl_prefetch_question (kind=question, holdFrames=180) ─────
// IMPORTANT: Countdown arc renders automatically at (960, 831) during holdFrames!
// All artwork stays strictly above y = 745 so (960, 831) and y = 890..1080 breathe in pure black.
export function stall(g:Stage, b:Clock) {
  const intro = b.intro(.5);
  const figA = on(b, 'figure', 28);
  const combA = on(b, 'combined', 30);
  const dispA = on(b, 'dispatch', 34);
  const stalA = on(b, 'stalls', 30);
  const waitA = on(b, 'wait', 30);
  const mlpA = on(b, 'mlp', 28);
  const kvA = on(b, 'kv', 30);
  const attnA = on(b, 'attn', 28);
  const klA = on(b, 'kl', 30);
  const inspA = on(b, 'inspect', 32);
  const hidOut = swapOut(b, 'hidden', 22, 12);
  const hidIn = swapIn(b, 'hidden', 26);
  const exchA = on(b, 'exchange', 32);
  const barA = on(b, 'barrier', 30);
  const idleA = on(b, 'idle', 28);

  cite(g, 'Fig 10a', figA);

  // Top centered floating question equation on pure black — strictly separated 12f swap!
  const preTex = `${col(P.coral, '\\text{Inter-Node MoE Load Imbalance}')}\\;\\longrightarrow\\;\\text{Exposed Bubbles}`;
  tex(g, preTex, 960, 88, 34, {a:intro*hidOut});
  if (hidIn > .005) {
    const qTex = `\\text{Why must }\\;${vKL}\\;\\text{ wait for }\\;${col(P.coral, '\\text{MoE Dispatch-Bwd}')}\\;?`;
    tex(g, qTex, 960, 88, 36, {a:hidIn, write:on(b, 'hidden', 44), role:'question'});
  }

  // 3 Clean Horizontal Matte Tracks (x = 265..1735, y = 265..675 — plenty of clear black below!)
  const X0 = 265, X1 = 1735;
  const Y_COMP = 275, BH = 78;
  const Y_KV = 435, KH = 68;
  const Y_MOE = 580, MH = 72;

  const trackList:readonly [string, number, number, string][] = [
    ['Compute', Y_COMP, BH, P.white],
    ['KV Comm', Y_KV, KH, P.lightCyan],
    ['MoE Comm', Y_MOE, MH, P.coral],
  ];
  for (const [label, ty, th, inkCol] of trackList) {
    g.line([X0, ty+th+8, X1, ty+th+8], P.axis, 1, intro*.32, false, true);
    ink(g, label, X0-24, ty+th/2, 23, intro*.90, inkCol, 'right');
  }
  rail(g, X0, X1, Y_MOE+MH+30, intro*.75, P.axis);

  // Spotlight dimming of non-KL blocks when inspecting Indexer KL Bwd
  const otherA = dimTo(1 - inspA*.58, .38);

  // 1) MLP Forward (Compute track)
  const mlpW = 232;
  gradBlock(g, [X0, Y_COMP, mlpW, BH], P.blue, P.lightCyan, Math.max(intro*.55, combA, mlpA)*otherA, {fillAlpha:.92});
  ink(g, 'MLP Fwd', X0+mlpW/2, Y_COMP+BH/2, 23, Math.max(intro*.55, combA, mlpA)*otherA, P.bg, 'center', 'anchor', 700);

  // 2) Long Inter-Node MoE Dispatch Backward bar (MoE Comm track)
  const moeW = 684;
  if (dispA > .01) {
    const curW = mix(140, moeW, dispA);
    gradBlock(g, [X0, Y_MOE, curW, MH], P.coral, P.orange, dispA*Math.max(otherA, barA*.85), {fillAlpha:.92});
    if (curW > 360) {
      ink(g, 'MoE Dispatch Backward (Inter-Node)', X0+curW/2, Y_MOE+MH/2, 22, dispA*Math.max(otherA, barA*.85), P.bg, 'center', 'anchor', 700);
    }
    const bx = X0 + moeW;
    g.line([bx, Y_COMP-20, bx, Y_MOE+MH], P.coral, 1.6, stalA*.85, false, false, true);
    ink(g, 'MoE Barrier', bx, Y_COMP-36, 20, Math.max(stalA, barA)*.90, P.coral);
  }

  // 3) Idle Bubble 1: Wait for MoE (clean dashed hollow gap with cutout-framed diagonal hatch)
  const gap1X = X0 + mlpW + 12, gap1W = moeW - mlpW - 12; // 440px wide
  if (waitA > .01) {
    const wa = waitA*Math.max(otherA, idleA);
    cell(g, [gap1X, Y_COMP, gap1W, BH], wa, {line:P.coral, st:1.5, dashed:true});
    const labelCx = gap1X + gap1W/2;
    for (let hx = gap1X+24; hx < gap1X+gap1W-26; hx += 40) {
      // Clean 3B1B cutout around centered "Wait for MoE" text (zero line-through!)
      if (hx + 22 > labelCx - 98 && hx < labelCx + 98) continue;
      g.line([hx, Y_COMP+BH-8, hx+22, Y_COMP+8], P.coral, 1, wa*.22);
    }
    ink(g, 'Wait for MoE', labelCx, Y_COMP+BH/2, 24, wa, P.coral, 'center', 'anchor', 700);
  }

  // 4) Idle Bubble 2: Wait KV + Main KV Exchange below it
  const kvX = X0 + moeW + 12, kvW = 196;
  if (kvA > .01) {
    const ka = kvA*Math.max(otherA, exchA);
    cell(g, [kvX, Y_COMP, kvW, BH], ka, {line:P.lightCyan, st:1.5, dashed:true});
    ink(g, 'Wait KV', kvX+kvW/2, Y_COMP+BH/2, 22, ka, P.lightCyan, 'center', 'anchor', 700);

    gradBlock(g, [kvX, Y_KV, kvW, KH], P.blue, P.lightCyan, ka, {fillAlpha:.92});
    ink(g, 'Main KV Exch', kvX+kvW/2, Y_KV+KH/2, 20, ka, P.bg, 'center', 'anchor', 700);
    g.line([kvX+kvW, Y_COMP+BH, kvX+kvW, Y_KV], P.lightCyan, 1.3, ka*.65, false, false, true);
  }

  // 5) Sparse Attn Recomp
  const attnX = kvX + kvW + 12, attnW = 240;
  if (attnA > .01) {
    gradBlock(g, [attnX, Y_COMP, attnW, BH], P.cyan, P.green, attnA*otherA, {fillAlpha:.92});
    ink(g, 'Sparse Attn Recomp', attnX+attnW/2, Y_COMP+BH/2, 21, attnA*otherA, P.bg, 'center', 'anchor', 700);
  }

  // 6) Indexer KL Backward (Spotlighted hero block!)
  const klX = attnX + attnW + 12, klW = X1 - klX; // ~298px
  if (klA > .01) {
    gradBlock(g, [klX, Y_COMP, klW, BH], P.purple, P.magenta, klA, {fillAlpha:.94});
    ink(g, 'Indexer KL Bwd', klX+klW/2, Y_COMP+BH/2, 22, klA, P.bg, 'center', 'anchor', 700);
    if (inspA > .01) {
      surround(g, [klX-6, Y_COMP-6, klW+12, BH+12], P.gold, inspA, 1.5);
    }
  }

  // 7) Crisp Dashed Question Curves asking: Can KV Exchange + KL Backward slide ahead of MoE Barrier?
  if (exchA > .01) {
    const p0:[number,number] = [klX+klW/2, Y_COMP-8];
    const p1:[number,number] = [gap1X+gap1W/2, Y_COMP-8];
    g.bezier(p0, [klX-60, 150], [gap1X+gap1W+80, 150], p1, P.gold,
      {st:2.4, a:exchA, t:exchA, arrow:true, dashed:true});
    ink(g, '?', (p0[0]+p1[0])/2, 165, 36, exchA, P.gold, 'center', 'question', 700);

    const q0:[number,number] = [kvX+kvW/2, Y_KV+KH+6];
    const q1:[number,number] = [X0+mlpW/2, Y_KV+KH+6];
    g.bezier(q0, [kvX-80, 548], [X0+mlpW+80, 548], q1, P.gold,
      {st:2.0, a:exchA*.9, t:exchA, arrow:true, dashed:true});
  }
}

// ── s07 · kl_backward_prefetch_fig10_reveal ──────────────────────────────────
export function prefetch(g:Stage, b:Clock) {
  const intro = b.intro(.45);
  const idxA = on(b, 'index', 28);
  const detA = on(b, 'detach', 32);
  const depA = on(b, 'depends', 32);
  const fwdA = on(b, 'forward', 28);
  const staA = on(b, 'stats', 28);
  const dwnA = on(b, 'downstream', 30);
  const figA = on(b, 'fig', 40);
  const preA = on(b, 'prefetch', 34);
  const prjA = on(b, 'proj', 32);
  const kA = on(b, 'k', 32);
  const mlpA = on(b, 'mlp', 30);
  const waitOut = swapOut(b, 'sparse', 20, 8);
  const sprA = on(b, 'sparse', 34);
  const indA = on(b, 'indexer', 34);
  const fillA = on(b, 'fill', 34);
  const mainA = on(b, 'main', 30);
  const dkA = on(b, 'dk', 30);
  const ovlA = on(b, 'overlap', 30);

  cite(g, 'Fig 10b', figA);

  // Top centered reveal formula directly on pure black
  const revTex = `${vKL}\\;=\\;f\\!\\left(${col(P.cyan, '\\text{Fwd Tensors}')},\\;${col(P.green, '\\text{Saved Stats}')}\\right)\\;\\;\\;${col(P.gold, '\\perp\\;\\nabla_{\\text{attn}}')}`;
  tex(g, revTex, 960, 82, 36, {a:Math.max(intro*.7, depA), write:on(b, 'kl', 44)});

  // ── Causal Independence Diagram floating cleanly above timeline (y = 148..228)
  const causA = Math.max(intro*.75, idxA)*dimTo(1 - figA*.55, .44);
  if (causA > .01) {
    cell(g, [295, 148, 340, 56], causA*Math.max(.4, fwdA), {line:P.green, st:1.5});
    ink(g, 'Fwd Tensors + Saved Stats', 465, 176, 21, causA*Math.max(.4, fwdA), P.green);

    gradBlock(g, [790, 148, 250, 56], P.purple, P.magenta, causA, {fillAlpha:.92});
    ink(g, 'Indexer KL Bwd', 915, 176, 22, causA, P.bg, 'center', 'anchor', 700);

    g.line([640, 176, 782, 176], P.green, 2.4, causA*Math.max(.4, staA), true);
    if (fwdA > .05) {
      streamDots(g, b.frame, at(b, 'forward'), [[640, 176], [782, 176]], 54, 1, P.green, causA*fwdA, 5, 5.5);
    }

    const rightNodeA = causA*dimTo(1 - detA*.76, .24);
    cell(g, [1205, 148, 355, 56], rightNodeA*Math.max(.35, dwnA), {line:P.coral, st:1.4, dashed:true});
    ink(g, 'Downstream Attn Grad', 1382, 176, 21, rightNodeA*Math.max(.35, dwnA), P.coral);
    g.line([1198, 176, 1048, 176], P.coral, 2, rightNodeA, true, false, true);

    if (detA > .01) {
      const sx = 1122, sy = 176;
      g.line([sx-14, sy-22, sx+14, sy+22], P.gold, 3.2, causA*detA);
      g.line([sx+14, sy-22, sx-14, sy+22], P.gold, 3.2, causA*detA);
      ink(g, 'Detached', sx, sy-34, 20, causA*detA, P.gold);
    }
  }

  // ── Physical Morph Timeline: Fig 10a -> Fig 10b (x = 265..1735, y = 295..715)
  const X0 = 265, X1 = 1735;
  const Y_COMP = 310, BH = 82;
  const Y_KV = 472, KH = 72;
  const Y_MOE = 618, MH = 74;

  for (const [label, ty, th, cInk] of [
    ['Compute', Y_COMP, BH, P.white],
    ['KV Comm', Y_KV, KH, P.lightCyan],
    ['MoE Comm', Y_MOE, MH, P.coral],
  ] as const) {
    g.line([X0, ty+th+8, X1, ty+th+8], P.axis, 1, intro*.32, false, true);
    ink(g, label, X0-24, ty+th/2, 23, intro*.90, cInk, 'right');
  }
  rail(g, X0, X1, Y_MOE+MH+30, intro*.75, P.axis);

  const mProj = prjA;
  const mKv = Math.max(kA, mlpA);
  const mKl = Math.max(sprA, indA, fillA);

  // ── 1) Projection Recompute expands smoothly at front [265..429] while MLP Fwd glides right (0 overlap!)
  const projW = 164;
  const curProjW = projW * mProj;
  if (curProjW > 2) {
    gradBlock(g, [X0, Y_COMP, curProjW, BH], P.blue, P.green, mProj, {fillAlpha:.92});
    const projLblA = clamp((curProjW - 126)/34);
    if (projLblA > .01) {
      ink(g, 'Proj Recomp', X0+curProjW/2, Y_COMP+BH/2, 20, projLblA, P.bg, 'center', 'anchor', 700);
    }
  }

  // ── 2) MLP Fwd stays flush right of Proj Recomp on every frame ───────────
  const mlpX = X0 + curProjW + 10*mProj;
  const mlpW = 232;
  gradBlock(g, [mlpX, Y_COMP, mlpW, BH], P.blue, P.lightCyan, intro, {fillAlpha:.92});
  ink(g, 'MLP Fwd', mlpX+mlpW/2, Y_COMP+BH/2, 22, intro, P.bg, 'center', 'anchor', 700);

  // ── 3) MoE Dispatch-Backward (anchored beneath MLP Fwd -> Sparse/KL window)
  const moeX = mlpX;
  const moeW = 708;
  gradBlock(g, [moeX, Y_MOE, moeW, MH], P.coral, P.orange, intro, {fillAlpha:.90});
  ink(g, 'MoE Dispatch Backward (Inter-Node)', moeX+moeW/2, Y_MOE+MH/2, 22, intro, P.bg, 'center', 'anchor', 700);

  // ── 4) Old Idle Gap smoothly collapses; label fades out cleanly before Sparse glides in!
  const gapCollapse = mKl;
  if (1-gapCollapse > .02) {
    const ga = intro*(1-gapCollapse);
    const gx1 = mlpX + mlpW + 10;
    const gw1 = Math.max(0, (moeX + moeW - gx1)*(1-gapCollapse));
    if (gw1 > 18) {
      cell(g, [gx1, Y_COMP, gw1, BH], ga, {line:P.coral, st:1.5, dashed:true});
      if (gw1 > 150 && waitOut > .01) {
        ink(g, 'Wait for MoE', gx1+gw1/2, Y_COMP+BH/2, 21, intro*waitOut, P.coral);
      }
    }
  }

  // ── 5) K & KV Exchange physically glides left underneath MLP Fwd! ────────
  const kvX0 = X0 + 696;
  const kvX1 = mlpX;
  const kvX = mix(kvX0, kvX1, mKv);
  const kvW = mix(196, mlpW, mKv);
  gradBlock(g, [kvX, Y_KV, kvW, KH], P.blue, P.lightCyan, Math.max(intro*.8, mKv), {fillAlpha:.92});
  ink(g, 'K & KV Exchange', kvX+kvW/2, Y_KV+KH/2, 20, Math.max(intro*.8, mKv), P.bg, 'center', 'anchor', 700);
  if (mKv > .2) {
    g.line([kvX, Y_COMP+BH, kvX, Y_KV], P.gold, 1.4, mKv*.75, false, false, true);
    g.line([kvX+kvW, Y_COMP+BH, kvX+kvW, Y_KV], P.gold, 1.4, mKv*.75, false, false, true);
  }

  // ── 6) Sparse Attn Recomp + Indexer KL Bwd physically glide into MoE gap! ─
  const spTargetX = mlpX + mlpW + 10;
  const spW = 224;
  const spX = mix(X0+904, spTargetX, mKl);
  gradBlock(g, [spX, Y_COMP, spW, BH], P.cyan, P.green, Math.max(intro*.85, sprA), {fillAlpha:.92});
  ink(g, 'Sparse Attn Recomp', spX+spW/2, Y_COMP+BH/2, 20, Math.max(intro*.85, sprA), P.bg, 'center', 'anchor', 700);

  const klTargetX = spTargetX + spW + 10;
  const klW = (moeX + moeW) - klTargetX;
  const klX = mix(X0+1140, klTargetX, mKl);
  gradBlock(g, [klX, Y_COMP, klW, BH], P.purple, P.magenta, Math.max(intro*.9, indA), {fillAlpha:.94});
  ink(g, 'Indexer KL Bwd', klX+klW/2, Y_COMP+BH/2, 21, Math.max(intro*.9, indA), P.bg, 'center', 'anchor', 700);

  // Subtle 1.5px gold SurroundingRectangle hugging the filled KL prefetch window once seated
  if (fillA > .01) {
    surround(g, [spTargetX-5, Y_COMP-5, (moeX+moeW)-spTargetX+10, BH+10], P.gold, fillA*.95, 1.5);
    g.line([moeX+moeW, Y_COMP+BH, moeX+moeW, Y_MOE], P.gold, 1.4, fillA*.75, false, false, true);
  }

  // ── 7) Main Attention Backward starts immediately + dK/dKV Reduce underneath
  const mainX = moeX + moeW + 12;
  const mainW = 304;
  if (mainA > .01) {
    gradBlock(g, [mainX, Y_COMP, mainW, BH], P.blue, P.lightCyan, mainA, {fillAlpha:.92});
    ink(g, 'Main Attn Bwd', mainX+mainW/2, Y_COMP+BH/2, 22, mainA, P.bg, 'center', 'anchor', 700);
    const tailX = mainX + mainW + 10, tailW = Math.max(120, X1 - tailX);
    gradBlock(g, [tailX, Y_COMP, tailW, BH], P.cyan, P.green, mainA*.9, {fillAlpha:.90});
    ink(g, 'MLP Bwd', tailX+tailW/2, Y_COMP+BH/2, 21, mainA*.9, P.bg, 'center', 'anchor', 700);
  }
  if (dkA > .01) {
    const rW = X1 - mainX;
    gradBlock(g, [mainX, Y_KV, rW, KH], P.gold, P.orange, dkA, {fillAlpha:.94});
    ink(g, 'dK + dKV Reduce (Overlapped)', mainX+rW/2, Y_KV+KH/2, 20, dkA, P.bg, 'center', 'anchor', 700);
    g.line([mainX, Y_COMP+BH, mainX, Y_KV], P.gold, 1.4, dkA*.75, false, false, true);
  }

  // Bottom payoff brace: Zero Exposed MoE / KV Stalls!
  if (ovlA > .01) {
    braceH(g, spTargetX, moeX+moeW, Y_MOE+MH+36, 1, P.green, ovlA);
    ink(g, '空洞清零 (0 Exposed Stalls)', (spTargetX+moeX+moeW)/2, Y_MOE+MH+78, 23, ovlA, P.green, 'center', 'anchor', 700);
  }
  if (preA > .01 && ovlA < .95) {
    ink(g, 'KL Backward Prefetch', (spTargetX+moeX+moeW)/2, Y_COMP-28, 22, preA*(1-ovlA*.5), P.gold);
  }
}
