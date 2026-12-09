# Storyboard · CS229 L11 · Unsupervised Learning II: EM Algorithm, ELBO / VAE & Principal Components Analysis

> **Specification & Format**: 6 Acts × 10 Scenes = 60 Scenes · 60 fps · **CS229 Spring 2026 Master English Edition (`gemini:Orus`, Vertex AI `global` · `gemini-3.8-flash-tts`, ~155 wpm, ~6,890 English words -> ~44.5 min `master`)** + **100% Pure-English Zero-CJK Canvas (`on_screen_terms: "en"`)** + External Bilingual Subtitles (`subtitle_mode: "external"`, `--no-subtitles` clean master + post-render Cloud STT `.en.srt` / `.zh.srt` / `.zh.vtt` soft-muxed `mov_text`). Grounded 100% in **Stanford CS229 Spring 2026 Lecture 10 by Chris Ré** (`https://www.youtube.com/watch?v=sUS-eTa0l6s`, `01:19:59`, `cs229-l10-spr26.en.txt`) and **Tengyu Ma & Andrew Ng's Spring 2026 Official Course Notes** (`main_notes.pdf`, Ch. 11.1–11.5 pp. 150–166 & Ch. 12 pp. 167–172).
>
> **True 3B1B v4 Visual Constitution (Locked · Zero-Chinese-On-Screen)**:
> - **ZERO on-screen CJK (`[V4-NO-ON-SCREEN-CJK]`)**: Strictly zero Chinese characters anywhere on the 1920×1080 canvas, including inside all three 300gsm cotton-paper plates. Only clean geometric animation, single-call `g.tex(...)` math, and sparse 1–3 word English labels.
> - **0-Jitter Locked 2D Camera (`[V4-BREATHE-JITTER]`)**: `breatheCam()` locked at `ampScale = 0, ampY = 0`; zero sinusoidal idle wobble; `60-frame static-shimmer = 0`.
> - **4× Hinting-Free Text Engine**: All text and math baked at 4× supersampling via `draw.ts` (`TEXT_BAKE_SIZE = 128`).
> - **ZERO Clutter (`[V4-TEXT-CLUTTER]`)**: 0 top slide headers/pills, 0 bottom 3-column summary banners, 0 `g.glass()` cards, 0 `bilingualAnchor()`, 0 non-paper `g.text()` > 48 chars, 0 explicit `"Act N"` / `"Next:"` callouts, 0 split horizontal `g.tex` concatenation, 0 non-zero `write:` floors, 0 subtitle-zone intrusion (`y <= 880`, keeping `y = 890..1080` pure `#000000` black).
> - **3 Archival 300gsm Cotton-Paper Derivation Plates (`g.paper` + `PAPER_INK` + watercolor/ink)**:
>   1. **Plate #1 — Act 1, Scene 06 (`s06_jensen_inequality_proof`)**: Jensen's Inequality (convex & concave proof + strict equality condition, Ma & Ng Notes Ch. 11.2, pp. 153–154).
>   2. **Plate #2 — Act 3, Scene 24 (`s24_gmm_mstep_plate`)**: GMM M-Step Constrained Lagrangian Derivation for $\phi_j$ (Ma & Ng Notes Ch. 11.4, pp. 161–162) — spaced 18 scenes (~13 min `>> 5 min`) after Plate #1.
>   3. **Plate #3 — Act 6, Scene 57 (`s57_unsupervised_duality_plate`)**: Unsupervised Learning II Duality Plate — Probabilistic ELBO + KL vs Geometric Subspace Projection (Ma & Ng Notes Ch. 11–12, pp. 154–172) — spaced 33 scenes (~24 min `>> 5 min`) after Plate #2.
> - **4 Socratic Question Scenes (`kind: "question"`, `holdFrames: 180` / 3.0s `#FFD43B` countdown ring at `(960, 843)` starting strictly after speech ends)**:
>   - Act 2, Scene 14 (`s14_tightness_condition_question`)
>   - Act 3, Scene 28 (`s28_reparameterization_question`)
>   - Act 4, Scene 36 (`s36_uncentered_pca_question`)
>   - Act 5, Scene 47 (`s47_tied_eigenvalues_question`)

---

## Act 1 · Latent Structure, Jensen's Inequality & the EM Surrogate Principle (Scenes 01–10)

> Grounded in Lecture `[00:00:05–00:12:48]` and Notes Ch. 11.1–11.2 (pp. 150–154). Contains **Cotton-Paper Plate #1** (`s06_jensen_inequality_proof`); all other 9 scenes use pure `#000000` velvet black. Signature visuals: glowing astrophysical photon plate with multivariate Gaussian covariance ellipses, concave $\log x$ chord geometry, and a `cinema3d.ts` multi-peak non-convex likelihood ridge climbed by smooth concave surrogates $L_t(\theta)$.

1. **`s01_unsupervised_roadmap`** (`prose`)
   - **Stage**: Pure `#000000` canvas. Two luminous geometric streams emerge from a central unlabeled point cloud: upper cyan/gold probabilistic branch (`GMM -> EM -> ELBO -> VAE`) flowing through glowing Gaussian contour rings, lower emerald geometric branch (`PCA`) rotating an orthogonal eigenvector frame through a tilted 3D data cloud (`cinema3d.ts`). Clean single `g.tex` milestones appear smoothly with zero cards or banners.
   - **On-screen English labels**: `EM Algorithm` | `ELBO & VAE` | `PCA`

2. **`s02_photon_plate_recap`** (`prose`)
   - **Stage**: Dark astronomical detector plane spanning `x ∈ [180, 1180], y ∈ [120, 820]`. Individual glowing white-gold photon impacts `x^{(i)}` twinkle onto the plate from three hidden elliptical sources whose true outlines pulse faintly at low opacity. On the right, a clean single `g.tex("z^{(i)} \\in \\{1, \\dots, k\\}")` writes smoothly as dashed latent source rays link photons to hidden origins.
   - **On-screen English labels**: `Photon Plate` | `Latent Source`

