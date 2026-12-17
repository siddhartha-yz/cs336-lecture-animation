# Storyboard · MIT 6.041 / RES.6-012 Lecture 9: Multiple Continuous Random Variables


---

> Grounded 100% in Prof. John Tsitsiklis's MIT OCW Lecture 9 (`CadZXGNauY0`, 50:48) & Bertsekas & Tsitsiklis §§3.4–3.5.


---

> True 3B1B v4 Gold Standard: pure-English geometric canvas, adaptive 2x serif typography, zero `g.rect()` box-slop, 3D `cinema3d` stages (`s03`, `s04`, `s09`, `s29–s31`, `s37`), 3 archival 300gsm cotton-paper plates (`s08`, `s24`, `s44`), 3 interactive 3.0s question holds (`s15`, `s36`, `s46`), frame-locked `onAt()` synced to local `faster-whisper` word-clock.


---

# Storyboard (Acts 1–2) · MIT 6.041 Lecture 9 — Multiple Continuous Random Variables
> Primary Source: Prof. John Tsitsiklis, MIT 6.041 / RES.6-012 Lecture 9 (`00:00–26:55`, Video ID `CadZXGNauY0`) & Bertsekas–Tsitsiklis Ch. 3 §3.4.
> Visual Standard: **True 3B1B v4 Gold** · Pure English Canvas (`on_screen_terms: "en"`, 0 Chinese chars) · Zero `g.rect()` Box-Slop (`studio/core/visuals.ts` living geometry + `studio/core/cinema3d.ts` 3D mathematical stages) · Locked 2D Camera (`breatheCam` `ampScale=0, ampY=0`, 60-frame static shimmer = 0) · Bottom Subtitle Clear Zone (`y = 890..1080` spotless) · Frame-Locked Word Beats (`onAt(b, wordFrame, dur)` from `word-timings.json`, zero `b.t`).
> Highlight Anchors (Batch 1): 3D `cinema3d` stages in **`s03`**, **`s04`**, **`s09`** (plus 3D prism/tabletop continuity in `s05`, `s07`, `s14`) · **300gsm Archival Cotton-Paper Plate #1 (§3.4)** in **`s08`** · **Question Hold #1 (`holdFrames: 180`, 3.0s `#FFD43B` arc at `(960, 843)`)** in **`s15`**.

---

## Act 1 — Entering Two Dimensions: Joint PDFs, Volume & Marginalization (`s01–s08`, L09 `01:00–17:10`, §3.4)

- **`s01_l09_opening_roadmap`** (`body` · *From One Variable to Many* · `01:00–03:45`):
  - **Living Metaphor**: Discrete Chapter 2 PMF stems on the left (`#58C4DD`) dissolve along curved `g.bezier` golden streamlines into a flowing continuous 1D wave, which then unfolds cleanly into a luminous 2D wireframe surface over an $(x,y)$ plane.
  - **Dictionary Bridge**: Calligraphic single-`g.tex` correspondences (`\sum \to \int`, `p \to f`) appear above the transformation stream — zero container boxes or pills.
  - **Three Floating Pillars**: Three delicate geometric glyphs emerge without cards: (1) a hovering 3D bivariate density hill labeled `f_{X,Y}`, (2) a glowing vertical conditional slice labeled `f_{X|Y}`, and (3) a renormalized trimmed density curve over an event interval labeled `f_{X|A}`.

- **`s02_single_rv_recap`** (`body` · *Single-Variable Density Recap* · `03:45–07:20`):
  - **Living Metaphor**: Clean 1D density curve $f_X(x)$ in cyan (`#58C4DD`) over a dark locked axis; shaded luminous curtain fills over $[a,b]$ as `g.tex` writes `P(a \le X \le b) = \int_a^b f_X(x)\,dx`.
  - **Axioms & Collapse**: Non-negativity tick flashes above the axis (`f_X(x) \ge 0`), full-line teal wash checks total area $= 1$, then endpoints $a$ and $b$ pinch smoothly together into a razor-thin vertical beam at $x=a$ (`P(X=a)=0`).
  - **$\delta$-Strip & Expected Value**: `drawBrace` annotates a magnified narrow slice $[x, x+\delta]$ (width $\delta$, local height $f_X(x) \implies f_X(x)\,\delta$, units `prob / length`); finally glowing vertical stalks weight $g(x)$ by $f_X(x)\,dx$ into `\mathbb{E}[g(X)] = \int_{-\infty}^{\infty} g(x)f_X(x)\,dx`.

