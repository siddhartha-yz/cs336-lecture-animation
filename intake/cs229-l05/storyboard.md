# Storyboard · Stanford CS229 L05 (Generative Learning Algorithms: GDA & Naive Bayes · True 3B1B v4)

> **Edition & Audio Spec**: 6 Acts · 60 Scenes · 60 fps · **Master Edition** (`format: "master"`, target `44 min`, bounds `[38.0, 50.0]`, ~6,681 English words → `~43–45 min`) · Native English `gemini:Orus` (Vertex `gemini-3.8-flash-tts`, `audio_language: "en"`) + decoupled external subtitles (`subtitle_mode: "external"`, EN + ZH `.srt`/`.vtt` built post-hoc from Cloud STT; `--no-subtitles` clean master). 100% grounded verbatim in Stanford CS229 Autumn 2018 Lecture 5 (`01:18:52`, `nt63k3bfXS0`) & Tengyu Ma / Andrew Ng `main_notes.pdf` Ch. 4 (pp. 35–48).
>
> **True 3B1B v4 Visual Charter (Zero Chinese On-Screen · `on_screen_terms: "en"`)**:
> - **4× Hinting-Free Text Engine & 0-Jitter Locked 2D Camera**: All 2D typography and `g.tex` formulas render on a crisp, 4× oversampled hinting-free text engine locked to a zero-jitter 2D coordinate plane; smooth perspective camera motion lives exclusively inside the dedicated 3D mathematical stages (`src/cinema3d.ts`).
> - **ZERO Chinese Characters Anywhere on the 1920×1080 Canvas (`on_screen_terms: "en"`)**: Chinese appears **ONLY** in external subtitles! Not a single CJK character may ever be drawn on screen, on paper cards, or inside diagram annotations.
> - **Strict Anti-Slide Hard Bans**: **ZERO** top slide headers, **ZERO** bottom 3-column summary banners, **ZERO** prose sentences on canvas, **ZERO** `ACT`/`FIG`/`Stage`/`Step` pills, **ZERO** top banners, **ZERO** `g.glass()` frosted cards, **ZERO** gray placeholder boxes, and **ZERO** meta/act signposts ("Act N", "Next:", etc.).
> - **Pure Living Geometry + Sparse English Labels**: Every frame consists strictly of huge living mathematical geometry (`cinema3d.ts` & Canvas 2D), clean unified `g.tex` math with `\textcolor{...}` color-linking, and **ultra-sparse 1–3 word English labels** (`55%–70%` breathing negative space on pure `#000000` velvet black).
> - **300gsm Archival Cotton-Paper + Watercolor/Ink Cards**: Exactly 3 warm archival cotton-paper spreads (`#F2F1EC`, 300gsm paper texture + watercolor/ink accents, `1px #C8C6BE` hairline, `y ≤ 860`, spaced 22 scenes ≈ 16 min and 25 scenes ≈ 18 min apart) strictly on scenes **`#05`**, **`#27`**, and **`#52`**, signed cleanly at bottom-right (`Ma & Ng, CS229 Notes ...`).
> - **Semantic Palette (`palette.ts` 16+1 Locked)**: Cyan `P.cyan` (positive class $y=1$: malignant / elephant / spam, $\mu_1$, features $x$), Coral `P.coral` (negative class $y=0$: benign / dog / non-spam, $\mu_0$, `0/0` collapse & misspecification), Gold `P.gold` (prior $\phi$, covariance $\Sigma$, linear/quadratic decision boundaries, `3.0s` question countdown arc), Green `P.green` (posterior $p(y=1\mid x)$, exact Logistic Sigmoid cliff, Laplace smoothing floor & robustness), Purple `P.purple` (marginal $p(x)$, joint likelihood, exponential family funnel, vocabulary size $|V|$).
> - **Four Flagship 3D Mathematical Stages (`src/cinema3d.ts`)**: (1) `#13`–`#19` 3D multivariate Gaussian bell ($\Sigma = I \to 0.6I \to 2I$ volume conservation, positive/negative off-diagonals, eigenvector principal axes, $\mu$ translation); (2) `#21`, `#28`–`#35` twin congruent 3D Gaussians intersecting along a straight $p=0.5$ seam and lifting into an exact green 3D Logistic Sigmoid cliff (contrasted with separate $\Sigma_0 \neq \Sigma_1$ quadratic curves); (3) `#36`–`#39` one-way exponential-family funnel & sample-efficiency vs. robustness curves; (4) `#50`–`#54` high-dimensional `0/0` product collapse & Laplace smoothing floor lift.
> - **Formula Hygiene & Safe Margins**: Merge every continuous equation into one `g.tex()` call with `\textcolor{...}` (never set a non-zero static `write:` floor; strictly phase-separate in-place formula swaps). Keep all geometry and labels inside `x ∈ [40, 1880]`, `y ≤ 890` (`y = 890..1080` strictly reserved for external subtitles). Exactly 3 question cues (`#16`, `#34`, `#50`) hold `180f / 3.0s` after narration with `#FFD43B` countdown arc at `(960, 843)` (visuals stop at `y ≤ 775`).

---

## Part 1 · Discriminative vs. Generative & Bayes' Rule (Scenes 01–10)

