# Primary Source · MIT 6.041 / RES.6-012 — Introduction to Probability (Bertsekas & Tsitsiklis, 2nd Ed., 2008)
# Lecture 10: Continuous Bayes' Rule; Derived Distributions (Prof. John Tsitsiklis, 48:52, Video ID: H_k1w3cfny8)
# Textbook Alignment: Bertsekas & Tsitsiklis (2008), Chapter 3 §3.6 ("The Continuous Bayes' Rule", recapping §§3.4–3.5) & Chapter 4 §4.1 ("Derived Distributions")
# Raw Transcript: local/transcripts/mit6041-l10/l10_bayes_derived.en.txt (official MIT OCW English captions from H_k1w3cfny8.en.vtt)

## Act 1: From Joint Densities to Continuous Bayes' Rule (L10 00:00–10:15, §§3.4–3.6)
- **Opening Agenda (`00:00–00:58`)**: Two major pillars in Lecture 10: (1) Statistical **Inference** via continuous and mixed versions of Bayes' rule (§3.6, previewing the end-of-semester inference unit); (2) **Derived Distributions** (§4.1) — given the distribution of $X$, finding the distribution of a function $Y = g(X)$ ("a fairly mechanical skill, but an important one").
- **Discrete-to-Continuous Recap (`00:58–03:35`)**: Reviewing the Chapter 3 translation dictionary (`p -> f`, `\sum -> \int`):
  - Discrete: $p_{X,Y}(x,y) = p_X(x)p_{Y|X}(y|x) = p_Y(y)p_{X|Y}(x|y)$ and marginal $p_X(x) = \sum_y p_{X,Y}(x,y)$.
  - Continuous: $f_{X,Y}(x,y) = f_X(x)f_{Y|X}(y|x) = f_Y(y)f_{X|Y}(x|y)$ and marginal $f_X(x) = \int_{-\infty}^\infty f_{X,Y}(x,y)\,dy$.
  - Interpretation subtleties: PDFs are densities (`prob/length` or `prob/area`), not probabilities. Conditional PDF $f_{X|Y}(x|y)$ has two arguments, yet should be viewed with $y$ fixed as a 1D function of $x$ — literally a **renormalized slice** of the 3D joint surface (`f_{X,Y}(x,y)/f_Y(y)` where $f_Y(y)$ is constant in $x$). Expectations, variances, and CDFs apply identically across discrete and continuous universes.
- **Universal Inference Architecture (`03:35–05:20`)**: Why probability is useful — making sense of unseen reality from noisy measurements via Bayes' rule.
  - Hidden unknown RV $X$ with known **prior** ($p_X(x)$ if discrete, $f_X(x)$ if continuous).
  - Noisy physical phenomenon / measuring device with known **forward model** ($p_{Y|X}(y|x)$ or $f_{Y|X}(y|x)$: "if the true state of the world is $x$, how do we expect $Y$ to be distributed?").
  - Observed measurement $Y$.
