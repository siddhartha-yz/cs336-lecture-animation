# Primary Source · MIT 6.041 / RES.6-012 — Introduction to Probability (Bertsekas & Tsitsiklis, 2nd Ed., 2008)
# Lecture 25: Classical Inference III — Hypothesis Testing (Prof. John Tsitsiklis, 52:07, Video ID: rYefUsYuEp0)
# Textbook Alignment: Bertsekas & Tsitsiklis (2008), Chapter 9 §9.4 ("Binary Hypothesis Testing" & "Significance Testing")
# Raw Transcript: local/transcripts/mit6041-l25/l25_classical_inference_3.en.txt (official MIT OCW English captions from rYefUsYuEp0.en.vtt)

## Act 1: Binary Hypothesis Testing, Likelihood Ratios & The Neyman–Pearson Lemma (L25 00:00–10:24, §9.4.1)
- **Opening & Course-Finale Tour (`00:00–01:17`)**: Wrapping up the MIT 6.041 semester with a sweeping tour of **hypothesis testing** — beginning with simple binary hypothesis testing (choosing between two completely specified models $H_0$ and $H_1$), progressing to composite significance tests ("Is my coin fair?", "Is my die fair?", "Is my PMF/PDF correct?"), and closing with sobering general reflections on statistical inference in science.
- **Classical Binary Setup — Null vs. Alternative (`01:17–02:03`)**:
  - In the **classical** (non-Bayesian) world, there are **no prior probabilities** on the two hypotheses $H_0$ and $H_1$.
  - Usually the two hypotheses are not symmetric: $H_0$ is the default or **null hypothesis** ("things are normal as expected"); $H_1$ is the **alternative hypothesis** (accepted if $H_0$ proves false).
- **Geometric Partition of Observation Space (`02:03–03:28`)**:
  - Performing the experiment yields an observation vector $X$ in the space of all possible measurements.
  - Every hypothesis test partitions this $X$-space into two complementary regions: a **Rejection Region** $R$ (reject $H_0$, accept $H_1$) and an **Acceptance Region** $R^c$ (accept / do not reject $H_0$).
  - Designing a hypothesis test splits into **two elements**: (1) deciding the **shape / structure** of the dividing boundary, and (2) deciding **where to place it** (the numerical threshold).
- **The Likelihood Ratio $L(x)$ (`03:28–04:51`, §9.4.1)**:
  - For two simple hypotheses, the optimal structure is governed by the **likelihood ratio**:
    - Discrete observations (PMFs):
      $$L(x) = \frac{p_X(x;\, H_1)}{p_X(x;\, H_0)}.$$
    - Continuous observations (PDFs):
      $$L(x) = \frac{f_X(x;\, H_1)}{f_X(x;\, H_0)}.$$
  - A large value of $L(x)$ means the observed data are far more plausible / better explained under $H_1$ than under $H_0$, supplying strong evidence to reject $H_0$.
- **Condensing Vector Data into a 1D Statistic & Critical Value $\xi$ (`04:51–05:45`, §9.4.1)**:
  - Committing to the Likelihood Ratio Test (LRT) condenses the multi-dimensional observation vector $X$ into a single scalar **statistic** $L(X)$ on the real line $\mathbb{R}$.
  - The high-dimensional geometry problem collapses to placing a single scalar threshold (**critical value**) $\xi$:
    $$\text{Reject } H_0 \text{ if } L(X) > \xi, \qquad \text{Accept } H_0 \text{ if } L(X) \le \xi.$$
- **False Rejection ($\alpha$, Type I Error) (`05:45–07:45`, §9.4.1)**:
  - The random variable $L(X)$ obeys one distribution under $H_0$ and a different distribution under $H_1$.
  - **False Rejection (Type I error probability)**:
    $$\alpha = \mathbb{P}\!\left(L(X) > \xi \;\middle|\; H_0\right) = \mathbb{P}(X \in R;\, H_0).$$
  - Standard convention fixes $\alpha$ to a small significance level (canonically $\alpha = 5\% = 0.05$), which uniquely locks $\xi$: we reject $H_0$ only if the observed data would have less than a $5\%$ chance of occurring when $H_0$ is true.
