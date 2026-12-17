# Storyboard · CS229 L12 (Diffusion Models I: Forward/Reverse Diffusion & Variational ELBO)

> **Format & Delivery**: 6 Acts · 60 Scenes (`s01..s60`) · 60 fps · **CS229 Master Edition English Professor Narration `gemini:Orus`** (`Vertex AI global · gemini-3.8-flash-tts`, ~155 wpm, `6,861` English words, ~44.3 min `master`) + **100% Pure-English Zero-CJK Canvas (`on_screen_terms: "en"`)** + External Bilingual Subtitles (`subtitle_mode: "external"`, `--no-subtitles` clean master + post-render Cloud STT `.en.srt` / `.zh.srt` / `.zh.vtt` soft-mux). 100% grounded in **Stanford CS229 Spring 2026 Lecture 11 (Tengyu Ma)** (`01:22:20` · 2,562 lines) and official Spring 2026 `main_notes.pdf` Chapter 14 (§14.1–§14.3 pp. 180–188, §14.4 pp. 188–190), Chapter 11 (§11.2 Eqs. 11.9–11.10 p. 157), and Appendix A (Lemmas A.1.2–A.1.4 pp. 266–268).
>
> **True 3B1B v4 Visual Constitution (Locked · One-Pass Gold)**:
> - **ZERO On-Screen CJK (`[V4-NO-ON-SCREEN-CJK]`)**: No Chinese characters anywhere on the 1920×1080 canvas or inside any 300gsm archival cotton-paper plate. Only pure geometric/3D math visuals, single-call `g.tex(...)` equations, and ultra-sparse 1–3 English word labels.
> - **Zero-Jitter Locked 2D Camera (`[V4-BREATHE-JITTER]`)**: `breatheCam()` locked at `ampScale = 0, ampY = 0` (`60-frame static-shimmer = 0`); 4× hinting-free supersampled text engine (`draw.ts`).
> - **Zero Clutter & Hard Bans (`[V4-TEXT-CLUTTER]`)**: No top slide headers/pills, no bottom 3-column summary banners, no `g.glass()`, no `bilingualAnchor()`, no prose sentences (`> 48 chars`) outside archival plates, no horizontal `g.tex` concatenation, no overlapping same-slot swaps (use `phaseSwap`), no non-zero `write:` floors, safe margins `x ∈ [48, 1872]`, and absolute black clearance `y = 890..1080` (`y <= 880` for all graphic/text bottoms).
> - **Exactly 3 Archival 300gsm Cotton-Paper Derivation Plates (`g.paper` + `PAPER_INK`)**:
>   1. **Plate #1 · `s07`** (Act 1, ~4.7 min): Forward Diffusion Markov Chain & Covariance Recursion (`Ma & Ng, CS229 Notes, §14.1, pp. 180–182, Eqs. 14.1–14.4`)
>   2. **Plate #2 · `s28`** (Act 3, ~20.3 min; spacing `21` scenes ≈ `15.6 min >> 5 min`): Reverse Parameterization & Anderson Reverse-Time SDE (`Anderson 1982; Ma & Ng, CS229 Notes, §14.2 & §14.4, pp. 183–184, 188–189`)
>   3. **Plate #3 · `s54`** (Act 6, ~39.5 min; spacing `26` scenes ≈ `19.2 min >> 5 min`): Variational ELBO Collapse to Noise Prediction (`Ho et al. 2020; Ma & Ng, CS229 Notes, §14.3, pp. 186–188, Eqs. 14.22–14.28`)
> - **4 Question Scenes (`kind: "question"`, `holdFrames: 180` / `3.0s` `#FFD43B` arc at `(960, 843)` starting strictly after speech ends)**: **`s13`** (Act 2), **`s25`** (Act 3), **`s40`** (Act 4), **`s50`** (Act 5).

---

## Act 1 · Generative Modeling & The Forward Diffusion Chain (`s01..s10`)

> Primary anchor: Transcript `[00:00:05–00:13:36]` + `main_notes.pdf` §14.1 pp. 180–182 (Eqs. 14.1–14.4, Fig. 14.1). Contains **Cotton-Paper Plate #1 (`s07`)**. Visual signature: `cinema3d.ts` 3D data-manifold-to-Gaussian cloud dissolution and 3D covariance ellipsoid linearly morphing into the unit sphere.

1. **`s01`** (`prose`)
   - **Visual Stage**: Pure `#000000` velvet canvas. Left-center: an EM/ELBO glowing gold ring gracefully unfurls four cyan/mint `g.bezier` filaments feeding four minimalist vector domains — crisp pixel grid (Images), rolling frame strip (Video), articulated 3D robot arm trajectory (Robotics VLA), and a parallel block of glowing token tiles pulsing simultaneously against a dim sequential autoregressive chain (Parallel Language). Bottom `y = 890..1080` completely clear.
   - **On-Screen Terms (`en`)**: Diffusion Models | Images · Video · VLA · Parallel LM

2. **`s02`** (`prose`)
   - **Visual Stage**: Left half shows a clean supervised arrow `x → y` dimming softly as the right half expands into a `cinema3d.ts` 3D multimodal probability landscape `p_{\text{data}}(x)` over $\mathbb{R}^d$ with luminous cyan sample dots popping out of peaks. Along a minimal horizontal timeline strip (`y = 780`), older faint nodes `GANs · VAEs` recede as three bright gold milestones illuminate: `2015 Sohl-Dickstein`, `2020 DDPM (Ho et al.)`, `2021 Score SDE (Song et al.)`.
   - **On-Screen Terms (`en`)**: Generative Modeling | p_data(x)

3. **`s03`** (`prose`)
   - **Visual Stage**: Full-width horizontal Markov chain choreography (`y = 440`): on the right sits a dense high-entropy white-noise pixel field `x_T \sim \mathcal{N}(0, I)`; glowing cyan reverse arrows labeled by single-call `g.tex("p_\\theta(x_{t-1} \\mid x_t)")` step leftward through five progressive canvas snapshots — pure static → low-frequency nebula → crisp geometric silhouette contours → clean high-contrast vector portrait `x_0`.
   - **On-Screen Terms (`en`)**: Reverse Denoising | x_T → x_0

