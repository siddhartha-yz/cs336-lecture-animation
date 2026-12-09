# 分镜 · CS229 L10（Unsupervised Learning I: K-Means Clustering & Gaussian Mixture Models）

> **体量与风格**：6 幕 · 60 镜（`s01..s60`，每幕 10 镜）· 60 fps · **CS229 Master Edition 英文教授原声 `gemini:Orus`**（`Vertex AI global · gemini-3.8-flash-tts`，~155 词/分，全片 6,957 英文词，总片长约 44.9 分钟 `master`）+ **100% 纯英文极简画布（`on_screen_terms: "en"`）** + 外挂双语字幕（`subtitle_mode: "external"`，`--no-subtitles` 无硬字幕母片 + Cloud STT 后置导出 `.en.srt`/`.zh.srt`/`.zh.vtt`/`.zh.ass` 软封装）。100% 忠实于 Stanford CS229 Spring 2026 Lecture 9（主讲 **Chris Ré**，YouTube `https://www.youtube.com/watch?v=bSmIGBCoffA`，人工英文字稿 `cs229-l09-spr26.en.txt`，`01:16:23`）与官方课程笔记 `main_notes.pdf`（Ch. 10 pp. 147–149、Ch. 11.1 pp. 150–153、Ch. 11.2–11.3 pp. 153–156）。
>
> **True 3B1B v4 视觉与排版硬纪律（Locked · Zero-Chinese-On-Screen）**：
> - **ZERO 画面中文（`on_screen_terms: "en"` / `[V4-NO-ON-SCREEN-CJK]`）**：1920×1080 画布与全部 3 处 300gsm 档案棉纸卡片上**严禁出现任何汉字**！画面仅保留宏大纯粹几何动画、单次 `g.tex` 公式与极稀疏 1–3 英文词物件标注；中文 100% 放外挂/软封装字幕。
> - **0 抖动锁定 2D 相机（`ampScale=0, ampY=0` / `[V4-BREATHE-JITTER]`）**：静态阅读帧严格满足 `60-frame static-shimmer = 0`，禁止闲置正弦呼吸缩放/微晃。
> - **4× 超采样无 Hinting 文字引擎（`TEXT_BAKE_SIZE = 128`）**：所有英文标注与公式柔滑抗锯齿、零像素跳格。
> - **ZERO 杂乱文案与禁令（`[V4-TEXT-CLUTTER]`）**：0 顶部 PPT 标题栏/角标药丸、0 `g.glass()`、0 底部三栏摘要横幅、0 `bilingualAnchor()`、0 >48 字符非纸卡解说长句、0 拆散横拼 `g.tex`、0 非零 `write:` 底值、0 底部字幕区（`y = 890..1080`）侵入。
> - **4 处提问镜（`180f / 3.0s` 金色思考窗）**：**`s14`**（Act 2）、**`s26`**（Act 3）、**`s39`**（Act 4）、**`s49`**（Act 5）；口播结束前严禁提前旋转圆弧，`(960, 843)` 保持绝对净空。
> - **恰好 3 处 300gsm 档案棉纸推导卡（`g.paper` + `PAPER_INK` + `g.watercolor` + `g.inkLine` + `g.booktabsRule`）**：
>   1. **Plate #1 · Act 1 · `s08`**（~5.5 min）：*The K-Means Algorithm*（`Ma & Ng, CS229 Notes, Ch. 10, p. 147`）
>   2. **Plate #2 · Act 3 · `s22`**（~15.5 min，距 Plate #1 间隔 14 镜 ≈ 10.0 min `>> 5 min`）：*Distortion & Coordinate Descent*（`Ma & Ng, CS229 Notes, Ch. 10, pp. 148–149`）
>   3. **Plate #3 · Act 6 · `s56`**（~40.5 min，距 Plate #2 间隔 34 镜 ≈ 24.5 min `>> 5 min`）：*Jensen's Inequality & EM Lower Bound*（`Ma & Ng, CS229 Notes, Ch. 11.2–11.3, pp. 153–156`）

---

## Act 1 · Unsupervised Learning & The K-Means Mechanics（`s01`–`s10`）

> 对应原录 `[00:00:05–00:14:07]` + `main_notes.pdf` Part IV p. 146, Ch. 10 pp. 147–148。含 **Cotton-Paper Plate #1（`s08`）**。核心视觉标杆：标签抹除几何蜕变、Voronoi 垂直平分线切割与 3D 质心迁移舞台。

1. **`s01`**（`prose`）
   - **Visual Stage**: Pure `#000000` canvas. Left-to-right constellation of unlabeled white glowing dots drifts into two soft clouds; a subtle cyan Voronoi bisector forms on the left (`k-means`) while glowing concentric Gaussian contour rings bloom on the right (`GMM`), joined at center by a golden feedback arc (`EM` / `ELBO`).
   - **On-Screen Labels (EN only)**: `k-means` | `GMM` | `EM · ELBO`

2. **`s02`**（`prose`）
   - **Visual Stage**: Minimalist geometric balance scale / duality diagram with zero cards: left arm displays sharp polygonal hard cells (`Hard Partition`), right arm displays smooth translucent Gaussian contours (`Soft Density`), linked by three clean directional arrows emerging from an unlabeled point cloud (`Model` → `Structure` → `Signal`).
   - **On-Screen Labels (EN only)**: `Hard Partition` | `Soft Density` | `Structure`

