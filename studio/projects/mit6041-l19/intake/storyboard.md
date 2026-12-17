# Storyboard · MIT 6.041 / RES.6-012 Lecture 19: Weak Law of Large Numbers

---

> **Primary Source**: Prof. John Tsitsiklis, MIT 6.041 / RES.6-012 Fall 2010 Lecture 19 (`3eiio3Tw7UQ`, 50:13) & Bertsekas & Tsitsiklis, *Introduction to Probability*, 2nd Edition (2008), Chapter 5 §§5.1–5.3 (*Markov and Chebyshev Inequalities*, *The Weak Law of Large Numbers*, *Convergence in Probability*) and opening of §5.4 (*The Central Limit Theorem*).
> **Visual Constitution**: **True 3B1B v4 Gold Standard** · Pure English Canvas (`on_screen_terms: "en"`, 0 Chinese chars) · Zero `g.rect()` Box-Slop (`studio/core/visuals.ts` living geometry + `studio/core/cinema3d.ts` 3D mathematical stages) · Locked 2D Camera (`breatheCam` `ampScale=0, ampY=0`, 60-frame static shimmer = 0) · Bottom Subtitle Clear Zone (`y = 890..1080` spotless) · Frame-Locked Word Beats (`onAt(b, wordFrame, dur)` synced to local `faster-whisper` word-clock, zero `b.t`).
> **Signature Landmarks**:
> - **4 `cinema3d` 3D Mathematical Stages**: `s07` (3D quadratic bowl $(x-\mu)^2 f_X(x)$ lifting tails above the $c^2$ floor), `s20` (3D sequence-of-densities tunnel $(n, y, f_{Y_n}(y))$ funneling inside the $\epsilon$-corridor), `s28` (3D Penguin Sample-Mean variance pinch surface $(n, m, f_{M_n}(m))$ collapsing onto $m = \mu$), `s42` (3D Three-Scalings Cathedral comparing $S_n$, $S_n/n$, and $Z_n$).
> - **3 Archival 300gsm Cotton-Paper Plates (`>= 12 min` apart)**: `s16` (Act 2 finale, ~17.0m — *Tail-Bound Codex: Markov & Chebyshev §5.1*), `s32` (Act 4 finale, ~34.0m — *Convergence in Probability & Weak Law of Large Numbers Codex §§5.2–5.3*), `s47` (Act 6 climax, ~50.0m — *Polling Guarantees, Three Scalings & Central Limit Theorem Bridge §§5.2, 5.4*).
> - **4 Interactive 3.0s Question Holds (`holdFrames: 180`, `#FFD43B` arc at `(960, 843)`)**: `s12` (~12.8m), `s23` (~24.5m), `s36` (~38.0m), `s43` (~45.5m).
> - **Color Language (`PALETTE.*` + `PAPER_INK.*`)**: Population truth / true mean $\mu$ / true fraction $f$ / individual random variables $X_i$ in `P.cyan` (`#19B5FE` / `#58C4DD`); Sample estimators $M_n, \hat{f}$, thresholds $a, c, \epsilon$, and target corridors in `P.gold` (`#FFD43B`); Valid bounds, convergence envelopes, and standardized CLT bell $\Phi(c)$ in `P.green` (`#2EC492`); Multi-variable scaling transformations & 3D probability surfaces in `P.violet` (`#B87BFF`); Excluded tails, error events $\{|M_n-\mu|\ge\epsilon\}$, heavy spikes, and failed hypotheses in `P.coral` (`#E84C5C`).

---

## Act 1 — South Pole Penguins, Why Limit Theorems Matter & Markov's Inequality (`s01`–`s08`, L19 `00:00–09:57`, §5.1)

- **`s01_l19_opening_penguins`** (`body`, `00:21–01:29`):
  - **Living Metaphor**: Across pure `#000000`, a wide icy horizon arc cradles a shimmering constellation of hundreds of geometric penguin height silhouettes (varying glowing cyan vertical stems) spanning the South Pole. A sweeping spotlight beam illuminates the entire population to establish their exact balance point `\mathbb{E}[X]`, then narrows gracefully to highlight just $n$ randomly plucked golden height bars (`X_1, X_2, \dots, X_n`) lifted upward toward an averaging fulcrum.
  - **Minimalist Typography**: Single-call `g.tex` `\mathbb{E}[X]` (cyan) and `M_n = \frac{X_1 + \cdots + X_n}{n}` (gold), paired with crisp 2-word labels (`Population`, `Random Sample`).

- **`s02_sample_mean_vs_expectation`** (`body`, `01:29–02:33`):
  - **Number vs. Random Variable Split (Hairline Spine, Zero Boxes)**: Left stage pins a single immovable luminous cyan beacon `\mu = \mathbb{E}[X]` fixed solidly on a horizontal height axis (`deterministic number`). Right stage runs repeated quick random draws of $n$ penguins: each draw lands a distinct golden dot `M_n` at a slightly different location along the axis, gradually building a glowing histogram (`random variable`).
  - **Driving Convergence Arc**: As $n$ increments visibly (`n = 5 \to 20 \to 100`), the golden cloud contracts noticeably toward the cyan beacon while `M_n \xrightarrow{\;?\;} \mathbb{E}[X]` glows overhead.

