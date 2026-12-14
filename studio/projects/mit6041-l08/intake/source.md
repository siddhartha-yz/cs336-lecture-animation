# Primary Source · MIT 6.041 / RES.6-012 — Introduction to Probability (Bertsekas & Tsitsiklis)
# Lecture 8: Continuous Random Variables (Prof. John Tsitsiklis, 50:28, Video ID: mHfn_7ym6to)
# Textbook Alignment: Bertsekas & Tsitsiklis, Chapter 3 §§3.1–3.3

## Act 1: From Discrete Chunks to Continuous Densities (L08 00:00–13:30, §3.1)
- Unit 2 opening: translating all discrete Chapter 2 concepts onto the real continuum where calculus enters; three pillars today: PDFs, unifying CDFs, and the Normal distribution.
- Sample space $\Omega \to \mathbb{R}$: $X(\omega)$ maps outcomes to real numbers; $P(a \le X \le b) = P(\{\omega : a \le X(\omega) \le b\})$; push $\Omega$ into the background and work directly on the real axis.
- Tsitsiklis physical metaphor: 1 pound of probability mass placed in discrete chunks (PMF $p_X$) vs. 1 pound spread smoothly along $\mathbb{R}$ (PDF $f_X(x)$ — "how thick is the mass here?").
- Formal implicit definition: $X$ is continuous if $P(a \le X \le b) = \int_a^b f_X(x)\,dx$; constant height $\implies$ base $\times$ height; syntactic dictionary ($\sum \leftrightarrow \int$, $p_X \leftrightarrow f_X$).
- Zero point probability: $P(X = a) = \int_a^a f_X(x)\,dx = 0$; $f_X(x)$ is NOT the probability of $x$; strict vs. weak interval endpoints give identical probabilities.
- Two valid PDF axioms: (1) $f_X(x) \ge 0$ everywhere, (2) $\int_{-\infty}^\infty f_X(x)\,dx = 1$.
- Tsitsiklis's favorite intuition ($\delta$-strip): $P(x \le X \le x+\delta) \approx f_X(x)\,\delta \implies f_X(x) \approx \frac{P(x \le X \le x+\delta)}{\delta}$ = **probability per unit length** (rate of accumulation).
- Misconception busted & general sets (**Cotton-Paper Plate #1**): $f_X(x)$ is a rate, NOT a probability, so it CAN exceed $1$ (e.g., Uniform$[0, 0.5]$ has height $2$, or $1/(2\sqrt{x})$ blows up at $0$ with area $1$); for "nice" sets $B = I_1 \cup I_2$, $P(X \in B) = \int_B f_X(x)\,dx$.

## Act 2: Expectation, Variance & the Uniform Benchmark (L08 13:30–20:35, §3.1)
- Expectation: $\mathbb{E}[X] = \int_{-\infty}^\infty x f_X(x)\,dx$; freshman-physics **center of gravity** of the planar region beneath the density curve.
- Long-run frequency interpretation: repeat an experiment a "zillion times" with independent samples of $X$, sample average converges to $\mathbb{E}[X]$ (limit theorem preview).
- Expected Value Rule: $\mathbb{E}[g(X)] = \int_{-\infty}^\infty g(x) f_X(x)\,dx$ — compute directly from $f_X$ without finding the PDF of $g(X)$.
- Variance: $\operatorname{var}(X) = \mathbb{E}[(X - \mathbb{E}[X])^2] = \int_{-\infty}^\infty (x-\mu)^2 f_X(x)\,dx = \mathbb{E}[X^2] - (\mathbb{E}[X])^2$.
- Uniform$[a,b]$ meaning: every point has prob $0$, so uniformity means **any two subintervals of identical length $\delta$ carry identical probability**.
- Uniform PDF & Tsitsiklis's exam tip: $f_X(x) = \frac{1}{b-a}$ for $a \le x \le b$, and **$0$ otherwise** ("don't lose one point on the exam!").
- Uniform mean two ways: direct integral $\int_a^b x \frac{1}{b-a}\,dx = \frac{a+b}{2}$ vs. pure symmetry (center of gravity is the midpoint).
- Uniform variance & standard deviation: full calculus derivation $\operatorname{var}(X) = \frac{(b-a)^2}{12}$; $\sigma_X = \frac{b-a}{\sqrt{12}}$ shares the physical units of $X$ and scales linearly with width $b-a$.

## Act 3: The Unifying Cumulative Distribution Function (L08 20:35–27:35, §3.2)
- Motivation: avoid proving every theorem twice (sums vs. integrals) — one universal object for all random variables.
- Definition: $F_X(x) = P(X \le x)$ ("probability of falling to the left of $x$"): $\int_{-\infty}^x f_X(t)\,dt$ (continuous) or $\sum_{k \le x} p_X(k)$ (discrete).
- Uniform$[a,b]$ CDF: $0$ for $x<a$, linear ramp $\frac{x-a}{b-a}$ across $[a,b]$, $1$ for $x>b$.
- Derivative & corners: $f_X(x) = \frac{d}{dx} F_X(x)$ wherever differentiable; at corners ($x=a, b$), derivative is undefined and PDF endpoint value is ambiguous — yet changing a density at isolated points never changes any integral!
- Exact Tsitsiklis discrete board example: 3-point PMF with masses $1/6$ at $1$, $3/6$ at $2$, $2/6$ at $3$.
- **Question Hold #1** (L08 25:30): At the jump point $x=1$, is $F_X(1) = 0$ or $1/6$?
- Resolution & full staircase: $F_X(1) = 1/6$ because $F_X(x) = P(X \le x)$ is inclusive (right-continuity); flat at $1/6$, jumps $+3/6$ to $4/6$ at $x=2$, jumps $+2/6$ to $1$ at $x=3$.
- **Cotton-Paper Plate #2**: Universal CDF anatomy — non-decreasing, $\lim_{-\infty} = 0$, $\lim_{+\infty} = 1$, right-continuous; continuous RVs have continuous CDFs (no point masses $\implies$ no jumps), discrete RVs have staircases (jumps $=$ point masses).

## Act 4: Mixed Random Variables — Tsitsiklis's Coin & Wheel Game (L08 27:35–32:20, §3.2)
- Hybrid frontier: not every random variable is purely discrete or purely continuous.
- Tsitsiklis's exact game (L08 27:55): flip a fair coin — with prob $1/2$, get exact $0.5$ dollars; with prob $1/2$, enter a dark room and spin a Uniform$[0,1]$ wheel of fortune.
- Testing both definitions: NOT continuous since $P(X=0.5)=1/2>0$; NOT discrete since values cover continuous $[0,1]$ $\implies$ **mixed random variable**.
- Table of masses schematic: $0.5$ lb of mass crushed into zero space at $x=0.5$ plus $0.5$ lb spread uniformly at height $1/2$ across $[0,1]$.
- Impulse function remark: signals/systems students recognize $\frac{1}{2}\delta(x-0.5)$, yet probability doesn't need impulse calculus because the CDF handles it rigorously.
- Piecewise mixed CDF build: $0$ for $x<0$, slope $1/2$ from $(0,0)$ to $(0.5, 0.25)$, vertical jump $+0.5$ at $x=0.5$ to $(0.5, 0.75)$, slope $1/2$ from $(0.5, 0.75)$ to $(1,1)$, flat at $1$ for $x>1$.
- Direct probability reads from mixed CDF: $P(X \le 0.5) = 0.75$, $P(X < 0.5) = 0.25$, $P(X = 0.5) = F_X(0.5) - F_X(0.5^-) = 0.5$, $P(0.2 \le X \le 0.8) = 0.9 - 0.1 = 0.8$.
- Mixed expectation via total expectation: $\mathbb{E}[X] = \frac{1}{2}(0.5) + \frac{1}{2}\int_0^1 x\,dx = 0.5$.

## Act 5: Sculpting the Normal (Gaussian) Distribution (L08 32:20–41:35, §3.3)
- Why Normal reigns: CLT preview — any quantity formed as the sum of many tiny independent random contributions (e.g. aggregate noise) becomes approximately Normal.
- Binomial-to-Normal bridge: Binomial$(n,p)$ (sum of $n$ independent Bernoullis) morphing from discrete bars into a smooth Gaussian bell as $n$ grows.
- Sculpting $N(0,1)$ from $x^2/2$: parabola $x^2/2 \to -x^2/2 \to e^{-x^2/2}$ (rapid exponential tail decay).
- Normalizing constant $1/\sqrt{2\pi}$: classic double-integral polar-coordinate proof $I^2 = \int_0^{2\pi}\int_0^\infty e^{-r^2/2} r\,dr\,d\theta = 2\pi \implies I = \sqrt{2\pi}$.
- Standard Normal moments: $\mathbb{E}[Z] = 0$ by symmetry; $\operatorname{var}(Z) = 1$ via integration by parts.
- General Normal $N(\mu, \sigma^2)$: shift vertex to $\mu$, scale parabola width by $\sigma$, normalize height by $\frac{1}{\sqrt{2\pi}\sigma}$.
- **Question Hold #2** (L08 37:25): If $\sigma$ is very SMALL in $\frac{(x-\mu)^2}{2\sigma^2}$, does the bell get narrower or wider?
- Resolution & Linear Invariance: small $\sigma \implies$ steep parabola $\implies$ razor-narrow tall bell; for $Y = aX + b$, $\mathbb{E}[Y] = a\mu + b$ and $\operatorname{var}(Y) = a^2\sigma^2$ hold generally, while the special Normal fact is that $Y \sim \mathcal{N}(a\mu+b, a^2\sigma^2)$ (scaling units stretches the axis; adding $b$ shifts the bell).

## Act 6: Standardization, the $\Phi$ Table & Grand Unification (L08 41:35–50:28, §3.3)
- No closed-form antiderivative for $\int_{-\infty}^{\bar{x}} \frac{1}{\sqrt{2\pi}} e^{-t^2/2}\,dt \implies$ numerical table lookup.
- Why ONE table suffices: instead of printing infinite tables for all $(\mu, \sigma^2)$, tabulate only $\Phi(z) = P(Z \le z)$ for $Z \sim \mathcal{N}(0,1)$.
- Reading the $\Phi$ table (Tsitsiklis's exact entry): row `0.6`, column `.03` gives $\Phi(0.63) = 0.7357$; symmetry gives $\Phi(-z) = 1 - \Phi(z)$.
- **Cotton-Paper Plate #3**: Standardization $Z = \frac{X-\mu}{\sigma} \sim \mathcal{N}(0,1)$ — zero mean, unit variance (dividing by $\sigma$ divides variance by $\sigma^2$), Normal by linear invariance; $z$-score = number of standard deviations from the mean (e.g. quiz scores).
- Exact Tsitsiklis board problem (L08 46:30): $X \sim \mathcal{N}(\mu=2, \sigma^2=16)$ ($\sigma = 4$), rewriting $P(X \le 3) = P\!\left(\frac{X-2}{4} \le \frac{3-2}{4}\right) = P(Z \le 0.25)$.
- **Question Hold #3**: Companion drill on the same $X \sim \mathcal{N}(2, 16)$ — given $\Phi(0.50) = 0.6915$, what is $P(X \le 0)$?
- Completing the board lookup: $P(X \le 0) = 1 - 0.6915 = 0.3085$; and for Tsitsiklis's board problem, row `0.2`, column `.05` gives $P(X \le 3) = \Phi(0.25) = 0.5987$ (correcting YouTube auto-caption's misheard `0.987`).
- Closing panorama (L08 48:30–50:28): Full Chapter 2 (Discrete: $p_X$, $\sum$) vs. Chapter 3 (Continuous: $f_X$, $\int$) Rosetta Stone, opening the horizon directly to Lecture 9 (Joint PDFs and Conditional PDFs).