3. **`s03`**（`prose`）
   - **Visual Stage**: Split 2D coordinate plane. Left plane holds cyan `+` crosses and coral `−` circles cleanly split by a glowing gold linear boundary (`Supervised`); as the animation progresses, every `+` and `−` morphs smoothly into identical neutral ivory dots on the right plane while the gold boundary dissolves into open space (`Unsupervised`).
   - **On-Screen Labels (EN only)**: `Supervised` | `Unsupervised`

4. **`s04`**（`prose`）
   - **Visual Stage**: `cinema3d.ts` 3D landscape contrast: left miniature smooth convex bowl with a unique glowing minimum (`Supervised`); right rugged multi-valley non-convex surface with glowing local basins (`NP-Hard`). Two opposing clean gradient bars (`g.gradRect`) show `Stronger Assumptions` rising as `Weaker Guarantees` settles.
   - **On-Screen Labels (EN only)**: `Stronger Assumptions` | `Weaker Guarantees` | `NP-Hard`

5. **`s05`**（`prose`）
   - **Visual Stage**: Clean 2D coordinate plane displaying two distinct unlabeled clouds (lower-left and upper-right). Single-call `g.tex` floats centered above (`y = 140`): `\{x^{(1)}, \dots, x^{(n)}\} \subset \mathbb{R}^d, \quad c^{(i)} \in \{1, \dots, k\}`. Two specific sample points highlight gently as `x^{(1)}` and `x^{(2)}` with `k = 2`.
   - **On-Screen Labels (EN only)**: `k = 2` | `x^{(1)}` | `x^{(2)}`

6. **`s06`**（`prose`）
   - **Visual Stage**: Same two unlabeled clouds; two crisp glowing crosses drop onto random starting locations in space — cyan `\mu_1` and coral `\mu_2` — with subtle dotted guide trajectories hinting toward the geometric centers of the two clouds. Single-call `g.tex`: `\mu_1, \dots, \mu_k \in \mathbb{R}^d`.
   - **On-Screen Labels (EN only)**: `\mu_1` | `\mu_2` | `Centroids`

7. **`s07`**（`prose`）
   - **Visual Stage**: From each sample point `x^{(i)}`, dual glowing distance rays extend simultaneously to `\mu_1` and `\mu_2`; the shorter ray brightens and locks while the perpendicular Voronoi bisector appears cleanly between `\mu_1` and `\mu_2`, coloring each point cyan or coral. Top single-call `g.tex`: `c^{(i)} := \arg\min_j \|x^{(i)} - \mu_j\|^2`.
   - **On-Screen Labels (EN only)**: `Voronoi Bisector` | `Nearest Centroid`

8. **`s08`**（`reveal` · **Cotton-Paper Plate #1 · Act 1**）
   - **Visual Stage**: Archival 300gsm cotton-paper plate (`g.paper`, `x ∈ [140, 1780]`, `y ∈ [96, 856]`) with subtle `g.watercolor` indigo/ochre wash, crisp `g.booktabsRule` horizontal rules, and `PAPER_INK` typography (0 CJK!). Displays the complete two-step k-means derivation: single-call `g.tex` for assignment `c^{(i)} := \arg\min_j \|x^{(i)} - \mu_j\|^2` and centroid mean `\mu_j := \frac{\sum_{i=1}^n \mathbf{1}\{c^{(i)}=j\}\,x^{(i)}}{\sum_{i=1}^n \mathbf{1}\{c^{(i)}=j\}}`, paired with a miniature ink-and-watercolor geometric vector average diagram (`g.inkLine`). Footnote bottom-right: `Ma & Ng, CS229 Notes, Ch. 10, p. 147`.
   - **On-Screen Labels (EN only)**: `k-Means Algorithm` | `Assign` | `Update`

9. **`s09`**（`prose`）
   - **Visual Stage**: Return to pure `#000000` canvas. Side-by-side identical two-cloud partition: left plane labels lower-left cyan (`\mu_1`) and upper-right coral (`\mu_2`); right plane swaps colors and indices (`\mu_2` lower-left, `\mu_1` upper-right). A glowing bidirectional permutation arc (`\mu_1 \leftrightarrow \mu_2`) links the two identical partitions.
   - **On-Screen Labels (EN only)**: `Label Symmetry` | `\mu_1 \leftrightarrow \mu_2`

10. **`s10`**（`prose`）
    - **Visual Stage**: Continuous fluid 2-iteration trace faithful to Figure 10.1 (`main_notes.pdf` p. 148): misaligned random crosses (`t = 0`) → assign & slide (`t = 1`, perpendicular bisector rotates smoothly) → clean separation (`t = 2`, every point stays unchanged) → golden lock halo confirming fixed point `c^{(t+1)} = c^{(t)}`.
    - **On-Screen Labels (EN only)**: `t = 0` | `t = 1` | `t = 2` | `Converged`

---

## Act 2 · Convergence, NP-Hardness, Local Minima & K-Means++（`s11`–`s20`）

> 对应原录 `[00:14:08–00:21:17]` + `main_notes.pdf` Ch. 10 pp. 148–149。含 **Question #1（`s14`）**。核心视觉标杆：分散边缘点拉锯动画、3D 畸变曲面阶梯下降（`cinema3d.ts`）、四团多局部极小陷阱与 `k-means++` 平方距离概率扩散热图。

