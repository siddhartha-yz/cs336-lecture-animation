# Primary Sources & Fact Verification · CS229 L16 (Large Language Models II)

## Primary Lecture Recording & Official Course Notes

- **Primary Lecture Recording**: Tengyu Ma, [Stanford CS229: Machine Learning · Spring 2026 · Lecture 16: Large Language Models II](https://www.youtube.com/watch?v=hHC-SF3utxg), total duration `01:13:12` (`4,392s`). Local official manual human CC transcript: `local/transcripts/cs229-spring2026/cs229-l16-spr26.en.txt` (**2,405 lines**, `[00:00:06]`–`[01:13:12]`).
- **Official Course Notes**: Tengyu Ma & Andrew Ng, [Stanford CS229 Lecture Notes (`main_notes.pdf`, Spring 2026)](https://cs229.stanford.edu/main_notes.pdf) (local archive `local/sources/cs229/main_notes.pdf`, 278 PDF pages; plain text `local/sources/cs229/main_notes.txt`, 15,901 lines). Page offset: `PDF page = printed page + 1`. This lecture directly anchors to **Chapter 17: Large language models** (plus RMSNorm from **Chapter 7**):
  - **§17.3 Transformer architecture (5-minute recap + KV-cache & scaling)**: printed pp. 208–213 / PDF pp. 209–214 (Eq. 17.17 `c = \sqrt{d_h}` variance derivation, Eq. 17.21 masked attention `\mathrm{softmax}_{\mathrm{row}}(Q K^\top / c + M) V`, Eq. 17.25 multi-head output `W^O`, Eqs. 17.26–17.27 running KV-cache `K_{1:t}, V_{1:t}` and decode output `h_t^{\mathrm{out}}`, compute `\mathcal{O}(T^2 d_h n_h)` vs FlashAttention `\mathcal{O}(T)` training memory and decoding KV-cache `\mathcal{O}(T d_h)` per head);
  - **§17.4 Variants of Attention**: printed pp. 214–215 / PDF pp. 215–216 (MQA [Shazeer, 2019], GQA [Ainslie et al., 2023], Eqs. 17.32–17.34 `g(j) = \lfloor(j-1)/\tau\rfloor + 1` and `H_j^{\mathrm{out}} = \mathrm{softmax}_{\mathrm{row}}(Q_j K_{g(j)}^\top / c + M) V_{g(j)}`, Sliding-Window Attention Eq. 17.35 local causal mask `M_{t,j}`, active KV eviction, Query-Key Normalization / QK-Norm [Henry et al., 2020] using RMSNorm Eq. 7.51 on printed p. 97 / PDF p. 98, adopted in Qwen3 [Yang et al., 2025] and OLMo2 [OLMo Team et al., 2024]);
  - **§17.5 Mixture-of-Experts Layers**: printed pp. 215–216 / PDF pp. 216–217 (experts `E_1, \dots, E_m`, router `r_t = \sigma(h_t W^R) \in \mathbb{R}^m`, top-`k` subset `S_t`, renormalized convex weights `\alpha_{t,s} = r_{t,s} / \sum_{j \in S_t} r_{t,j}`, `\mathrm{MoE}(h_t) = \sum_{s \in S_t} \alpha_{t,s} E_s(h_t)`, DeepSeek-V3 256 routed + top-8 active + 1 shared expert [DeepSeek-AI, 2024]);
  - **§17.6 In-context learning**: printed pp. 216–217 / PDF pp. 217–218 (few-shot concatenation `(x_1, \dots, x_T)`, mystery `~` addition prompt `2 ~ 3 = 5, 6 ~ 7 = 13, 15 ~ 2 = 17`, customer-support `{billing, technical, account}` JSON classification prompt with test `"I cannot reset my password."` -> `{"label": "account"}`, Brown et al. 2020, Min et al. 2022, Wei et al. 2022);
  - **§17.7 Zero-shot learning / prompting**: printed pp. 217–218 / PDF pp. 218–219 (lightweight adaptation with frozen `\theta`, `"Question: Is the speed of light a universal constant? Answer yes or no."`, decoding from `p_\theta(\cdot \mid x_{\mathrm{task}})`);
  - **§17.8 Supervised Finetuning (SFT)**: printed pp. 218–219 / PDF pp. 219–220 (initialized at pretrained `\hat{\theta}`, no new prediction head, Eq. 17.36 conditional NLL over prompt-completion pairs `(x^{(i)}, y^{(i)})`, concatenated `z^{(i)} = (x_1^{(i)}, \dots, x_{L_i}^{(i)}, y_1^{(i)}, \dots, y_{T_i}^{(i)})`, binary loss mask `m_r^{(i)} \in \{0, 1\}` distinct from causal attention mask, Eq. 17.37 minibatch token-averaged loss, Instruction Tuning [Wei et al., 2021; Ouyang et al., 2022]);
  - **Forward Bridge to Ch. 18 & RL**: printed pp. 220–221 / PDF pp. 221–222 (Chain-of-Thought reasoning traces and RLVR previewed in closing Q&A `[01:09:45–01:11:59]`).
- **Scope Accuracy Note**: Neither Tengyu Ma's Spring 2026 Lecture 16 recording nor `main_notes.pdf` §17.4 covers Rotary Position Embeddings (RoPE); in strict accordance with 100% primary-source grounding, this intake faithfully covers the exact §17.4–17.8 topics taught in lecture and notes (Multi-Head/KV-Cache recap, GQA, MQA, Sliding-Window Attention, QK-Norm, MoE, In-Context Learning, Zero-Shot Prompting, and SFT / Instruction Tuning) with zero invented topics.
- **Scene-by-Scene Mapping**: All 60 scenes (`s01..s60`) map 1-to-1 across [transcript.md](transcript.md), [storyboard.md](storyboard.md), and [narration.json](narration.json).

## Academic Literature Cited in Chapter 17 (§17.3–17.8) & Lecture

- **Transformer, Normalization & Attention Variants**:
  - Ashish Vaswani et al. (2017), *Attention Is All You Need*, NeurIPS 2017 (`main_notes.pdf` p. 208; `c = \sqrt{d_h}` scaling).
  - Biao Zhang & Rico Sennrich (2019), *Root Mean Square Layer Normalization*, NeurIPS 2019 (`main_notes.pdf` p. 97 Eq. 7.51; RMSNorm).
  - Noam Shazeer (2019), *Fast Transformer Decoding: One Write-Head is All You Need*, arXiv:1911.02150 (`main_notes.pdf` p. 214; MQA).
  - Alex Henry, Prudhvi Raj Dachapally, Shubham Shantaram Pawar & Yuxuan Chen (2020), *Query-Key Normalization for Transformers*, Findings of EMNLP 2020, pp. 4246–4253 (`main_notes.pdf` p. 215; QK-Norm).
  - Tri Dao, Daniel Y. Fu, Stefano Ermon, Atri Rudra & Christopher Ré (2022), *FlashAttention: Fast and Memory-Efficient Exact Attention with IO-Awareness*, NeurIPS 2022 (`main_notes.pdf` p. 213).
  - Joshua Ainslie, James Lee-Thorp, Michiel de Jong, Yury Zemlyanskiy, Federico Lebron & Sumit Sanghai (2023), *GQA: Training Generalized Multi-Query Transformer Models from Multi-Head Checkpoints*, EMNLP 2023, pp. 4895–4901 (`main_notes.pdf` p. 214; GQA).
  - OLMo Team et al. (2024), *2 OLMo 2 Furious*, arXiv:2501.00656 (`main_notes.pdf` p. 215; QK-Norm adoption).
  - An Yang et al. (2025), *Qwen3 Technical Report*, arXiv:2505.09388 (`main_notes.pdf` p. 215; QK-Norm and GQA adoption).
- **Mixture-of-Experts**:
  - DeepSeek-AI (2024), *DeepSeek-V3 Technical Report*, arXiv:2412.19437 (`main_notes.pdf` p. 215; 256 routed experts, top-8 active, 1 shared expert; dynamic GPU provisioning across time zones cited in lecture `[00:48:37]`).
- **In-Context Learning, Zero-Shot Prompting & Supervised Finetuning / Instruction Tuning**:
  - Tom B. Brown et al. (2020), *Language Models are Few-Shot Learners*, NeurIPS 2020, 33:1877–1901 (`main_notes.pdf` p. 217; GPT-3 few-shot & zero-shot milestone).
  - Jason Wei, Maarten Bosma, Vincent Y. Zhao, Kelvin Guu, Adams Wei Yu, Brian Lester, Nan Du, Andrew M. Dai & Quoc V. Le (2021), *Finetuned Language Models are Zero-Shot Learners*, arXiv 2021 (`main_notes.pdf` p. 219; Instruction Tuning / FLAN).
  - Sewon Min, Xinxi Lyu, Ari Holtzman, Mikel Artetxe, Mike Lewis, Hannaneh Hajishirzi & Luke Zettlemoyer (2022), *Rethinking the Role of Demonstrations: What Makes In-Context Learning Work?*, EMNLP 2022, pp. 11048–11064 (`main_notes.pdf` p. 217).
  - Jason Wei, Xuezhi Wang, Dale Schuurmans, Maarten Bosma, Brian Ichter, Fei Xia, Ed H. Chi, Quoc V. Le & Denny Zhou (2022), *Chain-of-Thought Prompting Elicits Reasoning in Large Language Models*, NeurIPS 2022, 35:24824–24837 (`main_notes.pdf` p. 217 & Ch. 18 p. 221).
  - Long Ouyang et al. (2022), *Training Language Models to Follow Instructions with Human Feedback*, NeurIPS 2022 (`main_notes.pdf` p. 219; InstructGPT).

## Act-by-Act Numerical, Notation & Human-CC Errata Audit

### Act 1 · Attention Recap, KV Cache & Memory-Bound Decoding (`s01..s10`; `[00:00:06–00:07:31]` + Notes pp. 208–213)

| Source Location | Verification Item | Verified Primary-Source Fact & CC Errata Correction |
|---|---|---|
| `[00:00:25]`, `[00:06:45]` | CC errata: `"summarised talk"` / `"[? Samarin ?]"` | Refers to **Simran's** Friday Systems ML guest lecture (cross-verified with `cs229-l15` Lecture 14 `[00:00:35]` previewing Simran's Systems ML lecture on GPU optimization). |
| `[00:01:40–00:04:41]` | CC errata: `"hat"` / `"height"` | Automated/human CC repeatedly rendered **"head"** (attention head) as `"hat"` or `"height"`; verified against `main_notes.pdf` §17.3–17.4. |
| `[00:02:43]` | Causal matrix orientation | Lecture briefly says `"upper triangular"` while explaining `"only have attentions on the left"`; `main_notes.pdf` Eq. 17.21–17.23 explicitly establishes row `t` attending to `j \le t` (lower-triangular nonzero matrix, `M_{t,j} = -\infty` for `j > t`). Narration accurately uses lower-triangular causal masking. |
| `[00:06:20]`, `[00:07:04]` | Batch ceiling & CC errata `"MFA"` | KV cache can limit batch size to `1`, `10`, or `100` sequences; `"MFA"` at `[00:07:04]` verified as **MFU (Model FLOPs Utilization)** paired with arithmetic intensity (`[00:06:41]`). |

### Act 2 · Grouped-Query Attention, MQA & Logit Scaling (`s11..s20`; `[00:07:31–00:25:58]` + Notes pp. 208–209, 214)

| Source Location | Verification Item | Verified Primary-Source Fact & CC Errata Correction |
|---|---|---|
| `[00:07:36]` | CC errata: `"Quinn"` | Verified as **Qwen** open-weight models alongside **DeepSeek** (`main_notes.pdf` p. 215 cites Qwen3 & DeepSeek-V3). |
| `[00:10:18–00:11:54]` | Group ratio `\tau` examples | `n_h = \tau \cdot n_g`; whiteboard example `n_g = 2, n_h = 4 \Rightarrow \tau = 2`; classroom Q&A example `n_h = 100, n_g = 2 \Rightarrow \tau = 50` (every 50 heads share 1 KV group). |
| `[00:13:26–00:15:12]` & p. 214 | Eqs. 17.32–17.34 & CC errata `"tj"` / `"course"` | `g(j) = \lfloor(j-1)/\tau\rfloor + 1 \in \{1,\dots,n_g\}`; `H_j^{\mathrm{out}} = \mathrm{softmax}_{\mathrm{row}}(Q_j K_{g(j)}^\top / c + M) V_{g(j)}`. CC `"tj"` = `K_{g(j)}`, `"course"`/`"cores"` = `"queries"`. |
| `[00:15:18–00:18:10]` & pp. 208–209 | `c = \sqrt{d_h}` derivation | Dot product of two `d_h`-dim independent mean-0 `O(\pm 1)` vectors has variance `d_h` and scale `O(\sqrt{d_h})`; dividing by `c = \sqrt{d_h}` restores `O(1)` logits (heuristic since learned `q, k` can align). |
| `[00:21:21–00:22:35]` & p. 214 | MQA vs GQA spectrum | `n_g = n_h` -> MHA; `1 < n_g < n_h` -> GQA (Ainslie et al. 2023); `n_g = 1` -> MQA (Shazeer 2019). |

### Act 3 · Sliding-Window Attention & QK-Norm (`s21..s30`; `[00:25:58–00:32:44]` + Notes pp. 214–215, 97)

| Source Location | Verification Item | Verified Primary-Source Fact & CC Errata Correction |
|---|---|---|
| `[00:26:44]` | Long-context quadratic cost | `T = 1\text{M}` (`10^6`) -> `T^2 = 10^{12}` pairwise inner products per head. |
| `[00:27:24–00:29:58]` & pp. 214–215 | Sliding Window Eq. 17.35 | `M_{t,j} = 0` for `\max(1, t - w + 1) \le j \le t`, else `-\infty`. Single-layer lookback `w` (`w = 1,000` example at `[00:32:30]`), `L`-layer receptive field `L \times w`, compute `O(T w)` linear in `T`, active KV cache eviction outside window, forgetting beyond `L \times w`. |
| `[00:30:33–00:31:45]` & pp. 215, 97 | QK-Norm & RMSNorm Eq. 7.51 | CC `"RSM"` at `[00:31:16]` corrected to **RMSNorm** (`\mathrm{RMSNorm}(z) = \gamma \cdot z / \sqrt{\frac{1}{m}\sum_{i=1}^m z_i^2}`); replaces `q_t k_j^\top` with `\mathrm{RMSNorm}(q_t)\mathrm{RMSNorm}(k_j)^\top` (Henry et al. 2020; Qwen3, OLMo2). |

### Act 4 · Mixture-of-Experts (`s31..s40`; `[00:32:44–00:51:16]` + Notes pp. 215–216)

| Source Location | Verification Item | Verified Primary-Source Fact & CC Errata Correction |
|---|---|---|
| `[00:33:52–00:33:56]` | Dense MLP scaling | Doubling width `d` -> `4\times` compute (`d \times d`) and `2\times` memory. |
| `[00:35:57–00:37:10]`, `[00:50:24–00:51:06]` | Active vs Total & CC errata `"full dance"` / `"$1 trillion"` | `k = 8` active out of `m = 128` (whiteboard); `30B-A3B` = `30B` total, `3B` active (CC `"seven DB"` = `7B`); `"full dance"` = **full dense**, `"$1 trillion"` = **1 trillion parameters** (`1T` total with `30B` active serves like `30B`). |
| `[00:38:48–00:39:22]` | Routing granularity | Decided per token position `1..T` AND per layer, not once per sequence. |
| `[00:42:18–00:45:57]` & p. 215 | MoE routing equations | `r_t = \sigma(h_t W^R) \in \mathbb{R}^m`, `S_t = \mathrm{TopK}(r_t, k)`, `\alpha_{t,s} = r_{t,s} / \sum_{j \in S_t} r_{t,j}`, `\mathrm{MoE}(h_t) = \sum_{s \in S_t} \alpha_{t,s} E_s(h_t)`. |
| `[00:46:08–00:49:18]` & pp. 215–216 | Shared expert, load balance & CC errata `"cars"` | DeepSeek-V3: `256` routed experts (CC `[00:41:02]` slip `"258"` corrected by speaker to `256` at `[00:41:13]` & notes p. 215), top-`8` active + `1` shared expert; CC `"cars"` = **GPU cards**; load-balancing regularization + dynamic GPU provisioning across US vs China daytime traffic. |

### Act 5 · In-Context Learning & Zero-Shot Prompting (`s41..s50`; `[00:51:16–01:04:18]` + Notes pp. 216–218)

| Source Location | Verification Item | Verified Primary-Source Fact & CC Errata Correction |
|---|---|---|
| `[00:53:19–00:54:54]` & p. 216 | Mystery `~` example | `Q: 2 ~ 3 = ? A: 5`, `Q: 6 ~ 7 = ? A: 13`, `Q: 15 ~ 2 = ? A:` -> `17` (infers `~` = `+`). |
| `[00:55:06–00:57:47]` & p. 217 | Support triage & CC errata `"bidding email"` | CC `"bidding email"` corrected to **billing email**; opaque `{A, B, C}` vs explicit `{billing, technical, account}` JSON prompt (Notes p. 217 exact examples & test `"I cannot reset my password."` -> `{"label": "account"}`). |
| `[00:58:14–00:59:25]` | Frozen weights & medical limit | Zero parameter updates (`\Delta\theta = 0`); biomedical cancer scan classification still requires weight tuning. |
| `[00:59:26–01:04:18]` & pp. 217–218 | Zero-shot & CC errata `"cost description"` | CC `"cost description"` corrected to **task description**; Notes p. 217 example `"Question: Is the speed of light a universal constant? Answer yes or no."`; GPT-3 enterprise shift (insurance company custom models -> single off-the-shelf model + prompts/onboarding docs); emergence & distillation Q&A. |

### Act 6 · Supervised Finetuning (SFT) & Instruction Tuning (`s51..s60`; `[01:04:18–01:13:12]` + Notes pp. 218–219)

| Source Location | Verification Item | Verified Primary-Source Fact & CC Errata Correction |
|---|---|---|
| `[01:05:49–01:07:32]` & p. 218 | SFT Eqs. 17.36–17.37 | Init `\theta \leftarrow \hat{\theta}`, no new head; `x^{(i)}` length `L_i`, `y^{(i)}` length `T_i`; Eq. 17.36 conditional NLL; concatenated `z^{(i)}`, binary loss mask `m_r^{(i)} = 0` on prompts / `1` on answers, Eq. 17.37 minibatch token average; loss mask strictly distinct from causal attention mask. |
| `[01:07:43–01:08:11]` & p. 219 | Instruction tuning | Special case of SFT over diverse natural-language instructions (`summarize`, `classify`, `write a Python function`; Wei et al. 2021, Ouyang et al. 2022). |
| `[01:08:12–01:13:12]` | Closing student Q&As & CC errata `"longer stuff"` | (1) Hand-written CoT in `y` risks micromanagement -> model-generated traces & RL; (2) SFT updates weights offline before chat deployment; (3) classically Phase 2, now sometimes blended earlier; (4) MoE SFT tunes all experts, or uses low-rank/parameter-efficient methods (`"longer stuff"` at `[01:13:03]` -> LoRA) when data is scarce. |

## Asset & Licensing Notice

The Stanford CS229 lecture recording, manual English transcript, and official PDF lecture notes remain copyright of Stanford University and their respective authors (Tengyu Ma, Andrew Ng, et al.). All animations, 3D mathematical stages, geometric diagrams, and derivation plates in this production are procedurally generated in code (True 3B1B v4 Canvas 2D / Skia), embedding zero lecture video footage, zero original audio clips, and zero raw PDF screenshots. The lecture includes **exactly 3** 300gsm archival cotton-paper derivation plates (`g.paper` + `PAPER_INK`)—`s09_kv_cache_wall_plate` (Act 1), `s29_attention_variants_plate` (Act 3, gap 20 scenes ≈ 14.5 min), and `s55_sft_loss_mask_plate` (Act 6, gap 26 scenes ≈ 18.6 min)—all 100% pure English with zero on-screen CJK and properly attributed in the lower-right archival citation line.