- **False Acceptance ($\beta$, Type II Error) & The $\alpha$–$\beta$ Trade-Off Curve (`07:45–09:13`, §9.4.1)**:
  - **False Acceptance (Type II error probability)**:
    $$\beta = \mathbb{P}\!\left(L(X) \le \xi \;\middle|\; H_1\right) = \mathbb{P}(X \notin R;\, H_1).$$
  - Fundamental trade-off: sliding $\xi$ rightward decreases $\alpha$ while increasing $\beta$; sliding $\xi$ leftward decreases $\beta$ while increasing $\alpha$.
  - Two trivial extremes: $\xi \to -\infty$ gives $(\alpha = 1, \beta = 0)$ (always reject $H_0$); $\xi \to +\infty$ gives $(\alpha = 0, \beta = 1)$ (never reject $H_0$). Sweeping $\xi$ traces a downward-bowing trade-off curve in the $(\alpha, \beta)$-plane; choosing $\alpha = 0.05$ pinpoints the corresponding $\beta$.
- **The Neyman–Pearson Lemma (`09:13–10:24`, §9.4.1)**:
  - Landmark optimality theorem of classical statistics (stated without proof in L25, proved in §9.4.1): **we cannot minimize $\alpha$ and $\beta$ simultaneously**, yet **every other partition of $X$-space achieves $(\alpha, \beta)$ pairs lying above or on the LRT trade-off curve!**
  - Formally: among all tests with false rejection probability $\le \alpha$, the Likelihood Ratio Test $L(X) > \xi$ achieves the **smallest possible** false acceptance probability $\beta$ (equivalently maximizing statistical power $1 - \beta$).

## Act 2: Normal Likelihood Ratio Tests — Mean Shift ($z$-Test / $t$-Test) vs. Variance Shift ($\chi^2$-Test) (L25 10:24–18:48, §9.4.1)
- **Example 1 · Testing Normal Means (`10:24–11:41`, §9.4.1)**:
  - Independent scalar measurements $X_1, \dots, X_n$ drawn from one of two Normal distributions sharing known variance $\sigma^2$ but different means:
    $$H_0: X_i \sim N(0, \sigma^2) \qquad \text{vs.} \qquad H_1: X_i \sim N(1, \sigma^2).$$
  - Because measurements are independent, the vector density is the product of individual Normal densities, turning the product of exponentials into an exponential of a sum:
    $$L(x) = \frac{\prod_{i=1}^n \frac{1}{\sqrt{2\pi}\sigma}\exp\!\left(-\frac{(x_i - 1)^2}{2\sigma^2}\right)}{\prod_{i=1}^n \frac{1}{\sqrt{2\pi}\sigma}\exp\!\left(-\frac{x_i^2}{2\sigma^2}\right)} = \exp\!\left(\frac{1}{\sigma^2}\sum_{i=1}^n x_i - \frac{n}{2\sigma^2}\right).$$
- **Logarithmic Monotonicity & The Sum Statistic (`11:41–12:56`, §9.4.1)**:
  - Because $L(x)$ is strictly increasing in $\sum_{i=1}^n x_i$, taking logarithms of $L(X) > \xi$ simplifies the LRT cleanly to:
    $$\sum_{i=1}^n X_i > \xi' \qquad \Longleftrightarrow \qquad \bar{X}_n = \frac{1}{n}\sum_{i=1}^n X_i > \gamma.$$
  - Condensing the $n$-dimensional data vector into the scalar **statistic** $S = \sum_{i=1}^n X_i$ makes intuitive sense: a large positive sum supports $H_1$ ($\mu = 1$).
