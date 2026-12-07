# Primary Sources & Fact-Verification Ledger · CS229 L11 (Unsupervised Learning II: EM Algorithm, ELBO / VAE & Principal Components Analysis)

## Primary Lecture Recording & Official Course Notes

- **Primary Lecture Recording**: **Chris Ré**, [Stanford CS229: Machine Learning · Spring 2026 · Lecture 10](https://www.youtube.com/watch?v=sUS-eTa0l6s), total duration `01:19:59` (`4,799s`). Local official manual human English CC transcript: `local/transcripts/cs229-spring2026/cs229-l10-spr26.en.txt` (**3,445 lines**, `[00:00:05]`–`[01:19:59]`).
- **Official Spring 2026 Course Notes**: **Tengyu Ma & Andrew Ng**, [Stanford CS229 Lecture Notes (`main_notes.pdf`)](https://cs229.stanford.edu/main_notes.pdf) (local archive `local/sources/cs229/main_notes.pdf`, 278 PDF pages; plain text `local/sources/cs229/main_notes.txt`, 15,901 lines; page offset `PDF page = printed page + 1`). Directly verified sections for this lecture:
  - **Ch. 11.1 EM for mixture of Gaussians**: printed pp. 150–152 / PDF pp. 151–153 (`z^{(i)} \sim \mathrm{Multinomial}(\phi)`, `x^{(i)} | z^{(i)}=j \sim \mathcal{N}(\mu_j, \Sigma_j)`, incomplete vs complete log-likelihood, soft weights `w_j^{(i)}` vs hard k-means `c^{(i)}`).
  - **Ch. 11.2 Jensen's inequality**: printed pp. 153–154 / PDF pp. 154–155 (`f''(x) \ge 0` / Hessian `H \succeq 0`, `\mathbb{E}[f(X)] \ge f(\mathbb{E}[X])`, strict equality iff `X = \mathbb{E}[X]` a.s., concave reversal for `\log x` with `f''(x) = -1/x^2 < 0`).
  - **Ch. 11.3 General EM algorithms**: printed pp. 154–159 / PDF pp. 155–160 (Equations 11.1–11.14: marginalization, `Q(z)` reweighting, `\mathrm{ELBO}(x; Q, \theta)`, exact posterior tightness `Q(z) = p(z|x;\theta)`, multi-example `Q_1, \dots, Q_n`, 3-line monotonic convergence proof `\ell(\theta^{(t+1)}) \ge \ell(\theta^{(t)})`, alternating maximization of `\mathrm{ELBO}(Q, \theta)`).
  - **Ch. 11.3.1 Other interpretation of ELBO**: printed p. 160 / PDF p. 161 (Equation 11.15 `\mathrm{ELBO}(x; Q, \theta) = \mathbb{E}_{z\sim Q}[\log p(x|z;\theta)] - D_{\mathrm{KL}}(Q\|p_z)`, Equation 11.16 KL divergence definition, Equation 11.17 `\mathrm{ELBO}(x; Q, \theta) = \log p(x) - D_{\mathrm{KL}}(Q\|p_{z|x})`).
  - **Ch. 11.4 Mixture of Gaussians revisited**: printed pp. 160–162 / PDF pp. 161–163 (E-step `w_j^{(i)} = Q_i(z^{(i)}=j)`, M-step full gradient derivation for `\mu_\ell`, constrained Lagrangian `\mathcal{L}(\phi) = \sum_{i,j} w_j^{(i)}\log\phi_j + \beta(\sum_j \phi_j - 1)` yielding `-\beta = n` and `\phi_j := \frac{1}{n}\sum_i w_j^{(i)}`).
  - **Ch. 11.5 Variational inference and variational auto-encoder**: printed pp. 162–166 / PDF pp. 163–167 (Equations 11.18–11.25: neural decoder `g(z;\theta)`, variational family `\mathcal{Q}`, mean-field factorization, amortized diagonal-Gaussian encoder `Q_i = \mathcal{N}(q(x^{(i)};\phi), \mathrm{diag}(v(x^{(i)};\psi))^2)`, joint stochastic gradient ascent over `(\theta, \phi, \psi)`, and re-parameterization trick `z^{(i)} = q(x^{(i)};\phi) + v(x^{(i)};\psi) \odot \xi^{(i)}`, `\xi^{(i)} \sim \mathcal{N}(0, I_k)`).
  - **Ch. 12 Principal components analysis**: printed pp. 167–172 / PDF pp. 168–173 (automobile mph/kph & speed/seats redundancy, RC helicopter pilot skill/enjoyment "karma", normalization `(x_j^{(i)} - \mu_j)/\sigma_j` and exceptions for zero-mean acoustic signals and `0..255` grayscale pixels, maximizing `u^T \Sigma u` s.t. `\|u\|_2 = 1`, Lagrange multiplier `\Sigma u = \lambda u`, top-`k` coordinates `y^{(i)} \in \mathbb{R}^k`, minimizing projection error, compression, 2D/3D visualization, supervised preprocessing / VC dimension, noise reduction, and `100 \times 100 = 10,000`-dim Eigenfaces retrieval via `\|y^{(i)} - y^{(j)}\|_2`).
  - **Ch. 13 Independent components analysis** (closing bridge only): printed p. 173 / PDF p. 174 (cocktail party problem `x = As`).
- **Scene-by-Scene Mapping**: All 60 scenes (`s01..s60`) are mapped verbatim to timestamps and notes pages in [transcript.md](transcript.md) and [storyboard.md](storyboard.md).

## Foundational Academic References Cited in Notes & Lecture

- **EM Algorithm**: A. P. Dempster, N. M. Laird & D. B. Rubin (1977), *Maximum Likelihood from Incomplete Data via the EM Algorithm*, Journal of the Royal Statistical Society Series B 39(1): 1–38 (historical origin of general EM referenced in s59).
- **Variational Auto-Encoder**: Diederik P. Kingma & Max Welling (2013/2014), *Auto-Encoding Variational Bayes*, ICLR 2014 (cited explicitly in `main_notes.pdf` Ch. 11.5, pp. 162, 166).
- **Variational Inference Survey**: David M. Blei, Alp Kucukelbir & Jon D. McAuliffe (2017), *Variational Inference: A Review for Statisticians*, JASA 112(518): 859–877 (cited explicitly in `main_notes.pdf` Ch. 11.5, p. 163).
- **Eigenfaces**: Matthew Turk & Alex Pentland (1991), *Eigenfaces for Recognition*, Journal of Cognitive Neuroscience 3(1): 71–86 (background for the `100 \times 100` Eigenfaces case study in `main_notes.pdf` Ch. 12, p. 172).

## Per-Act Formula, Numerical & Terminology Verification Table

### Act 1 · Latent Structure, Jensen's Inequality & EM Surrogate (s01–s10)

| Source Location | Verified Item | Exact Value / Mathematical Form |
|---|---|---|
| `[00:01:18–00:03:10]` | Photon plate & GMM review | Photons `x^{(i)}`, latent source `z^{(i)}`, soft assignment `50% / 50%` midpoint vs confident source 2; multivariate Gaussian ellipses aligned with covariance eigenvectors. |
| `main_notes.pdf` pp. 150–151 | Incomplete vs complete likelihood | `\ell(\phi,\mu,\Sigma) = \sum_{i=1}^n \log \sum_{z^{(i)}=1}^k p(x^{(i)}|z^{(i)};\mu,\Sigma)p(z^{(i)};\phi)`. |
| `[00:04:26–00:06:08]`; Notes pp. 153–154 | Jensen's inequality | Convex `f'' \ge 0` (`H \succeq 0`): `\mathbb{E}[f(X)] \ge f(\mathbb{E}[X])`; strictly concave `\log x` (`f''(x) = -1/x^2 < 0`) reverses sign; strict equality iff `X = \mathbb{E}[X]` a.s. |
| `[00:06:11–00:12:48]` | Surrogate `L_t(\theta)` | Global lower bound `L_t(\theta) \le \ell(\theta)` and tight at `\theta^{(t)}`: `L_t(\theta^{(t)}) = \ell(\theta^{(t)})`; M-step `\theta^{(t+1)} = \arg\max_\theta L_t(\theta)`. |

### Act 2 · General EM, Tightness & ELBO (s11–s20)

| Source Location | Verified Item | Exact Value / Mathematical Form |
|---|---|---|
| `[00:13:15–00:16:48]`; Notes Eq. (11.5)–(11.10) | Single-point ELBO | `\log p(x;\theta) = \log \mathbb{E}_{z\sim Q}[p(x,z;\theta)/Q(z)] \ge \sum_z Q(z)\log\frac{p(x,z;\theta)}{Q(z)} = \mathrm{ELBO}(x; Q, \theta)`. |
| `[00:20:49–00:23:20]`; Notes Eq. (11.8) | Exact tightness | `p(x,z;\theta)/Q(z) = c` independent of `z` `\implies` `Q(z) = p(z|x;\theta)`. |
| `[00:16:50–00:18:32]`; Notes Eq. (11.11)–(11.13) | Dataset bound & monotonicity | Per-point `Q_i(z^{(i)}) = p(z^{(i)}|x^{(i)};\theta)`; `\ell(\theta^{(t+1)}) \ge \sum_i \mathrm{ELBO}(x^{(i)};Q_i^{(t)},\theta^{(t+1)}) \ge \sum_i \mathrm{ELBO}(x^{(i)};Q_i^{(t)},\theta^{(t)}) = \ell(\theta^{(t)})`. |
| Notes Ch. 11.3.1 Eq. (11.15)–(11.17) | ELBO–KL duality | `\mathrm{ELBO}(x;Q,\theta) = \log p(x) - D_{\mathrm{KL}}(Q\|p_{z|x}) = \mathbb{E}_{z\sim Q}[\log p(x|z;\theta)] - D_{\mathrm{KL}}(Q\|p_z)`. |
| `[00:24:10–00:30:55]` | Lecture Q&A facts | ELBO used underneath diffusion models; `Q_i` reflects algorithmic belief (`60-40`, `50-50`) under assumed latent factorization `p(x,z;\theta)`. |

### Act 3 · GMM Revisited & Variational Inference / VAE (s21–s30)

| Source Location | Verified Item | Exact Value / Mathematical Form |
|---|---|---|
| `[00:35:30–00:39:00]`; Notes p. 160 | GMM E-step | `w_j^{(i)} = p(z^{(i)}=j|x^{(i)};\phi,\mu,\Sigma)` via Bayes' rule; `1,000×` larger `\phi_2` shifts posterior numerator linearly. |
| `[00:40:28–00:46:50]`; Notes p. 161 | GMM M-step `\mu_\ell` & `\Sigma_j` | `\mu_j \in \mathbb{R}^d`, symmetric PSD `\Sigma_j \in \mathbb{R}^{d\times d}`; full-rank `\Sigma_\ell` left-cancels `\Sigma_\ell^{-1}` giving `\mu_\ell := \frac{\sum_i w_\ell^{(i)} x^{(i)}}{\sum_i w_\ell^{(i)}}`. |
| `[00:47:15–00:48:00]`; Notes pp. 161–162 | GMM M-step `\phi_j` Lagrangian | `\mathcal{L}(\phi) = \sum_{i,j} w_j^{(i)}\log\phi_j + \beta(\sum_j \phi_j - 1)`, `-\beta = n`, `\phi_j := \frac{1}{n}\sum_i w_j^{(i)}`. |
| Notes Ch. 11.5 Eq. (11.18)–(11.25) | VI & VAE | `z \sim \mathcal{N}(0, I_k)`, `x|z \sim \mathcal{N}(g(z;\theta), \sigma^2 I_d)`; mean-field `\prod_m Q_i^m(z_m)`; encoder `Q_i = \mathcal{N}(q(x^{(i)};\phi), \mathrm{diag}(v(x^{(i)};\psi))^2)`; re-parameterization `z^{(i)} = q(x^{(i)};\phi) + v(x^{(i)};\psi) \odot \xi^{(i)}`, `\xi^{(i)} \sim \mathcal{N}(0, I_k)`. |

### Act 4 · PCA Intuition, Preprocessing & Projection (s31–s40)

| Source Location | Verified Item | Exact Value / Mathematical Form |
|---|---|---|
| `[00:49:36–00:51:36]` | Car MPG dataset | City MPG vs Highway MPG: SUVs/trucks (low), economy sedans (mid), hybrids (high); `u_1` = overall efficiency, `u_2` = highway vs city contrast. |
| Notes pp. 167–168 | Redundancy & RC pilots | Car speed in mph vs kph (`d-1` subspace); RC helicopter pilot skill `x_1` vs enjoyment `x_2` ("piloting karma" along `u_1`). |
| `[00:51:37–00:55:33]`; Notes p. 168 | Centering & rescaling | `x_j^{(i)} \leftarrow (x_j^{(i)} - \mu_j)/\sigma_j`; uncentered cloud points `u_1` toward cluster mean; feet vs miles (`5,280` ft/mi) hijacks variance; exceptions: zero-mean speech, uniform `0..255` grayscale pixels. |
| `[00:56:33–01:02:20]` | Projection & residual duality | `\arg\min_\alpha \|x - \alpha u_1\|_2^2 = u_1^T x` (`\|u_1\|_2=1`); maximizing projected variance `\iff` minimizing perpendicular squared residuals. |

### Act 5 · Spectral Theorem & Spectral Stability (s41–s50)

| Source Location | Verified Item | Exact Value / Mathematical Form |
|---|---|---|
| `[01:02:22–01:14:33]`; Notes p. 171 | Empirical covariance & spectral form | `\Sigma = \frac{1}{n}\sum_{i=1}^n x^{(i)} x^{(i)T} = U \Lambda U^T`, `\lambda_1 \ge \dots \ge \lambda_d \ge 0`; `u^T \Sigma u = \sum_{j=1}^d \lambda_j \alpha_j^2` maximized at `u_1` (`\Sigma u = \lambda u`). |
| `[01:11:48–01:15:40]` | Eigengap stability | `\lambda_1 = 1.0, \lambda_2 = 0.5` unique vs `\lambda_1 = \lambda_2` entire subspace; near-tied eigenvalues cause run-to-run coordinate rotation breaking downstream linear classifiers. |
| `[01:15:46–01:16:37]` | Trace shortcut | Total variance `\sum_{j=1}^d \lambda_j = \mathrm{tr}(\Sigma) = \sum_{j=1}^d \Sigma_{jj}`; thin PCA computes only top `k` (e.g., `k=3`) directions. |

### Act 6 · Applications, Eigenfaces & Synthesis (s51–s60)

| Source Location | Verified Item | Exact Value / Mathematical Form |
|---|---|---|
| Notes p. 172 | Four PCA applications | Compression (`\mathbb{R}^d \to \mathbb{R}^k`), 2D/3D visualization, supervised preprocessing (smaller VC dimension), denoising. |
| Notes p. 172 | Eigenfaces | `100 \times 100` grayscale portraits `\implies x^{(i)} \in \mathbb{R}^{10000}` (`0..255` scale); face retrieval via `\|y^{(i)} - y^{(j)}\|_2`. |
| `[01:06:45–01:07:07]`, `[01:17:45–01:19:46]` | Missing data & structural duality | Impute missing data rather than blindly dropping rows; EM assumes latent probabilistic structure vs PCA assumes separated linear subspaces. |

## Asset & Archival Cotton-Paper Plate Provenance

All lecture video recordings, manual transcripts, and official course notes belong to Stanford University and their respective authors (Chris Ré, Tengyu Ma, Andrew Ng). Every visual, 3D mathematical surface, contour ellipse, neural architecture, and eigenface grid is procedurally rendered natively in Remotion Canvas 2D / True 3B1B v4 (`cinema3d.ts`, `paper-texture.ts`), embedding zero video clips, raw audio, or PDF screenshots. Exactly **3** 300gsm archival cotton-paper plates (`g.paper`) are scheduled — **s06** (`Ma & Ng, CS229 Notes, Ch. 11.2, pp. 153–154`), **s24** (`Ma & Ng, CS229 Notes, Ch. 11.4, pp. 161–162`), and **s57** (`Ma & Ng, CS229 Notes, Ch. 11–12, pp. 154–172`) — spaced 18 scenes (~13 min) and 33 scenes (~24 min) apart (`>> 5 min` minimum), 100% pure English + LaTeX math with zero on-screen CJK.
