# Primary Source · MIT 6.041 / RES.6-012 — Introduction to Probability (Bertsekas & Tsitsiklis)
# Chapter 3: General Random Variables (Continuous Random Variables & Multivariate Distributions)
# Verbatim Transcripts: Prof. John Tsitsiklis — Lecture 8 (mHfn_7ym6to, 50:28) & Lecture 9 (CadZXGNauY0, 50:50)

## Act 1: Continuous Random Variables, PDFs, Expectation & Uniform/Exponential (L08 00:00–21:00, Ch.3 §3.1)
- Transition from discrete PMFs (sums) to continuous PDFs (integrals).
- Spinning wheel of fortune / continuum $[0,1]$: every individual point has probability $P(X = x) = 0$, yet $P(a \le X \le b) = \int_a^b f_X(x)\,dx$.
- PDF interpretation: **probability per unit length**, $P(x \le X \le x+\delta) \approx f_X(x)\,\delta$.
- Valid PDF axioms: $f_X(x) \ge 0$ for all $x$, and $\int_{-\infty}^\infty f_X(x)\,dx = 1$.
- Crucial misconception busted: **$f_X(x)$ is NOT a probability and CAN exceed 1** (e.g., Uniform on $[0, 0.5]$ has constant height $f_X(x) = 2$!).
- Expectation $\mathbb{E}[X] = \int_{-\infty}^\infty x f_X(x)\,dx$ as physical **center of gravity**; Expected Value Rule $\mathbb{E}[g(X)] = \int_{-\infty}^\infty g(x) f_X(x)\,dx$; Variance $\operatorname{var}(X) = \mathbb{E}[(X - \mathbb{E}[X])^2] = \mathbb{E}[X^2] - (\mathbb{E}[X])^2$.
- **Uniform$[a,b]$**: equal-length intervals carry equal probability; $f_X(x) = \frac{1}{b-a}$, $\mathbb{E}[X] = \frac{a+b}{2}$, $\operatorname{var}(X) = \frac{(b-a)^2}{12}$.
- **Exponential($\lambda$)**: $f_X(x) = \lambda e^{-\lambda x}$ for $x \ge 0$, $P(X > x) = e^{-\lambda x}$, $\mathbb{E}[X] = 1/\lambda$, $\operatorname{var}(X) = 1/\lambda^2$, continuous memorylessness $P(X > s+t \mid X > s) = P(X > t)$.

## Act 2: Cumulative Distribution Functions, Mixed RVs & Normal Distribution (L08 21:00–50:28, Ch.3 §3.2–§3.3)
- Universal CDF: $F_X(x) = P(X \le x)$ works identically for discrete, continuous, and mixed RVs.
- Properties: monotonically non-decreasing, $\lim_{x\to -\infty} F_X(x) = 0$, $\lim_{x\to +\infty} F_X(x) = 1$, right-continuous at jumps.
- Discrete staircase CDF (fair die jumps of $1/6$ at $1..6$ — **Question Hold**: at $x=1$, is $F_X(1) = 0$ or $1/6$? Right-continuity gives $1/6$!).
- Continuous smooth CDF: $F_X(x) = \int_{-\infty}^x f_X(t)\,dt$ and $f_X(x) = \frac{d}{dx} F_X(x)$.
- **Tsitsiklis's Mixed RV Game (L08 28:00)**: flip a fair coin; with prob $1/2$ receive exact $0.5$ dollars; with prob $1/2$ spin a Uniform$[0,1]$ wheel of fortune. CDF rises with slope $1/2$ from $(0,0)$ to $(0.5, 0.25)$, jumps $+0.5$ to $(0.5, 0.75)$, then rises with slope $1/2$ to $(1,1)$!
- **Building the Normal Distribution from Scratch (L08 32:00–48:00)**:
  - Start with $x^2/2$ $\to$ invert $-x^2/2$ $\to$ exponentiate $e^{-x^2/2}$ (super-fast tail decay!) $\to$ normalize by $1/\sqrt{2\pi}$ via polar integral $\iint e^{-(x^2+y^2)/2}\,dx\,dy = 2\pi$.
  - General Normal $N(\mu, \sigma^2)$: $f_X(x) = \frac{1}{\sqrt{2\pi}\sigma} e^{-(x-\mu)^2 / (2\sigma^2)}$.
  - Linear invariance: $Y = aX + b \sim N(a\mu + b, a^2\sigma^2)$.
  - **Standardization & $\Phi$-table**: $Z = \frac{X-\mu}{\sigma} \sim N(0,1)$, $\Phi(0.63) = 0.7357$, $\Phi(-z) = 1 - \Phi(z)$.
  - Exact Tsitsiklis board problem (L08 46:30): $X \sim N(\mu=2, \sigma^2=16)$ ($\sigma=4$), $P(X \le 3) = P(Z \le (3-2)/4) = \Phi(0.25) = 0.5987$.

