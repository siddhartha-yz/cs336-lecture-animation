# Storyboard · MIT 6.041 / RES.6-012 Lecture 24: Classical Inference II

---

> **Primary Source**: Prof. John Tsitsiklis, MIT 6.041 / RES.6-012 Fall 2010 Lecture 24 (`tBUHRpFZy0s`, 51:50) & Bertsekas & Tsitsiklis, *Introduction to Probability*, 2nd Edition (2008), Chapter 9 §§9.1–9.3 (*Classical Parameter Estimation & Confidence Intervals* recap, *Linear Regression*, and *Binary Hypothesis Testing & Likelihood Ratio Test*).
> **Visual Constitution**: **True 3B1B v4 Gold Standard** · Pure English Canvas (`on_screen_terms: "en"`, 0 Chinese chars) · Zero `g.rect()` Box-Slop (`studio/core/visuals.ts` living geometry + `studio/core/cinema3d.ts` 3D mathematical stages) · Locked 2D Camera (`breatheCam` `ampScale=0, ampY=0`, 60-frame static shimmer = 0) · Bottom Subtitle Clear Zone (`y = 890..1080` spotless) · Frame-Locked Word Beats (`onAt(b, wordFrame, dur)` synced to `intake/word-timings.json`, zero `b.t`).
> **Signature Landmarks**:
> - **4 `cinema3d` 3D Mathematical Stages**: `s06` (3D repeated-sampling confidence-interval coverage tunnel capturing fixed constant $\theta$), `s19` (3D quadratic SSE paraboloid bowl & inverted Gaussian log-likelihood dome meeting at unique global optimum $(\hat{\theta}_0, \hat{\theta}_1)$), `s26` (3D multiple-regression fitted plane through `(SAT, Family Income, GPA)` scatter with glowing vertical residual stems), `s43` (3D bivariate likelihood mounds $f_{\mathbf{X}}(\mathbf{x}; H_0)$ and $f_{\mathbf{X}}(\mathbf{x}; H_1)$ sliced cleanly by the rejection boundary $L(\mathbf{x}) = \xi$).
> - **3 Archival 300gsm Cotton-Paper Plates (`>= 12 min` apart)**: `s16` (Act 2 finale, ~16.8m — *Classical Estimation & Confidence Intervals Codex §§9.1–9.2*), `s32` (Act 4 finale, ~33.6m — *Linear Regression Master Codex §9.2*), `s47` (Act 6 climax, ~49.8m — *Regression Pitfalls & Binary Hypothesis Testing Codex §§9.2–9.3*).
> - **4 Interactive 3.0s Question Holds (`holdFrames: 180`, `#FFD43B` arc at `(960, 843)`)**: `s12` (~12.5m), `s23` (~24.0m), `s35` (~37.0m), `s45` (~47.5m).
> - **Color Language (`PALETTE.*` + `PAPER_INK.*`)**: True constant parameter $\theta$ / explanatory input $X$ / null hypothesis $H_0$ in `P.cyan` (`#19B5FE` / `#58C4DD`); Observed data $Y$ / fitted line / confidence brackets / likelihood ratio $L(x)$ in `P.gold` (`#FFD43B`); Valid estimators / MLE peaks / explained variance / acceptance regions / alternative $H_1$ in `P.green` (`#2EC492`); Multi-factor planes / nonlinear feature maps $h(x)$ / Bayesian bridges in `P.violet` (`#B87BFF`); Squared residuals, overfitting oscillations, heteroscedastic fans, collinear instability, false rejections $\alpha$, and pitfalls in `P.coral` (`#E84C5C`).

---

## Act 1 — Classical Parameter Estimation, MLE & Frequentist Confidence Intervals (`s01`–`s08`, L24 `00:00–08:10`, §9.1)

- **`s01_l24_opening_roadmap`** (`body`, `00:00–01:05`):
  - **Living Metaphor**: Across spotless `#000000` space (zero boxes), three glowing mathematical emblems unfurl from left to right along delicate golden threads: (1) a gleaming interval bracket hugging a fixed cyan dot $\theta$ (`Confidence Intervals`), (2) a radiant golden line slicing smoothly through a shimmering cloud of `(SAT, GPA)` data dots (`Linear Regression §9.2`), and (3) two overlapping cyan/emerald bell curves parted by a vertical threshold blade $\xi$ (`Hypothesis Testing §9.3`).
  - **Minimalist Typography**: Crisp single-call `g.tex` accents `[\hat{\Theta}_n^-, \hat{\Theta}_n^+]`, `y \approx \theta_0 + \theta_1 x`, and `L(x) > \xi` with 2-word English anchors.

