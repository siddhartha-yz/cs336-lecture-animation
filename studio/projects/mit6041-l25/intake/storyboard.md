# Storyboard · MIT 6.041 / RES.6-012 Lecture 25: Classical Inference III (Hypothesis Testing)

---

> **Primary Source**: Prof. John Tsitsiklis, MIT 6.041 / RES.6-012 Fall 2010 Lecture 25 (`rYefUsYuEp0`, 52:07) & Bertsekas & Tsitsiklis, *Introduction to Probability*, 2nd Edition (2008), Chapter 9 §9.4 (*Binary Hypothesis Testing* & *Significance Testing*).
> **Visual Constitution**: **True 3B1B v4 Gold Standard** · Pure English Canvas (`on_screen_terms: "en"`, 0 Chinese chars) · Zero `g.rect()` Box-Slop (`studio/core/visuals.ts` living geometry + `studio/core/cinema3d.ts` 3D mathematical stages) · Locked 2D Camera (`breatheCam` `ampScale=0, ampY=0`, 60-frame static shimmer = 0) · Bottom Subtitle Clear Zone (`y = 890..1080` spotless) · Frame-Locked Word Beats (`onAt(b, wordFrame, dur)` synced to `word-timings.json`, zero `b.t`).
> **Signature Landmarks**:
> - **4 3D `cinema3d` Mathematical Stages**: `s08` (3D dual likelihood hills & Neyman–Pearson optimal $(\alpha, \beta)$ Pareto frontier curve outperforming all rival partitions), `s14` (3D bivariate standard Normal bell $(X_1, X_2)$ sliced radially by concentric energy rings $X_1^2 + X_2^2 = r^2$ projecting onto the right-skewed $\chi_2^2$ density), `s29` (3D multinomial count simplex $N_1 + N_2 + N_3 = n$ with Pearson $\chi^2$ ellipsoid contour around $(np_1, np_2, np_3)$), `s46` (3D twin crystalline landscape: deductive Probability axiom-prism projecting forward into outcomes vs. inverse Statistical inference cone mapping noisy empirical clouds back to candidate models).
> - **3 Archival 300gsm Cotton-Paper Plates (`>= 12 min` apart)**: `s16` (Act 2 finale, ~17.2m — *Binary Hypothesis Testing, Neyman–Pearson Lemma & Normal LRT Codex §9.4.1*), `s32` (Act 4 finale, ~34.5m — *Composite Significance Testing, CLT Coin Test, Falsification & Pearson Chi-Square Codex §9.4.2*), `s47` (Act 6 climax, ~50.2m — *Continuous Goodness-of-Fit, Statistical Pitfalls & Probability-vs.-Statistics Synthesis Codex §9.4*).
> - **4 Interactive 3.0s Question Holds (`holdFrames: 180`, `#FFD43B` arc at `(960, 843)`)**: `s12` (~12.6m), `s22` (~23.4m), `s39` (~41.5m), `s43` (~45.8m).
> - **Color Language (`PALETTE.*` + `PAPER_INK.*`)**: Null hypothesis $H_0$, acceptance region $R^c$, and theoretical distributions in `P.cyan` (`#19B5FE` / `#58C4DD`); Alternative hypothesis $H_1$, test statistics ($L(X), S, T, D_n$), and critical threshold $\xi$ in `P.gold` (`#FFD43B`); Validated statistics, empirical CDF $\hat{F}_n(x)$, and Neyman–Pearson frontier in `P.green` (`#2EC492`); Composite hypotheses, chi-square / $t$-distributions, and modern statistical frontiers in `P.violet` (`#B87BFF`); Rejection region $R$, Type I ($\alpha$) / Type II ($\beta$) errors, outliers, publication bias, and data-snooping traps in `P.coral` (`#E84C5C`).

---

## Act 1 — Binary Hypothesis Testing, Likelihood Ratios & The Neyman–Pearson Lemma (`s01`–`s08`, L25 `00:00–10:24`, §9.4.1)

- **`s01_l25_opening_hypothesis_tour`** (`body`, `00:00–01:17`):
  - **Living Metaphor**: Pure black `#000000` canvas opens with a luminous grand constellation of hypothesis-testing arches — binary $H_0 / H_1$ twin bells on the left, spinning coin and six-sided die glyphs at center, and continuous empirical CDF steps on the right — united by crisp `g.tex` emblem `H_0 \;\text{vs.}\; H_1` (`§9.4`).
  - **Minimalist Typography**: 2-word tags only (`Binary LRT`, `Fair Coin`, `PMF & PDF`, `Lecture 25 Finale`).

