# Storyboard · CS229 L14 · Representation Learning: Contrastive Learning, Semantic Retrieval & RAG

> **Format & Specification**: 6 Acts · 60 Scenes (`s01..s60`) · 60 fps · **CS229 Master Edition English Narration `gemini:Orus`** (`Vertex AI global · gemini-3.8-flash-tts`, 6,755 English words, ~43.6 min @ 155 wpm) + **100% Pure-English Zero-CJK Canvas (`on_screen_terms: "en"`)** + External Bilingual Subtitles (`subtitle_mode: "external"`, `--no-subtitles` clean master + post-render `.en.srt`/`.zh.srt`/`.zh.vtt`/`.zh.ass` & `mov_text` soft mux). 100% grounded in **Stanford CS229 Spring 2026 Lecture 13** by **Tengyu Ma** (`https://www.youtube.com/watch?v=lNTajqxxOn4`, manual CC `cs229-l13-spr26.en.txt`) and **Stanford CS229 Official Notes (Spring 2026)** Ch. 16 (§16.1–§16.4, pp. 196–201) & §15.1 (pp. 192–194).
>
> **True 3B1B v4 Visual Constitution (Locked · Zero-Chinese-On-Screen)**:
> - **ZERO On-Screen CJK (`[V4-NO-ON-SCREEN-CJK]`)**: Zero Chinese characters anywhere on the 1920×1080 canvas or inside any 300gsm archival cotton-paper plate. Only clean single-call `g.tex` mathematics and ultra-sparse 1–3 word English geometric labels.
> - **0-Jitter Locked 2D Camera (`[V4-BREATHE-JITTER]`)**: `breatheCam()` locked at `ampScale = 0, ampY = 0`; zero idle sinusoidal camera wobble; `60-frame static-shimmer = 0`.
> - **4× Hinting-Free Text Engine (`draw.ts`)**: All text baked via offscreen 4× supersampled LRU sprite renderer (`TEXT_BAKE_SIZE = 128`).
> - **ZERO Clutter (`[V4-TEXT-CLUTTER]`)**: Zero top slide headers, zero corner pills, zero `g.glass()`, zero bottom 3-column summary banners, zero `bilingualAnchor()`, zero non-paper `g.text()` explanatory prose over 48 chars, zero `"Act N"` / `"Next:"` signposts.
> - **Safe Margins & Subtitle Zone**: All drawn geometry, axes, and labels strictly inside `x ∈ [48, 1872]` and `y <= 880`; bottom subtitle corridor `y = 890..1080` strictly pure black `#000000`.
> - **4 Socratic Question Scenes (`kind: "question"`)**: **`s14`** (Act 2), **`s24`** (Act 3), **`s34`** (Act 4), **`s45`** (Act 5) — each holds `180f` (`3.0s`) after voice ends with a `#FFD43B` golden countdown arc at `(960, 843)` (strictly clear during speech; never spins early). Zero `?` anywhere on non-question scenes.
> - **Exactly 3 Archival 300gsm Cotton-Paper Derivation Plates (`g.paper` + `PAPER_INK`)**:
>   1. **Plate #1 — `s06` (Act 1, ~4.0 min)**: Supervised Pretraining Penultimate Extraction (`Ma & Ng, CS229 Notes, §16.1, p. 196`)
>   2. **Plate #2 — `s25` (Act 3, ~17.8 min, +19 scenes / +13.8 min)**: The SimCLR / InfoNCE Contrastive Objective (`Chen et al. 2020; Ma & Ng, CS229 Notes, §16.2, pp. 197–198`)
>   3. **Plate #3 — `s54` (Act 6, ~38.8 min, +29 scenes / +21.0 min)**: Unified Semantic Retrieval, NDCG & RAG Equation (`Yilmaz et al. 2008; Ma & Ng, CS229 Notes, §16.3–16.4, pp. 199–201`)

---

## Act 1 · Embeddings in Euclidean Space & Supervised Pretraining (`s01..s10`)

> Grounded in `[00:00:05–00:12:25]` + `main_notes.pdf` Ch. 15 §15.1 (pp. 192–194) and Ch. 16 §16.1 (p. 196). Contains **Archival Cotton-Paper Plate #1** (`s06`); all other 9 scenes run on pure `#000000` velvet black. Signature visuals: multimodal inputs flowing through $\phi_\theta$ into a 3D Euclidean embedding cloud (`cinema3d.ts`), shifted Persian cat pixel-space failure vector comparison, linear probe vs similarity search split, and ImageNet vs MNIST vs binary color-tag representation collapse.

1. **`s01`** — Embeddings in Euclidean Space (`prose`)
   - **Visual Stage**: Pure `#000000` stage. Left side presents four minimalist geometric modality glyphs (pixel grid for Image, waveform for Audio, line glyph for Text, frame strip for Video) streaming along luminous cyan `g.bezier` ribbons into a central neural encoder funnel labeled by single-call `g.tex("\\phi_\\theta(x) \\in \\mathbb{R}^m")`. Right side renders a `cinema3d.ts` rotating 3D Euclidean coordinate lattice where each input lands as a crisp glowing point vector from the origin.
   - **On-Screen Labels (English only)**: `Raw Input x` | `Embedding Space`

2. **`s02`** — Semantic Proximity Desideratum (`prose`)
   - **Visual Stage**: Camera centers on the `cinema3d.ts` 3D Euclidean space. Two teal cat silhouettes/geometric nodes (`Cat 1`, `Cat 2`) glide smoothly into a tight glowing neighborhood linked by a short golden proximity chord, while a coral geometric airplane node (`Airplane`) lands across the opposite quadrant with a dashed long-distance gauge. A glowing spherical search radius pulses outward from `Cat 1`, capturing `Cat 2` while excluding `Airplane`.
   - **On-Screen Labels (English only)**: `Cat 1` | `Cat 2` | `Airplane`