- **`s02_classical_family_of_models`** (`body`, `01:05–01:43`):
  - **Candidate Model Gallery**: A horizontal slider along the $\theta$-axis sweeps cleanly through a family of candidate PDF curves $f_X(x; \theta)$ (cyan silhouettes gliding smoothly across the $x$-axis).
  - **Constant vs. Random Contrast**: A faint violet Bayesian prior wave over $\theta$ dissolves completely away, leaving $\theta$ pinned as a single solid, immovable cyan diamond (`\theta = \text{const}`) while glowing data probabilities pulse strictly along the $x$-axis (`p_X(x; \theta)` / `f_X(x; \theta)`).

- **`s03_mle_data_likelihood_principle`** (`body`, `01:43–02:26`):
  - **Two-Candidate Likelihood Showdown**: A fixed golden observed data dot $x$ drops vertically through two competing candidate distributions — a coral curve (shifted far away, tiny vertical height at $x$) and an emerald curve (centered near $x$, tall vertical height at $x$).
  - **Likelihood Sweep (`phaseSwap`)**: Scanning continuously across $\theta$ traces the smooth likelihood profile $\theta \mapsto f_X(x; \theta)$ below, dropping a radiant golden plumb line from its summit onto `\hat{\theta}_{\mathrm{ML}} = \arg\max_{\theta} f_X(x; \theta)`.

- **`s04_mle_vs_bayesian_map_contrast`** (`body`, `02:26–03:51`):
  - **Split Mirror Architecture**: Left side displays Bayesian MAP (`\arg\max_{\theta} p_\Theta(\theta)\,p_{X|\Theta}(x|\theta) / p_X(x)`) with a curved violet prior wave $p_\Theta(\theta)$ multiplying the likelihood; right side displays Classical MLE (`\arg\max_{\theta} p_X(x; \theta)`).
  - **Flat-Prior Collapse**: Flattening the violet prior smoothly into a horizontal constant line strikes out both $p_\Theta(\theta)$ and $p_X(x)$ cleanly, revealing identical syntax — while opposite directional arrows (`\Theta \mid x` vs. `x;\,\theta`) illuminate the deep philosophical divide.

- **`s05_sample_mean_wlln_recap`** (`body`, `03:51–05:02`):
  - **Streaming Sample-Mean Convergence**: Fresh i.i.d. data sparks $X_1, X_2, \dots, X_n$ drop from an unknown distribution onto a horizontal axis; a glowing golden running average $M_n = \frac{1}{n}\sum_{i=1}^n X_i$ glides steadily onto the hidden cyan anchor $\theta = \mathbb{E}[X_i]$.
  - **Shrinking Uncertainty Envelope**: Translucent emerald variance bands `\pm \sigma/\sqrt{n}` pinch smoothly inward as $n$ climbs from $10 \to 100 \to 1000$, anchoring WLLN convergence in probability (`M_n \xrightarrow{p} \theta`).