11. **`s11`**（`prose`）
    - **Visual Stage**: Left half shows a hypothetical discrete state ring of finite partitions with a pulsing dashed oscillation loop (`Cycle?`); right half shows a wildly scattered uniform cloud with two centroids tugging ambiguously over three central boundary points.
    - **On-Screen Labels (EN only)**: `Finite States` | `Scattered Cloud`

12. **`s12`**（`prose`）
    - **Visual Stage**: Luminous cyan and coral residual segments connect every training point `x^{(i)}` to its assigned centroid `\mu_{c^{(i)}}`, each labeled by a subtle squared-length glow halo; all squared lengths stream downward into a single glowing scalar meter for `J(c, \mu)`. Top single-call `g.tex`: `J(c, \mu) = \sum_{i=1}^n \|x^{(i)} - \mu_{c^{(i)}}\|^2`.
    - **On-Screen Labels (EN only)**: `Distortion` | `J(c, \mu)`

13. **`s13`**（`prose`）
    - **Visual Stage**: Split-phase optimization choreography. Left: centroids freeze with lock rings while individual points flip to shorter residual segments, dropping a step-function plot of `J` downward; right: assignments freeze while a 1D quadratic parabola `\sum \|x^{(i)}-\mu_j\|^2` slides `\mu_j` straight to its zero-gradient vertex `\nabla_{\mu_j} J = 0`.
    - **On-Screen Labels (EN only)**: `Fix \mu` | `Fix c` | `\nabla_{\mu_j} J = 0`

14. **`s14`**（`question` · **Question #1 · 180f Golden Countdown at `(960, 843)`**）
    - **Visual Stage**: Monotone staircase plot `J^{(0)} \ge J^{(1)} \ge J^{(2)} \ge \dots \ge 0` settling cleanly above the `J = 0` floor on the left; on the right, `cinema3d.ts` renders a misty multi-valley 3D distortion surface where a glowing trajectory stops in a valley while a deeper hidden valley glimmers behind a ridge. Strict clearance at `(960, 843)` for the `180f / 3.0s` `#FFD43B` countdown arc (appears ONLY after narration ends).
    - **On-Screen Labels (EN only)**: `J \ge 0` | `Monotone Descent` | `Global Minimum`

15. **`s15`**（`reveal`）
    - **Visual Stage**: `cinema3d.ts` full-width 3D non-convex distortion surface illuminated in deep indigo and cyan wireframe, contrasting fast evaluation (`Verify J(c,\mu)`) with an exploding combinatorial tree of `k^n` partitions (`NP-Hard`). A glowing gold marker halts in a mid-elevation basin clearly above the deeper emerald global trough.
    - **On-Screen Labels (EN only)**: `Non-Convex` | `NP-Hard` | `Local Optimum`

16. **`s16`**（`prose`）
    - **Visual Stage**: Side-by-side 2D comparison of the exact same 3-cluster asymmetric dataset. Left: optimal partition with one centroid centered in each cloud (`Low J`). Right: trapped bad local minimum where two centroids split the dense bottom cloud and one centroid straddles the two upper clouds (`High J`, both update steps verified stationary).
    - **On-Screen Labels (EN only)**: `Global Minimum` | `Local Trap`

17. **`s17`**（`prose`）
    - **Visual Stage**: Deterministic flow field over a 2D basin-of-attraction map (`cinema3d.ts` contour ridges): two different random seed drops (`Init A`, `Init B`) follow completely deterministic streamlines into two distinct valleys, visually isolating `Step 1` as the sole entry point of randomness.
    - **On-Screen Labels (EN only)**: `Deterministic Loop` | `Init A` | `Init B`

18. **`s18`**（`prose`）
    - **Visual Stage**: Five compact synchronized mini-runs execute in a clean horizontal ribbon (`Run 1..5`), each dropping into a different local distortion level plotted as a glowing vertical height bar (`g.gradRect`); a golden bracket sweeps across and highlights the lowest-distortion survivor `\min_r J_r`.
    - **On-Screen Labels (EN only)**: `Random Restarts` | `\min J(c, \mu)`

19. **`s19`**（`prose`）
    - **Visual Stage**: Step-by-step animation of **k-means++** seeding on 4 separated clouds: first seed `\mu_1` drops uniformly onto cloud 1; a radial squared-distance probability heatmap `D(x)^2` illuminates distant clouds 2, 3, and 4 brightly while darkening cloud 1; subsequent seeds `\mu_2, \mu_3, \mu_4` snap naturally into distinct clouds. Single-call `g.tex`: `P(x) \propto D(x)^2`.
    - **On-Screen Labels (EN only)**: `k-means++` | `D(x)^2 Weighting`

20. **`s20`**（`prose`）
    - **Visual Stage**: Clean ratio bar comparing expected k-means++ cost against optimal cost `J^*` (`\mathbb{E}[J] \le \alpha \, J^*`), paired on the right with a cautionary geometric contrast: two concentric ring clusters where minimizing squared distance slices both rings in half despite low `J`.
    - **On-Screen Labels (EN only)**: `Approximation Ratio` | `Cost \neq Meaning`

---

## Act 3 · High Dimensions, Model Assumptions & Choosing K（`s21`–`s30`）