> Transcript `[00:00:03–00:09:30]`, `[00:24:07–00:25:32]`, `[00:34:34–00:36:35]` · `main_notes.txt` Ch. 4 pp. 35–36. Scene `#05` is Archival Cotton-Paper Card #1 (`Ma & Ng, CS229 Notes Ch. 4, pp. 35–36`). No question cues.

1. **`l05_01_generative_opening`** (`prose`)
   - **Visual Stage**: Pure velvet black canvas split by a thin glowing gold meridian. Left softly reveals discriminative silhouettes (linear separator, sigmoid curve); right reveals generative geometry (twin 3D Gaussian contours and binary vocabulary vector). Two `g.bezier` light threads branch symmetrically from center.
   - **Sparse English Labels (Zero CJK)**: `Discriminative` | `Generative` | `GDA & Naive Bayes`

2. **`l05_02_discriminative_boundary_search`** (`prose`)
   - **Visual Stage**: Large 2D feature plane (tumor size vs. cell adhesion) with cyan malignant (`×`) and coral benign (`○`) scatter points. A randomly initialized tilted gold decision line smoothly rotates and translates under gradient-descent pulses until cleanly dividing both clusters.
   - **Sparse English Labels (Zero CJK)**: `Malignant (y = 1)` | `Benign (y = 0)` | `Decision Boundary`

3. **`l05_03_generative_two_analogies`** (`reveal`)
   - **Visual Stage**: Dividing line fades away. Separate luminous elliptical contours bloom around the cyan malignant cluster and coral benign cluster independently (with crisp minimal silhouettes echoing `main_notes` elephants $y=1$ vs. dogs $y=0$). A gold test point lands and two measurement beams highlight the closer class model.
   - **Sparse English Labels (Zero CJK)**: `Class Models` | `Tumors / Elephants & Dogs` | `Closest Match`

4. **`l05_04_formalizing_pxy_and_prior`** (`prose`)
   - **Visual Stage**: Frameless left-right split on pure black. Left displays a single `g.tex` `\textcolor{green}{p(y \mid x)}` and `x \mapsto y`; right illuminates `\textcolor{cyan}{p(x \mid y)}` alongside `\textcolor{gold}{p(y)}` with a minimal `g.gradRect` class-prior odds bar.
   - **Sparse English Labels (Zero CJK)**: `p(y | x)` | `p(x | y)` | `Class Prior p(y)`

