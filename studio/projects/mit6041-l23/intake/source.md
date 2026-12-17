# Primary Source · MIT 6.041 / RES.6-012 — Introduction to Probability (Bertsekas & Tsitsiklis, 2nd Ed., 2008)
# Lecture 23: Classical Statistical Inference I (Prof. John Tsitsiklis, 49:32, Video ID: 4UJc0S8APm4)
# Textbook Alignment: Bertsekas & Tsitsiklis (2008), Chapter 9 §9.1 ("Classical Parameter Estimation")
# Raw Transcript: local/transcripts/mit6041-l23/l23_classical_inference_1.en.txt (official MIT OCW English captions from 4UJc0S8APm4.en.vtt)

## Act 1: Classical Foundations & The Maximum Likelihood Principle (L23 00:00–09:40, §9.1)
- **Opening Roadmap — Statistics Without Priors (`00:22–01:20`)**:
  - For the final three lectures of 6.041 (Lectures 23–25), we switch to **classical (non-Bayesian) statistics**: doing statistical inference when we do NOT have — or refuse to assume — a prior distribution on the unknown parameters.
  - Today's agenda focuses on **parameter estimation** (leaving hypothesis testing for Lectures 24–25):
    1. One generic estimation engine: the **Maximum Likelihood (ML) method**;
    2. The most common estimation problem in practice: estimating the **mean** of a distribution (the sample mean);
    3. **Confidence intervals**: building an interval around our estimate and carefully pinning down what a "95% confidence" statement genuinely means.
- **The Big Classical Framework & Semicolon Notation (`01:20–02:57`, §9.1)**:
  - Structurally the physical picture mirrors the Bayesian diagram: an unknown parameter $\theta$ enters a measuring device with random noise, producing observation $X$ whose distribution depends on $\theta$.
  - **The foundational shift**: here lowercase $\theta$ is just a **fixed deterministic real number** (a constant) — NOT a random variable! It has no prior probability distribution; there is nothing random about $\theta$, we simply do not know its numerical value.
  - **Semicolon notation (`02:00–02:45`)**: because conditional distributions $p_{X|\Theta}(x|\theta)$ require *two* random variables (conditioning one RV on another), classical statistics replaces the conditioning bar `|` with a **semicolon** `;`:
    $$p_X(x; \theta) \quad \text{(discrete } X\text{)} \qquad \text{or} \qquad f_X(x; \theta) \quad \text{(continuous } X\text{)}.$$
  - Concrete example from Tsitsiklis: $X \sim \mathcal{N}(\theta, 1)$ — a Normal distribution with known variance $1$ and unknown deterministic mean $\theta$.
- **Vector Generality & The Candidate-Model Family (`02:57–04:00`, §9.1)**:
  - Although we write compact symbols $X$ and $\theta$, everything generalizes identically when $X = (X_1, \dots, X_n)$ is a vector of $n$ measurements and $\theta = (\theta_1, \dots, \theta_m)$ is a vector of multiple unknown parameters.
  - Mathematically, refusing a prior on $\theta$ means we live not in one single joint probability space over $(\Theta, X)$, but across a **family of candidate probabilistic models** indexed by $\theta$ — a Normal with this mean, a Normal with that mean, a Normal with another mean — and we use data $X$ to figure out which model generated reality.
- **Simple vs. Composite Model Families (`04:00–05:09`)**:
  - Tsitsiklis illustrates model-family structure with two coin-bias discrimination examples (previewing Lectures 24–25 hypothesis testing):
    1. **Two specific candidate models**: a coin has unknown bias either $\theta = 1/2$ or $\theta = 3/4$; we flip it a few times to choose between two isolated models.
    2. **One specific model vs. a composite family**: Hypothesis 1 says the coin is unbiased ($\theta = 1/2$, one exact model), while Hypothesis 2 says the coin is biased ($\theta \neq 1/2$, infinitely many models $\theta = 0.6, 0.7, 0.8, \dots$).
  - Today we leave discrete hypothesis testing for next time and concentrate squarely on **continuous parameter estimation**.
- **The Estimator Box & Randomness of $\hat{\Theta}_n$ (`05:09–06:25`, §9.1)**:
  - Our job is to design a data-processing box — an **estimator** $\hat{\Theta}_n = g(X_1, \dots, X_n)$.
  - Even though true $\theta$ is deterministic, the estimator $\hat{\Theta}_n$ is unmistakably a **random variable** because it is a function of the random data $X$!
  - Because the distribution of $X$ depends on the true $\theta$, the sampling distribution of $\hat{\Theta}_n$ ALSO depends on $\theta$. Our goal is to design $\hat{\Theta}_n$ so the estimation error $\hat{\Theta}_n - \theta$ stays small under *every* possible value of $\theta$.
- **The Maximum Likelihood (ML) Principle (`06:25–07:20`, §9.1)**:
  - Observe concrete data $x$. For every candidate value of $\theta$, evaluate the **likelihood** $p_X(x; \theta)$ (discrete $X$) or $f_X(x; \theta)$ (continuous $X$) — measuring how probable (or high-density) the actually observed data $x$ would be under that candidate $\theta$.
  - **Maximum Likelihood Estimate (MLE)**: choose the parameter value $\hat{\theta}_{\text{ML}}$ that makes the observed data $x$ **most likely** to have occurred:
    $$\hat{\theta}_{\text{ML}} = \arg\max_{\theta}\, p_X(x; \theta) \qquad \text{or} \qquad \hat{\theta}_{\text{ML}} = \arg\max_{\theta}\, f_X(x; \theta).$$