> 对应原录 `[00:21:19–00:29:45]` + `main_notes.pdf` Ch. 10 pp. 148–149。含 **Cotton-Paper Plate #2（`s22`）** 与 **Question #2（`s26`）**。核心视觉标杆：高维球壳体积集中（`cinema3d.ts`）、无结构噪声强行切片、四小团双尺度悖论与畸变随 `k \to n` 坍缩为零。

21. **`s21`**（`prose`）
    - **Visual Stage**: Two dense heavy point masses separated by a sparse bridge of edge points; as the boundary inches pixel by pixel across one edge point at a time, an accompanying distortion curve `J(t)` descends monotonically yet flattens into a long slow tail, hitting a clean vertical `Max Iter` line.
    - **On-Screen Labels (EN only)**: `Slow Tail` | `Monotone` | `Max Iter`

22. **`s22`**（`reveal` · **Cotton-Paper Plate #2 · Act 3**）
    - **Visual Stage**: Archival 300gsm cotton-paper plate (`g.paper`, `x ∈ [140, 1780]`, `y ∈ [96, 856]`) with muted terracotta and slate watercolor washes (`g.watercolor`), `g.booktabsRule` dividers, and `PAPER_INK` ink strokes (0 CJK!). Single-call `g.tex` derivation of the distortion objective `J(c, \mu) = \sum_{i=1}^n \|x^{(i)} - \mu_{c^{(i)}}\|^2` and block coordinate descent chain `J(c^{(t+1)}, \mu^{(t+1)}) \le J(c^{(t+1)}, \mu^{(t)}) \le J(c^{(t)}, \mu^{(t)})`, accompanied by a crisp ink-drawn 2D coordinate-descent staircase (`c`-axis vs. `\mu`-axis). Footnote: `Ma & Ng, CS229 Notes, Ch. 10, pp. 148–149`.
    - **On-Screen Labels (EN only)**: `Coordinate Descent` | `Distortion J(c, \mu)`

23. **`s23`**（`prose`）
    - **Visual Stage**: Return to pure `#000000` canvas. `cinema3d.ts` renders a glowing translucent unit sphere morphing across dimensions `d = 2 \to 3 \to 10 \to 100`: interior volume drains outward until nearly 100% of sampled points concentrate in a razor-thin glowing outer shell (`1 - (1-\epsilon)^d`), while a distance histogram shows `d_{\min}` and `d_{\max}` collapsing together.
    - **On-Screen Labels (EN only)**: `High Dimensions` | `Outer Shell` | `d_{\min} \approx d_{\max}`

24. **`s24`**（`prose`）
    - **Visual Stage**: A completely uniform random spray of ivory points fills a square canvas; running `k = 3` k-means cleanly draws three crisp Voronoi polygons and places three centroids, yet fading the partition lines reveals zero underlying density peaks — pure algorithmic artifact.
    - **On-Screen Labels (EN only)**: `Uniform Noise` | `k = 3` | `Artifact`

25. **`s25`**（`prose`）
    - **Visual Stage**: Dual clean scientific panels (no glass cards, pure vector geometry): left renders a minimalist glowing gene-expression heatmap matrix clustering homolog rows (`Gene Expression`); right renders celestial star emission spectra curves grouping into distinct colored spectral classes (`Stellar Spectra`), both linked to an external validation checkmark arc.
    - **On-Screen Labels (EN only)**: `Gene Homologs` | `Star Spectra` | `External Validation`

26. **`s26`**（`question` · **Question #2 · 180f Golden Countdown at `(960, 843)`**）
    - **Visual Stage**: Center-top canvas displays four tight clouds arranged in two close pairs (`2 \times 2` hierarchy). Smooth glowing contour loops toggle across `k = 2` (two clean macro-clusters), `k = 4` (four tight sub-clusters), and `k = 3` (awkward asymmetric split). Bottom-right previews `J(k)` markers for `k = 1, 2, 3, 4` with `(960, 843)` kept completely clear for the post-speech `180f` golden countdown ring.
    - **On-Screen Labels (EN only)**: `k = 2` | `k = 3` | `k = 4`

27. **`s27`**（`reveal`）
    - **Visual Stage**: Synchronized dual view: left displays a dataset of `n = 24` points as centroids multiply from `k = 1 \to 2 \to 4 \to 8 \to 24` until every single point wears its own glowing centroid cross; right plots the smooth monotonically falling curve `J(k)` plunging straight to exact `J(n) = 0`. Single-call `g.tex`: `k = n \implies J(c, \mu) = 0`.
    - **On-Screen Labels (EN only)**: `k \to n` | `J(n) = 0`

28. **`s28`**（`prose`）
    - **Visual Stage**: Clean branching conceptual map from `Domain Hypothesis` to three geometric instantiations: `k = 2` (`Event vs. None`), `k = 5` (`5 Physical Sources`), and `Multi-k` (`Exploratory Lens`), each rendered as an unobtrusive miniature point cloud without cards or prose sentences.
    - **On-Screen Labels (EN only)**: `Modeling Choice` | `k = 2` | `k = 5`

29. **`s29`**（`prose`）
    - **Visual Stage**: Left contrasts two crescent-shaped spatial clusters (`Domain Shape`) where raw distortion offers no internal proof; right previews a glowing decreasing bar spectrum of eigenvalues (`\lambda_1, \lambda_2, \dots`, `PCA Preview`), then shifts toward a smooth Gaussian density overlay.
    - **On-Screen Labels (EN only)**: `Auxiliary Knowledge` | `PCA Eigenvalues`