- **`s06_confidence_interval_definition`** (`body`, `05:02–05:55`, **`cinema3d` Stage #1**):
  - **3D Frequentist Coverage Tunnel (`cinema3d.ts`)**: A vertical radiant cyan laser spine stands rigidly fixed at the unknown constant $\theta$ across $20$ stacked experimental planes in 3D space.
  - **Random Capital-Letter Brackets**: Sample by sample, glowing golden brackets `[\hat{\Theta}_n^-, \hat{\Theta}_n^+]` materialize at different shifted positions along each layer: $19$ emerald-highlighted intervals pierce the fixed cyan spine while $1$ coral-tinted outlier misses completely, locking `P(\hat{\Theta}_n^- \le \theta \le \hat{\Theta}_n^+) \ge 1 - \alpha`.

- **`s07_frequentist_95_interpretation`** (`body`, `05:55–07:05`):
  - **Frozen Realization vs. Moving Procedure**: On the left, a single realized interval `[a, b]` locks frozen in chalk white while a coral strike-ring dismisses a jittering ghost $\theta$ trying to jump inside/outside (`\theta` NEVER moves!).
  - **Ensemble Meter**: On the right, $20$ consecutive fresh intervals rain down rapidly across the immovable cyan line $\theta$, ticking a live counter (`19 / 20 = 95%`) to anchor where the randomness actually lives.

- **`s08_clt_ci_known_sigma`** (`body`, `07:05–08:10`):
  - **Standard Normal Quantile Geometry**: Upper stage plots the exact $\mathcal{N}(0, 1)$ standard normal bell with central $95\%$ mass shaded emerald between `-1.96` and `+1.96`, leaving two crisp $2.5\%$ coral tails (`\Phi(1.96) = 0.975`).
  - **Algebraic Unwrapping (`phaseSwap`)**: Starting from `P\!\left(\left|\frac{M_n - \theta}{\sigma/\sqrt{n}}\right| \le z\right) \approx 1 - \alpha`, glowing curved arrows unwrap the absolute value directly into the symmetric confidence bracket `\left[M_n - z\frac{\sigma}{\sqrt{n}},\; M_n + z\frac{\sigma}{\sqrt{n}}\right]` with `drawBrace` half-width `z\,\sigma/\sqrt{n}`.

---

## Act 2 — Unknown Variance, Student's $t$, Polling Intervals & Classical CI Codex (`s09`–`s16`, L24 `08:10–09:49` + §§9.1–9.2)

- **`s09_clt_approximation_unknown_sigma`** (`body`, `08:10–09:05`):
  - **Two Approximation Layers**: Top shows a skewed finite-$n$ sample mean curve morphing into a dashed Gaussian bell (`CLT Approximation`); beneath it, the formula `M_n \pm z\frac{\sigma}{\sqrt{n}}` pulses coral right on the unknown symbol `\sigma`, branching via two clean golden `g.bezier` trajectories into **Route 1 (`Estimate \sigma`)** and **Route 2 (`Upper Bound \sigma`)**.

- **`s10_sample_variance_and_t_dist`** (`body`, `08:30–09:05`, §9.1):
  - **Unbiased Sample Variance & Heavier Tails**: Left writes `S_n^2 = \frac{1}{n-1}\sum_{i=1}^n (X_i - M_n)^2`, showing the `n - 1` degrees-of-freedom adjustment.
  - **Student's $t$ Morph to $\mathcal{N}(0,1)$**: Right overlays a luminous violet Student-$t$ curve (`df = 9`, wider $95\%$ ticks at `\pm 2.26`) atop the cyan standard normal bell (`\pm 1.96`); as $n$ smoothly slides `10 \to 30 \to \infty`, the violet tails tuck smoothly down onto the cyan bell (`2.26 \to 2.05 \to 1.96`).

- **`s11_polling_confidence_intervals`** (`body`, `08:45–09:05`, §9.1):
  - **Bernoulli Variance Arch**: Left plots the smooth concave parabola `\sigma(f) = \sqrt{f(1-f)}` over `f \in [0, 1]`, peaking right at `f = 0.5` with a radiant golden horizontal ceiling at `\sigma \le \frac{1}{2}`.
  - **Newspaper Margin Reveal**: Plugging `\frac{1}{2}` into `M_n \pm \frac{z}{2\sqrt{n}}` animates two iconic sample sizes along a clean horizontal bar: `n = 1{,}000 \implies \pm 3.1\%` and `n = 10{,}000 \implies \pm 0.98\%`.

- **`s12_ci_interpretation_question`** (`question`, `05:55–06:50`, **Question Hold #1 · `holdFrames: 180`**):
  - **Realized Poll Interval Stage (`y \in [110, 690]`)**: Clean horizontal number line displaying one printed newspaper poll interval `[0.51, 0.57]` in glowing gold (`n = 1{,}000`), with an unknown cyan question marker `f` hovering delicately above.
  - **Three Crisp Choices & Spotless Countdown Zone**: Above `y = 740`, crisp `g.tex` asks `P(f \in [0.51, 0.57]) = 0.95 \;?` with three clean choices (`True`, `False — f is constant`, `Only if n > 1000`). **Zone `(880..1040, 770..885)` and bottom corridor `y = 890..1080` remain spotless `#000000`** for the 3.0s `#FFD43B` arc at `(960, 843)`.

- **`s13_ci_interpretation_resolution`** (`body`, `06:15–07:05`):
  - **Sharp Resolution**: `False — f is constant` lights radiant emerald while `True` strikes out cleanly in coral. The fixed cyan marker `f` reveals itself at `0.54` (inside `[0.51, 0.57]`, deterministic `1`), then flips to `0.58` (outside, deterministic `0`) — before zooming out to $100$ repeated random polls showing `95` emerald captures and `5` coral misses!

- **`s14_polling_plug_in_vs_conservative`** (`body`, `08:40–09:05`, §9.1):
  - **Twin Interval Width Comparison**: Two side-by-side confidence bands expand across `M_n = 0.50` (identical width: `\hat{\sigma}_n = 0.50` vs. bound `0.50`) and then glide down to `M_n = 0.10`, where the plug-in emerald bracket (`\hat{\sigma}_n = 0.30`) narrows by `40%` inside the wider golden conservative bracket (`\sigma \le 0.50`).

- **`s15_bridge_from_means_to_relations`** (`body`, `09:05–09:49`):
  - **Dimension-Lift Morph**: The 1D horizontal $x$-axis carrying a single scalar mean $\theta$ gracefully rotates upward to sprout an orthogonal vertical $Y$-axis (`MIT GPA`), populating the 2D `(X, Y)` plane with luminous data dots to announce **Classical Linear Regression (§9.2)**.

- **`s16_ci_estimation_codex_plate`** (`body`, **300gsm Archival Cotton-Paper Plate #1 · §§9.1–9.2**):
  - **Full-Frame Archival Specimen**: Warm 300gsm cotton paper (`g.paper(box, a, seed)`) over `x \in [96, 1824]`, `y \in [64, 856]` styled strictly with `PAPER_INK.*`, `g.booktabsRule`, `g.inkLine`, `g.inkBezier`, and `g.watercolor` — **0 CJK, 0 boxes**.
  - **Two-Column Codex (`§§9.1–9.2 · Classical Estimation & Confidence Intervals`)**:
    - *Left Column*: Classical MLE `\hat{\theta}_{\mathrm{ML}} = \arg\max_\theta f_X(x;\theta)` vs. flat-prior MAP; Sample Mean `M_n` + WLLN; Frequentist Coverage `P(\hat{\Theta}_n^- \le \theta \le \hat{\Theta}_n^+) \ge 1 - \alpha` with tiny fountain-ink coverage bars.
    - *Right Column*: Known-$\sigma$ CLT CI `M_n \pm z\sigma/\sqrt{n}` (`z = 1.96`); Unknown-$\sigma$ Sample Variance `S_n^2` & Student-$t$ (`df = n-1`) watercolor tail inset; Conservative Polling CI `M_n \pm z/(2\sqrt{n})`.

---

## Act 3 — Simple Linear Regression: Least Squares, Gaussian MLE & Estimator Moments (`s17`–`s24`, L24 `09:05–24:45`, §9.2)

- **`s17_sat_gpa_scatter_model`** (`body`, `09:05–10:57`):
  - **Signature MIT Scatter Stage**: Clean Cartesian axes (`X: SAT Score`, `Y: MIT GPA`) illuminate with $28$ luminous cyan student dots `(x_i, y_i)`. Three translucent candidate golden lines `y = \theta_0 + \theta_1 x` sweep smoothly across the scatter, visually confirming no single line hits every point.

- **`s18_least_squares_sse_criterion`** (`body`, `10:57–12:44`):
  - **Living Squared-Residual Geometry**: As a candidate golden line tilts smoothly, vertical coral residual stems `e_i = y_i - \theta_0 - \theta_1 x_i` stretch from each dot to the line — and literal translucent coral **squares** of area `e_i^2` bloom beside each stem! Watch the sum of square areas shrink dynamically as the line snaps into the unique minimum of `\sum_{i=1}^n (y_i - \theta_0 - \theta_1 x_i)^2`.

- **`s19_gaussian_noise_mle_equivalence`** (`body`, `12:44–17:32`, **`cinema3d` Stage #2**):
  - **Vertical Gaussian Noise Curtains + 3D Objective Duality**: First, tiny emerald Gaussian noise bells `\mathcal{N}(0, \sigma^2)` stand perpendicular to the regression line at fixed SAT slices (`600, 800, 1000, 1200, 1400`), showing `Y_i = \theta_0 + \theta_1 x_i + W_i`.
  - **3D Paraboloid & Log-Likelihood Mirror (`cinema3d.ts`)**: Transitions cleanly to the 3D `(\theta_0, \theta_1)` parameter plane showing the emerald Gaussian log-likelihood dome peaking directly above the inverted coral quadratic SSE bowl `\sum(y_i - \theta_0 - \theta_1 x_i)^2`, linked by a vertical golden plumb line proving `MLE \equiv Least Squares`!

- **`s20_normal_equations_closed_form`** (`body`, `17:32–18:45`, §9.2):
  - **Calculus-to-Centroid Derivation (`phaseSwap`)**: Zeroing partial derivatives `\frac{\partial \mathrm{SSE}}{\partial \theta_0} = 0` and `\frac{\partial \mathrm{SSE}}{\partial \theta_1} = 0` unveils the two closed-form formulas cleanly: `\hat{\theta}_0 = \bar{y} - \hat{\theta}_1 \bar{x}` and `\hat{\theta}_1 = \frac{\sum (x_i - \bar{x})(y_i - \bar{y})}{\sum (x_i - \bar{x})^2}`.
  - **Centroid Pivot**: On the scatter plot, a radiant golden star locks at the centroid `(\bar{x}, \bar{y})`, showing the optimal line rotating cleanly around that exact balance point!

- **`s21_probabilistic_interpretation_theta0_theta1`** (`body`, `18:45–24:45`, §9.2):
  - **Expectation & Cov/Var Bridge (`phaseSwap`)**: Top writes `Y = \theta_0 + \theta_1 X + W`, taking expectations to derive `\theta_0 = \mathbb{E}[Y] - \theta_1 \mathbb{E}[X]` and morphing population means cleanly into sample averages `\bar{y} - \hat{\theta}_1 \bar{x}`.
  - **Zero-Mean Multiplication Trick**: Shifting axes onto `(\bar{x}, \bar{y})`, multiplying by `X` gives `XY = \theta_0 X + \theta_1 X^2 + XW`; taking expectations kills `\theta_0 \mathbb{E}[X]` and `\mathbb{E}[XW]`, locking `\theta_1 = \frac{\mathrm{cov}(X,Y)}{\mathrm{var}(X)}` and morphing directly into the sample ratio (canceling `\frac{1}{n}` cleanly in emerald)!

- **`s22_regression_unbiasedness_and_variance`** (`body`, §9.2):
  - **Sampling Distribution Theater**: Repeated noisy realizations `W_1,\dots,W_n \sim \mathcal{N}(0, \sigma^2)` generate a fanning bouquet of $15$ faint golden fitted lines around the true cyan line `y = \theta_0 + \theta_1 x`, visibly centered right on the true slope (`\mathbb{E}[\hat{\Theta}_1] = \theta_1`, `\mathbb{E}[\hat{\Theta}_0] = \theta_0`).
  - **Exact Variance Laws**: Crisp single-call `g.tex` reveals `\hat{\Theta}_1 = \theta_1 + \frac{\sum (x_i-\bar{x}) W_i}{\sum (x_i-\bar{x})^2}`, immediately locking `\mathrm{var}(\hat{\Theta}_1) = \frac{\sigma^2}{\sum (x_i - \bar{x})^2}` and `\mathrm{var}(\hat{\Theta}_0) = \sigma^2\!\left(\frac{1}{n} + \frac{\bar{x}^2}{\sum (x_i - \bar{x})^2}\right)` alongside a smooth general Normal bell `\hat{\Theta}_1 \sim \mathcal{N}(\theta_1, \sigma^2/S_{xx})`.

- **`s23_slope_variance_leverage_question`** (`question`, §9.2, **Question Hold #2 · `holdFrames: 180`**):
  - **Twin Leverage Comparison (`y \in [110, 690]`)**: Upper scatter shows $n$ points tightly clustered around `\bar{x}` with `drawBrace` width `L`; lower scatter shows the exact same $n$ and `\sigma^2` stretched horizontally to `2L` (`2(x_i - \bar{x})`).
  - **Three Crisp Choices & Spotless Countdown Zone**: Above `y = 740`, crisp `g.tex` asks `\mathrm{var}(\hat{\Theta}_1) \text{ changes by } \;?` with options `\div 4`, `\div 2`, `\text{unchanged}`. **Zone `(880..1040, 770..885)` and `y = 890..1080` spotless `#000000`**.

- **`s24_slope_variance_leverage_resolution`** (`body`, §9.2):
  - **Balance-Beam Stability**: `\div 4` illuminates emerald! Substituting `2(x_i - \bar{x})` into `\sum(x_i - \bar{x})^2` pulls out `2^2 = 4` cleanly in the denominator, while animated noisy regression lines on the narrow cluster wobble dramatically and snap rock-steady on the wide `2\times` spread!

---

## Act 4 — Multiple & Nonlinear Regression, Overfitting & Linear Regression Codex (`s25`–`s32`, L24 `24:45–34:40`, §9.2)

- **`s25_multiple_regression_gpa_factors`** (`body`, `24:45–26:45`):
  - **Multi-Factor Signal Streams**: Three glowing cyan/violet/emerald input axes — `SAT (x^{(1)})`, `Family Income (x^{(2)})`, and `Grandmother's Educ. (x^{(3)})` — feed curving `g.bezier` weighted streams (`\theta_1, \theta_2, \theta_3`) into predicted college GPA `y_i \approx \theta_0 + \theta_1 x_i^{(1)} + \theta_2 x_i^{(2)} + \theta_3 x_i^{(3)}`.

- **`s26_multiple_regression_linear_system`** (`body`, `26:45–28:29`, **`cinema3d` Stage #3**):
  - **3D Regression Hyperplane (`cinema3d.ts`)**: A shimmering translucent violet plane `y = \theta_0 + \theta_1 x^{(1)} + \theta_2 x^{(2)}` tilts smoothly through a 3D cloud of student dots `(x_i^{(1)}, x_i^{(2)}, y_i)` until glowing coral vertical residual stems shrink to minimum total squared length!
  - **Matrix Shortcut**: Single-call `g.tex` shows partial derivatives collapsing into a linear system (`\nabla_\theta \mathrm{SSE} = 0 \implies \hat{\theta} = (X^T X)^{-1} X^T y`) solved effortlessly by a computer.

- **`s27_nonlinear_quadratic_feature_map`** (`body`, `28:29–30:23`):
  - **Warping a Curve Into a Straight Line**: Left stage shows curved scatter dots where a straight coral line fails badly while a radiant violet parabola `y = \theta_0 + \theta_1 x^2` hugs the data cleanly.
  - **Feature Lift `x \mapsto h(x) = x^2`**: Smoothly morphing the horizontal axis from `x` to `h(x) = x^2` unbends the parabola into a razor-straight line — proving visually that nonlinear basis regression `y \approx \theta_0 + \theta_1 h_1(x) + \cdots + \theta_m h_m(x)` is STILL **linear in $\theta$**!

- **`s28_feature_choice_freedom_dilemma`** (`body`, `30:23–31:20`):
  - **Competing Basis Curves**: Across a single $10$-point scatter dataset, three translucent basis fits morph sequentially — degree-1 line (cyan), degree-2 parabola (emerald), and degree-5 wave (violet) — visually posing Tsitsiklis's deep modeling question: how much flexibility is too much?

- **`s29_degree10_polynomial_overfitting`** (`body`, `31:20–32:30`):
  - **Tsitsiklis's 10-Point Catastrophe**: Ten clean cyan dots sit near a gentle upward slope. As polynomial degree cranks up `1 \to 2 \to 5 \to 9/10`, a jagged coral curve violently whips sky-high and plunges deep between points just to pierce every dot (`\mathrm{SSE} = 0`)! Dropping $3$ fresh unseen test dots in gold highlights catastrophic prediction errors (`Garbage Fit!`).

- **`s30_parsimony_parameters_vs_data`** (`body`, `32:30–33:10`):
  - **Parameter-vs-Sample Balance**: A sleek geometric balance bar compares free parameter count `p` against sample size `n` alongside twin U-shaped training-error (declining cyan) vs. test-error (U-shaped coral/emerald) curves, spotlighting the sweet spot where `p \ll n`.

- **`s31_regression_uncertainty_preview`** (`body`, `33:10–34:40`):
  - **Confidence Band + Irreducible Noise Floor**: Around the fitted line `\hat{y} = \hat{\theta}_0 + \hat{\theta}_1 x`, a translucent golden confidence corridor widens gracefully away from `(\bar{x}, \bar{y})` (visualizing parameter CIs); overlaid at a fixed `x^*`, an oscillating coral bell of width `\sigma` (`Standard Error`) demonstrates why even exact `(\theta_0, \theta_1)` cannot eliminate fresh noise `W`.

- **`s32_linear_regression_codex_plate`** (`body`, **300gsm Archival Cotton-Paper Plate #2 · §9.2**):
  - **Full-Frame Archival Specimen**: Warm 300gsm cotton paper (`g.paper(box, a, seed)`) over `x \in [96, 1824]`, `y \in [64, 856]`, strictly `PAPER_INK.*` + `g.booktabsRule` + `g.inkLine` + `g.watercolor` — **0 CJK, 0 boxes**.
  - **Two-Column Codex (`§9.2 · Classical Linear Regression`)**:
    - *Left Column*: SSE `\min \sum(y_i-\theta_0-\theta_1 x_i)^2 \iff` Gaussian MLE (`W_i \sim \mathcal{N}(0,\sigma^2)`); Closed-form `\hat{\theta}_0 = \bar{y} - \hat{\theta}_1\bar{x}` & `\hat{\theta}_1 = \frac{\sum(x_i-\bar{x})(y_i-\bar{y})}{\sum(x_i-\bar{x})^2}` (`\approx \mathrm{cov}/\mathrm{var}`); Unbiasedness & Exact Variances `\mathrm{var}(\hat{\Theta}_1) = \sigma^2/S_{xx}`, `\mathrm{var}(\hat{\Theta}_0)`.
    - *Right Column*: Multiple regression `y \approx \theta_0 + \sum \theta_j x^{(j)}` (`\hat{\theta} = (X^T X)^{-1} X^T y`); Nonlinear feature lift `h(x)` (linear in `\theta`); Fountain-ink overfitting thumbnail (`10 pts vs. deg-10`); Parameter CI & Standard Error `\hat{\sigma}`.

---

## Act 5 — Explanatory Power ($R^2$) & Three Classic Regression Pitfalls (`s33`–`s40`, L24 `34:40–43:05`, §9.2)

- **`s33_r_squared_variance_decomposition`** (`body`, `34:40–36:25`):
  - **Marginal vs. Conditional Variance Squeeze**: Left projects all scatter dots horizontally onto the $Y$-axis, forming a broad cyan bell of total variance `\mathrm{var}(Y)`. Sliding a vertical slice onto a known `X = x` compresses the distribution into a tight emerald slice of conditional variance `\mathrm{var}(Y \mid X)`.
  - **Ratio Bar**: Clean `g.tex` locks `R^2 \leftrightarrow 1 - \frac{\mathrm{var}(Y \mid X)}{\mathrm{var}(Y)}`, showing small ratio `\implies` strong predictive power!

- **`s34_r_squared_sixty_percent_gpa`** (`body`, `36:25–37:42`):
  - **60/40 Variance Bar & Signal Split**: A luminous unit-length variance bar splits cleanly into `60\%` radiant emerald (`Explained by X`) and `40\%` coral (`Residual Noise W`), synced directly to Tsitsiklis's exact real-world headline: `"60% of GPA variation explained by family income"`.

- **`s35_heteroscedasticity_question`** (`question`, `37:42–39:25`, **Question Hold #3 · `holdFrames: 180`**):
  - **Fan-Shaped Heteroscedastic Scatter (`y \in [110, 690]`)**: Clean `(X, Y)` scatter where low-$x$ dots hug the true line within razor-thin tolerance (`\sigma_{\text{small}}`), while high-$x$ dots fan out vertically into massive scatter (`\sigma_{\text{large}}`), with glowing coral squares blooming dramatically huge on the right!
  - **Three Crisp Choices & Spotless Countdown Zone**: Above `y = 740`, crisp `g.tex` asks `\text{OLS line is steered mostly by } \;?` with choices (`Tight low-x dots`, `Noisy high-x dots`, `Equal weight`). **Zone `(880..1040, 770..885)` and `y = 890..1080` spotless `#000000`**.

- **`s36_heteroscedasticity_resolution`** (`body`, `38:40–39:30`):
  - **OLS Hijack vs. Weighted Rescue**: `Noisy high-x dots` lights emerald! A dramatic animated tug-of-war shows huge coral squared-error blocks at large $x$ yanking the unweighted OLS line off the true low-$x$ slope — until inverse-variance weights `1/\sigma_i^2` gently shrink the right-hand weights and snap the emerald weighted line right back onto truth!

- **`s37_multicollinearity_two_sats`** (`body`, `39:30–41:10`):
  - **Collinear Twin Axes (`SAT Try 1` vs. `SAT Try 2`)**: Left plots `(x^{(1)}, x^{(2)})` clustered razor-tight along the `45^\circ` diagonal (`\text{SAT}_1 \approx \text{SAT}_2`).
  - **Coefficient Seesaw**: Right displays two floating parameter bars `\hat{\theta}_1` and `\hat{\theta}_2` whose sum stays stable while nudging a single data dot by `1\%` makes `(\hat{\theta}_1, \hat{\theta}_2)` swing wildly from `(0.9, 0.1)` to `(-0.4, 1.4)` — vividly exposing multicollinearity instability!

- **`s38_correlation_not_causation`** (`body`, `41:10–42:22`):
  - **Three Causal Graphs, One Scatter Plot**: Center shows a razor-tight positive linear scatter between `X` and `Y`. Around it glow three distinct directed causal arrows (`X \to Y`, `Y \to X`, and a hidden violet confounder `Z \to X, Z \to Y`), pulsing in turn to prove that one scatter plot cannot distinguish among them!

- **`s39_regression_diagnostic_checklist`** (`body`, `37:42–42:22`):
  - **Five Minimalist Diagnostic Glyphs (Zero Boxes)**: Five clean geometric icons light up in sequence along a golden horizontal rail: (1) flat vs. fan residual strip (`Homoscedasticity`), (2) separated vs. diagonal predictor dots (`No Collinearity`), (3) smooth vs. oscillating fit (`p \ll n`), (4) `R^2` + `\hat{\sigma}` gauge (`Fit & Noise`), and (5) undirected line `X \leftrightarrow Y` (`Association \neq Causation`).

- **`s40_pivot_estimation_to_hypothesis_testing`** (`body`, `42:22–43:05`):
  - **Continuous Dial to Binary Switch**: The continuous real parameter line `\theta \in \mathbb{R}` gracefully contracts and splits into TWO glowing discrete worlds: cyan `H_0` (`Null Hypothesis`) on the left and emerald `H_1` (`Alternative Hypothesis`) on the right, launching Act 6!

---

## Act 6 — Binary Hypothesis Testing, Type I/II Errors & The Likelihood Ratio Test (`s41`–`s48`, L24 `42:22–51:07`, §9.3)

- **`s41_null_vs_alternative_hypotheses`** (`body`, `42:22–43:43`):
  - **Two Competing Bells & Threshold Blade**: On the horizontal $x$-axis stand two overlapping bells: cyan `f_X(x; H_0)` on the left and emerald `f_X(x; H_1)` on the right. A luminous golden vertical threshold `\xi` slices between them, lighting the right ray (`x > \xi \implies \text{Reject } H_0`) and left ray (`x \le \xi \implies \text{Decide } H_0`).

- **`s42_rejection_region_vector_space`** (`body`, `43:43–44:49`):
  - **1D Ray to General Vector Partition**: Expanding the 1D threshold line outward into a 2D observation plane `\mathbf{x} = (x_1, x_2)` divides the entire space along a sleek golden boundary into glowing coral/emerald **Rejection Region `R`** (`\text{Choose } H_1`) and calm cyan complement **`R^c`** (`\text{Choose } H_0`), as incoming sample vectors `\mathbf{X}` land cleanly on either side.

- **`s43_type1_alpha_type2_beta_errors`** (`body`, `44:49–46:15`, **`cinema3d` Stage #4**):
  - **3D Twin Mounds & Error Volumes (`cinema3d.ts`)**: `cinema3d.ts` renders two 3D likelihood domes `f_{\mathbf{X}}(\mathbf{x}; H_0)` (cyan) and `f_{\mathbf{X}}(\mathbf{x}; H_1)` (emerald) over the observation plane, cut by a glowing golden curtain along the boundary of `R`.
  - **Color-Coded Error Tails**: Zooming to the 1D cross-section fills the right tail of `H_0` inside `R` in coral (`\alpha = P(X \in R;\, H_0)`, **Type I · False Rejection**) and the left tail of `H_1` inside `R^c` in violet (`\beta = P(X \notin R;\, H_1)`, **Type II · Missed Detection**).

- **`s44_bayesian_inspiration_lrt_derivation`** (`body`, `46:40–49:56`):
  - **MAP Cancellation to LRT (`phaseSwap`)**: Starting from Bayesian MAP `\frac{P(H_1) f_X(x; H_1)}{f_X(x)} > \frac{P(H_0) f_X(x; H_0)}{f_X(x)}`, clean slashes cancel `f_X(x)` and rearrange terms into `L(x) = \frac{f_X(x; H_1)}{f_X(x; H_0)} > \frac{P(H_0)}{P(H_1)}`.
  - **Classical Detachment**: Fading away the prior ratio `\frac{P(H_0)}{P(H_1)}` and replacing it with an arbitrary classical critical threshold `\xi` locks the **Likelihood Ratio Test**: `L(x) = \frac{f_X(x; H_1)}{f_X(x; H_0)} > \xi`, accompanied by a live ratio needle rising high when data look plausible under `H_1` yet implausible under `H_0`!

- **`s45_alpha_beta_tradeoff_question`** (`question`, `46:00–46:40`, **Question Hold #4 · `holdFrames: 180`**):
  - **Interactive Threshold Shift (`y \in [110, 690]`)**: Clean overlapping `H_0` (cyan) and `H_1` (emerald) bells with coral `\alpha` (right of `\xi`) and violet `\beta` (left of `\xi`). A glowing golden directional arrow shows `\xi` sliding strictly **rightward** (`\xi \to \xi'`), shrinking `\alpha`.
  - **Three Crisp Choices & Spotless Countdown Zone**: Above `y = 740`, crisp `g.tex` asks `\text{As } \xi \text{ moves right } (\alpha \downarrow),\; \beta \;?` with options (`Shrinks too`, `Grows larger`, `Stays unchanged`). **Zone `(880..1040, 770..885)` and `y = 890..1080` spotless `#000000`**.

- **`s46_fixing_alpha_choosing_threshold`** (`body`, `46:15–46:40` & `49:56–51:07`):
  - **Trade-Off Resolution & Classical Calibration**: `Grows larger` glows emerald as sliding `\xi` rightward visibly sweeps extra `H_1` mass into violet `\beta` while carving an `(\alpha, \beta)` trade-off frontier curve below!
  - **Significance-Level Lock**: A golden slider pins Type I error cleanly at `\alpha = 0.05` (`P(L(X) > \xi;\, H_0) = \alpha`), snapping threshold `\xi` into place (and projecting monotonically onto an `x`-threshold), reading out the resulting `\beta` cleanly.

- **`s47_pitfalls_and_lrt_codex_plate`** (`body`, **300gsm Archival Cotton-Paper Plate #3 · §§9.2–9.3**):
  - **Full-Frame Archival Specimen**: Warm 300gsm cotton paper (`g.paper(box, a, seed)`) over `x \in [96, 1824]`, `y \in [64, 856]`, strictly `PAPER_INK.*` + `g.booktabsRule` + `g.inkLine` + `g.watercolor` — **0 CJK, 0 boxes**.
  - **Two-Column Codex (`§§9.2–9.3 · Regression Pitfalls & Binary Hypothesis Testing`)**:
    - *Left Column*: `R^2 \leftrightarrow 1 - \frac{\mathrm{var}(Y|X)}{\mathrm{var}(Y)}` (`60\% / 40\%` watercolor strip); Three Pitfalls Triad (Heteroscedasticity fan, Multicollinearity `\text{SAT}_1 \approx \text{SAT}_2`, Correlation `\neq` Causation).
    - *Right Column*: Rejection Region `R` vs. `R^c`; Type I `\alpha = P(X \in R; H_0)` vs. Type II `\beta = P(X \notin R; H_1)` watercolor overlapping bells; Classical Likelihood Ratio Test `L(x) = \frac{f_X(x; H_1)}{f_X(x; H_0)} > \xi` calibrated by fixing `\alpha`.

- **`s48_l24_grand_constellation`** (`body`, `50:55–51:07`):
  - **Lecture 24 Grand Constellation**: Three radiant orbital arcs link all six acts across pure black space — Frequentist Confidence Intervals (`M_n \pm z\sigma/\sqrt{n}`, `S_n`, Student-$t$, Polling), Linear / Multiple / Nonlinear Regression (`\hat{\theta}_0, \hat{\theta}_1`, Gaussian MLE, Variance & Pitfalls), and Binary Hypothesis Testing (`\alpha, \beta`, `L(x) > \xi`) — sending a luminous golden trajectory forward into **Lecture 25: Neyman–Pearson Lemma & Significance Testing**!