- **`s03_joint_pdf_3d_surface`** (`body` · *Jointly Continuous RVs and 3D Volume* · `07:20–09:05` · **`cinema3d` Stage #1**):
  - **3D Stage**: `makeCam3D` + `drawGrid3D` + `drawAxes3D` + `drawSurface3D` smoothly unfold the 1D $x$-axis into the full $(x,y)$ floor plane as a translucent cyan-to-gold bivariate surface $z = f_{X,Y}(x,y)$ rises gently above the plane (slow deterministic orbit sweep during intro, locking still when equations settle).
  - **Event Volume Extrusion**: An organic closed event region $S$ illuminates in warm gold (`#FFD43B`) on the $(x,y)$ floor; luminous vertical boundary curtains extrude upward from $\partial S$ to meet the surface, filling the trapped 3D volume directly above $S$.
  - **Formula**: Single crisp `g.tex` equation in the upper-right negative space: `P((X,Y) \in S) = \iint_S f_{X,Y}(x,y)\,dx\,dy`. Zero rectangular boxes.

- **`s04_joint_axioms_and_mass`** (`body` · *One Pound of Mass Across the Plane* · `08:40–10:35` · **`cinema3d` Stage #2**):
  - **3D Mass-Conserving Morph**: Opens with the Lecture 1 benchmark — a crisp flat cyan tabletop $f_{X,Y}(x,y) = 1$ over the unit square $[0,1]^2$ (base $1 \times 1$, height $1$, volume $= 1$).
  - **1-Pound Mass Landscape**: Preserving exact total volume $= 1$, the flat tabletop melts organically via `drawSurface3D` into a sculpted bimodal 3D mountain range: glowing golden peaks mark high-likelihood $(x,y)$ neighborhoods (`likely`), deep teal basins mark unlikely pairs (`rare`).
  - **Axiom Checks**: Floor plane highlights as a strict zero-elevation barrier (`f_{X,Y}(x,y) \ge 0`), followed by a sweeping luminous volume wash confirming `\int_{-\infty}^{\infty}\!\int_{-\infty}^{\infty} f_{X,Y}(x,y)\,dx\,dy = 1`.

- **`s05_delta_square_area_rate`** (`body` · *Probability per Unit Area* · `10:35–12:25`):
  - **Microscopic Prism Column**: On the `cinema3d` joint surface, a glowing target point $(x,y)$ illuminates on the floor as intervals $[x, x+\delta]$ and $[y, y+\delta]$ cross to form a miniature $\delta \times \delta$ gold floor square.
  - **Zoomed Callout Prism**: Smooth focal transition enlarges the slender square prism rising from the $\delta \times \delta$ patch up to the nearly flat roof patch at height $f_{X,Y}(x,y)$; `drawBrace` marks both base edges (`\delta`, `\delta`, base area `\delta^2`) and vertical roof height (`f_{X,Y}(x,y)`).
  - **Units Reveal**: `phaseSwap` transitions `P \approx f_{X,Y}(x,y)\,\delta^2` into the clean unit ratio `f_{X,Y}(x,y) \approx P / \delta^2` with sparse label `prob / area`.

- **`s06_2d_expected_value_rule`** (`body` · *Two-Dimensional Expected Value Rule* · `12:25–13:15`):
  - **Living Bridge (Discrete $\to$ Continuous)**: Left half sketches a faint discrete 2D lattice of vertical stems weighted by $g(x,y)p_{X,Y}(x,y)$ (`\sum_x \sum_y`); glowing `g.bezier` flow lines refine the grid into infinitesimal plane patches $dx\,dy$ shaded by density intensity $f_{X,Y}(x,y)$ and topped by vertical value needles $g(x,y)$.
  - **Direct Path vs Detour**: A subtle faded arc hinting at "derive $f_{g(X,Y)}$ first" dissolves gracefully via `drawCalloutArc`, spotlighting the direct route straight from $f_{X,Y}(x,y)$ to the centered `g.tex` law `\mathbb{E}[g(X,Y)] = \int_{-\infty}^{\infty}\!\int_{-\infty}^{\infty} g(x,y)f_{X,Y}(x,y)\,dx\,dy`.

- **`s07_marginal_pdf_thin_strip`** (`body` · *Integrating Out Y via a Thin Strip* · `13:15–17:10`):
  - **Exact Tsitsiklis Thin-Strip Geometry**: Top-left shows the $(x,y)$ plane under $f_{X,Y}$ sliced by a glowing infinite vertical ribbon $[x, x+\delta] \times (-\infty, \infty)$ (width annotated by `drawBrace` as $\delta$); a luminous horizontal cursor sweeps $y$ from $-\infty$ to $+\infty$ summing the slice ribbon wall into a single glowing point on the 1D marginal curve $f_X(x)$ plotted directly underneath along the aligned $x$-axis.
  - **Live Algebraic Cancellation**: Right stage builds the exact two-way equality step-by-step via `phaseSwap` (zero overlap):
    1. `f_X(x)\,\delta \approx \int_{-\infty}^{\infty}\!\int_x^{x+\delta} f_{X,Y}(t,y)\,dt\,dy`
    2. `f_X(x)\,\delta \approx \delta \int_{-\infty}^{\infty} f_{X,Y}(x,y)\,dy`
    3. Clean coral diagonal cancellation ticks strike both $\delta$ factors, locking `f_X(x) = \int_{-\infty}^{\infty} f_{X,Y}(x,y)\,dy` alongside its symmetric twin `f_Y(y) = \int_{-\infty}^{\infty} f_{X,Y}(x,y)\,dx`.

- **`s08_joint_marginal_plate`** (`body` · *Archival Plate: Joint and Marginal Laws* · **300gsm Archival Cotton-Paper Plate #1, §3.4**):
  - **Full-Frame Archival Specimen**: `g.paper(...)` warm 300gsm cotton paper fills the stage (`x \in [96, 1824]`, `y \in [64, 856]`, leaving bottom subtitle zone completely clear), structured solely with hairline `g.booktabsRule(...)` rules and `PAPER_INK` calligraphy (`#1E1B17`, `#165E83`, `#B03A2E`, `#1F6E56`, `#B3571E`) — **0 Chinese chars, 0 boxes**.
  - **Four-Row Rosetta Layout**: Left column (`Continuous · §3.4`) presents (1) Joint Axioms ($f_{X,Y}\ge 0$, $\iint f_{X,Y}=1$), (2) Event Volume & Area Rate ($P((X,Y)\in S)=\iint_S f_{X,Y}\,dx\,dy$, $\approx f_{X,Y}\delta^2$), (3) Marginals ($f_X(x)=\int f_{X,Y}\,dy$, $f_Y(y)=\int f_{X,Y}\,dx$), and (4) 2D Expected Value Rule ($\mathbb{E}[g(X,Y)]=\iint g\,f_{X,Y}\,dx\,dy$), accented with two delicate `g.inkBezier` + `g.watercolor` marginalia sketches (a 3D hill over $S$ and a vertical strip projection). Right column (`Discrete Twin · Ch. 2`) aligns the exact double-sum / PMF twins across clean hairlines.

---

## Act 2 — Independence & Setting Up Buffon's Needle (`s09–s16`, L09 `17:10–26:55`, §3.4)

- **`s09_continuous_independence`** (`body` · *Factoring the Joint Density* · `17:10–18:10` · **`cinema3d` Stage #3**):
  - **Separable Product Surface**: `makeCam3D` + `drawAxes3D` + `drawCurve3D` draws a cyan marginal profile $f_X(x)$ along the front edge and a golden marginal profile $f_Y(y)$ along the left edge; sweeping the $f_Y$ profile along $f_X$ constructs the smooth 3D product surface `f_{X,Y}(x,y) = f_X(x) f_Y(y)` via `drawSurface3D`.
  - **Identical-Shape Slices**: Three vertical slice ribbons at $x_1, x_2, x_3$ light up in gold, demonstrating identical normalized $y$-profile shapes merely scaled by $f_X(x_i)$ (contrasted briefly against a ghosted diagonally twisted ridge that fades in coral to show non-independence).
  - **Formula**: Single centered `g.tex` identity `f_{X,Y}(x,y) = f_X(x)\,f_Y(y) \quad \forall x, y`.

- **`s10_product_of_event_probs`** (`body` · *Multiplying Independent Probabilities* · `18:10–19:00`):
  - **Cartesian Patch Split**: Left stage plots the $(x,y)$ plane with horizontal interval $A \subset \mathbb{R}$ (`#58C4DD`), vertical interval $B \subset \mathbb{R}$ (`#FFD43B`), and their luminous Cartesian product patch $A \times B$ glowing teal (`#2EC492`).
  - **Two-Line Integral Factorization**: Right stage animates `f_X(x)` sliding smoothly leftward out of the inner $y$-integral via a delicate `drawCalloutArc`:
    `P(X\in A, Y\in B) = \int_A \int_B f_X(x)f_Y(y)\,dy\,dx = \left(\int_A f_X(x)\,dx\right)\left(\int_B f_Y(y)\,dy\right) = P(X\in A)\,P(Y\in B)`.
  - As the integrals split, two glowing 1D shaded areas pulse simultaneously along the $x$- and $y$-margin rails.

- **`s11_buffon_needle_intro`** (`body` · *Buffon's Classical Needle Problem* · `19:00–20:35`):
  - **Ruled Plane Tabletop**: Deep charcoal slate (`#000000`) ruled with crisp horizontal ivory parallel lines (`#B0B8C4`) spaced uniformly by distance $d$ (marked by a crisp vertical `drawBrace` labeled `d`).
  - **Random Needle Drops**: A slender luminous golden needle of length $\ell < d$ (annotated by a clean length brace `\ell < d`) rotates and settles onto the plane across several drops: a clean miss glows cool teal (`0 lines`), a clean crossing ignites a bright gold spark at the intersection point (`1 line`), and a vertical orientation test demonstrates visually that $\ell < d$ makes bridging two lines geometrically impossible.

- **`s12_four_step_sample_space`** (`body` · *Four-Step Modeling and Coordinates* · `20:35–22:55`):
  - **Four-Step Minimal Tracker**: Four sparse typographic dots connected by a hairline horizontal spine (`1. Sample Space` lit gold, `2. Model`, `3. Event`, `4. Calculate` dimmed) sit cleanly in upper margin (`y \approx 96`, zero boxes).
  - **Synchronized Twin Stage**:
    - *Left (Physical Plane)*: Two adjacent parallel lines spaced by $d$ with a dashed midline at $d/2$; a landed needle highlights its center dot (`#FFD43B`), drops a vertical cyan `drawBrace` of length $X \in [0, d/2]$ to the nearest line, and draws a crisp golden acute-angle arc $\Theta \in [0, \pi/2]$ against a parallel reference ray through the center.
    - *Right (Coordinate Domain)*: Clean $(\theta, x)$ axes spanning $[0, \pi/2] \times [0, d/2]$; as the needle smoothly glides and rotates on the left, its matching luminous coordinate dot $( \theta, x )$ dances inside the rectangle on the right, tracing out the complete rectangular sample space.

- **`s13_buffon_uniform_model`** (`body` · *Modeling Complete Randomness* · `22:55–24:30`):
  - **Twin Uniform Marginals**: Step tracker highlights `2. Model`. Along the horizontal $\theta$-axis $[0, \pi/2]$, a crisp flat cyan density slab locks to height $f_\Theta(\theta) = 2/\pi$ (`area = 1`); along the vertical $x$-axis $[0, d/2]$, a crisp flat gold density slab locks to height $f_X(x) = 2/d$ (`area = 1`).
  - **Independent Symmetry Motion**: On a small inset needle on the left, independent position slides and free angle rotations sweep cleanly without coupling while `g.tex` locks `X \sim \text{Uniform}[0, d/2]`, `\Theta \sim \text{Uniform}[0, \pi/2]`, and `X \perp \Theta` with sparse italic subtitle label `symmetry assumption`.

- **`s14_buffon_joint_tabletop`** (`body` · *The Flat Joint Density Rectangle* · `24:30–25:15`):
  - **Product Tabletop Elevation**: Using `cinema3d`, the two 1D marginal bars ($2/d$ and $2/\pi$) multiply smoothly to lift a crisp flat translucent cyan plateau over $[0, \pi/2] \times [0, d/2]$ to uniform height `f_{X,\Theta}(x,\theta) = \frac{4}{\pi d}`, while the exterior plane stays cleanly at elevation `0`.
  - **Unit-Volume Verification**: `drawBrace` labels floor dimensions `d/2` and `\pi/2` (`\text{area} = \frac{\pi d}{4}`), and a single `g.tex` cancellation locks `\frac{\pi d}{4} \cdot \frac{4}{\pi d} = 1` before the camera smoothly tilts toward top-down 2D view in preparation for Step 3.

- **`s15_buffon_crossing_question`** (`question` · *Question: When Does the Needle Cross?* · `25:15–26:20` · **Question Hold #1, `holdFrames: 180`**):
  - **Zoomed Right-Triangle Geometry (Upper Two-Thirds `y \in [120, 690]`)**: High-clarity close-up of the upper half of the needle (glowing gold hypotenuse of length $\ell/2$ from center dot to tip) approaching the nearest horizontal parallel line above.
  - **Trigonometric Comparison**: Dashed horizontal reference line through the center defines acute angle $\Theta$; dropping a luminous gold vertical leg from tip to horizontal line reveals `drawBrace` length `\frac{\ell}{2}\sin\Theta`, placed directly beside the vertical cyan `drawBrace` measuring center-to-line distance `X`. Two faint ghosted placements (crossing vs. falling short) appear softly to the left and right.
  - **Candidate Choice & Spotless Countdown Zone**: Directly beneath the diagram (`y \approx 730`, well above `843`), two crisp `g.tex` candidates appear symmetrically: `X \le \frac{\ell}{2}\sin\Theta` vs. `X \ge \frac{\ell}{2}\sin\Theta`. **The countdown region around `(960, 843)` and the entire bottom band `y = 780..1080` remain 100% spotless** for the 3.0s `#FFD43B` contemplation arc (`holdFrames: 180`), which begins rotating ONLY after spoken audio finishes.

- **`s16_buffon_sine_region`** (`body` · *Carving the Crossing Region in (x, theta) Space* · `26:20–26:55`):
  - **Resolution Reveal**: The winning inequality `X \le \frac{\ell}{2}\sin\Theta` illuminates brightly in gold (`#FFD43B`) while the miss case `X > \frac{\ell}{2}\sin\Theta` dims gently in cool slate; on the needle diagram, the tip pierces the parallel line as the vertical half-reach overtakes $X$.
  - **Carving the Quarter-Sine Arch**: Smooth morph transports the stage onto the full 2D sample rectangle $[0, \pi/2] \times [0, d/2]$ ($\theta$ horizontal, $x$ vertical). A glowing golden pen traces the boundary arch `x = \frac{\ell}{2}\sin\theta` smoothly from `(0, 0)` up to `(\pi/2, \ell/2)`.
  - **Strict Clearance Check**: A vertical teal `drawBrace` between the arch peak `\ell/2` and the rectangle ceiling `d/2` proves `\ell < d \implies \ell/2 < d/2` (zero clipping at the top edge). Finally, warm translucent gold fills the entire region beneath the sine curve (`S: crossing event`), holding cleanly poised for Act 3's double integration of `\frac{4}{\pi d}`.

---

# Storyboard Notes · MIT 6.041 Lecture 9 — Acts 3–4 (`s17`–`s32`)
> Primary Source: Prof. John Tsitsiklis, MIT 6.041 / RES.6-012 Lecture 9 (`26:55–40:30` & `03:00–03:45`, `CadZXGNauY0`) & Bertsekas–Tsitsiklis Ch. 3 §§3.4–3.5.
> Visual Standard: **True 3B1B v4 Gold** · Pure English Canvas (`on_screen_terms: "en"`, zero CJK on screen) · **ZERO `g.rect()` box-slop / `g.glass()` / PPT headers / bottom banners** · Locked 2D Camera (`breatheCam` `ampScale=0, ampY=0`, 0 idle jitter) · Exact word-timing cue anchors (zero `b.t` triggers) · Safe margin `x ∈ [48, 1872]`, spotless bottom subtitle zone `y = 890..1080` · 16+1 `PALETTE.*` & `PAPER_INK.*` constants only.

---

## Act 3 — Evaluating Buffon's Integral, Classroom Paper Clips & Monte Carlo (`s17–s24`, L09 `26:55–31:45`)

- **`s17_buffon_double_integral`** (`body` · `26:55–27:30`):
  - **Visual Apparatus**: Coordinate stage in $(\theta, x)$ space on the left half (`x_canvas ∈ [110, 920]`, `y_canvas ∈ [140, 810]`) showing the clean axis frame $[0, \pi/2] \times [0, d/2]$ (drawn with crisp coordinate axes & thin dashed boundary lines, zero opaque `g.rect()` card containers). Smooth cyan sine arch $x = \frac{\ell}{2}\sin\theta$ rises from $(0, 0)$ to $(\pi/2, \ell/2 < d/2)$ with soft translucent teal fill underneath; subtle overhead constant-height elevation indicator marks the flat joint density height $\frac{4}{\pi d}$.
  - **Choreography**: A glowing vertical golden integration needle sweeps continuously from $\theta = 0$ to $\theta = \pi/2$; at a paused sample angle $\theta$, a glowing vertical segment grows from $x = 0$ to $x = \frac{\ell}{2}\sin\theta$ accented by `drawBrace` showing upper limit $\frac{\ell}{2}\sin\theta$. On the right (`x_canvas ∈ [1020, 1820]`), a single unified `g.tex` formula assembles synchronously with narration:
    $$P(\text{hit}) = \int_0^{\pi/2}\!\!\int_0^{\frac{\ell}{2}\sin\theta} \frac{4}{\pi d}\,dx\,d\theta$$
    with `\textcolor` highlighting the inner $x$-limits in gold and outer $\theta$-limits in cyan as each is spoken.

- **`s18_buffon_gem_2l_over_pid`** (`body` · `27:30–28:15`):
  - **Visual Apparatus**: Split geometric-algebraic derivation stage (no divider boxes). Left side holds the $(\theta, x)$ sine arch collapsing into a 1D ribbon of vertical chords whose heights equal $\frac{\ell}{2}\sin\theta$, then sweeping area under $\sin\theta$ on $[0, \pi/2]$ to reveal unit area $1$.
  - **Choreography**: Right side advances cleanly via `phaseSwap` (strict opacity mutual exclusion, never overlapping formulas) through three single-call `g.tex` lines:
    1. Inner collapse: $\frac{4}{\pi d}\int_0^{\pi/2}\left(\frac{\ell}{2}\sin\theta\right)d\theta$ (with luminous cancellation slashes on $4/2 \to 2$).
    2. Outer antiderivative: $\frac{2\ell}{\pi d}\big[-\cos\theta\big]_0^{\pi/2} = \frac{2\ell}{\pi d}\big(0 - (-1)\big)$.
    3. Hero reveal centered with gentle radial glow halo (zero enclosing rectangle): $P(\text{hit}) = \frac{2\ell}{\pi d}$.

- **`s19_measuring_pi_civil_war`** (`body` · `28:15–29:15`):
  - **Visual Apparatus**: Algebraic inversion theater transitioning into an overhead physical ruled-paper tabletop (warm subtle parchment-tinted parallel hairlines spaced by $d$ rendered purely as hairline strokes on `#000000`, zero boxes).
  - **Choreography**: Top-center `g.tex` smoothly pivots via `phaseSwap` from $p = \frac{2\ell}{\pi d}$ to $\pi = \frac{2\ell}{p\,d}$, accenting the ruler-measured pair $(\ell, d)$ with crisp `drawBrace` calipers on a specimen needle and line gap. Beneath, animated needles rain down onto the parallel lines — crossing needles flash warm gold `#FFD43B` while non-crossing needles glow cool cyan `#58C4DD` — feeding a minimalist typographic live fraction readout $\hat{p} \to \hat{\pi}$ (short 1–3 word labels only; archival Civil War hospital motif conveyed via subtle antique brass-nib needle styling and clean ruled ink lines, zero clutter).

- **`s20_tsitsiklis_paper_clips`** (`body` · `29:15–30:30`):
  - **Visual Apparatus**: Overhead-projector parallel-line grid scaled cleanly to $d = 2\ell$ (`6.2 cm` spacing, `3.1 cm` paper clips drawn as authentic double-loop wireframe bezier paths via `g.bezier`, zero rectangles!).
  - **Choreography**: Upper equation simplifies cleanly via `phaseSwap`: $d = 2\ell \implies p = \frac{2\ell}{\pi(2\ell)} = \frac{1}{\pi}$. Eight distinct metallic wireframe paper clips drop sequentially with deterministic physics onto the ruled lines: exactly **4** cross a line (lighting bright gold with crisp contact rings at each intersection) and **4** fall cleanly between lines (cool slate/cyan). Side tally marks count smoothly to $4 / 8 = 1/2$, inverting cleanly into $\hat{\pi} = 2$ with a playful dashed reference ghost at $\pi \approx 3.14159$.

- **`s21_lln_buffon_convergence`** (`body` · `30:05–30:35`):
  - **Visual Apparatus**: Dual synchronized visual stage: left shows a dense, glittering scatter of dropped needles over parallel lines scaling rapidly from $N = 8 \to 100 \to 1{,}000 \to 10{,}000$; right shows a logarithmic-axis convergence trajectory (`log10(N)` horizontal, $\hat{\pi}_N$ vertical) with a luminous horizontal asymptote beam locked at $\pi = 3.14159$.
  - **Choreography**: At $N = 8$, discrete stair-step markers highlight why coarse $1/8$ jumps pin $\hat{\pi}$ to $\{4.0, 2.67, 2.0\}$ (`2, 3, 4` hits). As the needle count accelerates across milestones $N = 100$, $1{,}000$, and $10{,}000$, the cyan convergence curve damps smoothly into a razor-thin golden ribbon locking tightly onto $\pi = 3.14159$, accompanied by shrinking confidence-envelope filaments.

- **`s22_curse_of_100_dimensions`** (`body` · `30:35–31:15`):
  - **Visual Apparatus**: Exponential dimension escalation built purely with geometric meshes (including `cinema3d` `drawGrid3D` / `drawHypercubeR3`-style perspective lattice, zero box cards):
    - 1D line subdivided into $10^1 = 10$ glowing ticks;
    - 2D plane lattice of $10^2 = 100$ nodes;
    - 3D `cinema3d` rotating cubic lattice of $10^3 = 1{,}000$ glowing vertices;
    - Bursting radial constellation of nested hypercube projections shooting outward as dimension counter climbs toward $d = 100$ with crisp `g.tex` milestone readout $10^{100}$ eclipsing a faint cosmic-scale tick ($\sim 10^{80}$ observable atoms).
  - **Choreography**: Smooth camera dolly-out / exponential lattice freeze turning coral `#F25C3B` to dramatize total deterministic grid collapse.

- **`s23_monte_carlo_integration`** (`body` · `31:15–31:45`):
  - **Visual Apparatus**: Living contrast stage: the frozen coral grid dissolves into darkness while a luminous random-sample constellation fires independent cyan and gold particles straight through an undulating multi-dimensional contour region (projected via `cinema3d` translucent domain cloud).
  - **Choreography**: Curved glowing streamlines (`g.bezier` / `g.zoomRibbon`) link the abstract high-dimensional integral $\int \cdots \int f(\mathbf{x})\,d\mathbf{x}$ directly to $\mathbb{P}(\text{Event})$ / $\mathbb{E}[g(\mathbf{X})]$ and then to a live empirical running-average gauge $\frac{1}{N}\sum \mathbf{1}_i$ converging steadily without ever building a lattice. Pure English typographic labels (`Monte Carlo`, `Independent Samples`, `Empirical Mean`).

- **`s24_buffon_montecarlo_plate`** (`body` · **300gsm Archival Cotton-Paper Plate #2, §3.4**):
  - **Visual Apparatus**: Full-stage museum-grade 300gsm warm archival cotton paper via `g.paper(box, a, seed)` (spaced $> 14$ min after Plate #1 in Act 1), styled exclusively with `PAPER_INK.*` constants (`carbon`, `sepia`, `faintRule`, `prussian`, `vermilion`, `ochre`, `emerald`), `g.watercolor(...)` edge-bloom washes, `g.inkLine(...)`, `g.inkBezier(...)`, `g.booktabsRule(...)`, and `g.tex(..., {ink: 'fountain'})`. **ZERO CJK characters on the paper plate.**
  - **Layout**: Clean two-column academic monograph plate separated by a vertical hairline `g.inkLine` and crisp `g.booktabsRule` rules:
    - **Left column (`§3.4 · Buffon's Needle`)**: Hand-inked thumbnail of parallel lines + sine arch with prussian watercolor wash beneath $x \le \frac{\ell}{2}\sin\theta$, paired with numbered 4-step ink ledger: (1) $(X,\Theta) \in [0,d/2]\times[0,\pi/2]$; (2) $f_{X,\Theta}=\frac{4}{\pi d}$; (3) $X \le \frac{\ell}{2}\sin\Theta$; (4) $P(\text{hit}) = \frac{2\ell}{\pi d}$ ($d=2\ell \implies \frac{1}{\pi}$).
    - **Right column (`Monte Carlo Integration`)**: Hand-inked scatter-in-contour sketch with ochre watercolor wash + fountain-ink equivalence $\int_{\mathbb{R}^n} \leftrightarrow \mathbb{P}/\mathbb{E} \approx \text{random sample average}$, closing smoothly as the paper fades to welcome Act 4.

---

## Act 4 — Continuous Conditioning & Renormalizing 3D Slices (`s25–s32`, L09 `31:45–40:30` & `03:00–03:45`)

- **`s25_zero_prob_conditioning`** (`body` · `31:45–33:15`):
  - **Visual Apparatus**: Two-tier conceptual geometry stage (zero `g.rect()` cards): left shows a smooth 1D density curve $f_X(x)$ with a glowing $\delta$-strip $[x, x+\delta]$ braced via `drawBrace`; right displays the classical quotient $P(A \mid B) = \frac{P(A \cap B)}{P(B)}$ transitioning directly into the continuous attempt $P(x \le X \le x+\delta \mid Y = y)$.
  - **Choreography**: Pinching the $Y$-interval around $y$ collapses its shaded area smoothly to a zero-width hairline; the denominator turns coral `#E84C5C` as both numerator and denominator flash `0 / 0` with a subtle coral strike-ring, spotlighting the `\approx` symbol in bright gold `#FFD43B` to motivate a rigorous limiting definition.

- **`s26_infinitesimal_band_limit`** (`body` · `33:15–34:30`):
  - **Visual Apparatus**: Clean $(x, y)$ contour plane on the left (`x_canvas ∈ [110, 940]`) displaying soft concentric topographic rings of a joint density $f_{X,Y}(x, y)$ (no opaque box borders).
  - **Choreography**: A horizontal glowing teal band $[y, y+\delta_2]$ sweeps across the plane around $y = 1.3$ with vertical `drawBrace` marking thickness $\delta_2$; then a vertical strip $[x, x+\delta_1]$ intersects it, lighting up the tiny golden rectangular patch $[x, x+\delta_1]\times[y, y+\delta_2]$ (accented with a smooth circular magnifying lens inset showing sides $\delta_1, \delta_2$). On the right, a single unified `g.tex` ratio builds progressively:
    $$P(x \le X \le x+\delta_1 \mid y \le Y \le y+\delta_2) \approx \frac{f_{X,Y}(x,y)\,\delta_1\delta_2}{f_Y(y)\,\delta_2}$$
    with matching cyan/gold color coding tying patch area to numerator and full horizontal band to denominator.

- **`s27_conditional_pdf_formula`** (`body` · `34:30–35:30`):
  - **Visual Apparatus**: Clean typographic algebraic derivation theater centered across the open black canvas (55–65% negative space).
  - **Choreography**: Starts from $f_{X|Y}(x|y)\,\delta_1 \approx \frac{f_{X,Y}(x,y)\,\delta_1\delta_2}{f_Y(y)\,\delta_2}$; smooth animated diagonal cancellation strokes extinguish $\delta_2 / \delta_2$ first (gold), then $\delta_1$ on both sides (cyan). Through clean `phaseSwap`, the final definition emerges prominently at center:
    $$f_{X|Y}(x|y) = \frac{f_{X,Y}(x,y)}{f_Y(y)} \qquad \big(f_Y(y) > 0\big)$$
    Beneath, an elegant calligraphic dictionary bridge (`g.bezier` curved arrow, zero boxes) links discrete $p_{X|Y}(x|y) = \frac{p_{X,Y}(x,y)}{p_Y(y)}$ to continuous $f_{X|Y}(x|y) = \frac{f_{X,Y}(x,y)}{f_Y(y)}$ highlighting `p -> f`.

- **`s28_independence_via_conditioning`** (`body` · `36:15–37:05`):
  - **Visual Apparatus**: Twin-zone mathematical verification stage: top-center runs the crisp two-step `g.tex` proof; lower stage visualizes a separable product density (every horizontal slice of $f_{X,Y}(x,y) = f_X(x)f_Y(y)$ is a vertical rescaling of the exact same shape $f_X(x)$).
  - **Choreography**: Top formula transitions cleanly via `phaseSwap`:
    $$f_{X|Y}(x|y) = \frac{f_X(x)\,f_Y(y)}{f_Y(y)} \;\longrightarrow\; f_{X|Y}(x|y) = f_X(x)$$
    with luminous cancellation slashes clearing $f_Y(y)$ top and bottom. Simultaneously below, a scanning cursor sweeps through multiple $y$-values while the resulting conditional $X$-curve stays rigidly locked onto the exact unconditional curve $f_X(x)$ without shifting or warping by a single pixel.

- **`s29_3d_slicing_theater`** (`body` · **3D `cinema3d` Slicing Stage #1**, `37:05–38:15`):
  - **Visual Apparatus**: Full **`studio/core/cinema3d.ts`** 3D stage (`makeCam3D`, `drawGrid3D`, `drawAxes3D`, `drawSurface3D`, `drawCurve3D`) rendering a rich asymmetric correlated 2D Gaussian-mixture / tilted ridge joint density surface $z = f_{X,Y}(x,y)$ hovering smoothly above the $(x, y)$ grid in luminous cyan-teal shaded facets.
  - **Choreography**: Camera holds a poised, cinematic three-quarter elevation (smooth deterministic orbital pan during transition, zero sinusoidal jitter). A translucent golden vertical knife plane descends along $X = x_0$, intersecting the 3D surface along a radiant gold 3D curve (`drawCurve3D`) $y \mapsto f_{X,Y}(x_0, y)$. The half of the surface in front of the knife gently reduces opacity so the viewer stares directly at the crisp vertical cross-section silhouette, with glowing height pins marking peaks (likely $y$) vs. valleys (unlikely $y$).

- **`s30_slice_area_is_marginal`** (`body` · **3D `cinema3d` Slicing Stage #2**, `38:00–39:25`):
  - **Visual Apparatus**: Seamless continuation of the **`cinema3d.ts`** 3D joint surface (`drawSurface3D` + `drawCurve3D`) on the left two-thirds of the canvas, paired on the right (`x_canvas ∈ [1260, 1840]`) with an unnormalized 2D cross-section inspector and live area meter (clean axis curves + typographic readout, zero boxes).
  - **Choreography**: The vertical slicing plane glides smoothly along the $x$-axis while shaded translucent ribbon area beneath the cut fills in gold, simultaneously plotting its enclosed integral $\int_{-\infty}^\infty f_{X,Y}(x,y)\,dy = f_X(x)$ as a glowing emerald marginal profile along the front $x$-axis wall! At a central $x$, the slice is tall with substantial area (e.g. $f_X(x) \approx 0.42 \ne 1$); sliding far into the tail reveals a tiny flat ripple ($f_X(x) \approx 0.03 \ll 1$), visually proving raw slices violate unit area.

- **`s31_renormalizing_every_slice`** (`body` · **3D `cinema3d` Slicing Stage #3**, `39:25–40:30`):
  - **Visual Apparatus**: Signature **`cinema3d.ts`** hero transformation (`drawSurfaces3D` + parallel array of 3D slices via `drawCurve3D`) reproducing Tsitsiklis's "picture worth as much as anything in this chapter."
  - **Choreography**: Starts with 7–9 parallel raw vertical slices carved across the 3D joint surface (tall in center, nearly flat whispers in the far tails). Synchronized with `"divide each raw slice by its own area, the constant f sub X of x"`, every slice smoothly scales vertically by $1 / f_X(x)$ along its own fixed-$x$ plane: central slices adjust moderately, while the nearly invisible distant-tail slice surges dramatically upward into a tall, razor-sharp golden spire whose enclosed area locks strictly to `Area = 1`! Each slice displays its glowing unit-area tint as the unified `g.tex` hero formula $f_{Y|X}(y|x) = \frac{f_{X,Y}(x,y)}{f_X(x)}$ settles serenely above the horizon.

- **`s32_conditional_pdf_given_event`** (`body` · `03:00–03:45` & §3.5):
  - **Visual Apparatus**: Crisp 2D density stage returning smoothly from 3D to a single continuous real line $x$ carrying an asymmetric smooth density $f_X(x)$ (total area $1$).
  - **Choreography**: An event interval (or two-interval subset) $A$ illuminates along the horizontal axis with crisp `drawBrace` marking $A$ and shaded emerald region $P(A) > 0$. Immediately, the outside tails ($x \notin A$) dissolve smoothly down to $0$ (turning faint slate then flat along the axis), leaving only the truncated piece over $A$ whose surviving area is $P(A) < 1$. Then a clean vertical inflation arrow lifts the surviving silhouette by factor $1 / P(A)$ until its area clicks back to exact `1`, locking the final Act 4 formula via single-call `g.tex`:
    $$f_{X|A}(x) = \begin{cases} \dfrac{f_X(x)}{P(A)}, & x \in A \\[6pt] 0, & x \notin A \end{cases}$$
    setting up a seamless thematic bridge into Act 5's Broken Stick problem.

---

# Storyboard Batch 3 · MIT 6.041 Lecture 9 — Acts 5 & 6 (`s33`–`s48`)
> **Primary Source**: Prof. John Tsitsiklis, MIT 6.041 / RES.6-012 Lecture 9 (`40:40–50:48`, Video ID `CadZXGNauY0`) & Bertsekas–Tsitsiklis Ch. 3 §3.5.
> **Visual Constitution**: True 3B1B v4 Gold · Pure English Canvas (`[V4-NO-ON-SCREEN-CJK]`) · Zero `g.rect()` Flowchart Box-Slop (`[V4-NO-BOX-SLOP]` — use living geometric sticks, shaded density curves, 2D coordinate triangles, `cinema3d.ts` surfaces, `drawBrace`, `drawCalloutArc`, glowing fulcrums, and `g.paper` + `PAPER_INK`) · Zero Camera Shimmer (`ampScale = 0, ampY = 0`) · Spotless Subtitle Corridor (`y = 890..1080`) · Frame-Locked Word-Clock Triggers (`onAt(b, exactWordFrame, dur)`).
> **Color Binding Across Acts 5–6**:
> - First break $X$, marginal $f_X(x) = 1/\ell$: `P.cyan` (`#19B5FE`)
> - Second break $Y$, conditional $f_{Y|X}(y \mid x) = 1/x$, marginal $f_Y(y) = \frac{1}{\ell}\ln(\ell/y)$: `P.green` (`#2EC492`)
> - Joint density $f_{X,Y}(x,y) = 1/(\ell x)$ & 3D Sail mesh: `P.violet` (`#B87BFF`) blending to `P.cyan`/`P.gold` elevation crest
> - Expectations, fulcrums, midpoint ridge $y = x/2$, $\mathbb{E}[Y] = \ell/4$, & Question countdown arcs: `P.gold` (`#FFD43B`)
> - Excluded zero-density upper triangle ($x < y$) & nonlinear failure warning ($1/X$, $X^2$): `P.coral` (`#E84C5C`)

---

## Act 5 — The Broken Stick Problem: Building the 3D Sail Joint PDF (`s33`–`s40`, L09 `40:40–46:25`)

- **`s33_broken_stick_first_break`** (`body`, `act: 5`):
  - **Hero Visual**: Upper stage renders a glowing slender tapered physical rod (drawn via `g.line` with luminous wood-gold fiber ticks, zero `g.rect()` boxes) spanning $[0, \ell]$ with curly brace (`drawBrace`) labeled `$\ell$`. A crisp cyan fracture flash snaps the stick at a random glowing point $X$; the discarded right piece $[X, \ell]$ fades into translucent charcoal ghost while the surviving left segment $[0, X]$ glows bright cyan.
  - **Linked Math Stage**: Lower coordinate axis (`x ∈ [0, l]`) raises a translucent cyan shaded slab under a glowing horizontal density line $f_X(x) = 1/\ell$ (`g.poly` fill + top stroke, zero `g.rect()`), with vertical `drawBrace` reading `$1/\ell$` and horizontal `drawBrace` reading `$\ell$`, confirming `$\text{Area} = 1$`; bold dashed zero tails extend outside $[0, \ell]$.
  - **Key Equations**: Single-call `g.tex` `$X \sim \mathrm{Uniform}[0,\ell]$`, `$f_X(x) = \frac{1}{\ell}, \; 0 \le x \le \ell$`.

- **`s34_second_break_conditional`** (`body`, `act: 5`):
  - **Hero Visual**: The surviving cyan segment $[0, x]$ slides gently into spotlight at top while $x$ smoothly animates between a wide stick ($x = 0.85\ell$), a medium stick ($x = 0.50\ell$), and a short stub ($x = 0.18\ell$). An emerald fracture spark snaps $Y$ uniformly along $[0, x]$.
  - **Inverse-Scaling Conditional Theater**: Directly below, an emerald `y`-axis plots the live area-locked conditional density plateau $f_{Y|X}(y \mid x) = 1/x$ over $[0, x]$ (shaded `g.poly` curtain, zero `g.rect()`): as $x$ shrinks toward $0$, the base contracts while the top ridge rockets smoothly upward to $1/x$, with a floating glowing area readout locked at `$\text{Area} = 1$`.
  - **Key Equations**: Single-call `g.tex` `$f_{Y|X}(y \mid x) = \frac{1}{x}, \; 0 \le y \le x$` with `drawCalloutArc` linking the rising height directly to `$\frac{1}{x}$`.

- **`s35_continuous_multiplication`** (`body`, `act: 5`):
  - **Hero Visual**: Zero boxed diagrams — two luminous side-by-side geometric density silhouettes on the upper stage: cyan flat slab $f_X(x) = 1/\ell$ on the left and emerald conditional plateau $f_{Y|X}(y \mid x) = 1/x$ on the right, linked by two sweeping curved Bezier energy ribbons (`drawCalloutArc`) merging into a violet joint-density crest below.
  - **Algebraic Morph (`phaseSwap`)**: Center stage writes Act 4's ratio `$f_{Y|X}(y \mid x) = \frac{f_{X,Y}(x,y)}{f_X(x)}$`, smoothly cross-multiplies (`phaseSwap`) into the Continuous Multiplication Rule `$f_{X,Y}(x,y) = f_X(x)\,f_{Y|X}(y \mid x)$` alongside a faint ghost discrete parallel `$p_{X,Y} = p_X\,p_{Y|X}$` morphing `p -> f`, then substitutes cleanly to `$f_{X,Y}(x,y) = \frac{1}{\ell}\cdot\frac{1}{x} = \frac{1}{\ell x}$`.

- **`s36_stick_domain_question`** (`question`, `act: 5` · **Question Hold #2 · `holdFrames: 180` / 3.0s**):
  - **Hero Visual**: Large, crisp $(x, y)$ coordinate square $[0, \ell] \times [0, \ell]$ centered in the upper-left/center safe stage (`y ∈ [90, 720]`), bisected cleanly by a glowing white dashed diagonal `$y = x$`.
  - **Three Pulsing Candidate Regions (Zero `g.rect()` UI cards)**:
    1. Subtle full-square boundary glow labeled `Full Square` (`[0, \ell]^2`)
    2. Luminous violet shading in the lower triangle labeled `$0 \le y \le x \le \ell$`
    3. Subtle coral-tinted shading in the upper triangle labeled `$0 \le x \le y \le \ell$`
    Right side displays `$f_{X,Y}(x,y) = \frac{1}{\ell x}$` with a gentle pulsing pointer `?` anchored cleanly above `y = 680`.
  - **Countdown Clearance**: Strictly guarantees `(880..1040, 770..885)` and `y = 890..1080` remain 100% spotless `#000000` for the automatically mounted 3.0s `#FFD43B` countdown arc at `(960, 843)`.

- **`s37_3d_sail_surface`** (`body`, `act: 5` · **3D `cinema3d` Sail Stage**):
  - **Resolution Beat**: The upper triangle ($x < y$) stamps out in muted coral with `$0$` and dissolves away, locking all luminous violet mass onto the lower triangle `$0 \le y \le x \le \ell$`.
  - **Hero 3D `cinema3d.ts` Surface**: The 2D $(x, y)$ plane tilts seamlessly into a rich 3D perspective camera (`Cam3D`, locked smooth deterministic orbit with zero idle sinusoidal shimmer). Rising over the triangular base is the full triangulated wireframe + translucent gradient sail surface `$z = \frac{1}{\ell x}$`:
    - Crisp level emerald iso-lines parallel to the $y$-axis show height is constant in $y$ at each fixed $x$.
    - Far edge $x = \ell$ rests low at height `$1/\ell^2$`.
    - Near the bow $x \to 0^+$, the triangular cross-section narrows to a point while the curved sail rockets steeply skyward toward $+\infty$ (smoothly clipped with luminous fading plume at top edge so it never overflows `y < 60`).
    - A glowing translucent vertical curtain glides along $x$, showing `$\text{width } x \times \text{height } \frac{1}{\ell x} = \frac{1}{\ell}$` and verifying `$\mathrm{Volume} = \int_0^\ell \frac{1}{\ell}\,dx = 1$`.

- **`s38_conditional_expectation_def`** (`body`, `act: 5`):
  - **Hero Visual**: Left side shows a vertical emerald slice lifted directly out of the 3D sail at a fixed $X = x$ and laid onto a crisp 2D conditional axis (`y`-axis) where it already has renormalized unit area `$1$`. A golden triangular gravity fulcrum (`g.poly`, zero `g.rect()`) glides beneath the conditional slice, visually introducing the balance point of the conditional universe.
  - **Equation Stage (Right)**: Single-call `g.tex` morphing ordinary expectation `$\mathbb{E}[Y] = \int_{-\infty}^{\infty} y\,f_Y(y)\,dy$` via `phaseSwap` into conditional expectation `$\mathbb{E}[Y \mid X = x] = \int_{-\infty}^{\infty} y\,f_{Y|X}(y \mid x)\,dy$`, with a golden `drawCalloutArc` tying `$f_{Y|X}(y \mid x)$` straight to the emerald slice.

- **`s39_broken_stick_cond_mean`** (`body`, `act: 5`):
  - **Split Dual-Proof Stage (Zero Boxes)**:
    - **Left (Direct Calculus)**: Crisp vertical derivation steps synced to word timings: `$\mathbb{E}[Y \mid X = x] = \int_0^x y \cdot \frac{1}{x}\,dy$` $\to$ `$\frac{1}{x}\left[\frac{y^2}{2}\right]_0^x$` $\to$ `$\frac{x^2}{2x} = \frac{x}{2}$`, with `drawBrace` highlighting the collapsed integration domain `$[0, x]$`.
    - **Right (Geometric Symmetry)**: The flat emerald Uniform$[0, x]$ slab rests symmetrically on a glowing golden fulcrum that drops cleanly at exact midpoint `$x/2$`, with twin equal-length `drawBrace` spans showing `$[0, x/2]$` and `$[x/2, x]$` balancing perfectly.

- **`s40_cond_mean_ridge`** (`body`, `act: 5`):
  - **Hero Visual**: Large luminous lower triangle `$0 \le y \le x \le \ell$` centered on the $(x, y)$ coordinate plane. A scanning cyan vertical chord glides smoothly from $x = 0$ to $x = \ell$, spanning from `$y = 0$` to `$y = x$` along the diagonal wall.
  - **Live Midpoint Trace**: On every frame of the sweep, a glowing golden dot sits dead center at `(x, x/2)` with twin subtle tick marks showing upper half $=$ lower half; behind the gliding dot, a luminous gold line `$y = x/2$` draws out continuously from `(0, 0)` to `(\ell, \ell/2)`, bisecting the lower triangle cleanly. Faint ghost echo of the 3D sail rim subtly connects the ridge to the full model.

---

## Act 6 — Marginal $f_Y(y)$, Logarithmic Spike, $\mathbb{E}[Y]=\ell/4$ & Grand Finale (`s41`–`s48`, L09 `46:20–50:48`)

- **`s41_marginal_y_limits`** (`body`, `act: 6`):
  - **Hero Visual**: Large $(x, y)$ coordinate square $[0, \ell]^2$ on the left with the lower triangle `$0 \le y \le x \le \ell$` glowing violet and the upper triangle `$x < y$` shaded muted coral with a crisp `$f_{X,Y} = 0$` diagonal hatch.
  - **Horizontal Support Scan**: Fix a height `$y$` on the vertical axis and sweep a bright horizontal integration laser rightward from $x = 0$ to $x = \ell$:
    - Across `$0 \le x < y$` (inside the coral upper triangle), the beam turns dim dashed coral and strikes a warning flash at the diagonal wall `$x = y$` (`0 density — exclude!`).
    - The moment the beam crosses `$x = y$`, it blazes bright emerald across `$[y, \ell]$`, with a bold `drawBrace` spanning `[y, \ell]` underneath and a `drawCalloutArc` feeding lower limit `$y$` and upper limit `$\ell$` directly into the integral sign `$f_Y(y) = \int_y^\ell \frac{1}{\ell x}\,dx$` on the right.

- **`s42_logarithmic_marginal_pdf`** (`body`, `act: 6`):
  - **Hero Visual**: Left side keeps a sleek compact version of the horizontal scan chord from $x = y$ to $x = \ell$ inside the lower triangle, dynamically sliding $y$ up and down to show shorter chords near $y = \ell$ and wider chords near $y = 0^+$.
  - **Clean 3-Line Calculus Cascade (Right, Zero Boxes)**: Word-locked `g.tex` progression:
    1. `$f_Y(y) = \int_y^\ell \frac{1}{\ell x}\,dx = \frac{1}{\ell}\int_y^\ell \frac{1}{x}\,dx$` (constant `$1/\ell$` glides smoothly outside the integral)
    2. `$= \frac{1}{\ell}\bigl[\ln x\bigr]_y^\ell = \frac{1}{\ell}(\ln \ell - \ln y)$`
    3. `$= \frac{1}{\ell}\ln\!\left(\frac{\ell}{y}\right), \quad 0 < y \le \ell$` (emerald highlight glow on final closed form, plus crisp `$0 \text{ otherwise}$`).

- **`s43_log_singularity_shape`** (`body`, `act: 6`):
  - **Hero Visual**: Full-stage luminous emerald curve `$f_Y(y) = \frac{1}{\ell}\ln(\ell/y)$` drawn smoothly across `$y \in (0, \ell]$` above a clean horizontal axis (with faint ghost outline of the flat `$1/\ell$` first-break slab behind it for dramatic visual contrast).
  - **Two Anchor Probes**:
    - Right endpoint `$y = \ell$`: glowing white ring lands at `(\ell, 0)` with callout `$\ln(1) = 0$`, illustrating why surviving near-intact is vanishingly rare.
    - Left axis `$y \to 0^+$`: glowing emerald tracer rides steeply up the asymptotic spire toward $+\infty$ (gracefully tapered glow below `y = 75`), while translucent teal shading fills the entire area under the curve with a live accumulator converging cleanly to `$\mathrm{Area} = 1$`, visually echoing Lecture 8's density-above-one insight.

- **`s44_conditioning_stick_plate`** (`body`, `act: 6` · **300gsm Archival Cotton-Paper Plate #3 · §3.5**):
  - **Archival Canvas**: Full-stage `g.paper(box, a, seed)` warm 300gsm Arches/Fabriano cotton paper centered inside `x ∈ [140, 1780], y ∈ [68, 868]` (zero CJK, zero hardcoded hex — strictly `PAPER_INK.*`, soft `g.watercolor` washes, `g.inkLine`/`g.inkBezier`, `g.booktabsRule`, `g.tex(..., {ink: 'fountain'})`).
  - **Upper Ledger (Continuous Conditioning Laws, §3.5)**:
    - Conditional PDF: `$f_{Y|X}(y \mid x) = \frac{f_{X,Y}(x,y)}{f_X(x)}$` (`PAPER_INK.emerald`)
    - Multiplication Rule: `$f_{X,Y}(x,y) = f_X(x)\,f_{Y|X}(y \mid x)$` (`PAPER_INK.prussian`)
    - Conditional Expectation: `$\mathbb{E}[Y \mid X = x] = \int_{-\infty}^{\infty} y\,f_{Y|X}(y \mid x)\,dy$` (`PAPER_INK.ochre`)
  - **Lower Ledger (Below `g.booktabsRule` — Broken Stick Complete Quartet)**:
    - Left column lists all 4 worked results in crisp fountain-pen typography:
      1. `$f_{X,Y}(x,y) = \frac{1}{\ell x}, \; 0 \le y \le x \le \ell$`
      2. `$\mathbb{E}[Y \mid X = x] = \frac{x}{2}$`
      3. `$f_Y(y) = \frac{1}{\ell}\ln(\ell/y), \; 0 < y \le \ell$`
      4. `$\mathbb{E}[Y] = \frac{\ell}{4}$`
    - Right column renders two tactile watercolor + fountain-pen marginal sketches: (top) Prussian/iris watercolor-washed lower triangle with vermilion midpoint ridge `$y = x/2$`; (bottom) emerald watercolor-washed logarithmic spike `$f_Y(y)$` with golden fulcrum at `$\ell/4$`.
    - Bottom-right archival citation (`role: 'source'`, `y <= 855`): `Bertsekas & Tsitsiklis, Ch. 3 §3.5`.

- **`s45_expected_y_by_parts`** (`body`, `act: 6`):
  - **Hero Visual (Left)**: The logarithmic curve `$f_Y(y) = \frac{1}{\ell}\ln(\ell/y)$` morphs smoothly into the weighted integrand hump `$y \cdot \frac{1}{\ell}\ln(\ell/y)$` — notice how multiplying by `$y$` tames the infinity at `$y = 0$` straight down to `$0$`! The bounded golden-emerald arch sits cleanly on `$[0, \ell]$` with total shaded area `$\ell/4$`.
  - **Integration by Parts Cascade (Right, Zero Boxes)**:
    - `$\mathbb{E}[Y] = \frac{1}{\ell}\int_0^\ell y \ln\!\left(\frac{\ell}{y}\right) dy$`
    - Side callout via `drawCalloutArc`: `$u = \ln(\ell/y), \; du = -\frac{1}{y}dy$` and `$dv = y\,dy, \; v = \frac{y^2}{2}$`
    - Antiderivative: `$\left[\frac{y^2}{2\ell}\ln\!\left(\frac{\ell}{y}\right) + \frac{y^2}{4\ell}\right]_0^\ell$` — subtle coral strike-through fades boundary log term (`0 - 0`), leaving `$\frac{\ell^2}{4\ell} = \frac{\ell}{4}$` glowing bright gold.

- **`s46_reasoning_average_question`** (`question`, `act: 6` · **Question Hold #3 · `holdFrames: 180` / 3.0s**):
  - **Hero Visual (Upper Stage `y ∈ [90, 720]`, Zero `g.rect()` Boxes)**: Three stacked luminous physical sticks illustrating the seductive "reasoning on the average" chain:
    - Top stick: length `$\ell$`
    - Curved golden halving arc (`× 1/2`) $\to$ Middle stick: average length `$\ell/2$`
    - Curved golden halving arc (`× 1/2`) $\to$ Bottom stick: length `$\ell/4$`
    - Directly beside it, a glowing focal test expression asks: `$\mathbb{E}[g(X)] \;\stackrel{?}{=}\; g(\mathbb{E}[X])$` (`Always?`).
  - **Countdown Clearance**: Strictly guarantees `(880..1040, 770..885)` and `y = 890..1080` remain 100% spotless `#000000` for the automatically mounted 3.0s `#FFD43B` countdown arc at `(960, 843)`.

- **`s47_linearity_warning`** (`body`, `act: 6`):
  - **Split Visual Contrast (Linearity Saves vs. Nonlinearity Breaks — Zero Boxes)**:
    - **Left (Green/Gold — Why Broken Stick Worked)**: Straight golden line `$g(x) = \frac{1}{2}x$` plotting `$\mathbb{E}[Y \mid X] = \frac{1}{2}X$`. Sample points along the $x$-axis reflect straight through the linear line so the average of outputs lands dead-on `$g(\mathbb{E}[X]) = \frac{1}{2}\cdot\frac{\ell}{2} = \frac{\ell}{4}$` (exact match check!).
    - **Right (Coral Warning — When It Fails)**: Convex parabola `$g(x) = x^2$` and hyperbola `$1/x$` bend sharply upward. A secant chord joining sample outputs sits visibly ABOVE the curve at `$\mathbb{E}[X]$`, showing `$\mathbb{E}[X^2] > (\mathbb{E}[X])^2$` and `$\mathbb{E}[g(X)] \ne g(\mathbb{E}[X])$` with a glowing coral gap brace (`drawBrace`).

- **`s48_l09_grand_constellation`** (`body`, `act: 6`):
  - **Hero Closing Panorama (Zero Flowchart Boxes)**: Radial / orbital luminous geometric constellation set against deep `#000000` velvet black, uniting five living miniature mathematical vignettes connected by sleek curved golden-cyan Bezier streamlines (`drawCalloutArc`) radiating from a central glowing `2D Continuous` crest (`$f_{X,Y}(x,y)$`):
    1. **Top-Left**: Rotating miniature `cinema3d` joint PDF mountain + trapped event volume (`$\iint_S f_{X,Y}$`)
    2. **Top-Right**: Collapsing vertical/horizontal marginal strips (`$f_X, f_Y$`) & factored independence surface (`$f_X \cdot f_Y$`)
    3. **Mid-Left**: Buffon's ruled parallel lines + falling needle (`$\frac{2\ell}{\pi d}$`) & Monte Carlo sparkling point cloud
    4. **Mid-Right**: Renormalized 3D slice glowing to unit area (`$f_{Y|X} = f_{X,Y}/f_X$`)
    5. **Bottom-Center (Above `y = 830`)**: Glowing miniature 3D Broken Stick sail + logarithmic spike converging to `$\mathbb{E}[Y] = \ell/4$`
  - All five vignettes illuminate sequentially on word-clock cues before settling into a calm, zero-shimmer final chord across the full Chapter 3 multivariate map.