30. **`s30`**（`prose`）
    - **Visual Stage**: Dramatic true-3B1B geometric metamorphosis: rigid cyan/coral Voronoi straight walls around circular k-means clusters dissolve softly into translucent, overlapping, tilted elliptical Gaussian density clouds with smooth probability gradients across the overlap zone.
    - **On-Screen Labels (EN only)**: `k-Means` | `Gaussian Mixture`

---

## Act 4 · Gaussian Mixture Models & Latent Variables（`s31`–`s40`）

> 对应原录 `[00:29:47–00:50:04]` + `main_notes.pdf` Ch. 11.1 pp. 150–151。含 **Question #3（`s39`）**。核心视觉标杆：天文光子探测器底板（类星体 vs 恒星盘）、`cinema3d.ts` 多元高斯曲面与三种协方差椭圆族、一维前向生成抽样器与“对数内求和”耦合并壁。

31. **`s31`**（`prose`）
    - **Visual Stage**: Deep night-sky `#000000` spatial `(x, y)` detector plate (`y ∈ [130, 820]`). Tiny shimmering white photon crosses (`\times`) pepper the plate sequentially as arriving rays from unseen celestial sources above strike the sensor plane, leaving raw unlabeled coordinates.
    - **On-Screen Labels (EN only)**: `Photon Plate` | `(x, y)`

32. **`s32`**（`prose`）
    - **Visual Stage**: Same photon plate illuminated in `cinema3d.ts` low-angle 3D density view: a compact, needle-tall bright gold peak rises over the tight quasar photon bundle, while a broad, lower, tilted elliptical cyan ridge spreads over the neighboring stellar disk; a dashed spherical k-means circle visually misfits the tilted disk.
    - **On-Screen Labels (EN only)**: `Quasar` | `Extended Disk`

33. **`s33`**（`prose`）
    - **Visual Stage**: Zoom into the overlap corridor between the two sources. Core photons pulse pure cyan (`1.00 / 0.00`) or pure coral (`0.00 / 1.00`), while an ambiguous border photon splits smoothly into a glowing dual-tone ring displaying `0.60` cyan and `0.40` coral. Top single-call `g.tex`: `p(z^{(i)} = j \mid x^{(i)}) \in [0, 1]`.
    - **On-Screen Labels (EN only)**: `Soft Assignment` | `0.60 / 0.40`

34. **`s34`**（`prose`）
    - **Visual Stage**: Three synchronized `cinema3d.ts` Gaussian density domes floating cleanly side by side above their 2D contour footprints: left `Spherical` (`\sigma^2 I`, circles), center `Diagonal` (axis-aligned ellipses), right `Full \Sigma_j` (arbitrarily stretched and rotated ellipses with principal eigenvector arrows).
    - **On-Screen Labels (EN only)**: `Spherical` | `Diagonal` | `Full \Sigma_j`

35. **`s35`**（`prose`）
    - **Visual Stage**: Three Gaussian footprints with markedly unequal mixing heights (`\phi_1 = 0.72`, `\phi_2 = 0.28`, and a ghosted third ellipse shrinking toward `\phi_3 \to 0` with zero assigned photons to foreshadow source collapse when `k` is overspecified).
    - **On-Screen Labels (EN only)**: `\phi_j` | `\mu_j, \Sigma_j` | `Empty Source`

36. **`s36`**（`prose`）
    - **Visual Stage**: Clean 1D real-line generative theater: above the axis float two smooth bell curves `\mathcal{N}(\mu_1, \sigma_1^2)` (cyan) and `\mathcal{N}(\mu_2, \sigma_2^2)` (coral). A glowing top coin-flip dial (`0.70 / 0.30`) spins, selects a bell curve, and drops luminous sample dots straight down onto the horizontal number line.
    - **On-Screen Labels (EN only)**: `\mu_1, \sigma_1^2` | `\mu_2, \sigma_2^2` | `Forward Model`

37. **`s37`**（`prose`）
    - **Visual Stage**: Clean generative graphical arrow `z^{(i)} \longrightarrow x^{(i)}` with `z^{(i)}` drawn as a dashed translucent circle (`Latent`) and `x^{(i)}` as a solid glowing circle (`Observed`). Centered single-call `g.tex` writes cleanly: `p(x^{(i)}, z^{(i)}) = p(x^{(i)} \mid z^{(i)})\,p(z^{(i)}), \quad z^{(i)} \sim \mathrm{Multinomial}(\phi), \quad x^{(i)} \mid z^{(i)}{=}j \sim \mathcal{N}(\mu_j, \Sigma_j)`.
    - **On-Screen Labels (EN only)**: `Latent z^{(i)}` | `Observed x^{(i)}`

38. **`s38`**（`prose`）
    - **Visual Stage**: Top half shows the bare unlabeled ivory dots on the 1D line (`z Hidden`); bottom half reveals an oracle pass painting each dot cyan or coral (`z Observed · GDA`) and instantaneously fitting closed-form bell curves with single-call `g.tex`: `\ell = \sum_{i=1}^n \big[\log p(x^{(i)} \mid z^{(i)}) + \log p(z^{(i)})\big]`.
    - **On-Screen Labels (EN only)**: `z Hidden` | `z Observed (GDA)`