- **Normal-Table Calibration ($z$-Test) & Unknown-Variance $t$-Test (`12:56–14:10`, §9.4)**:
  - Under $H_0$, $S = \sum_{i=1}^n X_i \sim N(0, n\sigma^2)$ (a general zero-mean Normal with variance $n\sigma^2$). Standardizing $Z = S / (\sqrt{n}\sigma) \sim N(0, 1)$ (standard Normal) and demanding $\mathbb{P}(S > \xi' \mid H_0) = \alpha = 0.05$ uses the standard Normal table $\Phi(z_{0.05}) = 0.95 \implies z_{0.05} \approx 1.645$, locking $\xi' = 1.645\sqrt{n}\sigma$ (**one-sided $z$-test**).
  - Textbook §9.4 connection: when $\sigma$ is unknown and replaced by the sample standard deviation $\hat{S}_n = \sqrt{\frac{1}{n-1}\sum_{i=1}^n (X_i - \bar{X}_n)^2}$, the standardized statistic $T = \frac{\bar{X}_n - \mu_0}{\hat{S}_n / \sqrt{n}}$ follows **Student's $t$-distribution** with $n - 1$ degrees of freedom (**$t$-test**), with heavier tails than $N(0, 1)$ for small $n$ and converging to $N(0, 1)$ as $n$ grows.
- **Example 2 · Testing Normal Variances (`14:10–16:13`, §9.4.1)**:
  - Two zero-mean Normal models with **different variances**:
    $$H_0: X_i \sim N(0, \sigma_0^2) \qquad \text{vs.} \qquad H_1: X_i \sim N(0, \sigma_1^2), \qquad \sigma_1^2 > \sigma_0^2.$$
  - Physical intuition: observations far from $0$ on **either** side (large positive or large negative) support the larger-variance $H_1$; observations clustered near $0$ support $H_0$.
  - **Question Hold #1 (`14:10–15:20`)**: After simplifying the vector Normal likelihood ratio via logarithms, which scalar statistic emerges from the optimal LRT — $\sum_{i=1}^n X_i$, $\sum_{i=1}^n X_i^2$, or $\max_i X_i$?
  - Exact LRT derivation (`14:52–15:37`):
    $$L(x) = \left(\frac{\sigma_0}{\sigma_1}\right)^n \exp\!\left(\frac{1}{2}\left(\frac{1}{\sigma_0^2} - \frac{1}{\sigma_1^2}\right)\sum_{i=1}^n x_i^2\right).$$
    Since $\left(\frac{\sigma_0}{\sigma_1}\right)^n$ is constant and $\frac{1}{\sigma_0^2} - \frac{1}{\sigma_1^2} > 0$, taking logarithms proves the optimal LRT rejects $H_0$ iff:
    $$\sum_{i=1}^n X_i^2 > \xi'.$$
- **Derived Distributions, Convolutions & The Chi-Square ($\chi_n^2$) Distribution (`16:13–18:11`, §9.4.1 + L10/L11 Callback)**:
  - Because $\sum_{i=1}^n X_i^2 \ge 0$, its null density is non-negative and right-skewed rather than a symmetric bell. To choose $\xi'$ so that $\mathbb{P}(\sum_{i=1}^n X_i^2 > \xi' \mid H_0) = \alpha = 0.05$, we need the distribution of $\sum_{i=1}^n X_i^2$ under $H_0$.
  - Explicit course synthesis (`16:56–18:11`): we know $X_i \sim N(0, \sigma_0^2)$ $\implies$ finding the PDF of $X_i^2$ is a **derived distribution** problem (L10) $\implies$ since $X_i^2$ are independent, finding the PDF of $\sum_{i=1}^n X_i^2$ is an $n$-fold **convolution** (L11)!
  - Rescaled as $\sum_{i=1}^n (X_i/\sigma_0)^2$, this closed-form density is the tabulated **chi-square ($\chi_n^2$) distribution** with $n$ degrees of freedom; reading off its 95th percentile fixes $\xi'$.
- **The Universal Three-Step Moral (`18:11–18:48`)**:
  1. The LRT structure determines the scalar **test statistic** and rejection-region shape.
  2. Solve a **derived-distribution problem** to find that statistic's probability distribution under $H_0$.
  3. Set the critical threshold $\xi'$ from the $\alpha$-tail of that null distribution.
- **Archival Cotton-Paper Plate #1 (`s16`, §9.4.1)**: *Binary Hypothesis Testing, Neyman–Pearson Lemma & Normal LRT Codex (§9.4.1)*.

