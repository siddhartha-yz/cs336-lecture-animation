# Primary Sources & Fact Verification · CS229 L15 (Large Language Models I)

## Primary Lecture Recording & Official Course Notes

- **Primary Lecture Recording**: Tengyu Ma, [Stanford CS229: Machine Learning · Spring 2026 · Lecture 14: Large Language Models I](https://www.youtube.com/watch?v=pwQ0l4hFCVI), total duration `01:17:25` (`4,645s`). Local official manual human CC transcript: `local/transcripts/cs229-spring2026/cs229-l14-spr26.en.txt` (2,514 lines, `[00:00:05]`–`[01:17:25]`).
- **Official Course Notes**: Tengyu Ma & Andrew Ng, [Stanford CS229 Lecture Notes (`main_notes.pdf`, Spring 2026)](https://cs229.stanford.edu/main_notes.pdf) (local archive `local/sources/cs229/main_notes.pdf`, 278 PDF pages; plain text `local/sources/cs229/main_notes.txt`, 15,901 lines). Page offset: `PDF page = printed page + 1`. This lecture directly anchors to **Chapter 17: Large language models**:
  - **Chapter 17 Intro & §17.1 Tokenization**: printed pp. 202–203 / PDF pp. 203–204 (`x = (x_1, ..., x_T)`, `x_t \in V`, `"A dog runs."`, `"unhappiness"` -> `un`, `h`, `appiness`, `"glioblastoma"` -> `glio+blast+oma`, `"LLMification"` -> `LL+M+ification`, BPE, `|V| ~ 10^5`, `Qwen3.5: 248,320 tokens`);
  - **§17.2 Autoregressive models and next-token prediction loss**: printed pp. 203–207 / PDF pp. 204–208 (support `|V|^T`, Eq. 17.1 chain rule, Eq. 17.2 row-vector embedding matrix `E \in R^{|V| x d}`, Figure 17.1 input-output interface & Footnote 1 on boundary tokens/positional encodings, Eq. 17.3 softmax over logits, Figure 17.2 & Eqs. 17.4–17.7 autoregressive generation, Eqs. 17.8–17.11 temperature `\tau`, top-k & top-p/nucleus sampling `p = 0.9, \tau \in [0.7, 1.0]`, Eqs. 17.12–17.13 length-normalized negative log-likelihood / cross-entropy loss, AdamW);
  - **§17.3 Transformer architecture**: printed pp. 207–213 / PDF pp. 208–214 (alternating multi-head self-attention & GELU/SwiGLU MLPs, Footnote 2 on permutation equivariance & positional embeddings, Eqs. 17.14–17.16 single-head `att1h` QKV projections, Eq. 17.17 scaled dot-product attention with `c = \sqrt{d_h}` variance derivation, Eq. 17.18 value convex combination, Eqs. 17.19–17.20 compact matrix form `softmax_row(Q K^T / c) V`, Eqs. 17.21–17.24 causal mask `M` with `0` / `-\infty`, Figure 17.3 Transformer & PreNorm/PostNorm blocks, Eq. 17.25 multi-head concatenation & `W^O`, Eqs. 17.26–17.27 KV cache `K_{1:t}, V_{1:t}`, Eqs. 17.28–17.31 PreNorm vs PostNorm with RMSNorm, compute `O(T^2 d_h n_h)` vs `O(T n_h d_h d)`, FlashAttention `O(T)` memory, decoding KV cache `O(T d_h)` per head);
  - **Forward Bridge to §17.4 Variants of Attention**: printed pp. 214–215 / PDF pp. 215–216 (MQA, GQA, Sliding-Window Attention, QK-Norm, and §17.5 Mixture-of-Experts).
- **Scene-by-Scene Mapping**: All 60 scenes map 1-to-1 across [transcript.md](transcript.md), [storyboard.md](storyboard.md), and [narration.json](narration.json).

## Academic Literature Cited in Chapter 17 & Lecture

- **Byte-Pair Encoding & Subword Tokenization**:
  - Rico Sennrich, Barry Haddow & Alexandra Birch (2016), *Neural Machine Translation of Rare Words with Subword Units*, ACL 2016 (`main_notes.pdf` p. 202).
  - Taku Kudo & John Richardson (2018), *SentencePiece: A simple and language independent subword tokenizer and detokenizer for Neural Text Processing*, EMNLP 2018 (`main_notes.pdf` pp. 202–203).
- **Transformer, Masked LMs & Optimization**:
  - Ashish Vaswani et al. (2017), *Attention Is All You Need*, NeurIPS 2017 (`main_notes.pdf` pp. 204, 208; `c = \sqrt{d_h}` scaling).
  - Jacob Devlin et al. (2019), *BERT: Pre-training of Deep Bidirectional Transformers for Language Understanding*, NAACL 2019 (`main_notes.pdf` p. 205; contrasted with causal autoregressive Transformers).
  - Tom B. Brown et al. (2020), *Language Models are Few-Shot Learners* (GPT-3, cited in lecture `[00:00:54]` as establishing the modern autoregressive LLM paradigm).
  - Ilya Loshchilov & Frank Hutter (2019), *Decoupled Weight Decay Regularization* (AdamW, `main_notes.pdf` p. 207).
- **Systems Efficiency & Attention Variants**:
  - Tri Dao, Daniel Y. Fu, Stefano Ermon, Atri Rudra & Christopher Ré (2022), *FlashAttention: Fast and Memory-Efficient Exact Attention with IO-Awareness*, NeurIPS 2022 (`main_notes.pdf` p. 213; lecture `[01:16:45]`).
  - Noam Shazeer (2019), *Fast Transformer Decoding: One Write-Head is All You Need* (MQA, `main_notes.pdf` p. 214).
  - Joshua Ainslie et al. (2023), *GQA: Training Generalized Multi-Query Transformer Models from Multi-Head Checkpoints* (`main_notes.pdf` p. 214).
  - Alex Henry et al. (2020), *Query-Key Normalization for Transformers* (QK-Norm, `main_notes.pdf` p. 215).

## Act-by-Act Numerical, Notation & Human-CC Errata Audit

### Act 1 · Tokenization (`s01..s10`; `[00:00:05–00:10:51]` + Notes pp. 202–203)

| Source Location | Verification Item | Verified Primary-Source Fact & CC Errata Correction |
|---|---|---|
| `[00:00:09–00:01:26]` | Course roadmap & GPT-3 | 3–4 LLM lectures + brief RL for reasoning models + Simran's Systems ML guest lecture on GPU Transformer efficiency; GPT-3 launched the autoregressive paradigm. |
| `[00:02:51–00:04:44]` | Subword examples | `"internationalization"` vs `"internationalized"` / `"nation"`; newly coined `"LLMification"` (`LLM` + `ification` in class; `LL+M+ification` in notes p. 203); German compound words. |
| `[00:05:29–00:06:44]` | CC errata: `"black dog"` | Transcript rendered `"blank dog"` / `"blank runs"` as `"black dog"` / `"Black runs"`; verified as leading whitespace merged with `dog` and `runs` in OpenAI Tokenizer (`main_notes.pdf` p. 202: `A dog runs.`). |
| `[00:05:53–00:06:15]` | CC errata: Qwen 3.5 | Transcript wrote `"Q and Qwen 3.5 ... 250 tokens ... 8 bytes"`; verified against `main_notes.pdf` pp. 203–204: **Qwen 3.5** has **`248,320` tokens** (`~10^5` order, fitting inside 18 bits since `2^18 = 262,144`), plus several thousand reserved special-token slots (`[00:17:03]`). |
| `[00:07:21–00:07:58]` | CC errata: `"a blast Oma"` | `"unhappiness"` -> `un`, `h`, `appiness` (notes p. 202); transcript `"a blast Oma"` verified against notes p. 203 as biomedical **`glioblastoma`** (`glio + blast + oma`). |
| `[00:08:29–00:08:52]` | CC errata: `"tax"` | Tokenizer granularity example (`1,000` -> `1,500` tokens for same text; transcript typo `"tax"` corrected to `"text"`). |

### Act 2 · Autoregressive Factoring & Black-Box Interface (`s11..s20`; `[00:10:51–00:26:24]` + Notes pp. 203–205)

| Source Location | Verification Item | Verified Primary-Source Fact |
|---|---|---|
| `[00:11:03–00:12:55]` & p. 203 | Support & Chain Rule | Support `V^T` has size `|V|^T` (`|V| = 248,320`, `T = 10K` to `1M`); Eq. 17.1 factors joint probability into `T` conditional distributions of size `|V|` each. |
| `[00:14:30–00:17:19]` & p. 204 | Row-vector embeddings & BOS | `e_i \in R^{1 x d}`, `E \in R^{|V| x d}` (Eq. 17.2) deliberately kept as row vectors to match Python/PyTorch code; `e_{x_t}` depends strictly on `x_t` alone (`[00:25:14]`); `x_0 = \bot` (`e_\bot`) prepended for `p(x_1)` (Footnote 1 notes end-of-text document packing alternative). |
| `[00:17:40–00:24:55]` & pp. 204–205 | Interface & CC errata | Figure 17.1 maps `(e_{x_0}, ..., e_{x_T})` -> `(u_1, ..., u_{T+1})`, `u_t = f_\theta(x_0, ..., x_{t-1}) \in R^{|V|}`; Eq. 17.3 `p_\theta(x_t = i \mid x_{<t}) = \mathrm{softmax}(u_t)_i`; transcript `"mass attention"` at `[00:24:21]` corrected to `"masked attention"`. |

### Act 3 · Decoding, Temperature & Pretraining Loss (`s21..s30`; `[00:26:24–00:39:27]` + Notes pp. 205–207)

| Source Location | Verification Item | Verified Primary-Source Fact |
|---|---|---|
| `[00:26:28–00:29:02]` & pp. 205–206 | Generation & prompts | Figure 17.2 & Eqs. 17.4–17.7 sequential feedback loop; prompt prefix `x_1..x_k` starts generation at `x_{k+1}`. |
| `[00:29:11–00:35:15]` & pp. 205–206 | Temperature worked example | Eqs. 17.8–17.11 `softmax(f_\theta / \tau)`; whiteboard vector `(2, 1, -1)` gives exact softmax `(e^2, e^1, e^{-1}) / (e^2 + e^1 + e^{-1}) \approx (0.705, 0.260, 0.035)`; dividing by `\tau = 0.01` gives `(200, 100, -100)` whose softmax collapses to `\approx (1, 0, 0)` since `e^{200} / e^{100} = e^{100}`. |
| `[00:35:18–00:36:02]` & p. 206 | Top-k & Top-p | Inference-time heuristics (no change to training loss); notes p. 206 cite common choice `p = 0.9` with `\tau \in [0.7, 1.0]`. |
| `[00:36:20–00:38:54]` & pp. 206–207 | MLE & Cross-Entropy | Eqs. 17.12–17.13 `-(1/T) \log p_\theta(x_{1:T}) = (1/T) \sum_{t=1}^T -\log(\mathrm{softmax}(f_\theta(x_0, ..., x_{t-1}))_{x_t})`; sums over ALL `t = 1..T` (`[00:38:38]`), optimized with SGD or AdamW. |

### Act 4 · Alternating Layers & Single-Head Self-Attention (`s31..s40`; `[00:39:27–00:57:51]` + Notes pp. 207–209)

| Source Location | Verification Item | Verified Primary-Source Fact |
|---|---|---|
| `[00:39:27–00:42:52]` & p. 207 | Transformer skeleton | Alternating self-attention (cross-position fusion) and per-position weight-shared MLPs (GELU / SwiGLU), trained end-to-end by auto-differentiation. |
| `[00:53:15–00:57:51]` | Why not giant MLP / CNN | Concatenating `T` tokens needs `T`-dependent million-by-million weights; fixed averaging has zero flexibility; CNNs have local receptive fields; self-attention keeps parameter count independent of `T`. |
| `[00:43:14–00:53:09]` & pp. 208–209 | `att1h` & `c = \sqrt{d_h}` | `H^{in} \in R^{T x d}`, `W^Q, W^K, W^V \in R^{d x d_h}`, Eqs. 17.14–17.18; `Var(q \cdot k) = d_h` under i.i.d. mean-0 var-1 coordinates, so `c = \sqrt{d_h}` prevents softmax saturation; CC typos `"week, Wk"` -> `W^K`, `"tensions"` -> `attention`; Footnote 2 notes permutation equivariance & positional encodings. |

### Act 5 · Matrix Form, Causal Mask, Multi-Head & KV Cache (`s41..s50`; `[00:57:51–01:12:20]` + Notes pp. 209–212)

| Source Location | Verification Item | Verified Primary-Source Fact |
|---|---|---|
| `[00:58:22–01:00:18]` & p. 209 | Matrix form | Eqs. 17.19–17.20 `Q = H^{in} W^Q`, `K = H^{in} W^K`, `V = H^{in} W^V`, `H^{out} = \mathrm{softmax}_{row}(Q K^T / c) V`. |
| `[01:00:18–01:05:33]` & p. 210 | Causal mask | Eqs. 17.21–17.24 `M_{t,j} = 0` (`j <= t`), `M_{t,j} = -\infty` (`j > t`); `e^{-\infty} = 0` ensures `h_t^{out} = \sum_{j=1}^t p_{t,j} v_j` while enabling parallel training across all `T` positions. |
| `[01:05:49–01:12:20]` & pp. 210–211 | Multi-head & CC errata | `n_h` parallel heads with distinct `(W_j^Q, W_j^K, W_j^V)`, `n_h d_h = d`, Eq. 17.25 `att = (z_1 W^O, ..., z_T W^O)`; ~100 heads in ~100B-parameter models; CC typos `"1 hat"` / `"nh hat"` -> `1 head` / `n_h heads`. |
| Notes pp. 211–212 | KV cache | Eqs. 17.26–17.27 running `K_{1:t}, V_{1:t}` cached in GPU memory per head per layer to avoid recomputing shared prefixes during decoding. |

### Act 6 · PreNorm Blocks, Complexity, FlashAttention & Bridge (`s51..s60`; `[01:12:20–01:17:25]` + Notes pp. 211–215)

| Source Location | Verification Item | Verified Primary-Source Fact |
|---|---|---|
| `[01:12:28–01:13:38]` & pp. 211–213 | PreNorm vs PostNorm | Figure 17.3, Eqs. 17.28–17.31; modern LLMs use PreNorm + RMSNorm (CC typo `"RSM norm"` corrected to `RMSNorm`). |
| `[01:13:40–01:17:25]` & pp. 213–215 | Scaling & FlashAttention | Compute `O(T^2 d_h n_h)` dominates `O(T n_h d_h d)` at large `T` (`T = 1M => T^2 = 10^{12}`, motivating context compaction in ChatGPT / Claude Code; CC typos `"Cloud Code"` -> `Claude Code`, `"Open"` -> `OpenAI`); naive memory `O(T^2)` reduced to `O(T)` via FlashAttention (Dao et al. 2022); decoding KV cache `O(T d_h)` per head; bridge to Simran's Systems ML lecture & §17.4 (`MQA`, `GQA`, `Sliding-Window`, `QK-Norm`, `MoE`). |

## Asset & Licensing Statement

The source lecture video, manual captions, and official PDF notes belong to Stanford University and the authors (Tengyu Ma, Andrew Ng). Every visual diagram, 3D surface, matrix choreography, and archival cotton-paper derivation plate in this production is rendered natively in code (True 3B1B v4 Remotion/Skia Canvas 2D + `cinema3d.ts`), embedding zero copyrighted video frames, lecture audio, or raw PDF screenshots. Three 300gsm archival cotton-paper plates appear strictly at `s09_tokenization_formal_plate` (Act 1), `s29_pretraining_loss_plate` (Act 3), and `s58_transformer_architecture_plate` (Act 6), spaced 20 and 29 scenes (~14.5 min and ~21.0 min `>> 5 min`) apart, with proper scholarly attribution and zero on-screen CJK.
