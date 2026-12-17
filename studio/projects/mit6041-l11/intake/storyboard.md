# Storyboard · MIT 6.041 / RES.6-012 Lecture 11: Derived Distributions (ctd.); Convolution; Covariance and Correlation

---

> **Primary Source**: Prof. John Tsitsiklis, MIT 6.041 / RES.6-012 Fall 2010 Lecture 11 (`l4NoMKEHQwM`, 51:55) & Bertsekas & Tsitsiklis, *Introduction to Probability*, 2nd Edition (2008), Chapter 4 §4.1 (*Derived Distributions*, incl. functions of two RVs, monotonic shortcut, convolution, sums of independent Normals) and §4.2 (*Covariance and Correlation*).
> **Visual Constitution**: **True 3B1B v4 Gold Standard** · Pure English Canvas (`on_screen_terms: "en"`, 0 Chinese chars) · Zero `g.rect()` Box-Slop (`studio/core/visuals.ts` living geometry + `studio/core/cinema3d.ts` 3D mathematical stages) · Locked 2D Camera (`breatheCam` `ampScale=0, ampY=0`, 60-frame static shimmer = 0) · Bottom Subtitle Clear Zone (`y = 890..1080` spotless) · Frame-Locked Word Beats (`onAt(b, wordFrame, dur)` synced to local `faster-whisper` word-clock, zero `b.t`).
> **Signature Landmarks**:
> - **3D `cinema3d` Mathematical Stages**: `s02` (3D flat uniform tabletop over unit square $[0,1]^2$ carved by radial ratio ray $y = z x$), `s23` (3D joint density surface $f_X(x) f_Y(y)$ sliced along diagonal plane $x + y = w$), `s27` (3D bivariate independent Gaussian bell hovering over nested circular/elliptical contours), `s46` (3D/geometric vector triangle linking $\sigma_X, \sigma_Y, \sigma_{X+Y}$ via $\cos\theta = \rho$).
> - **3 Archival 300gsm Cotton-Paper Plates (`>= 12 min` apart)**: `s16` (Act 2 finale, ~17.0m — *Two-Variable Ratio & Monotonic Jacobian Codex §4.1*), `s32` (Act 4 finale, ~34.0m — *Convolution & Gaussian Closure Codex §4.1*), `s47` (Act 6 climax, ~50.0m — *Covariance, Correlated Sums & Correlation Codex §4.2*).
> - **4 Interactive 3.0s Question Holds (`holdFrames: 180`, `#FFD43B` arc at `(960, 843)`)**: `s07` (~7.5m, classroom vote on $\mathbb{E}[Y/X]$), `s13` (~14.0m, flat-steep-flat S-curve density), `s28` (~29.5m, horizontal ellipse variance comparison), `s38` (~40.5m, four-point diamond zero-covariance independence trap).
> - **Color Language (`PALETTE.*` + `PAPER_INK.*`)**: First input variable $X$ / base distribution $f_X$ in `P.cyan` (`#19B5FE` / `#58C4DD`); Second variable $Y$ / derived output $Z, W$ / golden threshold rays in `P.gold` (`#FFD43B`); Valid areas, convolutions, positive covariances & confirmed theorems in `P.green` (`#2EC492`); 3D bivariate Normals, monotonic inverse mappings & correlation geometry in `P.violet` (`#B87BFF`); Negative covariances, divergent tails, flipped functions, slide typos & misconceptions in `P.coral` (`#E84C5C`).

---

## Act 1 — Two-Variable Derived Distributions: The Ratio $Z = Y/X$ (`s01`–`s08`, L11 `00:00–13:17`, §4.1)

- **`s01_l11_opening_agenda`** (`body`, `00:00–01:41`):
  - **Living Metaphor**: Across pure black `#000000` (zero boxes), three glowing mathematical motifs unfurl cleanly from left to right: (1) a radial golden slope ray slicing a unit square (`Z = Y/X`), (2) two overlapping wave pulses flipping and sliding across each other (`W = X + Y`), and (3) a tilted scatter cloud tightening along an axis (`\mathrm{cov}, \rho`).
  - **Minimalist Typography**: Crisp single-call `g.tex` emblems `Z = Y/X`, `f_X * f_Y`, and `\rho(X,Y)` paired with sparse 2-word labels (`Two-RV Maps`, `Convolution`, `Covariance`), evoking Chapter 4's deeper conceptual leap.