3. **`s03`** — Why Raw Pixel Vectors Fail (`prose`)
   - **Visual Stage**: Split geometric comparison without cards (`y ∈ [140, 820]`). Left: two clean 8×8 pixel grids showing an identical geometric cat silhouette shifted horizontally from left columns to right columns; subtracting the two flattened vectors produces a towering coral `g.gradRect` L2-distance bar (`Raw Pixel Distance`). Right: both grids pass through $\phi_\theta$ and converge onto nearly identical cyan points in Euclidean embedding space with a tiny green distance bar (`Semantic Distance`).
   - **On-Screen Labels (English only)**: `Pixel Space` | `Semantic Space`

4. **`s04`** — From Linear Probes to Semantic Search (`prose`)
   - **Visual Stage**: Left half replays the Chapter 15 frozen encoder architecture: a cyan locked encoder block $\phi_{\hat{\theta}}(x)$ feeding a slim golden linear head `g.tex("w^\\top \\phi_{\\hat{\\theta}}(x)")` (`Linear Probe`), which dims smoothly to `0.28` opacity. Right half illuminates brightly: the exact same embedding cloud connects to an incoming golden query vector `q` firing nearest-neighbor rays to matching vectors (`Similarity Search`).
   - **On-Screen Labels (English only)**: `Linear Probe` | `Similarity Search`

5. **`s05`** — Supervised Pretraining Setup (`prose`)
   - **Visual Stage**: Deep multi-layer neural network rendered as clean vertical columns of luminous nodes connected by subtle Bezier filaments (input `x` at left, five hidden layers expanding and compressing, output softmax probability bars at right). Three highlighted ImageNet discrete class spikes illuminate sequentially (`Bulldog`, `Persian Cat`, `Fire Truck`) alongside a subtle counter `1,000 Classes`.
   - **On-Screen Labels (English only)**: `ImageNet` | `1,000 Classes` | `Softmax`