4. **`s04`** (`prose`)
   - **Visual Stage**: Mirror-symmetry reveal of Fig. 14.1 (`main_notes.pdf` p. 181). The lower cyan reverse chain `p_\theta` stays visible at `0.35` opacity while an upper coral/gold forward chain `q(x_t \mid x_{t-1})` draws cleanly from left (`x_0`) to right (`x_T`), progressively injecting fine stochastic speckles into each node until reaching spherical noise. Single-call centered `g.tex("x_0 \\xrightarrow{\\;q\\;} x_1 \\xrightarrow{\\;q\\;} \\cdots \\xrightarrow{\\;q\\;} x_T")`.
   - **On-Screen Terms (`en`)**: Forward Process q | Reverse Model p_theta

5. **`s05`** (`prose`)
   - **Visual Stage**: Zoom into a single transition link `x_{t-1} → x_t`. A glowing vector `x_{t-1}` in a 2D plane contracts slightly along its ray by `\sqrt{1 - \beta_t}` (gold scale bracket), then a faint isotropic cyan Gaussian halo of radius `\sqrt{\beta_t}` blooms around the tip and draws a jitter vector `\sqrt{\beta_t}\,\epsilon_t` landing at `x_t`. Top-center single-call `g.tex("x_t = \\sqrt{1 - \\beta_t}\\,x_{t-1} + \\sqrt{\\beta_t}\\,\\epsilon_t,\\quad \\epsilon_t \\sim \\mathcal{N}(0, I)")`; subtle scale tick `\beta_t \in [10^{-4}, 10^{-2}]`.
   - **On-Screen Terms (`en`)**: One-Step Noise | \beta_t \in (0, 1)

6. **`s06`** (`prose`)
   - **Visual Stage**: Clean dual-zone mathematical notation table on pure black (no boxes, thin hairline dividers). Top single-call `g.tex("q(x_t \\mid x_{t-1}) = \\mathcal{N}\\!\\left(x_t;\\; \\sqrt{1-\\beta_t}\\,x_{t-1},\\; \\beta_t I\\right)")` highlights the variance slot `\beta_t` (not `\beta_t^2`) in gold and evaluation argument `x_t;` in cyan; phase-swaps cleanly to `g.tex("\\mathrm{Law}_q(x_t \\mid x_{t-1}) = \\mathcal{N}\\!\\left(\\sqrt{1-\\beta_t}\\,x_{t-1},\\; \\beta_t I\\right)")` beside a subtle bell-curve point-evaluation vs full-density morph.
   - **On-Screen Terms (`en`)**: Density vs Law | Variance \beta_t