- **Output of Inference — Reversing Conditioning (`05:20–06:18`)**: The most complete answer to an inference problem is not the prior, nor a single point guess, but the full **posterior distribution** of hidden $X$ given observed $Y=y$: $p_{X|Y}(x|y)$ or $f_{X|Y}(x|y)$. We are given $Y \mid X$ and want the reversed conditioning $X \mid Y$.
- **Case 1 · Discrete $X$, Discrete $Y$ Recap (`06:18–07:47`)**: Equating two factorizations of $p_{X,Y}(x,y)$ yields $p_{X|Y}(x|y) = \frac{p_X(x)p_{Y|X}(y|x)}{p_Y(y)}$ with $p_Y(y) = \sum_{x'} p_X(x')p_{Y|X}(y|x')$. Classic MIT radar example: binary $X \in \{0,1\}$ (airplane present or absent) $\to$ discrete measurement $Y$ (radar beeped or silent); extends to general discrete $X, Y$.
- **Case 2 · Continuous $X$, Continuous $Y$ — Resistor Current & Analog Meter (`07:47–09:35`)**:
  - Concrete physical example (`07:47–08:48`): $X$ = continuous electrical **current through a resistor**; analog measuring instrument adds **Gaussian noise** to produce continuous observation $Y = X + W$. Output: fix observed $Y=y$, compute and plot the entire posterior PDF curve $x \mapsto f_{X|Y}(x|y)$.
  - Continuous Bayes' Rule (`08:48–09:35`): From $f_X(x)f_{Y|X}(y|x) = f_{X,Y}(x,y) = f_Y(y)f_{X|Y}(x|y)$,
    $$f_{X|Y}(x|y) = \frac{f_X(x)\,f_{Y|X}(y|x)}{f_Y(y)}.$$
- **Normalizing Denominator via Total Probability (`09:35–10:15`)**: Even when $f_Y(y)$ is not explicitly given, we recover it directly from the prior and sensor model via marginalization:
  $$f_Y(y) = \int_{-\infty}^\infty f_X(t)\,f_{Y|X}(y|t)\,dt.$$
  For a fixed observation $y$, this integral is a single positive normalizing constant ensuring $\int_{-\infty}^\infty f_{X|Y}(x|y)\,dx = 1$.

## Act 2: Mixed Worlds — Bridging Discrete PMFs & Continuous PDFs (L10 10:15–20:25, §3.6)
- **Case 3 · Discrete $X$, Continuous $Y$ — Noisy Digital Bit Channel (`10:15–12:18`)**:
  - Standard communication / signal-processing example: send a single bit $X \in \{0, 1\}$ with prior PMF $p_X(x)$ (e.g., $p_X(0) = p_X(1) = 1/2$); observe continuous noisy voltage $Y = X + W$ (Gaussian noise).
  - Forward model: two distinct conditional PDFs $f_{Y|X}(y|0)$ (bell centered at $0$) and $f_{Y|X}(y|1)$ (bell centered at $1$).
- **Rigorous $\delta$-Interval Derivation of the Mixed Multiplication Law (`12:18–15:10`)**:
  - Because $X$ is discrete while $Y$ is continuous ($P(Y=y)=0$), consider the joint event $\{X = x,\; y \le Y \le y+\delta\}$ and factor its probability two ways via the ordinary multiplication rule:
    - Way 1: $P(X=x)\,P(y \le Y \le y+\delta \mid X=x) \approx p_X(x)\,f_{Y|X}(y|x)\,\delta$.
    - Way 2: $P(y \le Y \le y+\delta)\,P(X=x \mid y \le Y \le y+\delta) \approx f_Y(y)\,\delta\,p_{X|Y}(x|y)$.
  - Canceling $\delta$ from both sides (exact as $\delta \to 0$) yields the mixed link:
    $$p_X(x)\,f_{Y|X}(y|x) = f_Y(y)\,p_{X|Y}(x|y).$$
- **Tsitsiklis's Mixed-Notation Golden Rule (`15:10–16:26`)**: Never be intimidated by mixed $p$'s and $f$'s — simply check whether the variable before the bar is discrete ($p$) or continuous ($f$)! Rearranging yields:
  $$p_{X|Y}(x|y) = \frac{p_X(x)\,f_{Y|X}(y|x)}{f_Y(y)}, \qquad f_Y(y) = \sum_{x'} p_X(x')\,f_{Y|X}(y|x').$$
- **Question Hold #1 (`16:26–17:24`, Posterior Odds vs. Probability)**: Under equal priors $p_X(0)=p_X(1)=1/2$, $p_{X|Y}(x|y) \propto f_{Y|X}(y|x)$. At an observed voltage $y$, the height ratio $f_{Y|X}(y|1) / f_{Y|X}(y|0)$ equals the posterior odds ratio! If $f_{Y|X}(y|1) = 3\,f_{Y|X}(y|0)$, what is $p_{X|Y}(1|y)$: $3/4$, $1/3$, or $3$?
- **Odds-to-Posterior Resolution (`16:50–17:45`)**: The heights give relative odds $3:1$; normalizing by $3 + 1 = 4$ yields $p_{X|Y}(1|y) = 3/4$ and $p_{X|Y}(0|y) = 1/4$. Sweeping $y$ traces the smooth Bayesian transition across $y = 1/2$.
- **Case 4 · Continuous $X$, Discrete $Y$ — Low-Intensity Photon Counter (`17:45–19:45`)**:
  - Concrete physics example: an unknown continuous electrical current $X$ (prior PDF $f_X(x)$) drives a dim light emitter; a quantum detector counts discrete individual **photons** $Y \in \{0, 1, 2, \dots\}$ arriving in one second (forward PMF $p_{Y|X}(y|x)$).
  - Interchanging discrete and continuous roles yields:
    $$f_{X|Y}(x|y) = \frac{f_X(x)\,p_{Y|X}(y|x)}{p_Y(y)}, \qquad p_Y(y) = \int_{-\infty}^\infty f_X(t)\,p_{Y|X}(y|t)\,dt.$$
- **Why Inference Is a Whole Career — "The Devil Is in the Details" (`19:45–20:25`)**: Conceptually, all Bayesian inference lives in these four one-line laws. The true difficulty in practice lies in (1) modeling real systems (choosing accurate priors $f_X$ and sensor likelihoods $f_{Y|X}$), and (2) computing intractable high-dimensional normalizing integrals and sums.
- **Cotton-Paper Plate #1 (`§3.6`)**: The Four-Quadrant Bayesian Inference Codex (all 4 Bayes formulas + Total Probability denominators + 4 physical archetypes).

## Act 3: Entering Derived Distributions — Preimages & The Two-Step CDF Method (L10 20:25–27:25, §4.1)
- **What Is a Derived Distribution? (`20:25–21:30`)**: Given the known distribution of $X$ (or multiple RVs $X, Y$), derive the distribution of a new RV defined as a function $Y = g(X)$ or $Z = g(X, Y)$. Previewing a multi-RV example to come in Lecture 11: $(X, Y)$ uniform on the unit square and seeking the distribution of the ratio $Z = Y/X$.
- **Tsitsiklis's Expectation Caveat (`21:30–22:10`)**: If all you want is $\mathbb{E}[g(X)]$, **do NOT derive the PDF of $Y = g(X)$ first**! Apply the Expected Value Rule (LOTUS) directly using $f_X(x)$: $\mathbb{E}[g(X)] = \int g(x)f_X(x)\,dx$. Never do unnecessary work!
- **Discrete Warm-Up — Preimage Summation (`22:10–23:45`)**: For discrete $X$ and $Y = g(X)$, identify all $x$ values that map into a target $y$: the event $\{Y = y\}$ is identical to the preimage event $\{X \in g^{-1}(\{y\})\}$, so $p_Y(y) = \sum_{\{x : g(x) = y\}} p_X(x)$.
- **Why Pointwise Matching Fails for Continuous RVs (`23:45–24:43`)**: In the continuous case, matching $\{Y = y\}$ to $\{X = x\}$ produces $P(Y = y) = P(X = x)$, which simply states $0 = 0$! Pointwise zero probabilities cannot reveal the density $f_Y(y)$.
- **Conservation of Interval Probability (`24:43–25:20`)**: Matching a small interval $[y, y+\delta]$ to its preimage set in $x$ equates two nonzero probabilities ($P(Y \in [y, y+\delta]) = P(X \in g^{-1}([y, y+\delta]))$). However, working directly with little intervals can be algebraically delicate when $g$ warps or splits regions.
- **The Big-Interval CDF Pivot (`25:20–26:40`)**: Instead of tiny intervals, work with semi-infinite rays $(-\infty, y]$ whose probability is the CDF $F_Y(y) = P(Y \le y)$. Pull $\{Y \le y\}$ back into $x$-space as $\{g(X) \le y\}$ and compute its probability from the known distribution of $X$.
- **The Universal Two-Step Cookbook Procedure (`26:40–27:25`)**:
  1. Compute the CDF $F_Y(y) = P(Y \le y) = P(g(X) \le y)$ **for all $y \in \mathbb{R}$** (as an explicit function, not just one isolated number!).
  2. Differentiate with respect to $y$ to recover the PDF: $f_Y(y) = \frac{d}{dy} F_Y(y)$.
- **Mechanics Roadmap (`27:10–27:35`)**: Simple two-step structure, with all subtlety in the mechanics — launching into three progressively richer board derivations ($Y = X^3$, $T = 200/V$, and $Y = aX + b$).

## Act 4: Nonlinear Warping — The Cubic Map $Y = X^3$ & Boundary Discipline (L10 27:25–32:40, §4.1)
- **Example 1 Setup (`27:25–27:55`)**: $X \sim \text{Uniform}[0, 2]$ ($f_X(x) = 1/2$ on $[0, 2]$); define $Y = X^3$. Checking boundary values: $X \in [0, 2] \implies Y \in [0, 8]$.
- **Geometric Crowding vs. Stretching (`27:35–28:05`)**: Under $y = x^3$, the lower half of $X$'s probability ($X \in [0, 1]$) compresses into $[0, 1]$ (just $1/8$ of $Y$'s span), whereas the upper half ($X \in [1, 2]$) spreads across $[1, 8]$ ($7/8$ of $Y$'s span).
- **Question Hold #2 (`27:45–28:06`, Uniform Cube Trap)**: Verbatim Tsitsiklis intuition test: since every $x \in [0, 2]$ is equally likely, is $Y = X^3$ also uniformly distributed on $[0, 8]$?
- **Step 1 — Computing $F_Y(y)$ (`28:06–30:25`)**: $F_Y(y) = P(Y \le y) = P(X^3 \le y) = P(X \le y^{1/3})$ (cube root preserves $\le$). For $0 \le y \le 8$ (so $0 \le y^{1/3} \le 2$), the shaded area under $f_X(x) = 1/2$ from $0$ to $y^{1/3}$ is $\text{base} \times \text{height} = y^{1/3} \cdot \frac{1}{2} = \frac{1}{2} y^{1/3}$. (Plus $F_Y(y) = 0$ for $y < 0$, and $F_Y(y) = 1$ for $y > 8$.)
- **Step 2 — Differentiating to $f_Y(y)$ (`30:25–31:05`)**: Differentiating $\frac{1}{2} y^{1/3}$ gives $f_Y(y) = \frac{1}{2} \cdot \frac{1}{3} y^{-2/3} = \frac{1}{6 y^{2/3}}$, which blows up vertically toward $+\infty$ as $y \to 0^+$.
- **Tsitsiklis's Classroom Cutoff Trap (`31:05–32:15`)**: Sketching $1/(6 y^{2/3})$ out to $+\infty$ and asking the class *"Is this picture correct? What's wrong with it?"* — **Missing domain cutoff at $y = 8$!** The CDF formula $\frac{1}{2} y^{1/3}$ holds ONLY when $0 \le y^{1/3} \le 2$, i.e., $0 \le y \le 8$. For $y > 8$ (and $y \le 0$), $f_Y(y) = 0$!
- **Area & Singularity Verification (`32:00–32:40`)**: Despite the vertical blowup at $y = 0$, $\int_0^8 \frac{1}{6} y^{-2/3}\,dy = [\frac{1}{2} y^{1/3}]_0^8 = 1$, confirming exact unit area and proving $Y$ is wildly non-uniform (heavily concentrated near $0$).
- **Cotton-Paper Plate #2 (`§4.1`)**: The Universal Two-Step Derived Distribution Codex (Discrete preimage vs. Continuous $0=0$, 2-Step CDF-Differentiate workflow, complete piecewise $Y = X^3$ blueprint, and explicit domain-cutoff exam rule).

## Act 5: The Decreasing Twist — Highway Cruise Control $T = 200 / V$ (L10 32:40–38:45, §4.1)
- **Example 2 Setup (`32:40–33:45`)**: Set highway cruise control to a random constant speed $V \sim \text{Uniform}[30, 60]$ mph ($f_V(v) = \frac{1}{30}$ on $[30, 60]$) for a fixed $200$-mile trip. Trip duration is $T = \frac{200}{V}$. Find $f_T(t)$.
- **Range & Units Sanity Check (`33:45–35:50`)**: Fastest speed $V = 60 \implies t_{\min} = \frac{200}{60} = \frac{10}{3} \approx 3.33$ hr; slowest speed $V = 30 \implies t_{\max} = \frac{200}{30} = \frac{20}{3} \approx 6.67$ hr. Checking dimensional units (`miles / (miles/hr) = hours`) immediately catches inverted bounds (Tsitsiklis's live board self-correction: `30/200 -> No, 200/30`).
- **Step 1 Translation (`33:50–34:55`)**: Start from $F_T(t) = P(T \le t) = P\!\left(\frac{200}{V} \le t\right)$ and isolate $V$ using positivity $V > 0, t > 0$.
- **Question Hold #3 (`34:39–35:10`, Decreasing Function Inequality Flip)**: Since $V > 0$ and $t > 0$, does $\frac{200}{V} \le t$ translate into $V \le \frac{200}{t}$ or $V \ge \frac{200}{t}$?
- **Right-Tail Area & Piecewise CDF (`35:10–37:00`)**: Resolution: arriving within $t$ hours requires driving *at least* $200/t$ mph, so $F_T(t) = P\!\left(V \ge \frac{200}{t}\right)$! Integrating $f_V(v) = \frac{1}{30}$ over the right-tail interval $[200/t, 60]$ yields $F_T(t) = \frac{1}{30}\!\left(60 - \frac{200}{t}\right) = 2 - \frac{20}{3t}$ for $\frac{200}{60} \le t \le \frac{200}{30}$ ($0$ below, $1$ above).
- **Step 2 Differentiation (`37:00–37:55`)**: Differentiating $F_T(t) = 2 - \frac{200}{30} t^{-1}$ kills the constant $2$, and $-\frac{d}{dt}(t^{-1}) = +t^{-2}$ restores positivity:
  $$f_T(t) = \frac{200}{30}\cdot\frac{1}{t^2} = \frac{20}{3 t^2}, \qquad \frac{200}{60} \le t \le \frac{200}{30}$$
  ($0$ elsewhere).
- **Physical Shape & Unit Area Check (`37:30–38:15`)**: At $t = 10/3$ hr, $f_T = 0.60$; at $t = 20/3$ hr, $f_T = 0.15$ — a $4:1$ drop! Fast-trip durations are much denser because $d(200/v)/dv = -200/v^2$ has smaller slope at high speed $v=60$ than low speed $v=30$. Exact area check: $\int_{10/3}^{20/3} \frac{20}{3 t^2}\,dt = [-\frac{20}{3t}]_{10/3}^{20/3} = 2 - 1 = 1$.
- **Increasing vs. Decreasing Monotonic Contrast (`37:55–38:45`)**: Contrasting $Y = X^3$ (monotonically increasing: left ray $\to$ left ray, $\le$ preserved) against $T = 200/V$ (monotonically decreasing: left ray $\to$ right ray, $\le$ flipped to $\ge$, minus signs cancel on differentiation).

## Act 6: Linear Transformations $Y = aX + b$, Negative Slopes & Normal Invariance (L10 38:45–48:52, §4.1)
- **Proof by Picture Part 1 — Stretching to $2X$ (`38:45–42:05`)**: Arbitrary asymmetric PDF $f_X(x)$ supported on $[-1, 2]$; find $f_Y(y)$ for $Y = 2X + 5$. First, $Z = 2X$ stretches the range to $[-2, 4]$ (just changing measurement units!). Stretching horizontally by $2$ puts $z/2$ inside $f_X$ (resolving the classic middle-school "$2z$ vs. $z/2$" confusion!). Because horizontal stretching doubles the enclosed area to $2$, we must divide height by $2$ to conserve unit probability: $f_{2X}(z) = \frac{1}{2} f_X(z/2)$.
- **Proof by Picture Part 2 — Shifting to $2X + 5$ (`42:05–43:35`)**: Adding $+5$ slides the entire distribution rigidly rightward by $5$ units: support $[-2, 4] \to [3, 9]$. Shifting right by $+b$ puts $-b$ in the argument, giving $f_{2X+5}(y) = \frac{1}{2} f_X\!\left(\frac{y - 5}{2}\right)$ and conjecturing $\frac{1}{a} f_X\!\left(\frac{y - b}{a}\right)$ for $Y = aX + b$.
- **Formal Two-Step Derivation for $a > 0$ (`43:35–46:20`)**:
  - Step 1: $F_Y(y) = P(aX + b \le y) = P\!\left(X \le \frac{y-b}{a}\right) = F_X\!\left(\frac{y-b}{a}\right)$.
  - Step 2 (Chain Rule): $f_Y(y) = \frac{d}{dy} F_X\!\left(\frac{y-b}{a}\right) = \frac{1}{a} f_X\!\left(\frac{y-b}{a}\right)$. Exact confirmation!
- **Question Hold #4 (`46:14–46:45`, Negative Slope Trap)**: Verbatim Tsitsiklis check: what if $a < 0$? Can $\frac{1}{a} f_X\!\left(\frac{y-b}{a}\right)$ still hold — and where does the proof break?
- **Resolving $a < 0$ & Master Linear Transform Law (`46:43–48:10`)**: Densities cannot be negative! Dividing $aX + b \le y$ by $a < 0$ reverses the inequality to $X \ge \frac{y-b}{a}$, giving $F_Y(y) = 1 - F_X\!\left(\frac{y-b}{a}\right)$. Differentiating via the Chain Rule gives $-\frac{1}{a} f_X\!\left(\frac{y-b}{a}\right) = \frac{1}{|a|} f_X\!\left(\frac{y-b}{a}\right)$. Unified Master Law for ALL $a \ne 0$:
  $$f_Y(y) = \frac{1}{|a|}\,f_X\!\left(\frac{y - b}{a}\right).$$
- **Proof of Linear Invariance of the Normal Distribution (`48:10–48:52`)**: Fulfilling the Lecture 8 promise! Substituting $X \sim N(\mu, \sigma^2)$ into $f_Y(y) = \frac{1}{|a|} f_X\!\left(\frac{y-b}{a}\right)$ combines $|a|\sigma$ in the prefactor and turns $\left(\frac{y-b}{a} - \mu\right)^2 / (2\sigma^2)$ into $(y - (a\mu+b))^2 / (2 a^2\sigma^2)$, proving rigorously that $Y = aX + b \sim N(a\mu + b,\, a^2\sigma^2)$!
- **Cotton-Paper Plate #3 (`§4.1`)**: Monotonic Reversals, Master Linear Transform Law ($|a|$) & Complete Proof of Normal Linear Invariance.
- **Lecture 10 Grand Constellation (`48:35–48:52`)**: Uniting the four Bayesian inference pillars (§3.6) and the derived-distribution calculus (§4.1), bridging cleanly into Lecture 11 (sums, ratios $Y/X$, convolutions, and covariance).
