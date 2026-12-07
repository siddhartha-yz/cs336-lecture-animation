# Storyboard · Stanford CS229 L04 — Perceptron, Exponential Family, GLMs & Softmax (True 3B1B v4 · Master English)

> **Format & Audio Spec**: 6 Acts · 60 Scenes · 60 fps · **Master Edition (`42–46 min`, `target_minutes: 44`, `duration_minutes: [38.0, 50.0]`)** · Master English narration **`gemini:Orus`** (Vertex `gemini-3.8-flash-tts`, `audio_language: "en"`, ~6,812 spoken words) + post-hoc decoupled external subtitles (`subtitle_mode: "external"`, `subtitle_language: "zh"`, `--no-subtitles` clean master + `.en.srt` / `.zh.srt` / `.zh.vtt` + `mov_text`) + **Zero-Chinese-On-Screen Canvas (`on_screen_terms: "en"`)**. 100% grounded verbatim in Stanford Online CS229 Autumn 2018 Lecture 4 (`01:22:02`, `iZTeva0WSTQ`) and Tengyu Ma & Andrew Ng's official `main_notes.txt` (§2.2–§2.3, Ch. 3 pp. 24–34).
>
> **True 3B1B v4 Visual Constitution (Locked Hard Rules — ZERO On-Screen Chinese)**:
> - **ZERO Chinese Characters Anywhere on the 1920×1080 Canvas (`on_screen_terms: "en"`)**: **No Han/CJK characters anywhere on screen**, including main black-canvas scenes, diagrams, axes, legends, and archival paper cards! Chinese lives **exclusively** in decoupled external subtitles (`.zh.srt` / `zho mov_text`).
> - **4× Hinting-Free Text Engine & 0-Jitter Locked 2D Camera**: All text and `g.tex` strokes render via the 4× oversampled hinting-free text engine with sub-pixel smooth motion and a rock-steady **0-jitter locked 2D camera** (zero synthetic camera shake or micro-wobble on 2D plots/equations; smooth continuous orbital projection strictly reserved for 3D `cinema3d.ts` geometric objects).
> - **Pure Velvet-Black Canvas + 55%–70% Breathing Negative Space + 300gsm Archival Cotton-Paper Cards**: Pure `#000000` velvet canvas throughout, punctuated by exactly **3** museum-grade **300gsm archival cotton-paper + watercolor/ink cards** (`#F2F1EC` paper grain with subtle ink/watercolor washes and `1px #C8C6BE` rule, English-only typography + `g.tex` math, strictly at cues **`#03`**, **`#24`**, and **`#49`**, spaced 21 scenes ≈ 15 min and 25 scenes ≈ 18 min apart, far exceeding the 5-minute spacing floor).
> - **Zero-Slide-Deck Hard Bans**: **ZERO** top slide headers, **ZERO** bottom 3-column summary banners, **ZERO** prose sentences on screen, **ZERO** `ACT` / `FIG` / `Stage` pill badges, **ZERO** `g.glass()` dashboard cards, **ZERO** gray wireframe placeholder boxes, **ZERO** `"Act N"` or `"Next:"` signposts. Every frame consists exclusively of **huge living geometry**, **clean `g.tex` math**, and **ultra-sparse 1–3 word English labels**.
> - **Semantic Palette (Locked `palette.ts`)**: Cyan `P.cyan` (input features $x$, positive boxes/triangles, natural parameter $\eta$, Gaussian branch), Gold `P.gold` (model parameters $\theta$, hyperplane normal, canonical response $g(\eta)$, 3.0s question countdown arc), Green `P.green` (predictions $h_\theta(x)$, sigmoid/softmax probabilities $\phi$, circles region, convexity), Coral `P.coral` (misclassification residual, cross-entropy loss $\ell_{\text{ce}}$, XOR conflict, negative circles), Purple `P.purple` (log-partition $a(\eta)$, Hessian covariance, Bernoulli/Multinomial branch, squares region).
> - **Four Flagship 3D Mathematical Apparatuses (`src/cinema3d.ts`)**: (1) Cues `#05`/`#06`/`#08`: 3D perceptron separating hyperplane $\theta^T x = 0$ with normal vector $\theta' = \theta + \alpha x$ pivoting across a misclassified point; (2) Cues `#12`/`#19`/`#25`/`#29`/`#59`: 3D exponential-family optical prism and convex log-partition surface $a(\eta)$; (3) Cues `#39`/`#40`: 3D GLM generative geometry (unit-variance Gaussian bell ridge along $\theta^T x$ & Sigmoid probability curtain with local Bernoulli bars); (4) Cues `#44`/`#46`/`#51`/`#53`/`#55`/`#57`: glowing $\mathbb{R}^2$ Voronoi decision regions paired with the live 3D probability simplex $\Delta^2$.
> - **Unified `g.tex` & Safe-Zone Contract**: Every continuous equation is a single `g.tex()` call using `\textcolor{...}` for color linkage (zero horizontal fragments, zero CJK inside `g.tex()`, zero non-zero `write:` floors); same-slot equation swaps are strictly phase-exclusive; all visuals stay inside `x ∈ [40, 1880]`, `y ≤ 890`, keeping `y = 890..1080` completely clear for external subtitles; exactly 3 question scenes (`#07`, `#27`, `#48`) freeze after speech and mount the `180f / 3.0s` `#FFD43B` countdown arc at `(960, 843)` with unobstructed clearance.

---

## Part 1 · Perceptron: Hard Threshold Step & Hyperplane Rotation (Cues 01–10)

> Primary source: `[00:01:12–00:14:25]` · `main_notes.txt` §2.2 pp. 24–25. Cue `#03` is **Archival Card #1** (300gsm cotton paper + watercolor/ink, `Ma & Ng, CS229 §2.2`). Cues `#05`/`#06`/`#08` use `cinema3d.ts` for 3D hyperplane rotation and XOR non-separability. Cue `#07` is **Question #1** (`holdFrames: 180`, clear `(960, 843)`).