3. **`s03_soft_vs_hard_clustering`** (`prose`)
   - **Stage**: Split geometric comparison without boxes. Left side shows k-means Voronoi hard boundaries snapping every point sharply to one color (`c^{(i)}`). Right side smoothly morphs into overlapping translucent multivariate Gaussian ellipses (`\mu_j, \Sigma_j` with glowing eigenvector axes), where a midpoint photon carries a split cyan-gold halo (`0.50 / 0.50`) and an interior photon glows solid cyan (`0.98`). Single `g.tex("(\\phi_j, \\mu_j, \\Sigma_j)")` floats cleanly above right.
   - **On-screen English labels**: `Hard Assignment` | `Soft Assignment` | `Level Sets`

4. **`s04_intractable_marginal_likelihood`** (`prose`)
   - **Stage**: Pure black derivation stage. Center-top single `g.tex` writes the marginal log-likelihood `\ell(\theta) = \sum_{i=1}^{n} \log \sum_{z^{(i)}=1}^{k} p(x^{(i)}, z^{(i)}; \theta)` with `\log` in gold and the trapped inner `\sum_{z^{(i)}}` highlighted in coral `#E84C5C` inside a pulsing parenthesis lock. Below, a contrasting ghosted line shows the observed-`z` additive form splitting cleanly into `\log p(x^{(i)}|z^{(i)}) + \log p(z^{(i)})` in emerald, illustrating why hiding `z` breaks closed-form MLE.
   - **On-screen English labels**: `Trapped Sum` | `Observed z`

5. **`s05_concave_log_chord`** (`prose`)
   - **Stage**: Crisp 2D Cartesian axes (`x > 0`) centered on canvas. A luminous cyan curve `f(x) = \log x` draws smoothly from left to right. Two markers `a` and `b` anchor on the horizontal axis, rising to `(a, \log a)` and `(b, \log b)`; a bright emerald secant chord connects them while a sliding gold bead parameterized by `\lambda a + (1-\lambda) b` glides along the chord, projecting vertically upward to `\log(\lambda a + (1-\lambda)b)` above it, illuminating the strict vertical gap.
   - **On-screen English labels**: `Concave Curve` | `Secant Chord`

