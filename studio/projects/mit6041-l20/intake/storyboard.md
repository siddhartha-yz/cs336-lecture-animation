# Storyboard · MIT 6.041 / RES.6-012 Lecture 20: Central Limit Theorem

---

> **Primary Source**: Prof. John Tsitsiklis, MIT 6.041 / RES.6-012 Fall 2010 Lecture 20 (`Tx7zzD4aeiA`, 51:23) & Bertsekas & Tsitsiklis, *Introduction to Probability*, 2nd Edition (2008), Chapter 5 §5.4 (*The Central Limit Theorem*: Formal Statement, Normal Table Lookup $\Phi(z)$, Example 5.5 Package Shipping, Polling Revisited, De Moivre–Laplace Binomial Approximation & $\pm 1/2$ Continuity Correction, Poisson-Process Paradox & Asymptotic Regimes).
> **Visual Constitution**: **True 3B1B v4 Gold Standard** · Pure English Canvas (`on_screen_terms: "en"`, 0 Chinese chars) · Zero `g.rect()` Box-Slop (`studio/core/visuals.ts` living geometry + `studio/core/cinema3d.ts` 3D mathematical stages) · Locked 2D Camera (`breatheCam` `ampScale=0, ampY=0`, 60-frame static shimmer = 0) · Bottom Subtitle Clear Zone (`y = 890..1080` spotless) · Frame-Locked Word Beats (`onAt(b, wordFrame, dur)` synced to local `faster-whisper` word-clock, zero `b.t`).
> **Signature Landmarks**:
> - **4 `cinema3d` 3D Mathematical Stages**: `s07` (3D Brownian Diffusion Cloud vs. Heavy-Tailed Financial Return Ridge), `s20` (3D Standardization Funnel morphing Poll Sample Fraction $M_n$ into Unit Bell $Z_n$), `s34` (3D Binomial(36, 0.5) Bar Cathedral overlaid by $\mathcal{N}(18, 9)$ Surface slicing bar 21 in half), `s42` (3D Paradox Arena pitting fixed discrete $\mathrm{Poisson}(1)$ Pillars against the phantom Gaussian Bell).
> - **3 Archival 300gsm Cotton-Paper Plates (`>= 12 min` apart)**: `s16` (Act 2 finale, ~17.0m — *The Central Limit Theorem Codex: Standardization, CDF Rigor & Convergence Speed §5.4*), `s32` (Act 4 finale, ~34.0m, `+17.0m` — *Applied CLT Field Manual: Package Shipping & Statistical Polling §5.4*), `s47` (Act 6 climax, ~50.0m, `+16.0m` — *De Moivre–Laplace Continuity Correction & CLT vs. Poisson Regimes §5.4*).
> - **4 Interactive 3.0s Question Holds (`holdFrames: 180`, `#FFD43B` arc at `(960, 843)`)**: `s12` (~12.7m), `s23` (~24.4m), `s35` (~37.2m), `s43` (~45.8m).
> - **Color Language (`PALETTE.*` + `PAPER_INK.*`)**: Underlying i.i.d. random variables $X_i$, true mean $\mu$, true fraction $f$, and exact Binomial/Poisson PMFs in `P.cyan` (`#19B5FE` / `#58C4DD`); Standardized variable $Z_n$, normal table thresholds $z, c, 1.96$, and $\pm 1/2$ midpoints in `P.gold` (`#FFD43B`); Standard normal bell $\mathcal{N}(0, 1)$, CDF $\Phi(c)$, valid CLT approximations, and safe conservative bounds in `P.green` (`#2EC492`); Multi-variable convolutions, affine mappings, and 3D probability landscapes in `P.violet` (`#B87BFF`); Error tails, lattice gaps, financial heavy-tail shocks, and violated CLT hypotheses in `P.coral` (`#E84C5C`).

---

## Act 1 — Formal Statement of the Central Limit Theorem & Why Normals Rule Nature (`s01`–`s08`, L20 `00:00–07:20`, §5.4)

- **`s01_l20_opening_limit_summit`** (`body`, `00:00–01:12`):
  - **Living Metaphor**: Across velvet `#000000`, a constellation of glowing cyan i.i.d. probability pulses (`X_1, X_2, \dots, X_n`) streams rightward into a luminous summation prism forming `S_n = X_1 + \cdots + X_n`. As `n` climbs (`n = 1 \to 5 \to 20 \to 60`), the resulting unscaled curve slides steadily rightward (`n\mu`) while flattening into a wide dim mist (`\mathrm{var}(S_n) = n\sigma^2 \to \infty`), illustrating visually why raw `S_n` cannot converge to any limiting curve.
  - **Minimalist Typography**: Single-call `g.tex` `S_n = X_1 + X_2 + \cdots + X_n`, `\mathbb{E}[S_n] = n\mu`, `\mathrm{var}(S_n) = n\sigma^2` with clean two-word labels (`i.i.d. Inputs`, `Unscaled Drift`).

