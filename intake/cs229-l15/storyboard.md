# Storyboard · CS229 L15 (Large Language Models I: Tokenization, Autoregressive Loss & Transformers)

> **Format & Audio**: 6 Acts · 60 Scenes · 60 fps · **CS229 Spring 2026 Master English Edition** (`gemini:Orus` on Vertex AI `global` `gemini-3.8-flash-tts`, ~155 wpm, ~6,720 English words, target ~43–44 min `master`) + **100% Pure-English Minimalist Canvas (`on_screen_terms: "en"`)** + External Bilingual Subtitles (`subtitle_mode: "external"`, `--no-subtitles` master MP4 + Cloud STT `.en.srt`/`.zh.srt`/`.zh.vtt`/`.zh.ass` soft-mux). 100% grounded in Stanford CS229 Spring 2026 Lecture 14 by Tengyu Ma (`cs229-l14-spr26.en.txt`, `01:17:25`) and official Spring 2026 notes `main_notes.pdf` Ch. 17 (§17.1–17.3, pp. 202–214).
>
> **True 3B1B v4 Visual Constitution (Locked · Zero-Chinese-On-Screen)**:
> - **ZERO On-Screen CJK (`[V4-NO-ON-SCREEN-CJK]`)**: No Chinese characters anywhere on the 1920×1080 canvas or inside the 300gsm archival cotton-paper plates. Canvas carries only geometric animations, single-call `g.tex(...)` math, and sparse 1–3 word English labels. Chinese lives strictly in external/soft-muxed subtitles.
> - **ZERO Camera Jitter (`[V4-BREATHE-JITTER]`)**: Locked 2D camera (`ampScale = 0`, `ampY = 0`), zero sinusoidal idle oscillation, `60-frame static-shimmer = 0`.
> - **4× Hinting-Free Text Engine**: All text and math baked at 4× supersampling (`TEXT_BAKE_SIZE = 128`) with smooth floating-point motion (no `Math.round`/`Math.floor` stepping).
> - **ZERO Text Clutter (`[V4-TEXT-CLUTTER]`)**: No top slide headers/pills, no bottom 3-column summary banners, no `bilingualAnchor()`, no `g.glass()` cards, no gray placeholder boxes, no non-paper `g.text()` prose over 48 chars, no `"Act N"` or `"Next:"` signposts.
> - **Safe Geometry & Subtitle Clearance**: Every visual element stays within `x ∈ [48, 1872]` and `y <= 880` (`y = 890..1080` strictly pure `#000000` velvet black).
> - **Four Socratic Question Scenes (`kind: "question"`, Acts 2–5)**: `s12_chain_rule_question` (Act 2), `s24_temperature_sharpness_question` (Act 3), `s32_why_not_giant_mlp_question` (Act 4), `s43_future_leakage_question` (Act 5). Each clears `(960, 843)` and freezes after speech finishes for the `180f / 3.0s` `#FFD43B` golden countdown arc.
> - **Three 300gsm Archival Cotton-Paper Derivation Plates (`g.paper` + `PAPER_INK`, Acts 1, 3, 6)**:
>   1. **Plate #1**: `s09_tokenization_formal_plate` (Act 1, ~6.5 min · `Ma & Ng, CS229 Notes, §17.1, pp. 202–203`)
>   2. **Plate #2**: `s29_pretraining_loss_plate` (Act 3, ~21.0 min · `Ma & Ng, CS229 Notes, §17.2, pp. 204–207`, gap = 20 scenes ≈ 14.5 min `>> 5 min`)
>   3. **Plate #3**: `s58_transformer_architecture_plate` (Act 6, ~42.0 min · `Ma & Ng, CS229 Notes, §17.3, pp. 210–213`, gap = 29 scenes ≈ 21.0 min `>> 5 min`)

---

## Act 1 · From Raw Text to Discrete Tokens (`s01..s10`)

> Primary anchor: `[00:00:05–00:10:51]` + `main_notes.pdf` Ch. 17 intro & §17.1 (pp. 202–203). Contains **Cotton-Paper Plate #1** (`s09_tokenization_formal_plate`); all other 9 scenes on `#000000` velvet black.

1. **`s01_autoregressive_llm_era`** (`prose`)
   - **Visual Stage**: Pure `#000000` stage. Left-to-right glowing token chain `x_1 -> x_2 -> x_3 -> ... -> x_t` where each arriving token receives sweeping cyan `g.bezier` conditioning arcs from every preceding node (illustrating autoregressive sequential dependence). Upper-right subtle milestone marker `GPT-3` branching into `Autoregressive LLMs` while a dimmed dotted branch fades away for non-autoregressive encoders.
   - **On-Screen English Labels**: `Autoregressive LLMs` | `One Token at a Time`

2. **`s02_text_to_numbers_challenge`** (`prose`)
   - **Visual Stage**: A glowing raw English character stream on the left enters a crisp geometric prism (`Tokenizer`), splitting cleanly into color-coded discrete token tiles that transform into integer indices and floating-point matrix grids on the right. Single centered `g.tex("x = (x_1, \\dots, x_T), \\quad x_t \\in \\mathcal{V}")` writes smoothly with color linkage (`P.cyan` for `x_t`, `P.gold` for `\mathcal{V}`).
   - **On-Screen English Labels**: `Raw Text` | `Tokenizer` | `Discrete IDs`

