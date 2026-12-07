# Storyboard · CS229 L16 (Large Language Models II: Attention Variants, Mixture-of-Experts, Prompting & SFT)

> **Format & Audio**: 6 Acts · 60 Scenes · 60 fps · **CS229 Spring 2026 Master English Edition** (`gemini:Orus` on Vertex AI `global` `gemini-3.8-flash-tts`, ~155 wpm, ~6,490 English words, target ~42–44 min `master`) + **100% Pure-English Minimalist Canvas (`on_screen_terms: "en"`)** + External Bilingual Subtitles (`subtitle_mode: "external"`, `--no-subtitles` master MP4 + Cloud STT `.en.srt`/`.zh.srt`/`.zh.vtt`/`.zh.ass` soft-mux). 100% grounded in Stanford CS229 Spring 2026 Lecture 16 by Tengyu Ma (`cs229-l16-spr26.en.txt`, `01:13:12`) and official Spring 2026 notes `main_notes.pdf` Ch. 17 (§17.3 recap pp. 208–213; §17.4–17.8 pp. 214–219; §7.51 RMSNorm p. 97).
>
> **True 3B1B v4 Visual Constitution (Locked · Zero-Chinese-On-Screen)**:
> - **ZERO On-Screen CJK (`[V4-NO-ON-SCREEN-CJK]`)**: No Chinese characters anywhere on the 1920×1080 canvas or inside the 300gsm archival cotton-paper plates. Canvas carries only pure geometric animations, single-call `g.tex(...)` math, and sparse 1–3 word English labels. Chinese lives strictly in external/soft-muxed subtitles.
> - **ZERO Camera Jitter (`[V4-BREATHE-JITTER]`)**: Locked 2D camera (`ampScale = 0`, `ampY = 0`), zero sinusoidal idle oscillation, `60-frame static-shimmer = 0`.
> - **4× Hinting-Free Text Engine**: All text and math baked at 4× supersampling (`TEXT_BAKE_SIZE = 128`) with smooth floating-point motion (no `Math.round`/`Math.floor` stepping).
> - **ZERO Text Clutter (`[V4-TEXT-CLUTTER]`)**: No top slide headers/pills, no bottom 3-column summary banners, no `bilingualAnchor()`, no `g.glass()` cards, no gray placeholder boxes, no non-paper `g.text()` prose over 48 chars, no `"Act N"` or `"Next:"` signposts.
> - **Safe Geometry & Subtitle Clearance**: Every visual element stays within `x ∈ [48, 1872]` and `y <= 880` (`y = 890..1080` strictly pure `#000000` velvet black).
> - **Four Socratic Question Scenes (`kind: "question"`, Acts 2–5)**: `s12_why_shrink_kv_not_q_question` (Act 2), `s23_window_receptive_field_question` (Act 3), `s38_routing_collapse_question` (Act 4), `s47_icl_without_gradients_question` (Act 5). Each clears `(960, 843)` and freezes after speech finishes for the `180f / 3.0s` `#FFD43B` golden countdown arc.
> - **Three 300gsm Archival Cotton-Paper Derivation Plates (`g.paper` + `PAPER_INK`, Acts 1, 3, 6)**:
>   1. **Plate #1**: `s09_kv_cache_wall_plate` (Act 1, ~6.3 min · `Ma & Ng, CS229 Notes (Spring 2026), §17.3, pp. 211–213`)
>   2. **Plate #2**: `s29_attention_variants_plate` (Act 3, ~20.8 min · `Ma & Ng, CS229 Notes (Spring 2026), §17.4, pp. 214–215`, gap = 20 scenes ≈ 14.5 min `>> 5 min`)
>   3. **Plate #3**: `s55_sft_loss_mask_plate` (Act 6, ~39.4 min · `Ma & Ng, CS229 Notes (Spring 2026), §17.8, pp. 218–219`, gap = 26 scenes ≈ 18.6 min `>> 5 min`)

---

## Act 1 · Attention Recap, KV Cache & the Memory-Bound Wall (`s01..s10`)

> Primary anchor: `[00:00:06–00:07:31]` + `main_notes.pdf` §17.3 (pp. 208–213). Contains **Cotton-Paper Plate #1** (`s09_kv_cache_wall_plate`); all other 9 scenes on `#000000` velvet black.

1. **`s01_lecture_roadmap_and_codesign`** (`prose`)
   - **Visual Stage**: Pure `#000000` velvet stage. Left half renders a crisp geometric Transformer stack (attention ribbons + feedforward layers) interlocking with a minimalist GPU silicon grid on the right via luminous cyan-gold co-design pulses (`g.bezier`). Four clean geometric motifs float unobtrusively along a subtle horizontal arc: Attention Variants, Sparse MoE, Prompting, and SFT—lighting up smoothly in sequence without cards or headers.
   - **On-Screen English Labels**: `Architecture-GPU Co-Design` | `Variants · MoE · Prompting · SFT`

2. **`s02_single_head_qkv_recap`** (`prose`)
   - **Visual Stage**: Three clean horizontal rows of glowing vector bars across time steps `t = 1, 2, ..., T`: top row `q_1..q_T` (cyan), middle row `k_1..k_T` (gold), bottom row `v_1..v_T` (green). Animated `g.bezier` attention arcs light up causally: `q_1 -> k_1`, `q_2 -> (k_1, k_2)`, sweeping rightward until `q_T` fans gracefully across `k_1..k_T` while dashed future links stay extinguished.
   - **On-Screen English Labels**: `Single-Head Causal Attention` | `Queries · Keys · Values`