- **`s02_classical_null_vs_alternative`** (`body`, `01:17–02:03`):
  - **Classical World Contrast**: On the left, ghosted Bayesian prior weights `P(H_0), P(H_1)` dissolve cleanly into mist (`No Priors`); on the right, two luminous candidate density waves emerge asymmetrically — calm cyan `H_0` (`Null · Default`) grounded on the baseline and electric gold `H_1` (`Alternative`) poised above it.

- **`s03_partitioning_observation_space`** (`body`, `02:03–03:28`):
  - **Living Observation Space Partition**: A shimmering 2D particle field of observation vectors `X = (X_1, \dots, X_n)` splits smoothly along a luminous dividing curve into cyan Acceptance Region `R^c` (`Accept H_0`) and coral Rejection Region `R` (`Reject H_0`).
  - **Two Design Decisions**: First, the boundary morphs through curved, circular, and linear shapes (`1. Shape`); then a straight dividing blade slides left and right across the field (`2. Placement`).

- **`s04_likelihood_ratio_definition`** (`body`, `03:28–04:51`):
  - **Twin Probability Heights**: At an observed data vector `x`, vertical laser needles measure both the gold height `p_X(x; H_1)` (or `f_X(x; H_1)`) and cyan height `p_X(x; H_0)` (or `f_X(x; H_0)`).
  - **Clean `phaseSwap` Formulas**: Single-call `g.tex` first displays discrete `L(x) = \dfrac{p_X(x; H_1)}{p_X(x; H_0)}` and smoothly swaps to continuous `L(x) = \dfrac{f_X(x; H_1)}{f_X(x; H_0)}` as a live ratio gauge spikes gold whenever `H_1` towers over `H_0`.

- **`s05_scalar_statistic_and_threshold`** (`body`, `04:51–05:45`):
  - **Dimensionality Collapse Funnel**: Curved `g.bezier` streamlines sweep the entire multi-dimensional observation field `X \in \mathbb{R}^n` down onto a single glowing horizontal real line `L(X) \in [0, \infty)`.
  - **Scalar Critical Value**: One crisp gold vertical pin `\xi` drops onto the line, splitting it cleanly into cyan `L(X) \le \xi` (`Accept H_0`) and coral `L(X) > \xi` (`Reject H_0`).

- **`s06_false_rejection_alpha_error`** (`body`, `05:45–07:45`):
  - **Two Distributions of `L(X)`**: Cyan null curve `f_{L|H_0}` sits on the left; gold alternative curve `f_{L|H_1}` sits shifted right.
  - **Locking `\alpha = 0.05`**: Pinning threshold `\xi` shades the right tail of `f_{L|H_0}` in coral (`\alpha = \mathbb{P}(L(X) > \xi \mid H_0)`). Sliding `\xi` until a live area meter locks at exactly `5\%` highlights why extreme right-tail readings strongly contradict `H_0`.

- **`s07_false_acceptance_beta_tradeoff`** (`body`, `07:45–09:13`):
  - **Synchronized Twin Stage**: Upper panel slides `\xi` back and forth across overlapping cyan `H_0` and gold `H_1` curves, dynamically shading coral Type I tail `\alpha` (right of `\xi` under `H_0`) and violet Type II tail `\beta = \mathbb{P}(L(X) \le \xi \mid H_1)` (left of `\xi` under `H_1`).
  - **Live Trade-Off Curve**: Lower right panel traces the glowing emerald curve from `(1, 0)` down-left toward `(0, 1)` in the `(\alpha, \beta)`-plane, pausing at `\alpha = 0.05` with a gold drop-line reading off the corresponding `\beta`.