- **MLE vs. Bayesian MAP — Reversed Roles & Bayes' Rule (`07:20–08:40`, §9.1)**:
  - Compare Classical MLE against Bayesian Maximum A Posteriori (MAP) estimation from Lecture 21:
    - Classical MLE maximizes $p_X(x; \theta)$ (likelihood of $X$ for candidate $\theta$).
    - Bayesian MAP maximizes $p_{\Theta|X}(\theta | x)$ (posterior probability of $\Theta$ given $X = x$) — syntactically reversing the roles of $X$ and $\theta$!
  - Expanding Bayesian posterior via Bayes' rule:
    $$p_{\Theta|X}(\theta \mid x) = \frac{p_\Theta(\theta)\,p_{X|\Theta}(x \mid \theta)}{p_X(x)}.$$
  - Because the normalizing denominator $p_X(x)$ does NOT depend on $\theta$, maximizing the posterior over $\theta$ reduces identically to maximizing the numerator $p_\Theta(\theta)\,p_{X|\Theta}(x \mid \theta)$.
- **MLE as Flat-Prior Bayesian MAP (`08:40–09:40`, §9.1)**:
  - Compare the two numerators: Bayesian MAP maximizes $p_\Theta(\theta)\,p_{X|\Theta}(x \mid \theta)$, whereas Classical MLE maximizes $p_X(x; \theta)$ alone.
  - Whenever the prior $p_\Theta(\theta)$ is **constant (uniform)** over all candidate values of $\theta$, it pulls out of the maximization and **MLE coincides identically with Bayesian MAP**! Thus MLE can be interpreted as what a Bayesian would compute with a completely flat (uniform) prior.

## Act 2: Exponential Rate MLE, Bias & Consistency (L23 09:40–21:35, §9.1)
- **Tsitsiklis's Worked MLE Example — i.i.d. Exponential($\theta$) (`09:40–11:05`, §9.1)**:
  - Let $X_1, \dots, X_n$ be independent, identically distributed $\mathrm{Exponential}(\theta)$ random variables with scalar unknown rate parameter $\theta > 0$, each having continuous PDF $f_{X_i}(x_i; \theta) = \theta e^{-\theta x_i}$ for $x_i \ge 0$.
  - Generalizing MLE to continuous data by substituting joint PDF for PMF (and emphasizing that writing "for a given $\theta$" means evaluating the family density at $\theta$, NOT conditioning on a random variable): by independence, the joint likelihood is
    $$f_X(x_1, \dots, x_n; \theta) = \prod_{i=1}^n \theta e^{-\theta x_i} = \theta^n \exp\!\left(-\theta \sum_{i=1}^n x_i\right).$$
- **The Log-Likelihood Calculus Trick (`11:05–12:35`, §9.1)**:
  - Because $\ln(\cdot)$ is strictly increasing, maximizing $f_X(x; \theta)$ over $\theta > 0$ is equivalent to maximizing the **log-likelihood**, turning a product into a clean sum:
    $$\ln f_X(x_1, \dots, x_n; \theta) = n\ln\theta - \theta \sum_{i=1}^n x_i.$$
  - Differentiate with respect to $\theta$ and set to zero:
    $$\frac{d}{d\theta}\!\left(n\ln\theta - \theta \sum_{i=1}^n x_i\right) = \frac{n}{\theta} - \sum_{i=1}^n x_i = 0 \implies \hat{\theta}_{\text{ML}} = \frac{n}{\sum_{i=1}^n x_i} = \frac{1}{\frac{1}{n}\sum_{i=1}^n x_i}.$$
  - Sanity check (`12:04–12:35`): the mean of an $\mathrm{Exponential}(\theta)$ distribution is $1/\theta$, so $\theta$ is the reciprocal of the mean — estimating $\theta$ by the reciprocal of the sample mean makes immediate intuitive sense!
- **Concrete Estimate vs. Abstract Estimator & Subscripted Expectation $\mathbb{E}_\theta[\cdot]$ (`12:35–16:57`, §9.1)**:
  - Lowercase $\hat{\theta}_{\text{ML}} = n / \sum_{i=1}^n x_i$ is an equality of **numbers** after observing data; uppercase $\hat{\Theta}_n = n / \sum_{i=1}^n X_i$ is an equality of **random variables** defining the estimator box.
  - Evaluating estimator quality: since $\hat{\Theta}_n$ fluctuates above and below $\theta$ from sample to sample, a natural wish is no systematic error — **unbiasedness**:
    $$\mathbb{E}_\theta[\hat{\Theta}_n] = \theta \qquad \text{for every possible value of } \theta,$$
    where the **bias** is defined as $b_\theta(\hat{\Theta}_n) = \mathbb{E}_\theta[\hat{\Theta}_n] - \theta$.
  - **Why the subscript $\theta$ in $\mathbb{E}_\theta[\hat{\Theta}_n]$ matters (`14:41–16:57`)**: $\mathbb{E}_\theta[\hat{\Theta}_n] = \int \hat{\theta}\, f_{\hat{\Theta}}(\hat{\theta}; \theta)\,d\hat{\theta}$. Because the distribution of $X$ depends on true $\theta$, the distribution of $\hat{\Theta}_n = g(X)$ ALSO depends on $\theta$; we are evaluating the expectation inside candidate model $\theta$, and demanding zero bias regardless of which model $\theta$ is true!
- **Question Hold #1 (`16:57–17:45`, Exponential MLE Bias at $n = 1$)**:
  - Is the Exponential MLE $\hat{\Theta}_n = n / \sum_{i=1}^n X_i$ unbiased? Take Tsitsiklis's sharpest diagnostic test: sample size $n = 1$, so $\hat{\Theta}_1 = 1/X_1$, where $X_1 \sim \mathrm{Exponential}(\theta)$ has density $f_{X_1}(x; \theta) = \theta e^{-\theta x}$ with non-zero height $\theta$ right at $x = 0$. What is the exact expected value $\mathbb{E}_\theta[1/X_1]$: equal to $\theta$, strictly less than $\theta$, or infinite ($+\infty$)?