3. **`s03_character_vs_word_tradeoff`** (`prose`)
   - **Visual Stage**: Two-axis geometric balance diagram (`Vocabulary |V|` horizontal vs `Sequence Length T` vertical, zero boxes). Top-left extreme lights up `Character-Level`: tiny `|V|` dot, sprawling chain of 24+ single-letter beads overflowing rightward. Bottom-right extreme lights up `Word-Level`: short 3-bead chain, towering `|V|` bar, and a coral red `<UNK>` dead-end fracture on a rare word. A bright green sweet-spot beacon glows on the Pareto curve between them: `Subword`.
   - **On-Screen English Labels**: `Character-Level` | `Word-Level` | `Subword Sweet Spot`

4. **`s04_compositional_generalization`** (`prose`)
   - **Visual Stage**: Top half shows isolated word-level atoms: `internationalization`, `internationalized`, and `nation` sitting inside three disconnected islands with zero connecting paths. Bottom half smoothly morphs them into shared glowing subword Lego-like geometric blocks (`inter`, `nation`, `al`, `iz`, `ed`, `ation`) connected by luminous cyan transfer arcs showing compositional sharing across related forms.
   - **On-Screen English Labels**: `Isolated Symbols` | `Shared Subwords`

5. **`s05_llmification_and_glioblastoma`** (`prose`)
   - **Visual Stage**: Two stacked horizontal decomposition tracks on pure black. Track 1 (`LLMification`) cleanly splits via animated gold slicing bars into `LLM` + `ification` (with sub-tick showing `LL + M + ification`), beaming green semantic activation halos from pre-learned `LLM` and `ification` reservoirs. Track 2 (`glioblastoma`) splits cleanly into `glio` + `blast` + `oma` in cyan, gold, and purple hues.
   - **On-Screen English Labels**: `LLM + ification` | `glio + blast + oma`

6. **`s06_vocabulary_and_token_ids`** (`number`)
   - **Visual Stage**: Top rail displays the exact sentence `"A dog runs."` with visible subtle whitespace dots (`"A"`, `"·dog"`, `"·runs"`, `"."`), dropping vertical `g.bezier` wires into an integer ID stream (`1`, `356`, `250`, `.`). Lower rail demonstrates `"unhappiness"` splitting cleanly into three asymmetric colored blocks `un` | `h` | `appiness`.
   - **On-Screen English Labels**: `Leading Whitespace` | `Token IDs`

7. **`s07_vocabulary_scale_and_pricing`** (`number`)
   - **Visual Stage**: Logarithmic scale bar spanning `10^2` (ASCII bytes) -> `10^5` (`100K`) -> `248,320` (`Qwen 3.5`, highlighted in `P.gold` with a subtle `2^18` bit-budget tick and a small purple slice labeled `Special Tokens`). Below, two aligned ruler bars compare the exact same English sentence tokenized into `1,000 tokens` (cyan) vs a finer-grained tokenizer splitting it into `1,500 tokens` (coral) with matching cost ratio `1.5x`.
   - **On-Screen English Labels**: `Qwen 3.5: 248,320` | `1,000 vs 1,500 Tokens`

8. **`s08_bpe_greedy_merges`** (`prose`)
   - **Visual Stage**: Live step-by-step animation of Byte-Pair Encoding merges on a mini corpus strip. Adjacent character pairs flash frequency counters; the highest-frequency pair highlights in gold and fuses smoothly into a single wider tile (`i` + `n` -> `in`, `in` + `g` -> `ing`, `t` + `i` + `o` + `n` -> `tion`), while a growing vocabulary stack on the right increments `|V|` smoothly.
   - **On-Screen English Labels**: `Byte-Pair Encoding` | `Greedy Pair Merge`