## Act 3: Multiple Continuous RVs — 3D Joint PDF, Volume, Marginals & Joint CDF (L09 00:00–19:00, Ch.3 §3.5)
- Joint PDF $f_{X,Y}(x,y)$: **probability per unit area** on the $(x,y)$ plane; $P((X,Y) \in B) = \iint_B f_{X,Y}(x,y)\,dx\,dy$; total volume $\iint f_{X,Y}(x,y)\,dx\,dy = 1$.
- Infinitesimal patch interpretation: $P(x \le X \le x+\delta,\; y \le Y \le y+\delta) \approx f_{X,Y}(x,y)\,\delta^2$.
- Joint expectation: $\mathbb{E}[g(X,Y)] = \iint g(x,y) f_{X,Y}(x,y)\,dx\,dy$.
- **Marginal PDF via the $\delta$-Strip Proof (L09 14:00)**: $f_X(x)\,\delta \approx \int_{-\infty}^\infty f_{X,Y}(x,y)\,\delta\,dy \implies f_X(x) = \int_{-\infty}^\infty f_{X,Y}(x,y)\,dy$ (and symmetrically $f_Y(y) = \int f_{X,Y}(x,y)\,dx$).
- **Uniform Joint PDF on 2D Region $S$**: $f_{X,Y}(x,y) = 1/\text{Area}(S)$ inside $S$, probabilities become area ratios — **Romeo & Juliet Meeting Problem**: $X, Y \sim \text{Unif}[0,1]$ independent, meet iff $|X-Y| \le 1/4 \implies P(\text{meet}) = 1 - (3/4)^2 = 7/16 = 0.4375$.
- **Joint CDF**: $F_{X,Y}(x,y) = P(X \le x, Y \le y) = \int_{-\infty}^x \int_{-\infty}^y f_{X,Y}(s,t)\,dt\,ds$, recovered via mixed partial $f_{X,Y}(x,y) = \frac{\partial^2 F_{X,Y}}{\partial x\,\partial y}$.

## Act 4: Independence & Buffon's Needle — Estimating π by Geometry (L09 17:00–31:30, Ch.3 §3.5)
- Continuous independence definition: $f_{X,Y}(x,y) = f_X(x) f_Y(y)$ for all $(x,y)$, equivalent to $P(X \in A, Y \in B) = P(X \in A) P(Y \in B)$ and $F_{X,Y}(x,y) = F_X(x) F_Y(y)$.
- **Buffon's Needle (1777, L09 19:00–31:00)**: parallel floor lines spaced by $d$, needle length $l < d$.
- Parameterization: $X \in [0, d/2]$ = distance from needle midpoint to nearest line; $\Theta \in [0, \pi/2]$ = acute angle to parallel lines.
- Uniform + Independent model: $f_X(x) = \frac{2}{d}$, $f_\Theta(\theta) = \frac{2}{\pi} \implies f_{X,\Theta}(x,\theta) = \frac{4}{\pi d}$ on $[0, d/2] \times [0, \pi/2]$.
- Crossing geometry: right triangle of hypotenuse $l/2$ gives vertical reach $\frac{l}{2}\sin\Theta$; needle crosses line $\iff X \le \frac{l}{2}\sin\Theta$.
- Double integral under sine arch:
  $$P(\text{cross}) = \int_0^{\pi/2} \int_0^{(l/2)\sin\theta} \frac{4}{\pi d}\,dx\,d\theta = \frac{2l}{\pi d}\int_0^{\pi/2}\sin\theta\,d\theta = \frac{2l}{\pi d}.$$
- **Monte Carlo $\pi$ Estimation**: throw $n$ needles, observe fraction $\hat{p} \implies \hat{\pi} = \frac{2l}{d\hat{p}}$; physics & statistics connection (high-dimensional integrals via Monte Carlo).