- **Resolution — Infinite Bias at $n=1$ & Asymptotic Unbiasedness (`17:27–18:34`, §9.1)**:
  - **Infinite ($+\infty$)!** Because $X_1$ places substantial density right near $0$, $1/X_1$ has a heavy upper tail:
    $$\mathbb{E}_\theta\!\left[\frac{1}{X_1}\right] = \int_0^\infty \frac{1}{x}\,\theta e^{-\theta x}\,dx = +\infty$$
    (near $0$, $\theta e^{-\theta x} \approx \theta$ and $\int_0^1 \frac{dx}{x}$ diverges logarithmically!).
  - More generally (for $n \ge 2$, using the Erlang/Gamma sum $S_n = \sum_{i=1}^n X_i$), $\mathbb{E}_\theta[\hat{\Theta}_n] = \frac{n}{n-1}\theta > \theta$: strictly biased upward for every finite $n$, yet $\frac{n}{n-1}\theta \to \theta$ as $n \to \infty$!
  - **Key lesson**: Maximum Likelihood Estimators are **in general biased** at finite $n$, but under mild regularity conditions they are **asymptotically unbiased** ($\lim_{n\to\infty} \mathbb{E}_\theta[\hat{\Theta}_n] = \theta$).
- **Consistency — Convergence in Probability (`18:34–19:45`, §9.1)**:
  - A fundamental asymptotic desideratum: given arbitrarily many independent observations ($n \to \infty$), the estimator should lock onto the true parameter $\theta$.
  - Using the convergence notion mastered in 6.041 (convergence in probability, as in the pollster problem): a sequence of estimators $\hat{\Theta}_n$ is **consistent** if for every $\theta$ and every $\varepsilon > 0$,
    $$\lim_{n\to\infty} P_\theta\!\left(|\hat{\Theta}_n - \theta| \ge \varepsilon\right) = 0 \qquad \bigl(\hat{\Theta}_n \xrightarrow{P} \theta\bigr).$$
  - Under mild conditions with i.i.d. data, Maximum Likelihood Estimators are **consistent**.
- **Proving Consistency of the Exponential MLE via WLLN (`19:45–21:35`, §9.1)**:
  - Rewrite $\hat{\Theta}_n = \left(\frac{1}{n}\sum_{i=1}^n X_i\right)^{-1}$.
  - By the **Weak Law of Large Numbers**, the sample mean converges in probability to the true mean:
    $$\frac{1}{n}\sum_{i=1}^n X_i \xrightarrow{P} \mathbb{E}_\theta[X_1] = \frac{1}{\theta}.$$
  - Just as reciprocals of convergent real numbers converge to the reciprocal limit (and carefully noting that convergence in probability is subtler than deterministic sequences, yet still preserves continuous transformations away from zero — continuous mapping),
    $$\hat{\Theta}_n = \frac{1}{\frac{1}{n}\sum_{i=1}^n X_i} \xrightarrow{P} \frac{1}{1/\theta} = \theta \qquad (\forall\, \theta > 0).$$
- **Cotton-Paper Plate #1 (`§9.1`)**: *Classical Foundations, MLE vs. MAP & The Exponential Rate Codex* (Semicolon family $f_X(x;\theta)$ vs. Bayesian bar, MLE = flat-prior MAP, Exponential log-likelihood $\hat{\Theta}_n = n/\sum X_i$, $n=1$ infinite bias $\mathbb{E}_\theta[1/X_1] = \infty$ vs. asymptotic unbiasedness, and WLLN consistency proof).

## Act 3: Mean Squared Error, Bias–Variance Tradeoff & Classic MLE Gallery I (L23 21:35–26:28 + B&T §9.1)
- **Mean Squared Error & The Bias–Variance Decomposition (`21:35–24:26`, §9.1)**:
  - Moving from qualitative properties (unbiasedness, consistency) to a quantitative error metric: for any fixed true $\theta$, define the **Mean Squared Error (MSE)**:
    $$\mathrm{MSE}_\theta(\hat{\Theta}_n) = \mathbb{E}_\theta\!\left[(\hat{\Theta}_n - \theta)^2\right].$$
  - Apply the universal second-moment identity $\mathbb{E}[Y^2] = \mathrm{var}(Y) + (\mathbb{E}[Y])^2$ to the estimation error $Y = \hat{\Theta}_n - \theta$:
    $$\mathbb{E}_\theta\!\left[(\hat{\Theta}_n - \theta)^2\right] = \mathrm{var}_\theta(\hat{\Theta}_n - \theta) + \left(\mathbb{E}_\theta[\hat{\Theta}_n - \theta]\right)^2.$$
  - Because $\theta$ is a deterministic constant in classical statistics, subtracting $\theta$ leaves variance unchanged: $\mathrm{var}_\theta(\hat{\Theta}_n - \theta) = \mathrm{var}_\theta(\hat{\Theta}_n)$, while $\mathbb{E}_\theta[\hat{\Theta}_n - \theta] = b_\theta(\hat{\Theta}_n)$ is the **bias**! Thus:
    $$\mathrm{MSE}_\theta(\hat{\Theta}_n) = \mathrm{var}_\theta(\hat{\Theta}_n) + b_\theta(\hat{\Theta}_n)^2.$$
  - When an estimator is unbiased ($b_\theta = 0$), its MSE equals its variance alone; in general, small MSE requires controlling BOTH variance and squared bias simultaneously.
- **Tsitsiklis's Constant-100 Counterexample (`24:26–25:57`, §9.1)**:
  - Suppose $X_i \sim \mathcal{N}(\theta, 1)$ with unknown mean $\theta$, and consider the "very dumb" constant estimator $\hat{\Theta} \equiv 100$ that completely ignores all data and always reports `100`!
  - Its **variance is identically zero**: $\mathrm{var}_\theta(\hat{\Theta}) = 0$ (zero randomness!).
  - Yet its **bias is $100 - \theta$**, so when true $\theta = 0$, $b_0(\hat{\Theta})^2 = 100^2 = 10{,}000$ — a catastrophic MSE!