7. **`s07`** (`reveal` · **Archival Cotton-Paper Plate #1**)
   - **Visual Stage**: Smooth fade into **300gsm archival cotton-paper plate #1** (`g.paper(...)`, `x ∈ [140, 1780]`, `y ∈ [90, 845]`, subtle `g.watercolor` ochre/indigo edge wash, `PAPER_INK` deep charcoal/navy/crimson ink, zero CJK, crisp `g.booktabsRule` rules). Displays the complete §14.1 foundation in three cleanly spaced single-call `g.tex` equations: Eq. (14.1) forward density `q(x_t \mid x_{t-1})`, Eq. (14.3) recursion `x_t = \sqrt{\alpha_t}\,x_{t-1} + \sqrt{\beta_t}\,\epsilon_t` (`\alpha_t = 1 - \beta_t`), and Eq. (14.4) covariance update `\mathrm{Cov}(x_t) = \alpha_t\,\mathrm{Cov}(x_{t-1}) + \beta_t I`. Bottom-right archival signature: `Ma & Ng, CS229 Notes, §14.1, pp. 180–182`.
   - **On-Screen Terms (`en`)**: Forward Diffusion | Eqs. 14.1–14.4

8. **`s08`** (`prose`)
   - **Visual Stage**: Return smoothly to `#000000`. `cinema3d.ts` 3D unit covariance sphere (`\mathrm{Cov}(x_0) = I`) sits center-left: on each step, the sphere shrinks isotropically by factor `\alpha_t = 1 - \beta_t` (amber inner shell) while a translucent cyan noise shell of variance `\beta_t` expands around it, locking back to exact radius `1.0`! Right side derives single-call `g.tex("\\mathrm{Cov}(x_t) = (1-\\beta_t)\\mathrm{Cov}(x_{t-1}) + \\beta_t I")` with `I \mapsto (1-\beta_t)I + \beta_t I = I` glowing green.
   - **On-Screen Terms (`en`)**: Fixed Point I | Variance-Preserving

9. **`s09`** (`prose`)
   - **Visual Stage**: `cinema3d.ts` starts from a strongly elongated tilted 3D covariance ellipsoid (`\mathrm{Cov}(x_0) \neq I`, correlated pixel axes) on the left and morphs step-by-step into a perfect glowing sphere `I` on the right. Below (`y = 660`), a clean geometric chord connects point `\mathrm{Cov}(x_0)` to point `I`, with glowing ticks `\mathrm{Cov}(x_1), \mathrm{Cov}(x_2), \dots` marching strictly monotonically along the convex segment (`\alpha_t + \beta_t = 1`).
   - **On-Screen Terms (`en`)**: Convex Interpolation | \alpha_t + \beta_t = 1

10. **`s10`** (`prose`)
    - **Visual Stage**: `cinema3d.ts` renders a 2D multimodal banana/ring-shaped data cloud `p_{\text{data}}` (with normalized identity covariance) slowly blurring through `t = 0, 50, 200, 1000` into an isotropic Gaussian bell cloud — visually distinguishing covariance invariance from full distributional convergence. A bright gold direct arc leaps across the top from `x_0` straight to `x_t`, foreshadowing Act 2's closed-form unrolling.
    - **On-Screen Terms (`en`)**: Full Distribution | Direct Jump x_0 → x_t

---

## Act 2 · Unrolling the Forward Chain & Closed-Form Marginals (`s11..s20`)

> Primary anchor: Transcript `[00:13:50–00:29:00]` & `[00:33:27–00:35:40]` + `main_notes.pdf` §14.1 pp. 182–183 (Eqs. 14.5–14.10). Contains **Question Scene #1 (`s13`)**. Visual signature: live algebraic cascade unrolling + interactive exponential `\bar{\alpha}_t` decay curves + single-step teleportation vs 1,000-step staircase.

11. **`s11`** (`prose`)
    - **Visual Stage**: Pure black algebraic cascade (`y ∈ [150, 820]`). Single-call `g.tex` displays Eq. (14.6) `x_t = \sqrt{\alpha_t}\,x_{t-1} + \sqrt{1-\alpha_t}\,\epsilon_t`; `x_{t-1}` expands via smooth `phaseSwap` into Eq. (14.7) pulling out `\sqrt{\alpha_t \alpha_{t-1}}\,x_{t-2}` (cyan) and combining two independent noise vectors (gold); then expands one step further into Eq. (14.8) with three `\alpha` factors and three noise terms cascading cleanly downward.
    - **On-Screen Terms (`en`)**: Unrolling Recursion | Eqs. 14.6–14.8

12. **`s12`** (`prose`)
    - **Visual Stage**: The cascade telescopes into Eq. (14.9): clean data term `\sqrt{\bar{\alpha}_t}\,x_0` on the left (with `\bar{\alpha}_t = \prod_{s=1}^t \alpha_s` glowing cyan), and a horizontal fan of `t` weighted Gaussian bell curves on the right smoothly merging via convolution into one single spherical Gaussian bell `\kappa\,\hat{\epsilon}_t` (`\kappa` highlighted in warm gold).
    - **On-Screen Terms (`en`)**: Cumulative Product \bar{\alpha}_t | Gaussian Sum

13. **`s13`** (`question` · **Question Scene #1 · 180f Golden Countdown Arc**)
    - **Visual Stage**: Clean centered single-call `g.tex("x_t = \\sqrt{\\bar{\\alpha}_t}\\,x_0 + \\textcolor{#FFD43B}{\\kappa}\\,\\hat{\\epsilon}_t,\\quad \\hat{\\epsilon}_t \\sim \\mathcal{N}(0, I)")` at `y = 320`. Below (`y = 520`), a faint crossed-out long telescoping sum contrasts with a glowing cyan fixed-point badge `\mathrm{Cov}(x_0) = I \implies \mathrm{Cov}(x_t) = I`. Strict clearance kept around `(960, 843)`! No countdown arc during speech; on speech completion, canvas freezes and the `180f / 3.0s` `#FFD43B` arc sweeps cleanly around `(960, 843)`.
    - **On-Screen Terms (`en`)**: Unknown Scale \kappa | Covariance Invariance

14. **`s14`** (`reveal`)
    - **Visual Stage**: Crisp 3-line derivation unfolding cleanly from top to bottom via single-call aligned `g.tex`: `I = \bar{\alpha}_t I + \kappa^2 I \;\Longrightarrow\; \kappa^2 = 1 - \bar{\alpha}_t`, resolving directly into the boxed glowing centerpiece Eq. (14.5): `x_t = \sqrt{\bar{\alpha}_t}\,x_0 + \sqrt{1-\bar{\alpha}_t}\,\hat{\epsilon}_t`. Two complementary energy bars (`\bar{\alpha}_t` cyan + `1-\bar{\alpha}_t` coral) always sum rigidly to `1.00`.
    - **On-Screen Terms (`en`)**: \kappa^2 = 1 - \bar{\alpha}_t | Eq. 14.5

15. **`s15`** (`prose`)
    - **Visual Stage**: Two parallel horizontal tracks comparing noise variables. Top track: discrete independent step noises `\epsilon_1, \epsilon_2, \dots, \epsilon_T` shown as disconnected uncorrelated white-noise discs (`\text{i.i.d.}`). Bottom track: overlapping translucent brackets showing `\hat{\epsilon}_t` and `\hat{\epsilon}_{t+1}` sharing 99% of the same underlying `\epsilon_s` ingredients (correlated correlation bars glowing amber), yet each single slice projects cleanly to an identical `\mathcal{N}(0, I)` marginal bell curve.
    - **On-Screen Terms (`en`)**: Independent \epsilon_s | Correlated \hat{\epsilon}_t

16. **`s16`** (`number`)
    - **Visual Stage**: High-precision 2D coordinate plot (`t ∈ [0, 1000]`, `y ∈ [0, 1]`): cyan curve `\sqrt{\bar{\alpha}_t}` decays smoothly from `1.0` toward `0.0067` (with live readout highlighting `0.99^{1000} = 4.3 \times 10^{-5}`), while coral curve `\sqrt{1 - \bar{\alpha}_t}` rises mirror-like from `0` to `0.99998`. A vertical gold scanner glides across `t = 0 → 1000` simultaneously morphing a mini pixel-grid from crisp geometry to static.
    - **On-Screen Terms (`en`)**: T = 1000 | \bar{\alpha}_T → 0

17. **`s17`** (`prose`)
    - **Visual Stage**: `cinema3d.ts` 3D density stage: three completely different clean images `x_0^{(1)}, x_0^{(2)}, x_0^{(3)}` start at three distinct sharp spikes on the left plane (`t = 0`), then expand into three overlapping Gaussian clouds that converge identically onto the exact same centered standard normal dome `\mathcal{N}(0, I)` at `t = T`. Top single-call `g.tex("q(x_T \\mid x_0) \\to \\mathcal{N}(x_T;\\, 0, I)")` (Eq. 14.10).
    - **On-Screen Terms (`en`)**: Convergence to N(0, I) | Eq. 14.10

18. **`s18`** (`prose`)
    - **Visual Stage**: Contrast split on pure black (`y ∈ [180, 780]`): bottom dim track shows a slow 700-step sequential dotted crawl `x_0 → x_1 → \cdots → x_{700}`; upper bright cyan-gold parabolic teleportation arc (`g.bezier`) leaps directly from `x_0` straight to `x_{700}` in a single vectorized flash via Eq. (14.5), highlighting `O(1)` training sample synthesis.
    - **On-Screen Terms (`en`)**: Direct Sampling | t = 700 in 1 Step

19. **`s19`** (`prose`)
    - **Visual Stage**: Architectural symmetry comparison without boxes: upper diagram shows `VAE` with two glowing neural-network weight blocks (learned Encoder `q_\phi` + learned Decoder `p_\theta`); lower diagram shows `Diffusion` where the forward chain `q` is rendered as a crisp crystalline fixed clockwork/schedule (`0` learned parameters, frozen cyan gears) while 100% of neural network capacity glows gold solely on the reverse chain `p_\theta`.
    - **On-Screen Terms (`en`)**: Fixed Forward q | Learned Reverse p_theta

20. **`s20`** (`prose`)
    - **Visual Stage**: `cinema3d.ts` elevation contrast: left side shows a sheer vertical cliff from pure noise `x_T` straight to the sharp data manifold `x_0` (a steep impossible 1-step jump arrow bouncing off); right side unfolds a gentle 1,000-step spiral staircase descending smoothly from the Gaussian plateau down to the fine valleys of `p_{\text{data}}`, showing each local denoising step is tiny and smooth.
    - **On-Screen Terms (`en`)**: 1-Step Cliff vs 1000 Gentle Steps

---

## Act 3 · Parameterizing the Reverse Process & Continuous-Time Justification (`s21..s30`)

> Primary anchor: Transcript `[00:29:00–00:54:56]` + `main_notes.pdf` §14.2 pp. 183–184 (Eqs. 14.11–14.13) & §14.4 pp. 188–190 (Eqs. 14.30–14.32, Thm. 14.4.1). Contains **Question Scene #2 (`s25`)** and **Cotton-Paper Plate #2 (`s28`)**. Visual signature: `cinema3d.ts` 3D Brownian path bundles reversing in time + glowing score-field arrows `\nabla_x \log p_t`.

21. **`s21`** (`prose`)
    - **Visual Stage**: A glowing directed Markov chain `x_0 \to x_1 \to \cdots \to x_T` smoothly reverses all arrowheads in unison (`x_T \to x_{T-1} \to \cdots \to x_0`), illustrating the bidirectional Markov factorization theorem. Top single-call `g.tex("q(x_{0:T}) = q(x_T)\\prod_{t=1}^{T} q(x_{t-1} \\mid x_t)")` (Eq. 14.11); each reverse kernel `q(x_{t-1} \mid x_t)` pulses with a translucent dim veil signaling intractability.
    - **On-Screen Terms (`en`)**: Reverse Markov Chain | Eq. 14.11

22. **`s22`** (`prose`)
    - **Visual Stage**: The intractable `q(x_{t-1} \mid x_t)` arrows smoothly `phaseSwap` into luminous cyan learned transitions `p_\theta(x_{t-1} \mid x_t)`, anchored at the right by a bright spherical Gaussian prior `p_\theta(x_T) = \mathcal{N}(0, I)`. Center single-call `g.tex("p_\\theta(x_{t-1} \\mid x_t) = \\mathcal{N}\\!\\left(x_{t-1};\\; \\mu_\\theta(x_t, t),\\; \\sigma_t^2 I\\right)")` (Eq. 14.12) above the joint product `p_\theta(x_{0:T})` (Eq. 14.13).
    - **On-Screen Terms (`en`)**: Learned Reverse Chain | Eqs. 14.12–14.13

23. **`s23`** (`prose`)
    - **Visual Stage**: Clean neural-network dataflow schematic (minimal vector nodes, no glass cards): noisy vector `x_t` (cyan grid) and sinusoidal timestep embedding `t` (gold wave) merge into a sleek shared neural network block `\mu_\theta(x_t, t)` emitting a denoised mean vector in `\mathbb{R}^d`. Below, an isotropic variance dial `\sigma_t^2 I` locks with a subtle gold pin (`Fixed Here`; faint annotation `Learnable: Nichol & Dhariwal 2021`).
    - **On-Screen Terms (`en`)**: Shared Network \mu_\theta(x_t, t) | Fixed \sigma_t^2

24. **`s24`** (`prose`)
    - **Visual Stage**: Local geometry zoom on a curved multimodal density contour: a large single step forces an isotropic circular Gaussian `\sigma^2 I` to fit a banana-shaped posterior poorly (large mismatch shading in coral); splitting the horizon into small increments (`T = 1000`) shrinks each step's local neighborhood until the curved contour looks flat and an isotropic circle fits tightly! Bottom thin timeline ribbon notes `1000-step Training → 4-step Distillation`.
    - **On-Screen Terms (`en`)**: Isotropic Local Fit | Long Horizon

25. **`s25`** (`question` · **Question Scene #2 · 180f Golden Countdown Arc**)
    - **Visual Stage**: Paradox visual: upper coral forward step adds jitter arrows `+\sqrt{\beta_t}\epsilon_t` (labeled `Add Noise`); lower cyan reverse step shifts mean to `\mu_\theta(x_t, t)` yet still blooms a glowing variance halo `+\sigma_t \xi` around `\mu_\theta` (`Still Adds Noise`). Centered single-call `g.tex("x_{t-1} = \\mu_\\theta(x_t, t) + \\textcolor{#FFD43B}{\\sigma_t\\,\\xi}")`. Strict clearance around `(960, 843)` for post-speech `180f / 3.0s` `#FFD43B` countdown arc!
    - **On-Screen Terms (`en`)**: Reverse Stochasticity | Positive Variance \sigma_t^2

26. **`s26`** (`reveal`)
    - **Visual Stage**: `cinema3d.ts` 1D-over-time Brownian trajectory fan (`t` horizontal, `x` vertical): 40 fine cyan random-walk paths sprout from `t = 0` and spread rightward. A glowing gold cursor pins a single state `x_t` on the right, highlighting the sub-bundle of 12 distinct paths that passed through `x_t` from spread-out predecessors at `t - 1`. At vertical slice `t - 1`, a bright gold Gaussian density profile rises directly over those predecessor crossings!
    - **On-Screen Terms (`en`)**: Path Ambiguity | Brownian Predecessors

27. **`s27`** (`prose`)
    - **Visual Stage**: Smooth continuous-time transition: discrete step ticks `t - 1, t, t + 1` subdivide finely (`\Delta t \to dt`) until the piecewise-linear walk becomes a continuous fractal Wiener path `W_t`. Center single-call `g.tex("dX_t = \\textcolor{#19B5FE}{f(X_t, t)\\,dt} + \\textcolor{#FFD43B}{g(t)\\,dW_t}")` (Eq. 14.30), with subtle visual correspondence arcs linking `f\,dt \leftrightarrow (\sqrt{\alpha_t}-1)x_{t-1}` and `g(t)^2 dt \leftrightarrow \beta_t`.
    - **On-Screen Terms (`en`)**: Forward SDE | Wiener Process W_t

28. **`s28`** (`reveal` · **Archival Cotton-Paper Plate #2**)
    - **Visual Stage**: Smooth fade into **300gsm archival cotton-paper plate #2** (`g.paper(...)`, `x ∈ [140, 1780]`, `y ∈ [90, 845]`, subtle `g.watercolor` slate/gold margin wash, `PAPER_INK` deep charcoal/navy/burgundy ink, zero CJK). Cleanly typesets three key formulas separated by `g.booktabsRule`: reverse parameterization Eq. (14.12) `p_\theta(x_{t-1} \mid x_t)`, time-reversal definition `Y_\tau = X_{T-\tau}`, and Anderson's Theorem 14.4.1 reverse SDE Eq. (14.32) `dY_\tau = [-f(Y_\tau, T-\tau) + g(T-\tau)^2 \nabla_x \log p_{T-\tau}(Y_\tau)]\,d\tau + g(T-\tau)\,d\bar{W}_\tau`. Bottom-right signature: `Anderson 1982 · Ma & Ng, CS229 Notes, §14.2 & §14.4, pp. 183–189`.
    - **On-Screen Terms (`en`)**: Reverse-Time SDE | Theorem 14.4.1

29. **`s29`** (`prose`)
    - **Visual Stage**: Vertical 1D marginal density bell `p_t(x)` rotated sideways along the right axis, paired with glowing gold score-gradient arrows `\nabla_x \log p_t(x)` pointing strongly inward from both upper and lower tails and shrinking to zero at the symmetric peak. A highlighted high-altitude particle `x_t` watches incoming trajectories: thick bright paths climb up from the dense center below while faint sparse paths descend from above, pulling the reverse mean cleanly downward.
    - **On-Screen Terms (`en`)**: Score Drift | \nabla_x \log p_t(x)

30. **`s30`** (`prose`)
    - **Visual Stage**: The continuous-time SDE curves gently discretize back into crisp cyan-gold chain nodes `q` (top) and `p_\theta` (bottom) facing each other across an open black stage, with a central glowing golden bridge lighting up between them to introduce Act 4's variational ELBO objective.
    - **On-Screen Terms (`en`)**: Discrete Chain Locked | Variational Objective

---

## Act 4 · Variational ELBO & The KL Chain-Rule Decomposition (`s31..s40`)

> Primary anchor: Transcript `[00:55:03–01:13:50]` + `main_notes.pdf` §14.3 pp. 184–185 (Eqs. 14.14–14.17), Ch. 11 Eqs. 11.9–11.10 (p. 157), Appendix A Lemma A.1.4 (pp. 267–268). Contains **Question Scene #3 (`s40`)**. Visual signature: high-dimensional integral explosion collapsing into a clean 1-step KL chain via KL chain-rule dominoes.

31. **`s31`** (`prose`)
    - **Visual Stage**: Single-call `g.tex("p_\\theta(x_0) = \\int p_\\theta(x_{0:T})\\,dx_1 \\cdots dx_T")` (Eq. 14.14) floats center-top. Below, `cinema3d.ts` renders an expanding hypercube of integration slices `dx_1 \times dx_2 \times \cdots \times dx_T` multiplying combinatorially into a dense glowing cloud that stalls at a coral `Intractable Integral` bar, motivating a lower bound.
    - **On-Screen Terms (`en`)**: Marginal Likelihood | Intractable Integral

32. **`s32`** (`prose`)
    - **Visual Stage**: Clean vertical dictionary transformation on `#000000`. Top shows last week's EM ELBO (Eqs. 11.9–11.10) via single-call `g.tex("\\log p(x;\\theta) \\ge \\mathbb{E}_{Q}[\\log p(x \\mid z;\\theta)] - \\mathrm{KL}(Q(z)\\,\\|\\,p(z;\\theta))")`. Three glowing gold correspondence ribbons descend smoothly: `x \mapsto x_0`, `z \mapsto x_{1:T}`, and `Q(z) \mapsto q(x_{1:T} \mid x_0)`.
    - **On-Screen Terms (`en`)**: EM → Diffusion ELBO | Eqs. 11.9–11.10

33. **`s33`** (`prose`)
    - **Visual Stage**: The substituted symbols snap into Eq. (14.15) center-stage via single-call `g.tex("\\log p_\\theta(x_0) \\ge \\mathbb{E}_{q(x_{1:T}\\mid x_0)}[\\log p_\\theta(x_0 \\mid x_{1:T})] - \\mathrm{KL}(q(x_{1:T}\\mid x_0)\\,\\|\\,p_\\theta(x_{1:T}))")`. Below, two parallel glowing trajectory ribbons over `(x_1, \dots, x_T)` — amber for `q` and cyan for `p_\theta` — visually illustrate comparing two probability laws on the same path space.
    - **On-Screen Terms (`en`)**: Diffusion ELBO | Eq. 14.15

34. **`s34`** (`prose`)
    - **Visual Stage**: Dual-concept geometric clarification (left/right split, no cards): left shows a variational bound curve `\mathcal{L}_{\text{ELBO}}(Q)` touching `\log p_\theta(x_0)` from below for *every* choice of distribution `Q` (highlighting our fixed `q` sitting cleanly under the curve); right shows what breaks if `-\mathrm{KL}` is deleted — a degenerate delta-spike `z = x_0` hits zero reconstruction loss while disconnecting completely from the Gaussian prior.
    - **On-Screen Terms (`en`)**: Valid for Any Q | KL Regularization

35. **`s35`** (`prose`)
    - **Visual Stage**: Focus on the first term of Eq. (14.15): the full conditioning list `x_1, x_2, \dots, x_T` sits behind the bar in `p_\theta(x_0 \mid x_1, x_2, \dots, x_T)`. A crisp Markov shield drops between `x_1` and `x_2`, fading `x_2, \dots, x_T` out to zero opacity and leaving clean single-call `g.tex("L_0 = -\\mathbb{E}_q[\\log p_\\theta(x_0 \\mid x_1)]")`, accompanied by a sharp one-step clean-up icon `x_1 \to x_0`.
    - **On-Screen Terms (`en`)**: Markov Simplification | Final Term L_0

36. **`s36`** (`prose`)
    - **Visual Stage**: Clean visual proof layout of Lemma A.1.4 (KL Chain Rule). Top single-call `g.tex("\\mathrm{KL}(q(x,y)\\,\\|\\,p(x,y)) = \\mathrm{KL}(q(x)\\,\\|\\,p(x)) + \\mathbb{E}_{q(x)}[\\mathrm{KL}(q(y\\mid x)\\,\\|\\,p(y\\mid x))]")` (Eq. A.11). Below, a glowing 2D joint probability ribbon splits cleanly into a horizontal marginal bar `x` plus a stack of vertical conditional slices `y \mid x`, then cascades recursively into a chain of `T` slices from `x_T` backward to `x_1`.
    - **On-Screen Terms (`en`)**: Chain Rule for KL | Lemma A.1.4

37. **`s37`** (`reveal`)
    - **Visual Stage**: Domino-shatter animation! A single massive bracket spanning `x_{1:T}` splits dynamically from right (`x_T`) to left (`x_1`) into Eq. (14.16) via single-call `g.tex("\\mathrm{KL}(q(x_{1:T}\\mid x_0)\\,\\|\\,p_\\theta(x_{1:T})) = \\underbrace{\\mathrm{KL}(q(x_T\\mid x_0)\\,\\|\\,p_\\theta(x_T))}_{L_T} + \\sum_{t=2}^{T} \\underbrace{\\mathbb{E}_q[\\mathrm{KL}(q(x_{t-1}\\mid x_t, x_0)\\,\\|\\,p_\\theta(x_{t-1}\\mid x_t))]}_{L_{t-1}}")`, lighting each individual link `L_{t-1}` in bright cyan-gold pairs.
    - **On-Screen Terms (`en`)**: Stepwise Decomposition | Eq. 14.16

38. **`s38`** (`prose`)
    - **Visual Stage**: Zoom onto the rightmost boundary term `L_T = \mathrm{KL}(q(x_T \mid x_0) \,\|\, p_\theta(x_T))`. Two nearly indistinguishable spherical Gaussian bells overlap almost 100% (`\bar{\alpha}_T \approx 0`, `L_T \approx 0`), and a subtle `\nabla_\theta L_T = 0` stamp illuminates before `L_T` smoothly dims and detaches from the optimization objective.
    - **On-Screen Terms (`en`)**: Boundary Term L_T | Independent of \theta

39. **`s39`** (`prose`)
    - **Visual Stage**: Clean master objective centerpiece Eq. (14.17) via single-call `g.tex("\\log p_\\theta(x_0) \\ge -L_0 - \\sum_{t=2}^{T} L_{t-1} = -\\sum_{t=0}^{T-1} L_t")`. Below, a row of matched glowing links visually bridges `L_0` (final reconstruction `x_1 \to x_0`) and `L_1, \dots, L_{T-1}` (stepwise denoising matchers), showing that matching every local posterior guarantees faithful global generation.
    - **On-Screen Terms (`en`)**: Master ELBO Sum | Eq. 14.17

40. **`s40`** (`question` · **Question Scene #3 · 180f Golden Countdown Arc**)
    - **Visual Stage**: Side-by-side contrast centered at `y = 360`: on the left, coral veiled `q(x_{t-1} \mid x_t)` marked `Intractable`; on the right, bright cyan-gold `q(x_{t-1} \mid x_t, \textcolor{#FFD43B}{x_0})` with `x_0` pulsing as a golden anchor beacon. Strict clearance around `(960, 843)` for post-speech `180f / 3.0s` `#FFD43B` countdown arc!
    - **On-Screen Terms (`en`)**: Conditioning on x_0 | Tractable Posterior

---

## Act 5 · The Tractable Gaussian Posterior & Equal-Covariance KL (`s41..s50`)

> Primary anchor: Transcript `[01:13:55–01:22:20]` + `main_notes.pdf` §14.3 pp. 185–186 (Eqs. 14.18–14.21), Appendix A Lemmas A.1.2 & A.1.3 (pp. 266–267). Contains **Question Scene #4 (`s50`)**. Visual signature: `cinema3d.ts` 3D joint Gaussian slice `(x_{t-1}, x_t) \mid x_0` yielding exact posterior ellipse + two matching-width Gaussians sliding together under quadratic KL.

41. **`s41`** (`reveal`)
    - **Visual Stage**: Bayes' rule reveal centered cleanly via single-call `g.tex("q(x_{t-1}\\mid x_t, x_0) = \\frac{q(x_t \\mid x_{t-1}, \\cancel{x_0})\\,q(x_{t-1}\\mid x_0)}{q(x_t \\mid x_0)}")`. As `x_0` strikes cleanly out of the first factor by the forward Markov property, three crisp glowing Gaussian badges light up beneath the three factors: Eq. (14.1) forward step and two Eq. (14.5) marginals — every single piece is analytically known!
    - **On-Screen Terms (`en`)**: Bayes' Rule | All Three Gaussian

42. **`s42`** (`prose`)
    - **Visual Stage**: `cinema3d.ts` 3D bivariate Gaussian ridge over `(x_{t-1}, x_t)` with `x_0` pinned fixed! The tilted covariance ellipse displays the clean 2×2 block covariance matrix (`\Sigma_{AA} = (1-\bar{\alpha}_{t-1})I`, `\Sigma_{BB} = (1-\bar{\alpha}_t)I`, `\Sigma_{AB} = \sqrt{\alpha_t}(1-\bar{\alpha}_{t-1})I`). A luminous cyan vertical cutting plane slices through `B = x_t`, revealing a sharp Gaussian cross-section via Lemma A.1.2.
    - **On-Screen Terms (`en`)**: Joint Gaussian Slice | Lemma A.1.2

43. **`s43`** (`prose`)
    - **Visual Stage**: The sliced cross-section lifts forward onto pure black as Eq. (14.18) via single-call `g.tex("q(x_{t-1} \\mid x_t, x_0) = \\mathcal{N}\\!\\left(x_{t-1};\\; \\textcolor{#19B5FE}{\\tilde{\\mu}_t(x_t, x_0)},\\; \\textcolor{#FFD43B}{\\tilde{\\beta}_t} I\\right)")`. Below, two clean golden brackets point to the upcoming exact closed-form expressions for `\tilde{\beta}_t` and `\tilde{\mu}_t(x_t, x_0)`.
    - **On-Screen Terms (`en`)**: Exact Posterior | Eq. 14.18

44. **`s44`** (`prose`)
    - **Visual Stage**: Top single-call `g.tex("\\tilde{\\beta}_t = \\frac{1 - \\bar{\\alpha}_{t-1}}{1 - \\bar{\\alpha}_t}\\,\\beta_t")` (Eq. 14.19a). Below (`y ∈ [340, 820]`), a smooth 2D plot across `t ∈ [1, 1000]` compares the coral forward schedule `\beta_t` against the gold posterior variance `\tilde{\beta}_t`: `\tilde{\beta}_t` hugs strictly below `\beta_t`, merges near large `t`, and pinches cleanly to `0` at `t = 1`.
    - **On-Screen Terms (`en`)**: Posterior Variance \tilde{\beta}_t | Eq. 14.19

45. **`s45`** (`prose`)
    - **Visual Stage**: Top single-call `g.tex("\\tilde{\\mu}_t(x_t, x_0) = \\frac{\\sqrt{\\bar{\\alpha}_{t-1}}\\,\\beta_t}{1 - \\bar{\\alpha}_t}\\,x_0 + \\frac{\\sqrt{\\alpha_t}(1 - \\bar{\\alpha}_{t-1})}{1 - \\bar{\\alpha}_t}\\,x_t")` (Eq. 14.19b). Below, a luminous geometric vector diagram anchors clean point `x_0` (mint) on the left and noisy point `x_t` (coral) on the right, placing `\tilde{\mu}_t` (cyan) cleanly as their precision-weighted linear blend!
    - **On-Screen Terms (`en`)**: Posterior Mean \tilde{\mu}_t | Linear Blend

46. **`s46`** (`prose`)
    - **Visual Stage**: Interactive timestep slider `t` sweeps smoothly between two visual regimes on the `x_0`–`x_t` lever diagram: at small `t = 5`, the mint weight bar on `x_0` towers high and `\tilde{\mu}_t` snaps tight beside `x_0`; sweeping up to large `t = 900`, the mint weight drops near zero while the coral weight dominates, shifting `\tilde{\mu}_t` right beside `\sqrt{\alpha_t}\,x_t`.
    - **On-Screen Terms (`en`)**: Small t → Anchor x_0 | Large t → Track x_t

47. **`s47`** (`prose`)
    - **Visual Stage**: Two Gaussian bell curves appear side by side inside a subtle `L_{t-1}` KL frame: the gold target posterior `\mathcal{N}(\tilde{\mu}_t, \tilde{\beta}_t I)` and the cyan learned kernel `\mathcal{N}(\mu_\theta, \sigma_t^2 I)`. Initially `\sigma_t^2` breathes wider, then snaps cleanly to `\sigma_t^2 = \tilde{\beta}_t` so both bells share the exact same width and curvature!
    - **On-Screen Terms (`en`)**: Matched Variance | \sigma_t^2 = \tilde{\beta}_t

48. **`s48`** (`prose`)
    - **Visual Stage**: Clean cancellation visual for Lemma A.1.3 / Eq. (14.20): two equal-covariance Gaussian log-densities align vertically; identical normalizing constants `\frac{d}{2}\log(2\pi|\Sigma|)` and identical quadratic terms `x^T \Sigma^{-1} x` glow grey and cancel out cleanly, leaving centered single-call `g.tex("\\mathrm{KL}\\big(\\mathcal{N}(m_1, \\Sigma)\\,\\|\\,\\mathcal{N}(m_2, \\Sigma)\\big) = \\frac{1}{2}(m_1 - m_2)^T \\Sigma^{-1} (m_1 - m_2)")`.
    - **On-Screen Terms (`en`)**: Equal-Covariance KL | Lemma A.1.3

49. **`s49`** (`reveal`)
    - **Visual Stage**: Plugging `\Sigma = \tilde{\beta}_t I` collapses the matrix quadratic into centered glowing Eq. (14.21): `g.tex("L_{t-1} = \\mathbb{E}_q\\!\\left[\\frac{1}{2\\tilde{\\beta}_t}\\,\\|\\tilde{\\mu}_t(x_t, x_0) - \\mu_\\theta(x_t, t)\\|_2^2\\right]")`. Below, the cyan bell `\mu_\theta` slides smoothly along a quadratic parabola basin toward the gold target peak `\tilde{\mu}_t` as the glowing residual arrow `\|\tilde{\mu}_t - \mu_\theta\|_2^2` shrinks to zero!
    - **On-Screen Terms (`en`)**: Mean-Matching Loss | Eq. 14.21

50. **`s50`** (`question` · **Question Scene #4 · 180f Golden Countdown Arc**)
    - **Visual Stage**: Centered above (`y = 260`) sits `\|\tilde{\mu}_t(x_t, x_0) - \mu_\theta(x_t, t)\|_2^2`. Beneath it (`y = 480`), a bright cyan feed-forward line highlights that `x_t` is ALREADY given as input to `\mu_\theta`, while Eq. (14.5) links `x_0` to `(x_t, \textcolor{#FFD43B}{\hat{\epsilon}_t})`, leaving a glowing gold `?` target icon beside `\hat{\epsilon}_t` (pure geometric vector silhouette, no raw `?` text outside the visual concept). Strict clearance around `(960, 843)` for post-speech `180f / 3.0s` `#FFD43B` countdown arc!
    - **On-Screen Terms (`en`)**: Known Input x_t | Simpler Target

---

## Act 6 · Noise-Prediction Reparameterization, `L_0` Unification & The DDPM Loop (`s51..s60`)

> Primary anchor: `main_notes.pdf` §14.3 pp. 186–188 (Eqs. 14.22–14.29, Footnote 5) + Lecture `[01:22:14–01:22:20]` transition preview. Contains **Cotton-Paper Plate #3 (`s54`)**. Visual signature: exact `x_t` cancellation algebra + live 5-step training & reverse-sampling kinetic loop + `cinema3d.ts` finale denoising trajectory back onto the data manifold.

51. **`s51`** (`reveal`)
    - **Visual Stage**: Centerpiece inversion animation of Eq. (14.5): `x_t = \sqrt{\bar{\alpha}_t}\,x_0 + \sqrt{1-\bar{\alpha}_t}\,\hat{\epsilon}_t` algebraically rearranges in place (smooth `phaseSwap`) to isolate `x_0`: single-call `g.tex("x_0 = \\frac{1}{\\sqrt{\\bar{\\alpha}_t}}\\Big(x_t - \\sqrt{1-\\bar{\\alpha}_t}\\,\\textcolor{#FFD43B}{\\hat{\\epsilon}_t}\\Big)")`. A geometric vector triangle confirms subtracting scaled noise from `x_t` and rescaling recovers `x_0`.
    - **On-Screen Terms (`en`)**: Noise Inversion | \hat{\epsilon}_t

52. **`s52`** (`prose`)
    - **Visual Stage**: Clean 2-stage algebraic collapse on pure black. Top shows `x_0` substituted into Eq. (14.19); the two coefficients on `x_t` merge visibly via `\bar{\alpha}_t = \alpha_t \bar{\alpha}_{t-1}` and `\alpha_t = 1 - \beta_t` into `(1 - \bar{\alpha}_t)/(1 - \bar{\alpha}_t) = 1`, collapsing via `phaseSwap` into centered single-call Eq. (14.22): `g.tex("\\tilde{\\mu}_t(x_t, x_0) = \\frac{1}{\\sqrt{\\alpha_t}}\\left(x_t - \\frac{\\beta_t}{\\sqrt{1-\\bar{\\alpha}_t}}\\,\\hat{\\epsilon}_t\\right)")`.
    - **On-Screen Terms (`en`)**: Denominator Cancels | Eq. 14.22

53. **`s53`** (`prose`)
    - **Visual Stage**: Eq. (14.22) sits softly in the upper half while Eq. (14.23) aligns directly beneath it with identical structure, replacing only `\hat{\epsilon}_t` (gold) by the neural network `\epsilon_\theta(x_t, t)` (cyan): single-call `g.tex("\\mu_\\theta(x_t, t) = \\frac{1}{\\sqrt{\\alpha_t}}\\left(x_t - \\frac{\\beta_t}{\\sqrt{1-\\bar{\\alpha}_t}}\\,\\textcolor{#19B5FE}{\\epsilon_\\theta(x_t, t)}\\right)")`. Identical `x_t` columns pulse together in sync, ready to cancel!
    - **On-Screen Terms (`en`)**: Noise Predictor \epsilon_\theta | Eq. 14.23

54. **`s54`** (`reveal` · **Archival Cotton-Paper Plate #3**)
    - **Visual Stage**: Smooth fade into **300gsm archival cotton-paper plate #3** (`g.paper(...)`, `x ∈ [140, 1780]`, `y ∈ [90, 845]`, warm sepia/indigo `g.watercolor` border wash, `PAPER_INK` archival typography, zero CJK). Cleanly displays the complete §14.3 climax separated by `g.booktabsRule`: Eq. (14.22)–(14.23) difference canceling `x_t`, Eq. (14.24) weighted ELBO term `L_{t-1} = \frac{\beta_t^2}{2\tilde{\beta}_t \alpha_t (1 - \bar{\alpha}_t)}\mathbb{E}_{\hat{\epsilon}_t}[\|\hat{\epsilon}_t - \epsilon_\theta(x_t, t)\|_2^2]`, and Eq. (14.28) simplified training objective `L_t(\theta) = \|\epsilon - \epsilon_\theta(x_t, t)\|_2^2`. Bottom-right signature: `Ho et al. 2020 · Ma & Ng, CS229 Notes, §14.3, pp. 186–188`.
    - **On-Screen Terms (`en`)**: Noise Prediction ELBO | Eqs. 14.24 & 14.28

55. **`s55`** (`prose`)
    - **Visual Stage**: Back on `#000000` to close `t = 1`. Upper single-call `g.tex("L_0 = \\frac{1}{2\\sigma_1^2}\\mathbb{E}_q\\|x_0 - \\mu_\\theta(x_1, 1)\\|_2^2 + \\frac{d}{2}\\log(2\\pi\\sigma_1^2)")` (Eq. 14.25) transforms cleanly via `\bar{\alpha}_1 = \alpha_1` into Eq. (14.26): `g.tex("L_0 = \\frac{\\beta_1}{2\\sigma_1^2\\alpha_1}\\mathbb{E}_{\\hat{\\epsilon}_1}\\|\\hat{\\epsilon}_1 - \\epsilon_\\theta(x_1, 1)\\|_2^2 + \\mathrm{const}")`. A tiny pixel-grid tick at the bottom right notes discrete pixel truncation in practice.
    - **On-Screen Terms (`en`)**: Boundary Term L_0 | Eqs. 14.25–14.26

56. **`s56`** (`prose`)
    - **Visual Stage**: Visual bar spectrum of the analytical ELBO weights `w_t = \frac{\beta_t^2}{2\tilde{\beta}_t\alpha_t(1-\bar{\alpha}_t)}` across `t = 1 \dots 1000` (tall spikes at tiny `t`, low curve at large `t`) smoothly flattens into a uniform luminous cyan bar `w_t \equiv 1` (`Unweighted Loss`). Beneath, a single randomly selected gold timestep highlight flashes at `t = 412`, illustrating that single-step stochastic sampling only ever needs marginal `\epsilon \sim \mathcal{N}(0, I)`.
    - **On-Screen Terms (`en`)**: Unweighted Objective | Marginal \epsilon

57. **`s57`** (`prose`)
    - **Visual Stage**: Crisp 5-node kinetic training ring (`y ∈ [180, 810]`, pure geometric flow, no SaaS cards): (1) clean sample `x_0`, (2) uniform random ticker `t \sim \{1,\dots,T\}`, (3) Gaussian noise draw `\epsilon \sim \mathcal{N}(0, I)`, (4) closed-form jump `x_t = \sqrt{\bar{\alpha}_t}x_0 + \sqrt{1-\bar{\alpha}_t}\epsilon` (Eq. 14.27), (5) neural denoiser `\epsilon_\theta(x_t, t)` emitting glowing gradient feedback on `\|\epsilon - \epsilon_\theta(x_t, t)\|_2^2` (Eq. 14.28). A bright pulse orbits the loop cleanly twice in sync with narration.
    - **On-Screen Terms (`en`)**: Training Loop | Eqs. 14.27–14.28

58. **`s58`** (`prose`)
    - **Visual Stage**: Mirror kinetic sampling loop for test-time generation (Eq. 14.29): begins at pure spherical white noise `x_T \sim \mathcal{N}(0, I)` on the right, cycles backward `t = T, T-1, \dots, 1` through `\epsilon_\theta(x_t, t) \to \mu_\theta(x_t, t)` plus fresh jitter `+\sigma_t \xi` (cyan pulse) for `t > 1`, switching off `\xi = 0` cleanly at `t = 1` as a crisp geometric image locks into sharp focus! Centered single-call `g.tex("x_{t-1} = \\mu_\\theta(x_t, t) + \\sigma_t\\,\\xi,\\quad \\xi \\sim \\mathcal{N}(0, I)")`.
    - **On-Screen Terms (`en`)**: Reverse Sampling | Eq. 14.29

59. **`s59`** (`prose`)
    - **Visual Stage**: Grand panoramic architecture ribbon (`x ∈ [80, 1840]`, `y ∈ [220, 760]`) lighting up all six pillars of today's unbroken chain in sequence via glowing `g.bezier` links: `Fixed q` → `Eq. 14.5 Jump` → `Anderson SDE` → `ELBO + KL Chain Rule` → `Gaussian Posterior` → `Noise Prediction \epsilon_\theta`. Each pillar carries its iconic mini geometric motif glowing cleanly against pure black.
    - **On-Screen Terms (`en`)**: Complete Derivation | Six Pillars

60. **`s60`** (`prose`)
    - **Visual Stage**: `cinema3d.ts` finale stage: a swirling cloud of pure white Gaussian particles `x_T` glides backward along smooth glowing cyan-gold probability-flow streamlines directly onto a radiant sharp 3D data manifold `x_0`. Floating calmly above in the upper negative space, single-call `g.tex("\\epsilon_\\theta(x_t, t) \\;\\longleftrightarrow\\; -\\sqrt{1-\\bar{\\alpha}_t}\\,\\nabla_x \\log p_t(x_t)")` previews Lecture 13's score-matching and fast ODE sampler bridge, settling into calm stillness as narration ends.
    - **On-Screen Terms (`en`)**: Score Equivalence | Next: Diffusion Models II