## Act 3: Composite Significance Testing, The 1,000-Flip Coin Test, p-Values & Popperian Falsification (L25 18:48–28:38, §9.4.2)
- **Composite Alternatives — "Is My Coin Fair?" (`18:48–20:08`, §9.4.2)**:
  - Null hypothesis $H_0$: the coin is fair ($p = 1/2$).
  - Alternative hypothesis $H_1$: the coin is NOT fair ($p \ne 1/2$). Crucially, $H_1$ is **composite** — it bundles infinitely many alternatives ($p = 0.6$, $p = 0.51$, $p = 0.48$, ...), so no single binary likelihood ratio $L(x)$ exists.
- **The 1,000-Coin-Flip Board Experiment (`20:08–21:24`, §9.4.2)**:
  - Exact lecture data: toss the coin **$n = 1{,}000$ times** and observe **$S = 472$ heads** (deviation $|472 - 500| = 28$).
  - Rather than inspecting the raw 1,000-bit sequence `H, T, H, ...`, symmetry, intuition, and statistical artistry condense the data into the scalar statistic $S =$ total number of heads.
- **Two-Sided Outlier Rejection Region & Significance Level $\alpha = 5\%$ (`21:24–23:25`, §9.4.2)**:
  - Under $H_0$, $\mathbb{E}[S] = n/2 = 500$. Extreme deviations on **either** side signal an outlier:
    $$\text{Reject } H_0 \quad \text{if} \quad \left|S - \frac{n}{2}\right| > \xi.$$
  - Set significance level $\alpha = 5\%$ (equivalently $95\%$ acceptance region):
    $$\mathbb{P}\!\left(\left|S - 500\right| > \xi \;\middle|\; H_0\right) = 0.05 \quad \Longleftrightarrow \quad \mathbb{P}\!\left(\left|S - 500\right| \le \xi \;\middle|\; H_0\right) = 0.95.$$
- **Exact CLT Calculation — Threshold $\xi \approx 31$ vs. Observed $28$ (`23:25–25:20`, §9.4.2)**:
  - Under $H_0$, $S \sim \text{Binomial}(1000, 1/2)$, so $\mathbb{E}[S] = 500$ and $\sigma_S = \sqrt{n p (1-p)} = \sqrt{1000 \cdot \frac{1}{4}} = \sqrt{250} \approx 15.811$.
  - By the **Central Limit Theorem**, $Z = (S - 500)/\sigma_S \approx N(0, 1)$. For two-sided $\alpha = 5\%$ ($2.5\%$ in each tail), $\Phi(1.96) = 0.975$, locking Tsitsiklis's exact board threshold:
    $$\xi = 1.96 \times \sqrt{250} \approx 30.99 \approx 31.$$
  - Because observed distance $|472 - 500| = 28 < 31$ ($472 \in [469, 531]$), the reading is NOT an outlier at $5\%$ — we **do not reject $H_0$**.
- **The p-Value — Continuous Measure of Surprise (§9.4.2)**:
  - Rather than reporting only a binary reject/fail-to-reject verdict at a pre-chosen $\alpha$, textbook §9.4.2 defines the **p-value** as the probability under $H_0$ of observing a test statistic at least as extreme as the observed value — equivalently, the **smallest significance level $\alpha$ at which $H_0$ would be rejected**.
  - On Tsitsiklis's $472$-heads sample: $z_{\text{obs}} = \frac{|472 - 500|}{\sqrt{250}} \approx 1.771$, yielding two-sided $p\text{-value} = 2\bigl(1 - \Phi(1.771)\bigr) \approx 0.077$ ($7.7\%$). Since $0.077 > 0.05$, $H_0$ is not rejected at $\alpha = 5\%$, though it would be rejected at $\alpha = 10\%$.