- **The Bias–Variance Tradeoff & Course Scope (`25:57–26:28`, §9.1)**:
  - Moral of the constant-100 example: you can easily drive variance to zero by ignoring data, paying an unbearable price in bias; conversely, insisting rigidly on zero bias can inflate variance. Delicate bias–variance tuning belongs to advanced statistics courses; in 6.041 we master two core pillars: **Maximum Likelihood** and the **Sample Mean**.
- **Classic MLE Showcase I — Coin Bias / $\mathrm{Bernoulli}(\theta)$ (B&T §9.1)**:
  - Let $X_1, \dots, X_n$ be i.i.d. $\mathrm{Bernoulli}(\theta)$ with $k = \sum_{i=1}^n x_i$ heads in $n$ flips.
  - Likelihood: $p_X(x; \theta) = \theta^k (1 - \theta)^{n - k}$; log-likelihood: $\ell(\theta) = k\ln\theta + (n - k)\ln(1 - \theta)$.
  - Setting $\ell'(\theta) = \frac{k}{\theta} - \frac{n - k}{1 - \theta} = 0$ gives $k(1 - \theta) = (n - k)\theta \implies \hat{\theta}_{\text{ML}} = \frac{k}{n}$ (sample frequency $\hat{\Theta}_{\text{ML}} = \frac{1}{n}\sum_{i=1}^n X_i$).
  - Properties: strictly **unbiased** ($\mathbb{E}_\theta[\hat{\Theta}_{\text{ML}}] = \theta$), **consistent** (by WLLN), and $\mathrm{MSE}_\theta(\hat{\Theta}_{\text{ML}}) = \mathrm{var}_\theta(\hat{\Theta}_{\text{ML}}) = \frac{\theta(1-\theta)}{n}$.
- **Classic MLE Showcase II — $\mathrm{Uniform}[0, \theta]$ Boundary Setup (B&T §9.1)**:
  - Let $X_1, \dots, X_n$ be i.i.d. $\mathrm{Uniform}[0, \theta]$ with unknown upper endpoint $\theta > 0$ (each PDF $f_{X_i}(x_i; \theta) = 1/\theta$ for $0 \le x_i \le \theta$, and $0$ otherwise).
  - Crucially, the joint likelihood depends on $\theta$ BOTH in the amplitude $1/\theta^n$ AND in the support constraint $x_i \le \theta$ for ALL $i = 1, \dots, n$, which holds if and only if $\theta \ge \max(x_1, \dots, x_n)$:
    $$f_X(x_1, \dots, x_n; \theta) = \begin{cases} \dfrac{1}{\theta^n}, & \text{if } \theta \ge \max(x_1, \dots, x_n), \\[4pt] 0, & \text{if } \theta < \max(x_1, \dots, x_n). \end{cases}$$
- **Why Blind Calculus Fails on $\mathrm{Uniform}[0, \theta]$ (B&T §9.1)**:
  - Naively taking $\frac{d}{d\theta}(-n\ln\theta) = -\frac{n}{\theta} = 0$ yields **no finite solution**!
  - Plotting $L(\theta)$ vs. $\theta$ explains everything instantly: $L(\theta) = 0$ to the left of $m_{\max} = \max_i x_i$, jumps vertically to $1/m_{\max}^n$ right at $\theta = m_{\max}$, and then decreases monotonically toward $0$ as $\theta \to \infty$. The maximum sits right on the **boundary cliff**, not at a zero-derivative interior point!
- **Question Hold #2 (B&T §9.1, $\mathrm{Uniform}[0, \theta]$ Boundary MLE)**:
  - Suppose five independent readings from $\mathrm{Uniform}[0, \theta]$ arrive: `1.2, 4.7, 2.9, 6.4, 3.8` (whose sample mean is `3.8` and sample maximum is `6.4`). What exact value of $\theta$ maximizes the likelihood $f_X(x; \theta)$: `3.8` (the sample mean), `6.4` (the sample maximum), or `7.6` (twice the sample mean)?
- **Resolution — Sample Max $\hat{\Theta}_{\text{ML}} = \max_i X_i$, Downward Bias & Precision (B&T §9.1)**:
  - **Answer: `6.4` ($\hat{\Theta}_{\text{ML}} = \max(X_1, \dots, X_n)$)!** Any $\theta < 6.4$ makes the observed reading `6.4` strictly impossible (likelihood $0$), while any $\theta > 6.4$ strictly lowers $1/\theta^5$.
  - **Bias & Consistency analysis**: since every observation satisfies $X_i \le \theta$, $\max_i X_i$ almost surely falls strictly below $\theta$! Via CDF $F_M(m) = (m/\theta)^n$ and PDF $f_M(m) = n m^{n-1}/\theta^n$ on $[0, \theta]$:
    $$\mathbb{E}_\theta\!\left[\max_i X_i\right] = \int_0^\theta m \cdot \frac{n m^{n-1}}{\theta^n}\,dm = \frac{n}{n+1}\,\theta \implies b_\theta\!\left(\hat{\Theta}_{\text{ML}}\right) = -\frac{\theta}{n+1}.$$
  - At $n = 5$, $\hat{\Theta}_{\text{ML}}$ averages $\frac{5}{6}\theta$ (downward bias $-\theta/6$), yet as $n \to \infty$ it is both **asymptotically unbiased** and **consistent** — and its MSE shrinks at the rapid rate $\frac{2\theta^2}{(n+1)(n+2)} = O(1/n^2)$, dramatically outperforming the unbiased method-of-moments rival $2\bar{X}$ whose MSE is only $\frac{\theta^2}{3n} = O(1/n)$!