1. **`l04_01_lecture_roadmap`** (`prose`)
   - **Visual Stage**: Pure `#000000` canvas reveals three breathing mathematical silhouettes left to right—rotating gold/cyan hyperplane, optical exponential-family prism, glowing 3-class probability simplex—linked by delicate `g.bezier` filaments. Zero headers, zero cards, zero prose.
   - **On-Screen Labels (EN-only, 1–3 words)**: `Perceptron` | `Exp Family & GLM` | `Softmax Regression`

2. **`l04_02_sigmoid_to_step`** (`prose`)
   - **Visual Stage**: Huge centered coordinate axes draw the luminous green sigmoid $g(z) = \frac{1}{1+e^{-z}}$ marking $(0, 0.5)$ and asymptotes $0, 1$. Its gain steepens continuously into a crisp cyan-gold hard threshold step ($z < 0 \to 0$, $z \ge 0 \to 1$ with solid dot at $(0, 1)$), while a single phase-exclusive `g.tex` swaps to $g(z) = \mathbf{1}\{z \ge 0\}$.
   - **On-Screen Labels (EN-only, 1–3 words)**: `Smooth Sigmoid` | `Hard Step` | `0 / 1 Switch`

3. **`l04_03_perceptron_update_rule`** (`reveal` · **Archival Card #1 — 300gsm Cotton Paper**)
   - **Visual Stage**: Smooth transition to a 300gsm archival cotton-paper card (`#F2F1EC`, soft ink/watercolor margin washes, `1px #C8C6BE` hairline, 84% width, bottom `y=860`, English citation `Ma & Ng, CS229 Notes §2.2`): clean `g.tex` typesetting of $h_\theta(x) = g(\theta^T x)$ and $\theta_j := \theta_j + \alpha (y^{(i)} - h_\theta(x^{(i)})) x_j^{(i)}$, paired with three minimalist ink curve glyphs (linear, sigmoid, step) highlighting identical form yet distinct meaning.
   - **On-Screen Labels (EN-only, 1–3 words)**: `Perceptron Rule` | `Update Law` | `Shared Form`

4. **`l04_04_three_error_cases`** (`number`)
   - **Visual Stage**: Back to pure `#000000`. Top-center `g.tex` spotlights `\textcolor{gold}{(y^{(i)} - h_\theta(x^{(i)}))}`. Below, three open borderless columns distinguished solely by subtle `g.gradRect` bands: `0` (dim, stationary), `+1` (cyan-green push `+\alpha x^{(i)}`), `-1` (coral pull `-\alpha x^{(i)}`).
   - **On-Screen Labels (EN-only, 1–3 words)**: `0 · No Move` | `+1 · Add αx` | `−1 · Subtract αx`

5. **`l04_05_hyperplane_and_normal`** (`prose` · **`cinema3d.ts` Flagship 3D Stage #1**)
   - **Visual Stage**: Slow-orbiting `cinema3d.ts` feature space with cyan square samples ($y=1$) and coral circle samples ($y=0$) separated by a translucent gold hyperplane $\theta^T x = 0$. A bright gold normal vector $\theta$ rises perpendicularly from the plane with a crisp $90^\circ$ right-angle square; soft cyan/coral glows differentiate $\theta^T x > 0$ and $\theta^T x < 0$.
   - **On-Screen Labels (EN-only, 1–3 words)**: `Hyperplane θᵀx = 0` | `Normal θ` | `Half-Spaces`

6. **`l04_06_vector_addition_rotation`** (`reveal` · **`cinema3d.ts` 3D Stage**)
   - **Visual Stage**: Continuing the 3D stage, a new cyan square $x$ lands on the negative side and pulses with a coral error ring. From the tip of $\theta$, cyan vector $\alpha x$ extends smoothly to form the green resultant $\theta' = \theta + \alpha x$; the orthogonal hyperplane smoothly pivots across $x$, cross-fading its error ring into a steady cyan-green halo.
   - **On-Screen Labels (EN-only, 1–3 words)**: `Online Step` | `θ' = θ + αx` | `Plane Pivots`

7. **`l04_07_perceptron_nonseparable_question`** (`question` · **Question #1 · `holdFrames: 180`**)
   - **Visual Stage**: Locked 2D plane first sweeps the dot-product angle arc ($< 90^\circ$ positive, $> 90^\circ$ negative), then cross-fades to four alternating XOR points (cyan squares at top-right/bottom-left, coral circles at top-left/bottom-right) while a gold line rocks back and forth unable to separate all four. Geometry ends at `y=775`, leaving `(960, 843)` completely open for the `3.0s` `#FFD43B` countdown arc.
   - **On-Screen Labels (EN-only, 1–3 words)**: `Dot-Product Angle` | `XOR Pattern` | `Pause & Think`

8. **`l04_08_minsky_xor_and_annealing`** (`reveal` · **`cinema3d.ts` 3D Stage**)
   - **Visual Stage**: The XOR plane tilts gently into 3D showing perpetual oscillation of any single linear boundary; on the right, a clean step-decay curve $\alpha_t \downarrow 0$ damps the oscillation amplitude smoothly toward rest, with minimal historical date mark `1950s–60s · Minsky`.
   - **On-Screen Labels (EN-only, 1–3 words)**: `Non-Separable XOR` | `Anneal α` | `Design Choice`

9. **`l04_09_why_not_in_practice`** (`prose`)
   - **Visual Stage**: Borderless left-right contrast: left shows the perceptron's jagged `{0, 1}` step with a dimmed uncalibrated probability bar; right shows logistic regression's luminous green sigmoid smoothly outputting `0.15 → 0.50 → 0.85` across the boundary, visually highlighting the lack of probabilistic or MLE foundation.
   - **On-Screen Labels (EN-only, 1–3 words)**: `Pure Geometry` | `No Probabilities` | `Smooth Logistic`

10. **`l04_10_mystery_of_shared_updates`** (`prose`)
    - **Visual Stage**: Three glowing streams (Gaussian bell for OLS, Bernoulli bars for Logistic, step for Perceptron) converge from left to right into one floating gold update law $\theta_j := \theta_j + \alpha (y^{(i)} - h_\theta(x^{(i)})) x_j^{(i)}$, morphing at the junction into a translucent wireframe prism that foreshadows the exponential family.
    - **On-Screen Labels (EN-only, 1–3 words)**: `Gaussian` | `Bernoulli` | `Shared Origin`

---

## Part 2 · Exponential Family: Master Form & Bernoulli Proof (Cues 11–20)

> Primary source: `[00:14:29–00:28:15]` · `main_notes.txt` §3.1 pp. 30–31. Cues `#12`/`#19` introduce the 3D optical prism and log-partition curve. No archival card, no question cue.

11. **`l04_11_exp_family_master_form`** (`reveal`)
    - **Visual Stage**: Center-stage single `g.tex` smoothly writes (`write: 0 → 1`) the color-linked master law $p(\textcolor{cyan}{y};\textcolor{gold}{\eta}) = \textcolor{green}{b(y)}\exp\left(\textcolor{gold}{\eta}^T \textcolor{cyan}{T(y)} - \textcolor{purple}{a(\eta)}\right)$; minimal PDF curve (left) and PMF bars (right) breathe quietly below.
    - **On-Screen Labels (EN-only, 1–3 words)**: `Exponential Family` | `Continuous PDF` | `Discrete PMF`

12. **`l04_12_four_building_blocks`** (`prose` · **`cinema3d.ts` Flagship 3D Stage #2 · Prism Preview**)
    - **Visual Stage**: Keeping the master equation overhead, spotlights isolate each component in turn (dimming the other three to `0.22`): gold $\eta$ (`Natural Parameter`), cyan $T(y)$ (`T(y) = y`), green $b(y)$ (`Only y`), purple $a(\eta)$ (`Only η`). Below, a slowly turning translucent 3D prism hovers in anticipation.
    - **On-Screen Labels (EN-only, 1–3 words)**: `Natural Param η` | `Sufficient T(y)` | `Base Measure b(y)`

13. **`l04_13_log_partition_normalizer`** (`reveal`)
    - **Visual Stage**: Single `g.tex` phase-exclusively rewrites the form as $p(y;\eta) = \frac{b(y)\exp(\eta^T T(y))}{\textcolor{purple}{\exp(a(\eta))}}$. Below, an unnormalized curve with area $Z(\eta) > 1$ smoothly compresses under purple divisor $Z(\eta)=e^{a(\eta)}$ until its shaded area locks cleanly at green `1.00`, paired with $\log Z(\eta) = a(\eta)$.
    - **On-Screen Labels (EN-only, 1–3 words)**: `Partition Z(η)` | `Area = 1` | `Log-Partition a(η)`

14. **`l04_14_shape_matching_and_families`** (`prose`)
    - **Visual Stage**: Left displays a crisp vector-dimension bar morphing $\eta^T T(y)$ smoothly from $1\times 1$ scalar to $k\times 1$ inner product; right holds $(T, a, b)$ fixed while sliding a gold $\eta$ dial that ripples through an entire continuous family of distributions.
    - **On-Screen Labels (EN-only, 1–3 words)**: `Dimension Match` | `Fixed (T, a, b)` | `Pattern Match`

15. **`l04_15_bernoulli_if_else_pmf`** (`prose`)
    - **Visual Stage**: Left shows two `g.gradRect` probability bars at $y \in \{0, 1\}$ with heights $1-\phi$ and $\phi$; right writes $p(y;\phi) = \phi^y (1-\phi)^{1-y}$ via single `g.tex`, toggling smoothly between $y=1$ (right factor fades to `1`, leaving $\phi$) and $y=0$ (left factor fades to `1`, leaving $1-\phi$).
    - **On-Screen Labels (EN-only, 1–3 words)**: `Bernoulli(φ)` | `y ∈ {0, 1}` | `Math if-else`

16. **`l04_16_bernoulli_exp_log_massage`** (`prose`)
    - **Visual Stage**: Centered `g.tex` `aligned` derivation unfolds smoothly line by line: wrapping inside gold $\exp(\log(\cdot))$, splitting powers into $\exp(y\log\phi + (1-y)\log(1-\phi))$, and grouping $y$ into $\exp\left(\log\frac{\phi}{1-\phi}\cdot y + \log(1-\phi)\right)$ with delicate guiding arcs tracing moved terms.
    - **On-Screen Labels (EN-only, 1–3 words)**: `exp(log(·))` | `Split Powers` | `Group y`

17. **`l04_17_bernoulli_pattern_match`** (`reveal`)
    - **Visual Stage**: The massaged Bernoulli formula hovers above the master exponential-family template while four thin `g.bezier` filaments link matching slots one by one: $1 \leftrightarrow b(y)$ (green), $\log\frac{\phi}{1-\phi} \leftrightarrow \eta$ (gold), $y \leftrightarrow T(y)$ (cyan), $-\log(1-\phi) \leftrightarrow a(\eta)$ (purple).
    - **On-Screen Labels (EN-only, 1–3 words)**: `b(y) = 1` | `Log-Odds η` | `Exact Match`

18. **`l04_18_sigmoid_emerges_from_bernoulli`** (`reveal`)
    - **Visual Stage**: Left `g.tex` algebraically inverts $\eta = \log\frac{\phi}{1-\phi} \implies e^\eta = \frac{\phi}{1-\phi} \implies \phi = \frac{1}{1+e^{-\eta}}$; right simultaneously traces the luminous green-gold sigmoid across $\eta \in (-6, 6)$ with a glowing bead passing through $(0, 0.5)$.
    - **On-Screen Labels (EN-only, 1–3 words)**: `Invert η → φ` | `Sigmoid Emerges` | `No Accident`

19. **`l04_19_bernoulli_log_partition`** (`number` · **`cinema3d.ts` 3D Stage**)
    - **Visual Stage**: Left `g.tex` substitutes $\phi(\eta)$ to eliminate $\phi$: $a(\eta) = -\log\left(1 - \frac{1}{1+e^{-\eta}}\right) = \log(1+e^\eta)$; right traces the glowing purple Softplus curve $a(\eta)=\log(1+e^\eta)$ (height $\log 2 \approx 0.693$ at $\eta=0$, asymptote $0$ left and slope $1$ right), highlighting upward convexity.
    - **On-Screen Labels (EN-only, 1–3 words)**: `Pure η Form` | `a(η) = log(1+e^η)` | `Bernoulli Verified`

20. **`l04_20_canonical_vs_natural_bridge`** (`prose`)
    - **Visual Stage**: Centered three-station `g.zoomRibbon` flow: Canonical Parameter (left) $\to$ Algebraic Massage & Pattern Match (center) $\to$ Natural Parameter $\eta$ & $a(\eta)$ (right); left symbol smoothly cross-fades from $\phi$ (Bernoulli) to $\mu$ (Gaussian).
    - **On-Screen Labels (EN-only, 1–3 words)**: `Canonical Param` | `Two-Way Link` | `Next · Gaussian`

---

## Part 3 · Gaussian, Distribution Prism & Three Mathematical Miracles (Cues 21–30)

> Primary source: `[00:28:18–00:40:30]` · `main_notes.txt` §3.1 pp. 31–32. Cue `#24` is **Archival Card #2** (300gsm cotton paper + watercolor/ink, spaced 21 cues ≈ 15 min from `#03`, `Ma & Ng, CS229 §3.1`). Cues `#25`/`#29` showcase the full 3D optical prism and 3D convex Hessian bowl. Cue `#27` is **Question #2** (`holdFrames: 180`, clear `(960, 843)`).

21. **`l04_21_gaussian_fixed_variance_setup`** (`prose`)
    - **Visual Stage**: Left displays several Gaussian bells of varying $\sigma^2$ all sharing the same optimal peak $\mu$, then smoothly locks onto the unit-variance $\sigma^2 = 1$ cyan bell; right writes $p(y;\mu) = \frac{1}{\sqrt{2\pi}}\exp\left(-\frac{1}{2}(y-\mu)^2\right)$ in a single `g.tex`.
    - **On-Screen Labels (EN-only, 1–3 words)**: `Fixed σ² = 1` | `Canonical Mean μ` | `Gaussian PDF`

22. **`l04_22_gaussian_square_expansion`** (`prose`)
    - **Visual Stage**: Centered `g.tex` `aligned` expands $-\frac{1}{2}(y-\mu)^2 = -\frac{1}{2}y^2 + \mu y - \frac{1}{2}\mu^2$; the pure $y$ factor $e^{-y^2/2}$ glows green and glides smoothly out front beside $\frac{1}{\sqrt{2\pi}}$, isolating $b(y)$ from $\exp(\mu y - \frac{1}{2}\mu^2)$.
    - **On-Screen Labels (EN-only, 1–3 words)**: `Expand Square` | `Factor Out y²` | `Exp Form`

23. **`l04_23_gaussian_pattern_match`** (`reveal`)
    - **Visual Stage**: Four clean alignment filaments lock the Gaussian slots: $b(y)=\frac{1}{\sqrt{2\pi}}e^{-y^2/2}$ (green), $T(y)=y$ (cyan), $\eta=\mu$ (gold, spotlighting 1-to-1 identity), $a(\eta)=\frac{1}{2}\eta^2$ (purple); lower right smoothly draws the pure quadratic parabola $a(\eta)=\eta^2/2$.
    - **On-Screen Labels (EN-only, 1–3 words)**: `Identity η = μ` | `a(η) = η²/2` | `Gaussian Verified`

24. **`l04_24_bernoulli_gaussian_comparison`** (`number` · **Archival Card #2 — 300gsm Cotton Paper**)
    - **Visual Stage**: Smooth cut to 300gsm archival cotton-paper card (`#F2F1EC`, subtle ink/watercolor wash, `1px #C8C6BE` rule, 84% width, bottom `y=860`, citation `Ma & Ng, CS229 Notes §3.1`): side-by-side table comparing Bernoulli and Fixed-Variance Gaussian across $b(y)$, $T(y)$, $\eta$, and $a(\eta)$, with a clean lower margin note showing unknown $\sigma^2 \implies \eta = (\eta_1, \eta_2)^T \in \mathbb{R}^2$ (and dispersion $\tau$).
    - **On-Screen Labels (EN-only, 1–3 words)**: `Bernoulli vs. Gaussian` | `Unknown σ² → ℝ²` | `Same Template`

25. **`l04_25_exp_family_zoo_prism`** (`prose` · **`cinema3d.ts` Flagship 3D Stage #2 · Full Prism**)
    - **Visual Stage**: Returning to `#000000`, a luminous 3D glass prism turns at center: a single white-gold beam $p(y;\eta)=b(y)\exp(\eta^T T(y)-a(\eta))$ enters from the left and refracts rightward into six clean spectral ribbons with miniature true distribution profiles: Gaussian ($\mathbb{R}$), Bernoulli ($\{0,1\}$), Poisson (counts), Gamma / Exponential ($\mathbb{R}_{>0}$, highlighting `Exp ≠ Exp-Family`), Beta / Dirichlet (simplex), and Multinomial ($k$ classes).
    - **On-Screen Labels (EN-only, 1–3 words)**: `Poisson · Counts` | `Exp ≠ Exp-Family` | `Beta · Dirichlet`

26. **`l04_26_mle_concavity_nll_convexity`** (`reveal`)
    - **Visual Stage**: Mirror-flip optimization geometry: left draws a strictly concave cyan-gold log-likelihood arch with a unique peak; a smooth vertical flip inverts it on the right into a glowing green convex negative log-likelihood bowl $a(\eta) - \eta^T T(y) - \log b(y)$ with a single global minimum.
    - **On-Screen Labels (EN-only, 1–3 words)**: `Concave MLE` | `Convex NLL` | `Global Minimum`

27. **`l04_27_log_partition_moments_question`** (`question` · **Question #2 · `holdFrames: 180`**)
    - **Visual Stage**: Left dims a heavy integral $\int_{-\infty}^{\infty} y\,p(y;\eta)\,dy$; right lifts glowing purple $a(\eta)$ connected through a pulsing blank operator slot to $\mathbb{E}[y]$ and $\operatorname{Var}(y)$. Geometry ends at `y=775`, preserving `(960, 843)` for the `3.0s` `#FFD43B` countdown arc.
    - **On-Screen Labels (EN-only, 1–3 words)**: `Skip Integration` | `Secret of a(η)` | `Pause & Think`

28. **`l04_28_derivatives_of_log_partition`** (`reveal`)
    - **Visual Stage**: The blank slot ignites with gold differential operators $\frac{\partial}{\partial \eta}$ and $\frac{\partial^2}{\partial \eta^2}$; center `g.tex` states $\mathbb{E}[y;\eta] = \frac{\partial a(\eta)}{\partial \eta}$ and $\operatorname{Var}(y;\eta) = \frac{\partial^2 a(\eta)}{\partial \eta^2}$. Below, twin tangent-slope & curvature animations live-verify Gaussian ($\frac{1}{2}\eta^2 \to \eta \to 1$) and Bernoulli ($\log(1+e^\eta) \to \phi \to \phi(1-\phi)$).
    - **On-Screen Labels (EN-only, 1–3 words)**: `a'(η) = E[y]` | `a''(η) = Var(y)` | `Differentiate`

29. **`l04_29_hessian_and_convexity_proof`** (`reveal` · **`cinema3d.ts` 3D Stage**)
    - **Visual Stage**: `cinema3d.ts` orbits a luminous purple-cyan 3D convex bowl $a(\eta_1, \eta_2)$ with a gliding tangent plane remaining strictly beneath the surface; overhead `g.tex` reveals $\nabla_\eta a(\eta) = \mathbb{E}[T(y)]$ and $\nabla^2_\eta a(\eta) = \operatorname{Cov}(T(y)) \succeq 0$.
    - **On-Screen Labels (EN-only, 1–3 words)**: `∇a(η) = E[T(y)]` | `∇²a = Cov ⪰ 0` | `Convexity Proof`

30. **`l04_30_from_y_alone_to_inputs_x`** (`prose`)
    - **Visual Stage**: Right-side exponential-family distribution $p(y;\eta)$ sits isolated, then slides smoothly right as cyan feature vector $x$ and gold parameter vector $\theta$ enter from the left, snapping a luminous linear coupler $\theta^T x$ directly into the $\eta$ port to power up the GLM engine.
    - **On-Screen Labels (EN-only, 1–3 words)**: `Covariates x` | `η = θᵀx` | `GLMs`

---

## Part 4 · Generalized Linear Models: Three Axioms Unifying OLS & Logistic (Cues 31–40)

> Primary source: `[00:36:35–01:07:57]` · `main_notes.txt` §3.2 pp. 32–34. Cues `#39`/`#40` feature flagship 3D GLM generative geometry (`cinema3d.ts`). No archival card, no question cue.

31. **`l04_31_glm_store_visitors_motivation`** (`prose`)
    - **Visual Stage**: Left shows minimalist geometric feature tokens (`Promo`, `Ads`, `Weather`, `Day`) flowing via `g.bezier` curves into a crisp discrete Poisson bar distribution over non-negative counts `0, 1, 2, 3, 4, 5…` on the right.
    - **On-Screen Labels (EN-only, 1–3 words)**: `Visitor Counts` | `Poisson Model` | `GLM Recipe`

32. **`l04_32_three_glm_assumptions`** (`reveal`)
    - **Visual Stage**: Centered vertical gold spine connects three open, borderless `g.tex` axioms (zero cards): (1) $y \mid x;\theta \sim \operatorname{ExpFamily}(\eta)$; (2) $h_\theta(x) = \mathbb{E}[T(y)\mid x;\theta]$; (3) $\eta = \theta^T x$, with a warm gold side tag `Design Choice` beside the third axiom.
    - **On-Screen Labels (EN-only, 1–3 words)**: `Exp Family` | `Expected Value` | `Design Choice`

33. **`l04_33_three_parameter_spaces`** (`reveal`)
    - **Visual Stage**: Three horizontal stations linked by sleek `g.zoomRibbon` conduits: left gold $\theta \in \mathbb{R}^n$ with a rotating optimization ring (`Learned θ`), center cyan $\eta = \theta^T x$ (`Linear Output`), right green canonical parameters ($\mu$, $\phi$, $\lambda$).
    - **On-Screen Labels (EN-only, 1–3 words)**: `Learned θ` | `Natural η` | `Canonical (μ, φ, λ)`

34. **`l04_34_response_and_link_functions`** (`prose`)
    - **Visual Stage**: Close-up of the twin curved arrows between $\eta$ and $\mu$: top bright-green forward arc $g(\eta) = \mathbb{E}[T(y);\eta] = \nabla_\eta a(\eta)$ (`Canonical Response`), bottom purple-cyan reverse arc $g^{-1}(\mu) = \eta$ (`Canonical Link`), with a tiny CS229 convention note below.
    - **On-Screen Labels (EN-only, 1–3 words)**: `Response g(η)` | `Link g⁻¹(μ)` | `g = ∇a`

35. **`l04_35_deriving_ols_from_glm`** (`reveal`)
    - **Visual Stage**: Left activates the cyan `Gaussian` track of the 3-space conduit; right cascades a single `g.tex` `aligned` chain: $h_\theta(x) = \mathbb{E}[y|x;\theta] = \mu = \eta = \theta^T x$, with tiny axiom callouts lighting each equality.
    - **On-Screen Labels (EN-only, 1–3 words)**: `Gaussian GLM` | `Identity Map` | `Least Squares`

36. **`l04_36_deriving_logistic_from_glm`** (`reveal`)
    - **Visual Stage**: Left switches smoothly to the green-purple `Bernoulli` track; right runs the isomorphic 4-line chain $h_\theta(x) = \mathbb{E}[y|x;\theta] = \phi = \frac{1}{1+e^{-\eta}} = \frac{1}{1+e^{-\theta^T x}}$ while a glowing sigmoid curve materializes beside it.
    - **On-Screen Labels (EN-only, 1–3 words)**: `Bernoulli GLM` | `Sigmoid Response` | `Logistic Regression`

37. **`l04_37_glm_training_universal_rule`** (`reveal`)
    - **Visual Stage**: Top single `g.tex` shows $\max_\theta \sum_{i=1}^{m} \log p(y^{(i)} \mid x^{(i)};\theta)$; below, three spectral tracks (Gaussian, Bernoulli, Poisson) pass through one gold gradient operator and emerge as the identical update law $\theta_j := \theta_j + \alpha (y^{(i)} - h_\theta(x^{(i)})) x_j^{(i)}$, with only $h_\theta(x^{(i)})$ shifting color per track.
    - **On-Screen Labels (EN-only, 1–3 words)**: `MLE Ascent` | `Universal Update` | `Swap hθ(x)`

38. **`l04_38_batch_gd_and_newton_qa`** (`prose`)
    - **Visual Stage**: Borderless split canvas: left contrasts slow zigzagging first-order batch gradient steps against bold second-order gold Newton leaps straight to the peak (`d < Few Thousand`); right fans three clean arrows (`Price → Gaussian`, `Binary → Bernoulli`, `Counts → Poisson`).
    - **On-Screen Labels (EN-only, 1–3 words)**: `Newton's Method` | `d < Few Thousand` | `Task Picks Family`

39. **`l04_39_visualizing_glm_regression_3d`** (`reveal` · **`cinema3d.ts` Flagship 3D Stage #3A · Gaussian Ridge**)
    - **Visual Stage**: `cinema3d.ts` 3D stage: on the $(x, y)$ floor sits the gold-cyan slope $y = \theta^T x = \eta = \mu$; rising vertically along that slope is a continuous translucent cyan-green ridge of unit-variance Gaussian bells ($\sigma^2 = 1$). Luminous sample dots drop randomly from the ridge onto the floor, then the ridge fades as the line pivots backward to recover the MLE fit from the dots alone.
    - **On-Screen Labels (EN-only, 1–3 words)**: `μ = η = θᵀx` | `Gaussian Ridge` | `MLE Reverse Fit`

40. **`l04_40_visualizing_glm_classification_3d`** (`reveal` · **`cinema3d.ts` Flagship 3D Stage #3B · Sigmoid Curtain**)
    - **Visual Stage**: `cinema3d.ts` 3D stage: along floor axis $x$, linear $\eta = \theta^T x$ feeds a rising translucent green-gold Sigmoid probability curtain $\phi(x) = \frac{1}{1+e^{-\eta}}$ (marking $\eta = 0 \to 0.5$). Local Bernoulli bars at discrete $x$ sample glowing `0` and `1` dots, then the curtain swings to illustrate MLE recovering $\theta$ backward from observed labels.
    - **On-Screen Labels (EN-only, 1–3 words)**: `Sigmoid Curtain` | `Local Bernoulli` | `Recover θ`

---

## Part 5 · Multi-Class Softmax Regression: Logits Pipeline & Multinomial GLM (Cues 41–50)

> Primary source: `[01:07:58–01:18:35]` · `main_notes.txt` §2.3 pp. 25–26 & GLM §3.3. Cues `#44`/`#46` render glowing $\mathbb{R}^2$ Voronoi regions and the 3D probability simplex $\Delta^2$. Cue `#48` is **Question #3** (`holdFrames: 180`, clear `(960, 843)`). Cue `#49` is **Archival Card #3** (300gsm cotton paper + watercolor/ink, spaced 25 cues ≈ 18 min from `#24`, `Ma & Ng, CS229 §2.3 & §3.2`).

41. **`l04_41_multiclass_problem_setup`** (`prose`)
    - **Visual Stage**: Pure `#000000` $(x_1, x_2)$ plane reveals three crisp geometric clusters—cyan triangles, purple squares, green circles—with tiny email tags (`Spam`, `Personal`, `Work`); camera pulls smoothly back to hint at faint outer constellations representing $k$ scaling to thousands of classes.
    - **On-Screen Labels (EN-only, 1–3 words)**: `k Classes` | `3 Shape Clusters` | `Scales to 1000s`

42. **`l04_42_one_hot_and_multinomial`** (`prose`)
    - **Visual Stage**: Left animates each shape mapping cleanly to a 3D one-hot column vector `[1,0,0]`, `[0,1,0]`, `[0,0,1]` (the active `1` glowing bright, zeros dim); right displays three linked multinomial probability bars $\phi_1, \phi_2, \phi_3$ whose sum stays continuously locked at `1.00` as heights shift.
    - **On-Screen Labels (EN-only, 1–3 words)**: `One-Hot {0,1}ᵏ` | `Multinomial` | `Σφᵢ = 1`

43. **`l04_43_per_class_parameters_matrix`** (`prose`)
    - **Visual Stage**: Left single gold vector $\theta$ splits smoothly into three color-coded columns $\theta_\triangle$ (cyan), $\theta_\square$ (purple), $\theta_\circ$ (green) that pack into a crisp $n \times k$ parameter matrix $\Theta$; an input vector $x$ sweeps across the columns to light up $k$ scalar scores.
    - **On-Screen Labels (EN-only, 1–3 words)**: `Per-Class θc` | `n × k Matrix` | `Scores θcᵀx`

44. **`l04_44_class_halfplanes_voronoi`** (`reveal` · **`cinema3d.ts` Flagship 3D Stage #4A · Voronoi Regions**)
    - **Visual Stage**: The $(x_1, x_2)$ plane gently elevates into a shallow 3D view: three directed zero-lines $\theta_\triangle^T x = 0$ (cyan), $\theta_\square^T x = 0$ (purple), and $\theta_\circ^T x = 0$ (green) illuminate in turn, then flood-fill by $\arg\max_c \theta_c^T x$ into three translucent glowing linear decision regions meeting cleanly along pairwise tie rays.
    - **On-Screen Labels (EN-only, 1–3 words)**: `Half-Planes` | `Decision Regions` | `argmax θcᵀx`

45. **`l04_45_two_issues_with_raw_logits`** (`prose`)
    - **Visual Stage**: A gold test point $x$ drops inside the square region; on the right, three signed logit bars pop up (`Square +2.1`, `Circle +0.3`, `Triangle −1.4`), with two crisp coral warning ticks flagging the negative bar (`∉ [0,1]`) and non-unit total (`Sum ≠ 1`).
    - **On-Screen Labels (EN-only, 1–3 words)**: `Logit Space` | `Not in [0, 1]` | `Sum ≠ 1`

46. **`l04_46_exp_and_normalize_softmax`** (`reveal` · **`cinema3d.ts` Flagship 3D Stage #4B · Probability Simplex**)
    - **Visual Stage**: Left morphs the three bars smoothly through two phases: raw logits $t_c \to \exp(t_c) > 0$ (all positive, top bar emphasized) $\to \phi_i = \frac{\exp(\theta_i^T x)}{\sum_j \exp(\theta_j^T x)}$ (total locked at `1.00`). Right `cinema3d.ts` orbits the glowing equilateral 2-simplex $\Delta^2$ suspended in the positive octant, projecting the exponentiated point straight onto the simplex face.
    - **On-Screen Labels (EN-only, 1–3 words)**: `Exponentiate` | `Normalize` | `Simplex Δ²`

47. **`l04_47_multinomial_as_exp_family`** (`reveal`)
    - **Visual Stage**: Centered `g.tex` `aligned` displays the multinomial exponential-family reduction: $\phi_k = 1 - \sum_{i=1}^{k-1}\phi_i$, $(T(y))_i = \mathbf{1}\{y=i\} \in \mathbb{R}^{k-1}$, $b(y)=1$, $\eta_i = \log(\phi_i/\phi_k)$ ($\eta_k=0$), and $a(\eta) = \log\left(1+\sum_{j=1}^{k-1}e^{\eta_j}\right)$, linking downward to the exact same softmax fraction.
    - **On-Screen Labels (EN-only, 1–3 words)**: `Multinomial GLM` | `T(y) ∈ ℝᵏ⁻¹` | `Pin ηk = 0`

48. **`l04_48_softmax_overparam_question`** (`question` · **Question #3 · `holdFrames: 180`**)
    - **Visual Stage**: Centered `g.tex` suspends the full softmax ratio while every parameter simultaneously floats a glowing gold shift $(\theta_i - \textcolor{gold}{c})^T x$; left and right contrast `k Vectors` versus `k−1 Vectors + θk = 0`. Geometry ends at `y=775`, leaving `(960, 843)` completely open for the `3.0s` `#FFD43B` countdown arc.
    - **On-Screen Labels (EN-only, 1–3 words)**: `Shift θᵢ − c` | `k vs. k−1` | `Pause & Think`

49. **`l04_49_shift_invariance_and_theta_k_zero`** (`reveal` · **Archival Card #3 — 300gsm Cotton Paper**)
    - **Visual Stage**: Smooth transition to 300gsm archival cotton-paper card (`#F2F1EC`, watercolor/ink margin accents, `1px #C8C6BE` rule, 84% width, bottom `y=860`, citation `Ma & Ng, CS229 Notes §2.3 & §3.2`): clean cancellation of $e^{-c^T x}$ from numerator and denominator, setting $c = \theta_k \implies \theta_k = \vec{0}$, and the $k=2$ collapse straight to $\phi_1 = \frac{1}{1+e^{-\theta_1^T x}}$.
    - **On-Screen Labels (EN-only, 1–3 words)**: `Shift Invariance` | `Pin θk = 0` | `k = 2 → Logistic`

50. **`l04_50_dual_views_converge`** (`prose`)
    - **Visual Stage**: Back to pure `#000000`: two luminous streams from the left (upper `GLM Path`, lower `Logits Path`) merge seamlessly into the central softmax equation, which extends a fresh gold loss track rightward into cross-entropy.
    - **On-Screen Labels (EN-only, 1–3 words)**: `GLM Path` | `Logits Path` | `One Formula`

---

## Part 6 · Cross-Entropy Loss, Gradients & Grand Unification (Cues 51–60)

> Primary source: `[01:18:35–01:21:53]` · `main_notes.txt` §2.3 pp. 26–27 Eqs. 2.12–2.19 & Ch. 4 bridge. Cues `#51`/`#53`/`#55`/`#57`/`#59` drive the live simplex, Voronoi gradient descent, and grand prism finale. No archival card, no question cue.

51. **`l04_51_true_vs_predicted_distribution`** (`prose` · **`cinema3d.ts` 3D Simplex Stage**)
    - **Visual Stage**: Left pairs two 3-bar distributions—predicted $\hat{p}(y|x)$ and sharp one-hot ground-truth $p(y)$ (height `1.0` on triangle, `0` elsewhere); right `cinema3d.ts` lights both the interior point $\hat{p}$ and the triangle corner $e_\triangle = (1,0,0)$ on $\Delta^2$ with a soft gold tension arc between them.
    - **On-Screen Labels (EN-only, 1–3 words)**: `Predicted p̂` | `One-Hot Target p` | `Pull to Vertex`

52. **`l04_52_cross_entropy_definition`** (`reveal`)
    - **Visual Stage**: Top `g.tex` writes $H(p, \hat{p}) = -\sum_{c=1}^{k} \textcolor{cyan}{p(c)} \log \textcolor{green}{\hat{p}(c)}$; below, a smooth glowing coral curve plots $-\log q$ over $q \in (0, 1]$, showing zero penalty at $q = 1$ and steep divergence as $q \to 0$.
    - **On-Screen Labels (EN-only, 1–3 words)**: `Cross-Entropy` | `Non-Negative` | `Zero at Match`

53. **`l04_53_one_hot_collapse_to_nll`** (`reveal` · **`cinema3d.ts` 3D Simplex Stage**)
    - **Visual Stage**: Top `g.tex` expands $-1\cdot\log\hat{p}_\triangle - 0\cdot\log\hat{p}_\square - 0\cdot\log\hat{p}_\circ$, dissolving the two zero-weighted terms smoothly into dust and collapsing cleanly to $\ell_{\text{ce}}(t, y) = -\log\frac{\exp(\theta_y^T x)}{\sum_{j=1}^k \exp(\theta_j^T x)}$; a crisp gold badge below marks `CE = NLL`.
    - **On-Screen Labels (EN-only, 1–3 words)**: `One-Hot Collapse` | `−log p̂(y)` | `CE = NLL`

54. **`l04_54_dataset_nll_objective`** (`prose`)
    - **Visual Stage**: Single-example $\ell_{\text{ce}}$ replicates and sums cleanly into $\ell(\theta) = \sum_{i=1}^{m} \ell_{\text{ce}}\big((\theta_1^T x^{(i)}, \dots, \theta_k^T x^{(i)}), y^{(i)}\big)$ in a single `g.tex`, resting above a smooth glowing green convex bowl silhouette symbolizing global convexity.
    - **On-Screen Labels (EN-only, 1–3 words)**: `Dataset Loss` | `Softmax-CE` | `Globally Convex`

55. **`l04_55_clean_logit_gradient`** (`reveal` · **`cinema3d.ts` 3D Simplex Stage**)
    - **Visual Stage**: Top `g.tex` reveals $\frac{\partial \ell_{\text{ce}}(t, y)}{\partial t_i} = \textcolor{green}{\phi_i} - \textcolor{cyan}{\mathbf{1}\{y = i\}}$ and vectorized $\frac{\partial \ell_{\text{ce}}}{\partial t} = \phi - e_y$; below, force arrows animate over the probability bars and 3D simplex—an upward green push on the true class, downward coral pulls on the false classes.
    - **On-Screen Labels (EN-only, 1–3 words)**: `∂ℓ/∂t = φ − ey` | `Boost True` | `Suppress Others`

56. **`l04_56_chain_rule_theta_gradient`** (`reveal`)
    - **Visual Stage**: Centered `g.tex` `aligned` executes the chain rule in one sweep: $\frac{\partial \ell_{\text{ce}}}{\partial \theta_i} = \frac{\partial \ell_{\text{ce}}}{\partial t_i}\cdot\frac{\partial t_i}{\partial \theta_i} = (\phi_i - \mathbf{1}\{y=i\})\,x$, then expands seamlessly to batch gradient $\nabla_{\theta_i}\ell(\theta) = \sum_{j=1}^{m}(\phi_i^{(j)} - \mathbf{1}\{y^{(j)}=i\})\,x^{(j)}$ (Eq. 2.19).
    - **On-Screen Labels (EN-only, 1–3 words)**: `Chain Rule` | `(φᵢ − 1{y=i}) x` | `Ready for GD`

57. **`l04_57_softmax_gd_in_action`** (`number` · **`cinema3d.ts` Flagship Dual Stage**)
    - **Visual Stage**: Live 50/50 synchronized animation: left 2D plane smoothly rotates the three glowing Voronoi regions across `Iter 0 → 20 → 50 → 100` to lock around triangles, squares, and circles; right `cinema3d.ts` 3D simplex $\Delta^2$ glides the predicted dot straight into the triangle vertex while a compact loss curve falls smoothly to zero.
    - **On-Screen Labels (EN-only, 1–3 words)**: `Regions Converge` | `Simplex Path` | `Loss Drops`

58. **`l04_58_universal_update_echo`** (`reveal`)
    - **Visual Stage**: Centered single `g.tex` `aligned` stacks all four update rules—Perceptron, Least Squares, Logistic, Softmax—while their shared structural heart `\textcolor{gold}{(y - h_\theta(x))\,x}` illuminates in warm synchronized gold down the column.
    - **On-Screen Labels (EN-only, 1–3 words)**: `Four Rules` | `(Target − Pred) · x` | `Mystery Solved`

59. **`l04_59_unified_glm_atlas`** (`reveal` · **`cinema3d.ts` Finale 3D Prism**)
    - **Visual Stage**: Grand panoramic `cinema3d.ts` finale: gold linear beam $\eta = \theta^T x$ enters the turning 3D exponential-family prism and fans into four glowing master wings—`Gaussian → OLS`, `Bernoulli → Logistic`, `Poisson → Counts`, `Multinomial → Softmax`—each crowned by $g(\eta)=\nabla_\eta a(\eta)$ and a soft green convexity arc.
    - **On-Screen Labels (EN-only, 1–3 words)**: `Unified GLM` | `g(η) = ∇a(η)` | `Convex NLL`

60. **`l04_60_discriminative_to_generative_bridge`** (`prose`)
    - **Visual Stage**: Pure `#000000` canvas settles calmly: left cyan-gold arrow $x \to p(y|x)$ gathers today's discriminative models and gently dims; right reveals two nascent glowing Gaussian contours $p(x|y)$ and prior $p(y)$ linked by a faint reverse Bayes' rule arc, closing cleanly for Lecture 5.
    - **On-Screen Labels (EN-only, 1–3 words)**: `Discriminative p(y|x)` | `Generative p(x|y)` | `Bayes' Rule`