- **`s02_standardization_anchor`** (`body`, `01:12–02:30`):
  - **Two-Stage Mechanical Standardization (`phaseSwap`)**: First, a glowing golden tether pulls the drifting curve of `S_n` smoothly backward by `-n\mu` onto a fixed vertical anchor beam at `0` (`zero mean`). Second, twin golden caliper braces compress the widening curve horizontally by `1/(\sigma\sqrt{n})` until its spread locks cleanly onto width `1` (`unit variance`).
  - **Formula Lock**: Single-call `g.tex` writes `Z_n = \frac{S_n - n\mu}{\sigma\sqrt{n}}` alongside immovable invariants `\mathbb{E}[Z_n] = 0` and `\mathrm{var}(Z_n) = 1` as `n` sweeps from `2` to `50` with the curve held squarely in place!

- **`s03_clt_cdf_theorem`** (`body`, `02:30–03:22`):
  - **CDF Morph to Universal Standard Normal**: On a twin horizontal stage, the left shows the empirical CDF curve `F_{Z_n}(c) = P(Z_n \le c)` tightening onto a radiant emerald S-curve `\Phi(c)` as `n` climbs; the right shows the matching emerald **standard normal** bell `\mathcal{N}(0, 1)` shaded from `-\infty` up to a gliding golden threshold `c`.
  - **Hero Theorem (`phaseSwap`)**: Single-call `g.tex` locks `\lim_{n \to \infty} P(Z_n \le c) = \Phi(c) = \frac{1}{\sqrt{2\pi}} \int_{-\infty}^{c} e^{-t^2/2}\,dt` (`\forall c \in \mathbb{R}`).

- **`s04_universality_two_numbers`** (`body`, `03:22–04:05`):
  - **Five Shapes, One Destiny**: Five wildly disparate cyan source shapes (skewed exponential, twin-peak bimodal, discrete die stems, U-shaped beta arc, sawtooth ramp) flow independently through a glowing standardization prism labeled strictly with two numbers `(\mu, \sigma^2)`. Out the right side, every single stream converges onto the IDENTICAL emerald standard normal CDF `\Phi(c)`!
  - **Minimal Labels**: `Any finite \mu, \sigma^2` connected via `drawCalloutArc` to `Universal \Phi(c)`.

- **`s05_convolution_shortcut`** (`body`, `04:05–04:38`):
  - **Tangled Convolution Web vs. One Table Beam (Hairline Spine, Zero Boxes)**: Left stage renders an exploding violet lattice of `n`-fold nested convolution integrals `(f_X * f_X * \cdots * f_X)(s)` snarling into computational gridlock. Right stage replaces the entire web with a single crisp golden ray striking a clean minimalist standard normal lookup grid (`z \mapsto \Phi(z)`), delivering immediate numerical answers.

- **`s06_brownian_motion_noise`** (`body`, `04:38–06:15`):
  - **Living Microscopic Brownian Chamber**: Inside a circular sapphire fluid viewport, a luminous golden dust particle jitters organically under hundreds of tiny radial cyan molecular impact streaks arriving from all directions. A vertical projection beam traces the particle's horizontal `x`-displacement across dozens of independent 1-second trajectories onto a horizontal axis below, organically stacking a smooth emerald Gaussian histogram!