## Act 4: Normal MLE, Invariance Property & The Sample Mean (L23 26:28–30:40 + B&T §9.1)
- **Classic MLE Showcase III — Normal Mean $\mathcal{N}(\theta, \sigma^2)$ (L23 `29:55–30:15`, B&T §9.1)**:
  - Let $X_1, \dots, X_n$ be i.i.d. $\mathcal{N}(\theta, \sigma^2)$ (note: general Normal with mean $\theta$ and variance $\sigma^2$, NOT standard Normal $\mathcal{N}(0,1)$!).
  - Joint PDF:
    $$f_X(x_1, \dots, x_n; \theta, \sigma^2) = \frac{1}{(2\pi \sigma^2)^{n/2}} \exp\!\left(-\frac{1}{2\sigma^2}\sum_{i=1}^n (x_i - \theta)^2\right).$$
  - Log-likelihood:
    $$\ell(\theta, \sigma^2) = -\frac{n}{2}\ln(2\pi) - \frac{n}{2}\ln(\sigma^2) - \frac{1}{2\sigma^2}\sum_{i=1}^n (x_i - \theta)^2.$$
  - Differentiating with respect to $\theta$ and setting to zero:
    $$\frac{\partial \ell}{\partial \theta} = \frac{1}{\sigma^2}\sum_{i=1}^n (x_i - \theta) = 0 \implies \hat{\theta}_{\text{ML}} = \frac{1}{n}\sum_{i=1}^n x_i = \bar{x}.$$
  - Notice maximizing the Gaussian likelihood with respect to $\theta$ is algebraically identical to minimizing the sum of squared residuals $\sum_{i=1}^n (x_i - \theta)^2$, landing squarely on the **sample mean** (regardless of $\sigma^2$)!
- **Simultaneous Normal Variance MLE $\hat{\sigma}^2_{\text{ML}}$ (B&T §9.1)**:
  - Now treat BOTH $\theta$ and $v = \sigma^2 > 0$ as unknown parameters on the 2D log-likelihood surface $\ell(\theta, v) = -\frac{n}{2}\ln(2\pi) - \frac{n}{2}\ln v - \frac{1}{2v}\sum_{i=1}^n (x_i - \theta)^2$.
  - Substituting $\theta = \hat{\theta}_{\text{ML}} = \bar{x}$ and differentiating with respect to $v$:
    $$\frac{\partial \ell}{\partial v} = -\frac{n}{2v} + \frac{1}{2v^2}\sum_{i=1}^n (x_i - \bar{x})^2 = 0 \implies \hat{\sigma}^2_{\text{ML}} = \frac{1}{n}\sum_{i=1}^n (x_i - \bar{x})^2.$$
  - Crucial foreshadowing for Act 6: Maximum Likelihood naturally divides by $n$, NOT $n - 1$ — which we will soon prove is biased slightly downward by factor $(n - 1)/n$!
- **The Invariance Property of Maximum Likelihood (B&T §9.1)**:
  - **Theorem (MLE Invariance)**: Suppose $\hat{\theta}_{\text{ML}}$ is the Maximum Likelihood Estimate of $\theta$, and we instead want to estimate a transformed parameter $\phi = h(\theta)$ (where $h$ is a one-to-one reparameterization, and more generally via induced profile likelihood). Then the MLE of $\phi = h(\theta)$ is simply:
    $$\hat{\phi}_{\text{ML}} = h(\hat{\theta}_{\text{ML}}).$$
  - **Geometric intuition**: re-labeling the horizontal parameter axis from $\theta$ to $\phi = h(\theta)$ stretches or bends the axis, but NEVER changes which parameter point achieves the highest peak on the likelihood curve!
  - **Concrete applications**:
    1. In $\mathrm{Exponential}(\theta)$: rate $\theta$ has MLE $1/\bar{x}$, so mean $\mu = 1/\theta$ automatically has MLE $\hat{\mu}_{\text{ML}} = \bar{x}$!
    2. In $\mathcal{N}(\theta, \sigma^2)$: variance $\sigma^2$ has MLE $\hat{\sigma}^2_{\text{ML}} = \frac{1}{n}\sum (x_i - \bar{x})^2$, so standard deviation $\sigma = \sqrt{\sigma^2}$ automatically has MLE $\hat{\sigma}_{\text{ML}} = \sqrt{\frac{1}{n}\sum (x_i - \bar{x})^2}$!
- **The Sample Mean & Additive-Noise Lab Model (`26:28–28:02`, §9.1)**:
  - Tsitsiklis introduces the second pillar of 6.041 parameter estimation — "what you would do if you were still in high school and didn't know any probability": average the observations!
  - Suppose $X_1, \dots, X_n$ are i.i.d. from *any* distribution with unknown mean $\theta$ and finite variance $\sigma^2$. Rewrite each observation as an additive-noise lab measurement:
    $$X_i = \theta + W_i, \qquad \mathbb{E}[W_i] = 0, \quad \mathrm{var}(W_i) = \sigma^2.$$
  - Each measurement equals the true physical quantity $\theta$ corrupted by zero-mean noise $W_i$. Averaging cancels opposite noise fluctuations via the **sample mean**:
    $$M_n = \frac{1}{n}\sum_{i=1}^n X_i.$$
- **Distribution-Free Power & Unbiasedness of $M_n$ (`28:02–29:15`, §9.1)**:
  - Extraordinary practical strength: computing $M_n$ requires knowing **nothing** about the functional form of the distribution of $X_i$ — not even its variance $\sigma^2$!
  - Checking unbiasedness by linearity of expectation:
    $$\mathbb{E}_\theta[M_n] = \frac{1}{n}\sum_{i=1}^n \mathbb{E}_\theta[X_i] = \frac{1}{n}(n\theta) = \theta \qquad (\forall\, \theta).$$
  - Strictly zero bias no matter what $\theta$ is and no matter what distribution generated the data!