- **`s08_neyman_pearson_optimality`** (`body`, `09:13–10:24`, **`cinema3d` Stage #1**):
  - **3D Likelihood Landscape & Optimal Frontier**: `cinema3d.ts` projects two 3D Gaussian/likelihood hills over `(x_1, x_2)` whose iso-ratio contour `L(x_1, x_2) = \xi` carves the optimal rejection region; beside it, dozens of rival non-LRT test partitions scatter as coral dots strictly **above** the glowing emerald Neyman–Pearson boundary in the `(\alpha, \beta)`-plane (`\min \beta \text{ at fixed } \alpha`).

---

## Act 2 — Normal Likelihood Ratio Tests: Mean Shift ($z$-Test / $t$-Test) & Variance Shift ($\chi^2$-Test) (`s09`–`s16`, L25 `10:24–18:48`, §9.4.1)

- **`s09_normal_means_lrt_setup`** (`body`, `10:24–11:41`):
  - **Shifted Normal Twins**: Cyan bell `H_0: N(0, \sigma^2)` centered at `0` and gold bell `H_1: N(1, \sigma^2)` centered at `1`, with i.i.d. data dots `X_1, \dots, X_n` pulsing along the axis.
  - **Product-to-Sum Collapse (`phaseSwap`)**: Single-call `g.tex` multiplies `n` densities into `L(x) = \exp\!\left(\dfrac{1}{\sigma^2}\sum_{i=1}^n x_i - \dfrac{n}{2\sigma^2}\right)`.

- **`s10_log_monotonicity_sum_statistic`** (`body`, `11:41–12:56`):
  - **Monotonic Log-Unwrapping**: A smooth glowing `y = \ln u` curve maps the exponential inequality `L(X) > \xi` step-by-step via `phaseSwap` straight into `\sum_{i=1}^n X_i > \xi'` (and equivalently `\bar{X}_n > \gamma`).
  - **Statistic Funnel**: Individual readings `X_1, \dots, X_n` converge along golden arcs into one scalar dot `S = \sum_{i=1}^n X_i` on a clean 1D threshold axis.

- **`s11_normal_table_ztest_and_ttest`** (`body`, `12:56–14:10`):
  - **Normal Table Calibration (`z`-Test)**: Under `H_0`, `S \sim N(0, n\sigma^2)` rescales smoothly by `\sqrt{n}\sigma` onto the standard Normal bell `Z \sim N(0, 1)`. Shading the `5\%` right tail locks `z_{0.05} \approx 1.645` and `\xi' = 1.645\sqrt{n}\sigma`.
  - **Unknown Variance Bridge (`t`-Test, §9.4)**: Replacing known `\sigma` with sample standard deviation `\hat{S}_n` smoothly widens the bell's wings into a violet Student `t_{n-1}` curve with heavier tails for small `n` that tightens back onto `N(0, 1)` as `n` grows.

- **`s12_normal_variances_lrt_question`** (`question`, `14:10–15:20`, **Question Hold #1 · `holdFrames: 180`**):
  - **Twin Zero-Mean Bells (`y \in [110, 690]`)**: Narrow cyan bell `H_0: N(0, \sigma_0^2)` nested inside wide gold bell `H_1: N(0, \sigma_1^2)` (`\sigma_1^2 > \sigma_0^2`), with sample dots landing symmetrically far left AND far right.
  - **Three Clean Options & Spotless Countdown Zone**: Above `y = 740`, crisp `g.tex` asks `\text{Optimal LRT Statistic} = \; ?` with three floating options: `A: \sum_{i=1}^n X_i`, `B: \sum_{i=1}^n X_i^2`, `C: \max_i X_i`. **Zone `(880..1040, 770..885)` and `y = 890..1080` stay 100% black `#000000`** for the 3.0s `#FFD43B` arc at `(960, 843)`.

- **`s13_sum_of_squares_lrt_derivation`** (`body`, `14:35–16:13`):
  - **Question Resolution & Exact Derivation**: Option B (`\sum X_i^2`) lights gold while A and C dim away.
  - **Log-Ratio Collapse (`phaseSwap`)**: `L(x) = \left(\dfrac{\sigma_0}{\sigma_1}\right)^n \exp\!\left(\dfrac{1}{2}\left(\dfrac{1}{\sigma_0^2} - \dfrac{1}{\sigma_1^2}\right)\sum_{i=1}^n x_i^2\right) > \xi \iff \sum_{i=1}^n X_i^2 > \xi'`. Right stage draws the non-negative right-skewed null density on `[0, \infty)` with coral `5\%` tail above `\xi'`.

- **`s14_derived_dist_convolution_chisquare`** (`body`, `16:13–18:11`, **`cinema3d` Stage #2**):
  - **3D Radial Energy Slices & Convolution Chain**: `cinema3d.ts` displays the 3D circular bivariate Normal dome `(X_1, X_2)` sliced by glowing concentric rings `X_1^2 + X_2^2 = r^2`, projecting radially outward onto the right-skewed violet `\chi_n^2` curve!
  - **L10/L11 Callback Ribbon**: Three clean nodes `X_i \sim N(0, \sigma_0^2) \;\to\; X_i^2 \text{ (Derived)} \;\to\; \sum (X_i/\sigma_0)^2 \sim \chi_n^2 \text{ (Convolution)}` lock onto the tabulated 95th percentile `\xi'`.

- **`s15_universal_three_step_lrt_moral`** (`body`, `18:11–18:48`):
  - **The Three-Step Archway**: Three luminous geometric rings linked by golden `g.bezier` flow ribbons (zero boxes): `1. LRT Structure` (reveals statistic), `2. Derived Null PDF` (distribution under `H_0`), `3. \alpha-Tail Threshold` (locks `\xi'`).

- **`s16_binary_lrt_neyman_pearson_plate`** (`body`, **Archival 300gsm Cotton-Paper Plate #1 · §9.4.1**):
  - **Full-Frame Archival Specimen**: Warm 300gsm cotton paper via `g.paper(box, a, seed)` spanning `x \in [96, 1824]`, `y \in [64, 856]` (bottom subtitle zone spotless), exclusively using `PAPER_INK.*`, `g.booktabsRule(...)`, `g.inkLine(...)`, `g.inkBezier(...)`, and `g.watercolor(...)` — **0 CJK characters, 0 boxes**.
  - **Two-Column Codex (`§9.4.1 · Binary Hypothesis Testing & Normal LRTs`)**:
    - *Left Column*: Partition `R / R^c`, Likelihood Ratio `L(x) = f_X(x; H_1)/f_X(x; H_0)`, Type I `\alpha` vs. Type II `\beta`, and Neyman–Pearson Lemma (`\alpha`–`\beta` ink trade-off curve).
    - *Right Column*: Normal Mean Shift (`\sum X_i > \xi'`, `z`-test & `t`-test) vs. Normal Variance Shift (`\sum X_i^2 > \xi'`, `\chi_n^2` derived distribution & convolution), plus the 3-step LRT recipe.

---

## Act 3 — Composite Significance Testing, The 1,000-Flip Coin Test, p-Values & Popperian Falsification (`s17`–`s24`, L25 `18:48–28:38`, §9.4.2)

- **`s17_composite_alternative_fair_coin`** (`body`, `18:48–20:08`):
  - **Single Point vs. Continuum**: Along the bias axis `p \in [0, 1]`, cyan pin `H_0: p = 1/2` gleams cleanly at center while violet alternative bells fan out continuously across `p = 0.48, 0.51, 0.60, \dots` (`H_1: p \ne 1/2`, composite family — no single binary `L(x)`!).

- **`s18_thousand_flips_472_heads`** (`body`, `20:08–21:24`):
  - **1,000-Flip Bit Mosaic to Scalar Count**: A shimmering `drawBitMosaic` stream of `H/T` coin tosses (`n = 1{,}000`) collapses via golden streamlines into one glowing counter `S = 472` beside the cyan center mark `n/2 = 500`, exposing gap `|472 - 500| = 28`.

- **`s19_two_sided_outlier_region_alpha`** (`body`, `21:24–23:25`):
  - **Two-Sided Rejection Geometry**: A symmetric cyan bell centered at `500` splits symmetrically at `500 - \xi` and `500 + \xi`: bright cyan interior `95\%` acceptance zone `|S - 500| \le \xi` flanked by twin coral `2.5\%` outlier tails (`\alpha = 5\%` total).

- **`s20_clt_threshold_31_vs_28`** (`body`, `23:25–25:20`):
  - **Exact CLT Calibration**: Standard deviation brace `drawBrace` marks `\sigma_S = \sqrt{250} \approx 15.81`; multiplying by `z_{0.025} = 1.96` locks the twin golden fences at `500 \pm 31` (`469` and `531`).
  - **Landing Inside**: The observed emerald dot `S = 472` (`|472 - 500| = 28 < 31`) drops clearly inside the `[469, 531]` acceptance span — pulsing calm cyan (`Do Not Reject H_0`).

- **`s21_pvalue_continuous_surprise_measure`** (`body`, §9.4.2):
  - **Shading the p-Value Tails**: On the standardized `N(0, 1)` bell, gold markers drop at `\pm z_{\text{obs}} = \pm 1.77` (`28 / 15.81`), illuminating twin violet tails totaling `p\text{-value} = 2(1 - \Phi(1.77)) \approx 0.077` (`7.7\%`).
  - **Threshold Comparison**: Sweeping a live `\alpha` slider shows `0.077 > 0.05` (not rejected at `5\%`) yet `0.077 < 0.10` (would reject at `10\%`) — visually defining the p-value as the smallest `\alpha` that rejects `H_0`.

- **`s22_not_rejected_interpretation_question`** (`question`, `25:20–27:16`, **Question Hold #2 · `holdFrames: 180`**):
  - **Coin Evidence Snapshot (`y \in [110, 690]`)**: Clean view of `[469, 531]` containing `S = 472` (`p\text{-value} = 7.7\% > 5\%`).
  - **Three Clean Options & Spotless Countdown Zone**: Above `y = 740`, crisp cue `S = 472 \in [469, 531] \implies` with three concise options: `A: Proved p = 0.5 at 95%`, `B: Compatible — not falsified`, `C: Rules out p = 0.50001`. **Zone `(880..1040, 770..885)` and `y = 890..1080` stay 100% black `#000000`** for the 3.0s `#FFD43B` arc at `(960, 843)`.

- **`s23_why_not_rejected_not_proved`** (`body`, `25:20–27:16`):
  - **Three Invisible Alternatives**: Option B illuminates emerald! Then three subtle ghost bells overlap almost indistinguishably atop `p = 0.5`: (1) micro-bias `p = 0.50001` (shifted only `0.01` heads in `1{,}000` flips!), (2) lucky sample from a slightly biased coin, and (3) wavy correlated flips violating independence.

- **`s24_science_falsification_speed_of_light`** (`body`, `27:16–28:38`):
  - **Asymmetric Scientific Beam**: A crisp golden light ray `c = \text{const}` glides smoothly past dozens of emerald agreeing experiments (`Theory Survives — Never Proved`), until a single sharp coral contradictory pulse shatters the beam (`Falsified -> Seek New Theory`), dramatizing Popperian asymmetry.

---

## Act 4 — Testing Discrete PMFs: Fair Die & Pearson's Chi-Square Goodness-of-Fit (`s25`–`s32`, L25 `28:38–36:33`, §9.4.2)

- **`s25_fair_die_hypothesis_setup`** (`body`, `28:38–29:55`):
  - **Six-Face Discrete Spectrum**: Six crisp die-face dots (`1` through `6`) align along the horizontal axis with equal cyan prior pillars `p_i = 1/6`; animated independent rolls rain down into six live frequency bars `N_1, \dots, N_6` (`\sum N_i = n`).

- **`s26_expected_counts_vs_observed_counts`** (`body`, `29:55–30:55`):
  - **Expected Horizon vs. Observed Bars**: A glowing dashed cyan horizontal line marks expected height `n p_i = n / 6` across all six faces. Signed vertical coral discrepancy whiskers `N_i - n p_i` stretch above and below the line — morphing smoothly from mild random ripples (`Alive`) to dramatic skew (`Reject H_0`).

- **`s27_pearson_chisquare_statistic_T`** (`body`, `30:55–31:59`):
  - **Assembling Pearson's `T`**: Each whisker `(N_i - n p_i)` squares into a glowing area patch, divides cleanly by `n p_i`, and streams along golden arcs into the single-call `g.tex` master statistic:
    `T = \sum_{i=1}^{m} \dfrac{(N_i - n p_i)^2}{n p_i}`.

- **`s28_art_of_choosing_rejection_shape`** (`body`, `31:59–33:16`):
  - **From 6D Counts to 1D `T`-Axis**: A glowing funnel collapses `(N_1, \dots, N_6)` onto the non-negative real line `T \ge 0`; a gold threshold `\xi` partitions cyan `T \le \xi` from coral `T > \xi` (`\mathbb{P}(T > \xi \mid H_0) = 0.05`).

- **`s29_binomial_to_normal_to_chisquare_null`** (`body`, `33:16–35:20`, **`cinema3d` Stage #3**):
  - **3D Multinomial Simplex & `\chi^2_{m-1}` Projection**: `cinema3d.ts` renders the 3D simplex plane `N_1 + N_2 + N_3 = n` (losing 1 degree of freedom!), with concentric Pearson `\chi^2` ellipses around `(n p_1, n p_2, n p_3)` projecting onto the right-skewed violet `\chi^2_{m-1}` curve (`\chi^2_5` for a 6-sided die) with its tabulated 95th percentile `\xi`.

- **`s30_general_pmf_verification_frame`** (`body`, `35:20–36:33`):
  - **Arbitrary Discrete PMFs**: The flat uniform `1/6` die skyline morphs smoothly into an uneven asymmetric discrete PMF `(p_1, p_2, \dots, p_m)` (e.g. Geometric / Poisson-like bars), demonstrating that Pearson's `T` seamlessly answers **"Is my PMF correct?"** for any discrete distribution!

- **`s31_expected_denominator_weighting_intuition`** (`body`, `31:15–35:30`, §9.4.2):
  - **Side-by-Side Bin Surprise Contrast**: Left bin expects `n p_1 = 500` and observes `510` (`+10` error $\implies 10^2/500 = 0.20$, tiny ripple); right bin expects `n p_2 = 20` and observes `30` (same `+10` error $\implies 10^2/20 = 5.00$, massive `25\times` shock!). Dividing by `n p_i` normalizes variance across rare and common outcomes.

- **`s32_significance_and_chisquare_plate`** (`body`, **Archival 300gsm Cotton-Paper Plate #2 · §9.4.2**):
  - **Full-Frame Archival Specimen**: Warm 300gsm cotton paper (`g.paper`, `PAPER_INK.*`, `g.booktabsRule`, `g.inkLine`, `g.watercolor`, **0 CJK, 0 boxes**, bottom subtitle zone spotless).
  - **Two-Column Codex (`§9.4.2 · Composite Significance Testing & Pearson Chi-Square`)**:
    - *Left Column*: 1,000-Flip Coin Test (`S = 472`, `\sigma_S = \sqrt{250}`, `\xi \approx 31`, `p\text{-value} \approx 7.7\%`), Two-Sided Outlier Region, and Popperian Falsification (`Not Rejected \ne Proved`).
    - *Right Column*: Fair Die & General PMF Test `T = \sum_{i=1}^m (N_i - n p_i)^2 / (n p_i) \approx \chi^2_{m-1}` (with ink sketch of observed vs. expected bars and right-skewed `\chi^2_5` 95th-percentile tail).

---

## Act 5 — Testing Continuous PDFs: Quiz Histograms vs. The Kolmogorov–Smirnov Test (`s33`–`s40`, L25 `36:33–44:57`, §9.4.2)

- **`s33_continuous_pdf_testing_challenge`** (`body`, `36:33–37:13`):
  - **Raw Continuous Data Cloud**: Dozens of glowing gold sample points `X_1, \dots, X_n` rain onto the real line beneath a smooth translucent cyan standard Normal bell `f(x)`, posing the continuous goodness-of-fit question: **"Is my PDF correct?"**

- **`s34_discretizing_into_quiz_histograms`** (`body`, `37:13–38:55`):
  - **Quiz Histogram Discretization**: Vertical partition ticks drop across the real line, sweeping the gold data dots upward into clean `drawHistogram` bars ("MIT 6.041 quiz histograms!"). Under the cyan Normal curve, shaded bin areas compute `p_i = \int_{\text{bin } i} f(x)\,dx`, linking observed bar heights `N_i` to expected heights `n p_i` via Pearson's `\chi^2` sum.

- **`s35_bin_width_dilemma`** (`body`, `38:55–39:56`):
  - **Live Bin-Width Slider Drama**: Watching the EXACT SAME data points split three ways: (1) ultra-narrow bins shatter into spiky coral dust of zeros and ones; (2) ultra-wide bins collapse into two featureless blocks hiding a bimodal dip! Prompting the bin-free quest.

- **`s36_pivot_from_pdf_to_empirical_cdf`** (`body`, `39:56–41:26`):
  - **Smooth Theoretical CDF vs. Empirical Staircase**: The cyan Normal bell integrates seamlessly into the smooth S-shaped CDF `\Phi(x)` rising from `0` to `1`. Directly atop it, each sorted data point `X_{(k)}` triggers a crisp emerald upward jump of `1/n`, building the exact bin-free **empirical CDF** `\hat{F}_n(x) = \frac{1}{n}\sum_{i=1}^n \mathbf{1}_{\{X_i \le x\}}`.

- **`s37_lln_empirical_cdf_convergence`** (`body`, `41:26–42:35`):
  - **Pointwise LLN Probes (`x = 0, 1, 2`)**: Vertical gold lasers drop at `x = 0` (`\Phi(0) = 0.50`), `x = 1` (`\Phi(1) \approx 0.84`), and `x = 2` (`\Phi(2) \approx 0.977`). As `n` grows from `20 \to 100 \to 500`, the emerald empirical staircase snaps tightly onto the smooth cyan curve `\Phi(x)` everywhere!

- **`s38_ks_supremum_distance_threshold`** (`body`, `42:35–44:15`):
  - **Sweeping for the Maximum Vertical Gap**: A glowing vertical coral caliper glides left-to-right across all `x \in \mathbb{R}`, locking onto the widest vertical separation `D_n = \sup_{x \in \mathbb{R}} |\hat{F}_n(x) - F(x)|`.
  - **Universal `1.36 / \sqrt{n}` Band**: Translucent cyan Kolmogorov–Smirnov confidence bands `F(x) \pm 1.36/\sqrt{n}` unfurl cleanly around `F(x)` — any excursion of `\hat{F}_n(x)` outside the band triggers rejection at `\alpha = 5\%`!

- **`s39_ks_sample_size_scaling_question`** (`question`, `43:36–44:15`, **Question Hold #3 · `holdFrames: 180`**):
  - **Shrinking K-S Band Visual (`y \in [110, 690]`)**: Clean view of `\xi_{0.05} = 1.36 / \sqrt{n}` showing `n = 100 \implies \xi = 0.136`, with a glowing prompt morphing to `n = 400`.
  - **Three Clean Options & Spotless Countdown Zone**: Above `y = 740`, crisp `g.tex` asks `n: 100 \to 400 \implies \xi_{0.05} = \; ?` with options `A: 0.068`, `B: 0.034`, `C: 0.136`. **Zone `(880..1040, 770..885)` and `y = 890..1080` stay 100% black `#000000`** for the 3.0s `#FFD43B` arc at `(960, 843)`.

- **`s40_high_water_mark_classical_stats`** (`body`, `44:15–44:57`):
  - **Resolution & Classical Arc Synthesis**: Option A (`0.068 = 1.36 / 20`) glows emerald as the K-S tube tightens smoothly to half width! Then a gentle timeline ribbon traces our progression from exact LRTs (`Act 1–2`) to coin deviations (`Act 3`), Pearson `\chi^2` (`Act 4`), and K-S sup-norm (`Act 5`).

---

## Act 6 — Modern Frontiers, Publication Bias, P-Hacking & MIT 6.041 Grand Finale (`s41`–`s48`, L25 `44:57–52:07`)

- **`s41_four_modern_frontiers_of_statistics`** (`body`, `44:57–48:03`):
  - **Four Living Visual Vignettes (No Boxes)**: Four glowing geometric constellations unfold across the black canvas:
    1. *Density Estimation*: histogram bars dissolving into a smooth emerald kernel density wave.
    2. *Real-Time Signal Processing*: streaming golden waveform updating an online tracker dot live.
    3. *Model Selection*: twin violet regression curves comparing linear `aX + b` vs. quadratic `aX^2 + bX + c`.
    4. *High-Dimensional Data*: dense 3D glowing point cloud compressing along sparse principal rays.

- **`s42_ioannidis_and_publication_bias`** (`body`, `48:03–49:55`):
  - **The File-Drawer Filter**: Twenty independent null clinical trials (`H_0: \text{No Effect}`) run simultaneously across the stage: `19` dim cyan dots (`p > 0.05`) fade downward into a shadowed "Unpublished" abyss, while `1` lucky coral fluke (`5\%` false rejection!) shoots upward into a bright golden "Published" spotlight — visually exposing Ioannidis's warning (*"Why Most Published Research Findings Are False"*).

- **`s43_multiple_testing_explosion_question`** (`question`, `49:55–50:45`, **Question Hold #4 · `holdFrames: 180`**):
  - **Twenty Independent Null Trials (`y \in [110, 690]`)**: Clean row of `20` identical cyan bells, each with its `5\%` coral right tail highlighted (`H_0` true for all `20`!).
  - **Three Clean Options & Spotless Countdown Zone**: Above `y = 740`, crisp `g.tex` asks `\mathbb{P}(\ge 1 \text{ false positive in } 20 \text{ tests}) = \; ?` with options `A: 5\%`, `B: 1 - 0.95^{20} \approx 64\%`, `C: 0\%`. **Zone `(880..1040, 770..885)` and `y = 890..1080` stay 100% black `#000000`** for the 3.0s `#FFD43B` arc at `(960, 843)`.

- **`s44_thousand_tests_false_discovery`** (`body`, `49:55–50:45`):
  - **From `20` to `1{,}000` Tests**: Option B (`64\%`) lights coral! Then the `20`-trial grid expands smoothly into a vast `40 \times 25 = 1{,}000` mosaic of null trials: roughly `50` coral sparks flare brightly across the dark grid (`1 - 0.95^{1000} \approx 100\%`), visualizing why selective reporting across `1{,}000` tests shatters the `5\%` error guarantee.

- **`s45_hypothesis_first_data_second_rule`** (`body`, `50:45–51:35`):
  - **Order of Arrows Matters**: Top row draws the valid emerald pipeline: `1. Hypothesis H_0` `\to` `2. Collect Data` `\to` `3. Test (\alpha = 5\%)`. Bottom row draws the broken coral loop: `1. Scan 100 Data Features` `\to` circle a random spike `\to` `2. Invent H_0 Around Spike` `\to` `3. Fake p < 0.05` (with a crisp diagonal strike-through!).

- **`s46_probability_solid_vs_statistics_art`** (`body`, `51:35–52:07`, **`cinema3d` Stage #4**):
  - **Twin 3D Worlds — Deductive Prism vs. Inverse Cone**: `cinema3d.ts` splits the stage cleanly: left side gleams as a crystalline cyan geometric prism (`Axioms \to Unique Answer`, solid deductive Probability); right side swirls as a luminous gold-and-violet inverse cone mapping noisy empirical scatter clouds backward onto competing models (`Data \to Models`, the art and craft of Statistics).

- **`s47_goodness_of_fit_pitfalls_plate`** (`body`, **Archival 300gsm Cotton-Paper Plate #3 · §9.4 & Epilogue**):
  - **Full-Frame Archival Specimen**: Warm 300gsm cotton paper (`g.paper`, `PAPER_INK.*`, `g.booktabsRule`, `g.inkLine`, `g.inkBezier`, `g.watercolor`, **0 CJK, 0 boxes**, bottom subtitle zone spotless).
  - **Two-Column Codex (`§9.4 · Continuous Goodness-of-Fit & Statistical Hygiene`)**:
    - *Left Column*: Histogram bin-width dilemma vs. Bin-Free Kolmogorov–Smirnov `D_n = \sup_x |\hat{F}_n(x) - F(x)|` with universal `5\%` threshold `1.36/\sqrt{n}` (fountain-ink sketch of `\Phi(x)` vs. `\hat{F}_n(x)` staircase and caliper gap).
    - *Right Column*: The Three Replication Traps (Publication Bias, Multiple Testing `1 - (1-\alpha)^m`, Data Snooping: *Hypothesis First $\to$ Data Second*) & Tsitsiklis's Probability-vs.-Statistics Epilogue.

- **`s48_mit6041_grand_course_finale`** (`body`, `51:45–52:07`):
  - **The 25-Lecture MIT 6.041 Grand Constellation**: A serene, sweeping orbital constellation traces the entire semester's arc across the pure black canvas — `Axioms & Bayes` (L01–L04) `\to` `Discrete & Continuous RVs` (L05–L09) `\to` `Derived & Convolutions` (L10–L12) `\to` `Transforms & Markov Chains` (L13–L18) `\to` `LLN & CLT` (L19–L20) `\to` `Bayesian & Classical Inference` (L21–L25) — glowing softly together as `MIT 6.041 · RES.6-012` fades peacefully into starlight.