- **Question Hold #2 (`25:20–27:16`)**: After obtaining $472$ heads ($|472 - 500| = 28 < 31$, $p\text{-value} \approx 7.7\%$) and not rejecting $H_0$, what can we conclude — that we proved $p = 1/2$ with 95% probability, that the data are compatible with $H_0$ without falsifying it, or that $p = 0.50001$ is ruled out?
- **Why "Not Rejected" Instead of "Accepted" (`25:20–27:16`)**:
  - Data can NEVER prove $H_0$ true! "Not rejected" means only that the observed data are compatible with $H_0$, leaving $H_0$ alive.
  - Multiple hidden ways $H_0$ can still be false: (1) tiny bias such as $p = 0.50001$ (completely invisible in $1{,}000$ flips); (2) sheer luck from a biased coin landing near $500$; (3) hidden violations of independence across flips!
- **The Logic of Science & Popperian Falsification — Speed of Light (`27:16–28:38`)**:
  - Tsitsiklis's vivid scientific analogy: science proceeds asymmetrically! We maintain a default theory — e.g., **the speed of light is constant** — and hunt for experimental evidence that violates it. No amount of agreeing experiments ever *proves* the theory true, whereas decisive contradictory data *falsify* it and demand a new theory. We keep working with $H_0$, always "with a grain of salt."

## Act 4: Testing Discrete PMFs — Fair Die & Pearson's Chi-Square Goodness-of-Fit (L25 28:38–36:33, §9.4.2)
- **Fair Die Hypothesis Setup (`28:38–29:55`)**:
  - Null hypothesis $H_0$: each of the six faces $i \in \{1, \dots, 6\}$ has equal probability $p_i = 1/6$, AND successive rolls are statistically independent.
  - Roll the die $n$ times and record observed face counts $N_1, N_2, \dots, N_6$ ($\sum_{i=1}^6 N_i = n$).
- **Expected vs. Observed Counts (`29:55–30:55`)**:
  - Under $H_0$, expected count for face $i$ is $\mathbb{E}[N_i] = n p_i$ ($n/6$ for a fair die). Randomness means $N_i$ will fluctuate around $n p_i$; large collective departure across faces signals $H_0$ is false.
- **Pearson's Chi-Square Statistic $T$ (`30:55–32:38`, §9.4.2)**:
  - Condense the count vector $(N_1, \dots, N_m)$ into the famous scalar goodness-of-fit statistic:
    $$T = \sum_{i=1}^{m} \frac{(N_i - n p_i)^2}{n p_i}.$$
  - Why divide each squared deviation by $n p_i$? Tsitsiklis notes (`31:25–31:59`) it is justified by generalized likelihood ratios and Taylor-series approximations — and intuitively puts bins of different expected sizes on equal variance-scaled footing (since $\mathrm{var}(N_i) = n p_i (1 - p_i) \approx n p_i$ for small $p_i$).
  - Choosing $T$ fixes the shape of the rejection region ($T > \xi$); calibrating $\xi$ again requires $\mathbb{P}(T > \xi \mid H_0) = \alpha = 0.05$.
- **Null Distribution of $T$ — Binomial $\to$ Normal $\to$ Chi-Square ($\chi^2_{m-1}$) (`32:38–35:20`, §9.4.2)**:
  - Each count $N_i \sim \text{Binomial}(n, p_i)$ is approximately Normal for large $n$; subtracting $n p_i$, squaring, scaling by $n p_i$, and summing across all $m$ categories produces a challenging derived-distribution problem.
  - Because the $m$ counts satisfy one linear constraint $\sum_{i=1}^m N_i = n$, one degree of freedom disappears, and for large $n$ the statistic $T$ follows the tabulated **chi-square distribution $\chi^2_{m-1}$** with $m - 1$ degrees of freedom (e.g., $\chi^2_5$ for a 6-sided die). Reading off the 95th percentile from $\chi^2$ tables sets $\xi$.
- **General PMF Verification Frame (`35:20–36:33`)**:
  - Viewing one die roll as a discrete random variable $X$ with hypothesized PMF $(p_1, \dots, p_m)$ elevates the die test into a universal tool for **"Is my PMF correct?"** — handling arbitrary nonuniform discrete distributions with zero change to the formula $T$.
- **Archival Cotton-Paper Plate #2 (`s32`, §9.4.2)**: *Composite Significance Testing, CLT Coin Test, Falsification & Pearson Chi-Square Codex (§9.4.2)*.