9. **`s09_tokenization_formal_plate`** (`reveal` · **Cotton-Paper Plate #1**)
   - **Visual Stage**: Smooth fade onto archival 300gsm warm cotton paper (`g.paper([140, 90, 1640, 760])`, `PAPER_INK` inks, booktabs rules `g.booktabsRule`, delicate watercolor wash accents, **0 CJK**). Top equation (`g.tex`): `x = (x_1, \dots, x_T), \quad x_t \in \mathcal{V} \cong \{1, \dots, |\mathcal{V}|\}`. Middle clean 3-row booktabs comparison table (`Character` / `Subword BPE` / `Word`) contrasting `|\mathcal{V}|`, sequence length `T`, and rare-word handling (`glioblastoma`, `LLMification`). Bottom callout: `|\mathcal{V}| \sim 10^5` (`Qwen 3.5: 248,320`). Bottom-right archival source ink (`18px`, `y <= 845`): `Ma & Ng, CS229 Notes (Spring 2026), §17.1, pp. 202–203`.
   - **On-Screen English Labels**: `Tokenization Contract` | `Subword BPE`

10. **`s10_from_tokens_to_probability`** (`prose`)
    - **Visual Stage**: Return cleanly to `#000000`. The discrete integer stream `(x_1, x_2, ..., x_T)` glides smoothly to center stage, and above it opens a luminous probability density canopy labeled by single-call `g.tex("p(x_1, x_2, \\dots, x_T)")`, branching subtly into a horizon of plausible vs implausible continuations to bridge into Act 2.
    - **On-Screen English Labels**: `Sequence Distribution` | `Next-Token Bridge`

---

## Act 2 · Autoregressive Factoring, Embeddings & the Transformer Black Box (`s11..s20`)

> Primary anchor: `[00:10:51–00:26:24]` + `main_notes.pdf` §17.2 (pp. 203–205, Fig. 17.1, Eqs. 17.1–17.3). Contains **Question Scene #1** (`s12_chain_rule_question`); all 10 scenes on `#000000`.

11. **`s11_astronomical_sequence_space`** (`number`)
    - **Visual Stage**: `cinema3d.ts` 3D branching combinatorial tree exploding rapidly across depth `t = 1, 2, 3, ..., T` with fanout `|\mathcal{V}|` at every node. Right side writes single-call `g.tex("|\\mathcal{V}|^T \\approx (248{,}320)^{10{,}000}")` in glowing coral/gold as the exponent climbs from `10^4` toward `10^6`, contrasting against a tiny flat probability table that immediately overflows.
    - **On-Screen English Labels**: `Support Size |V|^T` | `Combinatorial Explosion`

12. **`s12_chain_rule_question`** (`question` · **Question Scene #1 · 180f Golden Arc**)
    - **Visual Stage**: Centered above `y = 700`: left side shows an astronomical coral monolith `|\mathcal{V}|^T` (flat categorical table), right side shows `T` sleek cyan slots of size `|\mathcal{V}|` each, separated by a glowing golden bridge with a `?` glyph in `g.tex`. Bottom center `(960, 843)` stays completely clear; after speech ends, canvas freezes and the `180f / 3.0s` `#FFD43B` golden countdown arc sweeps smoothly around `(960, 843)`.
    - **On-Screen English Labels**: `Flat Table |V|^T` | `T Factors of |V|`

13. **`s13_chain_rule_decomposition`** (`reveal`)
    - **Visual Stage**: The golden bridge snaps into Equation 17.1 written in one single color-coded `g.tex`: `p(x_1, \dots, x_T) = \textcolor{cyan}{p(x_1)} \cdot \textcolor{gold}{p(x_2 \mid x_1)} \cdots \textcolor{green}{p(x_T \mid x_1, \dots, x_{T-1})}`. Beneath each factor blooms a neat `|\mathcal{V}|`-bar categorical mini-histogram, showing support collapsing from `|\mathcal{V}|^T` down to `|\mathcal{V}|` per step with zero approximation.
    - **On-Screen English Labels**: `Chain Rule (Eq. 17.1)` | `Zero Approximation`

14. **`s14_token_embeddings_row_vectors`** (`prose`)
    - **Visual Stage**: Large sleek matrix grid `E \in \mathbb{R}^{|\mathcal{V}| \times d}` (Eq. 17.2) with horizontal illuminated stripes emphasizing row-vector convention `e_i \in \mathbb{R}^{1 \times d}`. On the right, a `cinema3d.ts` 3D Euclidean embedding cloud shows selected row vectors `e_1, e_2, ..., e_{|\mathcal{V}|}` floating as arrows in `\mathbb{R}^d`, pulsing softly to signify trainable parameters.
    - **On-Screen English Labels**: `Embedding Matrix E` | `Row Vectors (1 x d)`

15. **`s15_embedding_lookup_and_bos`** (`prose`)
    - **Visual Stage**: Animated lookup beam: a one-hot row indicator `[0, 0, 0, 0, 1, 0, ...]` slides against `E` and extracts row 5 (`e_{x_t}`) cleanly with zero horizontal cross-talk from other tokens. On the far left of the token rail, a luminous gold marker `x_0 = \bot` drops in with embedding `e_\bot` to anchor the start of sequence (`p(x_1)`).
    - **On-Screen English Labels**: `Row Lookup` | `BOS Token x_0`

16. **`s16_transformer_black_box_interface`** (`prose`)
    - **Visual Stage**: Crisp 3B1B geometric recreation of Figure 17.1 on `#000000`: bottom row shows discrete IDs `x_0, x_1, x_2, ..., x_T` feeding vertically into row-vector bars `e_{x_0}, e_{x_1}, ..., e_{x_T}`, which enter a sleek dark-obsidian geometric monolith labeled `f_\theta` (accent border `P.cyan`). Out of the top emerge aligned logit columns `u_1, u_2, ..., u_{T+1} \in \mathbb{R}^{|\mathcal{V}|}`.
    - **On-Screen English Labels**: `Black-Box Interface` | `Logits u_t`

17. **`s17_causal_indexing_convention`** (`prose`)
    - **Visual Stage**: Building directly on Figure 17.1, a scanning gold spotlight illuminates causal dependency cones inside the monolith: `u_1` connects strictly to `x_0`, `u_2` connects strictly to `(x_0, x_1)`, and `u_t` connects strictly to `(x_0, ..., x_{t-1})`, while red-crossed future arrows from `x_t, ..., x_T` are strictly blocked. Centered top `g.tex`: `u_t = f_\theta(x_0, x_1, \dots, x_{t-1})`.
    - **On-Screen English Labels**: `Causal Dependence` | `No Future Peek`

18. **`s18_logits_to_softmax_simplex`** (`prose`)
    - **Visual Stage**: Left side shows a tall real-valued logit bar chart `u_t \in \mathbb{R}^{|\mathcal{V}|}` with both positive cyan bars and negative coral bars. A smooth `g.zoomRibbon` channels `u_t` through `softmax` onto a `cinema3d.ts` glowing 3D probability simplex triangle (representing `\Delta^{|\mathcal{V}|-1}`), where every entry becomes positive and sums cleanly to `1`. Top `g.tex` displays Equation 17.3.
    - **On-Screen English Labels**: `Raw Logits` | `Probability Simplex`

19. **`s19_reading_entry_probabilities`** (`prose`)
    - **Visual Stage**: Close-up of the Equation 17.3 column vector `softmax(f_\theta(x_0, ..., x_{t-1}))`: coordinate `1` highlights with a cyan beam to `p_\theta(x_t = 1 \mid x_1, \dots, x_{t-1})`, coordinate `2` highlights in gold to `p_\theta(x_t = 2 \mid x_1, \dots, x_{t-1})`, and coordinate `|\mathcal{V}|` highlights in green, showing all vocabulary probabilities read off from one vector.
    - **On-Screen English Labels**: `Coordinate 1..|V|` | `Full Vocabulary Scores`

20. **`s20_two_faces_likelihood_vs_generation`** (`prose`)
    - **Visual Stage**: Symmetrical split geometric stage around the central `p_\theta` core: left branch (`Training / Likelihood`) receives a complete observed token ribbon `(x_1, ..., x_T)` and outputs a single scalar likelihood gauge; right branch (`Inference / Generation`) loops a single output arrow back into the input port one step at a time.
    - **On-Screen English Labels**: `Training: Likelihood` | `Inference: Sampling`

---

## Act 3 · Autoregressive Decoding, Temperature & Next-Token Training Loss (`s21..s30`)

> Primary anchor: `[00:26:24–00:39:27]` + `main_notes.pdf` §17.2 (pp. 205–207, Fig. 17.2, Eqs. 17.4–17.13). Contains **Question Scene #2** (`s24_temperature_sharpness_question`) and **Cotton-Paper Plate #2** (`s29_pretraining_loss_plate`).

21. **`s21_autoregressive_feedback_loop`** (`prose`)
    - **Visual Stage**: Animated Figure 17.2 loop on `#000000`: `x_0` enters `f_\theta`, a sampling dart lands on `x_1` from the softmax bar chart, and a glowing cyan `g.bezier` feedback arc carries `x_1` back around to append next to `x_0`; the loop cycles smoothly to produce `x_2`, then `x_3`, with single-call `g.tex("x_{t+1} \\sim \\mathrm{softmax}(f_\\theta(x_0, \\dots, x_t))")`.
    - **On-Screen English Labels**: `Autoregressive Loop` | `Sample & Feed Back`

22. **`s22_prompt_conditioned_completion`** (`prose`)
    - **Visual Stage**: The left half of the token rail locks in golden prompt tiles `x_1, ..., x_k` (labeled `Prompt Prefix`). The autoregressive feedback arc starts cleanly at position `k + 1`, streaming newly sampled cyan completion tiles `x_{k+1}, x_{k+2}, ..., x_T` rightward without altering any prefix tile.
    - **On-Screen English Labels**: `Prompt Prefix` | `Conditional Completion`

23. **`s23_temperature_scaling_formula`** (`prose`)
    - **Visual Stage**: Centered `g.tex("x_{t+1} \\sim \\mathrm{softmax}\\!\\left(f_\\theta(x_0, \\dots, x_t) / \\tau\\right)")` with a glowing gold slider dial for `\tau > 0`. Beneath, three ordered logit bars stretch uniformly upward as `\tau` shrinks and compress as `\tau` grows, while rank badges `#1 > #2 > #3` stay visibly locked in place.
    - **On-Screen English Labels**: `Temperature tau` | `Rank Preserved`

24. **`s24_temperature_sharpness_question`** (`question` · **Question Scene #2 · 180f Golden Arc**)
    - **Visual Stage**: Side-by-side logit bars above `y = 700`: left displays `(2, 1, -1)` at `\tau = 1`, right displays `(200, 100, -100)` at `\tau = 0.01`, both keeping identical order `#1 > #2 > #3`, pointing into a veiled golden `softmax` portal. Clear space around `(960, 843)` for the `180f / 3.0s` golden countdown arc after speech concludes.
    - **On-Screen English Labels**: `(2, 1, -1)` | `(200, 100, -100)`

25. **`s25_temperature_worked_example`** (`number`)
    - **Visual Stage**: The softmax portal opens into exact live numbers! Left column (`\tau = 1`) computes `e^2, e^1, e^{-1}` and yields crisp cyan probability bars `0.705`, `0.260`, `0.035`. Right column (`\tau = 0.01`) displays `e^{200}` towering over `e^{100}` by factor `e^{100}` via a logarithmic zoom ribbon, snapping the resulting probability bars cleanly to `1.000`, `0.000`, `0.000`.
    - **On-Screen English Labels**: `tau = 1` | `tau = 0.01 -> (1, 0, 0)`

26. **`s26_topk_and_topp_nucleus`** (`number`)
    - **Visual Stage**: Top spectrum bar sweeps `\tau \to 0` (`Greedy`), `\tau = 1` (`Model`), `\tau > 1` (`Diverse`). Below, a sorted long-tail vocabulary distribution across `248,320` tokens demonstrates two crisp vertical truncation curtains: cyan curtain at rank `k` (`Top-k`) and gold cumulative-mass curtain reaching `p = 0.9` (`Top-p / Nucleus`), graying out the noisy tail and smoothly renormalizing the surviving bars upward.
    - **On-Screen English Labels**: `Top-k Cutoff` | `Top-p Nucleus (p = 0.9)`

27. **`s27_mle_negative_log_likelihood`** (`prose`)
    - **Visual Stage**: `cinema3d.ts` 3D negative log-likelihood landscape over parameter space `\theta`: a glowing optimization trajectory descends smoothly down the valley while top-center writes single-call `g.tex("\\mathcal{L}(\\theta) = -\\frac{1}{T} \\log p_\\theta(x_1, \\dots, x_T)")`, showing maximizing sequence probability equals minimizing normalized negative log-likelihood.
    - **On-Screen English Labels**: `Maximum Likelihood` | `Negative Log-Likelihood`

28. **`s28_product_to_crossentropy_sum`** (`prose`)
    - **Visual Stage**: Step-by-step algebraic morph (phase-exclusive `g.tex` transitions) turning `-\frac{1}{T}\log\prod_{t=1}^T p_\theta(x_t \mid x_{<t})` into `\frac{1}{T}\sum_{t=1}^T -\log\!\left(\mathrm{softmax}(f_\theta(x_0, \dots, x_{t-1}))_{x_t}\right)` (Eqs. 17.12–17.13). Below, all `T` token positions `t = 1, 2, ..., T` simultaneously light up their observed target coordinate `x_t` inside each vertical softmax bar, visually proving every position contributes to the loss.
    - **On-Screen English Labels**: `All T Positions` | `Cross-Entropy Loss`

29. **`s29_pretraining_loss_plate`** (`reveal` · **Cotton-Paper Plate #2**)
    - **Visual Stage**: Smooth fade onto archival 300gsm warm cotton paper (`g.paper([140, 90, 1640, 760])`, `PAPER_INK` inks, booktabs dividers, delicate gold/cyan watercolor accents, **0 CJK**). Three stacked derivation bands with single-call `g.tex`:
      1. Chain rule & softmax (Eqs. 17.1, 17.3): `p_\theta(x_t \mid x_{<t}) = \mathrm{softmax}(f_\theta(x_0, \dots, x_{t-1}))`
      2. Decoding (Eq. 17.8): `x_{t+1} \sim \mathrm{softmax}(f_\theta(x_0, \dots, x_t) / \tau)` (`Top-k`, `Top-p`)
      3. Pretraining MLE (Eqs. 17.12–17.13): `\mathrm{loss}(x_{1:T}; \theta) = \frac{1}{T}\sum_{t=1}^T \ell_{\mathrm{ce}}(f_\theta(x_0, \dots, x_{t-1}), x_t)` (`SGD / AdamW`).
      Bottom-right archival source (`18px`, `y <= 845`): `Ma & Ng, CS229 Notes (Spring 2026), §17.2, pp. 204–207`.
    - **On-Screen English Labels**: `Autoregressive Objective` | `AdamW Pretraining`

30. **`s30_opening_the_black_box`** (`prose`)
    - **Visual Stage**: Return cleanly to `#000000`. The obsidian `f_\theta` monolith from Act 2 glides back to center stage, and its front shell smoothly parts vertically like mechanical shutters, revealing glowing multi-layered cyan and gold circuits humming inside — launching directly into the Transformer architecture.
    - **On-Screen English Labels**: `Inside f_theta` | `Transformer Core`

---

## Act 4 · Inside the Transformer: Alternating Attention, MLPs & Single-Head Self-Attention (`s31..s40`)

> Primary anchor: `[00:39:27–00:57:51]` + `main_notes.pdf` §17.3 (pp. 207–209, Eqs. 17.14–17.18). Contains **Question Scene #3** (`s32_why_not_giant_mlp_question`); all 10 scenes on `#000000`.

31. **`s31_alternating_attention_and_mlp`** (`prose`)
    - **Visual Stage**: Vertical architectural stack of alternating layers rising from `(e_{x_0}, ..., e_{x_T})` to `(u_1, ..., u_{T+1})`. Inside each cyan `Attention` layer, criss-crossing arcs mix information across all columns; inside each gold `MLP` layer, strictly vertical isolated pillars process each position independently with shared weights (`GELU / SwiGLU`). Subtle backward gradient pulse animates top-to-bottom for auto-differentiation.
    - **On-Screen English Labels**: `Attention: Mix Positions` | `MLP: Independent`

32. **`s32_why_not_giant_mlp_question`** (`question` · **Question Scene #3 · 180f Golden Arc**)
    - **Visual Stage**: Two contrasting naive proposals displayed above `y = 700`: left shows all `T` token vectors concatenated into one massive horizontal strip feeding a giant coral matrix (`T d x T d`) whose size visibly fractures as `T` changes from `1,000` to `1,001`; right shows all `T` vectors collapsing into one rigid gray average block. Clear space at `(960, 843)` for the `180f / 3.0s` golden countdown arc.
    - **On-Screen English Labels**: `Giant Concat MLP` | `Simple Average`

33. **`s33_inductive_bias_and_fixed_params`** (`reveal`)
    - **Visual Stage**: Clean 2D architectural spectrum (`Parameter Efficiency` vs `Global Flexibility`): Giant Concat MLP sits in the red overflow corner (`T`-dependent weights), Plain Average sits in the rigid zero-parameter corner, Local CNN sits in a bounded sliding window, and glowing cyan Self-Attention claims the upper-right star: fixed `O(d^2)` weights independent of `T` plus unrestricted global routing.
    - **On-Screen English Labels**: `T-Independent Weights` | `Global Routing`

34. **`s34_single_head_type_signature`** (`prose`)
    - **Visual Stage**: Crisp tensor-shape choreography for `att1h`: left input matrix `H^{\mathrm{in}} \in \mathbb{R}^{T \times d}` (colored horizontal rows `h_1^{\mathrm{in}}, ..., h_T^{\mathrm{in}}`), center three vertical projection blocks `W^Q, W^K, W^V \in \mathbb{R}^{d \times d_h}` in cyan, gold, and green, and right output matrix `H^{\mathrm{out}} \in \mathbb{R}^{T \times d_h}`. Single-call `g.tex` states the mapping cleanly.
    - **On-Screen English Labels**: `Single-Head att1h` | `Shapes T x d -> T x d_h`

35. **`s35_qkv_linear_projections`** (`prose`)
    - **Visual Stage**: One highlighted input row vector `h_t^{\mathrm{in}} \in \mathbb{R}^{1 \times d}` glides forward and splits along three luminous `g.bezier` beams, multiplying on the right by `W^Q`, `W^K`, and `W^V` to produce row vectors `q_t` (cyan), `k_t` (gold), and `v_t` (green) in `\mathbb{R}^{1 \times d_h}`. Top `g.tex` writes Equations 17.14–17.16 cleanly.
    - **On-Screen English Labels**: `Right Multiplication` | `Queries · Keys · Values`

36. **`s36_qkv_information_retrieval_intuition`** (`prose`)
    - **Visual Stage**: Geometric vector-space radar in `cinema3d.ts`: token `t` emits a cyan search vector `q_t` (`Looking For`) scanning across gold beacon vectors `k_1, ..., k_T` (`Advertising`); when `q_t` aligns closely in angle with `k_j`, a bright green payload packet `v_j` (`Payload`) streams along a curved ribbon directly into token `t`.
    - **On-Screen English Labels**: `Query: Seeks` | `Key: Advertises` | `Value: Payload`

37. **`s37_dot_product_similarity_scores`** (`prose`)
    - **Visual Stage**: Single query row `q_t` hovers above transposed key columns `k_1^T, k_2^T, ..., k_T^T`. Animated inner-product pulses pair `q_t` with each column `k_j^T`, condensing each `1 x d_h` by `d_h x 1` product into a glowing real scalar bar `q_t k_j^T \in \mathbb{R}` forming a length-`T` score vector.
    - **On-Screen English Labels**: `Inner Products` | `T Raw Scores`

38. **`s38_sqrt_dh_scaling_variance`** (`number`)
    - **Visual Stage**: Dual Gaussian bell curves + sigmoid/softmax saturation plot. Unscaled dot product `q \cdot k` (`\mathrm{Var} = d_h`) spreads wide into coral saturation wings where the softmax derivative curve is nearly flat (`\approx 0`). Dividing by `c = \sqrt{d_h}` smoothly contracts the bell back to crisp cyan unit variance (`\mathrm{Var} = 1`) right inside the high-gradient active zone. Top `g.tex`: `\mathrm{Var}(q \cdot k) = d_h \;\Rightarrow\; c = \sqrt{d_h}`.
    - **On-Screen English Labels**: `Variance = d_h` | `Scale by 1 / sqrt(d_h)`

39. **`s39_softmax_weights_and_value_mixing`** (`prose`)
    - **Visual Stage**: Left rail converts scaled scores `(q_t k_1^T / c, ..., q_t k_T^T / c)` via softmax into normalized probability bars `(p_{t,1}, ..., p_{t,T})` summing to `1` (Eq. 17.17). Right side scales green value vectors `v_1, ..., v_T` by their respective weights `p_{t,j}` (with a dominant `p_{t,2}` visually enlarging `v_2`) and adds them tip-to-tail into `h_t^{\mathrm{out}} = \sum_{j=1}^T p_{t,j} v_j` (Eq. 17.18).
    - **On-Screen English Labels**: `Attention Weights p_{t,j}` | `Convex Value Sum`

40. **`s40_end_to_end_learned_routing`** (`prose`)
    - **Visual Stage**: A small 5-token attention graph starts with flat zero-initialized weights (uniform dim gray web, high coral loss bar on the right). As backpropagation waves flow from the cross-entropy loss back into `W^Q, W^K, W^V`, sparse sharp cyan/gold semantic arcs crystallize automatically while loss plunges. Bottom note displays subtle sine/rotary wave icon indicating positional encoding breaks permutation equivariance.
    - **On-Screen English Labels**: `Learned via Backprop` | `Positional Signal`

---

## Act 5 · Matrix Form, Causal Masking, Multi-Head Attention & KV Caching (`s41..s50`)

> Primary anchor: `[00:57:51–01:12:20]` + `main_notes.pdf` §17.3 (pp. 209–212, Eqs. 17.19–17.27). Contains **Question Scene #4** (`s43_future_leakage_question`); all 10 scenes on `#000000`.

41. **`s41_stacking_qkv_matrices`** (`prose`)
    - **Visual Stage**: Individual floating row vectors `q_1..q_T`, `k_1..k_T`, `v_1..v_T` smoothly magnetize vertically into three crisp rectangular `T \times d_h` matrix blocks `Q`, `K`, and `V`. Above, Equation 17.19 writes cleanly in one `g.tex`: `Q = H^{\mathrm{in}} W^Q,\quad K = H^{\mathrm{in}} W^K,\quad V = H^{\mathrm{in}} W^V`.
    - **On-Screen English Labels**: `Stacked T x d_h` | `Matrix Projections`

42. **`s42_matrix_attention_gpu_parallelism`** (`prose`)
    - **Visual Stage**: Iconic matrix multiplication choreography for Equation 17.20: `Q` (`T \times d_h`, cyan) multiplies `K^T` (`d_h \times T`, gold) to light up the entire `T \times T` similarity grid simultaneously; row-wise softmax sweeps across every row in parallel; multiplying by `V` (`T \times d_h`, green) emits `H^{\mathrm{out}}` in one synchronized GPU wave. Centered `g.tex`: `H^{\mathrm{out}} = \mathrm{softmax}_{\mathrm{row}}(Q K^\top / c)\, V`.
    - **On-Screen English Labels**: `Parallel Matrix Form` | `Row-Wise Softmax`

43. **`s43_future_leakage_question`** (`question` · **Question Scene #4 · 180f Golden Arc**)
    - **Visual Stage**: Centered above `y = 700`: the `T \times T` matrix `Q K^\top / c` illuminates row `t`; its lower-left entries glow green (`j <= t`, valid past), while its upper-right entries (`j > t`) flash coral warning pulses leaking backward from future token `v_T` into position `t`. Clear space at `(960, 843)` for the `180f / 3.0s` golden countdown arc after speech finishes.
    - **On-Screen English Labels**: `Valid Past (j <= t)` | `Future Leakage (j > t)`

44. **`s44_causal_mask_minus_infinity`** (`reveal`)
    - **Visual Stage**: A crisp `T \times T` causal mask matrix `M` slides directly onto `Q K^\top / c`: lower triangle + diagonal cells hold `0` (transparent), strict upper triangle holds `-\infty` (deep obsidian/coral). As row-wise softmax sweeps across, every `e^{-\infty}` cell snaps cleanly to exact `0.00` (vanishing to dark grid) while remaining lower-triangle cells glow brightly and renormalize to sum to `1`. Top `g.tex` writes Equation 17.21.
    - **On-Screen English Labels**: `Causal Mask M` | `exp(-inf) = 0`

45. **`s45_parallel_train_causal_valid`** (`prose`)
    - **Visual Stage**: The lower-triangular probability matrix multiplies `V`, with live row highlight sweeping `t = 1 -> 2 -> 3 -> ... -> T` showing `h_t^{\mathrm{out}} = \sum_{j=1}^t p_{t,j} v_j` (Eq. 17.24) never touching a single future row. All `T` output positions simultaneously feed `T` parallel cross-entropy loss probes on the right, with a subtle mini-inset illustrating a padding/block mask variant.
    - **On-Screen English Labels**: `Parallel Training` | `Zero Future Leakage`

46. **`s46_multi_head_parallel_copies`** (`prose`)
    - **Visual Stage**: `cinema3d.ts` 3D stacked multi-head prism: one input tensor `H^{\mathrm{in}}` fans out in parallel into `n_h` distinct translucent colored attention planes (`Head 1` cyan, `Head 2` gold, `Head 3` purple, ..., `Head n_h` green), each carrying its own distinct `(W_j^Q, W_j^K, W_j^V)` weight badge and lower-triangular causal mask. Bottom `g.tex`: `n_h \cdot d_h = d`.
    - **On-Screen English Labels**: `n_h Parallel Heads` | `Distinct W^Q, W^K, W^V`

47. **`s47_head_concat_and_wo_projection`** (`prose`)
    - **Visual Stage**: At position `t`, the `n_h` narrow head output strips (`1 \times d_h` each, color-coded) glide side by side and fuse horizontally into one wide vector `z_t \in \mathbb{R}^{1 \times (n_h d_h)}`. A sleek projection matrix `W^O \in \mathbb{R}^{(n_h d_h) \times d}` rotates and blends all color bands into one unified `d`-dimensional vector `z_t W^O`. Top `g.tex` displays Equation 17.25.
    - **On-Screen English Labels**: `Concatenate z_t` | `Output Projection W^O`

48. **`s48_multi_head_specialization`** (`number`)
    - **Visual Stage**: One clean English sentence sits horizontally across the bottom; three translucent parallel arc layers rise above it in distinct colors — cyan arcs (`Head 1: Entity Tracking`), gold arcs (`Head 2: Sentiment`), purple arcs (`Head 3: Syntax`) — all firing simultaneously (emphasizing parallel execution, never sequential). Right corner displays a clean scale tick `~100 Heads` at `100B Params`.
    - **On-Screen English Labels**: `Entity · Sentiment · Syntax` | `Parallel Execution`

49. **`s49_shared_prefixes_in_decoding`** (`prose`)
    - **Visual Stage**: Two stacked decoding timelines compare step `j` (`x_0..x_j`) and step `k` (`x_0..x_k`). The shared prefix keys `k_1..k_j` and values `v_1..v_j` lock in solid green (`Immutable under Causal Mask`), visually highlighting the huge redundant gray zone wasted if recomputed from scratch at every newly generated token.
    - **On-Screen English Labels**: `Shared Prefix` | `Immutable Past K, V`

50. **`s50_kv_cache_mechanism`** (`prose`)
    - **Visual Stage**: Live KV-cache animation for Equations 17.26–17.27: two glowing vertical GPU memory banks store `K_{1:t-1}` (gold) and `V_{1:t-1}` (green). When single new token `x_t` enters, only one single query row `q_t` (cyan) and one new row `(k_t, v_t)` compute; `(k_t, v_t)` clicks onto the bottom of `K_{1:t}` and `V_{1:t}`, and `q_t` sweeps against `K_{1:t}^\top` to emit `h_t^{\mathrm{out}}` in one crisp vector-matrix pass.
    - **On-Screen English Labels**: `KV Cache` | `Append k_t, v_t`

---

## Act 6 · Full Transformer Blocks, Quadratic Cost, FlashAttention & Long-Context Frontier (`s51..s60`)

> Primary anchor: `[01:12:20–01:17:25]` + `main_notes.pdf` §17.3 (pp. 211–214, Fig. 17.3, Eqs. 17.28–17.31) & bridge to §17.4. Contains **Cotton-Paper Plate #3** (`s58_transformer_architecture_plate`).

51. **`s51_residual_and_norm_block`** (`prose`)
    - **Visual Stage**: Geometric upgrade of a Transformer layer: a bare deep stack flickers with decaying/exploding activation bars until two crisp cyan bypass highways (`Residual +`) and smooth gold `RMSNorm` gates lock around both the Multi-Head Attention sublayer and the MLP sublayer, instantly stabilizing signal and gradient amplitudes top to bottom.
    - **On-Screen English Labels**: `Residual Highway` | `RMSNorm`

52. **`s52_prenorm_vs_postnorm`** (`prose`)
    - **Visual Stage**: Faithful 3B1B geometric rendering of Figure 17.3 comparing `PostNorm` (left, Eqs. 17.30–17.31, norm sits on the main trunk after `+`) vs `PreNorm` (right, Eqs. 17.28–17.29, norm sits inside each branch leaving an unobstructed vertical residual highway glowing bright green). Single-call `g.tex` equations pair cleanly beneath each block; `PreNorm + RMSNorm` earns the subtle gold highlight.
    - **On-Screen English Labels**: `PostNorm` | `PreNorm + RMSNorm`

53. **`s53_full_transformer_pipeline`** (`prose`)
    - **Visual Stage**: Panoramic left-to-right architectural elevation on `#000000`: Raw String -> `BPE` -> Embedding `E` -> `L` stacked PreNorm Transformer Blocks (mini glowing lower-triangular attention + SwiGLU MLP + residual bypass) -> Linear LM Head -> Logits `u_t` -> dual exit ports (`Cross-Entropy` / `Sampling`). A luminous pulse travels end to end smoothly.
    - **On-Screen English Labels**: `End-to-End Transformer` | `L PreNorm Blocks`

54. **`s54_quadratic_compute_cost`** (`number`)
    - **Visual Stage**: `cinema3d.ts` 3D scaling surface comparing linear `O(T)` (cool green plane) against quadratic `O(T^2 d_h n_h)` (rising coral parabola) as context length `T` sweeps from `1K` -> `10K` -> `100K` -> `1M`. At `T = 10^6`, a vivid callout marks `T^2 = 10^{12}` operations alongside a subtle context-window compaction gauge shrinking back into the tractable zone.
    - **On-Screen English Labels**: `O(T^2 d_h n_h)` | `T = 1M -> T^2 = 10^12`

55. **`s55_quadratic_memory_wall`** (`prose`)
    - **Visual Stage**: A glowing GPU HBM memory capacity bar sits on the right while the explicit `T \times T` score matrix `Q K^\top` expands rapidly quadratically on the left. As `T` climbs, the `O(T^2)` intermediate tile grid breaches the horizontal coral `GPU Memory Ceiling` line long before compute finishes.
    - **On-Screen English Labels**: `T x T Score Matrix` | `O(T^2) Memory Wall`

56. **`s56_flashattention_streaming`** (`reveal`)
    - **Visual Stage**: Signature 3B1B visual reveal of FlashAttention (Dao et al. 2022): instead of allocating the huge coral `T \times T` grid, small glowing cyan/gold blocks of `Q`, `K`, and `V` stream sequentially onto a bright compact on-chip SRAM square, fuse dot products + running softmax + value multiplication tile by tile, and discard each tile immediately. On the right, GPU memory drops dramatically from `O(T^2)` down to flat linear `O(T)` while an equality badge confirms `Exact Same Output`.
    - **On-Screen English Labels**: `FlashAttention Tiling` | `O(T^2) -> O(T) Memory`

57. **`s57_decoding_kv_memory_and_gpu_util`** (`prose`)
    - **Visual Stage**: Two-panel systems comparison: top strip (`Prefill / Training`) fills a wide parallel GPU matrix array (`High Utilization`), while bottom strip (`Autoregressive Decoding`) steps one token at a time with thin sequential pulses (`Low GPU Parallelism`) as a steadily growing `O(T d_h)` per-head KV-cache bar creeps rightward toward GPU VRAM capacity (with a slow dotted offload bridge to `CPU RAM`).
    - **On-Screen English Labels**: `Sequential Decoding` | `KV Cache O(T d_h)`

58. **`s58_transformer_architecture_plate`** (`reveal` · **Cotton-Paper Plate #3**)
    - **Visual Stage**: Smooth fade onto archival 300gsm warm cotton paper (`g.paper([140, 90, 1640, 760])`, `PAPER_INK` inks, booktabs rules, subtle ink/watercolor highlights, **0 CJK**). Three clean architectural sections with single-call `g.tex`:
      1. Causal Multi-Head Attention (Eqs. 17.21, 17.25): `H^{\mathrm{out}} = \mathrm{softmax}_{\mathrm{row}}(Q K^\top / \sqrt{d_h} + M)\, V`, `\mathrm{att} = (z_1 W^O, \dots, z_T W^O)`
      2. PreNorm Residual Block (Eqs. 17.28–17.29): `r_t = h_t^\ell + [\mathrm{att}(\mathrm{RMSNorm}(h^\ell))]_t`, `h_t^{\ell+1} = r_t + \mathrm{MLP}(\mathrm{RMSNorm}(r_t))`
      3. Systems Complexity Ledger (booktabs table): Compute `O(T^2 d_h n_h)` | FlashAttention Memory `O(T)` | Decoding KV Cache `O(T d_h)` per head.
      Bottom-right archival source (`18px`, `y <= 845`): `Ma & Ng, CS229 Notes (Spring 2026), §17.3, pp. 210–213`.
    - **On-Screen English Labels**: `Transformer Blueprint` | `Complexity Ledger`

59. **`s59_efficiency_vs_expressivity_tradeoff`** (`prose`)
    - **Visual Stage**: Clean Pareto frontier curve (`Long-Context Efficiency` horizontal vs `Architectural Expressivity` vertical): FlashAttention jumps straight right horizontally at zero expressivity loss (`Same Math`), whereas structural approximations (fewer KV heads, local windows) trace a smooth curve trading modest expressivity for major speed and memory savings.
    - **On-Screen English Labels**: `Same Math: FlashAttention` | `Architecture Tradeoff`

60. **`s60_bridge_to_systems_and_variants`** (`prose`)
    - **Visual Stage**: The complete Lecture 15 foundation (`Tokenization` -> `Autoregressive Loss` -> `Causal Multi-Head Transformer`) settles calmly along the lower-left as glowing stars, projecting two serene forward arcs toward the upcoming lectures: top arc to `Systems ML on GPUs` (Simran) and right arc to `§17.4 Attention Variants` (`MQA`, `GQA`, `Sliding Window`, `QK-Norm`, `MoE`), fading quietly into velvet black.
    - **On-Screen English Labels**: `Systems ML` | `MQA · GQA · QK-Norm · MoE`
