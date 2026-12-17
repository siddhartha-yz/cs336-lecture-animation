# Primary Source · MIT 6.041 / RES.6-012 — Introduction to Probability (Bertsekas & Tsitsiklis, 2nd Ed., 2008)
# Lecture 24: Classical Inference II (Prof. John Tsitsiklis, 51:50, Video ID: tBUHRpFZy0s)
# Textbook Alignment: Bertsekas & Tsitsiklis (2008), Chapter 9 §§9.1–9.3 ("Classical Parameter Estimation & Confidence Intervals" recap, "Linear Regression", and "Binary Hypothesis Testing & Likelihood Ratio Test")
# Raw Transcript: local/transcripts/mit6041-l24/l24_classical_inference_2.en.txt (official MIT OCW English captions from tBUHRpFZy0s.en.vtt)

## Act 1: Classical Parameter Estimation, MLE & Frequentist Confidence Intervals (L24 00:00–08:10, §9.1)
- **Opening Agenda (`00:00–01:05`)**:
  - Continuing Classical Statistics (begun in Lecture 23). Quick review of classical estimation and confidence intervals, followed by **two foundational real-world topics** that cover a vast fraction of applied statistics: (1) **Linear Regression** (§9.2) and (2) **Binary Hypothesis Testing** (§9.3).
  - Tsitsiklis's framing: *"These two are topics that any scientifically literate person should know something about."*
- **The Classical Family of Models (`01:05–01:43`, §9.1)**:
  - Observed data $X$ (scalar or vector) come from a family of candidate probabilistic models $p_X(x; \theta)$ (or $f_X(x; \theta)$) indexed by an unknown parameter $\theta$.
  - **Core philosophical distinction from Bayesian statistics**: $\theta$ is an **unknown constant**, NOT a random variable. There is no prior distribution and no probability assigned to $\theta$; probabilities exist exclusively over the data $X$.
- **Maximum Likelihood Estimation (MLE) (`01:43–02:26`, §9.1)**:
  - Choose the parameter $\hat{\theta}_{\text{ML}}$ maximizing the likelihood of the observed data:
    $$\hat{\theta}_{\text{ML}} = \arg\max_{\theta} p_X(x; \theta) \qquad \text{(or } \arg\max_{\theta} f_X(x; \theta)\text{)}.$$
  - Intuition: compare two candidate values of $\theta$; if the observed data $x$ would be extremely unlikely under the first $\theta$ yet reasonably probable under the second, pick the value of $\theta$ under which the observed data were most likely to occur.
- **MLE vs. Bayesian MAP — Formal Mirror, Philosophical Divide (`02:26–03:51`, §9.1)**:
  - In Bayesian MAP estimation, $\Theta$ is a random variable with prior $p_\Theta(\theta)$, and after observing $X = x$ we maximize the posterior:
    $$p_{\Theta|X}(\theta \mid x) = \frac{p_\Theta(\theta)\,p_{X|\Theta}(x \mid \theta)}{p_X(x)}.$$
  - The denominator $p_X(x)$ does not depend on $\theta$. If the prior $p_\Theta(\theta)$ is **flat** (constant across $\theta$), maximizing $p_{\Theta|X}(\theta \mid x)$ is **syntactically identical** to maximizing $p_{X|\Theta}(x \mid \theta)$ (MLE).
  - **Philosophically**, however, they ask opposite questions: Bayesian MAP picks the most probable value of random $\Theta$ given data; Classical MLE picks the constant $\theta$ under which the observed data $x$ were most likely to arise.
- **Estimating the Mean & Weak Law of Large Numbers (`03:51–05:02`, §9.1)**:
  - Beyond general-purpose MLE, when estimating the unknown common mean $\theta = \mathbb{E}[X_i]$ of i.i.d. observations $X_1, X_2, \dots, X_n$, the natural estimator is the **sample mean**:
    $$M_n = \frac{X_1 + X_2 + \cdots + X_n}{n}.$$
  - $M_n$ is unbiased ($\mathbb{E}[M_n] = \theta$), has variance $\mathrm{var}(M_n) = \sigma^2 / n$, and by the **Weak Law of Large Numbers (WLLN)** converges in probability to the true mean $\theta$.
