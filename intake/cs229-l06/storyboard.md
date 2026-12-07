# Storyboard · Stanford CS229 L06 (Naive Bayes Multinomial Event Model & Support Vector Machines · True 3B1B v4 Master Edition)

> **Master Edition Spec**: 6 Acts · 60 Scenes · 60 fps · Target Duration **42–46 min** (`master`, `target_minutes: 44`, `duration_minutes: [38.0, 50.0]`) · Native English Narration `gemini:Orus` (Vertex `gemini-3.8-flash-tts`, `~6,750–6,800` English words @ ~155 wpm) · External Post-Hoc Bilingual Subtitles (`subtitle_mode: "external"`, `subtitle_language: "zh"`, rendered `--no-subtitles`) · **Zero-CJK Canvas (`on_screen_terms: "en"`)**. 100% grounded verbatim in Stanford Online CS229 Autumn 2018 Lecture 6 (`01:20:57`, `lDwow4aOrtg`) and Tengyu Ma & Andrew Ng's `main_notes.pdf` §4.2.1–§4.2.2, Ch. 6.1–6.6.
>
> **True 3B1B v4 Visual Constitution (Zero On-Screen Chinese · Hard Bans Zero Tolerance)**:
> - **4× Hinting-Free Text Engine & 0-Jitter Locked 2D Camera**: All typography renders through the 4× oversampled hinting-free text engine for razor-smooth subpixel curves; all 2D stages lock onto a **0-jitter locked 2D camera** (zero synthetic camera wobble/drift); 3D perspective orbits appear exclusively inside dedicated `cinema3d.ts` stages.
> - **Pure Black Velvet Canvas + 300gsm Archival Cotton-Paper Cards**: Maintain `#000000` velvet black with 55%–70% breathing negative space across all scenes except 3 spaced **300gsm archival cotton-paper + watercolor/ink cards** (`#F2F1EC`, `1px #C8C6BE` hairline border, subtle watercolor wash & fine ink notation, bottom cap `y ≤ 860`) placed strictly at scenes `#05`, `#27`, and `#49` (spaced 22 scenes ≈ 15 min apart, well beyond the 5-minute floor).
> - **ZERO Chinese Characters Anywhere on the 1920×1080 Canvas (`on_screen_terms: "en"`)**: Chinese belongs ONLY in external `.zh.srt` / `.zh.vtt` subtitles. Every on-screen label, axis tick, paper-card citation, and callout MUST be pure English or clean math.
> - **Strict Layout Bans**: **ZERO** top slide headers, **ZERO** `ACT`/`FIG`/`Stage` corner pills, **ZERO** bottom 3-column summary banners, **ZERO** `g.glass()` dashboard cards, **ZERO** gray placeholder boxes, **ZERO** prose sentences anywhere on canvas — **ONLY huge living geometry, clean `g.tex` math, and ultra-sparse 1–3 word English labels!**
> - **Locked Semantic Palette (`palette.ts`)**: Cyan `P.cyan` (input features $x$, positive class `+1`, non-spam $y=0$, primal variable $w$), Gold `P.gold` (separating hyperplane $w^T x + b = 0$, normal vector $w$, support vectors, saddle point $(w^*, \alpha^*)$, and `3.0s` question arc), Green `P.green` (Laplace smoothing floor, wide green margin line, convex QP paraboloid bowl, strong duality lock), Coral `P.coral` (zero collapse $0/0$, spam $y=1$, negative class `-1`, narrow red boundary, non-convex sphere, $+\infty$ barrier cliff), Purple `P.purple` (Lagrange multipliers $\alpha, \beta$, dual function $\theta_D(\alpha, \beta)$, multinomial rolls, feature lift $\phi(x)$ and inner products).
> - **Four Flagship 3D Stages (`src/cinema3d.ts`)**: (1) Scene `#19` high-dimensional feature lift $\phi(x) = [x_1, x_2, x_1^2, x_2^2, x_1 x_2]^T$ unfolding a 2D ellipse into a flat separating hyperplane; (2) Scenes `#23`/`#31`/`#32`/`#35`/`#38`/`#56` 3D SVM separating hyperplane & glowing margin street (unit normal $w/\|w\|$, perpendicular foot $AB = \gamma^{(i)}$, expanding walls locked against support vectors); (3) Scenes `#36`/`#39` hollow non-convex unit sphere $\|w\|=1$ vs. smooth convex paraboloid bowl $\frac{1}{2}\|w\|^2$ sliced by linear half-space walls; (4) Scenes `#48`/`#52` 3D Lagrangian minimax saddle surface $\mathcal{L}(w, \alpha)$ with upper envelope $p^*$ and lower envelope $d^*$ fusing at $(w^*, \alpha^*)$.
> - **`g.tex` & Safe-Zone Law**: Every continuous equation renders as a single `g.tex()` with `\textcolor{...}` color sync (never split horizontally, never embed CJK, never set non-zero floor on `write:`); same-position formula transitions must be strictly phase-disjoint. Keep all geometry inside `x ∈ [40, 1880]`, `y ≤ 890` (`y = 890..1080` completely clear for external subtitles). Only the 3 question scenes (`#15`, `#29`, `#54`) freeze after narration and show the `180f / 3.0s` `#FFD43B` countdown arc at `(960, 843)` (visuals end at `y ≤ 775`).

---

## Act 1 · Zero-Probability Breakdown, Laplace Smoothing & Multinomial Event Model Intro (Scenes 01–10)

> Transcript `[00:00:03–00:29:25]` · `main_notes.txt` §4.2.1–§4.2.2 pp. 45–48. Scene `#05` is Archival Cotton-Paper Card #1 (`Ma & Ng, CS229 Notes §4.2.1`). No question scenes.