- **`s03_why_limit_theorems`** (`body`, `02:33–04:11`):
  - **The Complexity Peak Curve**: A sweeping luminous complexity landscape plotted horizontally over `n`: at `n = 1, 2` (left, calm emerald), crisp clean PMF bars and a 2D joint surface glow effortlessly (`tractable`); at `n = 100` (center, jagged coral peak), a dizzying tangle of overlapping summation indices and nested convolutions explodes (`intractable`); pushing far right to `n \to \infty` (radiant gold valley), the tangled web melts into a single sleek, crystalline curve (`limit simplicity`)!
  - **Minimal Labels**: `n = 1, 2`, `n = 100`, `n \to \infty` anchored purely by delicate `drawCalloutArc` sweeps.

- **`s04_lecture_roadmap_weak_vs_strong`** (`body`, `04:11–05:40`):
  - **Stepping-Stone Constellation (Zero Flowchart Boxes)**: Five glowing golden star-nodes linked by curved `g.bezier` trajectories arching across the canvas: `Markov` $\to$ `Chebyshev` $\to$ `Conv. in Prob.` $\to$ `WLLN` $\to$ `Polling & CLT`.
  - **Weak vs. Strong Ghost Branch**: Hovering softly above the `WLLN` node, a faint translucent violet upper trail labeled `Strong Law (§5.5)` fades gracefully into the mist, keeping full spotlight on today's `Weak Law of Large Numbers`.

- **`s05_markov_nonnegative_setup`** (`body`, `05:40–06:25`):
  - **Non-Negative Half-Line Geometry**: A clean number line with the negative half `x < 0` dimmed to deep slate and barred cleanly at `0`, while discrete cyan probability stems `p_X(x)` stand strictly on `x \ge 0` (`X \ge 0`).
  - **Threshold Partition**: A luminous golden vertical laser drops onto threshold `a > 0`, dividing the nonnegative stems cleanly into a cool cyan left group (`0 \le x < a`) and a blazing coral right tail (`x \ge a`). Single-call `g.tex` writes `\mathbb{E}[X] = \sum_{x \ge 0} x\,p_X(x)`.

- **`s06_markov_proof_steps`** (`body`, `06:13–07:49`):
  - **Three-Beat Geometric Lower Bound (`phaseSwap`)**: Visual torque bars (moment contributions `x \cdot p_X(x)`) hover over each stem:
    1. All left bars (`0 \le x < a`) dissolve downward to zero — because every bar is nonnegative, the total torque can only shrink (`\mathbb{E}[X] \ge \sum_{x \ge a} x\,p_X(x)`). A brief coral ghost on `x < 0` flashes and fades to show why negative values would shatter this step!
    2. Every surviving right bar (`x \ge a`) has its lever arm trimmed cleanly down from `x` to the horizontal floor `a` (`\ge \sum_{x \ge a} a\,p_X(x)`).
    3. Factoring constant `a` outside leaves `a \sum_{x \ge a} p_X(x) = a\,P(X \ge a)`.
  - **Final Lock**: Dividing by `a > 0` illuminates **Markov's Inequality** in emerald gold: `P(X \ge a) \le \frac{\mathbb{E}[X]}{a}`.

