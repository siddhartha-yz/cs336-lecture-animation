# Storyboard · MIT 6.041 / RES.6-012 Lecture 10: Continuous Bayes' Rule; Derived Distributions

---

> **Primary Source**: Prof. John Tsitsiklis, MIT 6.041 / RES.6-012 Fall 2010 Lecture 10 (`H_k1w3cfny8`, 48:52) & Bertsekas & Tsitsiklis, *Introduction to Probability*, 2nd Edition (2008), Chapter 3 §3.6 (*The Continuous Bayes' Rule*, recapping §§3.4–3.5) and Chapter 4 §4.1 (*Derived Distributions*).
> **Visual Constitution**: **True 3B1B v4 Gold Standard** · Pure English Canvas (`on_screen_terms: "en"`, 0 Chinese chars) · Zero `g.rect()` Box-Slop (`studio/core/visuals.ts` living geometry + `studio/core/cinema3d.ts` 3D mathematical stages) · Locked 2D Camera (`breatheCam` `ampScale=0, ampY=0`, 60-frame static shimmer = 0) · Bottom Subtitle Clear Zone (`y = 890..1080` spotless) · Frame-Locked Word Beats (`onAt(b, wordFrame, dur)` synced to local `faster-whisper` word-clock, zero `b.t`).
> **Signature Landmarks**:
> - **3D `cinema3d` Mathematical Stages**: `s02` (3D joint density slice recap), `s07` (3D continuous Bayes surface & posterior slice), `s10` (3D twin-sheet mixed bit-channel density), `s17` (3D uniform square & ratio ray preview $Z = Y/X$).
> - **3 Archival 300gsm Cotton-Paper Plates (`>= 12 min` apart)**: `s16` (Act 2 finale, ~16.5m — *Four-Quadrant Bayesian Inference Codex §3.6*), `s32` (Act 4 finale, ~33.5m — *Two-Step Derived Distribution Codex §4.1*), `s47` (Act 6 climax, ~49.5m — *Monotonic Reversals, Linear Transform & Normal Invariance Codex §4.1*).
> - **4 Interactive 3.0s Question Holds (`holdFrames: 180`, `#FFD43B` arc at `(960, 843)`)**: `s12` (~12.5m), `s27` (~28.0m), `s36` (~37.5m), `s44` (~46.0m).
> - **Color Language (`PALETTE.*` + `PAPER_INK.*`)**: Prior / source variable $X$ (or speed $V$) in `P.cyan` (`#19B5FE` / `#58C4DD`); Observation / derived variable $Y$ (or time $T$) in `P.gold` (`#FFD43B`); Conditional likelihood / posterior renormalized curves in `P.green` (`#2EC492`); Joint 3D surfaces & linear scaling transforms in `P.violet` (`#B87BFF`); Pitfalls, zero-probability failures, reversed inequalities, and negative slopes in `P.coral` (`#E84C5C`).

---

## Act 1 — From Joint Densities to Continuous Bayes' Rule (`s01`–`s08`, L10 `00:00–10:15`, §§3.4–3.6)

- **`s01_l10_opening_agenda`** (`body`, `00:00–00:58`):
  - **Living Metaphor**: Two glowing mathematical arcs emerge cleanly across pure black `#000000` (zero rectangular boxes): on the left, a luminous Bayesian inference wave reverses a noisy signal back to a hidden prior curve (`§3.6`); on the right, a smooth 1D density curve $f_X(x)$ pours through a glowing cubic transformation lens $g(x)$ into a warped derived density $f_Y(y)$ (`§4.1`).
  - **Minimalist Typography**: Single-call `g.tex` emblems `f_{X|Y}(x|y)` (left, gold) and `Y = g(X) \;\mapsto\; f_Y(y)` (right, cyan), paired with crisp 2-word labels (`Inference`, `Derived PDFs`) and zero clutter.

- **`s02_discrete_continuous_recap`** (`body`, `00:58–03:35`, **`cinema3d` Stage #1**):
  - **Living Bridge (`p -> f`, `\sum -> \int`)**: Left column displays faint discrete stems $p_{X,Y}(x,y)$ dissolving along curved golden `g.bezier` streamlines into a smooth **`cinema3d.ts`** 3D joint surface $z = f_{X,Y}(x,y)$ hovering above the $(x,y)$ plane on the right.
  - **Slice & Universal Anchors**: A translucent golden vertical plane slices the 3D surface at fixed $Y = y$, lifting the cross-section silhouette to show $f_{X|Y}(x|y)$ is a 1D function of $x$ scaled by constant $1/f_Y(y)$. Single-call `g.tex` displays `f_{X,Y} = f_X f_{Y|X} = f_Y f_{X|Y}` and `f_X(x) = \int_{-\infty}^{\infty} f_{X,Y}(x,y)\,dy`, while three glowing minimal glyphs (`\mathbb{E}`, `\mathrm{var}`, `F_X`) bridge discrete and continuous worlds.

- **`s03_inference_black_box`** (`body`, `03:35–05:20`):
  - **Living Signal Pipeline (Zero `g.rect()` Boxes)**: Three organic geometric nodes connected by flowing `g.zoomRibbon` / `g.bezier` particle streams across the open stage:
    - Left (`Hidden X`): Translucent cyan wave ($f_X$) with discrete ghost stems ($p_X$) representing our prior belief about an unseen world state.
    - Center (`Noisy Device`): Shimmering optical/wave interference aperture emitting stochastic scatter rays labeled cleanly `p_{Y|X}` / `f_{Y|X}` (`forward model`).
    - Right (`Observed Y`): Crisp glowing golden observation needle landing on a measurement axis (`y`).

- **`s04_posterior_reversing_arrow`** (`body`, `05:20–06:18`):
  - **Direction Reversal Choreography**: The forward cyan-to-gold arrow `X \to Y` (`f_{Y|X}`) gracefully dims as a bold, radiant golden reverse arc (`drawCalloutArc`) sweeps backward from the pinned measurement dot $Y = y$ straight onto the $X$-axis, reshaping the prior curve $f_X(x)$ smoothly into a sharper, shifted emerald **posterior distribution** $f_{X|Y}(x|y)$.
  - **Key Contrast**: A single brittle point-estimate dot dissolves away to emphasize Tsitsiklis's point — the complete answer to inference is the **entire posterior distribution**, reversing $Y \mid X$ into $X \mid Y$.

- **`s05_discrete_bayes_radar`** (`body`, `06:18–07:47`):
  - **Classic MIT Radar Visual**: Upper-left minimal geometric radar sweep arc (`#2EC492`) scans an empty vs. airplane silhouette (`X \in \{0, 1\}`), triggering a crisp discrete indicator pulse (`Y \in \{0, 1\}`: `beep` / `silent`).
  - **Algebraic Derivation (`phaseSwap`)**: Right stage writes the symmetric multiplication equality `p_X(x)\,p_{Y|X}(y|x) = p_{X,Y}(x,y) = p_Y(y)\,p_{X|Y}(x|y)`, then slides $p_Y(y)$ smoothly under the fraction bar via curved arrow into `p_{X|Y}(x|y) = \frac{p_X(x)\,p_{Y|X}(y|x)}{p_Y(y)}` alongside expanding discrete stem bars showing extension beyond binary variables.

- **`s06_resistor_current_model`** (`body`, `07:47–08:48`):
  - **Analog Circuit Metaphor (Pure Line Geometry)**: Minimalist calligraphic resistor zigzag (`g.path` in glowing cyan) carrying an unknown continuous current $X$ (shaded prior curve $f_X(x)$ hovering above); a softly flickering Gaussian noise halo $W$ injects jitter along the wire into an analog needle gauge showing continuous reading $Y = X + W$.
  - **Target Output**: Pinning the gauge needle at a specific reading $Y = y$ highlights an empty $x$-axis below where the full posterior curve $x \mapsto f_{X|Y}(x|y)$ awaits computation.

- **`s07_continuous_bayes_derivation`** (`body`, `08:48–09:35`, **`cinema3d` Stage #2**):
  - **3D Continuous Bayes Theater**: `cinema3d.ts` renders the bivariate joint surface $f_{X,Y}(x,y) = f_X(x)\,f_{Y|X}(y|x)$ (prior along $x$ swept by Gaussian noise ridges along $y$). A golden horizontal slicing plane locks at the observed measurement $Y = y$, carving out the luminous curve $x \mapsto f_{X,Y}(x, y)$ and lifting it by $1/f_Y(y)$ to unit area!
  - **Formula Morph (`phaseSwap`)**: Discrete `p`'s softly glow and morph directly into continuous `f`'s (`p \to f`), locking `f_{X|Y}(x|y) = \frac{f_X(x)\,f_{Y|X}(y|x)}{f_Y(y)}` in crisp single-call `g.tex`.

- **`s08_normalizing_denominator_integral`** (`body`, `09:35–10:15`):
  - **Area-Normalization Mechanics**: Left shows the unnormalized numerator product $x \mapsto f_X(x)\,f_{Y|X}(y|x)$ at fixed $y$; a glowing golden sweeping cursor integrates its total area across $t \in (-\infty, +\infty)$, reading out the single positive number `f_Y(y) = \int_{-\infty}^{\infty} f_X(t)\,f_{Y|X}(y|t)\,dt`.
  - **Renormalization Lift**: Dividing the curve uniformly by that constant $f_Y(y)$ scales its silhouette cleanly until its enclosed glow locks to `Area = 1`, completing Case 2 (`Continuous X, Continuous Y`).

---

## Act 2 — Mixed Worlds: Bridging Discrete PMFs & Continuous PDFs (`s09`–`s16`, L10 `10:15–20:25`, §3.6)

- **`s09_noisy_bit_channel`** (`body`, `10:15–12:18`):
  - **Digital-to-Analog Channel Stage**: Left shows two luminous discrete stems at $X = 0$ and $X = 1$ (equal heights $1/2$, `p_X(0) = p_X(1) = 1/2`). Curved streamlines carry each bit into a continuous Gaussian noise channel (`Y = X + W`), flowering on the right into two overlapping continuous bell curves over the real $y$-axis: cyan `f_{Y|X}(y|0)` centered at `0` and gold `f_{Y|X}(y|1)` centered at `1`.

- **`s10_mixed_delta_derivation`** (`body`, `12:18–15:10`, **`cinema3d` Stage #3**):
  - **3D Twin-Sheet Mixed Geometry**: `cinema3d.ts` renders TWO parallel continuous density sheets standing cleanly above discrete levels $x = 0$ and $x = 1$, weighted by $p_X(0)$ and $p_X(1)$. A thin glowing band $[y, y+\delta]$ cuts across the continuous $y$-axis (`drawBrace` width `\delta`), intersecting sheet $x$ in a luminous strip of area $p_X(x)\,f_{Y|X}(y|x)\,\delta$.
  - **Two-Way Multiplication Proof (`phaseSwap`)**: Right side writes both factorizations of $P(X=x,\; y \le Y \le y+\delta)$:
    1. `p_X(x)\,f_{Y|X}(y|x)\,\delta \approx f_Y(y)\,\delta\,p_{X|Y}(x|y)`
    2. Coral cancellation slashes strike both `\delta` factors cleanly, locking the exact mixed law `p_X(x)\,f_{Y|X}(y|x) = f_Y(y)\,p_{X|Y}(x|y)`.

- **`s11_mixed_notation_logic`** (`body`, `15:10–16:26`):
  - **Visual Color-Coded Type Check**: Every symbol in `p_{X|Y}(x|y) = \frac{p_X(x)\,f_{Y|X}(y|x)}{f_Y(y)}` highlights dynamically via `drawCalloutArc` — cyan highlights discrete `X` (always paired with `p`), gold highlights continuous `Y` (always paired with `f`).
  - **Mixture Denominator**: Below, the two weighted bells $p_X(0)f_{Y|X}(y|0)$ and $p_X(1)f_{Y|X}(y|1)$ vertically stack into a smooth bimodal emerald **mixture curve** `f_Y(y) = \sum_{x'} p_X(x')\,f_{Y|X}(y|x')`, verifying total area $= 1$.

- **`s12_bit_odds_question`** (`question`, `16:26–17:24`, **Question Hold #1 · `holdFrames: 180`**):
  - **Height-Ratio Geometry (`y \in [110, 690]`)**: Clean zoom onto the two overlapping equal-prior bells `f_{Y|X}(y|0)` (cyan) and `f_{Y|X}(y|1)` (gold). A luminous vertical observation beam drops at a point $y$ right of midpoint where two vertical height segments glow brightly: the gold height is visibly **3×** the cyan height (`3h` vs. `h`, marked by clean `drawBrace` ticks).
  - **Three Clean Options & Spotless Countdown Zone**: Above `y = 740`, crisp `g.tex` presents `p_{X|Y}(1|y) = \; ?` with three floating options `\frac{3}{4}`, `\frac{1}{3}`, `3` (zero boxes). **Zone `(880..1040, 770..885)` and bottom corridor `y = 890..1080` stay 100% black `#000000`** for the 3.0s `#FFD43B` countdown arc at `(960, 843)`.

- **`s13_bit_odds_resolution`** (`body`, `16:50–17:45`):
  - **Odds-to-Probability Normalization**: `\frac{3}{4}` lights radiant gold while `\frac{1}{3}` and `3` dim away. The two vertical height bars (`3h` and `h`) tip horizontally onto a unit-length normalization bar (`3 + 1 = 4` parts), locking `p_{X|Y}(1|y) = \frac{3}{4}` and `p_{X|Y}(0|y) = \frac{1}{4}`.
  - **Sweeping Decision Curve**: Sliding the vertical observation line $y$ smoothly from left to right traces the live sigmoid posterior `p_{X|Y}(1|y)` rising from `0` through `1/2` at $y = 1/2$ toward `1`.

- **`s14_photon_counter_model`** (`body`, `17:45–19:45`):
  - **Quantum Optics Metaphor**: Left displays a continuous unknown drive-current density `f_X(x)` (cyan) feeding a dim glowing filament emitting discrete golden photon pulses along a clean beam path; right shows a discrete stem PMF `p_{Y|X}(y|x)` over integer photon counts $y = 0, 1, 2, 3, \dots$ arriving in one second.
  - **Symmetry Swap (`phaseSwap`)**: The mixed multiplication identity flips discrete/continuous labels into `f_{X|Y}(x|y) = \frac{f_X(x)\,p_{Y|X}(y|x)}{p_Y(y)}` with integral denominator `p_Y(y) = \int_{-\infty}^{\infty} f_X(t)\,p_{Y|X}(y|t)\,dt`, updating the smooth continuous current posterior as photon counts click from `y = 1` to `y = 5`.

- **`s15_devil_in_the_details`** (`body`, `19:45–20:25`):
  - **Conceptual Simplicity vs. Practical Depth**: Upper stage aligns the four compact one-line Bayes laws cleanly along four delicate golden horizon lines. Below, two abstract geometric barriers fade into view without boxes: (1) a shimmering irregular sensor landscape (`Model Design: f_X, f_{Y|X}`) and (2) an intricate high-dimensional oscillatory integrand mesh (`Intractable Integrals & Sums`), illustrating why Bayesian inference powers whole careers in science and engineering.

- **`s16_four_bayes_plate`** (`body`, **300gsm Archival Cotton-Paper Plate #1 · §3.6**):
  - **Full-Frame Archival Specimen**: Warm 300gsm cotton paper via `g.paper(box, a, seed)` spanning `x \in [96, 1824]`, `y \in [64, 856]` (bottom subtitle zone spotless), styled exclusively with `PAPER_INK.*`, `g.booktabsRule(...)`, `g.inkLine(...)`, `g.inkBezier(...)`, and `g.watercolor(...)` — **0 CJK characters, 0 boxes**.
  - **2×2 Quadrant Codex (`§3.6 · Four Worlds of Bayesian Inference`)**:
    1. **Discrete $X$, Discrete $Y$**: `p_{X|Y} = \frac{p_X\,p_{Y|X}}{\sum p_X\,p_{Y|X}}` + fountain-ink radar thumbnail.
    2. **Continuous $X$, Continuous $Y$**: `f_{X|Y} = \frac{f_X\,f_{Y|X}}{\int f_X\,f_{Y|X}\,dt}` + ink resistor/Gaussian slice thumbnail.
    3. **Discrete $X$, Continuous $Y$**: `p_{X|Y} = \frac{p_X\,f_{Y|X}}{\sum p_X\,f_{Y|X}}` + ink twin-bell odds thumbnail.
    4. **Continuous $X$, Discrete $Y$**: `f_{X|Y} = \frac{f_X\,p_{Y|X}}{\int f_X\,p_{Y|X}\,dt}` + ink photon pulse thumbnail.

---

## Act 3 — Entering Derived Distributions: Preimages & The Two-Step CDF Method (`s17`–`s24`, L10 `20:25–27:25`, §4.1)

- **`s17_derived_distributions_intro`** (`body`, `20:25–21:30`, **`cinema3d` Stage #4**):
  - **Function-of-RV Theater**: Opens cleanly on a known input curve $f_X(x)$ flowing through an arched golden transformation mapping $g$ into an unknown output curve $f_Y(y)$ (`Y = g(X)`).
  - **Multi-RV Ratio Preview (`cinema3d`)**: Smoothly pans to a crisp 3D flat uniform tabletop over the unit square $[0,1]^2$ (`f_{X,Y} = 1`); a radial sweeping slope ray $y = z x$ carves an angular wedge across the square to preview Tsitsiklis's multi-variable example — finding the derived distribution of the ratio $Z = Y/X$!

- **`s18_expectation_shortcut_caveat`** (`body`, `21:30–22:10`):
  - **Forked Path Contrast (Curved Streamlines, Zero Boxes)**: Two contrasting Bezier roads diverge from `f_X(x)` toward `\mathbb{E}[g(X)]`:
    - *Upper Detour (dimming coral)*: `f_X(x) \to F_Y(y) \to f_Y(y) \to \int y f_Y(y)\,dy` — long twisting detour marked with a gentle coral cross-tick when only expectation is needed.
    - *Lower Direct Express (radiant emerald)*: `f_X(x) \to \mathbb{E}[g(X)] = \int_{-\infty}^{\infty} g(x)\,f_X(x)\,dx` (Expected Value Rule / LOTUS). Clean visual lesson: derive $f_Y$ only when the full distribution is needed!

- **`s19_discrete_preimage_warmup`** (`body`, `22:10–23:45`):
  - **Discrete Arrow-Trace Preimage**: Upper horizontal axis holds discrete $x$ dots carrying cyan PMF mass stems $p_X(x)$; lower axis holds discrete $y$ dots. Curved golden mapping arrows $g$ route multiple distinct $x$'s (e.g. $x_1, x_2$) onto the SAME target dot $y^*$.
  - **Reverse Highlighting**: Pulsing backward from $y^*$ lights up the exact preimage cluster $\{x : g(x) = y^*\}$ in gold; their stem heights detach and stack cleanly atop $y^*$ as single-call `g.tex` locks `p_Y(y) = \sum_{\{x : g(x)=y\}} p_X(x)`.

- **`s20_continuous_point_failure`** (`body`, `23:45–24:43`):
  - **The Zero-Measure Collapse**: Parallel horizontal $x$- and $y$-axes carry smooth continuous densities $f_X(x)$ and unknown $f_Y(y)$ linked by a continuous curve $y = g(x)$.
  - **Pinching to `0 = 0`**: Picking an isolated point $y_0$ traces backward cleanly to $x_0 = g^{-1}(y_0)$. Hair-thin vertical laser needles drop onto both densities — their enclosed shaded areas collapse simultaneously to width `0`, flashing coral `P(Y = y_0) = 0 \;=\; P(X = x_0)` (`0 = 0`) with a subtle strike-ring proving pointwise matching extracts zero information about density!

- **`s21_interval_mass_conservation`** (`body`, `24:43–25:20`):
  - **Microscopic Strip Pullback**: Replacing the single point $y_0$ with a glowing golden interval $[y, y+\delta]$ on the $y$-axis projects upward through $y = g(x)$ onto its warped preimage interval $[x_1, x_2]$ on the $x$-axis!
  - **Mass Conservation Animation**: Glowing fluid probability particles lift out of the shaded area under $f_X(x)$ over $[x_1, x_2]$ and flow through $g$ to fill the exact same total area over $[y, y+\delta]$ (`P(Y \in I) = P(X \in g^{-1}(I))`), while a subtle two-branch wiggle hints why juggling tiny intervals gets finicky when $g$ bends or folds.

- **`s22_big_interval_cdf_pivot`** (`body`, `25:20–26:40`):
  - **The Semi-Infinite Ray Sweep**: Instead of a narrow interval, a luminous golden ray extends all the way from $-\infty$ to $y$ along the $y$-axis (`Y \le y`), immediately illuminating the smooth CDF value `F_Y(y) = P(Y \le y)`.
  - **Preimage Shadow in $x$-Space**: Projecting the entire shaded half-plane beneath horizontal line $y$ backward through the graph of $g(x)$ lights up the exact equivalent set $\{x : g(x) \le y\}$ on the $x$-axis, seamlessly shading the corresponding area under the known density $f_X(x)$!

- **`s23_universal_two_step_recipe`** (`body`, `26:40–27:25`):
  - **Two-Stage Living Machine (Zero Box Cards)**: Across open black space, a clean two-beat luminous arc flows left-to-right:
    - **Stage 1 (Integrate / Translate)**: `F_Y(y) = P(Y \le y) = P(g(X) \le y)` — accompanied by a sweeping threshold cursor traversing the ENTIRE $y$-axis (`\forall y \in \mathbb{R}`), showing a full curve building point-by-point rather than one static dot!
    - **Stage 2 (Differentiate)**: A glowing tangent-slope ruler glides smoothly along $F_Y(y)$, plotting its instantaneous slope directly beneath as the target PDF `f_Y(y) = \frac{d}{dy} F_Y(y)`.

- **`s24_mechanics_and_roadmap`** (`body`, `27:10–27:35`):
  - **Three Progressive Curve Silhouettes**: Three glowing iconic mathematical curves unfurl delicately across the canvas (zero containers): (1) upward sweeping cubic `y = x^3` (cyan, `increasing`), (2) descending hyperbola `t = 200/v` (coral/gold, `decreasing`), and (3) tilted straight line `y = ax + b` (violet, `linear + Normal`), launching Act 4!

---

## Act 4 — Nonlinear Warping: The Cubic Map $Y = X^3$ & Boundary Discipline (`s25`–`s32`, L10 `27:25–32:40`, §4.1)

- **`s25_cubic_setup_and_range`** (`body`, `27:25–27:55`):
  - **Input Tabletop & Cubic Curve**: Left stage plots $X \sim \text{Uniform}[0, 2]$ as a crisp flat cyan plateau of height `1/2` over `[0, 2]` (`Area = 2 \times \frac{1}{2} = 1`). Right stage draws the smooth rising cubic curve `y = x^3` over `x \in [0, 2]`: glowing endpoint tracers map `0 \mapsto 0` and `2 \mapsto 8`, lighting up the exact support interval `[0, 8]` along the vertical $y$-axis.

- **`s26_cubic_geometry_stretch`** (`body`, `27:35–28:05`):
  - **Living Particle Warp Animation**: Twenty evenly spaced cyan beads along $x \in [0, 2]$ launch upward to hit `y = x^3` and bounce horizontally onto the $y$-axis `[0, 8]`.
  - **Dramatic Density Bunching**: The ten beads from `[0, 1]` jam tightly into the tiny segment `[0, 1]` (`1/8` of span, `50%` of beads!), while the ten beads from `[1, 2]` spread widely across `[1, 8]` (`7/8` of span, `50%` of beads!), highlighted by twin `drawBrace` measurements (`[0,1]: 50%`, `[1,8]: 50%`).

- **`s27_uniform_cube_question`** (`question`, `27:45–28:06`, **Question Hold #2 · `holdFrames: 180`**):
  - **Split Intuition Contrast (`y \in [110, 690]`)**: Left shows the flat uniform slab on `[0, 2]`; right shows the `[0, 8]` $y$-axis with two translucent competing ghost silhouettes pulsing gently above it — a flat uniform rectangle of height `1/8` (`Uniform [0, 8]?`) versus a steep curved ramp crowding near `0` (`Non-uniform?`).
  - **Spotless Countdown Zone**: Strictly keeps `(880..1040, 770..885)` and `y = 890..1080` spotless `#000000` for the 3.0s `#FFD43B` arc at `(960, 843)`.

- **`s28_cubic_step1_cdf`** (`body`, `28:06–30:25`):
  - **Step 1 Algebra + Area Sync**: Upper-left shows the flat cyan Uniform$[0, 2]$ curve (height `1/2`). As a golden threshold $y$ glides smoothly across `[0, 8]`, the preimage boundary $y^{1/3}$ glides along `[0, 2]`, shading the emerald rectangle `[0, y^{1/3}]` with live `drawBrace` base `y^{1/3}` and height `\frac{1}{2}`.
  - **Progressive Derivation (`phaseSwap`)**: Right side evolves cleanly:
    1. `F_Y(y) = P(Y \le y) = P(X^3 \le y) = P(X \le y^{1/3})`
    2. `F_Y(y) = \frac{1}{2}\,y^{1/3} \qquad (0 \le y \le 8)`
    Simultaneously plotting the smooth concave CDF curve rising from `(0, 0)` through `(1, 0.5)` to `(8, 1)` (flat `0` left of `0`, flat `1` right of `8`).

- **`s29_cubic_step2_derivative`** (`body`, `30:25–31:05`):
  - **Power-Rule Differentiation & Spike Reveal**: A glowing golden tangent segment slides down the concave CDF `F_Y(y) = \frac{1}{2} y^{1/3}` from near-vertical at $y \to 0^+$ to gentle slope at $y = 8$.
  - **Live Slope Plot**: Directly underneath, `phaseSwap` differentiates `\frac{d}{dy}\left(\frac{1}{2} y^{1/3}\right) = \frac{1}{2}\cdot\frac{1}{3} y^{-2/3} = \frac{1}{6 y^{2/3}}`, tracing a striking golden hyperbola soaring vertically toward $+\infty$ near `y = 0` and gliding smoothly down toward the right.

- **`s30_cubic_cutoff_trap`** (`body`, `31:05–32:15`):
  - **Tsitsiklis's Blackboard Trap Moment**: The golden curve `1/(6 y^{2/3})` intentionally keeps trailing rightward past `y = 8` out toward `12, 16, \dots` while a soft coral pulse flashes across the illegal tail `y > 8`!
  - **Boundary Cutoff Enforcement**: A crisp glowing white vertical wall drops straight onto `y = 8` (linked by `drawCalloutArc` back to `y^{1/3} \le 2 \iff y \le 8`). The illegal coral tail past `8` snaps cleanly flat to `0` along the horizontal axis, revealing the sharp cliff drop from height `1/24` down to `0`, and locking the complete piecewise definition!

- **`s31_cubic_area_verification`** (`body`, `32:00–32:40`):
  - **Improper Integral & Half-Mass Check**: Glowing translucent teal fills the area under `f_Y(y) = \frac{1}{6 y^{2/3}}` on `(0, 8]` — even as the left spire shoots off-chart toward `+\infty`, the exact integral `\int_0^8 \frac{1}{6} y^{-2/3}\,dy = \left[\frac{1}{2} y^{1/3}\right]_0^8 = 1` confirms finite unit area `1`!
  - **50/50 Visual Split**: A crisp vertical divider at `y = 1` colors `[0, 1]` bright gold (`Area = 0.50`) and `[1, 8]` cool cyan (`Area = 0.50`), visually sealing why uniform input does NOT yield uniform output.

- **`s32_two_step_cdf_plate`** (`body`, **300gsm Archival Cotton-Paper Plate #2 · §4.1**):
  - **Full-Frame Archival Specimen** (`g.paper`, spaced `+17 min` after Plate #1, 0 CJK, 0 boxes, `PAPER_INK.*` + `g.booktabsRule` + `g.watercolor`):
  - **Two-Column Monograph (`§4.1 · The Universal Two-Step CDF Method`)**:
    - *Left Column*: Discrete preimage sum `p_Y(y)=\sum_{g(x)=y} p_X(x)` vs. Continuous `0=0` breakdown; Step 1 `F_Y(y) = P(g(X) \le y)` (`\forall y \in \mathbb{R}`); Step 2 `f_Y(y) = \frac{d}{dy} F_Y(y)`; plus Tsitsiklis's LOTUS shortcut warning.
    - *Right Column*: Complete piecewise blueprint for $Y = X^3$ ($X \sim \text{Unif}[0,2]$) with hand-inked waterfall curve `1/(6 y^{2/3})`, vermilion cutoff cliff at `y = 8`, and prussian watercolor area split (`[0,1]` vs. `[1,8]`).

---

## Act 5 — The Decreasing Twist: Highway Cruise Control $T = 200 / V$ (`s33`–`s40`, L10 `32:40–38:45`, §4.1)

- **`s33_cruise_control_setup`** (`body`, `32:40–33:45`):
  - **Minimalist Highway & Speedometer Geometry**: Upper stage renders a clean glowing horizontal road segment spanning `200 miles` (`drawBrace`) with a sleek geometric luminous car glyph gliding at steady cruise speed `V`.
  - **Uniform Speed Distribution**: Lower stage plots the flat cyan Uniform density $f_V(v) = \frac{1}{30}$ on `[30, 60]` mph (`width = 30`, `height = 1/30`, `Area = 1`), paired with single-call `g.tex` `T = \frac{200}{V}`.

- **`s34_cruise_range_and_units`** (`body`, `33:45–35:50`):
  - **Endpoint Inversion Geometry**: Plotting the smooth decreasing hyperbola `t = 200 / v` over `v \in [30, 60]`:
    - Fast endpoint `v = 60` maps to the **lowest** time `t_{\min} = \frac{200}{60} = \frac{10}{3} \approx 3.33\text{ hr}`!
    - Slow endpoint `v = 30` maps to the **highest** time `t_{\max} = \frac{200}{30} = \frac{20}{3} \approx 6.67\text{ hr}`!
  - **Dimensional Sanity Flash**: Crossing Bezier beams visibly swap the order of endpoints, while a tiny coral ghost `30/200` dissolves cleanly into emerald `200/30` via unit check `\frac{\text{miles}}{\text{miles/hr}} = \text{hr}`.

- **`s35_cruise_cdf_translation`** (`body`, `33:50–34:55`):
  - **Step 1 Setup**: Center stage writes `F_T(t) = P(T \le t)` and smoothly substitutes `T = \frac{200}{V}` via `phaseSwap` into `P\!\left(\frac{200}{V} \le t\right)`.
  - **Positivity Badges (Minimal Hairline Callouts)**: Subtle glowing indicators confirm `V \in [30, 60] > 0` and `t > 0`, multiplying both sides cleanly by `V` and dividing by `t` — pausing right before locking the inequality direction for Question Hold #3!

- **`s36_decreasing_flip_question`** (`question`, `34:39–35:10`, **Question Hold #3 · `holdFrames: 180`**):
  - **Visual Hyperbola Prompt (`y \in [110, 690]`)**: Clean hyperbola `t = 200/v` with a horizontal golden ceiling line at arbitrary time $t$ and shading beneath $t$ (`T \le t`). Its intersection dot drops straight down to `v = 200/t`, where TWO competing highlighted rays pulse softly along the $v$-axis: left ray `[30, 200/t]` (`V \le 200/t`) vs. right ray `[200/t, 60]` (`V \ge 200/t`).
  - **Spotless Countdown Zone**: Two candidate formulas sit cleanly above `y = 740`; `(880..1040, 770..885)` and `y = 890..1080` stay 100% black `#000000` for the 3.0s `#FFD43B` arc.

- **`s37_cruise_right_tail_area`** (`body`, `35:10–37:00`):
  - **Flip Resolution & Right-Tail Shading**: `V \ge \frac{200}{t}` illuminates gold while the left ray dims away — faster speed means shorter travel time!
  - **Dynamic Right-Tail Rectangle**: Under the cyan Uniform$[30, 60]$ slab (`height = 1/30`), the shaded emerald right-tail spans from `200/t` up to `60` (`drawBrace` base `60 - \frac{200}{t}`), generating the exact CDF via `phaseSwap`:
    `F_T(t) = \frac{1}{30}\!\left(60 - \frac{200}{t}\right) = 2 - \frac{20}{3t} \qquad \left(\frac{200}{60} \le t \le \frac{200}{30}\right)`
    while plotting the rising concave CDF from `(10/3, 0)` to `(20/3, 1)` (flat `0` below, `1` above).

- **`s38_cruise_differentiate_pdf`** (`body`, `37:00–37:55`):
  - **Double-Negative Sign Cancellation**: `phaseSwap` differentiates `F_T(t) = 2 - \frac{200}{30}\,t^{-1}` term by term:
    1. `\frac{d}{dt}(2) \to 0` (fades softly away).
    2. `-\frac{200}{30} \cdot (-1\,t^{-2})` — BOTH minus signs flash coral and collide into a bright emerald `+`!
    3. Final locked PDF: `f_T(t) = \frac{200}{30}\cdot\frac{1}{t^2} = \frac{20}{3 t^2}` for `\frac{200}{60} \le t \le \frac{200}{30}` (`0` elsewhere).

- **`s39_cruise_shape_and_area`** (`body`, `37:30–38:15`):
  - **4:1 Height Drop & Physical Intuition**: Crisp plot of `f_T(t) = \frac{20}{3 t^2}` over `[3.33, 6.67]` with sharp cliff walls at both endpoints (`0` outside). Endpoint callouts mark `f_T(10/3) = 0.60` vs. `f_T(20/3) = 0.15` (`4\times` higher density at fast trips!).
  - **Speed-Band Compression**: Two equal 5-mph speed bands (`[55, 60]` vs. `[30, 35]`) map through `t = 200/v` onto dramatically unequal time intervals (`0.30 hr` vs. `0.95 hr`), visually explaining the `1/t^2` density drop; exact integral `\int_{10/3}^{20/3} \frac{20}{3 t^2}\,dt = 1` confirms unit area.

- **`s40_increasing_vs_decreasing_contrast`** (`body`, `37:55–38:45`):
  - **Side-by-Side Monotonic Mirror**: Clean hairline vertical spine (no boxes) contrasts:
    - *Left (`Increasing: Y = X^3`)*: `g(X) \le y \iff X \le g^{-1}(y)` (left ray $\to$ left ray, `F_Y(y) = F_X(g^{-1}(y))`, positive derivative).
    - *Right (`Decreasing: T = 200/V`)*: `g(V) \le t \iff V \ge g^{-1}(t)` (left ray $\to$ right ray, `F_T(t) = 1 - F_V(g^{-1}(t))`, double-negative derivative stays `\ge 0`).
  - Smooth visual bridge introduces the general linear transform `Y = aX + b`, which contains BOTH increasing (`a > 0`) and decreasing (`a < 0`) cases in one formula!

---

## Act 6 — Linear Transformations $Y = aX + b$, Negative Slopes & Normal Invariance (`s41`–`s48`, L10 `38:45–48:52`, §4.1)

- **`s41_linear_stretch_2x`** (`body`, `38:45–42:05`):
  - **Tsitsiklis's Proof by Picture (Part 1: $2X$)**: Starts with an expressive asymmetric "weird-shaped" cyan PDF `f_X(x)` supported on `[-1, 2]` (`Area = 1`).
  - **Unit Stretch & Area-Conserving Squash**: Horizontal axis scales outward smoothly by `2\times`, dragging support `[-1, 2] \to [-2, 4]` via argument `f_X(z/2)` (a brief glowing checkmark resolves the middle-school `z/2` vs. `2z` puzzle!). Immediately, a glowing live area badge jumps coral to `Area = 2.00`! Vertical compression arrows smoothly squash the height by `1/2`, snapping the badge back to emerald `Area = 1.00` and locking `f_{2X}(z) = \frac{1}{2} f_X\!\left(\frac{z}{2}\right)`.

- **`s42_linear_shift_plus_5`** (`body`, `42:05–43:35`):
  - **Proof by Picture (Part 2: $2X + 5$)**: Rigid golden translation vector `+5` glides the entire stretched silhouette cleanly five units rightward along the axis without changing height or shape: support glides smoothly from `[-2, 4]` to `[3, 9]` (`Area = 1.00` untouched!).
  - **Argument Shift Law**: Highlighting the right-shift rule (`+b` shift $\iff y - b$ inside argument) locks `f_{2X+5}(y) = \frac{1}{2} f_X\!\left(\frac{y - 5}{2}\right)` and floats the general positive-slope conjecture `f_Y(y) = \frac{1}{a} f_X\!\left(\frac{y - b}{a}\right)`.

- **`s43_linear_formal_positive_a`** (`body`, `43:35–46:20`):
  - **Formal Two-Step Derivation ($a > 0$)**: Open dark blackboard stage executes the cookbook step-by-step via crisp `phaseSwap`:
    1. `F_Y(y) = P(aX + b \le y) = P\!\left(X \le \frac{y - b}{a}\right) = F_X\!\left(\frac{y - b}{a}\right)` (with glowing `a > 0` sign badge preserving `\le`).
    2. Chain Rule differentiation with curved `drawCalloutArc` tagging outer derivative `F_X' = f_X` and inner derivative `\frac{d}{dy}\left(\frac{y-b}{a}\right) = \frac{1}{a}`:
       `f_Y(y) = \frac{1}{a}\,f_X\!\left(\frac{y - b}{a}\right)`.
    Geometric picture and calculus proof align seamlessly!

- **`s44_negative_slope_question`** (`question`, `46:14–46:45`, **Question Hold #4 · `holdFrames: 180`**):
  - **The Negative-Density Alarm (`y \in [110, 690]`)**: Taking $a = -2 < 0$ in the naive formula `\frac{1}{a} f_X\!\left(\frac{y-b}{a}\right)` dramatically flips the density silhouette **upside-down below the horizontal axis** into pulsing coral negative territory (`f_Y < 0`!) while highlighting the three lines of the positive-slope proof on the right.
  - **Spotless Countdown Zone**: Prompt asks where the proof breaks and what must change; `(880..1040, 770..885)` and `y = 890..1080` remain 100% black `#000000` for the 3.0s `#FFD43B` arc.

- **`s45_negative_slope_abs_a`** (`body`, `46:43–48:10`):
  - **Flipping Back Above Zero & Absolute Value Reveal**: Coral spotlight strikes the division step `aX \le y - b \xrightarrow{\div a < 0} X \ge \frac{y - b}{a}` — inequality flips!
  - **Chain Rule Rescue (`phaseSwap`)**: `F_Y(y) = P\!\left(X \ge \frac{y-b}{a}\right) = 1 - F_X\!\left(\frac{y-b}{a}\right)` differentiates into `f_Y(y) = -\frac{1}{a} f_X\!\left(\frac{y-b}{a}\right)`. Because `a < 0`, `-a = |a|`! Visually, the reflected curve mirrors horizontally (`x \mapsto -x`) while staying strictly **above** the axis (`Area = 1`).
  - **Master Linear Transform Law (Hero Glow)**: Centered radiant `g.tex` locks for ALL `a \ne 0`:
    `f_Y(y) = \frac{1}{|a|}\,f_X\!\left(\frac{y - b}{a}\right)`.

- **`s46_normal_linear_invariance`** (`body`, `48:10–48:52`):
  - **Closing the Loop with Lecture 8**: Left plots a smooth glowing cyan Gaussian bell $X \sim N(\mu, \sigma^2)$ centered at $\mu$ with width brace $\sigma$; applying `Y = aX + b` smoothly stretches, shifts (and optionally mirrors) it into a radiant golden bell centered at `a\mu + b` with width `|a|\sigma`.
  - **Exact Algebraic Proof (`phaseSwap`)**:
    1. `f_Y(y) = \frac{1}{|a|}\cdot\frac{1}{\sqrt{2\pi}\,\sigma}\exp\!\left(-\frac{\left(\frac{y-b}{a}-\mu\right)^2}{2\sigma^2}\right)`
    2. Factoring `1/a^2` inside the square and combining `|a|\sigma` cleanly yields `\frac{1}{\sqrt{2\pi}(|a|\sigma)}\exp\!\left(-\frac{(y - (a\mu + b))^2}{2 a^2\sigma^2}\right)`
    3. Hero lock: `Y = aX + b \sim \mathcal{N}(a\mu + b,\, a^2\sigma^2)` — proving the theorem promised two lectures ago!

- **`s47_linear_normal_plate`** (`body`, **300gsm Archival Cotton-Paper Plate #3 · §4.1**):
  - **Full-Frame Archival Specimen** (`g.paper`, spaced `+16 min` after Plate #2, 0 CJK, 0 boxes, `PAPER_INK.*` + `g.booktabsRule` + `g.watercolor`):
  - **Two-Column Monograph (`§4.1 · Reversals, Linear Maps & Normal Invariance`)**:
    - *Left Column*: Cruise-control decreasing reversal (`T = 200/V`, `f_T(t) = \frac{20}{3t^2}`) + Geometric Stretch-and-Shift sketch (`2X + 5`, `[-1,2] \to [-2,4] \to [3,9]`) with prussian/ochre watercolor washes.
    - *Right Column*: Master Linear Transform Law `f_Y(y) = \frac{1}{|a|} f_X\!\left(\frac{y-b}{a}\right)` (`a \ne 0`, showing both `a > 0` and `a < 0` flips) + Complete 3-line proof of `X \sim \mathcal{N}(\mu, \sigma^2) \implies aX + b \sim \mathcal{N}(a\mu+b, a^2\sigma^2)`.

- **`s48_l10_grand_constellation`** (`body`, `48:35–48:52`):
  - **Unified Lecture 10 Mathematical Map**: Across a serene star-field black canvas, glowing golden orbital filaments connect all six acts of Lecture 10 into two radiant twin constellations:
    - *West Star (`§3.6 Bayesian Inference`)*: Four Bayes engines (`DD`, `CC`, `DC`, `CD`) orbiting the universal conditioning reversal `Y|X \to X|Y`.
    - *East Star (`§4.1 Derived Distributions`)*: The 2-step CDF engine orbiting `Y = X^3` (cutoff cliff), `T = 200/V` (decreasing flip), `Y = aX + b` (`1/|a|`), and Normal invariance.
  - A luminous horizon ray stretches softly eastward (`Z = Y/X`, `X + Y`, `\mathrm{cov}(X,Y)`), ushering viewers smoothly into Lecture 11!