3. **`s03_causal_triangle_and_matrix_form`** (`prose`)
   - **Visual Stage**: Left zone draws a sharp `T x T` square grid where the upper-right future triangle fills with dim coral `-\infty` masks and fades to zero after a sweeping softmax wave, leaving a luminous cyan-gold lower triangle (`~1/2` of entries). Right zone cleanly writes single-call color-linked `g.tex("H^{\\mathrm{out}} = \\mathrm{softmax}_{\\mathrm{row}}\\!\\left(\\frac{\\textcolor{cyan}{Q}\\textcolor{gold}{K}^{\\top}}{c} + \\textcolor{coral}{M}\\right)\\textcolor{green}{V}")` with `Q, K, V \in \mathbb{R}^{T \times d_h}` underneath.
   - **On-Screen English Labels**: `Causal Mask M` | `Lower-Triangular Scores`

4. **`s04_multi_head_parallel_replicas`** (`prose`)
   - **Visual Stage**: `cinema3d.ts` 3D stacked-plane view! The single attention plane from `s03` multiplies cleanly into `n_h` parallel floating 3D attention slabs arranged along depth (`Head 1`, `Head 2`, ..., `Head n_h`), each pulsing with distinct cyan/gold/purple/green weight hues. Glowing output vectors stream off the back edge, concatenate horizontally, and pass through a sleek `W^O` projection prism into `d`-dimensional output vectors.
   - **On-Screen English Labels**: `n_h Parallel Heads` | `Output Projection W^O`

5. **`s05_quadratic_compute_linear_memory`** (`number`)
   - **Visual Stage**: Dual side-by-side scaling plots on pure black (`x ∈ [90, 1830]`, `y ∈ [140, 820]`). Left plot charts compute FLOPs rising steeply along a glowing coral parabola (`T = 10K -> 1M`, `g.tex("\\mathcal{O}(T^2 d_h n_h)")`) dwarfing the faint linear output-projection line. Right plot charts decoding cache storage climbing steadily along a bright cyan linear ramp (`g.tex("\\mathcal{O}(T d_h n_h)")`) with a subtle FlashAttention note separating training streaming from persistent decoding history.
   - **On-Screen English Labels**: `Quadratic Compute` | `Linear KV Memory`

6. **`s06_why_kv_cache_drops_queries`** (`prose`)
   - **Visual Stage**: Dynamic step-by-step autoregressive decode animation (`t = 1 -> 2 -> ... -> t`). Past query vectors `q_1..q_{t-1}` gracefully dissolve into faint embers as each step completes, leaving only a single bright cyan query vector `q_t` gliding rightward. Directly below it, two crisp stacked matrices `K_{1:t}` (gold) and `V_{1:t}` (green) grow downward by one new row `(k_t, v_t)` per step, firing a luminous row-vector dot product `q_t K_{1:t}^\top` into `V_{1:t}`.
   - **On-Screen English Labels**: `Active Query q_t` | `Appended KV Cache`

7. **`s07_batch_size_bottleneck`** (`number`)
   - **Visual Stage**: A clean minimalist GPU HBM capacity cylinder/bar (`g.gradRect`, no card frame) fills rapidly as stacked KV-cache slabs for `1`, `10`, and `100` concurrent sequences slide into memory across `n_h` heads and `L` layers. As the bar hits the red-coral HBM ceiling, incoming batch sequences bounce off a glowing barrier labeled `Max Batch Ceiling`, with a slow dotted off-ramp showing CPU offload latency penalty.
   - **On-Screen English Labels**: `GPU HBM Ceiling` | `Batch Size Cap`

8. **`s08_arithmetic_intensity_and_mfu`** (`prose`)
   - **Visual Stage**: Clean roofline-style geometric stage (`Arithmetic Intensity` horizontal vs `GPU Throughput` vertical). A bright gold operating dot slides left down the sloped `Memory-Bound` ramp as batch size shrinks, far below the flat `Compute-Bound` plateau. Alongside, a minimalist GPU die schematic shows memory bandwidth lanes glowing white-hot at 100% saturation while 80% of floating-point ALU tiles sit dim and idle (`Low MFU`).
   - **On-Screen English Labels**: `Memory-Bound Decoding` | `Arithmetic Intensity · MFU`

