# Storyboard · MIT 6.041 / RES.6-012 Lecture 21: Bayesian Statistical Inference I

---

> **Primary Source**: Prof. John Tsitsiklis, MIT 6.041 / RES.6-012 Fall 2010 Lecture 21 (`1jDBM9UM9xk`, 48:50) & Bertsekas & Tsitsiklis, *Introduction to Probability*, 2nd Edition (2008), Chapter 8 §§8.1–8.2 (*Bayesian Inference and the Posterior Distribution*; *Point Estimation, Hypothesis Testing, and the MAP Rule*) and §8.3 (*Bayesian Least Mean Squares Estimation*).
> **Visual Constitution**: **True 3B1B v4 Gold Standard** · Pure English Canvas (`on_screen_terms: "en"`, 0 Chinese chars) · Zero `g.rect()` Box-Slop (`studio/core/visuals.ts` living geometry + `studio/core/cinema3d.ts` 3D mathematical stages) · Locked 2D Camera (`breatheCam` `ampScale=0, ampY=0`, 60-frame static shimmer = 0) · Bottom Subtitle Clear Zone (`y = 890..1080` spotless) · Frame-Locked Word Beats (`onAt(b, wordFrame, dur)` synced to local `faster-whisper` word-clock, zero `b.t`).
> **Signature Landmarks**:
> - **4 `cinema3d` 3D Mathematical Stages**: `s04` (3D Celestial Orbit Stage fitting an ellipse/parabola/hyperbola through noisy planetary sky coordinates), `s19` (3D Trajectory Parameter Space $(\Theta_0, \Theta_1, \Theta_2)$ mapping noisy gravity-parabola radar ticks onto a 3D posterior cloud), `s29` (3D Conditional-Universe Tower slicing the joint surface $f_{\Theta, X}(\theta, x)$ at $X = x$ to expose the conditional expectation ridge $\mathbb{E}[\Theta \mid X = x]$), `s41` (3D Bivariate Normal Prior–Likelihood Mountain sliced vertically at $X_1 = x_1$, carving the sharper precision-weighted Normal posterior).
> - **3 Archival 300gsm Cotton-Paper Plates (`>= 12 min` apart)**: `s16` (Act 2 finale, ~14.7m — *The Inference Taxonomy & Classical-vs-Bayesian Codex §8.1*), `s32` (Act 4 finale, ~32.0m, `+17.35m` — *The Four Bayes' Rules, MAP Decision & LMS Optimality Codex §§8.1–8.3*), `s47` (Act 6 climax, ~48.3m, `+16.27m` — *Conjugate Posteriors Codex: Beta–Binomial & Normal–Normal Precision Weighting §§8.1–8.2*).
> - **4 Interactive 3.0s Question Holds (`holdFrames: 180`, `#FFD43B` arc at `(960, 843)`)**: `s12` (~10.7m), `s23` (~22.2m), `s36` (~36.5m), `s43` (~43.9m).
> - **Color Language (`PALETTE.*` + `PAPER_INK.*`)**: Unknown parameter $\Theta$ / prior belief $f_\Theta(\theta)$ / true hidden state in `P.cyan` (`#19B5FE` / `#58C4DD`); Observed data $X$, sensor readings, MAP mode $\hat{\theta}_{\text{MAP}}$, and golden optimal points in `P.gold` (`#FFD43B`); Posterior distributions $f_{\Theta|X}(\theta|x)$, LMS conditional expectation $\mathbb{E}[\Theta|X]$, precision weights, and optimal guarantees in `P.green` (`#2EC492`); Likelihood apparatus $f_{X|\Theta}(x|\theta)$, vector spaces, and 3D joint probability surfaces in `P.violet` (`#B87BFF`); Measurement noise $W$, estimation errors $(\Theta - c)^2$, probability of error $1 - p$, and misused statistical recipes in `P.coral` (`#E84C5C`).

---

## Act 1 — Reality to Models: Why Statistical Inference Is Different (`s01`–`s08`, L21 `00:00–12:26`, §8.1)

- **`s01_l21_opening_reality_to_models`** (`body`, `00:21–01:43`):
  - **Forward vs. Reverse Arrow Split (Zero Boxes)**: Left hemisphere pulses a live stream of glowing golden arrival pulses ticking irregularly along a bank timeline (`Reality` $\to$ `Data`). A sweeping reverse-direction emerald arc connects those arrival ticks to a luminous cyan Poisson model curve on the right (`Model`), testing candidate structures and pulsing rate `\lambda` before projecting glowing future arrival predictions back toward reality.
  - **Minimalist Typography**: Single-call `g.tex` `N(t) \sim \mathrm{Poisson}(\lambda t)` and `\lambda = \; ?`, with crisp labels `Data`, `Model`, `Predictions`.

- **`s02_polling_and_medical_trials`** (`body`, `01:43–02:18`):
  - **Two-Panel Living Mosaic (Hairline Spine)**: Left stage animates a sprawling voter constellation plucked by a golden sampling reticle estimating hidden fraction `f` (`Polling`). Right stage splits glowing patient glyphs into Control and Treatment streams whose recovery waveforms wobble with coral clinical noise, converging onto a clean binary decision fork (`Effective` vs. `No Effect`).

- **`s03_netflix_and_sp500`** (`body`, `02:18–03:57`):
  - **Sparse Rating Constellation & Financial Ribbon**: Left floats a dark translucent Users × Movies lattice where scattered golden star-ratings (highlighting a glowing `4` cell) send violet correlation arcs across similar users to illuminate an empty `?` entry (`Netflix Matrix`). Right traces a jagged cyan S&P market waveform stepping across time, projecting a soft emerald fan of probabilistic future paths (`S&P Forecast`).

- **`s04_signals_and_planetary_orbits`** (`body`, `03:57–05:11`, **`cinema3d` Stage #1**):
  - **3D Celestial Orbit & Noisy Telescope Cloud**: `cinema3d.ts` sets a dark deep-space orbital plane with glowing golden telescopic sightings scattered with coral error halos. Three luminous conic trajectories morph smoothly through the noisy starfield — a closed cyan **ellipse** (planet), a sweeping violet **parabola**, and an open emerald **hyperbola** (comet) — alongside a crisp lower-left noisy waveform recovering a clean signal behind static.

- **`s05_probability_vs_statistics_uniqueness`** (`body`, `05:11–07:25`):
  - **Single Beam vs. Prism Fan (Hairline Spine)**: Left (`Probability`) sends axiom beams cleanly through a crystalline lens to lock onto ONE solitary radiant cyan point (`Unique Answer`). Right (`Statistics`) feeds the exact same scattered noisy data cloud into three distinct prism paths — producing three respectable, subtly different golden estimators (`Method A`, `Method B`, `Method C`), highlighting trade-offs rather than a single rigid truth.

- **`s06_misuse_of_statistics_warning`** (`body`, `07:25–08:56`):
  - **The Blind Plug-In Trap**: A coral conveyor funnels raw data directly into a generic spinning formula wheel labeled `Copy Test`, stamping out a cracked coral badge (`False Conclusion`). Sweeping it aside, three luminous emerald pillars unfurl beneath the data — `Model`, `Assumptions`, `Guarantees` — illustrating Tsitsiklis's call for principled statistical thinking.

- **`s07_attenuated_channel_sysid`** (`body`, `08:56–11:15`):
  - **Acoustic Wave Channel (Mode 1 — System Identification)**: Left emits a clean, known emerald sine pulse `S` (shouting a known word) across an atmospheric medium whose dim cyan attenuation factor `A = \; ?` shrinks the wave amplitude; coral thermal static `W` joins right before the receiver ear, outputting golden observation `X = A S + W`. A reverse emerald arrow points from observed `X` and known `S` back onto `A`.

- **`s08_signal_recovery_unity`** (`body`, `11:15–12:26`):
  - **Role Swap on the Same Equation (Mode 2 — Signal Recovery)**: Keeping the exact wave geometry `X = A S + W`, the colors cleanly cross-fade: attenuation `A` turns solid emerald (`Known Channel`), while the transmitted waveform `S` turns pulsing cyan (`Unknown Signal`). Single-call `g.tex` highlights `X = A S + W` in the center as twin `drawCalloutArc` sweeps show both problems share one unified linear inference engine.

---

## Act 2 — Hypothesis Testing vs. Estimation & The Classical–Bayesian Divide (`s09`–`s16`, L21 `12:26–20:46`, §8.1)

- **`s09_hypothesis_testing_discrete`** (`body`, `12:26–13:20`):
  - **Radar Sweep & Discrete Candidate Stems**: Upper stage sweeps a glowing green radar beam across a polar arc toggling between two stark hypotheses (`Airplane` vs. `No Airplane`). Lower stage expands to four discrete cyan beacons (`H_1, H_2, H_3, H_4`), showing noisy golden data lighting up one chosen beacon while a crisp metric bar minimizes coral `P(\text{error})`.

- **`s10_estimation_continuous_error`** (`body`, `13:20–14:35`):
  - **Continuous Number Line & Error Distance Brace**: A smooth luminous continuum `[0, 1]` holds a hidden cyan polling fraction `f`, while our golden estimate `\hat{f}` lands nearby. A pulsing coral `drawBrace` spans the spatial gap `|\hat{f} - f|` — contrasting discrete `P(\text{error})` on the far left against continuous error magnitude on the right (plus a soft faint hybrid icon bridging both).

- **`s11_classical_vs_bayesian_electron`** (`body`, `14:35–17:27`):
  - **The Great Philosophical Split (Hairline Spine)**:
    - *Left (`Classical`)*: A glowing atomic electron pins a rock-solid lowercase cyan marker `\theta` onto a horizontal mass axis (`Fixed Constant`); measurement apparatus injects coral noise to produce scattered golden readings `X`.
    - *Right (`Bayesian`)*: The exact same electron mass is veiled by a smooth cyan prior density bell `f_\Theta(\theta)` labeled uppercase `\Theta` (`Subjective Belief`), feeding through the same likelihood apparatus into Bayes' rule!

- **`s12_estimator_randomness_question`** (`question`, `17:27–18:35`, **Question Hold #1 · `holdFrames: 180`**):
  - **Classical Pipeline Diagram (`y \in [110, 690]`)**: Fixed cyan point `\theta` enters a vibrating noisy apparatus emitting jittery golden data `X`, which flows into a deterministic calculation funnel outputting `\hat{\Theta} = g(X)` with a pulsing golden `?`.
  - **Three Clean Options & Spotless Countdown Zone**: Above `y = 740`, crisp `g.tex` asks `\text{Classical } \theta \text{ fixed} \;\Longrightarrow\; \hat{\Theta} = g(X) \text{ is } ?` with three floating options `Constant`, `Random Variable`, `Undefined` (zero boxes). **Zone `(880..1040, 770..885)` and bottom corridor `y = 890..1080` stay 100% black `#000000`** for the 3.0s `#FFD43B` arc at `(960, 843)`.

- **`s13_estimator_hat_resolution`** (`body`, `17:45–18:40`):
  - **Repeated-Experiment Scatter Reveal**: `Random Variable` ignites radiant gold! Running repeated noisy measurements `X^{(1)}, X^{(2)}, X^{(3)}, \dots` under the exact same fixed `\theta` produces a dancing histogram of output estimates `\hat{\Theta}`! Single-call `g.tex` locks uppercase `\hat{\Theta} = g(X)` (estimator RV) vs. lowercase `\hat{\theta} = g(x)` (realized numerical value).

- **`s14_century_debate_and_roadmap`** (`body`, `18:40–19:15`):
  - **100-Year Pendulum & Lecture Arc**: A graceful glowing pendulum swings gently across a century timeline between `Classical` (cyan) and `Bayesian` (emerald) before gliding smoothly onto the Bayesian crest today. Below, two luminous stepping arcs outline the final unit: `Bayesian (Ch. 8: L21–L22)` $\to$ `Classical (Ch. 9)`.

- **`s15_bayesian_prior_likelihood_engine`** (`body`, `19:15–20:46`):
  - **Two-Input Bayes Engine**: Left feeds two glowing waveforms — cyan prior `f_\Theta(\theta)` and violet apparatus likelihood `f_{X|\Theta}(x|\theta)` — whose pointwise product divides by the golden Total Probability normalizing area `f_X(x)` when observed data `X = x` snaps into place, illuminating the emerald posterior curve `f_{\Theta|X}(\theta \mid x)` over `\theta`!

- **`s16_taxonomy_paradigm_plate`** (`body`, **300gsm Archival Cotton-Paper Plate #1 · §8.1**):
  - **Full-Frame Archival Specimen** (`g.paper(box, a, seed)`, `x \in [96, 1824]`, `y \in [64, 856]`, `PAPER_INK.*`, `g.booktabsRule`, `g.inkLine`, `g.watercolor`, **0 CJK, 0 boxes**):
  - **Two-Column Monograph (`§8.1 · Inference Taxonomy & Philosophical Foundations`)**:
    - *Left Column*: Linear channel duality (`X = A S + W`: System ID vs. Signal Recovery) and Problem Taxonomy booktabs comparison (`Hypothesis Testing`: discrete `\Theta`, minimize `P(\text{error})` vs. `Estimation`: continuous `\Theta`, minimize error size).
    - *Right Column*: **Classical vs. Bayesian Dichotomy** — hand-inked fixed pin `\theta` vs. watercolor prior curve `f_\Theta(\theta)` on `\Theta`, plus the universal estimator truth `\hat{\Theta} = g(X)` is ALWAYS a random variable!

---

## Act 3 — The Four Forms of Bayes' Rule, Vector Models & The MAP Rule (`s17`–`s24`, L21 `20:46–33:02`, §§8.1–8.2)

- **`s17_four_forms_of_bayes_rule`** (`body`, `19:15–21:53`):
  - **Crosshair Quadrant Matrix (Hairline Axes, Zero Boxes)**: Vertical hairline separates Discrete `\Theta` (Hypothesis Testing) vs. Continuous `\Theta` (Estimation); horizontal hairline separates Discrete `X` (PMF `p`) vs. Continuous `X` (PDF `f`). Each quadrant illuminates sequentially with its crisp single-call `g.tex` Bayes fraction and Total Probability denominator (sum `\sum_{\theta'}` vs. integral `\int d\theta'`).

- **`s18_projectile_parabola_model`** (`body`, `21:53–23:42`):
  - **Gravity Trajectory & Noisy Radar Ticks**: Against a crisp `(t, Z)` sky coordinate grid, a smooth cyan ballistic arc `Z(t) = \Theta_0 + \Theta_1 t + \Theta_2 t^2` vaults across the canvas under gravity. At discrete times `t_1, \dots, t_n`, coral noise vectors `W_i` scatter golden observed ticks `X_i = Z(t_i) + W_i` above and below the true curve, motivating backward inference of the parabola's three coefficients!

- **`s19_vector_parameters_and_data`** (`body`, `23:42–25:05`, **`cinema3d` Stage #2**):
  - **3D Parameter Triplet Cloud**: `cinema3d.ts` lifts the scalar `\theta`-line into a rotating 3D parameter space `(\Theta_0, \Theta_1, \Theta_2)` glowing with a soft cyan prior cloud. As the vector of observations `X = (X_1, \dots, X_n)` streams in along golden laser rays, Bayes' rule pinches the cloud into a dense emerald posterior ellipsoid centered over the true ballistic triplet — demonstrating that vector Bayes' rule keeps the exact same formula!

- **`s20_posterior_plot_for_boss`** (`body`, `27:59–29:40`):
  - **Two Posterior Outputs Side by Side (Hairline Spine)**: Left plots a continuous bimodal emerald posterior density `f_{\Theta|X}(\theta|x)` over `\theta` (one tall sharp peak plus a wide secondary hump); right plots Tsitsiklis's discrete posterior PMF stems `p_{\Theta|X}(\theta|x)` with crisp heights `0.3, 0.2, 0.1, 0.1, 0.2, 0.1`. Shows why the complete plot is the true gold output of Bayesian inference!

- **`s21_boss_demands_single_answer`** (`body`, `29:40–30:13`):
  - **Distilling a Distribution to One Number**: An impatient golden spotlight sweeps across the full posterior plot and compresses downward toward a single sharp point-estimate pointer `\hat{\theta}` along the `\theta`-axis — illustrating the tension between rich posterior truth and the executive demand for ONE single number.

- **`s22_discrete_map_probability_of_error`** (`body`, `30:13–31:20`):
  - **Stem Highlight & Complement Error Mass**: On Tsitsiklis's discrete posterior stems (`0.3, 0.2, 0.1, 0.1, 0.2, 0.1`), selecting the `0.2` stem lights it emerald while turning all five remaining stems blazing coral (total error mass `0.8`). Sliding the selector onto the tallest `0.3` stem shrinks the coral error mass to its minimum possible value, defining `\hat{\theta}_{\text{MAP}} = \arg\max_\theta p_{\Theta|X}(\theta \mid x)`!

- **`s23_discrete_map_error_question`** (`question`, `30:13–31:20`, **Question Hold #2 · `holdFrames: 180`**):
  - **Six-Stem Posterior Decision Board (`y \in [110, 690]`)**: Displays Tsitsiklis's crisp discrete posterior stems (`0.3, 0.2, 0.1, 0.1, 0.2, 0.1`) with the `0.3` MAP peak highlighted in radiant gold and all five other stems pulsing faint coral (`?` error mass).
  - **Three Clean Options & Spotless Countdown Zone**: Above `y = 740`, crisp `g.tex` asks `P(\text{error} \mid X = x) = \; ?` alongside three floating options `0.3`, `0.7`, `0.8` (zero boxes). **Zone `(880..1040, 770..885)` and bottom corridor `y = 890..1080` stay 100% black `#000000`** for the 3.0s `#FFD43B` arc.

- **`s24_continuous_map_density_subtlety`** (`body`, `31:20–33:02`):
  - **Resolution & Shrinking-Neighborhood Zoom**: `0.7` glows radiant emerald (`1 - 0.3 = 0.7`, beating `0.8`)! Transitioning to a continuous bimodal PDF `f_{\Theta|X}(\theta|x)`, zooming onto the tall sharp spike shows a golden sliver `[\hat{\theta}_{\text{MAP}} - \delta, \hat{\theta}_{\text{MAP}} + \delta]` shrinking as `\delta \to 0`: its area collapses to `0` (`P(\Theta = \theta \mid X = x) = 0`), exposing why continuous MAP lacks the discrete probability-of-error guarantee!

---

## Act 4 — Conditional Expectation & The LMS Optimality Proof (`s25`–`s32`, L21 `33:02–45:35`, §§8.2–8.3)

- **`s25_center_of_gravity_lms_idea`** (`body`, `33:02–34:54`):
  - **Fulcrum Balance Under the Bimodal Posterior**: The continuous bimodal emerald PDF transforms into a glowing physical silhouette resting on a sliding golden triangular fulcrum. While `\hat{\theta}_{\text{MAP}}` sits perched solely under the narrow left spike, the balance fulcrum glides calmly rightward to the exact **center of gravity** `\mathbb{E}[\Theta \mid X = x]` — balancing both lobes while reminding viewers that the full plot still says far more than either single dot!

- **`s26_warmup_uniform_4_to_10`** (`body`, `34:54–36:30`):
  - **No-Data Prior Block & Quadratic Penalty Springs**: Over `[4, 10]`, a luminous cyan uniform plateau `f_\Theta(\theta) = 1/6` hovers cleanly. Dropping a movable golden candidate guess `c` onto the axis stretches glowing coral parabolic penalty curves `(\theta - c)^2` upward across `[4, 10]`, making large deviations explode quadratically while introducing `\min_c\,\mathbb{E}[(\Theta - c)^2]`.

- **`s27_calculus_proof_expectation_optimal`** (`body`, `36:30–38:05`):
  - **Convex MSE Parabola & Zero-Slope Tangent (`phaseSwap`)**: Right plots the upward-opening golden parabola `J(c) = \mathbb{E}[(\Theta - c)^2]` as a function of `c`; left steps cleanly through:
    1. `\mathbb{E}[(\Theta - c)^2] = \mathbb{E}[\Theta^2] - 2c\,\mathbb{E}[\Theta] + c^2`
    2. `\frac{d}{dc} = -2\,\mathbb{E}[\Theta] + 2c = 0 \implies c^* = \mathbb{E}[\Theta]`
  - A luminous emerald tangent line snaps perfectly horizontal at the bottom of the bowl right above `c^* = 7` (the midpoint of `[4, 10]`)!

- **`s28_minimum_mse_equals_variance`** (`body`, `38:05–38:56`):
  - **Height of the Bowl Floor = Variance**: Substituting `c^* = \mathbb{E}[\Theta]` drops a golden vertical `drawBrace` from the `c`-axis straight up to the lowest point of the parabola `J(c^*)` — revealing exact height `\mathbb{E}[(\Theta - \mathbb{E}[\Theta])^2] = \mathrm{var}(\Theta)`! For `\mathrm{Uniform}[4, 10]`, the arithmetic locks cleanly onto `\frac{(10 - 4)^2}{12} = 3`.

- **`s29_conditional_universe_transport`** (`body`, `38:56–41:45`, **`cinema3d` Stage #3**):
  - **3D Conditional-Universe Tower**: `cinema3d.ts` renders the joint density mountain `f_{\Theta, X}(\theta, x)` above the `(\theta, x)` floor. A glowing golden vertical slicing plane drops cleanly at observed `X = x`, isolating the emerald posterior slice `f_{\Theta|X}(\theta \mid x)` ("living in the conditional universe"). A luminous emerald ridge traces the optimal center of gravity `\mathbb{E}[\Theta \mid X = x]` across every slice, with residual floor error `\mathrm{var}(\Theta \mid X = x)`!

- **`s30_estimating_machine_vs_rival`** (`body`, `41:13–43:32`):
  - **Twin Calculating Engines (Zero Box-Slop — Flowing Data Streams)**: Observed stream `X = x` splits cleanly into two parallel luminous calculation conduits:
    - *Upper Emerald Conduit*: computes `\hat{\Theta}_{\text{LMS}} = \mathbb{E}[\Theta \mid X]` (strictly sitting at the bottom of the conditional MSE bowl for every `x`).
    - *Lower Coral Conduit*: computes ANY rival engineer's rule `g(X)` (visibly sitting higher on the parabolic bowl walls).
  - Single-call `g.tex` displays `\mathbb{E}[(\Theta - \mathbb{E}[\Theta \mid X = x])^2 \mid X = x] \le \mathbb{E}[(\Theta - g(x))^2 \mid X = x]`.

- **`s31_iterated_expectations_global_proof`** (`body`, `43:32–45:35`):
  - **Averaging Across All Data Universes (`phaseSwap`)**: Multiple vertical slices `x^{(1)}, x^{(2)}, x^{(3)}, \dots` show emerald MSE bars lying strictly at or below coral rival bars at EVERY `x`. Sweeping an emerald expectation integral over `X` invokes the **Law of Iterated Expectations**, locking the global theorem:
    `\mathbb{E}\!\left[(\Theta - \mathbb{E}[\Theta \mid X])^2\right] \le \mathbb{E}\!\left[(\Theta - g(X))^2\right]`, with minimum global MSE `\mathbb{E}[\mathrm{var}(\Theta \mid X)]`!

- **`s32_bayes_map_lms_plate`** (`body`, **300gsm Archival Cotton-Paper Plate #2 · §§8.1–8.3**):
  - **Full-Frame Archival Specimen** (`g.paper`, spaced `+17 min` after Plate #1, 0 CJK, 0 boxes, `PAPER_INK.*`, `g.booktabsRule`, `g.watercolor`):
  - **Two-Column Monograph (`§§8.1–8.3 · Four Bayes' Rules, MAP & LMS Optimality`)**:
    - *Left Column*: Compact $2 \times 2$ booktabs matrix of Bayes' rule (Discrete/Continuous `\Theta` × `X`) + Discrete MAP optimality (`\hat{\theta}_{\text{MAP}} = \arg\max p_{\Theta|X}` minimizes `P(\text{error})`) and continuous bimodal MAP-vs.-center-of-gravity watercolor sketch.
    - *Right Column*: Complete LMS optimality stack — Uniform `[4, 10]` calculus proof (`c^* = \mathbb{E}[\Theta] = 7`, `\text{MSE} = \mathrm{var}(\Theta) = 3`), Conditional Universe transport (`\hat{\Theta}_{\text{LMS}} = \mathbb{E}[\Theta \mid X]`), and Law of Iterated Expectations global dominance over every `g(X)`.

---

## Act 5 — Worked Conjugate Showcase I: Coin Bias & The Beta Prior/Posterior (`s33`–`s40`, L21 `25:05–27:59` + B&T §§8.1–8.2)

- **`s33_coin_bias_classical_vs_bayesian`** (`body`, `25:05–26:49`):
  - **Spinning Coin & Two Competing Workflows (Hairline Spine)**: Center spins a gleaming geometric coin with hidden heads bias `\Theta \in [0, 1]`, emitting a trail of golden `H` and dim cyan `T` pulses (`k` heads in `n` flips). Left (`Classical`) pins `\hat{\Theta} = k/n` and flashes a brief WLLN convergence arrow; right (`Bayesian`) unfolds a continuous prior curve `f_\Theta(\theta)` across `[0, 1]` feeding directly into mixed Bayes' rule!

- **`s34_two_priors_uniform_vs_factory`** (`body`, `26:49–27:59`):
  - **Morphing Prior Beliefs Over `[0, 1]`**: Displays two contrasting prior densities over `\theta \in [0, 1]`:
    1. Flat cyan horizon `f_\Theta(\theta) = 1` (`Agnostic Uniform Prior`: every bias equally likely).
    2. Tall emerald mint-trusting bell centered tightly at `\theta = 1/2` (`Factory Prior`: coin minted to be nearly fair).
  - Visually demonstrates how a Bayesian translates real-world domain intuition into a prior function before the very first coin toss!

- **`s35_uniform_prior_binomial_posterior`** (`body`, `§8.1`):
  - **Step-by-Step Beta Posterior Derivation (`phaseSwap`)**: Starts with flat prior `f_\Theta(\theta) = 1` and binomial likelihood `\binom{n}{k}\theta^k(1-\theta)^{n-k}`:
    1. Cancels `\binom{n}{k}` cleanly top and bottom.
    2. Normalizes via the Beta integral `\int_0^1 u^k(1-u)^{n-k}\,du = \frac{k!(n-k)!}{(n+1)!}`.
    3. Locks `f_{\Theta|K}(\theta \mid k) = \frac{(n+1)!}{k!(n-k)!}\,\theta^k(1-\theta)^{n-k}` while animating the curve sculpting from flat (`n = 0`) into a crisp Beta hump as flips arrive!

- **`s36_coin_three_heads_question`** (`question`, `§§8.1–8.2`, **Question Hold #3 · `holdFrames: 180`**):
  - **Three Heads Skewed Cubic Curve (`y \in [110, 690]`)**: Plots the exact posterior after `k = 3, n = 3` from Uniform`[0, 1]`: `f_{\Theta|K}(\theta \mid 3) = 4\theta^3` rising sharply like a gleaming cyan-emerald ramp toward `\theta = 1`! The MAP marker pins right at the boundary `\theta = 1`, while a pulsing golden balance fulcrum asks where the center of gravity `\mathbb{E}[\Theta \mid K = 3]` sits!
  - **Three Clean Options & Spotless Countdown Zone**: Above `y = 740`, crisp `g.tex` poses `\hat{\theta}_{\text{LMS}} = \frac{k + 1}{n + 2} = \; ?` with three floating options `\frac{3}{4}`, `\frac{4}{5}`, `1` (zero boxes). **Zone `(880..1040, 770..885)` and bottom corridor `y = 890..1080` stay 100% black `#000000`** for the 3.0s `#FFD43B` arc.

- **`s37_laplace_rule_of_succession`** (`body`, `§§8.1–8.2`):
  - **Resolution & Shrinkage Wisdom (`phaseSwap`)**: `\frac{4}{5}` ignites radiant gold (`0.80`) right at the true balance fulcrum of `4\theta^3`! Side-by-side derivations lock:
    - `\hat{\theta}_{\text{MAP}} = \frac{k}{n}` (log-derivative zero) vs.
    - `\hat{\theta}_{\text{LMS}} = \int_0^1 \theta \cdot \frac{(n+1)!}{k!(n-k)!}\theta^k(1-\theta)^{n-k}\,d\theta = \frac{k + 1}{n + 2}` (**Laplace's Rule of Succession**)!
  - Highlights why LMS sensibly refuses to bet `100%` heads after merely three tosses.

- **`s38_beta_conjugate_family_closure`** (`body`, `§8.1`):
  - **Exponent Addition Magic**: Writes general prior `\mathrm{Beta}(\alpha, \beta) \propto \theta^{\alpha - 1}(1 - \theta)^{\beta - 1}` multiplying data likelihood `\theta^k(1 - \theta)^{n - k}`. Glowing emerald arcs bridge `(\alpha - 1) + k` and `(\beta - 1) + (n - k)` directly into `\mathrm{Beta}(\alpha + k,\; \beta + n - k)` — visualizing **conjugate closure** where heavy integration collapses into elementary addition!

- **`s39_pseudo_counts_and_factory_prior`** (`body`, `27:05–27:59`, `§8.1`):
  - **Live Blending Lever**: Visualizes `\mathrm{Beta}(10, 10)` as 9 ghost-cyan pseudo-heads and 9 ghost-cyan pseudo-tails sitting on a balance rail before any tosses occur. Dropping 3 golden real heads (`k = 3, n = 3`) nudges the factory posterior mean cleanly from `0.50` to `\frac{10 + 3}{20 + 3} = \frac{13}{23} \approx 0.565` — far steadier than Uniform's `0.80`!

- **`s40_large_n_data_overwhelms_prior`** (`body`, `§§8.1–8.2`):
  - **Two Priors Converging Together**: Simultaneously evolves TWO curves — Uniform `\mathrm{Beta}(1, 1)` (cyan) and Factory `\mathrm{Beta}(10, 10)` (violet) — under the exact same stream of flips from a biased `0.70` coin (`n = 3 \to 20 \to 100 \to 500`). Both posteriors march rightward, pinch razor-thin, and merge directly atop the classical empirical frequency `k/n \to 0.70`!

---

## Act 6 — Worked Conjugate Showcase II: Gaussian Prior + Gaussian Observations & Practical Limits (`s41`–`s48`, L21 `45:35–48:50` + B&T §§8.1–8.2)

- **`s41_gaussian_prior_noisy_sensor`** (`body`, `§§8.1–8.2`, **`cinema3d` Stage #4**):
  - **3D Normal–Normal Joint Mountain**: `cinema3d.ts` sculpts a smooth luminous bivariate Normal hill over `(\theta, x_1)` generated by prior `\Theta \sim N(x_0, \sigma_0^2)` (cyan ridge) and sensor model `X_1 = \Theta + W_1` with `W_1 \sim N(0, \sigma_1^2)` (violet diagonal ridge). Dropping a crisp golden vertical plane at observed reading `X_1 = x_1` carves out a clean, sharper emerald Gaussian cross-section!

- **`s42_completing_square_precision_weights`** (`body`, `§§8.1–8.2`):
  - **Completing the Square & Precision Springs (`phaseSwap`)**: Combines the two Gaussian exponents into a single quadratic in `\theta`:
    1. `\frac{(\theta - x_0)^2}{2\sigma_0^2} + \frac{(x_1 - \theta)^2}{2\sigma_1^2} = \frac{(\theta - m)^2}{2v} + \text{const}`
    2. Locks **Precision Addition**: `\frac{1}{v} = \frac{1}{\sigma_0^2} + \frac{1}{\sigma_1^2}` and **Precision-Weighted Mean**: `m = \frac{x_0/\sigma_0^2 + x_1/\sigma_1^2}{1/\sigma_0^2 + 1/\sigma_1^2}`!
  - Visually depicts two glowing springs pulling `m` between `x_0` and `x_1`, with spring stiffness literally equal to precision `1/\sigma^2` — and posterior variance `v < \min(\sigma_0^2, \sigma_1^2)` strictly tighter than either source alone!

- **`s43_gaussian_precision_tug_question`** (`question`, `§§8.1–8.2`, **Question Hold #4 · `holdFrames: 180`**):
  - **Two-Spring Tug-of-War on `[0, 6]` (`y \in [110, 690]`)**: Plots wide cyan prior bell `N(0, 4)` (`\sigma_0^2 = 4`, left at `0`) and sharper violet sensor likelihood centered at `X_1 = 6` (`\sigma_1^2 = 2`, half the variance = double the stiffness!). A pulsing golden beacon hovers along `[0, 6]` asking where the equilibrium mean `m` settles!
  - **Three Clean Options & Spotless Countdown Zone**: Above `y = 740`, crisp `g.tex` poses `m = \frac{x_0/\sigma_0^2 + x_1/\sigma_1^2}{1/\sigma_0^2 + 1/\sigma_1^2} = \; ?` with three floating options `2`, `3`, `4` (zero boxes). **Zone `(880..1040, 770..885)` and bottom corridor `y = 890..1080` stay 100% black `#000000`** for the 3.0s `#FFD43B` arc.

- **`s44_gaussian_precision_resolution_and_multiple`** (`body`, `§§8.1–8.2`):
  - **Resolution (`4`) & Multi-Sensor Precision Cascade**: `4` ignites radiant emerald (`\frac{0/4 + 6/2}{1/4 + 1/2} = 4`, variance `v = 4/3 < 2`)! Expanding seamlessly to `n` independent Gaussian sensors `X_i = \Theta + W_i` (`W_i \sim N(0, \sigma_i^2)`), precision bars stack cleanly (`\frac{1}{v} = \frac{1}{\sigma_0^2} + \sum_{i=1}^n \frac{1}{\sigma_i^2}`) and pinch the emerald Normal bell steadily tighter around the sample mean `\bar{x}` as `n` grows!

- **`s45_gaussian_map_equals_lms_harmony`** (`body`, `§§8.1–8.2`):
  - **Symmetric Bell Unification**: Places Tsitsiklis's earlier skewed bimodal curve (where MAP and LMS split apart) faintly on the left, then morphs smoothly into the symmetric emerald Normal posterior `N(m, v)` on the right: the golden peak marker `\hat{\theta}_{\text{MAP}}` and emerald balance fulcrum `\hat{\theta}_{\text{LMS}}` slide cleanly into exact coincidence right at `m`! Highlights linearity of `m` in `(x_1, \dots, x_n)` as the golden bridge to Lecture 22.

- **`s46_practical_hurdles_and_llms_preview`** (`body`, `45:35–48:26`):
  - **Behind the Compact Formula**: Displays the sleek emerald emblem `\mathbb{E}[\Theta \mid X]` at center, then pulls back a curtain to reveal three living real-world mountains: (1) high-dimensional vector space `(\Theta, X)`, (2) subjective prior craftsmanship ("avoiding silly choices"), and (3) a towering nest of multi-dimensional integrals `\iiint \cdots d\theta_1 \cdots d\theta_d` — opening a crisp glowing golden doorway ahead: `Lecture 22: Linear LMS (§8.4)`!

- **`s47_conjugate_models_plate`** (`body`, **300gsm Archival Cotton-Paper Plate #3 · §§8.1–8.2**):
  - **Full-Frame Archival Specimen** (`g.paper`, spaced `+16 min` after Plate #2, 0 CJK, 0 boxes, `PAPER_INK.*`, `g.booktabsRule`, `g.watercolor`):
  - **Two-Column Monograph (`§§8.1–8.2 · Conjugate Posteriors Codex`)**:
    - *Left Column*: **Beta–Binomial Coin Bias** — `\mathrm{Beta}(\alpha, \beta) \to \mathrm{Beta}(\alpha + k, \beta + n - k)`, Uniform special case (`\mathrm{Beta}(k+1, n-k+1)`), `\hat{\theta}_{\text{MAP}} = k/n` vs. Laplace LMS `\hat{\theta}_{\text{LMS}} = (k+1)/(n+2)` + watercolor skewed `4\theta^3` curve.
    - *Right Column*: **Normal–Normal Sensor Fusion** — `\Theta \sim N(x_0, \sigma_0^2)`, `X_i = \Theta + W_i` (`W_i \sim N(0, \sigma_i^2)`), precision addition `\frac{1}{v} = \frac{1}{\sigma_0^2} + \sum \frac{1}{\sigma_i^2}`, weighted mean `m`, exact `MAP = LMS = m` harmony, and L22 LLMS bridge.

- **`s48_l21_grand_constellation`** (`body`, `48:26–48:50`):
  - **Grand Lecture 21 Constellation**: Pure `#000000` cosmos linking all six luminous clusters in a graceful golden orbital ring: *Reality $\to$ Models* (banks, polls, Netflix, orbits), *Classical $\theta$ vs. Bayesian $\Theta$*, *Four Bayes' Rules & Vector Models*, *MAP vs. LMS Global Proof*, *Beta–Binomial Coin*, and *Normal–Normal Precision Fusion*. Fades gracefully onto one quiet emerald posterior curve carrying a single glowing center-of-gravity beacon `\mathbb{E}[\Theta \mid X]`.