39. **`s39`**（`question` · **Question #3 · 180f Golden Countdown at `(960, 843)`**）
    - **Visual Stage**: Centered large single-call `g.tex` displays the observed marginal log-likelihood: `\ell(\phi, \mu, \Sigma) = \sum_{i=1}^n \log \sum_{z^{(i)}=1}^k p(x^{(i)} \mid z^{(i)}; \mu, \Sigma)\,p(z^{(i)}; \phi)`. A glowing gold spotlight bracket encircles `\log \sum_{z^{(i)}=1}^k` while derivative operator `\nabla_{\mu_j} \ell = 0` bounces off the outer logarithm wall. `(960, 843)` strictly clear for post-speech `180f` golden countdown arc.
    - **On-Screen Labels (EN only)**: `Marginal Log-Likelihood` | `\nabla \ell = 0`

40. **`s40`**（`reveal`）
    - **Visual Stage**: Algebraic contrast split cleanly vertically: top lane shows `z Observed` where `\log` glides directly onto `\exp(-\tfrac{1}{2}\dots)`, canceling cleanly into a decoupled quadratic (`Closed Form`); bottom lane shows `z Hidden` where `\sum_{j=1}^k` traps the exponentials inside `\log`, tangling all `(\phi_j, \mu_j, \Sigma_j)` together in one coupled denominator (`No Closed Form`).
    - **On-Screen Labels (EN only)**: `Closed Form` | `Coupled Sum`

---

## Act 5 · The E-Step, M-Step & Exact K-Means Duality（`s41`–`s50`）

> 对应原录 `[00:46:17–00:59:22]` + `main_notes.pdf` Ch. 11.1 pp. 151–153。含 **Question #4（`s49`）**。核心视觉标杆：交叉点百倍先验贝叶斯翻转、贝叶斯逆向推理管道、GDA 指示函数到 GMM 软权重的一一替换动画、细长椭圆指数排斥效应与硬极限退化为 K-Means。

41. **`s41`**（`prose`）
    - **Visual Stage**: Two 1D Gaussians intersecting at a golden crosshair `x^*` where both raw densities match (`50 / 50`). As cluster 2's mixing weight bar scales up to `100\times` cluster 1 (`\phi_2 \gg \phi_1`), the weighted curve `\phi_2 \mathcal{N}_2` towers over `\phi_1 \mathcal{N}_1` at `x^*`, flipping the point's color decisively to coral (`Bayes' Rule`).
    - **On-Screen Labels (EN only)**: `Equal Density` | `100\times Prior` | `Bayes' Rule`

42. **`s42`**（`prose`）
    - **Visual Stage**: Clean directional inversion diagram: top cyan arrow flows left-to-right `z^{(i)} \longrightarrow x^{(i)}` (`p(x^{(i)} \mid z^{(i)})`, `Forward Model`); bottom gold arrow reverses right-to-left `x^{(i)} \longrightarrow z^{(i)}` (`p(z^{(i)} \mid x^{(i)})`, `Posterior Inversion`) powered by current parameter rings `(\phi, \mu, \Sigma)`.
    - **On-Screen Labels (EN only)**: `Forward Model` | `Posterior Inversion`

43. **`s43`**（`reveal`）
    - **Visual Stage**: Centered large single-call `g.tex` builds the E-step formula step by step via color highlighting: `w_j^{(i)} := p(z^{(i)} = j \mid x^{(i)}; \phi, \mu, \Sigma) = \frac{p(x^{(i)} \mid z^{(i)} = j; \mu, \Sigma)\,\phi_j}{\sum_{l=1}^k p(x^{(i)} \mid z^{(i)} = l; \mu, \Sigma)\,\phi_l}`. Below, a live soft-responsibility matrix of `n \times k` glowing probability bars normalizes each row to `1.00`.
    - **On-Screen Labels (EN only)**: `E-Step` | `w_j^{(i)}`

44. **`s44`**（`prose`）
    - **Visual Stage**: Soft-colored data points (cyan, coral, and a 50/50 purple midpoint) send proportional glowing streams of mass (`1.0`, `0.5`, `0.5`, `0.0`) into `k` vertical accumulator columns normalized by `1/n`. Single-call `g.tex`: `\phi_j := \frac{1}{n}\sum_{i=1}^n w_j^{(i)}`.
    - **On-Screen Labels (EN only)**: `M-Step` | `Mixing Weights \phi_j`

45. **`s45`**（`prose`）
    - **Visual Stage**: Each point `x^{(i)}` pulls on centroid `\mu_j` with a tether whose thickness and glow match its responsibility `w_j^{(i)}`; centroid `\mu_j` glides smoothly to the weighted balance point. Single-call `g.tex`: `\mu_j := \frac{\sum_{i=1}^n w_j^{(i)} x^{(i)}}{\sum_{i=1}^n w_j^{(i)}}`, with subtle golden highlight on the denominator `\sum_i w_j^{(i)}`.
    - **On-Screen Labels (EN only)**: `Weighted Mean \mu_j` | `Effective Count`

46. **`s46`**（`prose`）
    - **Visual Stage**: From the updated center `\mu_j`, residual displacement vectors `(x^{(i)} - \mu_j)` radiate outward, each weighted by `w_j^{(i)}`; their summed outer products morph a circular starting contour smoothly into a tilted elliptical covariance contour `\Sigma_j` hugging the cloud. Single-call `g.tex`: `\Sigma_j := \frac{\sum_{i=1}^n w_j^{(i)} (x^{(i)} - \mu_j)(x^{(i)} - \mu_j)^T}{\sum_{i=1}^n w_j^{(i)}}`.
    - **On-Screen Labels (EN only)**: `Covariance \Sigma_j` | `Outer Product`