- **`s02_ratio_unit_square_setup`** (`body`, `01:41–02:49`, **`cinema3d` Stage #1**):
  - **3D Uniform Tabletop**: `cinema3d.ts` renders the flat unit-height density plateau $f_{X,Y}(x,y) = 1$ floating above $[0,1] \times [0,1]$, with marginal Uniform$[0,1]$ ribbons projecting onto the $x$-axis (cyan) and $y$-axis (gold) to confirm independence.
  - **Universal Two-Step Bridge**: Single-call `g.tex` locks the unchanged cookbook workflow for two variables: `F_Z(z) = P(Y/X \le z)` followed by `f_Z(z) = \frac{d}{dz} F_Z(z)`, as a luminous slope ray $y = zx$ begins sweeping counterclockwise from the horizontal axis.

- **`s03_ratio_case1_slope_le_1`** (`body`, `02:49–04:17`):
  - **Right-Wall Triangle Geometry**: Top-down orthographic unit square $[0,1]^2$ with crisp coordinate ticks `0, 1`. Because $X > 0$, `Y/X \le z` transforms cleanly into `Y \le zX` via `phaseSwap`.
  - **Dynamic Area Calculation**: A golden slope ray (`0 \le z \le 1`) hinges at the origin and strikes the right edge `x = 1` at height `y = z`. Translucent emerald fills the lower right triangle, flanked by `drawBrace` base `1` and height `z`, printing `F_Z(z) = \frac{1}{2}\cdot 1\cdot z = \frac{z}{2}` (`0 \le z \le 1`).

- **`s04_ratio_case2_slope_gt_1`** (`body`, `04:17–06:45`):
  - **Slope Crosses the Corner `(1, 1)`**: Sweeping the ray past the diagonal `z = 1` switches the exit wall from `x = 1` to the **top wall** `y = 1`!
  - **Complementary Upper-Left Triangle**: A crisp golden dot locks at `(1/z, 1)` (a tiny coral ghost `1/x` self-corrects cleanly into `1/z` via `drawCalloutArc` from `y/x = z, y = 1`). Instead of chopping the shaded lower quadrilateral directly, the whole unit square glows emerald while the small upper-left white triangle (`height = 1`, `base = 1/z`) lifts off cleanly, yielding `F_Z(z) = 1 - \frac{1}{2z}` (`z > 1`), alongside `F_Z(z) = 0` (`z < 0`).

- **`s05_ratio_cdf_to_pdf`** (`body`, `06:45–08:22`):
  - **Synchronized CDF-to-PDF Dual Plot**: Upper axis plots the complete continuous CDF `F_Z(z)`: flat `0` left of `0`, crisp straight ramp `z/2` rising to `(1, 1/2)`, then smooth concave curve `1 - 1/(2z)` gliding toward asymptote `1`.
  - **Live Tangent Differentiation**: A glowing slope ruler slides smoothly across all three regimes, plotting `f_Z(z)` directly below: `0` for `z < 0`, a flat golden mesa of height `1/2` over `[0, 1]`, joining continuously at `(1, 1/2)` into the decaying inverse-square tail `\frac{1}{2z^2}` for `z > 1` (`Area = \frac{1}{2} + \frac{1}{2} = 1`).

- **`s06_ratio_infinite_expectation`** (`body`, `08:22–10:25`):
  - **Tail Divergence Theater**: Starting from `f_Z(z)`, every vertical ordinate multiplies visually by `z` to trace the integrand `z\,f_Z(z)`: a neat triangle `z/2` on `[0,1]` (`Area = 1/4`) joined to the heavy harmonic tail `\frac{1}{2z}` on `[1, \infty)`.
  - **Logarithmic Blowup**: As a glowing upper integration bound `M` marches rightward (`10, 100, 1000, \dots`), the shaded coral tail area `\frac{1}{2}\ln M` keeps climbing past every horizontal ceiling without bound, locking `\mathbb{E}[Z] = \frac{1}{4} + \frac{1}{2}\int_1^\infty \frac{1}{z}\,dz = +\infty`.

- **`s07_ratio_average_vote_question`** (`question`, `10:25–11:45`, **Question Hold #1 · `holdFrames: 180`**):
  - **Tsitsiklis's Classroom Vote (`y \in [110, 690]`)**: Top stage anchors `X, Y \stackrel{\text{i.i.d.}}{\sim} \text{Unif}[0,1]` and `Z = Y/X`. Below, three clean floating `g.tex` candidates glow cleanly side by side (zero boxes):
    - `(A)\;\; \mathbb{E}[Y/X] = \frac{\mathbb{E}[Y]}{\mathbb{E}[X]}`
    - `(B)\;\; \mathbb{E}[Y/X] = \mathbb{E}[Y]\cdot\mathbb{E}[1/X]`
    - `(C)\;\; \text{None of the above}`
  - **Spotless Countdown Zone**: Strictly reserves `(880..1040, 770..885)` and `y = 890..1080` pure black `#000000` for the 3.0s `#FFD43B` arc at `(960, 843)`.

- **`s08_ratio_vote_resolution`** (`body`, `11:45–13:17`):
  - **Upsetting the Class Majority**: Candidate `(C)` dims softly with a playful shake while `(A)` flashes coral (`\frac{1/2}{1/2} = 1 \ne \infty`, nonlinear average fallacy!).
  - **Independence of Functions Proof**: Candidate `(B)` ignites radiant emerald! Two parallel independence channels show `X \perp Y \implies g(X) \perp h(Y)`, hence `Y \perp \frac{1}{X}`. Factoring `\mathbb{E}[Y \cdot \frac{1}{X}] = \mathbb{E}[Y]\,\mathbb{E}[1/X] = \frac{1}{2}\cdot\int_0^1 \frac{1}{x}\,dx = \frac{1}{2}\cdot\infty = \infty` reconciles the exact divergence!

---

## Act 2 — Direct Density-to-Density Formula for Monotonic Maps (`s09`–`s16`, L11 `13:17–24:16`, §4.1)

- **`s09_monotonic_shortcut_motivation`** (`body`, `13:17–14:17`):
  - **Bypassing the CDF Detour**: A subtle dimmed upper arc traces `f_X \to F_Y \to f_Y`, while a radiant direct golden bridge cuts straight across from `f_X(x)` to `f_Y(y)` whenever `y = g(x)` is **strictly monotonic**.
  - **One-to-One Visual Test**: Crisp horizontal and vertical probe lines sweep across a smooth strictly increasing curve `y = g(x)`, proving every `x` pairs uniquely with one `y` and every `y` pulls back uniquely via `x = h(y) = g^{-1}(y)`.

- **`s10_interval_stretch_derivation`** (`body`, `14:17–17:30`):
  - **Blue-to-Red Micro-Interval Zoom**: On the `x`-axis, a crisp cyan micro-strip `[x, x + \delta]` (`drawBrace` width `\delta`) projects upward onto a strictly increasing curve `y = g(x)` and bounces horizontally onto a coral micro-strip `[y, y + \Delta y]` on the `y`-axis.
  - **Local Tangent Magnification**: Zooming into the intersection dot reveals the tangent triangle of base `\delta`, slope `dg/dx`, and height `\Delta y \approx \delta \cdot \frac{dg}{dx}`. Equating probability slabs via `phaseSwap`: `f_X(x)\,\delta \approx f_Y(y)\,\delta\,\frac{dg}{dx}`, canceling `\delta` to lock `f_X(x) = f_Y(y)\,\frac{dg}{dx}(x)`.

- **`s11_eliminating_x_via_inverse`** (`body`, `17:30–18:01`):
  - **Paired-Variable Discipline**: Highlights the mixed variables in `f_X(x) = f_Y(y)\,g'(x)` with glowing `drawCalloutArc` links tying `x` (cyan) and `y` (gold) through `y = g(x) \iff x = h(y)`.
  - **Pure-`y` Formula (`phaseSwap`)**: Dividing by `g'(x)` and substituting `x = h(y)` cleanly eliminates every `x` from the right-hand side, locking `f_Y(y) = \frac{f_X(h(y))}{g'(h(y))} = f_X(h(y))\,h'(y)`.

- **`s12_cubic_direct_recheck`** (`body`, `18:01–20:19`):
  - **Instant Recheck on `Y = X^3`**: Left shows Lecture 10's flat cyan `X \sim \text{Unif}[0,2]` (`f_X = 1/2`) and cubic curve `y = x^3`.
  - **One-Line Direct Algebra (`phaseSwap`)**:
    1. `g(x) = x^3 \implies g'(x) = 3x^2`, inverse `x = y^{1/3}`.
    2. `f_Y(y) = \frac{f_X(y^{1/3})}{3(y^{1/3})^2} = \frac{1/2}{3 y^{2/3}} = \frac{1}{6 y^{2/3}}` for `0 < y \le 8` (`0` elsewhere).
    The golden soaring density on `(0, 8]` with cutoff cliff at `y = 8` pops straight into place — exact match with zero CDF integration!

- **`s13_flat_steep_sigmoid_question`** (`question`, `20:19–21:48`, **Question Hold #2 · `holdFrames: 180`**):
  - **Tsitsiklis's S-Curve Intuition Prompt (`y \in [110, 690]`)**: Left shows a flat uniform cyan slab `f_X(x)`; center renders a glowing violet S-shaped curve `y = g(x)` rising from a long **flat** plateau near `0`, shooting **steeply** across the middle, and leveling onto a long **flat** plateau near `2`.
  - **Three Competing Ghost Silhouettes**: Along the `y`-axis `[0, 2]`, three faint translucent density silhouettes pulse softly: (A) central bell peak at `1`, (B) flat uniform bar, (C) twin U-shaped peaks near `0` and `2`. **Spotless `#000000` zone** around `(960, 843)` and `y = 890..1080`.

- **`s14_inverse_slope_bimodal_reveal`** (`body`, `21:48–23:47`):
  - **Particle Pileup Proof**: Thirty evenly spaced cyan beads launch upward from the uniform `x`-axis, hit the S-curve `g(x)`, and bounce onto the vertical `y`-axis `[0, 2]`.
  - **U-Shaped Bimodal Density**: Dozens of beads from both flat tails jam tightly near `y = 0` and `y = 2`, while only a few sparse beads cross the steep middle! The twin-peaked U-shaped emerald density `f_Y(y)` crystallizes cleanly alongside `f_Y(y) \propto \frac{1}{|dg/dx|}` (`flat \implies tall peak`, `steep \implies low trough`).

- **`s15_decreasing_abs_jacobian`** (`body`, `23:47–24:16`):
  - **Handling Negative Slopes (`dg/dx < 0`)**: Reflecting the monotonic curve downward flips the micro-interval orientation (`\Delta y < 0` in sign, yet geometric length equals `\delta\,|dg/dx| > 0`).
  - **Unified Monotonic Law (Hero Glow)**: Absolute-value bars clamp cleanly around the derivative via `phaseSwap`: `f_Y(y) = \frac{f_X(h(y))}{|g'(h(y))|} = f_X(h(y))\,|h'(y)|`. Testing `g(x) = ax + b` plugs `|g'| = |a|` directly in, instantly recovering Lecture 10's `f_Y(y) = \frac{1}{|a|} f_X\!\left(\frac{y-b}{a}\right)`!

- **`s16_ratio_monotonic_plate`** (`body`, **300gsm Archival Cotton-Paper Plate #1 · §4.1**):
  - **Full-Frame Archival Specimen**: Warm 300gsm cotton paper via `g.paper(box, a, seed)` spanning `x \in [96, 1824]`, `y \in [64, 856]` (bottom subtitle zone spotless), styled exclusively with `PAPER_INK.*`, `g.booktabsRule`, `g.inkLine`, `g.inkBezier`, and `g.watercolor` — **0 CJK characters, 0 boxes**.
  - **Two-Column Monograph (`§4.1 · Two-Variable Ratios & Monotonic Jacobians`)**:
    - *Left Column*: Unit-square ink sketch for `Z = Y/X` showing both `0 \le z \le 1` triangle (`z/2`) and `z > 1` complement (`1 - 1/(2z)`), piecewise PDF `1/2` & `1/(2z^2)`, `\mathbb{E}[Z] = \infty`, and `X \perp Y \implies g(X) \perp h(Y)`.
    - *Right Column*: Micro-interval stretch diagram (`\delta \to \delta|g'|`), master monotonic law `f_Y(y) = f_X(h(y))/|g'(h(y))|`, and ink U-shaped flat-steep-flat bimodal thumbnail.

---

## Act 3 — Sums of Independent Random Variables & Graphical Convolution (`s17`–`s24`, L11 `24:16–33:11`, §4.1)

- **`s17_sum_independent_setup`** (`body`, `24:16–24:48`):
  - **Entering the Most Important Sum**: Two clean independent distributions — cyan `X` and gold `Y` — converge smoothly onto a glowing summation symbol `W = X + Y`.
  - **Discrete Lattice Launch**: A subtle continuous wave pauses on the right while crisp glowing integer lattice points emerge on the left `(x, y)` plane for Tsitsiklis's discrete warm-up.

- **`s18_discrete_diagonal_sum`** (`body`, `24:48–25:51`):
  - **Anti-Diagonal Slice `x + y = 3`**: Across the discrete `(x, y)` lattice, a radiant golden diagonal line cuts straight through `(0,3), (1,2), (2,1), (3,0)` (`x + y = 3`), illuminating every lattice pair whose sum hits `3`.
  - **General Coordinate Parameterization**: Shifting the diagonal smoothly to arbitrary level `w` labels a glowing representative point `(x, w - x)` with curved `drawCalloutArc` tags showing `y` is locked uniquely by `w - x`.

- **`s19_discrete_convolution_formula`** (`body`, `25:51–26:56`):
  - **Independence Unlocks Product Terms**: Along the diagonal `x + y = w`, each lattice node `(x, w - x)` lights up with the product `p_X(x)\,p_Y(w - x)` (explicit independence badge `X \perp Y`).
  - **Discrete Convolution Operator (`phaseSwap`)**: Accumulating along the diagonal locks `p_W(w) = \sum_{x} p_X(x)\,p_Y(w - x)`. Two input stem profiles `(p_X, p_Y)` glide along curved streamlines into a luminous convolution star `*` producing a third profile `p_W`.

- **`s20_flip_scissors_w0`** (`body`, `26:56–29:05`):
  - **Tsitsiklis's Scissors Demo (`w = 0`)**: Upper horizontal axis displays discrete stem PMF `p_X(x)` (cyan, e.g. supported on `\{1,2,3,4\}`); lower axis displays `p_Y(y)` (gold, supported on `\{1,2,3,4\}`).
  - **Horizontal Mirror Flip**: A clean geometric scissor-cut gleam separates `p_Y(y)` and smoothly mirrors it horizontally across `0` into coral `p_Y(-x)` (now sitting on `\{-4,-3,-2,-1\}`). Vertical dotted alignment rays reveal **zero overlap** beneath `p_X(x)` at `w = 0`, plotting `p_W(0) = 0` on the output axis!

- **`s21_shift_and_multiply_w5`** (`body`, `29:05–30:38`):
  - **Rightward Translation by `w = 5`**: A glowing golden shift vector `+5` slides the flipped PMF `p_Y(-x)` rigidly rightward until its origin `0` rests directly beneath `x = 5` (`p_Y(5 - x)`).
  - **Exact Complementary Alignment**: Vertical golden pairing beams connect every aligned stem pair: `(x=1, y=4)`, `(x=2, y=3)`, `(x=3, y=2)`, `(x=4, y=1)` — each pair pulsing `1+4=5`, `2+3=5`, `3+2=5`, `4+1=5`! Multiplying each aligned height pair and stacking their emerald bars produces the exact stem height `p_W(5)`.

- **`s22_four_step_convolution_mechanics`** (`body`, `30:38–31:37`):
  - **Full Sweep Choreography**: Synchronizing four minimalist hairline progress markers (`1. Stack`, `2. Flip`, `3. Shift w`, `4. Multiply & Sum`), the flipped `p_Y(w - x)` glides smoothly across every integer `w = 0, 1, \dots, 9` beneath `p_X(x)`.
  - **Live Output Synthesis**: On a third emerald axis below, each stem `p_W(w)` rises dynamically as overlap grows, peaks in the middle, and tapers cleanly to `0`, proving how intuitive mechanical convolution becomes.

- **`s23_continuous_convolution_integral`** (`body`, `31:37–33:11`, **`cinema3d` Stage #2**):
  - **Dictionary Bridge (`p -> f`, `\sum -> \int`)**: Discrete stems morph smoothly into continuous waves `f_X(x)` and `f_Y(w - x)` as `\sum_x` dissolves cleanly into `\int_{-\infty}^{\infty} \cdots dx`, locking `f_W(w) = \int_{-\infty}^{\infty} f_X(x)\,f_Y(w - x)\,dx`.
  - **3D Diagonal Ridge Slice (`cinema3d`)**: On the right, `cinema3d.ts` displays the 3D independent joint surface `f_X(x)\,f_Y(y)` sliced cleanly by a glowing diagonal curtain `x + y = w`; the luminous cross-sectional area of that diagonal slice equals the exact density `f_W(w)`!

- **`s24_uniform_tent_convolution_demo`** (`body`, `§4.1` Continuous Showcase):
  - **Two Uniform Slabs Smooth Into a Tent**: Putting continuous flip-and-slide directly to work on `X, Y \stackrel{\text{i.i.d.}}{\sim} \text{Unif}[0,1]`!
  - **Live Overlap Area Integration**: As the flipped gold box `f_Y(w - x)` (`[w-1, w]`) glides across the stationary cyan box `f_X(x)` (`[0, 1]`):
    - `w < 0`: zero overlap (`f_W = 0`).
    - `0 \le w \le 1`: emerald overlap width grows linearly as `w` (`f_W(w) = w`).
    - `1 \le w \le 2`: overlap shrinks linearly as `2 - w` (`f_W(w) = 2 - w`).
    - `w > 2`: zero overlap (`f_W = 0`).
    Result: two discontinuous flat slabs convolve into a continuous triangular tent peaking at `w = 1` (`Area = 1`)!

---

## Act 4 — Bivariate Normals & Sum of Independent Normals (`s25`–`s32`, L11 `33:11–41:26`, §4.1)

- **`s25_bivariate_independent_normal_pdf`** (`body`, `33:11–34:42`):
  - **Multiplying Two Independent Bells**: Left displays `f_X(x)` (cyan, `N(\mu_X, \sigma_X^2)`) and `f_Y(y)` (gold, `N(\mu_Y, \sigma_Y^2)`). Curved golden filaments join them via independence `f_{X,Y}(x,y) = f_X(x)\,f_Y(y)`.
  - **Exponentials Merge (`phaseSwap`)**: Multiplying `e^A \cdot e^B = e^{A+B}` combines both exponents cleanly inside one single-call `g.tex`:
    `f_{X,Y}(x,y) = \frac{1}{2\pi \sigma_X \sigma_Y} \exp\!\left(-\frac{(x-\mu_X)^2}{2\sigma_X^2} - \frac{(y-\mu_Y)^2}{2\sigma_Y^2}\right)`.

- **`s26_level_contours_ellipses`** (`body`, `34:42–35:16`):
  - **Reading Height via Constant Contours**: Setting the joint PDF equal to a height constant isolates the quadratic exponent `\frac{(x-\mu_X)^2}{2\sigma_X^2} + \frac{(y-\mu_Y)^2}{2\sigma_Y^2} = c`.
  - **Circles vs. Axis-Aligned Ellipses**: Centered cleanly at `(\mu_X, \mu_Y)`, nested luminous violet rings appear: starting as exact concentric **circles** when `\sigma_X = \sigma_Y`, then smoothly morphing into horizontally and vertically elongated **axis-aligned ellipses** as `\sigma_X` and `\sigma_Y` diverge.

- **`s27_3d_bivariate_bell`** (`body`, `36:24–38:05`, **`cinema3d` Stage #3**):
  - **True 3D Gaussian Bell Theater**: `cinema3d.ts` renders the complete 3D smooth bivariate normal bell hovering serenely above `(0, 0)` in the `(x, y)` plane — genuinely shaped like a three-dimensional bronze/violet bell in physical space!
  - **Horizontal Slicing Planes**: Three translucent golden horizontal planes cut through the bell at descending altitudes, projecting crisp concentric circular contours directly down onto the `(x, y)` floor beneath.

- **`s28_ellipse_variance_question`** (`question`, `35:16–36:24`, **Question Hold #3 · `holdFrames: 180`**):
  - **Tsitsiklis's Contour Variance Quiz (`y \in [110, 690]`)**: Clean top-down `(x, y)` plane showing three nested violet axis-aligned ellipses stretched **widely along horizontal `x`** and pinched **narrowly along vertical `y`** (centered at `(\mu_X, \mu_Y)`).
  - **Three Clean Options & Spotless Countdown Zone**: Floating `g.tex` candidates above `y = 740`: `\sigma_X^2 > \sigma_Y^2`, `\sigma_Y^2 > \sigma_X^2`, `\sigma_X^2 = \sigma_Y^2` (zero boxes). **Zone `(880..1040, 770..885)` and `y = 890..1080` stay 100% black `#000000`**.

- **`s29_ellipse_and_tilted_normals`** (`body`, `35:53–39:18`):
  - **Horizontal Spread Confirmed**: `\sigma_X^2 > \sigma_Y^2` glows radiant emerald! Equal-density probes show a far-out `x` carries the same joint density as a close-in `y`, confirming larger spread along `X` (briefly contrasting a vertically stretched ellipse where `\sigma_Y^2 > \sigma_X^2`).
  - **Squashing & Rotating — Dependent Normals Bridge**: Next, the axis-aligned ellipse smoothly **squashes and rotates `40^\circ` diagonally** into glowing coral! Horizontal probe lines show that conditioning on large `x` immediately shifts `y` upward — breaking independence and setting up Act 5's Covariance!

- **`s30_convolving_two_normals`** (`body`, `39:18–40:26`):
  - **Sliding Gaussian Bells Through Each Other**: Upper stage shows a flipped golden bell `N(0, \sigma_Y^2)` gliding across a cyan bell `N(0, \sigma_X^2)` as their product area integrates cleanly beneath.
  - **Completing the Square (`phaseSwap`)**:
    1. `f_W(w) = \int_{-\infty}^{\infty} \frac{1}{\sqrt{2\pi}\sigma_X} e^{-\frac{x^2}{2\sigma_X^2}} \frac{1}{\sqrt{2\pi}\sigma_Y} e^{-\frac{(w-x)^2}{2\sigma_Y^2}}\,dx`
    2. Completing the square in `x` factors `e^{-\frac{w^2}{2(\sigma_X^2 + \sigma_Y^2)}}` straight outside the integral!
    3. The remaining `x`-integral collapses to a clean Gaussian constant, yielding `f_W(w) = \frac{1}{\sqrt{2\pi(\sigma_X^2+\sigma_Y^2)}}\exp\!\left(-\frac{w^2}{2(\sigma_X^2+\sigma_Y^2)}\right)`.

- **`s31_normal_sum_closure_theorem`** (`body`, `40:26–41:26`):
  - **General Means & The True Surprise**: Extending from zero-mean bells to arbitrary `\mu_X, \mu_Y` (shifted cleanly via Lecture 10's linear shift), two narrow bells merge smoothly into a broader, slightly shorter emerald bell centered at `\mu_X + \mu_Y` with variance `\sigma_X^2 + \sigma_Y^2`.
  - **Hero Theorem Lock**: Radiant centered `g.tex` seals `X \sim \mathcal{N}(\mu_X, \sigma_X^2),\; Y \sim \mathcal{N}(\mu_Y, \sigma_Y^2),\; X \perp Y \implies X + Y \sim \mathcal{N}(\mu_X + \mu_Y,\; \sigma_X^2 + \sigma_Y^2)` — fulfilling the earlier lecture promise that the Gaussian family is closed under independent addition!

- **`s32_convolution_normal_plate`** (`body`, **300gsm Archival Cotton-Paper Plate #2 · §4.1**):
  - **Full-Frame Archival Specimen** (`g.paper`, spaced `+17 min` after Plate #1, 0 CJK, 0 boxes, `PAPER_INK.*` + `g.booktabsRule` + `g.watercolor`):
  - **Two-Column Monograph (`§4.1 · Convolution & Gaussian Closure`)**:
    - *Left Column*: Discrete `p_W(w) = \sum_x p_X(x) p_Y(w-x)` and continuous `f_W(w) = \int f_X(x) f_Y(w-x)\,dx`, 4-step Flip-Shift-Multiply-Integrate diagram, and prussian/ochre watercolor Uniform-tent sketch.
    - *Right Column*: Bivariate independent Normal density, nested axis-aligned vs. tilted ellipses, and Gaussian sum closure theorem `X + Y \sim \mathcal{N}(\mu_X+\mu_Y, \sigma_X^2+\sigma_Y^2)`.

---

## Act 5 — Covariance & Variance of Correlated Sums (`s33`–`s40`, L11 `41:26–48:30`, §4.2)

- **`s33_scatter_clouds_dependence`** (`body`, `41:26–43:04`):
  - **Twin Discrete Scatter Clouds**: The tilted contour from `s29` dissolves cleanly into two contrasting discrete point clouds on side-by-side axes (zero boxes):
    - *Left (`Positive Association`)*: Emerald dots rising diagonally from lower-left to upper-right (`big X \leftrightarrow big Y`).
    - *Right (`Negative Association`)*: Coral dots slanting downward from upper-left to lower-right (`positive Y \leftrightarrow negative X`, `negative Y \leftrightarrow positive X`).

- **`s34_covariance_definition`** (`body`, `43:04–43:35`):
  - **Centering Around the Mean Crosshair**: A glowing mean crosshair `(\mathbb{E}[X], \mathbb{E}[Y])` drops onto the scatter cloud. For a highlighted sample point `(X, Y)`, clean cyan horizontal and gold vertical `drawBrace` segments measure the signed deviations `X - \mathbb{E}[X]` ("bigger than usual?") and `Y - \mathbb{E}[Y]` ("bigger than usual?").
  - **Formal Definition Lock**: Single-call `g.tex` unveils `\mathrm{cov}(X, Y) = \mathbb{E}\big[(X - \mathbb{E}[X])(Y - \mathbb{E}[Y])\big]`.

- **`s35_zero_mean_quadrant_signs`** (`body`, `43:35–45:09`):
  - **Four-Quadrant Sign Map**: Shifting origin to `(\mathbb{E}[X], \mathbb{E}[Y]) = (0, 0)` simplifies `\mathrm{cov}(X,Y) = \mathbb{E}[XY]`. Quadrants I (`+ \cdot + = +`) and III (`- \cdot - = +`) glow softly emerald; Quadrants II (`- \cdot + = -`) and IV (`+ \cdot - = -`) glow softly coral!
  - **Dominant-Sign Tug-of-War**: First the upward cloud drops onto the axes — almost every dot lands in emerald Quadrants I & III, tipping a live sign balance to `\mathrm{cov}(X,Y) > 0`. Next the downward cloud swaps in — dots flood coral Quadrants II & IV, tipping the balance cleanly to `\mathrm{cov}(X,Y) < 0`!

- **`s36_covariance_properties_shortcut`** (`body`, `45:09–46:16`):
  - **Three Algebraic Pillars (`phaseSwap`)**:
    1. *Self-Covariance*: Setting `Y = X` morphs `\mathrm{cov}(X, X) = \mathbb{E}[(X - \mathbb{E}[X])^2] = \mathrm{var}(X)`.
    2. *Computational Shortcut*: Expanding the product gives `\mathrm{cov}(X, Y) = \mathbb{E}[XY] - \mathbb{E}[X]\,\mathbb{E}[Y]` (parallel hairline callout compares `\mathrm{var}(X) = \mathbb{E}[X^2] - (\mathbb{E}[X])^2`).
    3. *Shift-Invariance & Bilinearity*: Shifting by constants `+b` does nothing (`\mathrm{cov}(aX+b, Y) = a\,\mathrm{cov}(X, Y)`), while linear scaling pulls straight out.

- **`s37_variance_of_sum_dependent`** (`body`, `46:16–47:58`):
  - **Grid Matrix Expansion of `(\sum_{i=1}^n X_i)^2`**: Assuming zero means WLOG, an `n \times n` glowing grid displays every product `X_i X_j`:
    - The main diagonal `i = j` lights bright cyan (`\sum_{i=1}^n \mathrm{var}(X_i)`).
    - Both upper (`i < j`) and lower (`i > j`) off-diagonal triangles light warm gold (`\sum_{i \ne j} \mathrm{cov}(X_i, X_j)`).
  - **Tsitsiklis's Live Slide-Typo Catch**: A bold coral `2` briefly appears in front of `\sum_{i \ne j}` and gets struck cleanly through with a coral slash! A crisp `drawCalloutArc` clarifies: ordered pairs `(i, j)` and `(j, i)` are ALREADY both counted in `\sum_{i \ne j}` — only write `2\sum_{i < j}` (or `2\,\mathrm{cov}(X,Y)` for `n=2`) when restricting to unordered pairs!

- **`s38_zero_cov_independence_question`** (`question`, `47:58–48:30`, **Question Hold #4 · `holdFrames: 180`**):
  - **Four-Point Symmetric Diamond (`y \in [110, 690]`)**: Crisp `(x, y)` axes hold four glowing equal-probability (`1/4`) dots at `(1, 0)`, `(-1, 0)`, `(0, 1)`, and `(0, -1)`.
  - **Zero Product Verified**: At every single dot, `x \cdot y = 0`, so `\mathbb{E}[X] = \mathbb{E}[Y] = 0` and `\mathrm{cov}(X, Y) = \mathbb{E}[XY] = 0`. Floating prompt asks: does `\mathrm{cov}(X, Y) = 0` imply `X` and `Y` are independent (`Yes` vs. `No`)? **Spotless `#000000` countdown zone** at `(960, 843)` and `y = 890..1080`.

- **`s39_independence_vs_uncorrelated`** (`body`, `47:58–48:30`):
  - **The One-Way Implication Arrow**: Left proves the forward direction cleanly: `X \perp Y \implies \mathrm{cov}(X,Y) = \mathbb{E}[X-\mathbb{E}[X]]\cdot\mathbb{E}[Y-\mathbb{E}[Y]] = 0 \cdot 0 = 0` (radiant emerald arrow `\implies`).
  - **Diamond Counterexample Breaks the Converse**: Right spotlights `(1, 0)` on the diamond — conditioning on `X = 1` collapses `Y`'s uncertainty completely onto `Y = 0` with probability `1`! A coral slash cuts the reverse arrow `\not\Longleftarrow`, cementing that covariance measures only *linear* co-movement.

- **`s40_covariance_units_problem`** (`body`, `48:30–49:07`):
  - **Dimensional Distortion Demo**: An identical scatter cloud of heights (`X`, meters) vs. weights (`Y`, kilograms) stays visually identical in correlation strength, yet switching the `x`-axis ticks from `meters` to `millimeters` (`1000\,X`) causes the glowing numeric readout `\mathrm{cov}(X, Y)` to skyrocket `\times 1000` in coral!
  - **Echoing Variance-to-StdDev**: A hairline visual parallel recalls how `\sigma_X = \sqrt{\mathrm{var}(X)}` cured squared units — motivating dimensionless standardization in Act 6!

---

## Act 6 — Correlation Coefficient $\rho$, Cauchy-Schwarz & Lecture 11 Synthesis (`s41`–`s48`, L11 `48:30–51:55`, §4.2)

- **`s41_standardization_correlation_def`** (`body`, `49:07–49:44`):
  - **Standardizing Both Axes**: The scatter cloud shifts smoothly to `(0, 0)` and rescales along `x` by `1/\sigma_X` and along `y` by `1/\sigma_Y`, morphing `(X, Y)` into unitless standardized variables `\tilde{X} = \frac{X - \mathbb{E}[X]}{\sigma_X}` and `\tilde{Y} = \frac{Y - \mathbb{E}[Y]}{\sigma_Y}` (`mean = 0, std = 1`).
  - **Correlation Definition Lock (`phaseSwap`)**: Taking `\mathbb{E}[\tilde{X}\tilde{Y}]` cancels every physical unit cleanly (`\frac{\text{unit}_X \cdot \text{unit}_Y}{\text{unit}_X \cdot \text{unit}_Y} = 1`), locking `\rho(X, Y) = \frac{\mathrm{cov}(X, Y)}{\sigma_X \sigma_Y} = \frac{\mathrm{cov}(X, Y)}{\sqrt{\mathrm{var}(X)\,\mathrm{var}(Y)}}`.

- **`s42_scale_invariance_rho`** (`body`, `49:07–49:44`):
  - **Unit-Conversion Stress Test**: Stretching `X \mapsto aX + b` (`meters \to millimeters`, `Celsius \to Fahrenheit`) dynamically multiplies numerator `\mathrm{cov}` by `a` and denominator `\sigma_X` by `|a|`.
  - **Exact Cancellation**: For `a > 0`, `a / |a| = +1` cancels completely — the golden readout `\rho` stays rock-solid unchanged! Flipping to `a < 0` mirrors the scatter cloud left-to-right and flips `\rho \mapsto -\rho` cleanly (`\mathrm{sign}(a)\,\rho`).

- **`s43_cauchy_schwarz_bound`** (`body`, `49:44–50:15`):
  - **Two-Line Proof of `|\rho| \le 1`**: Working with standardized unit-variance `\tilde{X}, \tilde{Y}` (`\mathrm{var}(\tilde{X}) = \mathrm{var}(\tilde{Y}) = 1`, `\mathrm{cov}(\tilde{X},\tilde{Y}) = \rho`), `phaseSwap` writes:
    1. `0 \le \mathrm{var}(\tilde{X} - \tilde{Y}) = 1 + 1 - 2\rho = 2(1 - \rho) \implies \rho \le +1`.
    2. `0 \le \mathrm{var}(\tilde{X} + \tilde{Y}) = 1 + 1 + 2\rho = 2(1 + \rho) \implies \rho \ge -1`.
  - **Visual Clamping Gauge**: Twin vertical walls at `-1` and `+1` clamp the glowing golden needle `\rho \in [-1, +1]` (with hairline tag noting Cauchy-Schwarz `(\mathbb{E}[\tilde{X}\tilde{Y}])^2 \le \mathbb{E}[\tilde{X}^2]\mathbb{E}[\tilde{Y}^2] = 1`).

- **`s44_spectrum_of_rho`** (`body`, `50:15–51:55`):
  - **Continuous Correlation Dial**: A horizontal radiant gauge sweeps smoothly across `\rho \in [-1, +1]` while a live 160-point scatter cloud morphs in real time above it:
    - `\rho = -1.0`: razor-sharp downward line (coral).
    - `\rho = -0.8`: tight downward cigar.
    - `\rho = 0.0`: round symmetrical cloud with zero linear tilt (cyan/white).
    - `\rho = +0.8`: tight upward cigar.
    - `\rho = +1.0`: razor-sharp upward line (emerald).

- **`s45_perfect_linear_alignment`** (`body`, `50:47–51:55`):
  - **Zero Residual Variance Proof**: Expanding `\mathrm{var}(\tilde{Y} - \rho\tilde{X}) = 1 - 2\rho^2 + \rho^2 = 1 - \rho^2`. As `|\rho| \to 1`, vertical residual error bars between every scatter dot and the regression line shrink smoothly to **exact zero**!
  - **Deterministic Linear Lock**: At `|\rho| = 1`, `1 - \rho^2 = 0` forces `\tilde{Y} = \rho\tilde{X}` with probability `1`, i.e., `Y - \mathbb{E}[Y] = c\,(X - \mathbb{E}[X])`. Picking any point `y` projects horizontally straight to a single exact `x` — complete linear predictability!

- **`s46_portfolio_correlated_variance`** (`body`, `§4.2` Geometric Synthesis, **`cinema3d` / Geometric Vector Stage #4**):
  - **Law of Cosines for Random Variables**: Rewriting `\mathrm{var}(X + Y) = \sigma_X^2 + \sigma_Y^2 + 2\rho\sigma_X\sigma_Y` lights up a dynamic geometric vector triangle of side lengths `\sigma_X` (cyan), `\sigma_Y` (gold), and resultant `\sigma_{X+Y}` (emerald) with interior angle satisfying `\cos\theta = \rho`!
  - **Three Landmark Regimes**: Smoothly swinging `\rho` from `+1` (`\sigma_{X+Y} = \sigma_X + \sigma_Y`, full amplification) through `0` (`\sigma_{X+Y} = \sqrt{\sigma_X^2 + \sigma_Y^2}`, Pythagorean independence!) down to `-1` (`\sigma_{X+Y} = |\sigma_X - \sigma_Y|`, complete cancellation/hedging!) visually unifies variance, covariance, and correlation.

- **`s47_covariance_correlation_plate`** (`body`, **300gsm Archival Cotton-Paper Plate #3 · §4.2**):
  - **Full-Frame Archival Specimen** (`g.paper`, spaced `+16 min` after Plate #2, 0 CJK, 0 boxes, `PAPER_INK.*` + `g.booktabsRule` + `g.watercolor`):
  - **Two-Column Monograph (`§4.2 · Covariance, Correlated Sums & Correlation`)**:
    - *Left Column*: `\mathrm{cov}(X,Y) = \mathbb{E}[(X-\mathbb{E}[X])(Y-\mathbb{E}[Y])] = \mathbb{E}[XY] - \mathbb{E}[X]\mathbb{E}[Y]`, four-quadrant watercolor sign compass, `\mathrm{var}(\sum X_i) = \sum \mathrm{var}(X_i) + \sum_{i\ne j}\mathrm{cov}(X_i,X_j)` (with explicit no-`2` note), and 4-point diamond counterexample.
    - *Right Column*: `\rho(X,Y) = \frac{\mathrm{cov}(X,Y)}{\sigma_X\sigma_Y}`, Cauchy-Schwarz proof `|\rho| \le 1`, extreme `|\rho|=1` linear collapse sketch, and correlated sum triangle `\sigma_{X+Y}^2 = \sigma_X^2 + \sigma_Y^2 + 2\rho\sigma_X\sigma_Y`.

- **`s48_l11_grand_constellation`** (`body`, `51:24–51:55`):
  - **Unified Lecture 11 Mathematical Map**: Across serene deep black `#000000`, luminous golden orbital arcs connect all six acts of Lecture 11 into twin radiant constellations:
    - *West Star (`§4.1 Derived Distributions & Convolution`)*: Ratio `Z = Y/X`, Monotonic Jacobian `1/|g'|`, Flip-and-Slide Convolution `f_X * f_Y`, and Gaussian Sum Closure `N(\mu_X+\mu_Y, \sigma_X^2+\sigma_Y^2)`.
    - *East Star (`§4.2 Covariance & Correlation`)*: Four-Quadrant `\mathrm{cov}(X,Y)`, Correlated Sum Variance `\sum_{i\ne j}`, Dimensionless `\rho \in [-1,1]`, and Perfect Linearity `|\rho|=1`.
  - A calm eastward horizon filament illuminates `\mathbb{E}[X|Y]` and `\mathrm{var}(X|Y)`, inviting viewers directly into tomorrow's recitation and Lecture 12!