- **Definition of a $(1 - \alpha)$ Confidence Interval (`05:02–05:55`, §9.1)**:
  - Alongside a point estimate, report a **confidence interval** $[\hat{\Theta}_n^-, \hat{\Theta}_n^+]$ constructed from the data — written with **capital letters** specifically because its endpoints are **random variables** depending on the random sample!
  - Requirement: for a chosen confidence level $1 - \alpha$ (typically $95\%$, so $\alpha = 0.05$),
    $$P\!\left(\hat{\Theta}_n^- \le \theta \le \hat{\Theta}_n^+\right) \ge 1 - \alpha.$$
- **Frequentist Interpretation of 95% Confidence (`05:55–07:05`, §9.1)**:
  - **What 95% does NOT mean**: it does NOT mean that the unknown constant $\theta$ has a 95% probability of lying in a particular realized numerical interval computed from one dataset! Once the interval is computed, fixed $\theta$ is either inside or outside (no probability applies to $\theta$).
  - **What 95% DOES mean**: randomness lives in the **random interval-generating procedure** itself. Across repeated applications of this procedure to fresh samples, 95% of the resulting random intervals capture the fixed true constant $\theta$.
- **Mechanical CLT Confidence Interval for Known $\sigma$ (`07:05–08:10`, §9.1)**:
  - By the Central Limit Theorem, for large $n$ the standardized sample mean $Z_n = \frac{M_n - \theta}{\sigma / \sqrt{n}}$ is approximately **standard normal** $\mathcal{N}(0, 1)$.
  - Choose symmetric critical value $z$ from the standard normal table satisfying $\Phi(z) = 1 - \frac{\alpha}{2}$ (so $P(|Z| \le z) = 1 - \alpha$). For $1 - \alpha = 0.95$, look up the **$97.5$th percentile** $\Phi(z) = 0.975 \implies z = 1.96$.
  - Rearranging $|M_n - \theta| \le z\frac{\sigma}{\sqrt{n}}$ yields the mechanical symmetric confidence interval around the sample mean:
    $$\left[M_n - z\frac{\sigma}{\sqrt{n}},\; M_n + z\frac{\sigma}{\sqrt{n}}\right].$$

## Act 2: Unknown Variance, Sample Variance & Student's $t$, Polling CIs & Codex (L24 08:10–09:49 + §9.1–§9.2)
- **Two Layers of Approximation & Unknown $\sigma$ (`08:10–09:05`, §9.1)**:
  - First approximation: the CLT treats $M_n$ as approximately normal (valid when $n$ is large).
  - Second practical challenge: the true population standard deviation $\sigma$ of $X_i$ is almost always **unknown**. Tsitsiklis highlights two remedies: (1) **estimate $\sigma$ from the data** using sample variance, or (2) substitute a **known upper bound on $\sigma$**.