## Act 5: Testing Continuous PDFs — Quiz Histograms vs. The Kolmogorov–Smirnov Test (L25 36:33–44:57, §9.4.2)
- **Continuous Goodness-of-Fit — "Is My PDF Correct?" (`36:33–37:13`)**:
  - Suppose $H_0$ posits a continuous probability density $f(x)$ (such as a specific Normal distribution) and we collect continuous observations $X_1, \dots, X_n$. How can we test whether the data match $f(x)$?
- **Approach 1 · Discretization & Quiz Histograms (`37:13–38:55`)**:
  - Partition the real line into bins and count how many observations land in each bin to form a **histogram** ("like the very familiar histograms that you see after each one of our quizzes").
  - Under $H_0$, compute each bin's theoretical probability $p_i = \int_{\text{bin } i} f(x)\,dx$, expected count $n p_i$, and apply Pearson's $\chi^2$ sum of scaled squared discrepancies!
- **The Bin-Width Dilemma (`38:55–39:56`)**:
  - Histograms force an awkward, arbitrary bin-size choice:
    - **Too narrow**: mostly empty $0$-count bins and scattered $1$-count bins (noisy and unreliable).
    - **Too wide**: blocky coarsening that discards real distributional detail.
  - Motivating question: is there a clean test for continuous distributions that **never creates bins at all**?
- **Approach 2 · Pivoting from PDFs to the Empirical CDF $\hat{F}_n(x)$ (`39:56–42:16`)**:
  - Compare **Cumulative Distribution Functions** instead of densities!
  - Plot the smooth theoretical CDF $F(x)$ under $H_0$ (e.g., standard Normal CDF $\Phi(x)$).
  - Construct the **empirical CDF** directly from the data:
    $$\hat{F}_n(x) = \frac{1}{n}\sum_{i=1}^{n} \mathbf{1}_{\{X_i \le x\}} = \text{fraction of data points } \le x.$$
  - Tsitsiklis's pointwise LLN intuition (`40:46–42:16`): under $N(0, 1)$, the fraction of data below $0$ has expectation $1/2 = \Phi(0)$; the fraction below $1$ has expectation $\Phi(1)$; the fraction below $2$ has expectation $\Phi(2)$. For large $n$, $\hat{F}_n(x)$ must stay very close to $F(x)$ everywhere!