6. **`s06`** — Penultimate Layer Extraction (`reveal` · **Archival Cotton-Paper Plate #1**)
   - **Visual Stage**: Smooth transition onto **300gsm archival cotton-paper plate #1** (`g.paper` warm cream `#F4F1EA` with subtle cotton fiber grain, `x ∈ [140, 1780]`, `y ∈ [95, 855]`, `PAPER_INK` ink lines & restrained watercolor washes, bottom-right attribution `Ma & Ng, CS229 Notes, §16.1, p. 196`). Top center writes single-call colored `g.tex("\\text{logits}(x) = \\textcolor{...}{U}\\,\\textcolor{...}{\\phi_{\\hat{\\theta}}(x)}")` via MathJax (pure math notation `U \phi_{\hat{\theta}}(x)`). Center ink diagram draws the penultimate activation vector $\phi_{\hat{\theta}}(x)$ highlighted in Prussian-blue watercolor wash while a clean vermilion ink strike-through cleanly detaches and discards the final matrix $U$, leaving $\phi_{\hat{\theta}}(x) \in \mathbb{R}^m$ as the standalone deliverable.
   - **On-Screen Labels (English only)**: `Penultimate Layer` | `Discard U` | `Ma & Ng, CS229 Notes, §16.1, p. 196`

7. **`s07`** — Why Linear Separability Forces Semantic Structure (`prose`)
   - **Visual Stage**: Return to `#000000` velvet black. A `cinema3d.ts` 3D penultimate feature space shows two contrasting animation states via smooth dual-layer alpha crossfade: first, scrambled cat/bulldog/fire-truck points fail as a sweeping translucent linear hyperplane $U$ slices through with high error; second, gradient flow reorganizes the space into clean distinct clusters so the linear decision planes of $U$ cleanly partition every class.
   - **On-Screen Labels (English only)**: `Linear Hyperplanes` | `Clustered Features`

8. **`s08`** — When Labels Are Too Narrow (`prose`)
   - **Visual Stage**: Left to right progression of embedding collapse under poor label diversity. Left panel: MNIST `0–9` strokes collapse rich natural-image variation into a thin digit-only subspace. Right panel: extreme binary task (`B&W` vs `Color`) compresses the entire 3D visual cloud flat onto a single 1D saturation axis—cats, airplanes, and buildings all stack indistinguishably on the exact same coordinate!
   - **On-Screen Labels (English only)**: `MNIST (10)` | `B&W vs Color`

9. **`s09`** — Label Diversity vs The Scaling Wall (`prose`)
   - **Visual Stage**: Two contrasting scaling curves on clean glowing axes (`y ∈ [150, 820]`). Cyan curve (`Unlabeled Data`) rises steeply and cheaply to billions of web images; coral curve (`Human Labels`) rises linearly at high annotation cost and hits a glowing vertical barrier (`Annotation Bottleneck`). Above the curves, `1,000 Classes` glows briefly then reveals how tiny it is against the open web universe.
   - **On-Screen Labels (English only)**: `Unlabeled Data` | `Human Labels`

10. **`s10`** — Pivoting Beyond Supervised Labels (`prose`)
    - **Visual Stage**: The discrete class tags (`Bulldog`, `Persian Cat`, `Fire Truck`) and classification head $U$ smoothly dissolve into mist, leaving only a vast dark sky of unlabeled geometric image points $\{x\}$. A luminous cyan encoder ring $\phi_\theta$ floats at center as pairs of subtle golden attraction arcs begin hinting at structure—bridging directly into self-supervised contrastive learning.
    - **On-Screen Labels (English only)**: `Unlabeled Pool` | `Contrastive Learning`

---

## Act 2 · Contrastive Intuition, Augmentations & Balancing Forces (`s11..s20`)

> Grounded in `[00:12:25–00:26:02]` + `main_notes.pdf` Ch. 16 §16.2 (pp. 196–197). Contains **Question Scene #1** (`s14`, `180f` golden countdown arc at `(960, 843)`). Signature visuals: live geometric crop/flip/blur/color-shift augmentation pipeline, catastrophic single-point representation collapse animation, opposing spring-force physics on a 3D manifold (`cinema3d.ts`), and false-negative collision vs massive diverse repulsion balance.

11. **`s11`** — Self-Supervised Contrastive Philosophy (`prose`)
    - **Visual Stage**: `cinema3d.ts` 3D embedding stage with zero class labels. Two cyan husky nodes (`Husky 1`, `Husky 2`) drift together along an elastic golden bond while a coral elephant node (`Elephant`) moves across the stage to maximum separation. Single-call `g.tex("\\phi_\\theta(x_1) \\approx \\phi_\\theta(x_2),\\quad \\phi_\\theta(x_1) \\not\\approx \\phi_\\theta(z)")` hovers cleanly above center.
    - **On-Screen Labels (English only)**: `Husky` | `Elephant`

12. **`s12`** — Data Augmentation as Semantic Invariance (`prose`)
    - **Visual Stage**: A crisp vector geometric scene `x` stands at center-left. Two animated bounding rectangles slice out the top-right corner (`Crop 1`) and bottom-left corner (`Crop 2`), then sequentially demonstrate horizontal mirror flip, soft blur halo, scattered Gaussian noise dots, and grayscale/hue color shift—producing two visually distinct patches carrying the same underlying object.
    - **On-Screen Labels (English only)**: `Random Crop` | `Flip & Blur` | `Color Shift`

13. **`s13`** — Positive Pairs Through a Shared Encoder (`prose`)
    - **Visual Stage**: Top and bottom parallel lanes spawn $\hat{x}$ and $\tilde{x}$ from source `x` via two distinct random seeds (`Seed 1`, `Seed 2`). Both flow through linked identical cyan encoder prisms labeled `Shared` $\phi_\theta$, outputting $\phi_\theta(\hat{x})$ and $\phi_\theta(\tilde{x})$ on the right where a bright teal spring pulls the two points toward one another; single-call `g.tex("\\|\\phi_\\theta(\\hat{x}) - \\phi_\\theta(\\tilde{x})\\|_2 \\downarrow")` writes smoothly.
    - **On-Screen Labels (English only)**: `Positive Pair` | `Shared Encoder`

14. **`s14`** — The Representation Collapse Trap (`question` · **Question Scene #1 · 180f Golden Countdown**)
    - **Visual Stage**: A field of 30 colorful diverse image points (`Cats`, `Airplanes`, `Chairs`, `Buildings`) sits spread across the upper-middle canvas (`y ∈ [140, 740]`), each linked only to its augmented twin by inward teal attraction springs—zero outward arrows anywhere. Above, single-call `g.tex("\\min_\\theta\\; \\mathbb{E}\\big[\\|\\phi_\\theta(\\hat{x}) - \\phi_\\theta(\\tilde{x})\\|_2^2\\big]")` glows in amber suspense. Zone around `(960, 843)` stays 100% clear; after voice finishes, canvas freezes and the `180f` `#FFD43B` countdown arc fills smoothly.
    - **On-Screen Labels (English only)**: `Attraction Only` | `Zero Loss`

15. **`s15`** — Collapse Revealed & The Repulsive Counterbalance (`reveal`)
    - **Visual Stage**: Instant dramatic collapse: all 30 diverse points implode radially into a single dead white singularity point `c` at the center (`Loss = 0`, `Information = 0`). Then the scene rewinds smoothly as a bright coral shockwave radiates outward between unrelated points, introducing the essential opposing force: attraction for positives, repulsion for negatives.
    - **On-Screen Labels (English only)**: `Collapse` | `Attract vs Repel`

16. **`s16`** — Negative Pairs & Augmentation Type Check (`prose`)
    - **Visual Stage**: Upper branch shows original image `x` augmented into $\hat{x}$ and $\tilde{x}$; lower branch introduces a completely different image `z`, explicitly passing through the exact same augmentation box (`Type Check`) to yield $\hat{z}$ before entering the shared encoder $\phi_\theta$. On the right embedding plane, teal springs pull $\phi_\theta(\hat{x})$ and $\phi_\theta(\tilde{x})$ close while dual coral repulsion arrows drive both far from $\phi_\theta(\hat{z})$.
    - **On-Screen Labels (English only)**: `Type Check` | `Negative Pair`

17. **`s17`** — False-Negative Collision (`prose`)
    - **Visual Stage**: On the embedding plane, image `x` (Persian cat 1) and randomly sampled `z` (Persian cat 2 in a different pose) sit close together. A coral repulsion arrow erroneously activates between them, trying to pry the two cats apart (`Collision`), visually flashing the counterproductive tension raised in lecture.
    - **On-Screen Labels (English only)**: `Cat 1` | `Cat 2` | `False Negative`

18. **`s18`** — Why Collateral Damage Balances Out (`prose`)
    - **Visual Stage**: Macro-level statistical balance visualization: a dense constellation of 60 diverse nodes (`Airplanes`, `Chairs`, `Buildings`, `Cats`) displays 58 strong valid coral repulsions against unrelated categories versus only 2 faint false-negative arrows between two cats. A clean net-force vector sum on the right shows the constructive signal overwhelmingly dominating the rare collateral damage.
    - **On-Screen Labels (English only)**: `Valid Negatives` | `Rare Collisions`

19. **`s19`** — Clusters, Breeds & Emergent Hierarchy (`prose`)
    - **Visual Stage**: `cinema3d.ts` 3D sphere comparison. First, a dim ghost overlay refutes uniform random spacing around a circle (which stretches positive pairs to breaking). Next, real contrastive equilibrium forms tight sub-clusters (`Breed A`, `Breed B` inside `Cats`), with `Dogs` settling at moderate angular distance and `Airplanes` far across the opposite hemisphere—illustrating first-order tight clustering and secondary hierarchical geometry.
    - **On-Screen Labels (English only)**: `Same Breed` | `Secondary Hierarchy`

20. **`s20`** — Unlabeled Diversity & Force Equilibrium (`prose`)
    - **Visual Stage**: Left side contrasts a narrow single-species bubble (all cats → constant collisions) against a vast luminous multi-domain web nebula (abundant cheap diversity). Right side concludes Act 2 with a serene balanced dynamical system of glowing positive attractions and soft negative repulsions settling into clean semantic islands.
    - **On-Screen Labels (English only)**: `Narrow Pool` | `Diverse Universe`

---

## Act 3 · SimCLR, InfoNCE Loss & Mathematical Proof (`s21..s30`)

> Grounded in `[00:26:02–00:38:47]` and `[00:43:45–00:45:16]` + `main_notes.pdf` Ch. 16 §16.2 (pp. 197–198, Fig. 16.1, Footnotes 2–3). Contains **Question Scene #2** (`s24`, `180f` countdown arc at `(960, 843)`) and **Archival Cotton-Paper Plate #2** (`s25`, spaced 19 scenes / ~13.8 min after Plate #1). Signature visuals: `cinema3d.ts` unit hypersphere $S^{m-1}$ for cosine similarity, glowing $B \times B$ SimCLR similarity matrix with diagonal dominance, live monotonicity gauge on $-\log\frac{A}{A+B_{\text{neg}}}$, $B$-way softmax classification lens, and $2B$ encoder vs $B^2$ dot-product compute bar comparison.

21. **`s21`** — Mini-Batch SimCLR Architecture (`prose`)
    - **Visual Stage**: A vast unlabeled dataset ribbon streams into a crisp subsampled mini-batch strip of $B$ items (`x^(1), ..., x^(B)`). Clean numeric ticks animate smoothly across realistic batch sizes `B = 128 → 1,000 → 4,000`, accompanied by single-call `g.tex("(x^{(1)},\\, \\dots,\\, x^{(B)})")`.
    - **On-Screen Labels (English only)**: `SimCLR (2020)` | `Mini-Batch B`

22. **`s22`** — Constructing the $2B$ Augmented Grid (`prose`)
    - **Visual Stage**: Each of the $B$ batch items splits into two synchronized streams: horizontal row headers $\hat{x}^{(1)}, \dots, \hat{x}^{(B)}$ in cyan along the left edge and vertical column headers $\tilde{x}^{(1)}, \dots, \tilde{x}^{(B)}$ in teal along the top edge (`2B Views`). An empty $B \times B$ geometric grid materializes between them with its main diagonal cells softly outlined in gold.
    - **On-Screen Labels (English only)**: `2B Views` | `B x B Grid`

23. **`s23`** — Unit Hypersphere & Cosine Similarity (`prose`)
    - **Visual Stage**: `cinema3d.ts` renders a crisp translucent 3D unit sphere $S^{m-1}$ (`||phi|| = 1`). Unnormalized embedding vectors of varying lengths slide smoothly radially onto the sphere's glowing shell. Two unit vectors $\phi_\theta(x)$ and $\phi_\theta(z)$ sweep through angle $\alpha$, with a live golden arc and single-call `g.tex("\\phi_\\theta(x)^\\top \\phi_\\theta(z) = \\cos\\angle(\\phi_\\theta(x),\\, \\phi_\\theta(z))")` pulsing as their inner product tracks $\cos\alpha$.
    - **On-Screen Labels (English only)**: `Unit Sphere` | `Cosine Similarity`

24. **`s24`** — Anatomy of the Similarity Matrix $S$ (`question` · **Question Scene #2 · 180f Golden Countdown**)
    - **Visual Stage**: The $B \times B$ grid (`B = 6` visual cells for clarity, `y ∈ [130, 740]`) fills with live color-coded similarity values $S_{ij} = \phi_\theta(\hat{x}^{(i)})^\top \phi_\theta(\tilde{x}^{(j)})$: glowing golden/cyan diagonal entries $S_{ii}$ (`Big`) versus deep muted off-diagonal entries $S_{ij}$ (`Small`). Single-call `g.tex("S_{ij} = \\phi_\\theta(\\hat{x}^{(i)})^\\top \\phi_\\theta(\\tilde{x}^{(j)})")` hovers cleanly above. Area at `(960, 843)` stays 100% clear; after voice finishes, canvas freezes and the `180f` `#FFD43B` countdown arc completes.
    - **On-Screen Labels (English only)**: `Diagonal S_ii` | `Off-Diagonal S_ij`

25. **`s25`** — The SimCLR / InfoNCE Objective (`reveal` · **Archival Cotton-Paper Plate #2**)
    - **Visual Stage**: Smooth transition onto **300gsm archival cotton-paper plate #2** (`g.paper` warm cream `#F4F1EA`, `x ∈ [120, 1800]`, `y ∈ [90, 860]`, `PAPER_INK`, attribution `Chen et al. 2020 · Ma & Ng, CS229 Notes, §16.2, pp. 197–198`, spaced 19 scenes / ~13.8 min after Plate #1). Upper half renders one crystal-clear single-call colored `g.tex` derivation:
      `L_{\mathrm{pre}}(\theta) = -\sum_{i=1}^{B} \log \frac{\exp(\phi_\theta(\hat{x}^{(i)})^\top \phi_\theta(\tilde{x}^{(i)}))}{\exp(\phi_\theta(\hat{x}^{(i)})^\top \phi_\theta(\tilde{x}^{(i)})) + \sum_{j \neq i}\exp(\phi_\theta(\hat{x}^{(i)})^\top \phi_\theta(\tilde{x}^{(j)}))}`
      with numerator colored in deep teal watercolor accent and off-diagonal denominator sum in terracotta. Lower half reproduces the clean pen-and-ink schematic of Figure 16.1 showing shared $\phi_\theta$, positive pull ($\uparrow$), and negative push ($\downarrow$).
    - **On-Screen Labels (English only)**: `SimCLR / InfoNCE` | `Chen et al. 2020 · CS229 Notes, pp. 197–198`

26. **`s26`** — Monotonicity Proof: Pushing Off-Diagonals Down (`prose`)
    - **Visual Stage**: Return to `#000000` velvet black. Top displays single-call `g.tex("\\ell_i = -\\log\\frac{A}{A + B_{\\mathrm{neg}}}")` with $A = \exp(S_{ii})$ in teal and $B_{\text{neg}} = \sum_{j\neq i}\exp(S_{ij})$ in coral. Below, a smooth 3-stage interactive curve chain tracks $B_{\text{neg}} \uparrow \implies \frac{A}{A+B_{\text{neg}}} \downarrow \implies \log(\cdot) \downarrow \implies -\log(\cdot) \uparrow$, confirming minimizing $\ell_i$ pushes all $S_{ij}$ down.
    - **On-Screen Labels (English only)**: `Repulsion Proof` | `Increasing in B_neg`

27. **`s27`** — Monotonicity Proof: Pulling Diagonals Up (`prose`)
    - **Visual Stage**: Exact counterpart derivation on clean `#000000` canvas. Single-call `g.tex("\\ell_i = -\\log\\left(1 - \\frac{B_{\\mathrm{neg}}}{A + B_{\\mathrm{neg}}}\\right)")` transforms cleanly via phase-exclusive fade from the previous formula. Below, an animated teal slider sweeps $A \uparrow$ along the smooth loss surface, watching $\frac{B_{\text{neg}}}{A+B_{\text{neg}}} \downarrow$, $1 - (\cdot) \uparrow$, $\log \uparrow$, and $-\log \downarrow$—proving minimization drives $S_{ii}$ upward.
    - **On-Screen Labels (English only)**: `Attraction Proof` | `Decreasing in A`

28. **`s28`** — Softmax Multi-Class Classification Lens (`reveal`)
    - **Visual Stage**: Highlight a single row $i$ of the $B \times B$ similarity matrix and extract its $B$ entries $[S_{i1}, \dots, S_{iB}]$ as raw vertical logit bars (`g.gradRect`). Applying `Softmax` morphs those logits into a crisp probability distribution summing to $1$, with the true diagonal partner column $j = i$ rising into a bright golden peak (`Class i`). Anchor $\hat{x}^{(i)}$ fires a matching beam onto its partner $\tilde{x}^{(i)}$.
    - **On-Screen Labels (English only)**: `B-Way Softmax` | `Cross-Entropy`

29. **`s29`** — Summing Over All $B$ Anchors & On-the-Fly Seeds (`prose`)
    - **Visual Stage**: A luminous golden scanline sweeps smoothly down every row $i = 1, \dots, B$ of the $B \times B$ matrix, accumulating each row's cross-entropy contribution into the total batch loss. On the right, a cyclic epoch ring shows fresh random augmentation seeds regenerating distinct crops and color shifts automatically on each pass.
    - **On-Screen Labels (English only)**: `Sum Over i = 1..B` | `Random Seeds`

30. **`s30`** — Compute Cost: $2B$ Billion-Param Passes vs $O(B^2)$ Matrix (`number`)
    - **Visual Stage**: Side-by-side proportional compute comparison (`g.gradRect` bars with clean area scaling, zero overflow). Left towering cyan column represents `2B Forward Passes` through a billion-parameter encoder; right compact golden bar represents `B^2 Dot Products` (`O(B^2 m)` matrix multiply). Highlight ribbon arcs from the tiny matrix bar to `B(B - 1) Free Negatives`.
    - **On-Screen Labels (English only)**: `2B Encoder Passes` | `O(B^2) Dot Products`

---

## Act 4 · Hard Negatives, Same-Source Batches & Multimodal Pairs (`s31..s40`)

> Grounded in `[00:38:47–00:49:25]` + `main_notes.pdf` Ch. 16 §16.2. Contains **Question Scene #3** (`s34`, `180f` countdown arc at `(960, 843)`). Signature visuals: $B$ vs $B(B-1)$ ratio geometry, vanishing-gradient easy negatives vs sharp-gradient hard negatives on a 3D loss funnel (`cinema3d.ts`), cat-playing-soccer vs FIFA World Cup semantic Venn overlap, same-language/same-repo code batching, and CLIP-style cross-modal image-text alignment matrix.

31. **`s31`** — Positive vs Negative Matrix Ratio (`prose`)
    - **Visual Stage**: The $B \times B$ matrix separates cleanly into two luminous layers: the slender golden diagonal spine (`B Positives`) lifts slightly forward while the sprawling coral off-diagonal field (`B(B - 1) Negatives`) spreads behind. Beside it, a vector force balance shows one strong positive attraction arrow balanced evenly by many gentle weak negative arrows.
    - **On-Screen Labels (English only)**: `B Positives` | `B(B - 1) Negatives`

32. **`s32`** — Why Easy Negatives Stop Teaching (`prose`)
    - **Visual Stage**: On a 2D embedding slice, an airplane and a chair start far apart (`S_ij ≈ 0`); a live gradient-magnitude gauge beside their connecting vector drops near zero (`||grad|| ≈ 0`). Because softmax exponentials of distant pairs vanish, the decision boundary around each cluster remains wide and blurry.
    - **On-Screen Labels (English only)**: `Easy Negatives` | `Weak Gradient`

33. **`s33`** — Hard Negative Mining (`prose`)
    - **Visual Stage**: Anchor node at center (`Cat Playing Soccer`) pulls close to its true match while a tempting coral distractor node (`FIFA World Cup Text`) enters the inner semantic halo—overlapping on `Soccer` while missing `Cat`. Instantly the gradient meter spikes brightly, sharpening the decision boundary right between the two concepts!
    - **On-Screen Labels (English only)**: `Hard Negative` | `Cat + Soccer` | `FIFA World Cup`

34. **`s34`** — The Hard-Negative Boundary Dilemma (`question` · **Question Scene #3 · 180f Golden Countdown**)
    - **Visual Stage**: A horizontal similarity spectrum sweeps smoothly from left (`Easy: Chair`) through middle (`Hard: FIFA World Cup`) rightward toward an ominous glowing dotted cliff near the anchor (`Similarity → 1.0`, `y ∈ [180, 720]`). A mining cursor slides progressively closer to the cliff edge as a bright amber warning pulses. Zone at `(960, 843)` remains pure black; after voice finishes, canvas freezes and the `180f` `#FFD43B` countdown arc completes.
    - **On-Screen Labels (English only)**: `Easy` | `Hard` | `Too Hard`

35. **`s35`** — Stopping Before Negatives Become Positives (`reveal`)
    - **Visual Stage**: Pushing the cursor past the dotted cliff turns the mined candidate cyan—it is actually a true positive! Coral repulsion arrows mistakenly blast the true match away, fracturing the cluster. Rewinding slightly back to the golden optimal band (`Sweet Spot`) restores crisp, non-overlapping semantic clusters.
    - **On-Screen Labels (English only)**: `False Repulsion` | `Stopping Boundary`

36. **`s36`** — Curated Hard-Negative Denominators (`prose`)
    - **Visual Stage**: Side-by-side denominator comparison of the InfoNCE loss: left denominator packs dozens of faded dim easy negatives contributing negligible signal; right compact denominator holds one bright positive plus a crisp ring of 6 vivid mined hard negatives, yielding a focused, high-information gradient vector.
    - **On-Screen Labels (English only)**: `All Random` | `Curated Hard Subset`

37. **`s37`** — Same-Source Mini-Batch Construction (`prose`)
    - **Visual Stage**: Two distinct data-source pools (`Buildings Dataset`, `Open Web Pool`) sit on the left. First, a mixed mini-batch yields trivial off-diagonal contrasts (dim matrix); then a clean selector locks an entire mini-batch `B` inside `Buildings Dataset` alone—instantly lighting up rich, challenging off-diagonal similarities across the $B \times B$ matrix.
    - **On-Screen Labels (English only)**: `Mixed Sources` | `Same-Source Batch`

38. **`s38`** — Same-Language & Same-Repo Code Batches (`prose`)
    - **Visual Stage**: Three crisp code syntax streams (`Java`, `C++`, `Python`) flow into a batch sampler. Mixing languages makes the contrastive loss plummet trivially via surface syntax markers (`{ }`, `def`). Locking all $B$ samples inside a single programming language—and zooming further into one single `Repository`—forces the encoder to distinguish deep algorithmic function rather than syntax.
    - **On-Screen Labels (English only)**: `Java / C++` | `Same Repository`

39. **`s39`** — Cross-Modal Pairs: Shared Image-Text Space (`reveal`)
    - **Visual Stage**: The $B \times B$ SimCLR matrix transforms seamlessly into a multimodal alignment grid: rows carry geometric image icons $\hat{x}^{(i)}$ (`Images`), columns carry text-line glyphs $\tilde{x}^{(i)}$ (`Captions`). Diagonal golden pairs pull matching image-text vectors together inside a single unified `cinema3d.ts` 3D Euclidean space where a cat photo and the phrase `"cat"` converge onto the exact same point!
    - **On-Screen Labels (English only)**: `Images x_hat` | `Text x_tilde` | `Shared Space`

40. **`s40`** — Pure Text Contrastive Pairs (`prose`)
    - **Visual Stage**: A clean minimalist document outline splits along a glowing teal cut: top banner (`Title & Headers`) routes into $\tilde{x}^{(i)}$, main paragraph block (`Body Text`) routes into $\hat{x}^{(i)}$. Matching document titles and bodies link along the diagonal while mismatched titles and bodies populate the off-diagonal negatives—completing the universal contrastive toolkit.
    - **On-Screen Labels (English only)**: `Title & Headers` | `Body Text`

---

## Act 5 · Semantic Retrieval, Vector Databases, ANN & Evaluation (`s41..s50`)

> Grounded in `[00:49:25–00:53:34]` + `main_notes.pdf` Ch. 16 §16.3 (pp. 198–200, Eqs. 16.1–16.3, Footnotes 4–5). Contains **Question Scene #4** (`s45`, `180f` countdown arc at `(960, 843)`). Signature visuals: zero-keyword-overlap semantic bridge (`"memorizing"` → `Overfitting & Regularization`), offline corpus indexing vs single-pass online query lookup in a 3D point cloud (`cinema3d.ts`), HNSW multi-layer navigable graph vs centroid-based sequential cluster reads, Recall@k set diagram, and logarithmic `1 / log2(j+1)` NDCG decay curve.

41. **`s41`** — Semantic Retrieval Beyond Keyword Overlap (`prose`)
    - **Visual Stage**: A shimmering corpus cloud `D = {d_1, ..., d_N}` spans the right two-thirds of the canvas. An incoming golden query `q` projects a relevance beam scoring candidates `s(q, d)` and extracting an ordered top-$k$ ranked ribbon `d_{i_1}, d_{i_2}, ..., d_{i_k}`, accompanied by single-call `g.tex("\\mathcal{D} = \\{d_1, \\dots, d_N\\}")`.
    - **On-Screen Labels (English only)**: `Query q` | `Top-k Ranked List`

42. **`s42`** — Memorizing vs Overfitting & Regularization (`prose`)
    - **Visual Stage**: Top lane (`Keyword Search`) compares tokenized word pills of `"memorizing"` against a target document containing `"overfitting"` and `"regularization"`—zero exact matches, returning a coral `0 Hits` flash. Bottom lane (`Semantic Retrieval`) embeds both into Euclidean space via $\phi_\theta$, where their vectors land right next to each other with cosine similarity `0.91`, instantly retrieving the exact passage!
    - **On-Screen Labels (English only)**: `Keyword: 0 Overlap` | `Overfitting · Regularization`

43. **`s43`** — Offline Corpus Encoding & Online Vector Search (`prose`)
    - **Visual Stage**: Two-phase horizontal timing architecture (`y ∈ [140, 820]`). Left (`Offline · Once`): corpus `d_1..d_N` flows through $\phi_\theta$ into a crystalline `Vector DB` storing fixed points $\{\phi_\theta(d_i)\}$. Right (`Online · Per Query`): a single query `q` executes one lone forward pass $\phi_\theta(q)$ and fires inner-product rays into the precomputed 3D cloud (`g.tex("\\arg\\max_i\\; \\phi_\\theta(q)^\\top \\phi_\\theta(d_i)")`), zero corpus re-encoding.
    - **On-Screen Labels (English only)**: `Offline Index` | `1 Forward Pass`

44. **`s44`** — Brute-Force $O(Nm)$ Cost vs ANN Speedup (`prose`)
    - **Visual Stage**: `cinema3d.ts` point cloud of hundreds of corpus vectors. First, a brute-force scan sweeps a coral radar ray exhaustively through every single point (`O(N m)` latency bar growing rapidly as `N` scales to `10^9`). Next, an approximate nearest-neighbor beam cuts straight to the local neighborhood in a tiny fraction of steps, highlighting the speed-vs-exactness tradeoff.
    - **On-Screen Labels (English only)**: `Brute Force O(Nm)` | `ANN Index`

45. **`s45`** — Avoiding Random Storage Round Trips (`question` · **Question Scene #4 · 180f Golden Countdown**)
    - **Visual Stage**: Upper stage (`y ∈ [130, 720]`) contrasts two storage tiers: a small bright cyan `RAM` block on the left and a massive deep-slate `Object Storage` reservoir on the right holding billions of vectors. A multi-hop graph path zig-zags back and forth across the slow network boundary (`Random Round Trips`), flashing red latency spikes. Area around `(960, 843)` stays 100% pure black; after voice finishes, canvas freezes and the `180f` `#FFD43B` countdown arc fills cleanly.
    - **On-Screen Labels (English only)**: `RAM` | `Object Storage` | `Random Round Trips`

46. **`s46`** — HNSW, Quantization, IVF & Centroid-Based ANN (`reveal`)
    - **Visual Stage**: Left compact panel illustrates classic in-memory ANN: a multi-layer `HNSW` skip-graph descending cleanly from sparse top expressways to dense neighbors plus `Quantization / IVF` compressed cells. Right dominant `cinema3d.ts` stage showcases `Centroid-Based ANN`: a tiny glowing centroid index in RAM picks the top 2 nearest cluster centers, triggers just 2 thick golden sequential block reads from object storage, and smoothly reranks the fetched candidates!
    - **On-Screen Labels (English only)**: `HNSW & IVF` | `Centroid ANN` | `Sequential Reads`

47. **`s47`** — Formal Retrieval Evaluation Setup (`prose`)
    - **Visual Stage**: Clean bipartite correspondence diagram: on the left sits the gold-standard relevant set `R(q)` glowing in green; on the right sits the system's ordered top-$k$ list `R_hat(q) = (d_{i_1}, ..., d_{i_k})` in cyan. Matching links connect retrieved hits to gold items while unretrieved gold items and false positives remain softly visible.
    - **On-Screen Labels (English only)**: `Gold Set R(q)` | `Ranked List R_hat(q)`

48. **`s48`** — Recall@k and Its Order Blind Spot (`prose`)
    - **Visual Stage**: Top center writes single-call `g.tex("\\mathrm{Recall@}k(q) = \\frac{|R(q) \\cap \\{d_{i_1}, \\dots, d_{i_k}\\}|}{|R(q)|}")`. Below, two parallel top-10 ranked bars both contain 3 gold hits out of 5 (`Recall@10 = 3/5 = 0.6`): Bar A places all 3 gold hits at ranks `1, 2, 3`, while Bar B buries them at ranks `8, 9, 10`—yet both display the exact same `0.60` badge, exposing the rank-order blind spot!
    - **On-Screen Labels (English only)**: `Recall@10 = 0.6` | `Order Blind`

49. **`s49`** — Discounted Cumulative Gain (DCG@k) (`prose`)
    - **Visual Stage**: Smooth logarithmic weight curve `1 / log_2(j + 1)` plotted across ranks `j = 1..10`, showing weighted `g.gradRect` pillars shrinking gracefully with rank. Above writes single-call `g.tex("\\mathrm{DCG@}k(q) = \\sum_{j=1}^{k} \\frac{s^*(q, d_{i_j(q)})}{\\log_2(j+1)}")` (Eq. 16.1), with a subtle secondary annotation noting exponential gain `2^s - 1`. Swapping a high-grade item from rank 10 to rank 1 makes total DCG surge upward!
    - **On-Screen Labels (English only)**: `Eq. 16.1 · DCG@k` | `Log Discount`

50. **`s50`** — Ideal Ordering & Normalized DCG (NDCG@k) (`prose`)
    - **Visual Stage**: Animated sorting choreography: the corpus relevance grades `s*` glide smoothly into descending order `s*_(1) >= s*_(2) >= ...` to build the golden ceiling bar `IDCG@k(q)`. A crisp visual ratio gauge divides `DCG@k(q)` by `IDCG@k(q)` into `[0, 1]`, writing single-call `g.tex("\\mathrm{NDCG@}k(q) = \\frac{\\mathrm{DCG@}k(q)}{\\mathrm{IDCG@}k(q)}")` (Eqs. 16.2–16.3), with the `IDCG = 0 -> 0` edge case noted cleanly.
    - **On-Screen Labels (English only)**: `IDCG@k` | `NDCG@k in [0, 1]`

---

## Act 6 · Retrieval-Augmented Generation (RAG), Governance & Frontier Search (`s51..s60`)

> Grounded in `[00:53:34–01:00:33]` + `main_notes.pdf` Ch. 16 §16.4 (pp. 200–201, Fig. 16.2) & bridge to Ch. 17 (p. 201). Contains **Archival Cotton-Paper Plate #3** (`s54`, spaced 29 scenes / ~21.0 min after Plate #2). Zero question scenes (all `?` strictly confined to Acts 2–5). Signature visuals: public LLM sphere vs sealed enterprise/personal vault, cost-and-staleness contrast with trillion-parameter fine-tuning, Figure 16.2 CS229 bias-variance RAG pipeline animation, per-user permission filter gates, instant corpus deletion vs entangled-weight unlearning, and frontier agentic regex vs semantic vector hybrid search.

51. **`s51`** — The Off-the-Shelf LLM Knowledge Gap (`prose`)
    - **Visual Stage**: Left side depicts a grand luminous neural sphere (`Off-the-Shelf LLM`) trained on a wide cyan ring (`Public Web`). Right side shows a sealed amber private vault separated by a clean boundary wall containing distinct geometric file glyphs (`CEO Memos`, `Earnings Projections`, `Bank Statements`). Incoming private queries bounce off the public sphere until a bridge is built.
    - **On-Screen Labels (English only)**: `Off-the-Shelf LLM` | `Private Vault`

52. **`s52`** — Why Fine-Tuning Alone Hits Practical Barriers (`prose`)
    - **Visual Stage**: A small emerald private document stack tries to push into a colossal `1T Params` GPU cluster matrix; glowing cost bars and retraining-time gauges surge upward, while a newly arriving memo icon immediately renders the freshly fine-tuned checkpoint stale (`Stale Weights`).
    - **On-Screen Labels (English only)**: `1T Param Fine-Tune` | `High Hosting Cost`

53. **`s53`** — Two-Step Retrieval-Augmented Generation (RAG) (`prose`)
    - **Visual Stage**: Clean animated re-creation of **Figure 16.2** on `#000000` velvet black. Left query pill (`"CS229 bias-variance"`) enters `Retrieval` over the `CS229 Corpus` (`Notes, Handouts, FAQs`), pulling out `Top 5–10` bright teal passages (`Model Complexity & Bias-Variance`). Both the query and retrieved passages merge seamlessly along a luminous `g.zoomRibbon` into the frozen `LLM Context`, emitting a grounded golden response while the model weights stay completely untouched (`Frozen Weights`).
    - **On-Screen Labels (English only)**: `Retrieval` | `Top 5-10 Passages` | `Frozen LLM`

54. **`s54`** — The Unified Retrieval & RAG Equation (`reveal` · **Archival Cotton-Paper Plate #3**)
    - **Visual Stage**: Smooth transition onto **300gsm archival cotton-paper plate #3** (`g.paper` warm cream `#F4F1EA`, `x ∈ [130, 1790]`, `y ∈ [95, 855]`, `PAPER_INK`, attribution `Yilmaz et al. 2008 · Ma & Ng, CS229 Notes, §16.3–16.4, pp. 199–201`, spaced 29 scenes / ~21.0 min after Plate #2). Three clean vertically stacked archival equation bands separated by delicate `g.booktabsRule` ink rules:
      1. Geometric Retrieval: `\hat{R}(q) = \mathrm{Top\text{-}}k_{d \in \mathcal{D}}\; \phi_\theta(q)^\top \phi_\theta(d)`
      2. Ranking Audit: `\mathrm{NDCG@}k(q) = \mathrm{DCG@}k(q)\, /\, \mathrm{IDCG@}k(q)`
      3. Grounded Generation: `y \sim p_\psi\bigl(y \mid q,\, \hat{R}(q)\bigr)`
      With soft sage and Prussian watercolor accents distinguishing frozen retrieval parameters $\theta$ from frozen generation parameters $\psi$.
    - **On-Screen Labels (English only)**: `Vector Search` | `NDCG@k` | `RAG` | `CS229 Notes, pp. 199–201`

55. **`s55`** — Modularity & Per-User Data Governance (`prose`)
    - **Visual Stage**: Two user query beams enter the decoupled retrieval gate simultaneously: `User A (Cleared)` passes cleanly through the teal access-control filter to retrieve `Earnings Projection`, whereas `User B (Restricted)` hits a crisp coral permission shield at the retrieval layer so `Earnings Projection` is filtered out before ever reaching the LLM context window.
    - **On-Screen Labels (English only)**: `Access Control` | `Retrieval Gate`

56. **`s56`** — The Unlearning Obstacle in Fine-Tuned Weights (`prose`)
    - **Visual Stage**: Visual anatomy of a fine-tuned neural network: a single sensitive red document dissolves into hundreds of entangled synaptic weight connections across all layers of the network graph. Attempting to target and scrub that single fact leaves glowing residual traces tangled across billions of weights (`Machine Unlearning: Open Problem`).
    - **On-Screen Labels (English only)**: `Entangled Weights` | `Machine Unlearning`

57. **`s57`** — Instant Deletion & Cost Advantage of RAG (`reveal`)
    - **Visual Stage**: Direct visual resolution beside the modular RAG architecture: a clean red strike removes the restricted document from the external corpus and pops its single cyan point cleanly out of the vector database (`0 ms Residual`). Subsequent queries return zero matches for the deleted item, while a slim green compute bar highlights RAG's tiny operational footprint versus hosting custom weights.
    - **On-Screen Labels (English only)**: `Instant Deletion` | `Zero Residual`

58. **`s58`** — Frontier Twist: Agentic Regex Search for Code (`prose`)
    - **Visual Stage**: A structured geometric file tree (`src/ -> encoder.ts, index.ts, loss.ts`) illuminates in clean emerald lines. An LLM agent emits crisp monospace regular-expression patterns (`def compute_loss.*`, `class VectorIndex`) that fire high-precision golden laser locks directly onto exact function and symbol definitions across the repository—illustrating Anthropic-style agentic regex search.
    - **On-Screen Labels (English only)**: `Structured File Tree` | `Regex Patterns`

59. **`s59`** — Semantic Retrieval vs Regex & Hybrid Futures (`prose`)
    - **Visual Stage**: Two complementary search lanes merge smoothly into one unified golden hybrid stream: top emerald lane (`Regex / Lexical`) excels on structured code identifiers and exact patterns; bottom cyan lane (`Semantic Vectors`) excels on paraphrased natural language (`"memorizing"` ↔ `Overfitting`) and multimodal image-text queries. Both fuse cleanly into a single `Hybrid Retrieval` pipeline feeding the generator.
    - **On-Screen Labels (English only)**: `Regex Search` | `Semantic Search` | `Hybrid Retrieval`

60. **`s60`** — Synthesis & Bridge to Large Language Models (`prose`)
    - **Visual Stage**: Grand wide-angle `cinema3d.ts` geometric panorama connecting the entire lecture's six pillars along one continuous glowing golden trajectory: `Pixels -> Supervised Phi -> SimCLR Matrix -> Hard Negatives & Multimodal -> Vector DB & NDCG -> Modular RAG`. At the far right edge, the frozen generator prism opens gracefully into a sequence of discrete glowing token tiles (`"Hello"`, `"un"`, `"..."`), seamlessly previewing Chapter 17: Large Language Models and Tokenization.
    - **On-Screen Labels (English only)**: `Representation Learning` | `RAG` | `Tokenization`