- **`s07_financial_markets_heavy_tails`** (`body`, `06:15–07:20`, **`cinema3d` Stage #1**):
  - **3D Brownian Diffusion vs. Heavy-Tailed Financial Shock Ridge**: `cinema3d.ts` renders an emerald Gaussian bell surface glowing softly across time alongside a dramatic coral empirical financial-return surface whose center matches the bell yet flares unmistakably outward in glowing coral outer wings (`heavy tails`). Floating callout arcs mark `First Model` vs. `Extreme Events` — capturing Tsitsiklis's sharp Fall 2010 caveat!

- **`s08_normal_table_mechanics`** (`body`, `§5.4` Normal Table Bridge):
  - **Interactive Standard Normal Bell Compass**: A crisp centered emerald bell `\mathcal{N}(0, 1)` cycles smoothly through the four essential table maneuvers via `phaseSwap`:
    1. Direct lookup `P(Z \le z) = \Phi(z)` (left shade up to `z > 0`),
    2. Symmetry reflection `\Phi(-z) = 1 - \Phi(z)` (mirroring across `0`),
    3. Right tail `P(Z > z) = 1 - \Phi(z)` (coral upper wing),
    4. Two-sided tail `P(|Z| \ge z) = 2(1 - \Phi(z))` (symmetric coral twin wings) — priming all calculations ahead!

---

## Act 2 — CDF vs. PMF Rigor, Practical $S_n$ Usage & Convergence Speed (`s09`–`s16`, L20 `07:20–15:15`, §5.4)

- **`s09_cdf_not_pmf_precision`** (`body`, `07:20–08:06`):
  - **Precision Magnifying Lens (Zero Boxes)**: Displays `\lim_{n \to \infty} P(Z_n \le c) = \Phi(c)` with a radiant emerald halo circling `CDF` while gentle coral warning rings appear beside `PMF` and `PDF` (`not guaranteed in general`). Sets up Tsitsiklis's off-slide counterexample comparing two discrete twins!

- **`s10_two_discrete_twins_setup`** (`body`, `08:06–09:16`):
  - **Matched-Moment Twins & Convolved PMF Clash**: Top mini-axes introduce Distribution A on `\{1, 4, 7\}` (cyan circular stems, period `3`) and Distribution B on `\{1, 2, 4, 6, 7\}` (violet cross stems, fine spacing), both sharing identical golden mean beacon `\mu = 4` and identical variance caliper `\sigma^2`. Below, summing `n = 8` copies unveils the dramatic clash: Distribution A's bullets tower `3\times` taller exclusively on every third integer (`8, 11, 14, \dots`), while Distribution B's crosses form a dense low carpet across every consecutive integer!

- **`s11_cdfs_collapse_together`** (`body`, `09:16–10:25`):
  - **Staircase CDF Convergence Miracle**: Smoothly integrates both clashing PMFs from `s10` upward into cumulative staircases! At `n = 8`, both the cyan period-3 staircase (larger steps every 3 units) and the violet unit-step staircase hug the exact same glowing emerald normal CDF `\Phi`. Stepping to `n = 16`, both staircases tighten directly onto `\Phi`, visually cementing why CLT is strictly a CDF convergence theorem!

- **`s12_lattice_pmf_question`** (`question`, `08:45–10:15`, **Question Hold #1 · `holdFrames: 180`**):
  - **Lattice Periodicity Diagnostic (`y \in [110, 690]`)**: Freezes a zoomed window of `S_8` from Distribution A (`\{1, 4, 7\}`) near `k = 32`: towering cyan bullets stand at `29, 32, 35` while empty coral hollow rings sit at `30, 31, 33, 34` beneath a faint emerald normal curve.
  - **Three Clean Options & Spotless Countdown Zone**: Above `y = 740`, crisp `g.tex` asks why `p_{S_8}(k)` cannot match the normal bell at every integer, with three floating options (`Period 3 gaps`, `Infinite var`, `Nonzero mean`, zero boxes). **Zone `(880..1040, 770..885)` and bottom corridor `y = 890..1080` stay 100% black `#000000`** for the 3.0s `#FFD43B` arc at `(960, 843)`.

- **`s13_practical_sn_affine_bridge`** (`body`, `10:25–11:15`):
  - **Resolution & Affine Bridge**: Illuminates `Period 3 gaps` (`k \equiv 2 \pmod 3`), then pivots to practical engineering: a smooth glowing violet affine rail stretches and shifts `Z_n \sim \mathcal{N}(0, 1)` into `S_n = \sigma\sqrt{n}\,Z_n + n\mu \approx \mathcal{N}(n\mu, n\sigma^2)` (citing Lecture 10's affine invariance of normals!). Hairline split clarifies: *Strict limit: `Z_n`* vs. *Practical calculation: `S_n`*.

- **`s14_symmetric_uniform_convergence`** (`body`, `11:15–13:35`):
  - **Four-Stage Uniform Convolution Symphony**: Morphs a glowing cyan discrete uniform PMF on `\{1, \dots, 8\}` smoothly through `n = 1` (flat rectangle) $\to$ `n = 2` (razor-crisp triangle) $\to$ `n = 4` (soft emerald-kissed bell) $\to$ `n = 32` (perfectly hugging the overlaid emerald Gaussian curve!). Live progress gauge tracks diminishing max-error down toward zero!

- **`s15_skewed_geometric_lag`** (`body`, `13:35–15:15`):
  - **Asymmetric Truncated Geometric Marathon**: Launches from a steeply right-skewed coral-cyan truncated geometric PMF (`n = 1`). Sweeping `n = 8` shows a steep left cliff and sluggish right tail vs. the symmetric emerald bell ghost; `n = 16` narrows the tilt; `n = 32` finally hugs the bell closely with only a whisper of asymmetry — illustrating Tsitsiklis's practical `n \approx 20\text{–}30` rule of thumb!

- **`s16_clt_foundations_plate`** (`body`, **300gsm Archival Cotton-Paper Plate #1 · §5.4**):
  - **Full-Frame Archival Specimen** (`g.paper(box, a, seed)`, `x \in [96, 1824]`, `y \in [64, 856]`, `PAPER_INK.*`, `g.booktabsRule`, `g.inkLine`, `g.watercolor`, **0 CJK, 0 boxes**):
  - **Two-Column Monograph (`§5.4 · The Central Limit Theorem Codex`)**:
    - *Left Column*: Formal CLT (`Z_n = (S_n - n\mu)/(\sigma\sqrt{n})`, `\lim P(Z_n \le c) = \Phi(c)`), Universality of `(\mu, \sigma^2)`, Practical `S_n \approx \mathcal{N}(n\mu, n\sigma^2)`, Brownian Motion & Financial Heavy-Tail Caveat.
    - *Right Column*: Inked `\{1,4,7\}` vs. `\{1,2,4,6,7\}` PMF-clash & CDF-convergence sketch + booktabs Convergence Speed Comparison (`Uniform[1..8]` at `n=2,4,32` vs. `Truncated Geometric` at `n=8,16,32`).

---

## Act 3 — Package Shipping (§5.4 Example 5.5) & Polling Revisited with CLT (`s17`–`s24`, L20 `15:15–21:30`, §5.4)

- **`s17_package_shipping_setup`** (`body`, `§5.4 Example 5.5`):
  - **Cargo Airplane Loading Silhouettes**: A minimalist geometric cargo plane fuselage sits on a clean balance axis rated at `3,000\text{ lbs}` (coral limit beam). One hundred glowing cyan cargo packages stream onto the scale, each drawn from a flat `Uniform[5, 50]` weight distribution directly below (`drawBrace` width `45`). Single-call `g.tex` computes single-package `\mu = 27.5\text{ lbs}` and `\sigma^2 = \frac{45^2}{12} = 168.75`.

- **`s18_package_shipping_solution`** (`body`, `§5.4 Example 5.5`):
  - **Three-Line Cargo Overload Solution (`phaseSwap`)**: Scales moments across `n = 100`: `\mathbb{E}[S_{100}] = 2{,}750\text{ lbs}`, `\mathrm{var}(S_{100}) = 16{,}875`, `\sigma_{S_{100}} \approx 129.9\text{ lbs}`. Plots the approximating normal bell `\mathcal{N}(2750, 16875)` centered at `2,750` with a coral overload tail past `3,000`; standardizing shifts the boundary to `z = \frac{3000 - 2750}{129.9} \approx 1.92`, reading `1 - \Phi(1.92) = 1 - 0.9726 = 0.0274` (`2.74%` risk)!

- **`s19_polling_revisited_setup`** (`body`, `15:15–17:10`):
  - **Return to the Pollster's Arena**: Re-summons Lecture 19's glowing voter field (`X_i \sim \mathrm{Bernoulli}(f)`, sample fraction `M_n = S_n / n`) and the exact boss contract: `P(|M_n - f| \ge 0.01) \le 0.05` (`\pm 1\%` accuracy at `95\%` confidence). Overhead looms a massive coral ghost bar labeled `Chebyshev: n = 50,000`, challenging the Central Limit Theorem to slice it down!

- **`s20_massaging_event_to_zn`** (`body`, `17:10–18:55`, **`cinema3d` Stage #2**):
  - **3D Standardization Funnel**: `cinema3d.ts` renders the binomial sample-fraction distribution `M_n` morphing step-by-step down a glowing violet algebraic funnel directly onto the emerald unit bell `Z_n`:
    1. `|M_n - f| \ge 0.01 \iff \left|\frac{S_n - nf}{n}\right| \ge 0.01`,
    2. Divide by `\sigma` and shift `\sqrt{n}` rightward: `\left|\frac{S_n - nf}{\sigma\sqrt{n}}\right| \ge \frac{0.01\sqrt{n}}{\sigma}`,
    3. Apply CLT (`Z_n \to Z`): `P\!\left(|Z| \ge \frac{0.01\sqrt{n}}{\sigma}\right)`.

- **`s21_unknown_sigma_obstacle`** (`body`, `18:55–19:55`):
  - **The Circular $\sigma$-Catch & Parabolic Ceiling**: Pulsing coral ring spotlights `\sigma = \sqrt{f(1 - f)}` inside the denominator of `0.01\sqrt{n}/\sigma`: we don't know `f`! Smoothly unfolds the cyan semicircle-like standard-deviation arch `\sigma(f) = \sqrt{f(1 - f)}` across `f \in [0, 1]`, peaking squarely at `(1/2, 1/2)` — locking the universal worst-case ceiling `\sigma \le \frac{1}{2}`!

- **`s22_conservative_bound_direction`** (`body`, `19:55–21:25`):
  - **Inversion & Tail Containment Geometry**: On the right half of the emerald `\mathcal{N}(0, 1)` bell, two golden vertical markers drop onto the `z`-axis: `0.02\sqrt{n}` on the **left** and the true unknown `0.01\sqrt{n}/\sigma` further to the **right** (since `\sigma \le 1/2 \implies 1/\sigma \ge 2`). Shading shows unmistakably that the coral tail from `0.02\sqrt{n}` outward strictly *swallows* the true inner tail from `0.01\sqrt{n}/\sigma` outward: `P(|Z| \ge 0.01\sqrt{n}/\sigma) \le P(|Z| \ge 0.02\sqrt{n})`!

- **`s23_inequality_direction_question`** (`question`, `19:55–21:15`, **Question Hold #2 · `holdFrames: 180`**):
  - **Sign-Trap Diagnostic (`y \in [110, 690]`)**: Shows the emerald bell with a specific true value `f = 0.20` (`\sigma = 0.40`) plotted at `z_{\text{true}} = 0.025\sqrt{n}` and a candidate conservative marker sliding inward to `z_{\text{bound}} = 0.02\sqrt{n}` (left of `z_{\text{true}}`).
  - **Three Clean Options & Spotless Countdown Zone**: Above `y = 740`, crisp `g.tex` asks what replacing unknown `\sigma` by `1/2` does to the estimated error probability, with three floating options (`Overestimates (safe)`, `Underestimates (unsafe)`, `Unchanged`, zero boxes). **Zone `(880..1040, 770..885)` and bottom corridor `y = 890..1080` stay 100% black `#000000`** for the 3.0s `#FFD43B` arc.

- **`s24_conservative_bound_resolution`** (`body`, `20:32–21:30`):
  - **Live $f = 0.20$ Containment Verification**: `Overestimates (safe)` illuminates radiant gold! Highlighting the extra emerald buffer strip between `0.02\sqrt{n}` and `0.025\sqrt{n}` proves why enforcing `P(|Z| \ge 0.02\sqrt{n}) \le 0.05` mathematically guarantees our true polling error stays strictly below `5%` for EVERY possible population fraction `f \in [0, 1]`!

---

## Act 4 — Forward & Backward Polling Solutions ($50{,}000 \to 9{,}604$) & The Two CLT Modes (`s25`–`s32`, L20 `21:30–28:45`, §5.4)

- **`s25_polling_forward_10000`** (`body`, `21:30–22:55`):
  - **Forward Trial at $n = 10{,}000$ (`phaseSwap`)**: Plugs `n = 10{,}000 \implies \sqrt{n} = 100 \implies 0.02 \times 100 = 2` directly onto symmetric golden markers `-2` and `+2` on the emerald `\mathcal{N}(0, 1)` bell! Twin outer coral wings illuminate (`2\,P(Z \ge 2) = 2(1 - \Phi(2))`), while a glowing table cursor locks onto `\Phi(2) = 0.9772`, computing `2(1 - 0.9772) = 0.0456` (`4.56%`)!

- **`s26_leeway_below_five_percent`** (`body`, `22:55–24:15`):
  - **The 5× Collapse & Extra Margin**: On a clean horizontal gauge, Chebyshev's giant `50,000` bar shrinks dramatically by `5\times` down to `10,000` voters — while an error dial next to it reads `4.56%`, sitting comfortably *below* the `5.00%` golden spec line! A glowing reverse-arrow indicates we can push `n` even lower by running the normal table backwards!

- **`s27_polling_backward_196`** (`body`, `24:15–26:25`):
  - **Inverse Table Lookup to `1.96` (`phaseSwap`)**: Starts from total two-tail coral error `0.05` on the emerald standard normal bell: symmetry slices it into `0.025` (right tail) + `0.025` (left tail), illuminating the entire left cumulative area `1 - 0.025 = 0.9750` in radiant emerald! A glowing golden crosshair searches INSIDE a sleek minimalist normal table grid, lands squarely on `0.9750`, and projects outward to row `1.9` and column `.06` — revealing the legendary **`z^* = 1.96`**!

- **`s28_solving_9604_victory`** (`body`, `26:25–27:04`):
  - **Exact Sample-Size Unlock (`9,604`)**: Solves `0.02\sqrt{n} = 1.96 \implies \sqrt{n} = 98 \implies n = 98^2 = 9{,}604`! Live proportional comparison (`drawHistogram`): Chebyshev's `50,000` coral bar towers above CLT's sleek emerald `9,604` bar (less than one-fifth the cost!) — exact `5%` error budget, zero wasted interviews!

- **`s29_newspaper_three_percent_mystery_solved`** (`body`, `L19+L20 Bridge, §5.4`):
  - **Solving the Newspaper Poll Cliffhanger**: Widening the golden accuracy bracket on the axis from `\pm 1\%` to `\pm 3\%` (`3\times` wider) causes `n \propto 1/\epsilon^2` to plummet by `3^2 = 9`! The `9,604` bar compresses cleanly down to **`1,067` voters** (`9604 / 9 \approx 1067`) — finally matching real-world `~1,000–1,200` voter newspaper polls to perfection!

- **`s30_two_modes_of_clt`** (`body`, `27:04–27:35`):
  - **Dual-Track Architectural Compass (Hairline Spine, Zero Boxes)**:
    - *Top Track (`Forward Mode`)*: Known `n` $\xrightarrow{\text{standardize}}$ `z` $\xrightarrow{\Phi(z)}$ Probability (`10,000 \mapsto 4.56\%`).
    - *Bottom Track (`Backward Mode`)*: Target Probability $\xrightarrow{\Phi^{-1}}$ Critical `z^*` $\xrightarrow{\text{solve}}$ Sample Size `n` (`5\% \mapsto 1.96 \mapsto 9,604`).

- **`s31_binomial_gateway_transition`** (`body`, `27:35–28:45`):
  - **From Pollsters to General Binomial($n, p$)**: Morphs `f` smoothly into general success probability `p` across a stream of cyan `Bernoulli(p)` coin pulses summing into `S_n \sim \mathrm{Binomial}(n, p)`. Displays exact moments `\mathbb{E}[S_n] = np` and `\mathrm{var}(S_n) = np(1 - p)`, locking `Z_n = \frac{S_n - np}{\sqrt{np(1 - p)}} \to \mathcal{N}(0, 1)` as the gateway to Act 5!

- **`s32_applied_clt_plate`** (`body`, **300gsm Archival Cotton-Paper Plate #2 · §5.4**):
  - **Full-Frame Archival Specimen** (`g.paper`, spaced `+17 min` after Plate #1, 0 CJK, 0 boxes, `PAPER_INK.*`, `g.booktabsRule`, `g.watercolor`):
  - **Two-Column Monograph (`§5.4 · Applied CLT Field Manual: Shipping & Polling`)**:
    - *Left Column*: Example 5.5 Cargo Plane (`100` packages `Uniform[5, 50]`, `\mathbb{E}[S_{100}] = 2750`, `\sigma = 129.9`, `z = 1.92 \implies P(S_{100} > 3000) \approx 2.74\%`) + Forward vs. Backward CLT workflow.
    - *Right Column*: Polling Conquest booktabs table comparing Chebyshev (`\pm 1\%: 50,000`; `\pm 3\%: 5,556`) against CLT via `\sigma \le 1/2` (`\pm 1\%: 9,604`; `\pm 3\%: 1,067`) with hand-inked `z^* = 1.96` two-tail watercolor bell.

---

## Act 5 — De Moivre–Laplace Binomial Approximation & The $\pm 1/2$ Continuity Correction (`s33`–`s40`, L20 `28:45–42:40`, §5.4)

- **`s33_binomial_36_naive_clt`** (`body`, `28:45–30:55`):
  - **Binomial(36, 0.5) Board Walkthrough (`phaseSwap`)**: Displays `n = 36, p = 1/2` giving crisp integer moments `\mathbb{E}[S_{36}] = 18`, `\mathrm{var}(S_{36}) = 9`, `\sigma_{S_{36}} = 3`! Plots the cyan Binomial bars centered at `18` with golden cutoff at `21`. Standardizing `P(S_{36} \le 21)` yields `P(Z_{36} \le (21 - 18)/3) = P(Z_{36} \le 1) \approx \Phi(1) = 0.8413`!

- **`s34_exact_binomial_gap`** (`body`, `30:55–32:55`, **`cinema3d` Stage #3**):
  - **3D Binomial Cathedral vs. Normal Veil**: `cinema3d.ts` renders the exact discrete cyan Binomial(36, 0.5) bars glowing beneath a translucent emerald normal arch `\mathcal{N}(18, 9)`. Comparing totals unveils the gap: exact `\sum_{k=0}^{21} \binom{36}{k}(0.5)^{36} = 0.8785` vs. naive CLT `0.8413` (`-0.0372` shortfall!). Camera zooms straight onto integer bar `21` (`[20.5, 21.5]`): the vertical slice at `21.0` bisects bar `21` right down the middle, lopping off its entire coral right half `[21, 21.5]`!

- **`s35_three_equivalent_events_question`** (`question`, `32:55–34:30`, **Question Hold #3 · `holdFrames: 180`**):
  - **Zoomed Bar 21 & Bar 22 Cross-Section (`y \in [110, 690]`)**: Ultra-crisp close-up of integer bars `20, 21, 22` under the glowing emerald `\mathcal{N}(18, 9)` curve. Three golden vertical candidate lasers stand at `21.0` (chopping bar 21 in half $\to 0.8413$), `21.5` (clean gap between bars 21 & 22), and `22.0` (slicing into bar 22 $\to 0.9088$).
  - **Three Clean Options & Spotless Countdown Zone**: Above `y = 740`, crisp `g.tex` notes `\{S_{36} \le 21\} = \{S_{36} < 22\} = \{S_{36} \le 21.5\}` and asks which continuous normal cutoff captures bar 21 accurately (`21.0`, `21.5`, `22.0`, zero boxes). **Zone `(880..1040, 770..885)` and bottom corridor `y = 890..1080` stay 100% black `#000000`** for the 3.0s `#FFD43B` arc.

- **`s36_half_correction_miracle`** (`body`, `34:30–36:55`):
  - **The `+1/2` Precision Leap (`phaseSwap`)**: `21.5` ignites radiant gold, smoothly sweeping emerald shading across the missing right half `[21, 21.5]` to fill bar `21` completely! Updates standardization live: `z = \frac{21.5 - 18}{3} = 1 + \frac{0.5}{3} \approx 1.17 \implies \Phi(1.17) = 0.8790`! Side-by-side scoreboard compares Naive `0.8413` (err `0.0372`) $\to$ Corrected `0.8790` vs. Exact `0.8785` (err `0.0005` — **74× tighter**)!

- **`s37_single_point_pmf_problem`** (`body`, `36:55–38:55`):
  - **Rescuing Single-Point Probability $P(S_{36} = 19)$**: First drops an infinitesimally thin coral needle at `x = 19` under the continuous curve (`\text{Area} = 0`, useless!). Then expands smoothly outward by `\pm 1/2` to the unit-width emerald window `[18.5, 19.5]` — visually sweeping all continuous normal mass closer to `19` than to `18` or `20` right onto bar `19`!

- **`s38_pmf_19_calculation`** (`body`, `40:05–41:55`):
  - **Two-Sided Standardization & CDF Subtraction (`phaseSwap`)**: Standardizes `18.5 \le S_{36} \le 19.5`:
    1. Subtract `18` and divide by `3`: `\frac{0.5}{3} \le Z_{36} \le \frac{1.5}{3}`,
    2. Approximate with `Z \sim \mathcal{N}(0, 1)`: `P(0.17 \le Z \le 0.50) = \Phi(0.50) - \Phi(0.17)`,
    3. Table values: `0.6915 - 0.5675 = 0.1240` (exact `\Phi(0.5) - \Phi(1/6) = 0.1253`) — matching exact Binomial `\binom{36}{19}(0.5)^{36} = 0.1251` to the third decimal place!

- **`s39_de_moivre_laplace_history`** (`body`, `39:05–40:05`, §5.4):
  - **A 300-Year Historical Timeline Arc**: Luminous golden timeline curves across the dark canvas from `1733 · Abraham de Moivre (p = 1/2)` $\to$ `1812 · Pierre-Simon Laplace (general p)` $\to$ `20th Century · General CDF CLT`. Visualizes Stirling's algebraic morph turning the discrete Binomial `p = 1/2` formula directly into the Gaussian bell — revealing that the local Binomial PMF approximation was where the Central Limit Theorem began!

- **`s40_local_binomial_vs_general_cdf`** (`body`, `41:55–42:40`):
  - **Reconciling General Rigor vs. Binomial Exception (Hairline Spine)**: Left recalls Act 2's period-3 `\{1, 4, 7\}` PMF gaps where general CLT holds ONLY for CDFs; Right displays the unit-spaced Binomial bar-to-area mapping `[k - 1/2, k + 1/2]` where **De Moivre–Laplace** accurately approximates BOTH cumulative intervals and individual PMF heights!

---

## Act 6 — The Poisson-Process Paradox, When CLT Fails & Normal vs. Poisson Regimes (`s41`–`s48`, L20 `42:40–51:23`, §5.4)

- **`s41_poisson_paradox_setup`** (`body`, `42:40–45:25`):
  - **Slicing the Unit Time Interval**: A glowing cyan timeline `[0, 1]` flashes random Poisson arrivals at rate `\lambda = 1` (`X \sim \mathrm{Poisson}(1)`). Golden razor marks subdivide `[0, 1]` into `n` disjoint micro-slots of length `1/n` (`n = 4 \to 16 \to 64`), labeling slot counts `X_1, X_2, \dots, X_n` (`X = \sum X_i`). Three glowing emerald checkmarks appear one by one: `Independent ✓`, `Identically Distributed ✓`, `Finite \mu, \sigma^2 ✓` — setting the paradox trap!

- **`s42_poisson_vs_normal_clash`** (`body`, `45:00–46:15`, **`cinema3d` Stage #4**):
  - **3D Paradox Arena**: `cinema3d.ts` renders the immovable discrete cyan pillars of `\mathrm{Poisson}(1)` (`P(0) = 0.368, P(1) = 0.368, P(2) = 0.184`, strictly zero for `x < 0`, starkly skewed) directly facing a translucent coral phantom Gaussian bell stretching smoothly into negative numbers! As an overhead counter races `n = 10 \to 100 \to 10,000`, the Poisson pillars refuse to budge by a single millimeter!

- **`s43_poisson_paradox_question`** (`question`, `45:40–46:35`, **Question Hold #4 · `holdFrames: 180`**):
  - **Paradox Investigation Stage (`y \in [110, 690]`)**: Displays `X = X_1 + \cdots + X_n` over the finely chopped `[0, 1]` interval with shrinking micro-bars `X_i \sim \mathrm{Poisson}(1/n)` alongside the three satisfied checkmarks (`i.i.d. ✓`, `finite mean ✓`, `finite var ✓`) and a glaring coral contradiction bolt `\mathrm{Poisson}(1) \neq \mathcal{N}`.
  - **Three Clean Options & Spotless Countdown Zone**: Above `y = 740`, crisp `g.tex` asks which hidden CLT assumption failed, with three floating options (`Independence broke`, `Infinite variance`, `Dist. changes with n`, zero boxes). **Zone `(880..1040, 770..885)` and bottom corridor `y = 890..1080` stay 100% black `#000000`** for the 3.0s `#FFD43B` arc.

- **`s44_fixed_distribution_resolution`** (`body`, `46:35–47:52`):
  - **Unmasking the Moving Target**: `Dist. changes with n` blazes radiant gold! Split animation contrasts **Valid CLT** (a frozen cyan template `X_i` stamped identically over and over as `n` grows) against **Poisson Trick** (a shrinking coral pulse `X_i \sim \mathrm{Poisson}(1/n)` morphing into a thinner and thinner sliver every time `n` increments!). Probability theory is saved from self-destruction!

- **`s45_when_clt_works_vs_fails`** (`body`, `§5.4` Synthesis):
  - **Diagnostic Field Guide (Hairline Spine, Zero Boxes)**:
    - *Left (`CLT Works · Emerald`)*: Fixed distribution across `n`, independent summands, finite `\mu` & `0 < \sigma^2 < \infty`, moderate/large `n \gtrsim 20\text{–}30`.
    - *Right (`CLT Fails · Coral`)*: (1) Changing distribution with `n` (`Poisson(1/n)` triangular array), (2) Infinite variance / ultra-heavy tails (Cauchy / extreme market shocks), (3) Strong persistent dependence (`X_1 = X_2 = \cdots = X_n` stays un-averaged).

- **`s46_two_binomial_regimes`** (`body`, `47:52–51:15`):
  - **The Two-Regime Phase Map of $\mathrm{Binomial}(n, p)$**: A luminous 2D phase plane (`n` horizontal, `p` vertical) divided by a soft golden hyperbolic boundary `np \approx 10\text{–}20`:
    - *Upper-Right Emerald Territory (`Normal / CLT Regime`)*: Fixed `p`, `n \to \infty` — live histogram of `n = 500, p = 0.1` (`np = 50, \sigma \approx 6.71`) glows in symmetric Gaussian splendor!
    - *Lower-Right Cyan Territory (`Poisson Regime`)*: `n \to \infty, p \to 0` with small `np` — live histogram of `n = 1{,}000, p = 0.001` (`np = 1`) locks squarely onto skewed `\mathrm{Poisson}(1)`!

- **`s47_deml_and_regimes_plate`** (`body`, **300gsm Archival Cotton-Paper Plate #3 · §5.4**):
  - **Full-Frame Archival Specimen** (`g.paper`, spaced `+16 min` after Plate #2, 0 CJK, 0 boxes, `PAPER_INK.*`, `g.booktabsRule`, `g.watercolor`):
  - **Two-Column Monograph (`§5.4 · De Moivre–Laplace & Asymptotic Regimes`)**:
    - *Left Column*: Binomial `(36, 0.5)` `\pm 1/2` Continuity Correction (`0.8413 \to 0.8790` vs. exact `0.8785`; local PMF `P(S_{36} = 19) \approx 0.1240` vs. `0.1251`) with hand-inked `[18.5, 19.5]` watercolor bar area.
    - *Right Column*: Poisson Subdivision Paradox (`X_i \sim \mathrm{Poisson}(1/n)` breaks fixed distribution), CLT Failure Modes, and booktabs **Normal vs. Poisson Regime Guide** (`np > 10\text{–}20` vs. small `np`).

- **`s48_l20_grand_constellation`** (`body`, `51:10–51:23`):
  - **Lecture 20 & Chapter 5 Grand Constellation**: Full radial orbital synthesis across velvet `#000000` uniting every jewel of Lecture 20 — *Standardization `Z_n`* $\to$ *Universality & CDF Convergence `\Phi(c)`* $\to$ *Brownian Motion & Heavy-Tail Wisdom* $\to$ *Cargo Shipping (`2.74%`) & Polling (`50,000 \to 9,604 \to 1,067`)* $\to$ *De Moivre–Laplace `\pm 1/2` Correction* $\to$ *Fixed-Distribution Law & Normal vs. Poisson Regimes* — gracefully unveiling the next horizon of MIT 6.041: **Statistical Inference**!