- **Consistency & Exact MSE of the Sample Mean (`29:15–29:55`, §9.1)**:
  - **Consistency**: by the Weak Law of Large Numbers, $M_n \xrightarrow{P} \theta$ as $n \to \infty$ for every $\theta$.
  - **Exact Mean Squared Error**: since $b_\theta(M_n) = 0$ and the $X_i$ are i.i.d. with variance $\sigma^2$,
    $$\mathrm{MSE}_\theta(M_n) = \mathbb{E}_\theta\!\left[(M_n - \theta)^2\right] = \mathrm{var}_\theta(M_n) = \frac{\sigma^2}{n} \xrightarrow{n\to\infty} 0.$$
- **Sample Mean vs. Maximum Likelihood — Coincidence & Divergence (`29:55–30:40`, §9.1)**:
  - For Normal($\theta, \sigma^2$) and Bernoulli($\theta$), $M_n$ and $\hat{\Theta}_{\text{ML}}$ coincide identically!
  - For other distributions (like $\mathrm{Uniform}[0, \theta]$ where $2M_n \neq \max_i X_i$, or Cauchy/Laplace where median beats mean), MLE and the sample mean differ, presenting a modeling choice.
  - Tsitsiklis's pragmatic engineering counsel (`30:15–30:40`): in most reasonable situations estimating an unknown mean, the sample mean wins for simplicity, ease of computation, distribution-free robustness, and strong guarantees.
- **Cotton-Paper Plate #2 (`§9.1`)**: *Bias–Variance–MSE, Classic MLE Gallery & Sample Mean Codex* ($\mathrm{MSE}_\theta = \mathrm{var}_\theta + b_\theta^2$ + constant `100` warning; booktabs MLE table for Bernoulli, Normal mean & variance, Exponential rate, Uniform $[0, \theta]$; MLE Invariance $h(\hat{\theta}_{\text{ML}})$; and distribution-free Sample Mean $M_n$ properties).

## Act 5: Confidence Intervals & The Frequentist Interpretation (L23 30:40–42:24, §9.1)
- **Going to the Boss with `2.37` (`30:40–32:10`, §9.1)**:
  - You leave the lab and tell your boss: *"I ran the experiment and my sample mean is `2.37`."*
  - The boss responds immediately: *"I know the true $\theta$ won't be literally `2.37` — how much can I trust that number? Give me a range of plausible values for $\theta$!"*
  - A bare point estimate conceals how widely the sample data were scattered. To communicate uncertainty honestly, we upgrade from a point estimate to an **interval estimate** — a **confidence interval**.
- **Random Endpoints $[\hat{\Theta}_n^-, \hat{\Theta}_n^+]$ vs. Realized Numbers (`32:10–34:10`, §9.1)**:
  - We upgrade our estimator box: taking random data $X_1, \dots, X_n$ as input, it now outputs BOTH the point estimate $\hat{\Theta}_n$ AND two interval endpoints $\hat{\Theta}_n^-$ and $\hat{\Theta}_n^+$ (subscript $n$ tracks sample size).
  - **Tsitsiklis's notation check (`32:39–34:10`)**: should $\hat{\Theta}_n^-$ and $\hat{\Theta}_n^+$ be uppercase or lowercase? **Uppercase!** Because the interval is constructed from the random data $X_1, \dots, X_n$, the endpoints themselves are **random variables**. Only AFTER running the experiment and plugging in concrete numbers $x_1, \dots, x_n$ do they crystallize into lowercase realized numbers $[\hat{\theta}_n^-, \hat{\theta}_n^+]$, such as `[1.97, 2.56]`.
- **The $1 - \alpha$ Confidence Specification (`34:10–34:50`, §9.1)**:
  - Pick an error-tolerance probability $\alpha$ (typically $\alpha = 0.05$, giving confidence level $1 - \alpha = 0.95$).
  - Design the random interval $[\hat{\Theta}_n^-, \hat{\Theta}_n^+]$ to meet the engineering specification:
    $$P_\theta\!\left(\hat{\Theta}_n^- \le \theta \le \hat{\Theta}_n^+\right) \ge 1 - \alpha \qquad (\text{e.g., } 0.95) \quad \text{for every } \theta.$$
- **Question Hold #3 (`34:50–36:10`, The Frequentist Confidence Interval Trap)**:
  - Suppose your procedure satisfies $P_\theta(\hat{\Theta}_n^- \le \theta \le \hat{\Theta}_n^+) \ge 0.95$. You perform the experiment, plug in your observed data, and report the realized interval `[1.97, 2.56]` to your boss. In classical statistics, is it mathematically meaningful to say: *"With probability 95%, the true value of $\theta$ lies between `1.97` and `2.56`"*? (Options: `Yes — 95% probability`, `No — nothing is random now`, `Only if n is large`)
- **Resolution — The Interval Moves, Never $\theta$ (`35:30–37:47`, §9.1)**:
  - **Answer: No — nothing is random in that statement!** Look syntactically at $\theta \in [1.97, 2.56]$: lowercase $\theta$ is a fixed deterministic constant, `1.97` is a fixed number, and `2.56` is a fixed number! Either $\theta$ happens to sit inside `[1.97, 2.56]` (true) or it doesn't (false) — there are NO probabilities attached to $\theta$!
  - **Where does the 95% probability live?** It belongs to the **random interval procedure** $[\hat{\Theta}_n^-, \hat{\Theta}_n^+]$ BEFORE the data are realized!
  - **Tsitsiklis's Repeated-Days Interpretation (`36:33–37:47`)**: imagine fixed unknown $\theta$ pinned on the line. Day 1: gather data, build interval — lucky, it lands on top of $\theta$! Day 2: repeat — lucky again! Day 3: repeat — unlucky, the interval misses $\theta$! A 95% confidence interval guarantees that on **95% of repeated experimental days**, our random interval lands on top of the fixed true $\theta$.