- **The Kolmogorov–Smirnov Statistic $D_n$ & Exact $1.36 / \sqrt{n}$ Threshold (`42:16–44:15`)**:
  - Measure overall discrepancy by the **maximum vertical gap** across all $x \in \mathbb{R}$:
    $$D_n = \sup_{x \in \mathbb{R}} \left|\hat{F}_n(x) - F(x)\right|.$$
  - Reject $H_0$ if $D_n > \xi$; do not reject if $D_n \le \xi$.
  - Deep asymptotic theory yields a remarkably clean, universal **distribution-free** tabulated critical threshold at $\alpha = 5\%$ (Tsitsiklis's exact board formula, `43:36`):
    $$\xi_{0.05} = \frac{1.36}{\sqrt{n}}.$$
- **Question Hold #3 (`43:36–44:15`)**: Using the K-S $5\%$ threshold $\xi = 1.36 / \sqrt{n}$, if $n = 100$ gives $\xi = 0.136$ and you quadruple the sample size to $n = 400$, what does the new $5\%$ threshold become — $0.068$ (halved), $0.034$ (quartered), or unchanged at $0.136$?
- **High-Water Mark of Classical Goodness-of-Fit (`44:15–44:57`)**:
  - Resolving Q3 ($0.068$: $1.36 / \sqrt{400} = 1.36 / 20 = 0.068$, reflecting universal $1/\sqrt{n}$ concentration). Observing the progression across Lecture 25: from exact Neyman–Pearson optimality to increasingly creative, somewhat ad-hoc discrepancy measures between theory and empirical data.

## Act 6: Modern Statistical Frontiers, Publication Bias, P-Hacking & MIT 6.041 Course Finale (L25 44:57–52:07)
- **Four Modern Frontiers Beyond 6.041 (`44:57–48:03`)**:
  1. **Nonparametric Density Estimation (`45:33–46:14`)**: Rather than yes/no testing a known PDF, estimate an unknown PDF directly from data — forming histograms, fitting smooth curves, and using mathematical theory to choose optimal bin widths and smoothing bandwidths as a function of $n$.
  2. **Real-Time Signal Processing (`46:14–46:50`)**: Performing inference that is not only statistically accurate, but computationally fast — continuously processing streaming real-time data to revise estimates and decisions on the fly.
  3. **Model & Explanatory-Variable Selection (`46:50–47:24`)**: In regression, systematically choosing which explanatory features to include — e.g., deciding whether to predict $Y$ from $X$ or from $X^2$.
  4. **High-Dimensional "Big Data" Statistics (`47:24–48:03`)**: Massive modern data volumes paired with huge parameter spaces and strict computational constraints, requiring simple yet theoretically reliable algorithms.
- **Ioannidis & Publication Bias — "Why Most Published Research Findings Are False" (`48:03–49:55`)**:
  - Tsitsiklis cites John Ioannidis's landmark 2005 paper *"Why Most Published Research Findings Are False"* (~1,000+ citations by 2010) to warn how real-world statistics in medicine and psychology frequently go awry.
  - **Publication (File-Drawer) Bias (`49:19`)**: Suppose $H_0$ is "this drug has no effect." If your experiment fails to reject $H_0$, *"you just go home and cry"* — nothing is published. If the $5\%$ false-rejection fluke happens by accident, you get excited and publish! Selective publication fills the scientific literature with ungrounded false positives.
- **Question Hold #4 (`49:55–50:45`, Multiple-Testing Explosion)**: Suppose $H_0$ is true for all $20$ candidate drugs tested independently at $\alpha = 5\%$ each. What is the probability that **at least one** test falsely rejects $H_0$ by chance alone — $5\%$, $1 - 0.95^{20} \approx 64\%$, or $0\%$?
- **Multiple Testing — 1,000 Tests at $\alpha = 5\%$ (`49:55–50:45`)**:
  - Resolving Q4: $1 - (1 - 0.05)^{20} = 1 - 0.95^{20} \approx 64.2\%$!
  - Tsitsiklis's exact board scale (`49:55–50:31`): run **$1{,}000$ different tests** each with a $5\%$ false-rejection rate and publish only the hits — roughly $50$ tests look "statistically significant" purely by chance ($1 - 0.95^{1000} \approx 100\%$), destroying the $5\%$ error guarantee across the collection!
- **Data Snooping (HARKing) — Hypothesis First, Data Second (`50:45–51:35`)**:
  - Tsitsiklis's non-negotiable scientific discipline: **first choose your hypothesis, THEN collect your data, THEN run the test!**
  - Fatal mistake: inspect a huge dataset first, hunt across $100$ features until something looks abnormal by chance, and then run a hypothesis test asking "is this abnormality present?" Of course the test says YES — you selected the hypothesis specifically because of the random fluctuation already sitting inside the data!
- **Course-Finale Philosophical Synthesis — Probability vs. Statistics (`51:35–52:07`)**:
  - Tsitsiklis's iconic farewell contrast: *"While the world of probability is really beautiful and solid — you have your axioms, every question has a unique answer that by now all of you can find in a very reliable way — statistics is a dirty and difficult business. And that's why the subject is not over."*
- **Archival Cotton-Paper Plate #3 (`s47`, §9.4 & Epilogue)**: *Continuous Goodness-of-Fit (K-S $1.36/\sqrt{n}$), The Three Replication Traps & Probability-versus-Statistics Synthesis Codex*.
- **MIT 6.041 Grand Constellation Finale (`s48`)**: Uniting all 25 lectures of MIT 6.041 — from probability axioms, conditioning, and Bayes' rule, through derived distributions, convolutions, transforms, Markov chains, LLN, and CLT, to Bayesian Estimation (MAP/LMS/LLMS) and Classical Inference (MLE, Confidence Intervals, Hypothesis Testing).