47. **`s47`**（`prose`）
    - **Visual Stage**: Clean side-by-side structural morph (`phaseSwap` / parallel alignment): left column shows observed-`z` GDA formulas with cyan `\mathbf{1}\{z^{(i)}=j\}`; right column shows GMM M-step formulas with glowing gold `w_j^{(i)}`. Synchronized light ribbons connect all three rows (`\phi_j`, `\mu_j`, `\Sigma_j`), proving literal 1-to-1 correspondence.
    - **On-Screen Labels (EN only)**: `Observed z (GDA)` | `Latent z (GMM)`

48. **`s48`**（`prose`）
    - **Visual Stage**: Live 2D E/M iteration theater faithful to Chris Ré's whiteboard drawing: red, blue, and purple soft points sit beside two ellipses; as the red ellipse stretches thin along one diagonal, its tight perpendicular variance exponentially decays and kicks an off-axis purple point smoothly over to pure blue. In the final beat, sharpening `w_j^{(i)} \to \{0, 1\}` snaps the ellipses into circular k-means centroids.
    - **On-Screen Labels (EN only)**: `Anisotropic Ellipse` | `Hard Limit = k-Means`

49. **`s49`**（`question` · **Question #4 · 180f Golden Countdown at `(960, 843)`**）
    - **Visual Stage**: Left displays the solved k-means descent guarantee (`J^{(t+1)} \le J^{(t)}`); right shows the alternating GMM cycle (`E-Step \leftrightarrow M-Step`) hovering beside a mysterious veiled log-likelihood curve `\ell(\theta)` with an upward gold arrow pulsing beside it. Strict clearance at `(960, 843)` for post-speech `180f` golden countdown arc.
    - **On-Screen Labels (EN only)**: `k-Means: J \downarrow` | `GMM: \ell(\theta) \uparrow`

50. **`s50`**（`reveal`）
    - **Visual Stage**: A glowing geometric lens labeled `Jensen's Inequality` passes between `\log \sum_z p(x, z; \theta)` (top tangled red expression) and a smooth golden lower-bound arch `L_t(\theta)` resting cleanly beneath `\ell(\theta)` (bottom), pushing `\log` smoothly inside the expectation symbol.
    - **On-Screen Labels (EN only)**: `Jensen's Inequality` | `Surrogate L_t(\theta)`

---

## Act 6 · Convexity, Jensen's Inequality & The EM Lower-Bound Architecture（`s51`–`s60`）

> 对应原录 `[00:59:24–01:16:23]` + `main_notes.pdf` Ch. 11.2–11.3 pp. 153–156。含 **Cotton-Paper Plate #3（`s56`）**。核心视觉标杆：凸集与凹陷非凸集弦线检测、上方图（Epigraph）抛物面碗与波浪四次函数、延森不等式两点几何直觉、对数函数翻转与 Chris Ré 标志性 EM 切线代理阶梯攀爬动画。

51. **`s51`**（`prose`）
    - **Visual Stage**: Side-by-side 2D geometric shapes on `#000000`. Left: glowing cyan solid disk (`Convex \Omega`) where a sweeping chord `\lambda a + (1-\lambda) b` stays 100% inside for every pair `(a, b)`. Right: dented kidney-shaped region (`Non-Convex`) where one green chord stays inside, then a second pair `(a, b)` stretches a glowing coral chord cleanly across the exterior gap.
    - **On-Screen Labels (EN only)**: `Convex \Omega` | `Non-Convex`

52. **`s52`**（`prose`）
    - **Visual Stage**: Smooth cyan parabola `f(x) = x^2` with its epigraph `y \ge f(x)` shaded in delicate translucent gradient (`g.gradRect`). Two points `(a, f(a))` and `(b, f(b))` connect via a bright gold chord lying strictly above the bowl; a vertical marker at `z = \lambda a + (1-\lambda) b` highlights the gap from `f(z)` up to the chord. Single-call `g.tex`: `f(\lambda a + (1-\lambda)b) \le \lambda f(a) + (1-\lambda)f(b)`.
    - **On-Screen Labels (EN only)**: `Epigraph` | `f(x) = x^2` | `Chord Above`

53. **`s53`**（`prose`）
    - **Visual Stage**: Left shows a double-well wavy quartic curve where a coral chord dives strictly below the central peak (`Non-Convex`); right lifts `f(x) = x^2` into `cinema3d.ts` 3D paraboloid bowl with tangent plane resting cleanly beneath it and positive-curvature quadratic remainder gap `\tfrac{1}{2} f''(\xi)(x-z)^2 \ge 0`. Single-call `g.tex`: `f''(x) \ge 0 \quad (H \succeq 0)`.
    - **On-Screen Labels (EN only)**: `Quartic` | `f''(x) \ge 0` | `H \succeq 0`