- **Constructing the 95% CI via the Central Limit Theorem (`37:47–39:40`, §9.1)**:
  - Calculationally, this uses the exact same CLT machinery from Lecture 20 — only the statistical language is new!
  - Standardize the sample mean $M_n$:
    $$Z_n = \frac{M_n - \theta}{\sigma / \sqrt{n}} \approx \mathcal{N}(0, 1) \qquad (\text{standard Normal}).$$
  - From the **standard Normal** $\mathcal{N}(0, 1)$ table, the upper tail beyond $1.96$ holds area $0.025$ ($2.5\%$), and by symmetry the lower tail below $-1.96$ holds $0.025$ ($2.5\%$), leaving central probability $0.95$:
    $$P_\theta\!\left(-1.96 \le \frac{M_n - \theta}{\sigma / \sqrt{n}} \le 1.96\right) \approx 0.95.$$
- **Inverting the Inequality & Width Geometry (`39:40–40:55`, §9.1)**:
  - Algebraically rewrite the event $-1.96 \le \frac{M_n - \theta}{\sigma/\sqrt{n}} \le 1.96$ to isolate $\theta$ in the middle:
    $$M_n - 1.96\,\frac{\sigma}{\sqrt{n}} \le \theta \le M_n + 1.96\,\frac{\sigma}{\sqrt{n}}.$$
  - Therefore our approximate 95% confidence interval is centered at the sample mean $M_n$ with half-width $1.96\,\sigma/\sqrt{n}$:
    $$\left[\hat{\Theta}_n^-,\; \hat{\Theta}_n^+\right] = \left[M_n - 1.96\,\frac{\sigma}{\sqrt{n}},\;\; M_n + 1.96\,\frac{\sigma}{\sqrt{n}}\right].$$
  - **Width intuition**: (1) larger sample size $n$ shrinks width by $1/\sqrt{n}$ (more data $\to$ tighter interval at the same 95% confidence); (2) smaller noise standard deviation $\sigma$ shrinks width linearly (cleaner lab apparatus $\to$ narrower interval).
- **General $\alpha$ Critical Value $z_{\alpha/2}$ & CLT Approximation Caveat (`40:55–42:24`, §9.1)**:
  - For ANY target confidence level $1 - \alpha$, read critical value $z_{\alpha/2}$ from the standard Normal table so that $P(Z > z_{\alpha/2}) = \alpha/2$ (e.g., $90\% \to z_{0.05} \approx 1.645$, $95\% \to z_{0.025} = 1.96$, $99\% \to z_{0.005} \approx 2.58$), giving:
    $$\left[M_n - z_{\alpha/2}\,\frac{\sigma}{\sqrt{n}},\;\; M_n + z_{\alpha/2}\,\frac{\sigma}{\sqrt{n}}\right].$$
  - **Tsitsiklis's honesty caveat (`41:30–42:24`)**: strictly speaking, this is an **approximate** 95% confidence interval because we relied on the Central Limit Theorem (unless $X_i$ are already exact Normal with known $\sigma$). Actual coverage might be `95.5%` rather than exact `95.0%`, yet for reasonable $n$ the CLT approximation is standard scientific practice.

## Act 6: Unknown Variance $\sigma^2$, Sample Variance & Bessel's $1/(n-1)$ Proof (L23 42:24–49:32, §9.1)
- **The Practical Catch — Unknown $\sigma$ & Remedy #1: Conservative Bound (`42:24–43:20`, §9.1)**:
  - Ready to hand the confidence interval to your boss, you hit one glaring catch: you know $n$ and $M_n$, **but in real life you rarely know the true standard deviation $\sigma$!**
  - **Remedy #1 (Conservative Upper Bound)**: if we know a guaranteed worst-case ceiling $\sigma \le \sigma_{\max}$, substitute $\sigma_{\max}$! Familiar from the pollster problem (Lectures 19–20): for $\mathrm{Bernoulli}(\theta)$ observations, $\sigma = \sqrt{\theta(1 - \theta)} \le \frac{1}{2}$ for all $\theta \in [0, 1]$. Using $\sigma = 1/2$ guarantees coverage $\ge 95\%$ at the cost of a wider-than-necessary interval.
- **Remedy #2 — Analytical Plug-In for Parametric Families (`43:20–45:00`, §9.1)**:
  - When $\sigma$ is a known analytical function of $\theta$ — e.g., Bernoulli's $\sigma = \sqrt{\theta(1 - \theta)}$ — we don't know $\theta$, **but we already estimated $\theta$ by the sample mean $\hat{\theta} = M_n$!**
  - Plug $\hat{\theta}$ straight into the formula:
    $$\hat{\sigma} = \sqrt{\hat{\theta}(1 - \hat{\theta})}.$$
  - By the Weak Law of Large Numbers, for large $n$, $\hat{\theta}$ is very close to $\theta$, so $\hat{\sigma}$ is very close to $\sigma$, letting us construct a much tighter approximate 95% confidence interval without paying the conservative $\frac{1}{2}$ penalty!
- **Remedy #3 — Generic Variance Estimation & The Vicious Circle (`45:00–46:42`, §9.1)**:
  - What if the distribution has NO neat formula tying $\sigma$ to $\theta$? Ask: what IS variance $\sigma^2$?
    $$\sigma^2 = \mathbb{E}_\theta\!\left[(X_i - \theta)^2\right]$$
    — literally the **mean** of the random variable $(X_i - \theta)^2$!
  - If $\theta$ were known, we would simply average $(X_i - \theta)^2$ over our $n$ samples: $\frac{1}{n}\sum_{i=1}^n (X_i - \theta)^2 \xrightarrow{P} \sigma^2$ by WLLN!
  - **The vicious circle (`45:55–46:42`)**: to estimate $\sigma^2$, we appear to need $\theta$ — the very quantity we are trying to estimate!
  - **Breaking the circle**: substitute our sample mean $M_n$ in place of unknown $\theta$, defining the naive sample variance:
    $$\bar{S}_n^2 = \frac{1}{n}\sum_{i=1}^n (X_i - M_n)^2.$$
  - Because $M_n \xrightarrow{P} \theta$ as $n \to \infty$, $\bar{S}_n^2$ behaves asymptotically like $\frac{1}{n}\sum (X_i - \theta)^2$ and is therefore a **consistent** estimator of $\sigma^2$!