1. **`l06_01_lecture_roadmap`** (`prose`)
   - **Visual Stage**: Pure black canvas smoothly illuminates three living geometric silhouettes left to right, connected by delicate `g.bezier` light filaments: Laplace-lifted word probability bars (green/cyan), a 3D maximum-margin hyperplane corridor (gold/cyan/coral), and a 3D Lagrangian minimax saddle surface (purple/cyan/gold). Locked 2D camera, zero headers, zero pills.
   - **On-Screen Labels (EN only, 1–3 words)**: `Laplace Smoothing` | `Optimal Margin` | `Lagrange Duality`

2. **`l06_02_bernoulli_nb_recap`** (`prose`)
   - **Visual Stage**: Left side renders a sparse 10,000-slot binary indicator bar lighting active `1` ticks for sample words (`a`, `buy`, `free`, `offer`) against dim `0` slots; right side writes a single `g.tex` `p(\textcolor{cyan}{x} \mid y) = \prod_{j=1}^{10000} p(\textcolor{cyan}{x_j} \mid y)` alongside `\phi_y,\; \phi_{j|y=0},\; \phi_{j|y=1}`, feeding a soft ribbon into Bayes rule.
   - **On-Screen Labels (EN only, 1–3 words)**: `Binary Vector` | `Conditional Independence` | `Bayes Posterior`

3. **`l06_03_unseen_word_zero_over_zero`** (`reveal`)
   - **Visual Stage**: Incoming email token stream highlights unseen token `NIPS` (`#6,017`; subtle footnote `NeurIPS #35,000`). Across the central product ribbon, thousands of non-zero probability factors glow softly in cyan-green until slot `#6,017` flashes coral `0`, extinguishing the entire beam on contact; right side locks a single `g.tex` `p(y=1 \mid x) = \frac{\textcolor{coral}{0}}{\textcolor{coral}{0} + \textcolor{coral}{0}}`.
   - **On-Screen Labels (EN only, 1–3 words)**: `Unseen Word #6,017` | `Product Collapse` | `0 / (0 + 0)`

4. **`l06_04_stanford_football_laplace`** (`number`)
   - **Visual Stage**: Four crisp coral loss ticks illuminate sequentially (`Wake Forest`, `Oregon State`, `Arizona`, `Caltech`; `0–4`), driving the MLE gauge needle to `0 / 4 = 0`. Two luminous green `+1` pseudocount beads then drop into the win and loss bins, lifting the gauge smoothly to `(0+1) / (4+2) = 1/6`. Upper-right miniature uniform `[0, 1]` green band honors Laplace's sunrise problem (`10,000` sunrises).
   - **On-Screen Labels (EN only, 1–3 words)**: `0 Wins, 4 Losses` | `+1 / +2 Pseudocount` | `1/6 ≈ 0.167`

