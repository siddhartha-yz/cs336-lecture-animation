# Primary Sources & Fact Verification · CS229 L12 (Diffusion Models I)

## Primary Lecture Recording & Official Course Notes

- **Primary Classroom Recording**: **Tengyu Ma**, [Stanford CS229: Machine Learning · Spring 2026 · Lecture 11: Diffusion Models](https://www.youtube.com/watch?v=dqUMCzWjZSI) (mapped as episode slug `cs229-l12` in our CS229 Spring 2026 curriculum sequence). Recording duration `01:22:20` (`4,940s`). Local official manual human English CC transcript: `local/transcripts/cs229-spring2026/cs229-l11-spr26.en.txt` (`2,562` lines, `[00:00:05]`–`[01:22:20]`).
- **Primary Official Course Notes**: **Tengyu Ma & Andrew Ng**, [Stanford CS229 Lecture Notes (`main_notes.pdf`, Spring 2026, 278 PDF pages)](https://cs229.stanford.edu/main_notes.pdf) — local archive `local/sources/cs229/main_notes.pdf` and extracted text `local/sources/cs229/main_notes.txt` (`15,902` lines). Exact anchored chapters, sections, pages, and equations:
  - **Chapter 14 · Diffusion models** (printed pp. 180–190 / PDF pp. 181–191):
    - **§14.1 The diffusion process** (pp. 180–183): Fig. 14.1, Eq. (14.1) forward transition density $q(x_t \mid x_{t-1})$, Eq. (14.2) `Law_q` notation clarification & Footnotes 1–2, Eq. (14.3) recursion $x_t = \sqrt{\alpha_t} x_{t-1} + \sqrt{\beta_t} \epsilon_t$, Eq. (14.4) covariance recursion $\mathrm{Cov}(x_t) = \alpha_t \mathrm{Cov}(x_{t-1}) + \beta_t I$, Eqs. (14.5)–(14.9) closed-form jump $x_t = \sqrt{\bar{\alpha}_t} x_0 + \sqrt{1 - \bar{\alpha}_t} \hat{\epsilon}_t$ and unrolling proof, Eq. (14.10) convergence $q(x_T \mid x_0) \to \mathcal{N}(x_T; 0, I)$.
    - **§14.2 Parameterizing the reverse process** (pp. 183–184): Eq. (14.11) reverse Markov factorization $q(x_{0:T}) = q(x_T) \prod_{t=1}^T q(x_{t-1} \mid x_t)$, Eq. (14.12) Gaussian reverse kernel $p_\theta(x_{t-1} \mid x_t) = \mathcal{N}(x_{t-1}; \mu_\theta(x_t, t), \sigma_t^2 I)$, Eq. (14.13) full joint $p_\theta(x_{0:T})$.
    - **§14.3 Training diffusion models by maximizing the ELBO** (pp. 184–188): Eq. (14.14) intractable marginal $p_\theta(x_0)$, Eq. (14.15) diffusion ELBO, Eq. (14.16) KL chain-rule decomposition into $L_T + \sum_{t=2}^T L_{t-1}$, Eq. (14.17) ELBO sum $-\sum_{t=0}^{T-1} L_t$, Eqs. (14.18)–(14.19) exact conditioned Gaussian posterior $q(x_{t-1} \mid x_t, x_0) = \mathcal{N}(x_{t-1}; \tilde{\mu}_t(x_t, x_0), \tilde{\beta}_t I)$, Eq. (14.20) equal-covariance Gaussian KL, Eq. (14.21) mean-matching loss $L_{t-1}$, Eqs. (14.22)–(14.24) noise-prediction reparameterization $\epsilon_\theta(x_t, t)$, Eqs. (14.25)–(14.26) $L_0$ unification & Footnote 5 (discrete pixel truncation), Eqs. (14.27)–(14.28) 5-step DDPM training loop, Eq. (14.29) test-time reverse sampling loop.
    - **§14.4 Continuous-time view of reverse diffusion** (pp. 188–190, previewed in classroom `[00:40:25–00:50:49]`): Eq. (14.30) forward SDE $dX_t = f(X_t, t)\,dt + g(t)\,dW_t$, Eq. (14.31) time reversal $Y_\tau = X_{T-\tau}$, Theorem 14.4.1 & Eq. (14.32) Anderson's reverse-time SDE.
  - **Chapter 11 · The EM algorithm** (p. 157): Eqs. (11.9)–(11.10) ELBO definition and lower-bound inequality $\log p(x; \theta) \ge \mathrm{ELBO}(x; Q, \theta)$.
  - **Appendix A · Useful probability lemmas** (pp. 266–268): Lemma A.1.2 (Conditioning a joint Gaussian, Eqs. A.3–A.5), Lemma A.1.3 (KL between equal-covariance Gaussians, Eq. A.9), Lemma A.1.4 (Chain rule for KL, Eqs. A.11–A.12).
- **Scene-by-Scene Mapping**: All 60 scenes (`s01..s60`) map directly to [transcript.md](transcript.md) and [storyboard.md](storyboard.md).

## Canonical Academic Literature Cited in Lecture & Notes

- **Jascha Sohl-Dickstein, Eric Weiss, Niru Maheswaranathan & Surya Ganguli (2015)**, *Deep Unsupervised Learning using Nonequilibrium Thermodynamics*, ICML 2015 (`main_notes.pdf` p. 180).
- **Jonathan Ho, Ajay Jain & Pieter Abbeel (2020)**, *Denoising Diffusion Probabilistic Models (DDPM)*, NeurIPS 2020 (`main_notes.pdf` pp. 180, 187–188; Footnote 5 referencing §3.3 discrete pixel truncation; classroom `[00:35:18]` citing $T = 1000$).
- **Yang Song, Jascha Sohl-Dickstein, Diederik P. Kingma, Abhishek Kumar, Stefano Ermon & Ben Poole (2021)**, *Score-Based Generative Modeling through Stochastic Differential Equations*, ICLR 2021 (`main_notes.pdf` p. 180).
- **Alex Nichol & Prafulla Dhariwal (2021)**, *Improved Denoising Diffusion Probabilistic Models*, ICML 2021 (`main_notes.pdf` p. 184, learning reverse variances $\sigma_t^2$).
- **Brian D. O. Anderson (1982)**, *Reverse-time diffusion equation models*, Stochastic Processes and their Applications 12(3): 313–326 (`main_notes.pdf` pp. 188–189, Theorem 14.4.1; note erratum below for lecture verbal year).
- **Stefano Ermon (Stanford)** — diffusion models applied to parallel language generation for faster inference than autoregressive decoding (classroom `[00:02:14–00:02:41]`).

## Act-by-Act Mathematical, Numerical & Transcript Errata Verification

### Act 1 · Generative Modeling & Forward Chain (`s01..s10`; `[00:00:05–00:13:36]` + Notes pp. 180–182)

| Source Location | Verification Item | Verified Formula / Fact Adopted |
|---|---|---|
| `[00:00:17–00:01:02]` | Syllabus link to EM | Moved directly after Chris Ré's EM lecture because diffusion training uses variational inference / ELBO. |
| `[00:00:30–00:02:41]` | Applications & lineage | Images (ImageNet), video, robotics VLA action generation, parallel diffusion LMs (Stefano Ermon); superseded GANs & VAEs. |
| `[00:07:35–00:09:38]`; Notes p. 181 Eq. (14.1)–(14.3) | Forward step & $\beta_t$ scale | $q(x_t \mid x_{t-1}) = \mathcal{N}(x_t; \sqrt{1-\beta_t} x_{t-1}, \beta_t I)$; $\beta_t \in (0, 1)$ typically $10^{-4}$ to $10^{-2}$ (CC `[00:08:10]` mis-transcribes `"1e-2, 1e-4"` as `"y minus 2, y minus 4"` — verified via `main_notes.pdf` p. 182!). |
| `[00:20:46–00:21:41]`, `[00:51:04–00:54:56]`; Notes p. 181 | Notation conventions | $\beta_t$ is variance (so std is $\sqrt{\beta_t}$, Footnote 1); $\mathcal{N}(x; \mu, \Sigma)$ denotes density, $\mathrm{Law}_q(x_t \mid x_{t-1})$ denotes distribution (Eq. 14.2). |
| `[00:10:46–00:13:33]`; Notes p. 182 Eq. (14.4) | Covariance recursion | $\mathrm{Cov}(x_t) = (1-\beta_t)\mathrm{Cov}(x_{t-1}) + \beta_t I = \alpha_t \mathrm{Cov}(x_{t-1}) + \beta_t I$; fixed point $I$ and convex interpolation along segment to $I$. |

### Act 2 · Unrolling & Closed-Form Marginals (`s11..s20`; `[00:13:50–00:29:00]`, `[00:33:27–00:35:40]` + Notes pp. 182–183)

| Source Location | Verification Item | Verified Formula / Fact Adopted |
|---|---|---|
| `[00:14:09–00:20:43]`; Notes p. 182 Eqs. (14.5)–(14.9) | Unrolling & board erratum | On the whiteboard Tengyu Ma briefly dropped square roots around $\alpha_t, \beta_t$ and corrected himself immediately after a student caught it (`[00:19:15–00:20:43]`: `"I'm missing square root for everything"`). Final verified Eq. (14.5): $x_t = \sqrt{\bar{\alpha}_t} x_0 + \sqrt{1-\bar{\alpha}_t}\hat{\epsilon}_t$ with $\bar{\alpha}_t = \prod_{s=1}^t \alpha_s$. |
| `[00:26:00–00:27:38]`; Notes p. 182 | $\kappa$ covariance proof | Assuming $\mathrm{Cov}(x_0) = I \implies I = \bar{\alpha}_t I + \kappa^2 I \implies \kappa^2 = 1 - \bar{\alpha}_t$ (consistent with telescoping sum). |
| `[00:21:52–00:25:44]`; Notes p. 187 | $\hat{\epsilon}_t$ correlation | Individual $\epsilon_1, \dots, \epsilon_T$ are i.i.d. $\mathcal{N}(0, I)$; cumulative $\hat{\epsilon}_t$ are marginally $\mathcal{N}(0, I)$ but correlated across $t$ (harmless for single-step sampling). |
| `[00:23:09–00:25:01]`; Notes p. 183 Eq. (14.10) | Limiting distribution | For $T=1000$ and $\alpha_s = 0.99$, $0.99^{1000} \approx 4.32 \times 10^{-5} < 5 \times 10^{-5}$; $q(x_T \mid x_0) \to \mathcal{N}(0, I)$. |
| `[00:27:55–00:29:00]`, `[00:33:27–00:35:40]` | Fixed $q$ & multi-step rationale | Forward $q$ has zero learned parameters (vs VAE learned encoder); $T \approx 1000$ breaks impossible 1-step inversion into gentle local denoising steps. |

### Act 3 · Reverse Parameterization & Continuous-Time Justification (`s21..s30`; `[00:29:00–00:54:56]` + Notes pp. 183–184, 188–190)

| Source Location | Verification Item | Verified Formula / Fact Adopted |
|---|---|---|
| `[00:29:17–00:32:02]`; Notes pp. 183–184 Eqs. (14.11)–(14.13) | Reverse Markov chain | $q(x_{0:T}) = q(x_T)\prod_{t=1}^T q(x_{t-1} \mid x_t)$; $p_\theta(x_{t-1} \mid x_t) = \mathcal{N}(x_{t-1}; \mu_\theta(x_t, t), \sigma_t^2 I)$ with fixed $\sigma_t^2$ (learnable per Nichol & Dhariwal 2021). |
| `[00:38:25–00:39:52]` | Diagonal covariance & horizon | Long horizon makes isotropic local steps accurate and tightens ELBO; few-step (e.g., 4-step) samplers distill from many-step training. |
| `[00:40:25–00:43:04]` | Trajectory ambiguity | Multiple Brownian paths reach $x_t$, so $q(x_{t-1} \mid x_t)$ retains positive variance. |
| `[00:43:50–00:48:45]`; Notes pp. 188–189 Eqs. (14.30)–(14.32) | Anderson citation erratum | Lecture verbally says `"Anderson 1985"` (`[00:45:31]`); `main_notes.pdf` p. 188 accurately cites **Anderson [1982]**, Theorem 14.4.1: $dY_\tau = [-f(Y_\tau, T-\tau) + g(T-\tau)^2 \nabla_x \log p_{T-\tau}(Y_\tau)]\,d\tau + g(T-\tau)\,d\bar{W}_\tau$. |

### Act 4 · Variational ELBO & KL Chain Rule (`s31..s40`; `[00:55:03–01:13:50]` + Notes pp. 184–185, 157, 267–268)

| Source Location | Verification Item | Verified Formula / Fact Adopted |
|---|---|---|
| `[00:55:28–01:01:46]`; Notes p. 157, p. 184 Eqs. (14.14)–(14.15) | ELBO mapping | Map $x \mapsto x_0$, $z \mapsto x_{1:T}$, $Q(z) \mapsto q(x_{1:T} \mid x_0)$; $\log p_\theta(x_0) \ge \mathbb{E}_q[\log p_\theta(x_0 \mid x_{1:T})] - \mathrm{KL}(q(x_{1:T} \mid x_0) \,\|\, p_\theta(x_{1:T}))$. (CC `"elbow"` = ELBO.) |
| `[01:03:36–01:06:25]` | Posterior/prior & KL role | ELBO holds for any valid $Q$; negative KL prevents degenerate memorization $z = x$. |
| `[01:07:10–01:13:50]`; Notes p. 185, pp. 267–268 Lemma A.1.4 | KL chain rule & $L_T$ drop | $\mathrm{KL}(q(x_{1:T} \mid x_0) \,\|\, p_\theta(x_{1:T})) = L_T + \sum_{t=2}^T L_{t-1}$; $L_T$ has zero $\theta$-dependence and $L_T \approx 0$; $\log p_\theta(x_0) \ge -L_0 - \sum_{t=2}^T L_{t-1} = -\sum_{t=0}^{T-1} L_t$ (Eq. 14.17). |

### Act 5 · Tractable Conditioned Posterior & Equal-Covariance KL (`s41..s50`; `[01:13:55–01:22:20]` + Notes pp. 185–186, 266–267)

| Source Location | Verification Item | Verified Formula / Fact Adopted |
|---|---|---|
| `[01:14:19–01:16:48]`; Notes p. 185, p. 266 Lemma A.1.2 | Bayes & joint Gaussian | $q(x_{t-1} \mid x_t, x_0) = \frac{q(x_t \mid x_{t-1}) q(x_{t-1} \mid x_0)}{q(x_t \mid x_0)}$; equivalently Lemma A.1.2 with $A = x_{t-1}, B = x_t$ given fixed $x_0$. |
| `[01:16:59–01:18:27]`; Notes p. 185 Eqs. (14.18)–(14.19) | Exact posterior formulas | $\tilde{\beta}_t = \frac{1-\bar{\alpha}_{t-1}}{1-\bar{\alpha}_t}\beta_t$; $\tilde{\mu}_t(x_t, x_0) = \frac{\sqrt{\bar{\alpha}_{t-1}}\beta_t}{1-\bar{\alpha}_t} x_0 + \frac{\sqrt{\alpha_t}(1-\bar{\alpha}_{t-1})}{1-\bar{\alpha}_t} x_t$. |
| `[01:19:56–01:22:10]`; Notes p. 186 Eqs. (14.20)–(14.21), Lemma A.1.3 | Variance match & KL | Set $\sigma_t^2 = \tilde{\beta}_t$; $\mathrm{KL}(\mathcal{N}(m_1,\Sigma)\|\mathcal{N}(m_2,\Sigma)) = \frac{1}{2}(m_1-m_2)^T \Sigma^{-1} (m_1-m_2)$; $L_{t-1} = \mathbb{E}_q\left[\frac{1}{2\tilde{\beta}_t}\|\tilde{\mu}_t(x_t, x_0) - \mu_\theta(x_t, t)\|_2^2\right]$. |

### Act 6 · Noise-Prediction Reparameterization, $L_0$ & DDPM Loops (`s51..s60`; Notes §14.3 pp. 186–188 + Lecture `[01:22:14–01:22:20]`)

| Source Location | Verification Item | Verified Formula / Fact Adopted |
|---|---|---|
| Notes p. 186 Eqs. (14.22)–(14.24) | Noise reparameterization | $x_0 = \frac{x_t - \sqrt{1-\bar{\alpha}_t}\hat{\epsilon}_t}{\sqrt{\bar{\alpha}_t}} \implies \tilde{\mu}_t = \frac{1}{\sqrt{\alpha_t}}\!\left(x_t - \frac{\beta_t}{\sqrt{1-\bar{\alpha}_t}}\hat{\epsilon}_t\right)$; $\mu_\theta = \frac{1}{\sqrt{\alpha_t}}\!\left(x_t - \frac{\beta_t}{\sqrt{1-\bar{\alpha}_t}}\epsilon_\theta(x_t, t)\right)$; $L_{t-1} = \frac{\beta_t^2}{2\tilde{\beta}_t\alpha_t(1-\bar{\alpha}_t)}\mathbb{E}_{\hat{\epsilon}_t}[\|\hat{\epsilon}_t - \epsilon_\theta(x_t, t)\|_2^2]$. |
| Notes p. 187 Eqs. (14.25)–(14.26), Footnote 5 | $L_0$ unification | $L_0 = \frac{\beta_1}{2\sigma_1^2 \alpha_1}\mathbb{E}_{\hat{\epsilon}_1}[\|\hat{\epsilon}_1 - \epsilon_\theta(x_1, 1)\|_2^2] + \frac{d}{2}\log(2\pi\sigma_1^2)$; discrete pixel truncation in Ho et al. 2020 §3.3. |
| Notes pp. 187–188 Eqs. (14.27)–(14.29) | DDPM training & sampling | Unweighted loss $L_t(\theta) = \|\epsilon - \epsilon_\theta(x_t, t)\|_2^2$ with $x_t = \sqrt{\bar{\alpha}_t}x_0 + \sqrt{1-\bar{\alpha}_t}\epsilon$; reverse sampling $x_{t-1} = \mu_\theta(x_t, t) + \sigma_t \xi$ ($\xi \sim \mathcal{N}(0, I)$ for $t > 1$, $\xi = 0$ for $t = 1$). |

## Assets & Licensing

Lecture video, official manual English subtitles, and Stanford CS229 Spring 2026 Lecture Notes (`main_notes.pdf`) remain copyright Stanford University and authors Tengyu Ma & Andrew Ng. All animations, 3D mathematical stages (`cinema3d.ts`), Gaussian density morphs, and archival plates are rendered natively from code (True 3B1B v4 Remotion Canvas 2D / Skia), without redistributing raw lecture video clips, audio tracks, or PDF page scans. Exactly **3 archival 300gsm cotton-paper plates** appear at `s07` (Act 1), `s28` (Act 3), and `s54` (Act 6), spaced 21 and 26 scenes apart (`> 15 min >> 5 min`), each cleanly cited at the bottom right.