- **`s07_markov_squared_deviation`** (`body`, `07:49–08:58`, **`cinema3d` Stage #1**):
  - **3D Quadratic Weighting Bowl**: `cinema3d.ts` builds a smooth glowing violet parabolic surface `z = (x - \mu)^2` rising symmetrically above a cyan density curve `f_X(x)` on the base plane — strictly nonnegative everywhere (`(X - \mu)^2 \ge 0`)!
  - **Expected Height = Variance**: Vertical translucent ribbons multiply density `f_X(x)` by parabola height `(x - \mu)^2`, showing visually that the total volume of this weighted landscape equals `\mathbb{E}[(X - \mu)^2] = \mathrm{var}(X) = \sigma^2`.

- **`s08_markov_to_chebyshev`** (`body`, `08:21–09:57`):
  - **One-Stroke Substitution (`phaseSwap`)**: Starts from Markov's inequality `P(Y \ge b) \le \frac{\mathbb{E}[Y]}{b}`:
    1. Substitutes `Y = (X - \mu)^2` and threshold `b = a^2` (`a > 0`): `\mathrm{var}(X) \ge a^2\,P\!\left((X - \mu)^2 \ge a^2\right)`.
    2. Geometric parabola slice at height `a^2` projects directly down onto TWO symmetric outer rays `x \le \mu - a` and `x \ge \mu + a`, morphing `(X - \mu)^2 \ge a^2` smoothly into `|X - \mu| \ge a`!
    3. Locks `\mathrm{var}(X) \ge a^2\,P(|X - \mu| \ge a)` — linking small variance directly to vanishing outer tails!

---

## Act 2 — Chebyshev's Inequality: First-Principles Proof, $k$-Sigma Scale & Quiz Bounds (`s09`–`s16`, L19 `09:57–14:42`, §5.1)

- **`s09_chebyshev_continuous_setup`** (`body`, `09:57–10:59`):
  - **Continuous Two-Tail Carving**: Plots a smooth asymmetric continuous PDF `f_X(x)` (cyan) centered at mean `\mu`, overlaid with the quadratic penalty curve `(x - \mu)^2` (violet) and their shaded product `(x - \mu)^2 f_X(x)`.
  - **Excising the Center**: Two golden vertical walls drop symmetrically at `\mu - c` and `\mu + c`. The shaded middle zone `(\mu - c, \mu + c)` gently fades out while the left tail `(-\infty, \mu - c]` and right tail `[\mu + c, \infty)` ignite coral — displaying `\sigma^2 \ge \int_{-\infty}^{\mu - c} (x - \mu)^2 f_X(x)\,dx + \int_{\mu + c}^{\infty} (x - \mu)^2 f_X(x)\,dx`.

- **`s10_chebyshev_two_tail_proof`** (`body`, `10:59–12:00`):
  - **Clamping the Quadratic Factor to $c^2$**: On both outer tails, the rising parabola `(x - \mu)^2` visibly sits strictly above a glowing golden horizontal shelf at height `c^2` (`drawBrace` from `0` to `c^2`).
  - **Algebraic Factoring (`phaseSwap`)**: Replacing `(x - \mu)^2` by the lower shelf `c^2` pulls `c^2` cleanly outside the sum of tail integrals:
    1. `\sigma^2 \ge c^2\!\left[\int_{-\infty}^{\mu - c} f_X(x)\,dx + \int_{\mu + c}^{\infty} f_X(x)\,dx\right] = c^2\,P(|X - \mu| \ge c)`
    2. Dividing by `c^2` illuminates **Chebyshev's Inequality** in radiant gold: `P(|X - \mu| \ge c) \le \frac{\sigma^2}{c^2}`.

- **`s11_chebyshev_variance_and_scale`** (`body`, `12:00–13:37`):
  - **Live Envelope Morph & Dimensionless Cancellation**: Left stage animates `\sigma` shrinking smoothly while the upper-bound curve `\sigma^2/c^2` collapses tighter around `\mu` (quadratic `1/c^2` drop!).
  - **The $c = k\sigma$ Substitution (`phaseSwap`)**: Substituting `c = k\sigma` (`k > 0`) turns `\frac{\sigma^2}{(k\sigma)^2}` into `\frac{\sigma^2}{k^2\sigma^2}`; twin emerald cancellation slashes strike `\sigma^2` top and bottom, locking the universal dimensionless law `P(|X - \mu| \ge k\sigma) \le \frac{1}{k^2}`!

- **`s12_quiz_three_sigma_question`** (`question`, `13:37–14:07`, **Question Hold #1 · `holdFrames: 180`**):
  - **Unknown Classroom Quiz Histogram (`y \in [110, 690]`)**: An organic mysterious morphing score silhouette (shifting gently between skewed, bimodal, and asymmetric shapes before freezing at `freezeF`) sits over a score axis marked at `\mu`, `\mu \pm \sigma`, `\mu \pm 2\sigma`, and blazing coral outer zones beyond `\mu \pm 3\sigma` (`|X - \mu| \ge 3\sigma`).
  - **Three Clean Options & Spotless Countdown Zone**: Above `y = 740`, crisp `g.tex` displays `P(|X - \mu| \ge 3\sigma) \le \; ?` with three floating options `\frac{1}{3}`, `\frac{1}{9}`, `\frac{1}{27}` (zero boxes). **Zone `(880..1040, 770..885)` and bottom corridor `y = 890..1080` stay 100% black `#000000`** for the 3.0s `#FFD43B` countdown arc at `(960, 843)`.

- **`s13_quiz_three_sigma_resolution`** (`body`, `13:37–14:07`):
  - **Quadratic Resolution & $k$-Sigma Ladder**: `\frac{1}{9}` ignites radiant gold (`11.1%`) while `\frac{1}{3}` (linear error) and `\frac{1}{27}` (cubic error) dim away.
  - **Visual Fraction Bars (`drawHistogram`)**: Three sleek horizontal proportion bars unfurl cleanly for `k = 2` (`\le 1/4 = 25\%`), `k = 3` (`\le 1/9 \approx 11.1\%`), and `k = 4` (`\le 1/16 = 6.25\%`), displaying exact quadratic tail decay!

- **`s14_distribution_free_power_and_price`** (`body`, `13:50–14:30`):
  - **Extremal Three-Point Tightness vs. Normal Bell**: Left shows a symmetric three-spike distribution placing mass `1/(2k^2)` at `\mu - k\sigma`, `1/(2k^2)` at `\mu + k\sigma`, and `1 - 1/k^2` at `\mu` — verifying exact mean `\mu`, exact variance `\sigma^2`, and **exact equality** `P(|X - \mu| \ge 3\sigma) = 1/9`!
  - **Overlay with Gaussian Bell**: Right superimposes a smooth cyan Gaussian bell with identical `\mu, \sigma`: its `3\sigma` tails hold only `0.27%` vs. Chebyshev's `11.1%` — visualizing the exact price of distribution-free universality!

- **`s15_markov_vs_chebyshev_contrast`** (`body`, `14:07–14:42`):
  - **Side-by-Side Weapon Comparison (Hairline Spine, Zero Boxes)**:
    - *Left (`Markov`)*: Requires `X \ge 0` and `\mathbb{E}[X]`; one-sided right tail `P(X \ge a) \le \mathbb{E}[X]/a`; linear `1/a` decay.
    - *Right (`Chebyshev`)*: Any real `X` with finite `\mu, \sigma^2`; symmetric two-sided tails `P(|X - \mu| \ge c) \le \sigma^2/c^2`; quadratic `1/c^2` decay.
  - Smooth closing dissolve transitions from Digression 1 (Inequalities) into Digression 2 (Limits).

- **`s16_tail_bounds_plate`** (`body`, **300gsm Archival Cotton-Paper Plate #1 · §5.1**):
  - **Full-Frame Archival Specimen** (`g.paper(box, a, seed)`, `x \in [96, 1824]`, `y \in [64, 856]`, `PAPER_INK.*`, `g.booktabsRule`, `g.inkLine`, `g.watercolor`, **0 CJK, 0 boxes**):
  - **Two-Column Monograph (`§5.1 · Markov & Chebyshev Tail-Bound Codex`)**:
    - *Left Column*: **Markov's Inequality** (`X \ge 0, a > 0`): `P(X \ge a) \le \frac{\mathbb{E}[X]}{a}` with hand-inked nonnegative stem truncation sketch and warning that negative values break the bound.
    - *Right Column*: **Chebyshev's Inequality** (any finite-variance `X`, `c > 0`): `P(|X - \mu| \ge c) \le \frac{\sigma^2}{c^2}` and dimensionless `P(|X - \mu| \ge k\sigma) \le \frac{1}{k^2}`, paired with an inked two-tail integral diagram and booktabs `k = 2, 3, 4` reference table (`25%`, `11.1%`, `6.25%`).

---

## Act 3 — Deterministic Limits, Convergence in Probability & The Heavy-Spike Counterexample (`s17`–`s24`, L19 `14:42–24:53`, §§5.2–5.3)

- **`s17_deterministic_sequence_picture`** (`body`, `14:42–16:35`):
  - **Discrete Sequence Ribbon**: Horizontal axis `n = 1, 2, 3, \dots`; vertical axis shows real value `a_n` oscillating wildly at small `n` around a radiant cyan horizontal target line at height `a`.
  - **The $\epsilon$-Corridor**: Translucent golden band `[a - \epsilon, a + \epsilon]` unfolds across the plot (`drawBrace` half-width `\epsilon`). Early dots bounce outside in coral, until a crisp vertical cutoff curtain drops at `n_0` — every single dot for `n \ge n_0` glows emerald strictly inside the corridor forever!

- **`s18_deterministic_epsilon_n0`** (`body`, `16:35–17:50`):
  - **Interactive Corridor Tightening**: As `\epsilon` smoothly narrows (`\epsilon_1 \to \epsilon_2 \to \epsilon_3`), the golden vertical curtain `n_0(\epsilon)` slides smoothly rightward — illustrating visually that tighter accuracy demands waiting longer, yet an `n_0` always exists!
  - **Formal Quantifier Translation (`phaseSwap`)**: Maps each visual element via `drawCalloutArc` into single-call `g.tex`: `\forall \epsilon > 0,\;\exists n_0\;\text{s.t.}\;\forall n \ge n_0,\;|a_n - a| \le \epsilon`.

- **`s19_random_variable_band_twist`** (`body`, `17:50–19:32`):
  - **Point-to-Cloud Transformation**: A single deterministic dot `a_n` dissolves into a glowing cyan probability density curve `f_{Y_n}(y)` standing sideways over the vertical `y`-axis!
  - **Why Tails Never Fully Disappear**: Even as the curve concentrates inside the golden band `[a - \epsilon, a + \epsilon]`, faint coral tails still extend beyond `a + \epsilon` and `a - \epsilon`. Highlighting those two coral outer regions shifts our demand from *"zero escape"* to *"outer probability `P(|Y_n - a| \ge \epsilon) \to 0`"*.

- **`s20_density_funnel_in_prob`** (`body`, `19:00–20:20`, **`cinema3d` Stage #2**):
  - **3D Sequence-of-Densities Tunnel**: `cinema3d.ts` renders a majestic row of luminous density profiles `f_{Y_n}(y)` marching along the `n`-axis (`n = 1, 2, 5, 10, 25, 60`). Two translucent golden glass walls frame the corridor `y \in [a - \epsilon, a + \epsilon]`.
  - **Tail Drain Animation**: At low `n`, thick coral tail volume spills outside the golden walls; as `n` climbs, the density crest rises tall and razor-sharp inside the corridor while outer coral volume drains cleanly to zero, locking `\lim_{n \to \infty} P(|Y_n - a| \ge \epsilon) = 0`.

- **`s21_nested_epsilon_prime`** (`body`, `20:20–21:55`):
  - **Unpacking Two Distinct Tolerances**: Upper stage plots the ordinary deterministic number sequence `p_n = P(|Y_n - a| \ge \epsilon)` stepping downward toward `0` below a second horizontal emerald ceiling at height `\epsilon'`!
  - **Color-Coded Quantifiers**: `\epsilon` glows gold (`spatial band width around a`), `\epsilon'` glows emerald (`tail failure cap`), and `n_0` glows cyan (`waiting threshold`), illuminating `\forall \epsilon > 0,\;\forall \epsilon' > 0,\;\exists n_0:\;\forall n \ge n_0,\;P(|Y_n - a| \ge \epsilon) \le \epsilon'`.

- **`s22_heavy_spike_example_setup`** (`body`, `21:55–23:10`):
  - **Two-Stem Discrete Animator**: Over the real line, a towering cyan stem stands at `y = 0` with height `1 - 1/n`, while a tiny coral outlier stem stands far to the right at `y = n` with height `1/n`!
  - **Convergence in Probability Verification**: Painting a tiny golden band `[-\epsilon, \epsilon]` around `0`: as `n` increases (`n = 2 \to 5 \to 10 \to 25`), the spike at `0` grows steadily toward `1`, while the distant spike at `n` shrinks cleanly (`1/n \to 0`). Single-call `g.tex` confirms `P(|Y_n - 0| \ge \epsilon) = \frac{1}{n} \to 0 \implies Y_n \xrightarrow{P} 0`.

- **`s23_heavy_spike_moments_question`** (`question`, `23:05–23:45`, **Question Hold #2 · `holdFrames: 180`**):
  - **The Tug-of-War Balance Beam (`y \in [110, 690]`)**: Visualizes `Y_n` as a lever arm balancing `1 - 1/n` mass right at fulcrum `0` against a shrinking mass `1/n` sliding further and further outward to distance `n`!
  - **Three Clean Options & Spotless Countdown Zone**: Above `y = 740`, crisp `g.tex` poses `Y_n \xrightarrow{P} 0 \;\Longrightarrow\; \mathbb{E}[Y_n] \to \; ?` alongside three options `0`, `1`, `\infty` (zero boxes). **Zone `(880..1040, 770..885)` and bottom corridor `y = 890..1080` stay 100% black `#000000`** for the 3.0s `#FFD43B` arc.

- **`s24_heavy_spike_moments_resolution`** (`body`, `23:20–24:53`):
  - **The Cancellation Shock & Quadratic Explosion**: `1` illuminates radiant gold! A crisp torque rectangle (`height = 1/n`, `lever = n`) maintains constant area `n \cdot \frac{1}{n} = 1` as `n` slides rightward (`\mathbb{E}[Y_n] = 1` forever!).
  - **Second Moment Divergence**: Switching lever from `n` to `n^2` launches the torque rectangle skyrocketing upward (`\mathbb{E}[Y_n^2] = n^2 \cdot \frac{1}{n} = n \to \infty`, `\mathrm{var}(Y_n) = n - 1 \to \infty`), driving home Tsitsiklis's warning: convergence in probability controls *tail probability*, never *tail leverage*!

---

## Act 4 — The Sample Mean & Proof of the Weak Law of Large Numbers (`s25`–`s32`, L19 `24:53–30:46`, §5.2)

- **`s25_iid_sample_mean_setup`** (`body`, `24:53–25:45`):
  - **i.i.d. Generator Stream**: Identical glowing cyan distribution silhouettes (`X_1, X_2, \dots, X_n`, all with common mean `\mu` and variance `\sigma^2`) stream independently into a luminous averaging funnel producing `M_n = \frac{X_1 + \cdots + X_n}{n}`.
  - **Avoiding Convolution Hell**: A ghostly tangle of `n`-fold nested integral signs `(f_X * f_X * \cdots * f_X)` flashes coral and dissolves cleanly, replaced by two lean emerald probes: `\mathbb{E}[M_n]` and `\mathrm{var}(M_n)`.

- **`s26_expected_value_sample_mean`** (`body`, `25:45–26:28`):
  - **Linearity Cancellation (`phaseSwap`)**: Writes `\mathbb{E}[M_n] = \mathbb{E}\!\left[\frac{X_1 + \cdots + X_n}{n}\right] = \frac{\mathbb{E}[X_1] + \cdots + \mathbb{E}[X_n]}{n} = \frac{n\mu}{n} = \mu`.
  - **Visual Balance Confirmation**: Individual cyan mean beacons `\mu` sum into `n\mu` and scale neatly back by `1/n` right onto the original balance point `\mu` (noting linearity does not even require independence!).

- **`s27_two_kinds_of_averages`** (`body`, `26:25–27:55`):
  - **Single Expedition vs. Ensemble of Expeditions**: Top tier zooms onto ONE South Pole expedition sampling `n` cyan penguins whose horizontal average lands at one random golden dot `M_n^{(1)}`.
  - **Parallel Universes Stack**: Camera pulls back smoothly to reveal dozens of stacked parallel expedition rows (`Expedition 1, 2, 3, \dots`), each yielding its own jittery golden sample mean `M_n^{(k)}`. Averaging vertically across this infinite ensemble locks onto the exact cyan line `\mathbb{E}[M_n] = \mu` — distinguishing a random variable (`M_n`) from a deterministic expectation (`\mu`).

- **`s28_sample_mean_variance_collapse`** (`body`, `27:55–28:55`, **`cinema3d` Stage #3**):
  - **3D Variance Pinch Surface**: `cinema3d.ts` renders the density ridge `(n, m, f_{M_n}(m))` rising steadily taller and sharper as `n` advances from `1` to `100`!
  - **Quadratic Denominator Algebra (`phaseSwap`)**: Highlighting the critical **independence** spark (`\mathrm{var}(\sum X_i) = \sum \mathrm{var}(X_i)`) and quadratic constant scaling (`1/n \mapsto 1/n^2`): `\mathrm{var}(M_n) = \frac{n\sigma^2}{n^2} = \frac{\sigma^2}{n} \to 0` (width brace shrinking as `\sigma/\sqrt{n}`). Large samples drain randomness out of the estimate!

- **`s29_wlln_chebyshev_proof`** (`body`, `28:55–30:16`):
  - **Three-Line Gold Proof (`phaseSwap`)**: Side by side with the pinching `M_n` density inside golden walls `\mu \pm \epsilon`:
    1. Apply Chebyshev directly to `M_n`: `P(|M_n - \mu| \ge \epsilon) \le \frac{\mathrm{var}(M_n)}{\epsilon^2}`.
    2. Substitute `\mathrm{var}(M_n) = \frac{\sigma^2}{n}`: `P(|M_n - \mu| \ge \epsilon) \le \frac{\sigma^2}{n\epsilon^2}`.
    3. Fix `\epsilon > 0`, send `n \to \infty`: right-hand side `\frac{\sigma^2}{n\epsilon^2} \to 0`, squeezing the coral tail area to `0` and locking **The Weak Law of Large Numbers**: `M_n \xrightarrow{P} \mu`!

- **`s30_wlln_meaning_and_precision`** (`body`, `29:44–30:46`):
  - **What WLLN Promises vs. What It Never Claims**: Shows a live animated ensemble of 200 sample-mean paths `M_n` marching rightward as `n` increases. Most paths funnel rapidly into the golden `\mu \pm \epsilon` corridor — yet at any finite `n`, a single tiny coral spark can still briefly stray outside! Emphasizes precision: convergence happens *in probability*, not with deterministic 100% finite-`n` certainty.

- **`s31_empirical_frequency_bridge`** (`body`, `30:16–30:55`):
  - **Bernoulli Indicators & Frequency Interpretation**: A stream of golden `1` pulses (event `A` occurs, prob `p`) and dim `0` dots (event `A` misses, prob `1 - p`) feeds a running empirical fraction gauge `M_n = \frac{\text{hits}}{n}`.
  - **Validating Probability Intuition**: Plugging `\mu = p` and `\sigma^2 = p(1 - p)` into WLLN yields `P(|M_n - p| \ge \epsilon) \le \frac{p(1 - p)}{n\epsilon^2} \to 0`, mathematically linking abstract axioms to long-run frequencies and launching Act 5's poll!

- **`s32_convergence_wlln_plate`** (`body`, **300gsm Archival Cotton-Paper Plate #2 · §§5.2–5.3**):
  - **Full-Frame Archival Specimen** (`g.paper`, spaced `+17 min` after Plate #1, 0 CJK, 0 boxes, `PAPER_INK.*`, `g.booktabsRule`, `g.watercolor`):
  - **Two-Column Monograph (`§§5.2–5.3 · Convergence in Probability & Weak Law of Large Numbers`)**:
    - *Left Column*: Deterministic `a_n \to a` vs. In-Probability `Y_n \xrightarrow{P} a` (`\epsilon`–`\epsilon'` quantifiers) + hand-inked `Y_n \in \{0, n\}` counterexample (`Y_n \xrightarrow{P} 0`, yet `\mathbb{E}[Y_n] = 1`, `\mathbb{E}[Y_n^2] = n \to \infty`).
    - *Right Column*: Complete 3-line Chebyshev proof of WLLN (`\mathbb{E}[M_n] = \mu`, `\mathrm{var}(M_n) = \sigma^2/n`, `P(|M_n - \mu| \ge \epsilon) \le \frac{\sigma^2}{n\epsilon^2} \to 0`) + watercolor narrowing density ridge.

---

## Act 5 — Polling Design: Coke vs. Pepsi, Worst-Case Variance & The 50,000-Voter Surprise (`s33`–`s40`, L19 `30:46–40:15`, §5.2)

- **`s33_polling_coke_pepsi_model`** (`body`, `30:46–32:30`):
  - **100-Million Population Field**: A vast luminous dot-mosaic represents 100 million citizens (20% glowing coral-gold for Coke, 80% cool cyan for Pepsi $\implies$ true deterministic fraction `f = 0.20`).
  - **Bernoulli Poll Stream**: A random sampling reticle plucks `n` voters one by one, encoding `X_i \in \{1, 0\}` and averaging them into `\hat{f} = \frac{X_1 + \cdots + X_n}{n}` — contrasting fixed cyan number `f` against fluctuating golden random variable `\hat{f}`.

- **`s34_negotiating_accuracy_confidence`** (`body`, `32:30–34:55`):
  - **The Two-Knob Statistical Contract**: Centered over a probability curve for `\hat{f}` around unknown `f`:
    1. A golden spatial accuracy window `[f - 0.01, f + 0.01]` (`drawBrace` `\pm 1\%`, illustrating `[0.39, 0.41]` if `f = 0.40`).
    2. Twin coral error tails outside the window capped at total area `0.05` (`95\%` confidence!).
  - Single-call `g.tex` locks the boss's specification cleanly: `P(|\hat{f} - f| \ge 0.01) \le 0.05`.

- **`s35_polling_chebyshev_catch`** (`body`, `34:55–36:15`):
  - **Hitting the Circular Wall (`phaseSwap`)**: Applying Chebyshev to `\hat{f}` writes `P(|\hat{f} - f| \ge 0.01) \le \frac{\sigma_X^2}{n(0.01)^2}`.
  - Substituting Bernoulli variance replaces `\sigma_X^2` with `f(1 - f)` — immediately pulsing a coral interrogation ring around `f`! A curved circular arrow connects "Want to estimate `f`" $\leftrightarrow$ "Need `f` to compute `f(1 - f)`", exposing the exact obstacle!

- **`s36_worst_case_bernoulli_question`** (`question`, `36:00–36:35`, **Question Hold #3 · `holdFrames: 180`**):
  - **Symmetric Variance Parabola (`y \in [110, 690]`)**: Plots the glowing cyan arch `v(f) = f(1 - f)` across `f \in [0, 1]` with crisp root dots at `f = 0` and `f = 1`, and a pulsing golden beacon hovering right at the summit above `f = 1/2` (height labeled `?`).
  - **Three Clean Options & Spotless Countdown Zone**: Above `y = 740`, crisp `g.tex` displays `\max_{0 \le f \le 1} f(1 - f) = \; ?` with three floating options `\frac{1}{2}`, `\frac{1}{4}`, `1` (zero boxes). **Zone `(880..1040, 770..885)` and bottom corridor `y = 890..1080` stay 100% black `#000000`** for the 3.0s `#FFD43B` arc.

- **`s37_parabola_bound_and_50000`** (`body`, `36:20–37:55`):
  - **Summit Reveal & Solving for $n$ (`phaseSwap`)**: `\frac{1}{4}` ignites radiant gold at `(1/2, 1/4)`, drawing a glowing emerald ceiling line `v(f) \le \frac{1}{4}` across the entire parabola!
  - **Step-by-Step Arithmetic**:
    1. `P(|\hat{f} - f| \ge 0.01) \le \frac{1/4}{n(0.01)^2} = \frac{2500}{n}`
    2. Set `\frac{2500}{n} \le 0.05 \iff n \ge \frac{2500}{0.05} = 50{,}000`!
  - Counter rolls dramatically up to **`n = 50,000`** — mathematically guaranteed to satisfy the boss's specs!

- **`s38_newspaper_poll_puzzle`** (`body`, `37:55–38:45`):
  - **Proportional Scale Shock (`drawHistogram`)**: Two sleek horizontal bar meters span the screen to exact scale: top coral bar stretches all the way across for Chebyshev's **`50,000` voters**, while underneath sits a tiny luminous emerald bar (`2.4%` as wide!) representing real newspaper polls of **`1,200` likely voters** — a shocking `40\times` gap!

- **`s39_three_percent_margin_leverage`** (`body`, `38:45–39:25`):
  - **Quadratic Leverage of Accuracy $\epsilon$**: Widening the golden accuracy bracket on the axis from `\pm 0.01` to `\pm 0.03` (`3\times` wider) causes the denominator `(0.03)^2 = 9 \times (0.01)^2` to grow **ninefold**!
  - **Bar Collapse Animation**: The `50,000` bar shrinks dramatically by a factor of `9` down to **`5,556` voters** (`\frac{50{,}000}{9} \approx 5{,}556`) — nearly an order of magnitude saved, yet STILL nearly `5\times` larger than a real `1,000`-voter poll!

- **`s40_why_chebyshev_is_too_loose`** (`body`, `39:25–40:15`):
  - **Loose Envelope vs. True Binomial Bell**: Superimposes Chebyshev's sluggish `1/(4n\epsilon^2)` coral upper-bound curve directly above the razor-steep emerald tails of the true Binomial sample-mean distribution! Massive empty dark airspace gap separates the two curves (`wasted slack`), proving Chebyshev throws away the true bell shape of sums — setting up Act 6's bridge to the **Central Limit Theorem**!

---

## Act 6 — The Three Scalings of $S_n$ & Opening the Central Limit Theorem (`s41`–`s48`, L19 `40:15–50:13`, §5.4 Preview)

- **`s41_unscaled_sum_vs_sample_mean`** (`body`, `40:15–42:59`):
  - **Split-Stage Degeneracy Theater (Zero Boxes)**: Starts from an asymmetric, quirky input PDF `f_X(x)` (mean `\mu > 0`, variance `\sigma^2`).
    - *Upper Track (`Unscaled Sum S_n`)*: As `n` climbs (`1 \to 4 \to 16 \to 40`), the curve drifts steadily right (`n\mu`) and spreads flatter and flatter (`\mathrm{var} = n\sigma^2`), dissolving into a flat featureless line!
    - *Lower Track (`Sample Mean S_n / n`)*: Mean stays anchored at `\mu`, while variance `\sigma^2/n` pinches the curve into an infinitely tall, razor-thin degenerate needle right on `\mu`!

- **`s42_three_scalings_cathedral`** (`body`, `42:30–43:15`, **`cinema3d` Stage #4**):
  - **3D Three-Scalings Cathedral**: `cinema3d.ts` presents two diverging 3D terrain ribbons along `n` — on the left, the flattening canyon of `S_n` vanishing into the floor; on the right, the needle spire of `S_n / n` shrinking to zero width — leaving a radiant empty central aisle asking: *what intermediate scaling preserves constant width so a rich limiting shape can emerge?*

- **`s43_goldilocks_scaling_question`** (`question`, `42:59–43:35`, **Question Hold #4 · `holdFrames: 180`**):
  - **Variance Scaling Equation (`y \in [110, 690]`)**: Displays `\mathrm{var}(S_n) = n\sigma^2` alongside the quadratic scaling law `\mathrm{var}\!\left(\frac{S_n}{d_n}\right) = \frac{n\sigma^2}{d_n^2}`, flanked by two tiny side icons (`d_n = 1 \to \infty`, `d_n = n \to 0`).
  - **Three Clean Options & Spotless Countdown Zone**: Above `y = 740`, crisp `g.tex` asks `d_n = \; ?` to cancel `n` cleanly with options `\log n`, `\sqrt{n}`, `n^{2/3}` (zero boxes). **Zone `(880..1040, 770..885)` and bottom corridor `y = 890..1080` stay 100% black `#000000`** for the 3.0s `#FFD43B` arc.

- **`s44_sqrt_n_and_standardization`** (`body`, `43:15–46:15`):
  - **The $\sqrt{n}$ Cancellation & Anti-Drift Centering (`phaseSwap`)**: `\sqrt{n}` illuminates gold: `\mathrm{var}(S_n/\sqrt{n}) = \frac{n\sigma^2}{(\sqrt{n})^2} = \sigma^2` — constant width!
  - **Stopping the Rightward Drift**: A glowing curve of `S_n/\sqrt{n}` keeps constant width yet still glides right at speed `\sqrt{n}\mu`. Subtracting `n\mu` snaps its center cleanly to `0`, and dividing by `\sigma\sqrt{n}` scales its spread to `1`, locking **Standardization**:
    `Z_n = \frac{S_n - n\mu}{\sigma\sqrt{n}}` (`\mathbb{E}[Z_n] = 0`, `\mathrm{var}(Z_n) = 1`), with horizontal ruler ticks marking standard deviations `0, \pm 1, \pm 2, \pm 3`!

- **`s45_clt_cdf_convergence`** (`body`, `46:15–48:10`):
  - **Universal Bell Convergence & CDF Lock**: Three wildly different input distributions (asymmetric triangle, bimodal twin-hump, discrete uniform dice) are convolved and standardized into `Z_n` as `n = 1 \to 2 \to 5 \to 20`: ALL THREE morph seamlessly onto the exact same radiant emerald **standard normal** bell and S-shaped CDF `\Phi(c)`!
  - **Hero Theorem (`phaseSwap`)**: Single-call `g.tex` locks `\lim_{n \to \infty} P(Z_n \le c) = \Phi(c) = \frac{1}{\sqrt{2\pi}} \int_{-\infty}^{c} e^{-t^2/2}\,dt` (`\forall c \in \mathbb{R}`).

- **`s46_strict_zn_vs_practical_sn`** (`body`, `48:10–50:05`):
  - **Mathematical Rigor vs. Practical Engineering (Hairline Spine)**:
    - *Left (`Strict Math: Z_n`)*: Limit theorem applies strictly to the CDF of standardized `Z_n \to \mathcal{N}(0, 1)` (raw `S_n` flattens degenerately!).
    - *Right (`Practical Workhorse: S_n`)*: Inverting `S_n = \sigma\sqrt{n}\,Z_n + n\mu` (affine map of normal stays normal, from Lecture 10!) lets us approximate `S_n \approx \mathcal{N}(n\mu, n\sigma^2)` for large `n` — previewing how Lecture 20 will collapse Chebyshev's `50,000` poll down to `~1,000`!

- **`s47_polling_scalings_clt_plate`** (`body`, **300gsm Archival Cotton-Paper Plate #3 · §§5.2, 5.4**):
  - **Full-Frame Archival Specimen** (`g.paper`, spaced `+16 min` after Plate #2, 0 CJK, 0 boxes, `PAPER_INK.*`, `g.booktabsRule`, `g.watercolor`):
  - **Two-Column Monograph (`§§5.2, 5.4 · Polling Design, Three Scalings & CLT Gateway`)**:
    - *Left Column*: Coke/Pepsi poll `P(|\hat{f} - f| \ge \epsilon) \le \frac{1}{4n\epsilon^2}` via worst-case `f(1 - f) \le \frac{1}{4}` (`\pm 1\% \implies 50{,}000`; `\pm 3\% \implies 5{,}556`) with inked variance parabola sketch.
    - *Right Column*: Booktabs **Three-Scalings Table** (`S_n`, `M_n = S_n/n`, `Z_n = (S_n - n\mu)/(\sigma\sqrt{n})`) showing mean, variance, and limiting behavior, capped by the CLT CDF law `\lim_{n \to \infty} P(Z_n \le c) = \Phi(c)`.

- **`s48_l19_grand_constellation`** (`body`, `49:30–50:13`):
  - **Lecture 19 Grand Constellation**: Full radial orbital synthesis across velvet `#000000` linking all six acts in luminous arcs: *South Pole Penguins* $\to$ *Markov (`\mathbb{E}[X]/a`)* $\to$ *Chebyshev (`\sigma^2/c^2`, `1/k^2`)* $\to$ *Convergence in Probability (`\epsilon`–`\epsilon'`, heavy-spike warning)* $\to$ *Weak Law of Large Numbers (`M_n \xrightarrow{P} \mu`)* $\to$ *Polling (`50,000 \to 5,556`)* $\to$ *The `\sqrt{n}` Central Limit Theorem Gateway (`Z_n \to \Phi`)*, gracefully opening toward Lecture 20!