54. **`s54`**（`prose`）
    - **Visual Stage**: Faithful 3B1B recreation of the Notes p. 153 Jensen diagram: convex curve `f`, horizontal axis marks `a`, `\mathbb{E}[X] = \lambda a + (1-\lambda)b`, and `b`; vertical axis highlights `f(a)`, `\mathbb{E}[f(X)]` on the chord, and `f(\mathbb{E}[X])` strictly below on the curve! Sliding `\lambda \in [0, 1]` smoothly glides the vertical Jensen gap, collapsing to zero only when `a = b` (constant `X`). Single-call `g.tex`: `\mathbb{E}[f(X)] \ge f(\mathbb{E}[X])`.
    - **On-Screen Labels (EN only)**: `a, b` | `\mathbb{E}[X]` | `\mathbb{E}[f(X)] \ge f(\mathbb{E}[X])`

55. **`s55`**（`prose`）
    - **Visual Stage**: Smooth reflection animation: the convex bowl flips vertically into concave `\log(x)` (emerald curve arching downward for `x > 0`). Now every golden chord lies strictly BELOW `\log(x)`, visually reversing the vertical inequality to `\mathbb{E}[\log X] \le \log(\mathbb{E}[X])`. A brief cyan straight line flashes tangent (`f'' = 0`) to confirm exact equality for linear functions.
    - **On-Screen Labels (EN only)**: `Concave \log x` | `f''(x) = -1/x^2 < 0`

56. **`s56`**（`reveal` · **Cotton-Paper Plate #3 · Act 6**）
    - **Visual Stage**: Archival 300gsm cotton-paper plate (`g.paper`, `x ∈ [140, 1780]`, `y ∈ [96, 856]`) with soft Prussian-blue and sage watercolor washes (`g.watercolor`), crisp `g.booktabsRule` rules, and `PAPER_INK` ink drawings (0 CJK!). Upper register presents single-call `g.tex` for convex and concave Jensen (`\mathbb{E}[f(X)] \ge f(\mathbb{E}[X])` and `\mathbb{E}[\log X] \le \log \mathbb{E}[X]`); lower register presents the two EM lower-bound axioms (`L_t(\theta) \le \ell(\theta)\;\forall\theta` and `L_t(\theta^{(t)}) = \ell(\theta^{(t)})`) beside an ink-drawn tangent arch diagram (`g.inkBezier`). Footnote: `Ma & Ng, CS229 Notes, Ch. 11.2–11.3, pp. 153–156`.
    - **On-Screen Labels (EN only)**: `Jensen's Inequality` | `EM Lower Bound`

57. **`s57`**（`prose`）
    - **Visual Stage**: Return to pure `#000000` canvas. Parameter icons `(\phi, \mu, \Sigma)` merge smoothly into a single glowing gold vector `\theta`. Single-call `g.tex` writes cleanly across center stage: `\ell(\theta) = \sum_{i=1}^n \log p(x^{(i)}; \theta) = \sum_{i=1}^n \log \sum_{z^{(i)}} p(x^{(i)}, z^{(i)}; \theta)`, with subtle visual toggle showing `\sum_{z}` morphing briefly into `\int dz` for continuous latent variables.
    - **On-Screen Labels (EN only)**: `\theta = (\phi, \mu, \Sigma)` | `i.i.d. Sum`

58. **`s58`**（`prose`）
    - **Visual Stage**: Signature Cinema v4 hero animation of Chris Ré's whiteboard EM graph (`[01:11:04–01:15:15]`): a luminous emerald non-convex landscape `\ell(\theta)` stretches across the canvas. Starting at `\theta^{(0)}`, a smooth cyan concave arch `L_0(\theta)` blooms cleanly beneath `\ell(\theta)` touching tangentially at `\theta^{(0)}` (`E-Step`); a gold vertical beam jumps to `L_0`'s exact peak `\theta^{(1)} = \arg\max_\theta L_0(\theta)` (`M-Step`), lifts straight up to `\ell(\theta^{(1)})`, spawns a glowing magenta arch `L_1(\theta)` tangent at `\theta^{(1)}`, and climbs to `\theta^{(2)}`.
    - **On-Screen Labels (EN only)**: `\ell(\theta)` | `L_0(\theta)` | `L_1(\theta)` | `\theta^{(0)} \to \theta^{(1)} \to \theta^{(2)}`

59. **`s59`**（`prose`）
    - **Visual Stage**: Holding the EM tangent-arch graph on the left, three sequential vertical glow arrows highlight the exact monotonic ascent inequality on the right via single-call `g.tex`: `\ell(\theta^{(t+1)}) \ge L_t(\theta^{(t+1)}) \ge L_t(\theta^{(t)}) = \ell(\theta^{(t)})`. Camera pans gently right along `\ell(\theta)` to reveal a taller distant peak rising off to the right — confirming local maximum convergence, never guaranteed global maximum.
    - **On-Screen Labels (EN only)**: `Monotone Ascent` | `Local Peak`

60. **`s60`**（`prose`）
    - **Visual Stage**: Grand synthesis panorama across pure `#000000`: three luminous geometric emblems align left-to-right — crisp Voronoi cells (`k-Means`), soft tilted Gaussian ellipses (`GMM`), and climbing tangent lower bounds (`EM`) — converging into a clean preview equation floating centered above: `\log p(x; \theta) \ge \sum_z Q(z) \log \frac{p(x, z; \theta)}{Q(z)}` (`ELBO`), holding calm and steady as the finale resolves.
    - **On-Screen Labels (EN only)**: `k-Means` | `GMM` | `EM · ELBO`