5. **`l05_05_bayes_rule_framework`** (`reveal` · **300gsm Archival Cotton-Paper Card #1**)
   - **Visual Stage**: Smooth transition onto `#F2F1EC` 300gsm archival cotton-paper spread with subtle ink/watercolor highlights (`1px #C8C6BE` frame, `y ≤ 860`, bottom-right signature `Ma & Ng, CS229 Notes Ch. 4, pp. 35–36`): centered `p(y=1 \mid x) = \frac{p(x \mid y=1)p(y=1)}{p(x)}` and total probability expansion `p(x) = p(x \mid y=1)p(y=1) + p(x \mid y=0)p(y=0)` with cyan/gold ink accents linking learned components.
   - **Sparse English Labels (Zero CJK)**: `Bayes' Rule` | `Total Probability` | `Posterior`

6. **`l05_06_joint_vs_conditional_likelihood`** (`reveal`)
   - **Visual Stage**: Pure black canvas displaying two large vertically stacked `g.tex` objectives: upper muted-green conditional likelihood `\prod_{i=1}^m p(y^{(i)} \mid x^{(i)}; \theta)` vs. lower radiant purple-cyan joint likelihood `\prod_{i=1}^m p(x^{(i)}, y^{(i)}) = \prod_{i=1}^m p(x^{(i)} \mid y^{(i)})p(y^{(i)})`.
   - **Sparse English Labels (Zero CJK)**: `Conditional Likelihood` | `Joint Likelihood`

7. **`l05_07_argmin_argmax_notation`** (`prose`)
   - **Visual Stage**: Clean coordinate axes plotting gold parabola `f(z) = (z - 5)^2` with glowing vertex at `(5, 0)`. Horizontal dashed line hits `0` (`\min_z (z-5)^2 = 0`); vertical dashed drop hits `5` (`\arg\min_z (z-5)^2 = 5`).
   - **Sparse English Labels (Zero CJK)**: `min = 0` | `argmin = 5` | `argmax over y`

8. **`l05_08_dropping_denominator_px`** (`reveal`)
   - **Visual Stage**: Single `g.tex` morphs `\arg\max_y p(y \mid x) = \arg\max_y \frac{p(x \mid y)p(y)}{\textcolor{purple}{p(x)}} = \arg\max_y p(x \mid y)p(y)`. Below, two `g.gradRect` class bars scale uniformly by `1 / p(x)` while keeping their height ordering invariant.
   - **Sparse English Labels (Zero CJK)**: `Constant p(x) > 0` | `Order Invariant` | `Normalize for Probs`

9. **`l05_09_continuous_vs_discrete_roadmap`** (`prose`)
   - **Visual Stage**: Symmetrical twin `g.zoomRibbon` streams: left continuous real-valued vector `x \in \mathbb{R}^n` + smooth Gaussian contours → cyan `GDA`; right discrete binary word vector `x \in \{0, 1\}^n` + token pulses → gold `Naive Bayes`.
   - **Sparse English Labels (Zero CJK)**: `Continuous x ∈ ℝⁿ` | `GDA` | `Discrete Text` | `Naive Bayes`

10. **`l05_10_dropping_intercept_x0`** (`prose`)
    - **Visual Stage**: Column vector `[x_0 = 1, x_1, \dots, x_n]^T` floats center-left; the top `x_0 = 1` entry dissolves cleanly leaving `x = [x_1, \dots, x_n]^T \in \mathbb{R}^n`, while a translucent 3D Gaussian contour rises to the right.
    - **Sparse English Labels (Zero CJK)**: `Drop x₀ = 1` | `x ∈ ℝⁿ` | `Gaussian p(x | y)`

---

## Part 2 · Multivariate Gaussian & Covariance Geometry (Scenes 11–20)

> Transcript `[00:09:31–00:18:15]` · `main_notes.txt` §4.1.1 pp. 36–39. Scenes `#13`–`#19` form **3D Stage #1 (`cinema3d.ts`)**. Scene `#16` is **Question Cue #1** (`holdFrames: 180`, arc at `(960, 843)`). No cotton-paper cards.

11. **`l05_11_multivariate_gaussian_def`** (`prose`)
    - **Visual Stage**: A 1D cyan bell curve revolves 360° around the vertical axis to sweep out a translucent 3D Gaussian mountain over `(z_1, z_2)`. Right-side single `g.tex` writes `z \sim \mathcal{N}(\textcolor{cyan}{\mu}, \textcolor{gold}{\Sigma})`, `\mu \in \mathbb{R}^n`, `\Sigma \in \mathbb{R}^{n\times n}, \; \Sigma \succeq 0`.
    - **Sparse English Labels (Zero CJK)**: `N(μ, Σ)` | `Mean μ ∈ ℝⁿ` | `Covariance Σ ⪰ 0`

12. **`l05_12_mean_and_covariance_matrix`** (`prose`)
    - **Visual Stage**: Centered clean `g.tex` block: `\mathbb{E}[z] = \mu` and `\operatorname{Cov}(z) = \mathbb{E}[(z-\mathbb{E}[z])(z-\mathbb{E}[z])^T] = \mathbb{E}[zz^T] - (\mathbb{E}[z])(\mathbb{E}[z])^T = \Sigma`, paired with a minimal symmetric 2×2 heatmap grid (`g.gradRect`).
    - **Sparse English Labels (Zero CJK)**: `E[z] = μ` | `Cov(z) = Σ` | `Symmetric 2×2`

13. **`l05_13_gaussian_pdf_anatomy`** (`reveal` · **3D Stage #1 Opens**)
    - **Visual Stage**: Upper unified `g.tex` writes `p(x; \mu, \Sigma) = \frac{1}{(2\pi)^{n/2}\textcolor{gold}{|\Sigma|^{1/2}}}\exp\left(-\frac{1}{2}(x-\textcolor{cyan}{\mu})^T \textcolor{gold}{\Sigma^{-1}}(x-\textcolor{cyan}{\mu})\right)`. Lower `cinema3d.ts` slowly orbits a luminous standard normal 3D bell (`\mu = (0,0)^T, \Sigma = I`).
    - **Sparse English Labels (Zero CJK)**: `Gaussian PDF` | `Determinant |Σ|` | `Standard Normal`

14. **`l05_14_scaling_covariance_volume`** (`number` · **3D Stage #1**)
    - **Visual Stage**: Live 3D Gaussian morph linked to 2×2 `\Sigma`: `\Sigma = I` contracts to `\Sigma = 0.6I` (bell narrows and shoots taller while volume gauge stays locked at `1.00`), then expands to `\Sigma = 2I` (wider, flatter, volume `1.00`).
    - **Sparse English Labels (Zero CJK)**: `Σ = 0.6I` | `Σ = 2I` | `Volume = 1.00`

15. **`l05_15_positive_off_diagonals`** (`prose` · **3D Stage #1**)
    - **Visual Stage**: Dual synchronized view: left 3D bell + right top-down 2D contours. Off-diagonal entries sweep `0 → 0.5 → 0.8`, compressing circles into tight cyan-gold ellipses along the `45°` diagonal `z_1 = z_2`.
    - **Sparse English Labels (Zero CJK)**: `Off-Diag 0 → 0.8` | `45° (z₁ = z₂)` | `Positive Corr`

16. **`l05_16_negative_offdiag_question`** (`question` · **Question Cue #1** · **3D Stage #1**)
    - **Visual Stage**: Left displays `\Sigma = \begin{bmatrix} 1 & -0.5 \\ -0.5 & 1 \end{bmatrix}` with soft gold glow on the minus signs; right shows dashed unit circle and two candidate diagonal axes. All visuals stay strictly at `y ≤ 775` for the `3.0s` `#FFD43B` countdown arc at `(960, 843)`.
    - **Sparse English Labels (Zero CJK)**: `Off-Diag −0.5` | `Contour Tilt` | `Pause & Think`

17. **`l05_17_negative_correlation_contours`** (`reveal` · **3D Stage #1**)
    - **Visual Stage**: 3D bell and top-down contours flip decisively onto the `135°` axis `z_1 = -z_2`, tightening from `-0.5` to `-0.8` with sample dots illustrating opposite-sign correlation.
    - **Sparse English Labels (Zero CJK)**: `Negative Corr` | `135° (z₁ = −z₂)` | `−0.5 → −0.8`

18. **`l05_18_symmetry_and_eigenvectors`** (`prose` · **3D Stage #1**)
    - **Visual Stage**: General ellipse `\Sigma = \begin{bmatrix} 3 & 0.8 \\ 0.8 & 1 \end{bmatrix}`: gold arc links symmetric `0.8` entries; inside the tilted ellipse, two glowing orthogonal arrows trace the exact eigenvectors of `\Sigma` along its major and minor principal axes.
    - **Sparse English Labels (Zero CJK)**: `Symmetric Σᵀ = Σ` | `Eigenvectors` | `Principal Axes`

19. **`l05_19_shifting_mean_vector`** (`number` · **3D Stage #1**)
    - **Visual Stage**: Locking `\Sigma = I`, a gold vector shifts the 3D bell peak rigidly from `(0, 0)` to `(0, 1.5)` and then `(-1.5, -1)` over the tracked `(z_1, z_2)` coordinate grid without deforming shape.
    - **Sparse English Labels (Zero CJK)**: `Fixed Σ = I` | `μ = (0, 1.5)` | `μ = (−1.5, −1)`

20. **`l05_20_gaussian_ready_for_gda`** (`prose`)
    - **Visual Stage**: Minimal twin geometric dials floating on pure black: left `\mu` crosshair anchor, right `\Sigma` shape/tilt ellipse, merging rightward along two luminous ribbons into GDA.
    - **Sparse English Labels (Zero CJK)**: `Position μ` | `Shape Σ` | `Enter GDA`

---

## Part 3 · GDA Model & Closed-Form MLE (Scenes 21–30)

> Transcript `[00:18:49–00:40:25]`, `[00:58:02–00:58:42]` · `main_notes.txt` §4.1.2 pp. 39–40. Scene `#27` is Archival Cotton-Paper Card #2 (`Ma & Ng, CS229 Notes §4.1.2, p. 40`, 22 scenes after Card #1). Scenes `#21`, `#28`–`#30` open **3D Stage #2 (`cinema3d.ts`)**. No question cues.

21. **`l05_21_gda_model_equations`** (`reveal` · **3D Stage #2 Opens**)
    - **Visual Stage**: Left `cinema3d.ts` lifts two identically shaped 3D Gaussian bells centered at coral `\mu_0` and cyan `\mu_1`; right single `g.tex` writes `y \sim \operatorname{Bernoulli}(\phi)`, `x \mid y=0 \sim \mathcal{N}(\mu_0, \Sigma)`, `x \mid y=1 \sim \mathcal{N}(\mu_1, \Sigma)` with gold bracket linking shared `\Sigma`.
    - **Sparse English Labels (Zero CJK)**: `Bernoulli(φ)` | `Shared Σ` | `φ, μ₀, μ₁, Σ`

22. **`l05_22_joint_log_likelihood`** (`prose`)
    - **Visual Stage**: Centered `g.tex` writes `\ell(\phi, \mu_0, \mu_1, \Sigma) = \log \prod_{i=1}^m p(x^{(i)}, y^{(i)}) = \log \prod_{i=1}^m p(x^{(i)} \mid y^{(i)})p(y^{(i)})`; below, crisp minimal flow icons show `log → ∇ = 0 → Closed Form`.
    - **Sparse English Labels (Zero CJK)**: `Joint Log-Likelihood` | `∇ℓ = 0` | `Closed Form`

23. **`l05_23_indicator_function_phi`** (`prose`)
    - **Visual Stage**: A row of `m` coral/cyan sample tokens sweeps past a gold scanner emitting `1` for `y=1` and `0` for `y=0`; right `g.tex` writes `\phi = \frac{1}{m}\sum_{i=1}^m \mathbf{1}\{y^{(i)}=1\}` beside a minimal coin-bias bar.
    - **Sparse English Labels (Zero CJK)**: `Indicator 1{·}` | `Positive Fraction φ`

24. **`l05_24_mle_means_mu0_mu1`** (`prose`)
    - **Visual Stage**: Coral points emit fine threads converging to centroid `\mu_0` and cyan points converge to `\mu_1`; right `g.tex` displays the two indicator-weighted empirical mean formulas for `\mu_0` and `\mu_1`.
    - **Sparse English Labels (Zero CJK)**: `Centroid μ₀` | `Centroid μ₁` | `Class Means`

25. **`l05_25_mle_shared_covariance`** (`reveal`)
    - **Visual Stage**: Residual vectors `x^{(i)} - \mu_0` (coral) and `x^{(i)} - \mu_1` (cyan) translate to the origin and pool together to sculpt one glowing gold covariance ellipse `\Sigma`; top `g.tex` writes `\Sigma = \frac{1}{m}\sum_{i=1}^m (x^{(i)}-\mu_{y^{(i)}})(x^{(i)}-\mu_{y^{(i)}})^T`.
    - **Sparse English Labels (Zero CJK)**: `Center by μ_{y(i)}` | `Pooled Σ`

26. **`l05_26_intuition_vs_rigorous_mle`** (`prose`)
    - **Visual Stage**: Left dashed thread (`Intuition`) and right solid gold stream (`Calculus ∇ℓ = 0`) converge onto `(\phi, \mu_0, \mu_1, \Sigma)`, paired with a single-step `0 Iterations` pulse vs. iterative loop.
    - **Sparse English Labels (Zero CJK)**: `Intuition` | `Calculus MLE` | `Zero Iterations`

27. **`l05_27_gda_mle_formulas_card`** (`reveal` · **300gsm Archival Cotton-Paper Card #2**)
    - **Visual Stage**: Smooth transition onto `#F2F1EC` 300gsm archival cotton-paper spread (`1px #C8C6BE` frame, `y ≤ 860`, signed `Ma & Ng, CS229 Notes §4.1.2, p. 40`) with ink/watercolor emphasis framing all four closed-form MLEs (`\phi, \mu_0, \mu_1, \Sigma`) and `\arg\max_y p(x \mid y)p(y)`.
    - **Sparse English Labels (Zero CJK)**: `GDA Closed-Form MLE` | `Bayes Prediction`

28. **`l05_28_gda_vs_logreg_visual_race`** (`reveal` · **3D Stage #2**)
    - **Visual Stage**: Frameless split comparison on identical 2D scatter: left logistic regression evolves across `1 → 2 → 4 → 20` GD steps to a green line; right GDA draws congruent Gaussian contours and a gold `p = 0.5` line, then overlays the green line to expose their slight angle/offset difference.
    - **Sparse English Labels (Zero CJK)**: `Logistic (20 GD)` | `GDA (Closed-Form)` | `Distinct Lines`

29. **`l05_29_why_shared_sigma_linear`** (`prose` · **3D Stage #2**)
    - **Visual Stage**: Oblique `cinema3d.ts` view of congruent twin 3D bells intersecting above a razor-straight gold `p(y=1 \mid x) = 0.5` line; upper `g.tex` visually crosses out matching `-\frac{1}{2}x^T\Sigma^{-1}x` quadratic terms.
    - **Sparse English Labels (Zero CJK)**: `Quadratic Cancels` | `Linear Boundary`

30. **`l05_30_separate_sigmas_quadratic`** (`reveal` · **3D Stage #2**)
    - **Visual Stage**: Right bell covariance widens and tilts to independent `\Sigma_1 \neq \Sigma_0`; the straight gold seam smoothly bends into a glowing quadratic curve while `g.tex` reveals surviving `x^T(\Sigma_0^{-1}-\Sigma_1^{-1})x`.
    - **Sparse English Labels (Zero CJK)**: `Separate Σ₀, Σ₁` | `Quadratic Curve` | `2× Covariance Params`

---

## Part 4 · GDA vs. Logistic Regression: Sigmoid Emergence & Assumptions (Scenes 31–40)

> Transcript `[00:40:51–01:03:45]` · `main_notes.txt` §4.1.3 pp. 41–42. Scenes `#31`–`#35` climax **3D Stage #2**. Scene `#34` is **Question Cue #2** (`holdFrames: 180`, arc at `(960, 843)`). Scenes `#36`–`#39` form **3D Stage #3 (`cinema3d.ts`)**. No cotton-paper cards.

31. **`l05_31_plotting_posterior_setup`** (`prose` · **3D Stage #2**)
    - **Visual Stage**: Clean 1D axis with coral negatives on left under bell `p(x \mid y=0)` and cyan positives on right under equal-variance bell `p(x \mid y=1)`, `\phi = 0.5`; above rises a clean vertical axis `p(y=1 \mid x) \in [0, 1]`.
    - **Sparse English Labels (Zero CJK)**: `1D Twin Gaussians` | `Prior φ = 0.5` | `p(y = 1 | x)`

32. **`l05_32_sweeping_left_mid_right`** (`number` · **3D Stage #2**)
    - **Visual Stage**: A glowing gold probe pauses at three x-locations computing live Bayes ratios: far left (`≈ 0.00`), symmetric midpoint (`= 0.50`), and far right (`≈ 1.00`).
    - **Sparse English Labels (Zero CJK)**: `Far Left ≈ 0` | `Midpoint = 0.50` | `Far Right ≈ 1`

33. **`l05_33_twin_bells_intersection_3d`** (`prose` · **3D Stage #2 Climax Build**)
    - **Visual Stage**: Camera glides into full `cinema3d.ts` perspective over congruent coral/cyan 3D bells; glowing gold seam marks `p = 0.5`, while dense green posterior dots rise across perpendicular slices into an S-shaped wave.
    - **Sparse English Labels (Zero CJK)**: `Twin 3D Bells` | `p = 0.5 Seam` | `Posterior Sweep`

34. **`l05_34_posterior_shape_question`** (`question` · **Question Cue #2** · **3D Stage #2**)
    - **Visual Stage**: Dense shimmering green S-shaped scatter hangs above the twin bells before connecting into a solid surface; all visuals stay strictly at `y ≤ 775` for the `3.0s` `#FFD43B` countdown arc at `(960, 843)`.
    - **Sparse English Labels (Zero CJK)**: `Posterior Shape` | `Approx or Exact` | `Pause & Think`

35. **`l05_35_exact_sigmoid_proof_sketch`** (`reveal` · **3D Stage #2 Climax**)
    - **Visual Stage**: Green scatter locks into a luminous translucent 3D **Logistic Sigmoid cliff**; unified `g.tex` writes `p(y=1 \mid x; \phi, \mu_0, \mu_1, \Sigma) = \frac{1}{1+\exp(-\theta^T x)}` (with `x_0 = 1`) as the quadratic cancellation flashes below.
    - **Sparse English Labels (Zero CJK)**: `Exact Sigmoid` | `Quadratic Cancels` | `Augmented x₀ = 1`

36. **`l05_36_one_way_implication_logic`** (`reveal` · **3D Stage #3 Opens**)
    - **Visual Stage**: Two luminous domains on pure black: left cyan-gold (`Shared-Σ Gaussian + Bernoulli`) pointing via bold `⇒` into larger green domain (`Logistic p(y = 1 | x)`), with coral crossed-out reverse arrow `⇏`.
    - **Sparse English Labels (Zero CJK)**: `Stronger (GDA)` | `One-Way ⇒` | `Weaker (Logistic)`

37. **`l05_37_poisson_and_exp_family_funnel`** (`reveal` · **3D Stage #3**)
    - **Visual Stage**: `cinema3d.ts` 3D funnel: three distinct top streams — Gaussian `\mathcal{N}(\mu_0/\mu_1, \Sigma)`, Poisson `\operatorname{Poisson}(\lambda_0/\lambda_1)`, and general shared Exponential Family — all pour via `g.bezier` ribbons into the exact same green Logistic Sigmoid curve.
    - **Sparse English Labels (Zero CJK)**: `Gaussian` | `Poisson(λ₀, λ₁)` | `Exponential Family` | `Same Logistic`

38. **`l05_38_efficiency_vs_robustness_tradeoff`** (`prose` · **3D Stage #3**)
    - **Visual Stage**: Dual frameless learning curves: left (true Gaussian data) shows cyan GDA reaching lower error faster and achieving asymptotic efficiency over green Logistic; right (true Poisson data) shows cyan GDA plateauing high while green Logistic descends cleanly.
    - **Sparse English Labels (Zero CJK)**: `True Gaussian` | `Asymptotic Efficiency` | `True Poisson` | `Robustness`

39. **`l05_39_small_data_vs_big_data_craft`** (`number` · **3D Stage #3**)
    - **Visual Stage**: Log-scale sample-size axis spanning `50` healthcare records / `100` examples (gold balance tipping toward encoded domain assumptions) to `1,000,000` ImageNet images (green balance tipping toward weak assumptions + data), with subtle `Multi-Class GDA ↔ Softmax` footnote.
    - **Sparse English Labels (Zero CJK)**: `50–100 Examples` | `1,000,000 Images` | `Assumptions + Data`

40. **`l05_40_computational_speed_bridge`** (`prose`)
    - **Visual Stage**: Left single-pass GDA compute bar fills instantaneously (`Mean + Cov, 0 Loops`); rightward, the continuous real axis discretizes cleanly into binary `{0, 1}` word slots leading into Naive Bayes.
    - **Sparse English Labels (Zero CJK)**: `Single-Pass GDA` | `Continuous → Discrete` | `Naive Bayes`

---

## Part 5 · Naive Bayes: Spam Vocabulary & Conditional Independence (Scenes 41–50)

> Transcript `[01:03:59–01:18:30]` · `main_notes.txt` §4.2 pp. 42–46. Scene `#50` is **Question Cue #3** (`holdFrames: 180`, arc at `(960, 843)`) and opens **3D Stage #4 (`cinema3d.ts`)**. No cotton-paper cards.

41. **`l05_41_text_classification_motivation`** (`prose`)
    - **Visual Stage**: Three minimal crisp text tokens float on black (no gray boxes): spam email snippet, Twitter sentiment line, and secondhand Roomba eBay description, connected via `g.bezier` threads to discrete class labels.
    - **Sparse English Labels (Zero CJK)**: `First NLP` | `Spam Filter` | `Twitter & eBay`

42. **`l05_42_vocabulary_feature_vector`** (`prose`)
    - **Visual Stage**: Left email highlights `"a"` and `"buy"`; a `g.zoomRibbon` maps into column vector `x \in \{0,1\}^n` displaying real dictionary rows `1 (a)`, `0 (aardvark)`, `0 (aardwolf)`, `1 (buy)`, `0 (CS229)`, `0 (zymurgy)`, noting top `10,000` corpus words and stop-word filtering.
    - **Sparse English Labels (Zero CJK)**: `x ∈ {0, 1}ⁿ` | `Top 10,000 Words` | `CS229 / Stop Words`

43. **`l05_43_curse_of_exponential_params`** (`number`)
    - **Visual Stage**: Binary counter surges from `2¹` → `2¹⁰` → `2¹⁰⁰` as an exponential curve rockets vertically; unified `g.tex` illuminates `2^{10,000} - 1` and `2^{50,000} - 1` in coral glow dwarfing `10^{80}` atoms.
    - **Sparse English Labels (Zero CJK)**: `2^{50,000} − 1` | `10^{80} Atoms` | `Intractable`

44. **`l05_44_chain_rule_and_nb_assumption`** (`reveal`)
    - **Visual Stage**: Single `g.tex` writes the exact chain rule `p(x_1,\dots,x_n \mid y) = p(x_1 \mid y)p(x_2 \mid y, x_1)\cdots p(x_n \mid y, x_1,\dots,x_{n-1})`; redundant conditioning words smoothly dissolve until the formula collapses cleanly to `\prod_{j=1}^n p(x_j \mid y)`.
    - **Sparse English Labels (Zero CJK)**: `Chain Rule (Exact)` | `NB Assumption` | `Factorized Product`

45. **`l05_45_conditional_vs_marginal_indep`** (`prose`)
    - **Visual Stage**: Left draws the classic CS228 star graphical model: gold hub `y` radiating straight arrows to `x_1, \dots, x_{2087}\text{ (buy)}, \dots, x_{39831}\text{ (price)}` (zero word-to-word edges); right `g.tex` contrasts `p(x_{2087} \mid y) = p(x_{2087} \mid y, x_{39831})` vs. `p(x_{2087}) \neq p(x_{2087} \mid x_{39831})`.
    - **Sparse English Labels (Zero CJK)**: `Conditional Indep` | `Not Marginal` | `Star Graph`

46. **`l05_46_nb_parameters_linear_savings`** (`number`)
    - **Visual Stage**: Dramatic `g.gradRect` comparison collapsing coral `2^{50,000} - 1` down to crisp green `2n + 1 = 100,001`, organizing the three compact parameter families `\phi_{j \mid y=1}`, `\phi_{j \mid y=0}`, and `\phi_y`.
    - **Sparse English Labels (Zero CJK)**: `2^{50,000} → 100,001` | `2n + 1 Params` | `φ_{j|y=1}, φ_{j|y=0}, φ_y`

47. **`l05_47_nb_joint_mle_counting`** (`reveal`)
    - **Visual Stage**: Left displays cyan spam and coral non-spam email stacks scanned for `"buy"`; right unified `g.tex` reveals pure-counting closed-form MLEs with `\wedge` conjunction for `\phi_{j \mid y=1}`, `\phi_{j \mid y=0}`, and `\phi_y`.
    - **Sparse English Labels (Zero CJK)**: `Joint MLE` | `Pure Counting` | `Conjunction ∧`

48. **`l05_48_nb_prediction_and_speed`** (`prose`)
    - **Visual Stage**: Upper unified `g.tex` displays the full Naive Bayes posterior ratio; below, a live `"Mark as Spam"` pulse increments word counts `+1` instantaneously with zero iterations.
    - **Sparse English Labels (Zero CJK)**: `Posterior Product` | `Zero Iterations` | `Online Update`

49. **`l05_49_discretizing_continuous_features`** (`prose`)
    - **Visual Stage**: Continuous living-area axis sliced by four gold dividers into exact `main_notes` bins (`< 400`, `400–800`, `800–1200`, `1200–1600`, `> 1600 sq. ft.`); a glowing `890 sq. ft.` marker drops into bin `3` feeding a 5-bar multinomial `p(x_j \mid y)`.
    - **Sparse English Labels (Zero CJK)**: `Discretize` | `890 sq. ft. → Bin 3` | `Multinomial p(xⱼ | y)`

50. **`l05_50_unseen_word_crash_question`** (`question` · **Question Cue #3** · **3D Stage #4 Opens**)
    - **Visual Stage**: A May email carrying `"neurips"` (word `#35,000`) enters the 3D probability bar array; every seen word glows cyan/green while bar `#35,000` sits dead flat at `0` in both classes. Visuals stay strictly at `y ≤ 775` for the `3.0s` `#FFD43B` countdown arc at `(960, 843)`.
    - **Sparse English Labels (Zero CJK)**: `Unseen "neurips"` | `Word #35,000 = 0` | `Pause & Think`

---

## Part 6 · Laplace Smoothing, Event Models & Unification (Scenes 51–60)

> Transcript `[01:18:14–01:18:45]` + `main_notes.txt` §4.2.1–§4.2.2 (pp. 45–48). Scene `#52` is Archival Cotton-Paper Card #3 (`Ma & Ng, CS229 Notes §4.2.1, pp. 46–47`, 25 scenes after Card #2). Scenes `#51`–`#54` complete **3D Stage #4**. No question cues.

51. **`l05_51_zero_over_zero_collapse`** (`reveal` · **3D Stage #4**)
    - **Visual Stage**: Product signals race rightward and slam into the coral `0` wall at word `#35,000`, extinguishing numerator and both denominator terms alike; center `g.tex` illuminates `p(y=1 \mid x) = \frac{0}{0 + 0} = \frac{0}{0}` in coral warning glow.
    - **Sparse English Labels (Zero CJK)**: `Zero Annihilation` | `0 / 0 Collapse`

52. **`l05_52_laplace_smoothing_card`** (`reveal` · **300gsm Archival Cotton-Paper Card #3** · **3D Stage #4**)
    - **Visual Stage**: Smooth transition onto `#F2F1EC` 300gsm archival cotton-paper spread (`1px #C8C6BE` frame, `y ≤ 860`, signed `Ma & Ng, CS229 Notes §4.2.1, pp. 46–47`) framing general $k$-class Laplace smoothing `\phi_j = \frac{1 + \sum_{i=1}^m \mathbf{1}\{z^{(i)}=j\}}{k + m}` (`+1 / +k`) and binary Naive Bayes (`+1 / +2`).
    - **Sparse English Labels (Zero CJK)**: `Laplace (+1 / +k)` | `Binary (+1 / +2)`

53. **`l05_53_laplace_properties_and_simplex`** (`number` · **3D Stage #4**)
    - **Visual Stage**: `cinema3d.ts` 3D bar array: a luminous green floor lifts smoothly off zero (`+1` numerator) while the entire array rescales by `k + m`; live simplex gauge stays pinned at `\sum_{j=1}^k \phi_j = 1.00` with every bar strictly `> 0`.
    - **Sparse English Labels (Zero CJK)**: `Every φⱼ > 0` | `Sum = 1.00` | `Safe Prior φ_y`

54. **`l05_54_neurips_rescued_walkthrough`** (`reveal` · **3D Stage #4 Climax**)
    - **Visual Stage**: Back on the `"neurips"` (`#35,000`) email: the flat zero bar lifts smoothly to `\frac{1}{2+m_1}` and `\frac{1}{2+m_0}`, dissolving the coral wall so informative word evidence flows cleanly through Bayes' rule to a calibrated posterior.
    - **Sparse English Labels (Zero CJK)**: `Floor Lifted` | `Posterior Restored`

55. **`l05_55_bernoulli_event_model_review`** (`prose`)
    - **Visual Stage**: Generative animation of the multivariate Bernoulli event model stepping over vocabulary slots `0/1`; below, an email repeating `"buy"` five times collapses into a single `1`, exposing lost frequency signal.
    - **Sparse English Labels (Zero CJK)**: `Bernoulli Event Model` | `Loop Vocabulary` | `Ignores Counts`

56. **`l05_56_multinomial_event_model`** (`reveal`)
    - **Visual Stage**: Email `"A NeurIPS ..."` of length `d` encodes as variable-length word-index sequence `(x_1 = 1, x_2 = 35000, \dots, x_d)` drawn independently from one multinomial over `|V|` words; unified `g.tex` writes `p(y)\prod_{j=1}^d p(x_j \mid y)`.
    - **Sparse English Labels (Zero CJK)**: `Multinomial Model` | `xⱼ ∈ {1..|V|}` | `Keeps Counts`

57. **`l05_57_multinomial_mle_and_laplace`** (`number`)
    - **Visual Stage**: Centered `g.tex` displays `\phi_{k \mid y=1} = \frac{1 + \sum_{i=1}^m \sum_{j=1}^{d_i} \mathbf{1}\{x_j^{(i)} = k \wedge y^{(i)} = 1\}}{|V| + \sum_{i=1}^m \mathbf{1}\{y^{(i)}=1\} d_i}` with purple spotlight on denominator `+2 → +|V|`.
    - **Sparse English Labels (Zero CJK)**: `Token Counts` | `+1 / +|V| Laplace` | `Position-Invariant`

58. **`l05_58_bernoulli_vs_multinomial_text`** (`prose`)
    - **Visual Stage**: Frameless dual tracks separated by a thin gold hairline: left `Bernoulli` (fixed `|V|`, binary presence, `+2` smoothing) vs. right `Multinomial` (variable `d_i`, keeps repeats, `+|V|` smoothing, highlighted green as best first baseline for text).
    - **Sparse English Labels (Zero CJK)**: `Bernoulli (+2)` | `Multinomial (+|V|)` | `First Thing to Try`

59. **`l05_59_generative_vs_discriminative_panorama`** (`reveal`)
    - **Visual Stage**: Grand frameless constellation on pure black: left wing `Discriminative` (Logistic, Softmax, Perceptron: `p(y|x)`, weaker assumptions, large-data robustness); right wing `Generative` (GDA twin bells → Sigmoid, Naive Bayes + Laplace + Multinomial: `p(x|y), p(y)`, joint MLE, closed-form speed, small-data efficiency), linked by a golden `Bayes' Rule` bridge.
    - **Sparse English Labels (Zero CJK)**: `Discriminative` | `Bayes' Bridge` | `Generative`

60. **`l05_60_closing_and_svm_preview`** (`prose`)
    - **Visual Stage**: 3D twin Gaussians and Sigmoid cliff recede gently into velvet darkness, leaving one crisp luminous gold linear separator flanked by two parallel maximum-margin dashed lines around the nearest support points, opening the door to Support Vector Machines and kernels.
    - **Sparse English Labels (Zero CJK)**: `Probabilistic Closure` | `Maximum Margin & SVMs`