9. **`s09_kv_cache_wall_plate`** (`reveal` · **Cotton-Paper Plate #1**)
   - **Visual Stage**: Smooth transition onto archival 300gsm warm cotton paper (`g.paper([130, 88, 1660, 764])`, `PAPER_INK` archival inks, `g.booktabsRule`, delicate watercolor highlight wash, **0 CJK**). Upper band writes single-call `g.tex` for parallel multi-head attention `H_j^{\mathrm{out}} = \mathrm{softmax}_{\mathrm{row}}(Q_j K_j^\top / c + M) V_j` (`\mathcal{O}(T^2 d_h n_h)`). Middle band separated by crisp booktabs rule shows running KV cache `K_{1:t}, V_{1:t}` and step-`t` decode `h_t^{\mathrm{out}} = \mathrm{softmax}(q_t K_{1:t}^\top / c) V_{1:t}` (`\mathcal{O}(T d_h)` per head). Bottom band draws a clean ink diagram linking `n_h` private KV slabs -> HBM cap -> low MFU. Bottom-right archival source (`18px`, `y <= 840`): `Ma & Ng, CS229 Notes (Spring 2026), §17.3, pp. 211–213`.
   - **On-Screen English Labels**: `Multi-Head & KV-Cache Wall` | `Decoding Bottleneck`

10. **`s10_motivating_kv_compression`** (`prose`)
    - **Visual Stage**: Return cleanly to `#000000`. Two orthogonal axes of the KV tensor glow: horizontal `Time T` (locked with subtle dim brackets—hard to drop history) vs vertical `Heads n_h` (bright cyan highlight). Rigid 1-to-1 vertical tethers between `n_h` query rails and `n_h` KV rails shimmer and begin releasing, teasing the head-grouping compression of Grouped-Query Attention.
    - **On-Screen English Labels**: `Time Axis T` | `Head Axis n_h`

---

## Act 2 · Grouped-Query Attention, MQA & Logit Scaling (`s11..s20`)

> Primary anchor: `[00:07:31–00:25:58]` + `main_notes.pdf` §17.3 pp. 208–209 & §17.4 p. 214. Contains **Question Scene #1** (`s12_why_shrink_kv_not_q_question`); all 10 scenes on `#000000` velvet black.

11. **`s11_gqa_shared_kv_idea`** (`prose`)
    - **Visual Stage**: Top bank displays `n_h = 8` distinct glowing cyan query tracks (`Q_1..Q_8`). Below, `8` separate gold/green KV tracks smoothly fuse pairwise/in fours into `n_g = 2` shared KV group rails (`K_1, V_1` and `K_2, V_2`), with luminous converging `g.zoomRibbon` streams linking each group of query heads to its shared KV rail.
    - **On-Screen English Labels**: `Grouped-Query Attention` | `n_h Queries · n_g KV Groups`

12. **`s12_why_shrink_kv_not_q_question`** (`question` · **Question Scene #1 · 180f Golden Countdown**)
    - **Visual Stage**: Asymmetric balance diagram centered in upper canvas (`y ∈ [130, 740]`, keeping `(960, 843)` completely clear!): left side shows `n_h` full query rails untouched in cyan; right side shows `K` and `V` compressed down to `n_g` rails in gold/green, with a pulsing gold question pulse comparing `Q` vs `K, V`. After speech finishes, the stage freezes cleanly and the `180f / 3.0s` `#FFD43B` golden countdown arc sweeps smoothly at `(960, 843)`.
    - **On-Screen English Labels**: `Full Q Heads` | `Compressed K & V`

13. **`s13_asymmetric_kv_memory_answer`** (`reveal`)
    - **Visual Stage**: Dynamic memory-footprint comparison during decoding step `t`. On the left, `Q` occupies just a razor-thin single-token slice (`1 x d_h x n_h` cyan sliver); on the right, `K` and `V` stretch horizontally across `T` cached columns (`T x d_h x n_h` gold/green block). Applying GQA collapses the giant `K, V` block dramatically along the head axis (`1 / \tau` height), while showing that shrinking `Q` saves virtually zero memory and merely cuts head count.
    - **On-Screen English Labels**: `1 Step of Q` | `T Steps of K & V`

14. **`s14_gqa_group_ratio_examples`** (`number`)
    - **Visual Stage**: Two stacked live ratio visualizations with single-call `g.tex("\\tau = n_h / n_g")`. Upper tier shows the clean whiteboard case: `n_h = 4`, `n_g = 2`, `\tau = 2` (two pairs of cyan queries feeding two gold KV rails). Lower tier scales cleanly to Tengyu's Q&A numbers: `n_h = 100`, `n_g = 2`, `\tau = 50` (two dense 50-strand luminous cyan bundles converging into two KV rails, with a clean `50x KV Reduction` bar).
    - **On-Screen English Labels**: `tau = n_h / n_g` | `50x KV Reduction`

15. **`s15_gqa_matrix_formalization`** (`prose`)
    - **Visual Stage**: Clean algebraic stage with color-linked single-call `g.tex` equations writing in sequence (phase-exclusive placement): first stack notation `Q_j` (`j \in \{1,\dots,n_h\}`) and `K_s, V_s` (`s \in \{1,\dots,n_g\}`), then Eq. 17.32 `g(j) = \lfloor (j - 1) / \tau \rfloor + 1` with a live animated index pointer stepping `j = 1, 2, 3, 4` into groups `1, 1, 2, 2`, then Eq. 17.34 `H_j^{\mathrm{out}} = \mathrm{softmax}_{\mathrm{row}}(Q_j K_{g(j)}^\top / c + M) V_{g(j)}`.
    - **On-Screen English Labels**: `Group Index g(j)` | `Shared KV Lookup`

16. **`s16_mha_gqa_mqa_spectrum`** (`prose`)
    - **Visual Stage**: Horizontal continuous slider/spectrum spanning the canvas (`y = 440`, zero cards): left anchor `MHA` (`n_g = n_h`, `\tau = 1`, tall KV stack, peak expressivity), center golden sweet spot `GQA` (`1 < n_g < n_h`, balanced KV stack), right anchor `MQA` (`n_g = 1`, `\tau = n_h`, thin single-rail KV cache, Shazeer 2019). A smooth glowing cursor sweeps from right (`MQA`, too aggressive on history capacity) to center (`GQA`, modern standard).
    - **On-Screen English Labels**: `MHA · GQA · MQA` | `Quality vs KV Memory`

17. **`s17_static_grouping_and_gpu_locality`** (`prose`)
    - **Visual Stage**: Left zone illustrates permutation invariance: smoothly swapping query head labels rewires identical learned projections with zero mathematical change. Right zone contrasts a tangled dynamic cross-graph (dimmed out in coral) against a clean static contiguous tree cleanly partitioned across `GPU 0` (KV group 1 + its `\tau` queries) and `GPU 1` (KV group 2 + its `\tau` queries) with zero cross-card KV traffic.
    - **On-Screen English Labels**: `Static Contiguous Tree` | `GPU Shard Locality`

18. **`s18_sqrt_dh_scaling_derivation`** (`number`)
    - **Visual Stage**: `cinema3d.ts` or clean dual-panel variance visual! Two random vectors `a, b \in \mathbb{R}^{d_h}` with `\pm 1` entries multiply coordinate-wise; a glowing bell curve of raw dot products `a \cdot b` widens dramatically (`\mathrm{Var} = d_h`, spread `\propto \sqrt{d_h}`) as `d_h` sweeps `16 -> 64 -> 256`, pushing a companion softmax bar chart into razor-sharp one-hot saturation. Dividing by single-call `g.tex("c = \\sqrt{d_h}")` snaps the bell curve cleanly back to unit variance `O(1)` and restores smooth softmax probabilities.
    - **On-Screen English Labels**: `Variance = d_h` | `c = sqrt(d_h)`

19. **`s19_scaling_as_empirical_heuristic`** (`prose`)
    - **Visual Stage**: Contrasts two vector fields in high-dimensional projection: left shows isotropic random vectors (`a \perp b` on average, `O(\sqrt{d_h})` scaling), right shows trained aligned semantic vectors pointing along correlated cones (`O(d_h)` alignment risk). A clean equilibrium arc connects `Theoretical Heuristic` on the left to `Empirical Verification` on the right.
    - **On-Screen English Labels**: `Independent vs Aligned` | `Heuristic & Practice`

20. **`s20_contextual_qkv_and_compute_pivot`** (`prose`)
    - **Visual Stage**: Vertical multi-layer token ladder (`Layer 0` raw single-word embeddings at bottom -> `Layer 1` -> `Layer L` at top): glowing arcs merge neighboring words into rich contextualized hidden vectors `h_t` before projecting `q_t, k_t`. Then the camera frame smoothly shifts focus onto a looming `T x T` quadratic grid pulsing at the right edge—bridging directly into Act 3.
    - **On-Screen English Labels**: `Contextualized Q & K` | `Next Wall: T^2 Compute`

---

## Act 3 · Sliding-Window Attention & Query-Key Normalization (`s21..s30`)

> Primary anchor: `[00:25:58–00:32:44]` + `main_notes.pdf` §17.4 (pp. 214–215) & §7.51 (p. 97). Contains **Question Scene #2** (`s23_window_receptive_field_question`) and **Cotton-Paper Plate #2** (`s29_attention_variants_plate`, gap = 20 scenes ≈ 14.5 min `>> 5 min`).

21. **`s21_million_token_quadratic_wall`** (`number`)
    - **Visual Stage**: `cinema3d.ts` towering 3D surface or dramatic scaling canvas! A `T x T` attention matrix expands smoothly as a live counter climbs `T = 10^3 -> 10^4 -> 10^5 -> 10^6`, while the total pairwise dot-product counter rockets to `10^{12}` (`1 Trillion`) in glowing coral, filling the entire frame with dense quadratic grid cells before a clean cyan window slice prepares to carve through it.
    - **On-Screen English Labels**: `T = 1,000,000` | `T^2 = 10^12 Pairs`

22. **`s22_sliding_window_local_mask`** (`prose`)
    - **Visual Stage**: The giant lower-triangular `T x T` matrix smoothly dims everything outside a crisp glowing diagonal band of fixed width `w` (`M_{t,j} = 0` inside, `-\infty` outside). As an animated query cursor slides downward from `q_{T-2} -> q_{T-1} -> q_T`, its local `[t-w+1, t]` bracket glides smoothly rightward across the key rail. Right zone writes single-call Eq. 17.35 `g.tex("M_{t,j} = \\begin{cases} 0 & \\max(1, t-w+1) \\le j \\le t \\\\ -\\infty & \\text{otherwise} \\end{cases}")`.
    - **On-Screen English Labels**: `Sliding Window w` | `Local Causal Mask`

23. **`s23_window_receptive_field_question`** (`question` · **Question Scene #2 · 180f Golden Countdown**)
    - **Visual Stage**: Stacked vertical grid of `L = 4` horizontal token rails (`Layer 1` through `Layer 4`, `y ∈ [140, 740]`, keeping `(960, 843)` completely clear!). At the top layer, query `q_T` highlights its local window of `w` keys in bright cyan while every token older than `w` sits shrouded in dark shadow—asking whether the top layer is truly blind to them. Freezes cleanly after speech ends for the `180f / 3.0s` `#FFD43B` golden countdown arc at `(960, 843)`.
    - **On-Screen English Labels**: `L Stacked Layers` | `True Lookback Horizon`

24. **`s24_multilayer_receptive_cone`** (`reveal`)
    - **Visual Stage**: Continuation of the `L`-layer stack! Luminous gold rays cascade downward from the leftmost key `k_{T-w+1}` at `Layer L` to its `w`-wide parent window in `Layer L-1`, then widen again in `Layer L-2`, fanning out into a crisp glowing triangular receptive cone spanning `L \times w` input tokens at the bottom! Single-call `g.tex("\\text{Receptive Field} = L \\times w")` writes cleanly at upper-left.
    - **On-Screen English Labels**: `Expanding Receptive Cone` | `L x w Tokens`

25. **`s25_linear_compute_and_kv_eviction`** (`number`)
    - **Visual Stage**: Left zone plots `T^2` (coral parabola) collapsing onto the flat linear ray `T \times w` (bright green, highlighting `w = 1,000`: `10^6 \times 10^3` vs `10^{12}`). Right zone animates a rolling active KV-cache buffer of fixed length `w`: as each new `(k_t, v_t)` enters on the right, the oldest `(k_{t-w}, v_{t-w})` slides off the left edge and dissolves cleanly out of GPU memory.
    - **On-Screen English Labels**: `O(T w) Linear Compute` | `Rolling KV Eviction`

26. **`s26_long_context_forgetting_limit`** (`prose`)
    - **Visual Stage**: Wide timeline of a long sequence `1..T` where `T > L \cdot w`. The glowing cyan receptive cone from `q_T` reaches back exactly `L \cdot w` positions and hits a razor-sharp vertical cutoff wall; every early token to the left of `T - Lw` fades to total pitch darkness (`Zero Dependency`). A subtle dashed hybrid-attention bridge arc flashes over the wall, previewing hybrid local + full/sparse attention.
    - **On-Screen English Labels**: `Hard Horizon L x w` | `Long-Context Forgetting`

27. **`s27_logit_drift_and_softmax_saturation`** (`prose`)
    - **Visual Stage**: Live training-step animation (`Step 0 -> 100K`): twin vector arrows `q_t` (cyan) and `k_j` (gold) steadily elongate beyond the dashed unit-scale circle even while divided by `\sqrt{d_h}`. On the right, the resulting softmax distribution spikes violently into a razor-thin needle (`1.000` on one token, `0.000` elsewhere) as gradient arrows flatten to zero (`Softmax Saturation`).
    - **On-Screen English Labels**: `Growing Q/K Norms` | `Softmax Saturation`

28. **`s28_qknorm_rmsnorm_stability`** (`prose`)
    - **Visual Stage**: Two luminous normalization rings (`RMSNorm`) snap smoothly onto the drifting `q_t` and `k_j` vectors, pulling both cleanly back onto a controlled hypersphere scaled by learnable `\gamma`. Right zone writes single-call `g.tex("\\mathrm{RMSNorm}(q_t)\\,\\mathrm{RMSNorm}(k_j)^{\\top} / c")` alongside `g.tex("\\mathrm{RMSNorm}(z) = \\gamma \\cdot \\frac{z}{\\sqrt{\\frac{1}{m}\\sum_{i=1}^{m} z_i^2}}")`. Softmax immediately relaxes into a crisp, healthy trainable distribution (`Qwen3 · OLMo2`).
    - **On-Screen English Labels**: `QK-Norm (RMSNorm)` | `Scaled Cosine Stability`

29. **`s29_attention_variants_plate`** (`reveal` · **Cotton-Paper Plate #2**)
    - **Visual Stage**: Smooth transition onto archival 300gsm cotton paper (`g.paper([130, 88, 1660, 764])`, `PAPER_INK`, `g.booktabsRule`, delicate watercolor tint bands, **0 CJK**). Three clean horizontal bands separated by booktabs rules unify Section 17.4: (1) **GQA**: `g(j) = \lfloor(j-1)/\tau\rfloor + 1` & `H_j^{\mathrm{out}}` (`1/\tau` KV memory); (2) **Sliding Window**: Eq. 17.35 `M_{t,j}` (`\mathcal{O}(Tw)` compute, `L \times w` reach); (3) **QK-Norm**: `\mathrm{RMSNorm}(q_t)\mathrm{RMSNorm}(k_j)^\top / c` (Eq. 7.51 stability). Bottom-right archival source (`18px`, `y <= 840`): `Ma & Ng, CS229 Notes (Spring 2026), §17.4, pp. 214–215`.
    - **On-Screen English Labels**: `Section 17.4 Variants` | `GQA · Window · QK-Norm`

30. **`s30_from_attention_to_mlp_blocks`** (`prose`)
    - **Visual Stage**: Return cleanly to `#000000`. Zoom out to reveal a sleek full Transformer layer alternating horizontal `Self-Attention` (now upgraded and glowing cyan) with per-position vertical `MLP / FFN` towers above every token `1..T`. As attention dims gently, the massive parameter weight blocks inside the MLP towers pulse warm gold—pivoting smoothly into Act 4.
    - **On-Screen English Labels**: `Attention + MLP Block` | `Feed-Forward Bottleneck`

---

## Act 4 · Mixture-of-Experts (MoE): Sparse Capacity, Routing & Systems (`s31..s40`)

> Primary anchor: `[00:32:44–00:51:16]` + `main_notes.pdf` §17.5 (pp. 215–216). Contains **Question Scene #3** (`s38_routing_collapse_question`); all 10 scenes on `#000000` velvet black.

31. **`s31_dense_mlp_scaling_coupling`** (`number`)
    - **Visual Stage**: A glowing square `d x d` dense weight matrix sits center-left while every token vector `v` passes through 100% of its cells. When a scale slider smoothly doubles `d -> 2d`, the matrix area visually quadruples (`4x Compute`, bright coral) and storage doubles (`2x Memory`, gold), demonstrating the rigid coupling between capacity and per-token FLOPs.
    - **On-Screen English Labels**: `Dense MLP (d x d)` | `2x Width -> 4x Compute`

32. **`s32_sparse_moe_disentanglement`** (`prose`)
    - **Visual Stage**: The single monolithic dense MLP splits dramatically into a sleek radial arc of `m` parallel expert MLPs (`E_1, E_2, ..., E_m`) with a compact glowing diamond `Router` in front. As token vector `h_t` enters the router, only `k` luminous gold paths ignite (e.g., `8` active out of `128`), while all other experts stay dim silhouettes in memory—visually disentangling total parameters from active compute.
    - **On-Screen English Labels**: `Mixture-of-Experts` | `8 Active / 128 Total`

33. **`s33_active_vs_total_parameters`** (`number`)
    - **Visual Stage**: Two crisp visual scale bars (`g.gradRect`, no box clutter): top bar compares `30B-A3B` (wide translucent 30B memory footprint with a glowing 3B active core—`10% Active`); bottom bar contrasts an impossible `1T Dense` (glowing coral latency overflow) against `1T Total / 30B Active` (slim bright cyan 30B-class latency bar delivering trillion-parameter memory capacity).
    - **On-Screen English Labels**: `30B-A3B` | `1T Total · 30B Active`

34. **`s34_per_token_per_layer_routing`** (`prose`)
    - **Visual Stage**: `cinema3d.ts` 3D grid of `(Token Position 1..T) x (Layer 1..L)`! Rather than one frozen color per sentence, each token at `Layer 1` lights up its own distinct pair of expert indices (`Token 3 -> E_4, E_{19}`; `Token 4 -> E_7, E_{42}`), and as tokens rise to `Layer 2`, every position dynamically switches to a brand-new set of experts.
    - **On-Screen English Labels**: `Per-Token Routing` | `Per-Layer Decisions`

35. **`s35_router_equations_and_topk`** (`prose`)
    - **Visual Stage**: Clean animated forward-pass pipeline from left to right: hidden vector `h_t` multiplies small matrix `W^R` and passes through `\sigma` (`softmax` or `sigmoid`) to illuminate an `m`-bar score histogram `r_t \in \mathbb{R}^m`. A crisp gold top-`k` threshold sweeps across the bars, highlighting the `k` tallest spikes as active set `S_t`. Single-call `g.tex("r_t = \\sigma(h_t W^R) \\in \\mathbb{R}^m, \\quad S_t = \\mathrm{TopK}(r_t, k)")` writes above.
    - **On-Screen English Labels**: `Router W^R` | `Top-k Selection S_t`

36. **`s36_renormalized_convex_aggregation`** (`prose`)
    - **Visual Stage**: Only the `k` selected experts `E_s(h_t)` (`s \in S_t`) fire bright cyan pulses; unselected experts remain dark. Their `k` raw scores `r_{t,s}` flow into a sleek normalization prism that rescales them into convex weights `\alpha_{t,s}` whose bar heights sum visibly to `1.00`. Single-call `g.tex("\\mathrm{MoE}(h_t) = \\sum_{s \\in S_t} \\alpha_{t,s} E_s(h_t), \\quad \\alpha_{t,s} = \\frac{r_{t,s}}{\\sum_{j \\in S_t} r_{t,j}}")` writes cleanly at top center.
    - **On-Screen English Labels**: `Convex Weights sum = 1` | `Scale-Preserving Sum`

37. **`s37_shared_experts_and_specialization`** (`number`)
    - **Visual Stage**: DeepSeek-V3 MoE geometry: bottom rail features `1` perpetually lit golden `Shared Expert` processing every passing token (common language backbone), while upper fan displays `256` routed experts with `8` glowing per token. Subtle soft color gradients (cyan/green/purple/gold) show emergent, overlapping end-to-end specialization rather than rigid hand-partitioned silos.
    - **On-Screen English Labels**: `DeepSeek-V3: 256 + 1 Shared` | `Emergent Specialization`

38. **`s38_routing_collapse_question`** (`question` · **Question Scene #3 · 180f Golden Countdown**)
    - **Visual Stage**: Multi-GPU cluster diagram (`y ∈ [130, 740]`, keeping `(960, 843)` completely clear!): 128 experts distributed across 8 GPU cards. A dramatic coral flood of tokens pours almost exclusively into just `2` overloaded experts on `GPU 0` (flashing bottleneck stress), while the other `126` experts and `7` GPUs sit completely dark and empty. Freezes cleanly after speech ends for the `180f / 3.0s` `#FFD43B` golden countdown arc at `(960, 843)`.
    - **On-Screen English Labels**: `Routing Collapse` | `2 Hot / 126 Idle`

39. **`s39_load_balancing_and_dynamic_gpus`** (`reveal`)
    - **Visual Stage**: Left zone applies a gentle green `Load-Balancing Regularizer` restoring the skewed histogram into a balanced near-uniform expert load across all 128 slots. Right zone displays a sleek rotating 24-hour globe/time arc (`US Daytime` <-> `China Daytime`): as workload traffic shifts across regions, GPU replicas dynamically re-provision toward currently hotter experts, smoothing cluster utilization.
    - **On-Screen English Labels**: `Load-Balancing Loss` | `Dynamic GPU Provisioning`

40. **`s40_architecture_to_adaptation_bridge`** (`prose`)
    - **Visual Stage**: The four upgraded architectural pillars (`GQA`, `Sliding Window`, `QK-Norm`, `MoE`) smoothly converge into one luminous, compact, pretrained Transformer core pulsing calmly at left-center. To its right opens a clean dark horizon with three glowing downstream task paths (`Few-Shot`, `Zero-Shot`, `SFT`) waiting to be explored in Acts 5 and 6.
    - **On-Screen English Labels**: `Pretrained LLM Core` | `Downstream Adaptation`

---

## Act 5 · In-Context Learning & Zero-Shot Prompting (`s41..s50`)

> Primary anchor: `[00:51:16–01:04:18]` + `main_notes.pdf` §17.6–17.7 (pp. 216–218). Contains **Question Scene #4** (`s47_icl_without_gradients_question`); all 10 scenes on `#000000` velvet black.

41. **`s41_downstream_adaptation_problem`** (`prose`)
    - **Visual Stage**: Left side holds the glowing pretrained LLM engine (`p_\theta`). Right side displays a crisp small table of downstream labeled pairs `(x_{\mathrm{task}}^{(1)}, y_{\mathrm{task}}^{(1)}), \dots, (x_{\mathrm{task}}^{(n)}, y_{\mathrm{task}}^{(n)})` plus a glowing gold test query `x_{\mathrm{test}}` pointing toward an unknown target slot `y_{\mathrm{test}}`. Three translucent branching arcs preview `In-Context`, `Zero-Shot`, and `SFT`.
    - **On-Screen English Labels**: `Downstream Pairs` | `Three Adaptation Modes`

42. **`s42_in_context_concatenation`** (`prose`)
    - **Visual Stage**: Separate `(x, y)` demonstration blocks smoothly magnetize end-to-end with `x_{\mathrm{test}}` into one unbroken horizontal token ribbon `(x_1, \dots, x_T)` gliding cleanly into the pretrained model's prefill mouth. At the right exit, glowing continuation tokens `x_{T+1}, x_{T+2}, \dots` stream out autoregressively—while a clear cyan padlock icon over `\theta` shows zero gradient backpropagation arrows.
    - **On-Screen English Labels**: `Prompt Concatenation` | `Prefill -> Generate`

43. **`s43_mystery_tilde_addition_example`** (`number`)
    - **Visual Stage**: Crisp chalkboard-style monospace prompt lines write cleanly in center canvas (pure English, exact Notes p. 216 notation):
      - `Q: 2 ~ 3 = ?   A: 5` (cyan/green)
      - `Q: 6 ~ 7 = ?   A: 13` (cyan/green)
      - `Q: 15 ~ 2 = ?  A: ` -> pulsing gold cursor!
      Luminous attention arcs reach back from the `~` in line 3 to the `~` tokens in lines 1 and 2, morphing a ghostly `+` halo over `~` before `17` writes crisply into the answer slot.
    - **On-Screen English Labels**: `In-Context Inference` | `~ Mapped to +`

44. **`s44_opaque_abc_to_support_triage`** (`prose`)
    - **Visual Stage**: Three minimalist cluster lanes labeled merely `A`, `B`, `C` (muted silver). Incoming support messages stream into lane `A` (duplicate charge) and lane `B` (upload crash); latent glowing semantic links automatically crystallize `A -> Billing` and `B -> Technical`, routing an unseen test email cleanly into its inferred bucket even without explicit label words.
    - **On-Screen English Labels**: `Opaque Labels A · B · C` | `Inferred Semantics`

45. **`s45_structured_json_demonstrations`** (`prose`)
    - **Visual Stage**: Clean left-to-right prompt flow from Notes p. 217: concise mono demonstrations pair support messages (`charged twice` -> `{"label": "billing"}`, `app crashes` -> `{"label": "technical"}`, `change email` -> `{"label": "account"}`) with test input `"I cannot reset my password."` streaming out exact green `{"label": "account"}`. Dual glowing callout brackets highlight the two roles: `Task & Label Space` + `Strict JSON Schema`.
    - **On-Screen English Labels**: `Label Space` | `JSON Output Schema`

46. **`s46_teaching_by_subtle_examples`** (`prose`)
    - **Visual Stage**: A nuanced 2D semantic boundary between `Billing` (gold region) and `Customer Service` (cyan region) begins fuzzy and ambiguous. Dropping 3–5 bright example pins near the borderline immediately sharpens the decision curve cleanly, visually capturing how worked examples communicate subtle enterprise definitions better than abstract prose.
    - **On-Screen English Labels**: `Subtle Boundaries` | `Worked Examples`

47. **`s47_icl_without_gradients_question`** (`question` · **Question Scene #4 · 180f Golden Countdown**)
    - **Visual Stage**: Split visual in upper canvas (`y ∈ [130, 740]`, keeping `(960, 843)` completely clear!): top rail shows rich demonstrations streaming through the prompt context window in bright cyan; bottom core displays the giant weight matrix `\theta` frozen in cool crystalline stillness (`\Delta\theta = 0`, zero gradient updates). Freezes cleanly after speech finishes for the `180f / 3.0s` `#FFD43B` golden countdown arc at `(960, 843)`.
    - **On-Screen English Labels**: `Frozen Weights (Delta theta = 0)` | `Limits of Prompting`

48. **`s48_frozen_weights_and_biomedical_limit`** (`reveal`)
    - **Visual Stage**: Left zone glows green (`Prompting Excels`: style, JSON schema, light definitions—steering existing pretrained circuitry inside frozen `\theta`). Right zone turns cautious coral (`Prompting Hits Wall`: stylized high-frequency biomedical scan waveform / cancer classification signal bouncing off frozen weights without gradient updates, showing where genuine parameter tuning is required).
    - **On-Screen English Labels**: `Style & Format` | `Biomedical Limit`

49. **`s49_zero_shot_prompting_and_gpt3_shift`** (`prose`)
    - **Visual Stage**: Upper panel sweeps away every few-shot demonstration, leaving a pure zero-shot prompt (`"Is the speed of light a universal constant? Answer yes or no."` -> `p_\theta(\cdot \mid x_{\mathrm{task}})`). Lower split contrasts the old enterprise era (`Company A -> Model A`, `Company B -> Model B`, separate train/dev/test pipelines) against the post-GPT-3 paradigm: `1 Off-the-Shelf LLM` radiating lightweight custom prompts and onboarding workflows to every enterprise.
    - **On-Screen English Labels**: `Zero-Shot Prompting` | `One Model · Many Prompts`

50. **`s50_emergence_distillation_segue`** (`prose`)
    - **Visual Stage**: Scaling curve plotting model size vs zero-shot accuracy: an early sharp step jump marks classic GPT-3 `Emergent Scale`. Then a glowing golden `Distillation & Instruction Data` transfer ribbon flows leftward from the giant frontier model down into a sleek compact model, lifting the small model's accuracy high—bridging cleanly into Act 6.
    - **On-Screen English Labels**: `Emergence at Scale` | `Distillation & Tuning`

---

## Act 6 · Supervised Finetuning (SFT), Instruction Tuning & the Bridge to RL (`s51..s60`)

> Primary anchor: `[01:04:18–01:13:12]` + `main_notes.pdf` §17.8 (pp. 218–219). Contains **Cotton-Paper Plate #3** (`s55_sft_loss_mask_plate`, gap = 26 scenes ≈ 18.6 min `>> 5 min`).

51. **`s51_reinforcing_prompting_with_sft`** (`prose`)
    - **Visual Stage**: The frozen weight padlock on `\theta` unlocks! Initializing at pretrained checkpoint `\hat{\theta}` (`g.tex("\\theta \\leftarrow \\hat{\\theta}")`), supervised instruction-answer pairs `(x^{(i)}, y^{(i)})` feed into the exact same autoregressive text head (explicitly crossing out any extra bolt-on classification head) while warm golden gradient pulses begin gently reshaping `\theta`.
    - **On-Screen English Labels**: `Initialize at theta_hat` | `No New Head Needed`

52. **`s52_conditional_nll_objective`** (`prose`)
    - **Visual Stage**: A horizontal example sequence splits cleanly into dim blue-gray prompt tokens `x_1..x_{L_i}` (marked `Conditioned Context`) and bright glowing gold answer tokens `y_1..y_{T_i}` (each emitting an upward next-token prediction arc `-\log p_\theta(y_t \mid x, y_{<t})`). Single-call Eq. 17.36 `g.tex("\\min_{\\theta} \\frac{1}{n} \\sum_{i=1}^{n} \\left[ -\\sum_{t=1}^{T_i} \\log p_{\\theta}\\!\\left(y_t^{(i)} \\mid x^{(i)}, y_{<t}^{(i)}\\right) \\right]")` writes crisply above.
    - **On-Screen English Labels**: `Prompt x (L_i)` | `Answer y (T_i)`

53. **`s53_concatenation_and_loss_mask`** (`prose`)
    - **Visual Stage**: Prompt tokens `x_1..x_{L_i}` and answer tokens `y_1..y_{T_i}` fuse seamlessly into one concatenated vector `z^{(i)}`. Directly underneath runs a crisp binary mask rail `m_r^{(i)}`: `0, 0, ..., 0` (dim gray) under prompt positions and `1, 1, ..., 1` (bright green) under answer positions, feeding into single-call minibatch Eq. 17.37 normalizing strictly over active answer tokens `\sum_{i \in B} \sum_r m_r^{(i)}`.
    - **On-Screen English Labels**: `Concatenated z^(i)` | `Binary Loss Mask m_r`

54. **`s54_loss_mask_vs_attention_mask`** (`prose`)
    - **Visual Stage**: Side-by-side crystal-clear geometric comparison (zero confusion!): left displays the `Causal Attention Mask M` (full lower triangle glowing cyan—answer tokens freely attend back to every prompt token and earlier answer token). Right displays the `SFT Loss Mask m_r` (a 1D gate sitting strictly on the top output loss line: `0` silencing prompt gradients, `1` passing answer gradients).
    - **On-Screen English Labels**: `Causal Attention Mask` | `Output Loss Mask`

55. **`s55_sft_loss_mask_plate`** (`reveal` · **Cotton-Paper Plate #3**)
    - **Visual Stage**: Smooth transition onto archival 300gsm warm cotton paper (`g.paper([130, 88, 1660, 764])`, `PAPER_INK`, `g.booktabsRule`, delicate watercolor highlight wash, **0 CJK**). Upper band presents Eq. 17.36 conditional NLL initialized at `\hat{\theta}`. Middle band draws the concatenated sequence `z^{(i)} = (x_1..x_{L_i}, y_1..y_{T_i})` with aligned `m_r = 0` vs `m_r = 1` strips and Eq. 17.37 minibatch token-normalized objective. Bottom band gives a clean two-column ink contrast: `Attention Mask (Forward Visibility)` vs `Loss Mask (Gradient Support)`. Bottom-right archival source (`18px`, `y <= 840`): `Ma & Ng, CS229 Notes (Spring 2026), §17.8, pp. 218–219`.
    - **On-Screen English Labels**: `Supervised Finetuning` | `Eqs. 17.36 & 17.37`

56. **`s56_instruction_tuning_convention`** (`prose`)
    - **Visual Stage**: Return cleanly to `#000000`. Diverse instruction streams (`Summarize`, `Classify`, `Write Python`, ...) converge into the SFT engine and emerge transformed: a single unseen test instruction enters at right and immediately triggers an organized glowing execution trace (`Instruction -> Executable Command`), illustrating Wei et al. 2021 and Ouyang et al. 2022.
    - **On-Screen English Labels**: `Instruction Tuning` | `General Zero-Shot Following`

57. **`s57_training_vs_inference_clarification`** (`prose`)
    - **Visual Stage**: Crisp horizontal lifecycle timeline split by a glowing vertical deployment boundary: left zone (`Offline Training`: Pretraining -> SFT / Mixed Instruction Data, weights `\theta` actively pulsing and updating); right zone (`Live Serving`: Chat user prompts streaming in and answers streaming out while deployed weights `\theta` remain locked).
    - **On-Screen English Labels**: `Offline Weight Update` | `Locked Inference Serving`

58. **`s58_cot_micromanagement_tension`** (`prose`)
    - **Visual Stage**: `cinema3d.ts` 3D solution-space landscape connecting a math problem start node `x` to the correct answer peak `a`! A rigid narrow coral rail (`Human-Written CoT SFT`) forces every trajectory down one cramped canyon, clipping off smoother cyan/green reasoning valleys (`Model's Natural Paths`). Lifting the rigid SFT rail lets a glowing exploration fan open across the landscape—visually motivating RL over pure imitation.
    - **On-Screen English Labels**: `Imitation Micromanagement` | `Multiple Valid Paths`

59. **`s59_finetuning_moe_and_peft_note`** (`prose`)
    - **Visual Stage**: Returns briefly to the sleek MoE expert fan from Act 4 during SFT: rather than clumsily locking half the experts in coral (crossed out gently), subtle gold updates flow coherently across all routed experts and router together—with a slender low-rank adapter ribbon glowing softly alongside when downstream data `n` is small.
    - **On-Screen English Labels**: `Tune All Experts` | `Low-Data Adaptation`

60. **`s60_unified_llm_stack_and_rl_bridge`** (`prose`)
    - **Visual Stage**: Grand vertical architectural synthesis on pure velvet black (`y ∈ [120, 840]`): Base Tier (`GQA · Sliding Window · QK-Norm · MoE` in cyan/blue), Middle Tier (`Few-Shot ICL · Zero-Shot Prompting` in gold), Upper Tier (`Masked-Loss SFT · Instruction Tuning` in green), crowned by a luminous rising horizon arc into `Reinforcement Learning & Reasoning Models` fading peacefully to velvet black.
    - **On-Screen English Labels**: `Modern LLM Stack` | `Next: RL & Reasoning`