## Act 5: Conditional PDFs, Slicing the 3D Surface & Conditioning Pitfalls (L09 31:30–42:30, Ch.3 §3.4–§3.5)
- Conditioning on a positive-probability event $A$: $f_{X\mid A}(x) = f_X(x)/P(A)$ for $x \in A$, zero outside (renormalize truncated density so area $= 1$).
- Conditioning on a zero-probability event $\{Y = y\}$ via the **$\delta$-slab limit** $\{y \le Y \le y+\delta\}$:
  $$f_{X\mid Y}(x \mid y) = \frac{f_{X,Y}(x,y)}{f_Y(y)} \qquad (f_Y(y) > 0).$$
- **3D Slicing Intuition**: slice the 3D surface $f_{X,Y}(x,y)$ at fixed $Y = y$; the cross-section has area $f_Y(y)$, so dividing by $f_Y(y)$ rescales the slice into a valid 1D PDF of area $1$!
- Multiplication Rule $f_{X,Y}(x,y) = f_Y(y)\,f_{X\mid Y}(x\mid y)$ and Total Probability Theorem $f_X(x) = \int_{-\infty}^\infty f_Y(y)\,f_{X\mid Y}(x\mid y)\,dy$.
- Independence revisited: $f_{X\mid Y}(x\mid y) = f_X(x)$ (all slices have identical normalized shape!).
- **Question Hold (Unit Disc Independence Trap)**: If $(X,Y)$ is uniform on the unit disc $x^2 + y^2 \le 1$, are $X$ and $Y$ independent? NO! Observing $X = 0.9$ squeezes $Y$ into $[-\sqrt{0.19}, \sqrt{0.19}]$ — non-rectangular support guarantees dependence!
- Conditional Expectation $\mathbb{E}[X \mid Y = y] = \int x f_{X\mid Y}(x\mid y)\,dx$ and Law of Iterated Expectations $\mathbb{E}[X] = \mathbb{E}[\mathbb{E}[X\mid Y]]$.

## Act 6: Tsitsiklis's Broken Stick, Continuous Bayes' Rule & Derived Distributions (L09 42:30–50:50 + Ch.3 §3.5–§3.6)
- **Tsitsiklis's Two-Break Stick Problem (L09 40:55–50:50)**:
  - Stick of length $l$; first break $X \sim \text{Unif}[0, l]$ ($f_X(x) = 1/l$); second break $Y \mid (X=x) \sim \text{Unif}[0, x]$ ($f_{Y\mid X}(y\mid x) = 1/x$).
  - Joint PDF on **triangular domain** $0 \le y \le x \le l$: $f_{X,Y}(x,y) = \frac{1}{lx}$ (hyperbolic ridge blowing up as $x \to 0$!).
  - Marginal PDF of $Y$: $f_Y(y) = \int_y^l \frac{1}{lx}\,dx = \frac{1}{l}\ln\!\left(\frac{l}{y}\right)$ for $0 < y \le l$ (logarithmic pole at $y \to 0^+$, zero at $y = l$!).
  - Exact expectation: $\mathbb{E}[Y] = \int_0^l y\cdot\frac{1}{l}\ln(l/y)\,dy = \frac{l}{4}$ — cleanly cross-checked by Total Expectation $\mathbb{E}[Y] = \mathbb{E}[X/2] = l/4$ (and Tsitsiklis's caution against sloppy heuristic shortcuts!).
- **Continuous Bayes' Rule (300gsm Archival Cotton-Paper Plate)**:
  $$f_{X\mid Y}(x\mid y) = \frac{f_X(x)\,f_{Y\mid X}(y\mid x)}{\int_{-\infty}^\infty f_X(t)\,f_{Y\mid X}(y\mid t)\,dt}$$
  plus mixed discrete-continuous Bayes' rule $P(A\mid Y=y) = \frac{P(A) f_{Y\mid A}(y)}{f_Y(y)}$.
- **Derived Distributions (§3.6)**: finding the PDF of $Y = g(X)$ via the universal **two-step CDF method**: (1) $F_Y(y) = P(g(X) \le y)$, (2) differentiate $f_Y(y) = F_Y'(y)$!
- **Monotonic Change of Variables & Jacobian Stretch**: $f_Y(y) = f_X(g^{-1}(y))\left|\frac{d}{dy}g^{-1}(y)\right|$ — probability mass stretches when $|g'| > 1$ (density lowers) and compresses when $|g'| < 1$ (density spikes), preserving total area $= 1$!
- Grand Synthesis Finale: unifying discrete sums and continuous integrals across Chapter 3 into one coherent calculus of uncertainty.