5. **`l06_05_laplace_general_and_nb`** (`reveal` · **300gsm Archival Cotton-Paper Card #1**)
   - **Visual Stage**: Smooth transition to `#F2F1EC` 300gsm archival cotton-paper card with subtle ink rule and watercolor accent (`width 84%`, `y ≤ 860`, citation `Ma & Ng, CS229 Notes §4.2.1`): upper half typesets k-way Laplace smoothing `\phi_j = \frac{1 + \sum_{i=1}^{m}\mathbf{1}\{z^{(i)}=j\}}{k + m}` with sum check `\sum_{j=1}^{k}\phi_j = 1`; lower half aligns binary Naive Bayes `\phi_{j|y=1}` and `\phi_{j|y=0}` (`+1` numerator, `+2` denominator) marked strictly `> 0`.
   - **On-Screen Labels (EN only, 1–3 words)**: `k-Way Laplace` | `Sums to 1` | `Binary +1 / +2`

6. **`l06_06_discretizing_continuous_features`** (`prose`)
   - **Visual Stage**: Back on velvet black, a continuous living-area axis (`0` to `1,600 sq ft`) displays a smooth curve sliced by three glowing gold dividers into four `g.gradRect` buckets (`<400`, `400–800`, `800–1200`, `>1200`); a glowing `890 sq ft` dot drops squarely into bucket `3`. Right side morphs smoothly from `4` buckets into the practical `10`-bucket multinomial histogram.
   - **On-Screen Labels (EN only, 1–3 words)**: `Discretization` | `890 sq ft → #3` | `10-Bucket Rule`

7. **`l06_07_bernoulli_loses_word_counts`** (`prose`)
   - **Visual Stage**: Top displays the four-word spam tokens `"Drugs, buy drugs now"` firing light streams down into a 10,000-slot binary vector (`a: 1`, `aardvark: 2`, `buy: 800`, `drugs: 1,600`, `now: 6,200`). The first `drugs` lights slot `1,600` to `1`; the second `drugs` rebounds off a coral `max = 1` cap and dissipates, exposing lost word counts and fixed-length compression.
   - **On-Screen Labels (EN only, 1–3 words)**: `"drugs" × 2` | `Binary Cap: 1` | `Counts Lost`

8. **`l06_08_multinomial_event_representation`** (`reveal`)
   - **Visual Stage**: The 10,000-slot binary strip fades cleanly away as `"Drugs, buy drugs now"` maps directly into four luminous purple-gold integer tiles `[1600, 800, 1600, 6200]` (`n_i = 4`, both `1600` tokens preserved). Below, two variable-length bars contrast a `5`-word message against a `1,000`-word email; right side writes `x_j \in \{1, \dots, |V|\}`.
   - **On-Screen Labels (EN only, 1–3 words)**: `Variable Length n_i` | `Preserves Counts` | `Multinomial Event`

9. **`l06_09_cosmetically_same_different_meaning`** (`prose`)
   - **Visual Stage**: Upper vs. lower generative flows without boxes: top track shows Multivariate Bernoulli flipping 10,000 binary coins across the dictionary; bottom track shows Multinomial Event choosing `y` then rolling one glowing purple `|V|`-sided die `n_i` times. Center-right holds `p(y)\prod_{j=1}^{n_i} p(x_j \mid y)` with phase-disjoint highlights on the product upper limit and factor distribution.
   - **On-Screen Labels (EN only, 1–3 words)**: `10,000 Coins` | `n_i Die Rolls` | `New Meaning`

10. **`l06_10_position_invariance_and_params`** (`prose`)
    - **Visual Stage**: Four word-position slots `x_1, x_2, x_3, x_4` align horizontally beneath a single glowing purple parameter badge `\phi_{k|y=0} = p(x_j = k \mid y=0)`. Four symmetric `g.bezier` filaments connect that shared parameter to positions 1 through 4, softly circling the absent index `j` on the left-hand side to highlight position invariance.
    - **On-Screen Labels (EN only, 1–3 words)**: `Position Invariance` | `Shared φ(k|y)` | `Independent of j`

---

## Act 2 · Multinomial MLE, Applied ML Engineering & Road to SVMs (Scenes 11–20)

> Transcript `[00:29:26–00:54:14]` · `main_notes.txt` §4.2.2 p. 48 & Ch. 6 p. 60. Scene `#15` is Question #1 (`y ≤ 775`, arc at `(960, 843)`). Scene `#19` launches Flagship 3D Stage #1 (high-dimensional feature lift).

11. **`l06_11_multinomial_joint_likelihood`** (`prose`)
    - **Visual Stage**: Left side streams three variable-length emails (`n_1=4`, `n_2=12`, `n_3=7`) into a single right-hand `g.tex` joint likelihood `\mathcal{L}(\phi_y,\phi_{k|y=0},\phi_{k|y=1}) = \prod_{i=1}^m \left(\prod_{j=1}^{n_i} p(x_j^{(i)} \mid y^{(i)})\right) p(y^{(i)})`; a log wave sweeps across, unfolding nested products into clean closed-form sums.
    - **On-Screen Labels (EN only, 1–3 words)**: `Variable n_i` | `Joint Likelihood` | `Closed-Form MLE`

12. **`l06_12_multinomial_mle_meaning`** (`reveal`)
    - **Visual Stage**: Top writes color-synced `g.tex` `\phi_{k|y=0} = \frac{\sum_{i=1}^m \mathbf{1}\{y^{(i)}=0\}\sum_{j=1}^{n_i}\mathbf{1}\{x_j^{(i)}=k\}}{\sum_{i=1}^m \mathbf{1}\{y^{(i)}=0\} n_i}`. Below, a live proportional bar visualizes `100,000` total non-spam tokens (cyan gradient) with `200` glowing gold `drugs` tokens yielding `200 / 100,000 = 0.002`; bottom-right displays clean indicator switches `\mathbf{1}\{2=1+1\}=1` and `\mathbf{1}\{3=5\}=0`.
    - **On-Screen Labels (EN only, 1–3 words)**: `200 / 100,000` | `Non-Spam Tokens` | `Indicator 1{·}`

13. **`l06_13_multinomial_vs_bernoulli_contrast`** (`prose`)
    - **Visual Stage**: Clean side-by-side black-canvas contrast (no boxes): left Bernoulli bars count per document (`1` or `5` occurrences count once); right Multinomial bars count per token (`2` occurrences multiply `\phi^2`, `5` multiply `\phi^5`), visibly separating log-likelihood ratios on repeated spam cues.
    - **On-Screen Labels (EN only, 1–3 words)**: `Per-Document Count` | `Per-Token Count` | `Frequency Weighting`

14. **`l06_14_oov_and_unk_token`** (`prose`)
    - **Visual Stage**: An out-of-vocabulary word drifts down the token stream and splits along two clean paths: upper path softly fades and drops it; lower path routes every rare token outside the top `10,000` into a luminous purple `UNK` bin at slot `10,001`.
    - **On-Screen Labels (EN only, 1–3 words)**: `Out-of-Vocabulary` | `Ignore Token` | `Map to UNK`

15. **`l06_15_multinomial_laplace_question`** (`question` · **Question #1**)
    - **Visual Stage**: Centered `g.tex` displays `\phi_{k|y=0} = \frac{\textcolor{green}{1} + \sum_{i=1}^m \sum_{j=1}^{n_i} \mathbf{1}\{x_j^{(i)}=k \wedge y^{(i)}=0\}}{\textcolor{gold}{\square} + \sum_{i=1}^m \mathbf{1}\{y^{(i)}=0\} n_i}` alongside `|V| = 10,000` and word index `k \in \{1,\dots,10000\}` with a softly pulsing gold denominator box. Visuals end at `y ≤ 775`; freezes after speech with `180f / 3.0s` `#FFD43B` arc at `(960, 843)`.
    - **On-Screen Labels (EN only, 1–3 words)**: `|V| = 10,000` | `Denominator Term` | `Pause & Think`

16. **`l06_16_multinomial_laplace_answer`** (`reveal`)
    - **Visual Stage**: Inside the gold box, wrong answers `2` and `k` briefly appear and cross out in coral before green-gold `\textcolor{green}{|V|}` (`10,000`) snaps into place. Left side lifts 10,000 miniature probability ticks by `+1` and shows `\sum_{k=1}^{|V|}\phi_{k|y=0} = \frac{10000 + N_0}{10000 + N_0} = 1`.
    - **On-Screen Labels (EN only, 1–3 words)**: `Add |V| = 10,000` | `Index k ≠ |V|` | `Sums to 1`

17. **`l06_17_quick_and_dirty_engineering`** (`prose`)
    - **Visual Stage**: Two minimalist horizontal flow tracks (no dashboard cards): upper track builds `10,000` lines before first compile and flashes coral error; lower track ships a fast Naive Bayes baseline into an error-analysis funnel highlighting real spam targets (`M0RTGAGE`, `Spoofed Headers`, `Malicious URLs`, each marked `3–6 mo`).
    - **On-Screen Labels (EN only, 1–3 words)**: `Quick Baseline` | `Error Analysis` | `Focus Effort`

18. **`l06_18_word_embeddings_and_nonlinear_need`** (`prose`)
    - **Visual Stage**: Left side shows isolated word pairs (`one / two`, `mother / father`, `London / Tokyo`) separated by dashed walls, then softly clustering in a tiny embedding cloud; right side transitions to a 2D `(x_1, x_2)` plane where an inner cyan ring is surrounded by a coral ring while a sweeping straight line fails to separate them.
    - **On-Screen Labels (EN only, 1–3 words)**: `Isolated Words` | `Word Embeddings` | `Nonlinear Boundary`

19. **`l06_19_high_dim_lift_motivation`** (`reveal` · **Flagship 3D Stage #1 · High-Dimensional Feature Lift**)
    - **Visual Stage**: `cinema3d.ts` lifts the 2D inner cyan ring and outer coral ring smoothly along `z = x_1^2 + x_2^2` onto a glowing 3D paraboloid bowl, elevating the outer coral ring so a flat gold hyperplane slices cleanly between both classes. Top writes `\phi(x) = [x_1, x_2, x_1^2, x_2^2, x_1 x_2, \dots]^T`; right side floats awkward hand-picked guesses `\sqrt{x_1}` and `x_1 x_2^{2/3}`.
    - **On-Screen Labels (EN only, 1–3 words)**: `Feature Lift φ(x)` | `Curved to Flat` | `Manual Feature Pain`

20. **`l06_20_svm_roadmap_and_turnkey`** (`prose`)
    - **Visual Stage**: Three minimal geometric arches illuminate left to right on pure black: `Optimal Margin` (bright gold, active focus), `Kernels (ℝ^∞)` (soft purple), and `Soft Margin` (soft cyan-purple), with a subtle bottom-left geometric dial indicating turnkey convergence without tuning `\alpha`.
    - **On-Screen Labels (EN only, 1–3 words)**: `Turnkey Solver` | `Optimal Margin` | `Kernels (ℝ^∞)`

---

## Act 3 · Margin Intuition, SVM Notation & Functional Margin Trap (Scenes 21–30)

> Transcript `[00:54:14–01:11:24]` · `main_notes.txt` §6.1–§6.3 pp. 60–63. Scene `#23` launches Flagship 3D Stage #2 (3D Hyperplane Margin Street). Scene `#27` is Archival Cotton-Paper Card #2 (`Ma & Ng, CS229 Notes §6.2–§6.3`). Scene `#29` is Question #2 (`y ≤ 775`, arc at `(960, 843)`).

21. **`l06_21_logistic_confidence_intuition`** (`prose`)
    - **Visual Stage**: Centered axes plot a luminous green sigmoid `g(\theta^T x)` marking `(0, 0.5)`. A cyan positive dot glides far right to `\theta^T x^{(i)} \gg 0` near `1.00`, while a coral negative dot glides far left to `\theta^T x^{(i)} \ll 0` near `0.00`. Top writes `y^{(i)}=1 \Rightarrow \theta^T x^{(i)} \gg 0,\quad y^{(i)}=0 \Rightarrow \theta^T x^{(i)} \ll 0`.
    - **On-Screen Labels (EN only, 1–3 words)**: `Prediction Confidence` | `θᵀx ≫ 0` | `θᵀx ≪ 0`

22. **`l06_22_green_vs_red_boundary`** (`reveal`)
    - **Visual Stage**: Linearly separable 2D plane with cyan crosses (`+`) and coral circles (`o`), explicitly marking lecture-note points `A` (far), `B` (middle), and `C` (dangerously close). A coral red line grazes `C` (a slight jitter flips `C`), then yields smoothly to a centered green line opening a generous symmetric gap across all points.
    - **On-Screen Labels (EN only, 1–3 words)**: `Narrow Red Line` | `Wide Green Gap` | `Points A, B, C`

23. **`l06_23_svm_3d_hyperplane_stage`** (`prose` · **Flagship 3D Stage #2 · 3D SVM Margin Street**)
    - **Visual Stage**: `cinema3d.ts` orbits a 3D feature space where cyan positive and coral negative clusters sit across a canyon. A translucent glowing gold hyperplane slices the gap, then pushes two parallel margin walls symmetrically outward until they contact the closest points, illuminating the widest physical margin street.
    - **On-Screen Labels (EN only, 1–3 words)**: `3D Hyperplane` | `Margin Street` | `Maximize Gap`

24. **`l06_24_svm_label_switch_minus_plus_one`** (`prose`)
    - **Visual Stage**: Left label badges cross-fade smoothly from `\{0, 1\}` to `\{-1, +1\}` (coral `-1`, cyan `+1`). Right axes morph the smooth sigmoid into the crisp hard step function `g(z)` outputting `+1` for `z \ge 0` and `-1` for `z < 0`; top writes `y \in \{-1, +1\},\; g(z) \in \{-1, +1\}`.
    - **On-Screen Labels (EN only, 1–3 words)**: `y ∈ {−1, +1}` | `Hard Step g(z)` | `Direct Output`

25. **`l06_25_separating_w_and_b`** (`prose`)
    - **Visual Stage**: Old parameter vector `[\theta_0, \theta_1, \dots, \theta_n]^T` and augmented `[1, x_1, \dots, x_n]^T` cleanly decouple: `x_0=1` fades out, `\theta_0` detaches into gold scalar `b`, and remaining weights condense into vector `w = [\theta_1, \dots, \theta_n]^T`. Below locks `h_{w,b}(x) = g(\textcolor{gold}{w}^T \textcolor{cyan}{x} + \textcolor{gold}{b})`.
    - **On-Screen Labels (EN only, 1–3 words)**: `Intercept b` | `Weight Vector w` | `g(wᵀx + b)`

26. **`l06_26_sign_multiplication_unifies`** (`reveal`)
    - **Visual Stage**: Two `g.zoomRibbon` streams — left `y^{(i)}=+1` with `w^T x^{(i)}+b \gg 0`, right `y^{(i)}=-1` with `w^T x^{(i)}+b \ll 0` — converge cleanly at center in a green spark, fusing into `\textcolor{gold}{y^{(i)}(w^T x^{(i)} + b)} \gg 0` with `> 0 \iff \text{Correct}` beneath.
    - **On-Screen Labels (EN only, 1–3 words)**: `Sign Unification` | `Positive = Correct` | `Single Product`

27. **`l06_27_functional_margin_definition`** (`reveal` · **300gsm Archival Cotton-Paper Card #2**)
    - **Visual Stage**: Smooth transition to `#F2F1EC` 300gsm archival cotton-paper card with ink framing and soft gold watercolor accent (`width 84%`, `y ≤ 860`, citation `Ma & Ng, CS229 Notes §6.2–§6.3`): cleanly typesets single-example functional margin `\hat{\gamma}^{(i)} = y^{(i)}(w^T x^{(i)} + b)` above dataset worst-case functional margin `\hat{\gamma} = \min_{i=1,\dots,m} \hat{\gamma}^{(i)}`.
    - **On-Screen Labels (EN only, 1–3 words)**: `Functional Margin γ̂^(i)` | `Dataset Margin γ̂` | `Formal Definition`

28. **`l06_28_worst_case_bottleneck_visual`** (`prose`)
    - **Visual Stage**: Back on black, eight `g.gradRect` bars represent individual `\hat{\gamma}^{(i)}` heights. A gold threshold line rises from zero until it hits the shortest bottleneck bar, dimming the other seven to `0.20` and highlighting that closest vulnerable point in an adjacent scatter plot.
    - **On-Screen Labels (EN only, 1–3 words)**: `Worst-Case Floor` | `min_i γ̂^(i)` | `Bottleneck Point`

29. **`l06_29_functional_margin_cheat_question`** (`question` · **Question #2**)
    - **Visual Stage**: Left plane shows hyperplane `w^T x + b = 0` completely frozen with zero classification changes. Right side smoothly scales `(w, b)` to `(2w, 2b)` and `(10w, 10b)` while the `\hat{\gamma}` bar inflates 2× and 10× with coral warning rings. Visuals end at `y ≤ 775`; freezes after speech with `180f / 3.0s` `#FFD43B` arc at `(960, 843)`.
    - **On-Screen Labels (EN only, 1–3 words)**: `Scaling Cheat` | `Frozen Plane` | `Pause & Think`

30. **`l06_30_scaling_invariance_and_norm_clue`** (`reveal`)
    - **Visual Stage**: Inflated normal vectors `2w`, `10w`, and shrunken `w/17` smoothly retract onto a glowing cyan-green unit circle of radius `1` at `w / \|w\|`. Top writes `(w, b) \mapsto \left(\frac{w}{\|w\|},\; \frac{b}{\|w\|}\right)` alongside `\|w\|_2 = 1`.
    - **On-Screen Labels (EN only, 1–3 words)**: `Scale Equivalence` | `Unit Norm ‖w‖ = 1` | `Cheat Blocked`

---

## Act 4 · Geometric Margin Proof & Convex QP Reformulation (Scenes 31–40)

> Transcript `[01:11:24–01:20:48]` · `main_notes.txt` §6.3–§6.4 pp. 63–66. Scenes `#31`/`#32`/`#35`/`#38` deepen Flagship 3D Stage #2; scenes `#36`/`#39` present Flagship 3D Stage #3 (Non-Convex Unit Sphere vs. Convex Paraboloid Bowl). No paper cards, no question scenes.

31. **`l06_31_normal_vector_orthogonality`** (`prose` · **3D Hyperplane Stage**)
    - **Visual Stage**: `cinema3d.ts` oblique view of gold hyperplane `w^T x + b = 0` with two cyan points `x_a, x_b` joined by in-plane vector `x_a - x_b`. Gold vector `w` rises orthogonally with a crisp `90^\circ` square marker; top writes `w^T(x_a - x_b) = 0` and extracts the bright green unit normal `w / \|w\|`.
    - **On-Screen Labels (EN only, 1–3 words)**: `In-Plane x_a − x_b` | `90° Orthogonal` | `Unit Normal w / ‖w‖`

32. **`l06_32_drop_perpendicular_proof`** (`reveal` · **3D Perpendicular Foot Proof**)
    - **Visual Stage**: Left geometry drops a crisp perpendicular from positive point `A = x^{(i)}` along `-w/\|w\|` to foot `B` on the hyperplane (right-angle square, green length `\gamma^{(i)}`). Right side writes a single aligned `g.tex`: `B = x^{(i)} - \gamma^{(i)}\frac{w}{\|w\|}` → `w^T\left(x^{(i)} - \gamma^{(i)}\frac{w}{\|w\|}\right) + b = 0` → `\gamma^{(i)} = \frac{w^T x^{(i)} + b}{\|w\|}`.
    - **On-Screen Labels (EN only, 1–3 words)**: `Foot Point B` | `wᵀB + b = 0` | `Distance γ^(i)`

33. **`l06_33_signed_geometric_margin`** (`reveal`)
    - **Visual Stage**: Centered `g.tex` writes `\gamma^{(i)} = y^{(i)}\left(\left(\frac{w}{\|w\|}\right)^T x^{(i)} + \frac{b}{\|w\|}\right) = \frac{\hat{\gamma}^{(i)}}{\|w\|}`. Below, left verifies `\|w\| = 1 \implies \gamma^{(i)} = \hat{\gamma}^{(i)}`; right scales `(w, b) \mapsto (2w, 2b)` and cleanly cancels matching gold `2`s top and bottom while the physical perpendicular stays locked.
    - **On-Screen Labels (EN only, 1–3 words)**: `Geometric Margin` | `‖w‖ = 1 ⇒ γ = γ̂` | `Scale Invariant`

34. **`l06_34_dataset_geometric_margin`** (`prose`)
    - **Visual Stage**: All training points drop subtle perpendiculars to the boundary; the shortest green-gold segment lights up as `\gamma = \min_{i=1,\dots,m}\gamma^{(i)}`. Bottom distinguishes `\hat{\gamma}` vs. `\gamma` and previews arbitrary scaling constraints (`\|w\|=1`, `|w_1|=5`, `\hat{\gamma}=1`) leaving the hyperplane untouched.
    - **On-Screen Labels (EN only, 1–3 words)**: `Dataset Margin γ` | `γ̂ vs. γ` | `Scaling Freedom`

35. **`l06_35_optimal_margin_classifier_goal`** (`prose` · **3D Margin Street**)
    - **Visual Stage**: `cinema3d.ts` orbits the 3D point clouds as the gold hyperplane rotates and shifts while parallel margin walls expand outward symmetrically until the closest cyan and coral points lock tightly against both walls.
    - **On-Screen Labels (EN only, 1–3 words)**: `Optimal Margin` | `Expand Street` | `Closest Points`

36. **`l06_36_formulation_1_unit_norm_nonconvex`** (`reveal` · **Flagship 3D Stage #3 · Non-Convex Unit Sphere**)
    - **Visual Stage**: Left writes `\max_{\gamma, w, b}\; \gamma\quad \text{s.t.}\; y^{(i)}(w^T x^{(i)} + b) \ge \gamma,\; \textcolor{coral}{\|w\| = 1}`. Right `cinema3d.ts` rotates a translucent coral hollow unit sphere `\|w\|=1`: a straight chord joins two surface points, with its midpoint visibly plunging through empty interior space to expose non-convexity.
    - **On-Screen Labels (EN only, 1–3 words)**: `Formulation 1` | `Hollow Sphere ‖w‖=1` | `Non-Convex`

37. **`l06_37_formulation_2_ratio_nonconvex`** (`prose`)
    - **Visual Stage**: The hollow sphere dissolves as left `g.tex` transitions phase-disjointly to `\max_{\hat{\gamma}, w, b}\; \textcolor{coral}{\frac{\hat{\gamma}}{\|w\|}}\quad \text{s.t.}\; y^{(i)}(w^T x^{(i)} + b) \ge \hat{\gamma}`. Right shows clean green linear half-space constraints beneath a warped coral non-convex ratio surface `\hat{\gamma}/\|w\|`.
    - **On-Screen Labels (EN only, 1–3 words)**: `Drop ‖w‖ = 1` | `Linear Constraints` | `Non-Convex Ratio`

38. **`l06_38_fix_functional_margin_one`** (`reveal` · **3D Street Width Linkage**)
    - **Visual Stage**: A gold lock fixes `\hat{\gamma} = 1`. Right 3D margin walls label `w^T x + b = +1` and `-1` with total street width `2 / \|w\|` dynamically widening as normal vector `\|w\|` shrinks. Left simplifies cleanly to `\max \frac{1}{\|w\|}` with `y^{(i)}(w^T x^{(i)}+b) \ge 1`.
    - **On-Screen Labels (EN only, 1–3 words)**: `Fix γ̂ = 1` | `Width 2 / ‖w‖` | `Smaller ‖w‖`

39. **`l06_39_convex_qp_formulation`** (`reveal` · **Flagship 3D Stage #3 · Convex Paraboloid Bowl**)
    - **Visual Stage**: Left locks the primal convex QP `\min_{w, b}\; \textcolor{green}{\frac{1}{2}\|w\|^2}\quad \text{s.t.}\; y^{(i)}(w^T x^{(i)} + b) \ge 1`. Right `cinema3d.ts` renders a luminous upward-curving green-gold 3D paraboloid bowl sliced by translucent cyan linear half-space walls, with a glowing gold sphere settling cleanly into the unique global minimum.
    - **On-Screen Labels (EN only, 1–3 words)**: `Convex QP` | `(1/2)‖w‖² Bowl` | `Global Optimum`

40. **`l06_40_why_we_still_need_duality`** (`prose`)
    - **Visual Stage**: The primal QP bowl sits left as a luminous purple-gold arc opens two forward paths on the right: upper path `\langle x^{(i)}, x^{(j)} \rangle \to K(x^{(i)}, x^{(j)})` (kernels) and lower path `SMO` (fast specialized solver).
    - **On-Screen Labels (EN only, 1–3 words)**: `Beyond QP` | `Unlock Kernels` | `Path to SMO`

---

## Act 5 · Lagrange Duality, Generalized Lagrangian & Minimax Game (Scenes 41–50)

> `main_notes.txt` §6.5 pp. 66–69. Scene `#48` launches Flagship 3D Stage #4 (3D Lagrangian Minimax Saddle Surface). Scene `#49` is Archival Cotton-Paper Card #3 (`Ma & Ng, CS229 Notes §6.5`). No question scenes.

41. **`l06_41_equality_lagrange_multipliers`** (`prose`)
    - **Visual Stage**: Left 2D contour plot draws concentric cyan ellipses `f(w)` tangent to a smooth purple curve `h(w)=0` at a gold point where `\nabla f` and `\nabla h` align colinearly; right writes `\mathcal{L}(w, \beta) = f(w) + \sum_{i=1}^l \beta_i h_i(w)` with `\frac{\partial \mathcal{L}}{\partial w_i}=0,\; \frac{\partial \mathcal{L}}{\partial \beta_i}=0`.
    - **On-Screen Labels (EN only, 1–3 words)**: `Equality Lagrangian` | `Tangent Gradients` | `Multipliers β`

42. **`l06_42_general_primal_problem`** (`prose`)
    - **Visual Stage**: Left writes `\min_w f(w)\;\; \text{s.t.}\; g_i(w) \le 0,\; h_i(w)=0`. Right smoothly rearranges the SVM constraint `y^{(i)}(w^T x^{(i)}+b) \ge 1` into standard form `g_i(w,b) = 1 - y^{(i)}(w^T x^{(i)}+b) \le 0`.
    - **On-Screen Labels (EN only, 1–3 words)**: `Primal Problem` | `g_i(w) ≤ 0` | `SVM Alignment`

43. **`l06_43_generalized_lagrangian`** (`reveal`)
    - **Visual Stage**: Centered `g.tex` writes Equation 6.1 `\mathcal{L}(\textcolor{cyan}{w}, \textcolor{purple}{\alpha}, \textcolor{gold}{\beta}) = f(w) + \sum_{i=1}^k \textcolor{purple}{\alpha_i} g_i(w) + \sum_{i=1}^l \textcolor{gold}{\beta_i} h_i(w)`. Beneath, two minimal number lines contrast purple `\alpha_i` locked to `[0, +\infty)` vs. gold `\beta_i` spanning `(-\infty, +\infty)`.
    - **On-Screen Labels (EN only, 1–3 words)**: `Generalized Lagrangian` | `α_i ≥ 0` | `Free β_i`

44. **`l06_44_primal_barrier_theta_p`** (`reveal`)
    - **Visual Stage**: Top writes `\theta_P(w) = \max_{\alpha,\beta:\,\alpha_i \ge 0} \mathcal{L}(w, \alpha, \beta)`. Below on a 1D `w` axis, smooth cyan `f(w)` crosses boundary `g(w)=0`: the instant probe `w` enters `g(w)>0`, purple `\alpha` rockets upward and the curve shoots vertically into a glowing coral `+\infty` cliff.
    - **On-Screen Labels (EN only, 1–3 words)**: `Primal θ_P(w)` | `Infeasible w` | `Cliff to +∞`

45. **`l06_45_feasible_collapse_to_fw`** (`prose`)
    - **Visual Stage**: Probe `w` retreats inside the feasible set (`g_i(w) \le 0`, `h_i(w)=0`): equality terms vanish, non-positive `\alpha_i g_i(w) \le 0` can only pull downward, so maximizing locks `\theta_P(w)` flush onto cyan `f(w)`. Right displays the piecewise equality `f(w)` vs. `+\infty`.
    - **On-Screen Labels (EN only, 1–3 words)**: `Feasible Region` | `α_i g_i(w) ≤ 0` | `Recovers f(w)`

46. **`l06_46_primal_min_max_equivalence`** (`reveal`)
    - **Visual Stage**: A smooth `g.zoomRibbon` transforms the constrained primal into centered `p^* = \min_{\textcolor{cyan}{w}} \theta_P(w) = \min_{\textcolor{cyan}{w}} \max_{\textcolor{purple}{\alpha,\beta:\,\alpha_i \ge 0}} \mathcal{L}(w, \alpha, \beta)`, with opposing cyan downward (`w`) and purple upward (`\alpha,\beta`) force arrows below.
    - **On-Screen Labels (EN only, 1–3 words)**: `Primal Optimum p*` | `Min-Max Game` | `Zero-Sum`

47. **`l06_47_flip_to_dual_problem`** (`reveal`)
    - **Visual Stage**: Smooth orbital swap exchanges `\min_w` and `\max_{\alpha,\beta:\alpha_i \ge 0}`! Purple dual function `\theta_D(\alpha, \beta) = \min_w \mathcal{L}(w, \alpha, \beta)` forms a concave lower envelope, locking `d^* = \max_{\textcolor{purple}{\alpha,\beta:\,\alpha_i \ge 0}} \min_{\textcolor{cyan}{w}} \mathcal{L}(w, \alpha, \beta)`.
    - **On-Screen Labels (EN only, 1–3 words)**: `Swap Min & Max` | `Dual θ_D(α, β)` | `Dual Optimum d*`

48. **`l06_48_3d_saddle_weak_duality`** (`reveal` · **Flagship 3D Stage #4 · 3D Lagrangian Saddle Surface**)
    - **Visual Stage**: `cinema3d.ts` orbits a translucent 3D Lagrangian saddle `\mathcal{L}(w, \alpha)` curving upward along cyan `w` and arching downward along purple `\alpha \ge 0`. Upper envelope valley marks `p^*`, lower envelope peak marks `d^*`, with a vertical caliper illustrating `d^* = \max\min \mathcal{L} \le \min\max \mathcal{L} = p^*`.
    - **On-Screen Labels (EN only, 1–3 words)**: `3D Saddle` | `Weak Duality` | `d* ≤ p*`

49. **`l06_49_primal_dual_minimax_inequality`** (`reveal` · **300gsm Archival Cotton-Paper Card #3**)
    - **Visual Stage**: Smooth transition to `#F2F1EC` 300gsm archival cotton-paper card with ink rule and soft purple watercolor wash (`width 84%`, `y ≤ 860`, citation `Ma & Ng, CS229 Notes §6.5`): archives weak duality `d^* \le p^*` and Slater's strong-duality theorem `d^* = p^* = \mathcal{L}(w^*, \alpha^*, \beta^*)` (convex `f, g_i`, affine `h_i`, strict feasibility `\exists w, g_i(w)<0`).
    - **On-Screen Labels (EN only, 1–3 words)**: `Strong Duality` | `Convex & Affine` | `Slater Condition`

50. **`l06_50_svm_satisfies_slater`** (`prose`)
    - **Visual Stage**: Back on black, three minimalist verification tracks light crisp green checks top to bottom (no boxes): `f(w)=\frac{1}{2}\|w\|^2` with `\nabla^2 f = I \succeq 0`; affine `g_i(w,b) = 1 - y^{(i)}(w^T x^{(i)}+b)`; scaled separating plane giving `g_i < 0` strictly, converging to green-gold `d^* = p^*`.
    - **On-Screen Labels (EN only, 1–3 words)**: `∇²f = I ⪰ 0` | `Affine g_i` | `Slater Verified`

---

## Act 6 · KKT Conditions, Complementary Slackness & Support Vectors (Scenes 51–60)

> `main_notes.txt` §6.5–§6.6 pp. 68–72 & transcript `[01:19:50–01:20:48]`. Scenes `#52` and `#56` showcase Flagship 3D Stages #4 and #2; Scene `#54` is Question #3 (`y ≤ 775`, arc at `(960, 843)`). No paper cards.

51. **`l06_51_kkt_five_conditions_overview`** (`reveal`)
    - **Visual Stage**: Centered `g.tex` `aligned` block writes all five KKT conditions (Eqs. 6.3–6.7), spotlighting each line in turn while dimming others to `0.24`: `\frac{\partial \mathcal{L}}{\partial w_i}=0`, `\frac{\partial \mathcal{L}}{\partial \beta_i}=0`, `\textcolor{gold}{\alpha_i^* g_i(w^*)=0}`, `g_i(w^*) \le 0`, `\alpha_i^* \ge 0`, linked by `\iff` to primal-dual optimality.
    - **On-Screen Labels (EN only, 1–3 words)**: `Stationarity` | `Complementarity` | `Feasibility`

52. **`l06_52_3d_saddle_point_locking`** (`prose` · **3D Saddle Point Locking**)
    - **Visual Stage**: Returns to the 3D saddle `\mathcal{L}(w, \alpha)`: the vertical duality gap between cyan valley floor `p^*` and purple arch crest `d^*` contracts smoothly to zero, fusing into a single glowing gold star at `(w^*, \alpha^*)` with zero slope along both axes.
    - **On-Screen Labels (EN only, 1–3 words)**: `Zero Gap` | `Saddle (w*, α*)` | `Minimax Lock`

53. **`l06_53_complementary_slackness_spotlight`** (`prose`)
    - **Visual Stage**: The other four KKT lines fade away as Eq. (6.5) `\textcolor{purple}{\alpha_i^*}\cdot\textcolor{cyan}{g_i(w^*)} = 0` enlarges at center with a soft gold halo. Beneath, a crisp balance beam tilts left (`\alpha_i^*=0`, interior `g_i<0`) vs. right (`\alpha_i^*>0`, active boundary `g_i=0`).
    - **On-Screen Labels (EN only, 1–3 words)**: `Eq. (6.5)` | `Inactive α_i* = 0` | `Active g_i = 0`

54. **`l06_54_complementary_slackness_question`** (`question` · **Question #3**)
    - **Visual Stage**: 2D margin street draws central gold line `w^{*T} x + b^* = 0` and dashed `\pm 1` walls. One deep interior cyan point pulses with `y^{(i)}(w^{*T} x^{(i)} + b^*) > 1 \implies g_i < 0` beneath `\textcolor{gold}{\square} \cdot \textcolor{cyan}{g_i(w^*, b^*)} = 0`. Visuals end at `y ≤ 775`; freezes after speech with `180f / 3.0s` `#FFD43B` arc at `(960, 843)`.
    - **On-Screen Labels (EN only, 1–3 words)**: `Interior g_i < 0` | `α_i* · g_i = 0` | `Pause & Think`

55. **`l06_55_only_boundary_points_survive`** (`reveal`)
    - **Visual Stage**: A glowing `0` snaps into the gold box (`\alpha_i^* = 0`). The reverse arrow then ignites: `\textcolor{gold}{\alpha_i^* > 0} \implies g_i(w^*, b^*) = 0 \implies y^{(i)}(w^{*T} x^{(i)} + b^*) = 1`, sweeping a gold laser along both `\pm 1` dashed margin walls to illuminate only boundary points.
    - **On-Screen Labels (EN only, 1–3 words)**: `Interior → α_i* = 0` | `α_i* > 0 ⇒ Margin = 1` | `On the Wall`

56. **`l06_56_support_vectors_revealed`** (`reveal` · **3D Support Vector Stage**)
    - **Visual Stage**: `cinema3d.ts` orbits the 3D margin street as dozens of interior points dim to `0.15` and drift away — leaving the optimal gold hyperplane completely unmoved! Three glowing boundary points (two positive, one negative, matching `main_notes.pdf` p. 70) radiate golden rings and support struts holding the plane in place.
    - **On-Screen Labels (EN only, 1–3 words)**: `Support Vectors` | `Sparse α_i* > 0` | `Plane Unchanged`

57. **`l06_57_preview_w_as_linear_combination`** (`reveal`)
    - **Visual Stage**: Top writes Eq. (6.9) `\mathcal{L}(w,b,\alpha) = \frac{1}{2}\|w\|^2 - \sum_{i=1}^m \alpha_i\left[y^{(i)}(w^T x^{(i)}+b)-1\right]`, branching via gold ribbons into Eq. (6.10) `\textcolor{gold}{w^* = \sum_{i=1}^m \alpha_i^* y^{(i)} x^{(i)}}` and Eq. (6.11) `\sum_{i=1}^m \alpha_i^* y^{(i)} = 0`. Right vector diagram sums just the three support vectors to build `w^*`.
    - **On-Screen Labels (EN only, 1–3 words)**: `∇_w L = 0` | `Eq. (6.10)` | `SV Combination`

58. **`l06_58_inner_product_gateway_to_kernels`** (`prose`)
    - **Visual Stage**: Centered `g.tex` writes Eq. (6.15) `w^{*T} x + b^* = \sum_{i \in \text{SV}} \alpha_i^* y^{(i)} \textcolor{purple}{\langle x^{(i)}, x \rangle} + b^*`. A fresh white test point glides in and shoots three purple inner-product rays exclusively to the three glowing support vectors.
    - **On-Screen Labels (EN only, 1–3 words)**: `Inner Product ⟨x^(i), x⟩` | `Only Support Vectors` | `Gateway to Kernels`

59. **`l06_59_lecture_six_grand_synthesis`** (`prose`)
    - **Visual Stage**: Minimalist dark star-map constellation with two parallel glowing threads (no boxes, no bottom banner): left thread links `Laplace +1/|V| → Multinomial Counts → Quick Baseline`; right thread links `y ∈ {−1,+1} → Geometric γ → Convex QP → 3D Saddle → Support Vectors`.
    - **On-Screen Labels (EN only, 1–3 words)**: `Generative Finale` | `Max-Margin Geometry` | `Duality & Sparsity`

60. **`l06_60_bridge_to_kernels_and_soft_margin`** (`prose`)
    - **Visual Stage**: The 3D support-vector street gently recedes as `\langle x^{(i)}, x \rangle` transforms into glowing purple `K(x^{(i)}, x)`, lifting the data cloud softly into curved space with one soft-margin point glowing warmly before fading smoothly into pure velvet black.
    - **On-Screen Labels (EN only, 1–3 words)**: `Kernels K(x, z)` | `Soft Margin` | `SMO Solver`