- **Route 1 — Plug-In Sample Variance & Student's $t$-Distribution Nuance (`08:30–09:05`, §9.1)**:
  - Estimate unknown $\sigma^2$ from data via the biased MLE $\hat{\sigma}_n^2 = \frac{1}{n}\sum_{i=1}^n (X_i - M_n)^2$ or the **unbiased sample variance** $S_n^2 = \frac{1}{n-1}\sum_{i=1}^n (X_i - M_n)^2$ (where dividing by $n - 1$ corrects the downward bias caused by centering around random $M_n$ rather than true $\theta$).
  - **Large-$n$ regime (CLT + WLLN)**: by the Law of Large Numbers, $S_n \to \sigma$ in probability, so replacing $\sigma$ with $S_n$ preserves the standard normal $\mathcal{N}(0, 1)$ approximation and $z = 1.96$:
    $$\left[M_n - z\frac{S_n}{\sqrt{n}},\; M_n + z\frac{S_n}{\sqrt{n}}\right].$$
  - **Small-$n$ Gaussian regime (Student's $t$-distribution, §9.1)**: when $n$ is small and $X_i \sim \mathcal{N}(\theta, \sigma^2)$ (general normal with unknown $\sigma$), dividing $M_n - \theta$ by random $S_n / \sqrt{n}$ introduces extra denominator variability, yielding **Student's $t$-distribution** with $n - 1$ degrees of freedom! Heavier tails force a wider critical multiplier $t_{n-1, \alpha/2} > z_{\alpha/2}$ (e.g., at $95\%$ confidence: $t_{9, 0.025} \approx 2.26$ for $n = 10$ vs. $t_{29, 0.025} \approx 2.05$ for $n = 30$, converging smoothly down to $z = 1.96$ as $n \to \infty$).
- **Route 2 — Known Upper Bound: Polling Confidence Intervals (`08:45–09:05`, §9.1)**:
  - In polling, $X_i \sim \text{Bernoulli}(f)$ indicates whether voter $i$ supports a candidate ($f \in [0, 1]$ unknown), with sample proportion $M_n = \frac{1}{n}\sum_{i=1}^n X_i$ and unknown standard deviation $\sigma = \sqrt{f(1 - f)}$.
  - Using the universal upper bound $f(1 - f) \le \frac{1}{4} \implies \sigma \le \frac{1}{2}$ yields the **conservative polling confidence interval**:
    $$\left[M_n - \frac{z}{2\sqrt{n}},\; M_n + \frac{z}{2\sqrt{n}}\right].$$
  - Benchmark numbers at $95\%$ ($z = 1.96$): for $n = 1{,}000$ voters, half-width $\frac{1.96}{2\sqrt{1000}} \approx 0.031$ (the famous $\pm 3\%$ newspaper margin of error); for $n = 10{,}000$ voters, half-width $\frac{1.96}{200} = 0.0098 \approx \pm 1\%$.
- **Question Hold #1 (`05:55–07:05`, Frequentist 95% Interval Trap)**:
  - A pollster surveys $n = 1{,}000$ voters and publishes the 95% confidence interval $[0.51, 0.57]$ for true support $f$. Is it correct to conclude that $f$ has a 95% probability of lying inside $[0.51, 0.57]$?
  - Resolution: **No!** True $f$ is a fixed constant — once $[0.51, 0.57]$ is printed, $f$ is either in it or not. The 95% probability describes the *procedure* generating random intervals across repeated polls.
- **Comparing Plug-In $\hat{\sigma}_n = \sqrt{M_n(1 - M_n)}$ vs. Conservative Bound $\sigma \le 1/2$ (§9.1)**:
  - Near $M_n = 0.50$, $\sqrt{0.50 \times 0.50} = 0.50$ matches the worst-case bound exactly.
  - For lopsided proportions such as $M_n = 0.10$, $\hat{\sigma}_n = \sqrt{0.10 \times 0.90} = 0.30$ yields a $40\%$ narrower interval than $\sigma \le 0.50$, trading a touch of finite-sample conservatism for sharper precision when $n$ is large.
- **Bridge to Linear Regression (`09:05–09:49`)**: Moving from estimating a single scalar mean $\theta$ of one variable $X$ to modeling a systematic mathematical relationship between **two** variables $(X, Y)$.
- **Cotton-Paper Plate #1 (`§§9.1–9.2`)**: *Classical Estimation & Confidence Intervals Codex* — Classical MLE vs. Bayesian flat-prior MAP, WLLN Sample Mean, Frequentist 95% Coverage Principle, CLT Known-$\sigma$ Interval ($z = 1.96$), Unknown-$\sigma$ Plug-In $S_n$ / Student's $t$ ($n - 1$ df), and Conservative Polling Interval ($\sigma \le 1/2$).

## Act 3: Simple Linear Regression — Least Squares, Gaussian MLE & Estimator Moments (L24 09:05–24:45, §9.2)
- **Real-World Motivation — High School SAT vs. MIT GPA (`09:05–10:57`, §9.2)**:
  - Collect pairs $(x_i, y_i)$ for $n$ students: $x_i$ = high-school SAT score, $y_i$ = MIT college GPA. Plot all pairs on the $(X, Y)$ scatter plane.
  - Hypothesize a systematic **linear relation** $y \approx \theta_0 + \theta_1 x$ parameterized by unknown intercept $\theta_0$ and slope $\theta_1$. Because of inherent randomness, no single line passes through every point.
- **Least-Squares Sum of Squared Errors (SSE) Criterion (`10:57–12:44`, §9.2)**:
  - For any candidate line $(\theta_0, \theta_1)$, the predicted GPA for student $i$ is $\theta_0 + \theta_1 x_i$, leaving vertical prediction error (residual) $y_i - \theta_0 - \theta_1 x_i$.
  - **Least-squares principle**: select $(\hat{\theta}_0, \hat{\theta}_1)$ minimizing the **Sum of Squared Errors (SSE)**:
    $$\min_{\theta_0, \theta_1} \sum_{i=1}^{n} \left(y_i - \theta_0 - \theta_1 x_i\right)^2.$$
- **Probabilistic Justification — Exact Equivalence to Gaussian-Noise MLE (`12:44–17:32`, §9.2)**:
  - Does least squares have a rigorous probabilistic footing, or was it pulled out of a hat?
  - Postulate a generative model: pick students with specific SAT values $x_i$ (systematically — e.g., $600, 610, \dots, 1400$ or $1600$ — or randomly, then condition on $x_i$), and assume:
    $$Y_i = \theta_0 + \theta_1 x_i + W_i, \qquad W_1, \dots, W_n \stackrel{\text{i.i.d.}}{\sim} \mathcal{N}(0, \sigma^2).$$
  - Each noise term $w_i$ has Gaussian density $\frac{1}{\sqrt{2\pi}\sigma} e^{-w_i^2 / (2\sigma^2)}$. Because $W_i = Y_i - \theta_0 - \theta_1 x_i$ are independent, the observations $Y_i$ are independent, yielding the joint likelihood:
    $$f_Y(y_1, \dots, y_n; \theta_0, \theta_1) = \prod_{i=1}^{n} \frac{1}{\sqrt{2\pi}\sigma} \exp\!\left(-\frac{(y_i - \theta_0 - \theta_1 x_i)^2}{2\sigma^2}\right) = \frac{1}{(2\pi\sigma^2)^{n/2}} \exp\!\left(-\frac{1}{2\sigma^2}\sum_{i=1}^{n}(y_i - \theta_0 - \theta_1 x_i)^2\right).$$
  - Maximizing the likelihood is equivalent to maximizing the log-likelihood; dropping the constant $-\frac{n}{2}\ln(2\pi\sigma^2)$ and reversing the minus sign before $\frac{1}{2\sigma^2}$ turns maximization **identically** into minimizing $\sum_{i=1}^n (y_i - \theta_0 - \theta_1 x_i)^2$!
  - Crucial insight: ordinary least squares is implicitly doing **Maximum Likelihood Estimation under i.i.d. zero-mean homoscedastic Gaussian noise**.
- **Normal Equations & Closed-Form Formulas (`17:32–18:45`, §9.2)**:
  - Because SSE is a smooth quadratic function of $(\theta_0, \theta_1)$, setting partial derivatives $\frac{\partial}{\partial \theta_0}\text{SSE} = 0$ and $\frac{\partial}{\partial \theta_1}\text{SSE} = 0$ generates a $2 \times 2$ linear system (the normal equations) with crisp closed-form solutions:
    $$\hat{\theta}_0 = \bar{y} - \hat{\theta}_1 \bar{x}, \qquad \hat{\theta}_1 = \frac{\sum_{i=1}^{n} (x_i - \bar{x})(y_i - \bar{y})}{\sum_{i=1}^{n} (x_i - \bar{x})^2},$$
    where $\bar{x} = \frac{1}{n}\sum_{i=1}^n x_i$ and $\bar{y} = \frac{1}{n}\sum_{i=1}^n y_i$. Geometrically, $\hat{\theta}_0 = \bar{y} - \hat{\theta}_1 \bar{x}$ guarantees the fitted line passes right through the data centroid $(\bar{x}, \bar{y})$.
- **Tsitsiklis's Probabilistic Interpretation of $\hat{\theta}_0$ and $\hat{\theta}_1$ (`18:45–24:45`, §9.2)**:
  - Suppose the true world obeys $Y = \theta_0 + \theta_1 X + W$ with $\mathbb{E}[W] = 0$ and $W$ independent of $X$.
  - **Intercept $\theta_0$ (`19:00–20:50`)**: Taking expectations yields $\mathbb{E}[Y] = \theta_0 + \theta_1 \mathbb{E}[X] \implies \theta_0 = \mathbb{E}[Y] - \theta_1 \mathbb{E}[X]$. Replacing unknown population means with sample averages $\bar{y}, \bar{x}$ and replacing $\theta_1$ with $\hat{\theta}_1$ immediately produces $\hat{\theta}_0 = \bar{y} - \hat{\theta}_1 \bar{x}$!
  - **Slope $\theta_1$ (`20:50–24:45`)**: Assume $\mathbb{E}[X] = \mathbb{E}[Y] = 0$ for simplicity (shifting both axes to the centroid). Multiply $Y = \theta_0 + \theta_1 X + W$ by $X$ to get $XY = \theta_0 X + \theta_1 X^2 + XW$, then take expectations:
    $$\mathrm{cov}(X, Y) = \mathbb{E}[XY] = \theta_0 \cdot 0 + \theta_1\,\mathrm{var}(X) + \mathbb{E}[X]\mathbb{E}[W] \implies \theta_1 = \frac{\mathrm{cov}(X, Y)}{\mathrm{var}(X)}.$$
    Estimating population covariance by $\frac{1}{n}\sum_{i=1}^n (x_i - \bar{x})(y_i - \bar{y})$ and population variance by $\frac{1}{n}\sum_{i=1}^n (x_i - \bar{x})^2$ — and canceling the common $1/n$ factor — recovers the exact least-squares slope formula $\hat{\theta}_1$!
- **Bias, Variance & Exact Distribution of Regression Estimators ($\hat{\Theta}_0, \hat{\Theta}_1$, §9.2)**:
  - Under the classical regression model $Y_i = \theta_0 + \theta_1 x_i + W_i$ (fixed $x_i$, independent zero-mean noise $W_i$ with $\mathrm{var}(W_i) = \sigma^2$), define $S_{xx} = \sum_{i=1}^n (x_i - \bar{x})^2 > 0$.
  - Since $\sum_{i=1}^n (x_i - \bar{x}) = 0$, substituting $Y_i = \theta_0 + \theta_1 x_i + W_i$ yields linear noise decompositions:
    $$\hat{\Theta}_1 = \theta_1 + \frac{\sum_{i=1}^{n} (x_i - \bar{x})\,W_i}{\sum_{i=1}^{n} (x_i - \bar{x})^2}, \qquad \hat{\Theta}_0 = \bar{Y} - \hat{\Theta}_1 \bar{x} = \theta_0 + \bar{W} - (\hat{\Theta}_1 - \theta_1)\bar{x}.$$
  - **Unbiasedness**: Since $\mathbb{E}[W_i] = 0$, both estimators are strictly **unbiased**: $\mathbb{E}[\hat{\Theta}_1] = \theta_1$ and $\mathbb{E}[\hat{\Theta}_0] = \theta_0$.
  - **Exact Variances**: Because $W_1, \dots, W_n$ are independent with common variance $\sigma^2$,
    $$\mathrm{var}(\hat{\Theta}_1) = \frac{\sigma^2}{\sum_{i=1}^{n} (x_i - \bar{x})^2}, \qquad \mathrm{var}(\hat{\Theta}_0) = \sigma^2\!\left(\frac{1}{n} + \frac{\bar{x}^2}{\sum_{i=1}^{n} (x_i - \bar{x})^2}\right).$$
  - Moreover, when $W_i \sim \mathcal{N}(0, \sigma^2)$, linear combinations of independent normals remain **general normal** (NOT standard normal!), so $\hat{\Theta}_1 \sim \mathcal{N}\!\left(\theta_1, \frac{\sigma^2}{S_{xx}}\right)$ and $\hat{\Theta}_0 \sim \mathcal{N}\!\left(\theta_0, \sigma^2(\frac{1}{n} + \frac{\bar{x}^2}{S_{xx}})\right)$, powering exact confidence intervals for $\theta_0$ and $\theta_1$.
- **Question Hold #2 (§9.2, Slope Variance & Horizontal Leverage Trap)**:
  - Holding sample size $n$ and noise variance $\sigma^2$ constant, suppose you double every centered deviation $x_i - \bar{x}$ (spreading your sampled SAT scores twice as far apart around $\bar{x}$). What happens to the slope estimator variance $\mathrm{var}(\hat{\Theta}_1)$: does it drop by a factor of $4$, drop by a factor of $2$, or remain unchanged?
  - Resolution: **Drops by a factor of $4$!** Doubling every $(x_i - \bar{x})$ quadruples $\sum(x_i - \bar{x})^2$ in the denominator, slashing $\mathrm{var}(\hat{\Theta}_1)$ to one quarter (and cutting slope standard error in half) — wide horizontal leverage stabilizes a regression line just like spreading two hands apart on a meter stick.

## Act 4: Multiple & Nonlinear Regression, Overfitting & Linear Regression Codex (L24 24:45–34:40, §9.2)
- **Multiple Linear Regression (`24:45–26:45`, §9.2)**:
  - Real outcomes rarely depend on a single factor. Tsitsiklis's memorable multi-factor college GPA model includes: SAT score ($x^{(1)}$), family income ($x^{(2)}$), and **grandmother's years of education** ($x^{(3)}$):
    $$y_i \approx \theta_0 + \theta_1 x_i^{(1)} + \theta_2 x_i^{(2)} + \theta_3 x_i^{(3)}.$$
  - Collect the full feature tuple $(x_i^{(1)}, x_i^{(2)}, x_i^{(3)}, y_i)$ for each student $i = 1, \dots, n$.
- **Multi-Parameter SSE & Linear System Computation (`26:45–28:29`, §9.2)**:
  - Minimize the multi-factor Sum of Squared Errors $\sum_{i=1}^n (y_i - \theta_0 - \theta_1 x_i^{(1)} - \theta_2 x_i^{(2)} - \theta_3 x_i^{(3)})^2$.
  - Taking partial derivatives with respect to $\theta_0, \theta_1, \theta_2, \theta_3$ and setting each to $0$ yields a linear system of equations. While intuitive scalar closed-form formulas disappear (unless written in compact matrix form $\hat{\theta} = (X^T X)^{-1} X^T y$), computers solve linear systems almost instantaneously!
- **Nonlinear Regression via Feature Transforms $h(x)$ (`28:29–30:23`, §9.2)**:
  - What if the scatter plot visibly curves (e.g., bends upward like a parabola) so a straight line is a poor fit? Fit a quadratic model $y \approx \theta_0 + \theta_1 x^2$ (or general polynomial / transformed basis $\theta_0 + \theta_1 h_1(x) + \cdots + \theta_m h_m(x)$).
  - **Essential conceptual insight (`29:42–30:23`)**: this is **STILL linear regression**, because the unknown parameters $\theta_0, \theta_1, \dots, \theta_m$ appear strictly **linearly**! Simply treat $h(x)$ (such as $x^2$) as the new explanatory variable and run the exact same least-squares machinery.
- **Model Complexity & The 10-Point Overfitting Catastrophe (`30:23–33:10`, §9.2)**:
  - Freedom to invent arbitrary basis functions $h_1(x), \dots, h_k(x)$ introduces a classic trap: **overfitting**.
  - Tsitsiklis's exact example (`31:20–32:48`): given only **$10$ data points**, fit a **$10$th-degree polynomial** (or use $10$ free parameters). The fitted curve threads smoothly through all $10$ points with zero training error while whipping wildly up and down between points — *"clearly this would be garbage."*
  - Practical rule of thumb: never let the number of free parameters approach the number of data points; choosing basis complexity $h_j(x)$ and parameter count is a deep subject balancing fit fidelity against generalization.
- **Regression Software Outputs — Parameter CIs & Standard Error (`33:10–34:40`, §9.2)**:
  - Real statistical packages report far more than point estimates $(\hat{\theta}_0, \hat{\theta}_1)$:
    1. **Confidence intervals for every parameter $\theta_j$**, expressing estimation uncertainty using the estimator variances derived in §9.2.
    2. **Standard error** — an estimate of the noise standard deviation $\sigma$ of $W_i$. Even if you knew the exact true values of $\theta_0$ and $\theta_1$, $\sigma$ sets an **irreducible limit** on prediction accuracy because fresh noise $W$ still corrupts every new observation $Y$.
- **Cotton-Paper Plate #2 (`§9.2`)**: *Linear Regression Master Codex* — SSE $\iff$ Gaussian-Noise MLE, Closed-Form Normal Equations ($\hat{\theta}_0, \hat{\theta}_1$), Probabilistic $\mathrm{cov}/\mathrm{var}$ Plug-In Interpretation, Unbiasedness & Exact Variances ($\mathrm{var}(\hat{\Theta}_1), \mathrm{var}(\hat{\Theta}_0)$), Multiple & Nonlinear $h(x)$ Linearity, and the 10-Point Overfitting Warning.

## Act 5: Explanatory Power ($R^2$) & Three Classic Regression Pitfalls (L24 34:40–42:22, §9.2)
- **$R^2$ — Variance-Explained Intuition (`34:40–37:42`, §9.2)**:
  - Statistical software also prints **$R^2$** (coefficient of determination), quantifying the explanatory power of the regression model.
  - Tsitsiklis's variance-ratio analog: compare total marginal randomness $\mathrm{var}(Y)$ (when we know nothing about $X$) against conditional residual randomness $\mathrm{var}(Y \mid X)$ (how much variation remains in $Y$ after conditioning on $X$).
  - Because knowing $X$ constrains $Y$, $0 \le \frac{\mathrm{var}(Y \mid X)}{\mathrm{var}(Y)} \le 1$; when this ratio is small, $X$ explains away almost all uncertainty in $Y$, and $1 - \frac{\mathrm{var}(Y \mid X)}{\mathrm{var}(Y)}$ measures the fraction of variance explained!
  - **Tsitsiklis's headline decoding (`36:15–37:42`)**: *"60% of a student's GPA is explained by family income"* means that out of total $\mathrm{var}(Y)$, only $40\%$ of variance remains unexplained after building the model on $X$, while $60\%$ is accounted for by variations in $X$ rather than random noise $W$.
- **Pitfall #1 — Heteroscedasticity (`37:42–39:30`, §9.2)**:
  - Suppose $Y_i = \theta_0 + \theta_1 x_i + W_i$ holds linearly, yet the noise variance $\mathrm{var}(W_i)$ is NOT constant across $x$ (violating the i.i.d. noise assumption!): tight, nearly noiseless points at small $x$, fanning out into huge scatter at large $x$.
  - **Question Hold #3 (`37:42–39:25`, Heteroscedasticity Hijack Trap)**: Under fan-shaped heteroscedastic noise, which region dominates ordinary least squares $\sum(y_i - \theta_0 - \theta_1 x_i)^2$: the tight accurate low-$x$ points, the wildly noisy high-$x$ points, or both equally?
  - **Resolution (`38:45–39:30`)**: The **wildly noisy high-$x$ points** dominate! Squaring errors magnifies huge residuals in the noisy fan, forcing OLS to build the line around the worst data while neglecting the cleanly aligned points! Remedy: account for non-constant variance (e.g., weighted least squares weighting each point inversely by $\sigma_i^2$).
- **Pitfall #2 — Multicollinearity / Redundant Explanatory Variables (`39:30–41:10`, §9.2)**:
  - Including multiple predictors that are nearly linearly identical!
  - **Tsitsiklis's vivid example**: predicting MIT GPA from **SAT score on your 1st try** + **SAT score on your 2nd try** ($y \approx \theta_0 + \theta_1\,\text{SAT}_1 + \theta_2\,\text{SAT}_2$).
  - Because $\text{SAT}_1 \approx \text{SAT}_2$, ignoring $\text{SAT}_2$ and loading all weight on $\text{SAT}_1$ predicts almost identically to ignoring $\text{SAT}_1$ and loading all weight on $\text{SAT}_2$. Consequently, individual parameter estimates $(\hat{\theta}_1, \hat{\theta}_2)$ become **hyper-sensitive** — tiny perturbations to the data make one coefficient jump huge and the other plunge! Special collinearity diagnostics are required.
- **Pitfall #3 — Correlation Is NOT Causation (`41:10–42:22`, §9.2)**:
  - Tsitsiklis calls this *"the biggest and most common blunder"*: running a regression, obtaining a tight fit $y \approx \theta_0 + \theta_1 x$, and proclaiming "$X$ causes $Y$."
  - Regression measures **statistical association** (predictive link), revealing NOTHING about causal direction: $X$ might cause $Y$, $Y$ might cause $X$, or a hidden third variable (confounder) might cause both $X$ and $Y$!
- **Regression Hygiene Checklist & Pivot to Hypothesis Testing (`42:22–43:05`)**: Synthesizing the diagnostic checklist (residual fan-out, collinear twins, parameter-to-sample ratio, standard error + $R^2$, causal humility) and pivoting cleanly into Lecture 24's second major pillar: **Binary Hypothesis Testing (§9.3)**.

## Act 6: Binary Hypothesis Testing, Type I/II Errors & The Likelihood Ratio Test (L24 42:22–51:07, §9.3)
- **Setup — Null ($H_0$) vs. Alternative ($H_1$) Hypotheses (`42:22–43:43`, §9.3)**:
  - Instead of estimating a continuous parameter $\theta$, decide between **two candidate models** for observed data $X$: the **null hypothesis $H_0$** (the default model, density $f_X(x; H_0)$ or PMF $p_X(x; H_0)$) versus the **alternative hypothesis $H_1$** (density $f_X(x; H_1)$ or PMF $p_X(x; H_1)$).
  - 1D visual picture: two overlapping bells — $H_0$ centered on the left, $H_1$ centered on the right. Intuitive rule: pick a threshold $\xi$, declare $H_1$ (reject $H_0$) if $x > \xi$, and declare $H_0$ if $x \le \xi$.
- **Rejection Region $R$ in General Observation Space (`43:43–44:49`, §9.3)**:
  - Generalizing from 1D scalar $x$ to a general (possibly multi-dimensional vector) observation $\mathbf{X}$: partition the entire observation space into two disjoint sets — the **rejection region $R$** (where we reject $H_0$ and declare $H_1$) and its complement $R^c$ (where we decide / fail to reject $H_0$).
- **Type I Error ($\alpha$) & Type II Error ($\beta$) (`44:49–46:15`, §9.3)**:
  - Any decision rule risks two distinct mistakes:
    - **Type I error (false rejection of $H_0$)**: $H_0$ is actually true, yet data land inside $R$, so we wrongly declare $H_1$. Its probability is
      $$\alpha = P(X \in R;\, H_0)$$
      (tail area under $H_0$ to the right of $\xi$ in the 1D picture).
    - **Type II error (false acceptance of $H_0$ / missed detection)**: $H_1$ is actually true, yet data land outside $R$ (in $R^c$), so we wrongly decide $H_0$. Its probability is
      $$\beta = P(X \notin R;\, H_1)$$
      (tail area under $H_1$ to the left of $\xi$ in the 1D picture).
- **Bayesian MAP Inspiration $\to$ The Classical Likelihood Ratio Test (LRT) (`46:40–49:56`, §9.3)**:
  - How does statistical theory prescribe the optimal *shape* of the rejection region $R$? Draw inspiration from **Bayesian MAP hypothesis testing**!
  - Under Bayesian MAP, declare $H_1$ when $P(H_1 \mid X = x) > P(H_0 \mid X = x)$, i.e.:
    $$\frac{P(H_1)\,f_X(x; H_1)}{f_X(x)} > \frac{P(H_0)\,f_X(x; H_0)}{f_X(x)}.$$
  - Canceling the common denominator $f_X(x)$ and collecting terms isolates the **Likelihood Ratio** *(noting Tsitsiklis's live board fix at `47:50` correcting the inverted slide ratio so $H_1$ sits cleanly in the numerator)*:
    $$L(x) = \frac{f_X(x; H_1)}{f_X(x; H_0)} > \frac{P(H_0)}{P(H_1)}.$$
  - In classical statistics we have **no prior probabilities** $P(H_0), P(H_1)$ to set the right-hand side. Yet we preserve the exact **Likelihood Ratio Test (LRT)** structure:
    $$\text{Reject } H_0 \text{ (choose } H_1\text{) if } L(x) = \frac{f_X(x; H_1)}{f_X(x; H_0)} > \xi$$
    (or with PMFs $p_X$ for discrete data).
  - Meaning of $L(x)$ (`48:55–49:56`): $L(x)$ is large precisely when the observed data $x$ are plausible under $H_1$ yet highly implausible under $H_0$ — i.e., $H_1$ explains the observed data far better than $H_0$.
- **Question Hold #4 (`46:00–46:40`, The $\alpha$ vs. $\beta$ Threshold Trade-Off)**:
  - For two overlapping bells ($H_0$ on the left, $H_1$ on the right) with rejection region $x > \xi$, if you slide threshold $\xi$ further right to shrink false-rejection probability $\alpha$, what happens to missed-detection probability $\beta$: shrinks too, grows larger, or stays unchanged?
- **Calibrating $\xi$ via Fixed Significance Level $\alpha$ (`46:15–46:40` & `49:56–51:07`, §9.3)**:
  - Resolution of Q4: $\beta$ **grows larger** — shrinking rejection region $R$ inevitably enlarges its complement $R^c$, capturing more tail area under $H_1$!
  - Whenever $L(x)$ increases monotonically in $x$ (as for two shifted bells), thresholding $L(x) > \xi$ simplifies directly to thresholding $x$ itself.
  - **Classical threshold calibration (`50:10–51:07`)**: Because $\alpha$ and $\beta$ trade off, pick a target false-rejection budget (**significance level**) $\alpha$ ahead of time (e.g., $\alpha = 0.05$); solve $P(L(X) > \xi;\, H_0) = \alpha$ to pin down critical threshold $\xi$; and let the resulting Type II error $\beta = P(L(X) \le \xi;\, H_1)$ fall where it may!
- **Cotton-Paper Plate #3 (`§§9.2–9.3`)**: *Regression Diagnostics, Pitfalls & Binary Hypothesis Testing Codex* — $R^2$ Variance Ratio, Heteroscedasticity / Multicollinearity / Causation Triad, Rejection Region $R$ & $(\alpha, \beta)$ Trade-Off, and the Classical Likelihood Ratio Test $L(x) = \frac{f_X(x;H_1)}{f_X(x;H_0)} > \xi$ Calibrated by $\alpha$.
- **Lecture 24 Grand Constellation & Bridge to Lecture 25 (`50:55–51:07`)**: Uniting frequentist confidence intervals (§9.1), linear/multiple/nonlinear regression with its Gaussian MLE foundation and diagnostic pitfalls (§9.2), and the likelihood-ratio machinery of binary hypothesis testing (§9.3) — setting up Lecture 25's Neyman–Pearson optimality theorem, significance testing, and $p$-values!