6. **`s06_jensen_inequality_proof`** (`reveal` · **Archival Cotton-Paper Plate #1**)
   - **Stage**: Smooth transition onto 300gsm archival cotton paper (`g.paper`, `x ∈ [130, 1790], y ∈ [95, 855]`, `PAPER_INK` charcoal/cobalt/ochre/crimson, delicate watercolor wash behind convex/concave dual mini-diagrams, `g.booktabsRule` horizontal dividers, provenance footer `Ma & Ng, CS229 Notes, Ch. 11.2, pp. 153–154`). Top section displays convex Jensen `\mathbb{E}[f(X)] \ge f(\mathbb{E}[X])` (`f''(x) \ge 0, H \succeq 0`) with its symmetric midpoint diagram; bottom section flips cleanly to strictly concave `\log x` (`f''(x) = -1/x^2 < 0`) with `\mathbb{E}[\log X] \le \log \mathbb{E}[X]` and highlighted strict equality box `X = \mathbb{E}[X] \text{ a.s.}` (zero CJK anywhere on plate).
   - **On-screen English labels**: `Jensen's Inequality` | `Convex` | `Strictly Concave`

7. **`s07_em_landscape_sketch`** (`prose`)
   - **Stage**: Return to `#000000` velvet black. A dramatic `cinema3d.ts` 3D non-convex log-likelihood mountain ridge `\ell(\theta)` rotates into a crisp 2D profile slice showing multiple unequal peaks and valleys over abstract parameter axis `\theta = (\phi, \mu, \Sigma)`. A glowing gold marker drops at initial guess `\theta^{(t)}`, rising vertically to `\ell(\theta^{(t)})` on the left flank of a local hill.
   - **On-screen English labels**: `Non-Convex Landscape` | `Local Search`

8. **`s08_tight_lower_bound_surrogate`** (`prose`)
   - **Stage**: Continuing the locked 2D curve `\ell(\theta)` from Scene 07. A smooth emerald concave arch `L_t(\theta)` unfurls cleanly underneath `\ell(\theta)`. Vertical faint coral gap ticks verify `L_t(\theta) \le \ell(\theta)` everywhere, while a radiant gold tangency ring pulses right at `(\theta^{(t)}, \ell(\theta^{(t)}))` illustrating exact equality `L_t(\theta^{(t)}) = \ell(\theta^{(t)})`. Two compact `g.tex` equations sit cleanly in upper right negative space.
   - **On-screen English labels**: `Lower Bound` | `Tight at \theta^{(t)}`

9. **`s09_alternating_em_climb`** (`prose`)
   - **Stage**: Locked coordinate view of `\ell(\theta)`. Step-by-step choreography: (1) E-step illuminates arch `L_t(\theta)` touching at `\theta^{(t)}`; (2) M-step slides a glowing cyan bead up the arch to its exact peak `\theta^{(t+1)} = \arg\max_\theta L_t(\theta)`; (3) a vertical elevator ray shoots up from `L_t(\theta^{(t+1)})` to the higher true curve `\ell(\theta^{(t+1)})`; (4) a second emerald arch `L_{t+1}(\theta)` blooms tangentially at the new height and climbs again toward the local summit.
   - **On-screen English labels**: `E-Step` | `M-Step`

10. **`s10_why_not_direct_sgd`** (`prose`)
    - **Stage**: Side-by-side geometric flow on black canvas. Left: a dense tangled web of latent states `z` jammed inside a single `\nabla_\theta \log \sum_z` gradient bottleneck (coral glow). Right: clean alternating two-node harmonic cycle between latent distribution `Q` and parameters `\theta`, echoing a subtle ghosted k-means assignment-centroid loop below.
    - **On-screen English labels**: `Direct Marginalization` | `Alternating Structure`

---

## Act 2 · Deriving General EM, Tightness & the ELBO (Scenes 11–20)

> Grounded in Lecture `[00:12:50–00:33:00]` and Notes Ch. 11.3 & 11.3.1 (pp. 154–160). All 10 scenes on pure `#000000` velvet black. Contains **Question Scene #1** (`s14_tightness_condition_question`) with `holdFrames: 180` countdown ring at `(960, 843)`. Signature visuals: algebraic transformation choreography of `\frac{Q(z)}{Q(z)}` into Jensen's inequality, exact posterior tightness collapsing the KL gap to zero, and a 3D coordinate-ascent surface of `\mathrm{ELBO}(Q, \theta)` (`cinema3d.ts`).

11. **`s11_single_point_simplification`** (`prose`)
    - **Stage**: A horizontal row of `n` glowing data tokens `x^{(1)}, \dots, x^{(n)}` appears across the upper stage with `\ell(\theta) = \sum_{i=1}^n \log p(x^{(i)}; \theta)`. One central example `x` gently detaches and expands into focus while the outer sum fades to `0.18` opacity, cleanly revealing single-example `\log p(x; \theta) = \log \sum_z p(x, z; \theta)`.
    - **On-screen English labels**: `i.i.d. Examples` | `Single Point x`

12. **`s12_q_reweighting_trick`** (`prose`)
    - **Stage**: Centered large-scale `g.tex` derivation morphing cleanly via `phaseSwap` (0 overlap). Line 1: `\log \sum_z p(x, z; \theta)`. A luminous gold probability histogram `Q(z)` (bars summing to `1.0`) rises below; Line 2 inserts `\textcolor{gold}{Q(z)} \frac{p(x, z; \theta)}{\textcolor{gold}{Q(z)}}` inside the sum; Line 3 rewrites the sum notationally as `\log \mathbb{E}_{z \sim Q}\!\left[\frac{p(x, z; \theta)}{Q(z)}\right]`.
    - **On-screen English labels**: `Reweighting Q(z)` | `Expectation Form`

13. **`s13_jensen_yields_elbo`** (`reveal`)
    - **Stage**: Directly inheriting Line 3, the concave `\log` symbol glides smoothly right past the `\mathbb{E}_{z \sim Q}` operator while the `=` flips into a glowing gold `\ge` (echoing a miniature concave `\log` arc icon in the margin). Expanding the expectation writes the flagship equation centered: `\log p(x; \theta) \ge \sum_z Q(z) \log \frac{p(x, z; \theta)}{Q(z)} \equiv \mathrm{ELBO}(x; Q, \theta)`.
    - **On-screen English labels**: `Jensen Step` | `ELBO`

14. **`s14_tightness_condition_question`** (`question` · **Question #1 · 180f Golden Countdown Ring**)
    - **Stage**: Upper canvas (`y ∈ [130, 740]`) displays the curve `\log p(x; \theta)` above a shimmering family of candidate ELBO curves generated by varying probability bars `Q(z)` — some sitting far below with a large coral vertical gap at `\theta^{(t)}`, while a dashed gold target point pulses right on `\log p(x; \theta^{(t)})`. Centered equation `\frac{p(x, z; \theta)}{Q(z)} = \; ?` pulses gently above `(960, 843)`. Bottom region around `(960, 843)` stays completely clear; after speech ends, the `180f / 3.0s` `#FFD43B` ring fills smoothly.
    - **On-screen English labels**: `Tightness Gap` | `Optimal Q(z)`

15. **`s15_posterior_makes_bound_tight`** (`reveal`)
    - **Stage**: The fluctuating bar plot of ratios `\frac{p(x, z; \theta)}{Q(z)}` flattens smoothly across all `z` to one horizontal constant line `c = p(x; \theta)` as `Q(z)` locks onto the exact posterior `p(z | x; \theta)`. Simultaneously the ELBO curve rises until it kisses `\log p(x; \theta^{(t)})` with zero gap. Right side writes the clean 3-line verification canceling `p(z|x;\theta)` to yield `\log p(x; \theta)`.
    - **On-screen English labels**: `Constant Ratio` | `Exact Posterior`

16. **`s16_summing_over_dataset`** (`prose`)
    - **Stage**: Pull-back view restoring all `n` data points `x^{(1)}, \dots, x^{(n)}`. Beneath each point `x^{(i)}`, its own distinct mini posterior bar chart `Q_i(z^{(i)})` blooms in different cyan/gold proportions (highlighting per-point customization, not a single shared `Q`). All `n` per-point lower bounds stack smoothly via `g.zoomRibbon` into the summed dataset bound `\ell(\theta) \ge \sum_{i=1}^n \mathrm{ELBO}(x^{(i)}; Q_i, \theta)`.
    - **On-screen English labels**: `Per-Point Q_i` | `Dataset ELBO`

17. **`s17_monotonic_convergence_proof`** (`prose`)
    - **Stage**: Left half shows the clean 3-step inequality staircase writing sequentially in sync with narration: `\ell(\theta^{(t+1)}) \ge \mathrm{ELBO}(Q^{(t)}, \theta^{(t+1)}) \ge \mathrm{ELBO}(Q^{(t)}, \theta^{(t)}) = \ell(\theta^{(t)})`. Right half animates a monotonically rising step-plot of `\ell(\theta^{(t)})` across iterations `t = 0, 1, 2, \dots` flattening smoothly into a tolerance band `\Delta \ell < \epsilon`, with a subtle second curve illustrating convergence to a different local peak from another start.
    - **On-screen English labels**: `Monotonic Ascent` | `Local Optimum`

18. **`s18_kl_divergence_gap_identity`** (`reveal`)
    - **Stage**: Signature vertical bar decomposition at fixed `\theta`: a full cyan column of height `\log p(x; \theta)` splits cleanly into two stacked segments — emerald lower block `\mathrm{ELBO}(x; Q, \theta)` plus coral upper gap `D_{\mathrm{KL}}(Q \| p_{z|x}) \ge 0`. As distribution curve `Q` smoothly morphs to overlap target posterior `p_{z|x}`, the coral KL block shrinks continuously to zero while emerald ELBO rises to fill the entire height. Top single `g.tex` writes Eq. (11.17): `\mathrm{ELBO}(x; Q, \theta) = \log p(x; \theta) - D_{\mathrm{KL}}(Q \| p_{z|x})`.
    - **On-screen English labels**: `Exact Gap` | `KL Divergence`

19. **`s19_elbo_reconstruction_vs_prior`** (`prose`)
    - **Stage**: Top single `g.tex` writes Eq. (11.15): `\mathrm{ELBO}(x; Q, \theta) = \mathbb{E}_{z \sim Q}[\log p(x|z; \theta)] - D_{\mathrm{KL}}(Q \| p_z)` with cyan reconstruction term and coral prior-regularization term. Below, a `cinema3d.ts` 3D saddle-free bowl of `\mathrm{ELBO}(Q, \theta)` over orthogonal axes `Q` and `\theta` animates alternating axis-aligned coordinate-ascent zigzags (E-step along `Q`, M-step along `\theta`) climbing steadily toward the summit.
    - **On-screen English labels**: `Data Likelihood` | `Prior Regularizer` | `Coordinate Ascent`

20. **`s20_latent_assumptions_and_diffusion`** (`prose`)
    - **Stage**: Clean geometric taxonomy spanning the stage. Left: a glowing 2-component belief split (`60% / 40%` evolving to `85% / 15%`) illustrating `Q_i` as current algorithmic belief over hidden `z`. Right: the ELBO core node radiates three clean `g.bezier` branches to `GMM`, `Variational Inference`, and `Diffusion Models` (showing a noisy-to-clean trajectory icon), emphasizing latent factorization as the shared structural engine.
    - **On-screen English labels**: `Latent Beliefs` | `Diffusion ELBO`

---

## Act 3 · GMM Revisited & Scaling EM to Variational Inference and VAEs (Scenes 21–30)

> Grounded in Lecture `[00:33:02–00:48:51]` and Notes Ch. 11.4–11.5 (pp. 160–166). Contains **Cotton-Paper Plate #2** (`s24_gmm_mstep_plate`, spaced 18 scenes / ~13 min after Plate #1) and **Question Scene #2** (`s28_reparameterization_question`, `holdFrames: 180` at `(960, 843)`). Signature visuals: live 2D GMM density-ratio posterior balance with 1000× prior shift, multivariate Gaussian quadratic gradient collapse, and a full VAE encoder-latent-decoder computational graph demonstrating the re-parameterization trick.

21. **`s21_gmm_estep_bayes`** (`prose`)
    - **Stage**: Two overlapping 2D Gaussian bell curves / contour ellipses (`\mu_1, \Sigma_1` in cyan, `\mu_2, \Sigma_2` in gold) with a query point `x^{(i)}` between them. Vertical density bars show `p(x^{(i)} | z^{(i)}=1)` vs `p(x^{(i)} | z^{(i)}=2)`, giving a `60% / 40%` normalized posterior. Then a prior weight dial scales `\phi_2` up sharply (`1000×` cluster size), linearly tilting the Bayes ratio bar strongly toward source 2. Single `g.tex` writes `w_j^{(i)} = p(z^{(i)}=j \mid x^{(i)}; \phi, \mu, \Sigma)`.
    - **On-screen English labels**: `Bayes E-Step` | `Prior Scaling`

22. **`s22_multivariate_gaussian_mstep`** (`prose`)
    - **Stage**: Pure black equation decomposition stage. The full multivariate Gaussian density `\mathcal{N}(x^{(i)}; \mu_j, \Sigma_j)` enters `\log`, smoothly splitting via color-coded brackets into three clean additive layers: dim slate normalization constant `-\frac{d}{2}\log(2\pi) - \frac{1}{2}\log|\Sigma_j|`, bright cyan quadratic Mahalanobis term `-\frac{1}{2}(x^{(i)}-\mu_j)^T \Sigma_j^{-1}(x^{(i)}-\mu_j)`, and warm gold mixing term `\log \phi_j - \log w_j^{(i)}`.
    - **On-screen English labels**: `Log-Gaussian Split` | `Mahalanobis Term`

23. **`s23_mean_and_covariance_updates`** (`prose`)
    - **Stage**: Left column animates taking `\nabla_{\mu_\ell}` of the cyan quadratic form: non-`\mu_\ell` terms fade smoothly to `0`, leaving `\sum_{i=1}^n w_\ell^{(i)} \Sigma_\ell^{-1}(x^{(i)} - \mu_\ell) = 0`; a glowing emerald `\Sigma_\ell` left-multiplier sweeps across and cancels `\Sigma_\ell^{-1}` cleanly, yielding `\mu_\ell := \frac{\sum_i w_\ell^{(i)} x^{(i)}}{\sum_i w_\ell^{(i)}}`. Right side displays the updated cluster centroid snapping to the weighted barycenter and its covariance ellipse reshaping via the weighted outer product `\Sigma_j`.
    - **On-screen English labels**: `Full-Rank Cancel` | `Weighted Mean`

24. **`s24_gmm_mstep_plate`** (`reveal` · **Archival Cotton-Paper Plate #2**)
    - **Stage**: Smooth fade onto 300gsm archival cotton paper (`g.paper`, `x ∈ [130, 1790], y ∈ [95, 855]`, `PAPER_INK` palette + soft ochre watercolor simplex triangle `\sum_{j=1}^k \phi_j = 1` on right, `g.booktabsRule` rules, footer `Ma & Ng, CS229 Notes, Ch. 11.4, pp. 161–162`). Left column lays out the clean 4-line constrained Lagrangian derivation: `\mathcal{L}(\phi) = \sum_{i,j} w_j^{(i)}\log\phi_j + \beta(\sum_j \phi_j - 1)`, `\frac{\partial \mathcal{L}}{\partial \phi_j} = \frac{\sum_i w_j^{(i)}}{\phi_j} + \beta = 0`, summing over `j` gives `-\beta = n`, concluding `\phi_j := \frac{1}{n}\sum_{i=1}^n w_j^{(i)}` (zero CJK anywhere on plate).
    - **On-screen English labels**: `Simplex Constraint` | `Lagrangian Derivation`

25. **`s25_when_exact_posterior_breaks`** (`prose`)
    - **Stage**: Return to `#000000` canvas. A glowing standard Gaussian sphere `z \sim \mathcal{N}(0, I_k)` on the left passes through a multi-layer neural network decoder `g(z; \theta)` (animated cyan nodes and curved nonlinear manifold warp in `cinema3d.ts`), outputting a twisted nonlinear surface in `\mathbb{R}^d` surrounded by isotropic noise `\sigma^2 I_d`. Reversing the arrow to compute `p(z | x; \theta)` hits a glowing coral integral barrier `\int p(x|z;\theta)p(z)\,dz`.
    - **On-screen English labels**: `Neural Decoder g(z; \theta)` | `Intractable Posterior`

26. **`s26_variational_family_and_mean_field`** (`prose`)
    - **Stage**: Geometric distribution-space visualization (pure black canvas). A glowing coral star marks the intractable true posterior `p_{z|x}` outside a smooth translucent emerald manifold representing the tractable variational family `\mathcal{Q}`. A projection ray drops from `p_{z|x}` to the closest point `Q^* \in \mathcal{Q}` minimizing `D_{\mathrm{KL}}(Q \| p_{z|x})`, paired with Eq. (11.20) `\max_{Q\in\mathcal{Q}}\max_\theta \mathrm{ELBO}(Q,\theta)` and a factorized mean-field product diagram `Q_i(z) = \prod_{m=1}^k Q_i^m(z_m)`.
    - **On-screen English labels**: `Variational Family` | `Mean-Field`

27. **`s27_vae_encoder_decoder`** (`prose`)
    - **Stage**: Clean left-to-right Variational Auto-Encoder architecture drawn purely with geometric vector layers and `g.zoomRibbon` streams (no boxes/cards): input `x^{(i)}` flows into twin encoder networks `q(x^{(i)}; \phi)` (cyan mean vector) and `v(x^{(i)}; \psi)` (gold diagonal std vector), defining `Q_i = \mathcal{N}(q, \mathrm{diag}(v)^2)`; latent sample `z^{(i)}` flows into decoder `g(z^{(i)}; \theta)` reconstructing `x^{(i)}`. Below, three parallel gradient ascent arrows update `(\theta, \phi, \psi)` jointly.
    - **On-screen English labels**: `Encoder (q, v)` | `Decoder g` | `Joint SGA`

28. **`s28_reparameterization_question`** (`question` · **Question #2 · 180f Golden Countdown Ring**)
    - **Stage**: Focused view of the VAE backpropagation path (`y ∈ [130, 740]`). From the ELBO node on the right, a bright emerald backward gradient arrow passes unobstructed into decoder `\theta` (`\nabla_\theta \mathbb{E}_{Q_i} = \mathbb{E}_{Q_i}\nabla_\theta`). On the left, a coral backward gradient arrow `\nabla_{\phi,\psi}` collides with a pulsing stochastic sampling node `z^{(i)} \sim \mathcal{N}(q(x;\phi), \mathrm{diag}(v(x;\psi))^2)` and stops dead. Equation `\nabla_\phi \mathbb{E}_{z \sim Q_\phi}[f] \neq \mathbb{E}_{z \sim Q_\phi}[\nabla_\phi f]` sits cleanly above `(960, 843)`. Countdown ring runs for `180f` post-speech.
    - **On-screen English labels**: `Stochastic Bottleneck` | `Blocked Gradient`

29. **`s29_reparameterization_trick_reveal`** (`reveal`)
    - **Stage**: The blocked stochastic node splits cleanly into two parts: a parameter-free gold noise cloud `\xi^{(i)} \sim \mathcal{N}(0, I_k)` entering from above as a side-branch, feeding into a deterministic linear arithmetic node `z^{(i)} = q(x^{(i)}; \phi) + v(x^{(i)}; \psi) \odot \xi^{(i)}`. Instantly, the emerald backpropagation arrow flows right through `+` and `\odot` all the way back into `\phi` and `\psi`! Single `g.tex` displays Eq. (11.24)–(11.25).
    - **On-screen English labels**: `Re-Parameterization` | `Differentiable Path`

30. **`s30_bridge_probabilistic_to_pca`** (`prose`)
    - **Stage**: Elegant geometric pivot. Left half dims the probabilistic density contours (`GMM -> EM -> VAE`) to warm low-alpha memory; a crisp glowing light beam sweeps rightward across a high-dimensional 3D point cloud (`cinema3d.ts`), stripping away density bells to reveal a razor-sharp 2D linear plane slicing right through the point cloud's maximal spread.
    - **On-screen English labels**: `Probabilistic Models` | `Linear Subspace`

---

## Act 4 · Principal Components Analysis — Intuition, Preprocessing & Orthogonal Projection (Scenes 31–40)

> Grounded in Lecture `[00:48:52–01:02:20]` and Notes Ch. 12 (pp. 167–170). All 10 scenes on pure `#000000` velvet black. Contains **Question Scene #3** (`s36_uncentered_pca_question`, `holdFrames: 180` at `(960, 843)`). Signature visuals: Chris Ré's city-vs-highway MPG automobile scatter plot, RC helicopter pilot skill-vs-enjoyment correlation, live centering translation & unit-scaling deformation, and the Pythagorean right-triangle duality between projected variance and perpendicular residuals.

31. **`s31_pca_workhorse_intro`** (`prose`)
    - **Stage**: `cinema3d.ts` spinning 3D scatter cloud of high-dimensional data compressing cleanly onto a glowing 2D screen, branching into four subtle minimal icon arcs (visualization plot, feature vector, compressed code, denoised curve) with zero boxes or cards.
    - **On-screen English labels**: `Principal Components` | `Thin PCA`

32. **`s32_cars_city_highway_mpg`** (`prose`)
    - **Stage**: Crisp 2D coordinate plane (`x`: `City MPG`, `y`: `Highway MPG`). Data points populate along a bright diagonal strip: coral points in lower-left (`SUVs & Trucks`), cyan points in center (`Economy`), emerald points in upper-right (`Hybrids`), with subtle scatter perpendicular to the diagonal. A faint glowing diagonal trend line shimmers through the swarm.
    - **On-screen English labels**: `City MPG` | `Highway MPG` | `Hybrids`

33. **`s33_redundant_features_and_pilots`** (`prose`)
    - **Stage**: Twin clean geometric panels on black canvas (no card frames). Left: `mph` vs `kph` points hugging an almost exact straight line `y = 1.609x` with tiny rounding jitter (collapsing `d -> d - 1`). Right: RC helicopter pilot scatter (`x_1`: `Skill`, `x_2`: `Enjoyment`) stretching tightly along diagonal axis `u_1` (`Piloting Karma`) with tiny orthogonal noise ticks along `u_2`.
    - **On-screen English labels**: `mph vs kph` | `Skill vs Enjoyment`

34. **`s34_principal_axes_u1_u2`** (`prose`)
    - **Stage**: Returning to the automobile cloud, two perpendicular unit vectors `u_1` (bright gold, along overall fuel efficiency) and `u_2` (bright cyan, perpendicular highway-city contrast) rotate cleanly into alignment with the data. A single point `x` projects onto both axes showing `x = \alpha_1 u_1 + \alpha_2 u_2`; on the right, a bar of `1000` coordinate ticks smoothly truncates to the leading `10` brightest bars.
    - **On-screen English labels**: `Orthonormal Basis` | `Truncation`

35. **`s35_centering_to_origin`** (`prose`)
    - **Stage**: The diagonal car scatter cloud sits initially out in the positive first quadrant around mean vector `\mu` (glowing gold crosshair). An animation smoothly computes `\mu = \frac{1}{n}\sum_{i=1}^n x^{(i)}` and glides every single point rigidly by `-\mu` straight onto the origin `(0, 0)`, locking the new crosshair cleanly at zero.
    - **On-screen English labels**: `Empirical Mean` | `Zero-Mean Shift`

36. **`s36_uncentered_pca_question`** (`question` · **Question #3 · 180f Golden Countdown Ring**)
    - **Stage**: Upper canvas (`y ∈ [130, 740]`) resets the elongated diagonal cloud far out in the first quadrant (`(50, 50)`) without subtracting `\mu`. A dashed unit vector `u` pivots around the origin `(0, 0)` sweeping across angles, displaying two candidate directions: one aligned parallel to the cloud's narrow diagonal spread vs one pointing straight from `(0, 0)` toward the cloud's center `\mu`. Single `g.tex` shows `\max_{\|u\|=1} \frac{1}{n}\sum_i (u^T x^{(i)})^2`. Bottom `(960, 843)` completely clear for the `180f` golden countdown ring post-speech.
    - **On-screen English labels**: `Uncentered Cloud` | `Direction of u_1`

37. **`s37_centering_and_scaling_pitfalls`** (`reveal`)
    - **Stage**: Left: the sweeping vector snaps directly onto the coral arrow aimed straight from `(0, 0)` to the cluster mean `\mu`, exposing the uncentered failure mode cleanly before snapping the cloud back to the origin. Right: a dramatic scale-distortion comparison where stretching the horizontal axis from `miles` to `feet` (`5280×`) flattens the cloud into a razor-thin horizontal line until dividing by `\sigma_j` restores balanced unit-variance geometry (`x_j^{(i)} \leftarrow (x_j^{(i)} - \mu_j)/\sigma_j`).
    - **On-screen English labels**: `Mean Bias Trap` | `Unit Normalization`

38. **`s38_closest_point_on_line`** (`prose`)
    - **Stage**: Geometric proof on pure black canvas. Left: unit vector `u_1` defines glowing line `\{t u_1 : t \in \mathbb{R}\}`; a point `x` floats above while a candidate bead `\alpha u_1` slides along the line dragging a taut elastic distance segment `\|x - \alpha u_1\|_2`, snapping into a crisp right-angle square when `\alpha = u_1^T x`. Right: clean 3-line calculus derivation expanding `\|x - \alpha u_1\|_2^2 = \|x\|_2^2 + \alpha^2\|u_1\|_2^2 - 2\alpha u_1^T x` and differentiating in `\alpha` to zero.
    - **On-screen English labels**: `Closest Point` | `Orthogonal Foot`

39. **`s39_subspace_projection_and_residuals`** (`prose`)
    - **Stage**: `cinema3d.ts` 3D perspective stage! Two orthonormal basis vectors `u_1, u_2` span a translucent cyan 2D plane through the origin in `\mathbb{R}^3`. A floating cloud of 3D points `x^{(i)}` drops crisp perpendicular coral residual sticks straight onto their glowing emerald footprints `\hat{x}^{(i)} = (u_1^T x^{(i)}) u_1 + (u_2^T x^{(i)}) u_2` on the plane, demonstrating coordinate decoupling via `u_i^T u_j = 0`.
    - **On-screen English labels**: `k-Dim Subspace` | `Residuals`

40. **`s40_variance_equals_residual_duality`** (`reveal`)
    - **Stage**: Iconic 3B1B Pythagorean visualization! For a centered point `x^{(i)}` and rotating line `u`, a luminous right triangle connects origin `0`, projection `(u^T x^{(i)})u`, and `x^{(i)}`. The hypotenuse `\|x^{(i)}\|_2^2` stays locked in white, while the emerald projection leg and coral residual leg trade squared length continuously as `u` rotates — mirrored live by a constant-sum stacked bar (`Projected Variance + Residual Error = Constant`), proving max projected variance `\iff` min squared residual!
    - **On-screen English labels**: `Pythagorean Identity` | `Constant Energy`

---

## Act 5 · Spectral Theorem, Covariance Eigenvectors & Spectral Stability (Scenes 41–50)

> Grounded in Lecture `[01:02:20–01:16:37]` and Notes Ch. 12 (pp. 170–172). All 10 scenes on pure `#000000` velvet black. Contains **Question Scene #4** (`s47_tied_eigenvalues_question`, `holdFrames: 180` at `(960, 843)`). Signature visuals: factoring `\frac{1}{n}\sum (u^T x^{(i)})^2` into `u^T \Sigma u`, symmetric matrix eigendecomposition `U \Lambda U^T` morphing circles into tilted ellipses, diagonalizing the quadratic form to `\sum \lambda_j \alpha_j^2`, and visualizing eigengap rotational instability when `\lambda_1 \approx \lambda_2`.

41. **`s41_variance_objective_to_covariance`** (`prose`)
    - **Stage**: Crisp algebraic morph centered on black canvas. `\frac{1}{n}\sum_{i=1}^n (x^{(i)T} u)^2` expands into `\frac{1}{n}\sum_{i=1}^n u^T x^{(i)} x^{(i)T} u`, then `u^T` glides cleanly left and `u` glides right to reveal `u^T \!\left(\frac{1}{n}\sum_{i=1}^n x^{(i)} x^{(i)T}\right)\! u = u^T \Sigma u`. Beneath `\Sigma`, a glowing symmetric `d \times d` matrix heatmap pulses with symmetric off-diagonal mirrors.
    - **On-screen English labels**: `Quadratic Form` | `Covariance \Sigma`

42. **`s42_spectral_theorem_symmetric`** (`prose`)
    - **Stage**: Visual matrix factorization `\Sigma = U \Lambda U^T`: a symmetric matrix square smoothly decomposes into three clean geometric tiles — orthonormal column block `U` (with perpendicular unit arrows verifying `U^T U = I`), bright gold diagonal stripe `\Lambda = \mathrm{diag}(\lambda_1 \ge \lambda_2 \ge \dots \ge \lambda_d \ge 0)`, and transposed `U^T`. Below, verifying `\Sigma u_i = \lambda_i u_i` writes cleanly in single `g.tex`.
    - **On-screen English labels**: `Spectral Theorem` | `Sorted Eigenvalues`

43. **`s43_level_sets_and_ellipses`** (`prose`)
    - **Stage**: Pure 3B1B linear transformation animation. A unit circle of vectors `\{u : \|u\|_2 = 1\}` starts with equal eigenvalues `(\lambda_1 = \lambda_2 = 1)` as a crisp cyan circle, then smoothly stretches and rotates under `\Sigma = U \Lambda U^T` into a tilted gold ellipse whose orthogonal principal axes align identically with eigenvectors `u_1, u_2`, echoing the GMM covariance level sets from Act 1.
    - **On-screen English labels**: `Unit Circle` | `Eigenvector Axes`

44. **`s44_quadratic_form_diagonalized`** (`prose`)
    - **Stage**: Expanding unit vector `u = \sum_{j=1}^d \alpha_j u_j` (`\sum \alpha_j^2 = 1`) smoothly transforms the dense quadratic product `u^T \Sigma u` into `\alpha^T \Lambda \alpha = \sum_{j=1}^d \lambda_j \alpha_j^2`. Off-diagonal matrix entries dim away cleanly, leaving only glowing diagonal weights `\lambda_j` paired with simplex weights `\alpha_j^2` summing to `1`.
    - **On-screen English labels**: `Eigenbasis Change` | `Weighted Sum`

45. **`s45_principal_eigenvector_maximizer`** (`reveal`)
    - **Stage**: Interactive-style bar balance on black canvas: descending eigenvalue pillars `\lambda_1 > \lambda_2 > \dots > \lambda_d` stand in cyan while movable gold probability mass bars `\alpha_j^2` (total mass `1.0`) pour completely into column 1 (`\alpha_1^2 = 1`), lifting the total weighted sum to its strict ceiling `\lambda_1`. Right side writes the equivalent Lagrange multiplier equation `\Sigma u = \lambda u` (`\max u^T \Sigma u` s.t. `u^T u = 1`).
    - **On-screen English labels**: `Maximum at u_1` | `\Sigma u = \lambda u`

46. **`s46_topk_basis_and_coordinates`** (`prose`)
    - **Stage**: Top-`k` orthonormal eigenvectors `u_1, \dots, u_k` stack into a glowing `d \times k` projection matrix `U_k`, projecting high-dimensional column vector `x^{(i)} \in \mathbb{R}^d` via inner-product ribbons into compact coordinate column `y^{(i)} = [u_1^T x^{(i)}, \dots, u_k^T x^{(i)}]^T \in \mathbb{R}^k`. Single `g.tex` confirms `\max \sum_i \|y^{(i)}\|_2^2`.
    - **On-screen English labels**: `Top-k Basis` | `Reduced Vector y`

47. **`s47_tied_eigenvalues_question`** (`question` · **Question #4 · 180f Golden Countdown Ring**)
    - **Stage**: Upper canvas (`y ∈ [130, 740]`) compares two covariance ellipses side by side: left shows clearly separated `\lambda_1 = 1.0 > \lambda_2 = 0.5` with a rock-steady locked gold axis `u_1`; right smoothly morphs `\lambda_2` up until `\lambda_1 = \lambda_2 = 1.0`, turning the ellipse into a perfectly circular disk while candidate orthogonal axes spin ambiguously inside the circle. Bottom `(960, 843)` remains clear for the `180f` golden countdown ring post-speech.
    - **On-screen English labels**: `Separated Spectrum` | `Tied Eigenvalues`

48. **`s48_eigengap_and_instability`** (`reveal`)
    - **Stage**: Dramatic demonstration of Chris Ré's instability warning. On a near-circular noisy point cloud (`\lambda_1 \approx \lambda_2`), resampling a handful of tiny data perturbations causes the computed principal axes `(u_1, u_2)` to jump wildly by `45°`–`80°`, scrambling the coordinate projection fed into a fixed linear classifier boundary on the right. Then widening the spectral gap `\lambda_k \gg \lambda_{k+1}` locks the subspace rock-solid across resamples.
    - **On-screen English labels**: `Rotational Instability` | `Spectral Gap`

49. **`s49_trace_explained_variance`** (`prose`)
    - **Stage**: Visual matrix trick! A huge `d \times d` covariance matrix `\Sigma` glows purely along its main diagonal `\Sigma_{11}, \dots, \Sigma_{dd}` while off-diagonals stay dim, summing directly into `\mathrm{tr}(\Sigma) = \sum_{j=1}^d \lambda_j`. Above it, only the top `k = 3` thin eigenvectors light up to form the exact explained-variance ratio `\frac{\sum_{j=1}^k \lambda_j}{\mathrm{tr}(\Sigma)}` without ever solving the full `d \times d` eigensystem.
    - **On-screen English labels**: `Matrix Trace` | `Explained Variance`

50. **`s50_scree_tailoff_and_subspace`** (`prose`)
    - **Stage**: Crisp eigenvalue scree curve plotting `\lambda_1, \lambda_2, \dots, \lambda_d`: the first five pillars tower in bright cyan/gold capturing `>95%` of total energy, then plunge sharply into a long flat coral noise tail near zero. Right side shows a `cinema3d.ts` high-dimensional scatter tightening onto a thin glowing signal ribbon, illustrating why low-rank subspace compression sharpens inference.
    - **On-screen English labels**: `Scree Curve` | `Signal vs Noise Tail`

---

## Act 6 · PCA Applications, Eigenfaces & Unifying Unsupervised Learning (Scenes 51–60)

> Grounded in Lecture `[01:16:38–01:19:59]` and Notes Ch. 12 (pp. 171–172) & Ch. 11–12 synthesis. Contains **Cotton-Paper Plate #3** (`s57_unsupervised_duality_plate`, spaced 33 scenes / ~24 min after Plate #2); all other 9 scenes on pure `#000000` velvet black. Signature visuals: 100×100 = 10,000-pixel Eigenfaces vectorization & eigenspace retrieval distance, signal denoising reconstruction, archival duality plate unifying EM and PCA, and a clean cocktail-party waveform bridge into ICA.

51. **`s51_compression_and_visualization`** (`prose`)
    - **Stage**: Left: a dense 50-bar feature vector `x^{(i)} \in \mathbb{R}^{50}` compresses smoothly through `U_k^T` into a slim 2-coordinate pair `y^{(i)} \in \mathbb{R}^2`. Right: those compressed 2D coordinates populate a clean scatter map of automobiles where distinct clusters (SUVs, sedans, hybrids) emerge visually in glowing cyan, emerald, and gold dots.
    - **On-screen English labels**: `Compression` | `2D Visualization`

52. **`s52_preprocessing_and_vc_dimension`** (`prose`)
    - **Stage**: Clean pipeline diagram (pure geometric flow, no cards): raw high-dimensional input `\mathbb{R}^d` shrinks through training-fitted PCA `U_k` into `\mathbb{R}^k` feeding a crisp linear separating hyperplane. Below, an animated complexity bar contrasts high VC dimension overfitting wiggle in `\mathbb{R}^d` against a smooth low-VC linear margin in `\mathbb{R}^k`, with a small gold `Train-Fit Only` lock badge on `U_k`.
    - **On-screen English labels**: `Supervised Preprocessing` | `Lower VC Dim`

53. **`s53_denoising_signal_vs_noise`** (`prose`)
    - **Stage**: A clean sinusoidal / structured geometric signal embedded in a noisy 3D point cloud (`cinema3d.ts`) is heavily perturbed by isotropic coral noise spikes. Projecting onto the top-`k` cyan subspace and mapping back via `U_k U_k^T x^{(i)}` smoothly snaps every scattered noisy point right back onto the crisp underlying signal manifold, stripping away orthogonal noise energy.
    - **On-screen English labels**: `Noisy Input` | `Subspace Denoising`

54. **`s54_eigenfaces_setup`** (`number`)
    - **Stage**: Procedural geometric portrait matrix (`100 \times 100` luminance pixel grid drawn natively in grayscale luminance steps `0..255`, no external bitmap) unrolls cleanly column-by-column into a tall glowing `10,000`-dimensional column vector `x^{(i)} \in \mathbb{R}^{10000}`. Subtracting a ghosted average face template centers the pixel vectors cleanly without per-pixel variance rescaling, displaying `100 \times 100 = 10{,}000` in crisp `g.tex`.
    - **On-screen English labels**: `100 × 100 Grid` | `10,000-Dim Vector`

55. **`s55_eigenfaces_retrieval`** (`prose`)
    - **Stage**: Leading eigenface basis templates (procedurally rendered soft shaded luminance patterns `u_1, u_2, u_3, u_4`) recombine linearly to reconstruct a clean denoised portrait `y^{(i)} \in \mathbb{R}^k` while lighting jitter vanishes in the discarded tail. On the right, portraits map to points in compact 3D eigenspace (`cinema3d.ts`), where a glowing gold Euclidean caliper measures `\|y^{(i)} - y^{(j)}\|_2` to retrieve the closest matching face instantly.
    - **On-screen English labels**: `Eigenfaces Basis` | `Eigenspace Retrieval`

56. **`s56_pca_assumptions_vs_em`** (`prose`)
    - **Stage**: Balanced two-wing pure geometric canvas comparing inductive assumptions. Left wing: elliptical Gaussian clouds with hidden latent nodes `z^{(i)}` (`EM: Latent Probabilistic Model`). Right wing: an elongated 3D point ribbon snapped tightly onto a clean orthogonal flat sheet with a wide spectral gap bar (`PCA: Separated Linear Subspace`). A subtle central balance fulcrum highlights assumption-model alignment.
    - **On-screen English labels**: `Latent Gaussians` | `Linear Subspace`

57. **`s57_unsupervised_duality_plate`** (`reveal` · **Archival Cotton-Paper Plate #3**)
    - **Stage**: Smooth fade onto 300gsm archival cotton paper (`g.paper`, `x ∈ [130, 1790], y ∈ [95, 855]`, `PAPER_INK` palette with twin subtle cobalt/ochre watercolor washes and `g.booktabsRule` central divider, footer `Ma & Ng, CS229 Notes, Ch. 11–12, pp. 154–172`). Left column inscribes Probabilistic Inference: `\log p(x;\theta) = \mathrm{ELBO}(x;Q,\theta) + D_{\mathrm{KL}}(Q\|p_{z|x})` plus VAE re-parameterization `z = q(x;\phi) + v(x;\psi)\odot\xi`. Right column inscribes Geometric Projection: `\max_{\|u\|=1} u^T\Sigma u = \lambda_1` `\iff` `\min_U \sum_i \|x^{(i)} - UU^T x^{(i)}\|_2^2` (zero CJK anywhere on plate).
    - **On-screen English labels**: `Probabilistic EM & VAE` | `Geometric PCA`

58. **`s58_missing_data_and_practical_checklist`** (`prose`)
    - **Stage**: Return to `#000000` canvas. Two clean minimal vertical geometric icon tracks (zero boxes/cards): left cyan track for EM (`Factorization -> Log-Likelihood Check -> Multi-Start Restarts` showing 3 starting paths on a bumpy curve), right emerald track for PCA (`Center -> Scale Units -> Check Eigengap -> Impute Missing` showing a missing matrix entry cleanly estimated instead of dropped).
    - **On-screen English labels**: `EM Practice` | `PCA Practice`

59. **`s59_from_em_to_modern_generative_ai`** (`prose`)
    - **Stage**: Sweeping horizontal mathematical lineage across `#000000` space: upper gold-cyan thread flows smoothly from `1977 EM` -> `ELBO & KL` -> `2013 VAE` -> `Diffusion Models`; lower emerald thread flows from `Spectral Theorem` -> `PCA & Eigenfaces` -> `Low-Rank & Representation Geometry`. Both timelines converge toward a luminous frontier constellation on the right.
    - **On-screen English labels**: `EM -> VAE -> Diffusion` | `Spectral Geometry`

60. **`s60_unsupervised_finale_bridge`** (`prose`)
    - **Stage**: Calm closing synthesis. The two workhorse emblems — soft Gaussian ellipses (EM) and orthogonal covariance eigenvectors (PCA) — settle gracefully to the left. On the right, two non-orthogonal overlapping acoustic speech waveforms mix through `x = A s` and begin teasing apart along independent non-orthogonal directions, silently foreshadowing Independent Components Analysis (ICA) as the stage fades cleanly to pure velvet black.
    - **On-screen English labels**: `EM & PCA` | `Independent Sources`