- **Bessel's Algebraic Identity — Why $M_n$ Hugs the Data Tighter Than $\theta$ (`46:42–47:30`, B&T §9.1)**:
  - Why do statisticians distinguish $\bar{S}_n^2 = \frac{1}{n}\sum (X_i - M_n)^2$ from $\hat{S}_n^2 = \frac{1}{n-1}\sum (X_i - M_n)^2$?
  - Geometrically, $M_n$ is the center of gravity of the *observed sample*, so sample points always lie closer to their own sample mean $M_n$ than to the external true mean $\theta$!
  - Exact algebraic decomposition (adding and subtracting $M_n$ inside $(X_i - \theta)^2$):
    $$\sum_{i=1}^n (X_i - \theta)^2 = \sum_{i=1}^n \bigl((X_i - M_n) + (M_n - \theta)\bigr)^2 = \sum_{i=1}^n (X_i - M_n)^2 + 2(M_n - \theta)\underbrace{\sum_{i=1}^n (X_i - M_n)}_{=\,0} + n(M_n - \theta)^2.$$
  - Rearranging exposes the exact gap:
    $$\sum_{i=1}^n (X_i - M_n)^2 = \sum_{i=1}^n (X_i - \theta)^2 - n(M_n - \theta)^2.$$
- **Question Hold #4 (`47:00–47:45`, B&T §9.1, Bias of the $1/n$ Sample Variance)**:
  - Look at that exact identity: $\sum_{i=1}^n (X_i - M_n)^2 = \sum_{i=1}^n (X_i - \theta)^2 - n(M_n - \theta)^2$. Taking expectation term by term, the first sum has expectation $n\sigma^2$, while the subtracted term $n(M_n - \theta)^2$ has expectation $n \cdot \mathrm{var}_\theta(M_n) = n \cdot \frac{\sigma^2}{n} = \sigma^2$. Dividing by $n$, how does $\bar{S}_n^2 = \frac{1}{n}\sum_{i=1}^n (X_i - M_n)^2$ behave on average: does it overestimate $\sigma^2$, underestimate $\sigma^2$ by factor $(n - 1)/n$, or equal $\sigma^2$ unbiasedly?
- **Resolution — Bessel's $1/(n-1)$ Unbiased Proof & Tsitsiklis's `100` vs. `99` Quip (`47:16–48:15`, B&T §9.1)**:
  - **Answer: Underestimates $\sigma^2$ by factor $\frac{n - 1}{n}$!**
    $$\mathbb{E}_\theta\!\left[\bar{S}_n^2\right] = \frac{1}{n}\left(n\sigma^2 - \sigma^2\right) = \frac{n - 1}{n}\,\sigma^2 < \sigma^2.$$
  - Multiplying by $\frac{n}{n - 1}$ cancels the downward bias identically, yielding **Bessel's unbiased sample variance**:
    $$\hat{S}_n^2 = \frac{1}{n - 1}\sum_{i=1}^n (X_i - M_n)^2 \implies \mathbb{E}_\theta\!\left[\hat{S}_n^2\right] = \sigma^2 \quad (\text{for every } n \ge 2)!$$
  - Sanity intuition at $n = 1$: with a single data point $X_1$, $M_1 = X_1$ so $(X_1 - M_1)^2 = 0$ identically — one point reveals nothing about spread (`0/0` undefined), reflecting $n - 1$ degrees of freedom!
  - **Tsitsiklis's memorable closing quip (`47:30–48:15`)**: if you have `100` data points, dividing by `100` vs. `99` makes barely a tiny difference to $\hat{\sigma}$ — not a big practical deal at large $n$; *"but if you want to show off about your deeper knowledge of statistics, you throw in the $1/(n - 1)$ factor in there!"*
- **Cotton-Paper Plate #3 (`§9.1`)**: *Confidence Intervals, Unknown-Variance Remedies & Bessel's Correction Codex* (Frequentist repeated-days meaning of $[\hat{\Theta}_n^-, \hat{\Theta}_n^+]$, CLT confidence interval $M_n \pm z_{\alpha/2}\sigma/\sqrt{n}$, three unknown-$\sigma$ remedies, and exact Bessel proof $\mathbb{E}_\theta[\hat{S}_n^2] = \sigma^2$).
- **Full Practical Pipeline, Two Approximations & Final-Exam Milestone (`48:15–49:32`, §9.1)**:
  - Putting the complete workflow end to end:
    1. Gather i.i.d. data $X_1, \dots, X_n$ and compute the sample mean $M_n$;
    2. Compute the unbiased sample variance $\hat{S}_n^2 = \frac{1}{n-1}\sum_{i=1}^n (X_i - M_n)^2$ and sample standard deviation $\hat{S}_n = \sqrt{\hat{S}_n^2}$;
    3. Assemble the approximate $1 - \alpha$ confidence interval:
       $$\left[M_n - z_{\alpha/2}\,\frac{\hat{S}_n}{\sqrt{n}},\;\; M_n + z_{\alpha/2}\,\frac{\hat{S}_n}{\sqrt{n}}\right].$$
  - **The Two Stacked Approximations (`48:35–49:05`)**:
    1. Treating the standardized sample mean as standard Normal $\mathcal{N}(0, 1)$ (justified by the **Central Limit Theorem**, not exact at finite $n$);
    2. Replacing the unknown true standard deviation $\sigma$ with the noisy data estimate $\hat{S}_n$ (justified by **WLLN consistency** for large $n$).
  - **Course Milestone (`49:05–49:32`)**: Tsitsiklis concludes that recitation and tutorial will drill these estimation tools, and **everything up through this lecture defines the exact boundary of the 6.041 final exam** — next week's final two lectures (Hypothesis Testing, Lectures 24–25) are "general education, hopefully useful, not on the exam!"
