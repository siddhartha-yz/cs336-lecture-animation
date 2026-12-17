# Primary Sources & Fact Verification · CS229 L14 (Representation Learning: Contrastive Learning, Semantic Retrieval & RAG)

## Primary Lecture Recording & Official Course Notes

- **Primary Lecture Recording**: **Tengyu Ma**, [Stanford CS229: Machine Learning · Spring 2026 · Lecture 13: Representation Learning, Contrastive Learning, Semantic Search & RAG](https://www.youtube.com/watch?v=lNTajqxxOn4) (mapped to series episode slug `cs229-l14`, Lecture 14 in our unified CS229 Master curriculum). Total recording span: `[00:00:05]`–`[01:00:33]` (~60.5 min). Local official manual human English CC transcript: `local/transcripts/cs229-spring2026/cs229-l13-spr26.en.txt` (**2,103 lines**).
- **Primary Official Course Notes**: **Tengyu Ma & Andrew Ng**, [Stanford CS229 Lecture Notes (`main_notes.pdf`, Spring 2026 edition)](https://cs229.stanford.edu/main_notes.pdf) (local archive `local/sources/cs229/main_notes.pdf`, 278 PDF pages; plain text `local/sources/cs229/main_notes.txt`, 15,902 lines). Page mapping: `PDF page = printed page + 1`. Directly anchored sections:
  - **Chapter 15 §15.1 Linear Probe and Finetuning with Representation Learning**: printed pp. 192–194 (context recalled in lecture `[00:02:52–00:03:23]` and §16.3 opening: frozen representation $\phi_{\hat{\theta}}(x)$, linear probe $w^\top \phi_{\hat{\theta}}(x)$, Eq. 15.2);
  - **Chapter 16 Representation Learning**: printed **pp. 196–201**:
    - **§16.1 Supervised pretraining** (p. 196): neural network $U \phi_{\hat{\theta}}(x)$, penultimate activation layer $\phi_{\hat{\theta}}(x)$, discarding $U$, ImageNet scale;
    - **§16.2 Contrastive learning** (pp. 196–198, **Figure 16.1**, Footnotes 1–3): self-supervised unlabeled pretraining, husky/elephant example, supervised contrastive note, data augmentation $(\hat{x}, \tilde{x})$ positive pairs, random/negative pairs $(\hat{x}, \hat{z})$, SimCLR mini-batch of $2B$ views, exact simplified InfoNCE / SimCLR loss $L_{\text{pre}}(\theta)$, monotonicity proof via $-\log \frac{p}{p+q}$;
    - **§16.3 Semantic retrieval** (pp. 198–200, **Equations 16.1–16.3**, Footnotes 4–5): semantic search beyond exact keyword overlap (`"how do I stop my model from memorizing the training set?"` → overfitting & regularization), corpus $\mathcal{D} = \{d_1, \dots, d_N\}$, unit-norm cosine similarity $\phi_\theta(q)^\top \phi_\theta(d)$, vector databases, brute-force $O(Nm)$ scan, ANN indexes (HNSW, quantization, inverted-file indexes, centroid-based ANN for object storage), retrieval evaluation (`Recall@k`, `DCG@k`, `IDCG@k`, `NDCG@k`, exponential-gain $2^s - 1$, zero-IDCG edge case);
    - **§16.4 Retrieval-augmented generation** (pp. 200–201, **Figure 16.2**): proprietary/customized corpus ingestion, CS229 notes query (`"What do the CS229 notes say about bias–variance?"`), conditional generation $y \sim p_\psi(y \mid q, \hat{R}(q))$, updating knowledge via corpus rather than retraining;
  - **Chapter 17 Large language models (§17.1 Tokenization)**: printed p. 201 (closing bridge in `s60`).
- **Scene-by-Scene Grounding**: All 60 scenes (`s01..s60`) are mapped verbatim to timestamps and notes pages in [transcript.md](transcript.md) and directed visually in [storyboard.md](storyboard.md).

## Canonical Academic Literature Cited in Chapter 16

- **SimCLR / Contrastive Learning**:
  - Ting Chen, Simon Kornblith, Mohammad Norouzi & Geoffrey Hinton (2020), *A Simple Framework for Contrastive Learning of Visual Representations (SimCLR)*, ICML 2020. Cited in `main_notes.pdf` §16.2 p. 197 and lecture `[00:26:29]`.
- **Approximate Nearest Neighbor (ANN) Indexes**:
  - Yu A. Malkov & Dmitry A. Yashunin (2020), *Efficient and Robust Approximate Nearest Neighbor Search Using Hierarchical Navigable Small World Graphs (HNSW)*, IEEE TPAMI 42(4): 824–836. Cited in `main_notes.pdf` §16.3 p. 199.
  - Qi Chen, Bing Zhao, Haidong Wang, Mingqin Li, Chuanjie Liu, Zengzhong Li, Mao Yang & Jingdong Wang (2021), *SPANN: Highly-efficient Billion-scale Approximate Nearest Neighbor Search* (centroid-based ANN index for object/disk storage), NeurIPS 2021. Cited in `main_notes.pdf` §16.3 p. 199.
- **Retrieval Ranking Evaluation (NDCG)**:
  - Emine Yilmaz, Evangelos Kanoulas & Javed A. Aslam (2008), *A Simple and Efficient Sampling Method for Estimating AP and NDCG*, SIGIR 2008. Cited in `main_notes.pdf` §16.3 p. 199 (Eqs. 16.1–16.3, p. 200).

## Per-Act Fact, Notation & Transcript-Errata Verification Table

### Act 1 · Embeddings & Supervised Pretraining (`s01..s10`; `[00:00:05–00:12:25]` + §15.1, §16.1)

| Source Timestamp / Notes Page | Verified Item | Exact Grounded Value / Notation |
|---|---|---|
| `[00:00:17–00:02:46]` | Representation notation & terms | Raw input $x$ (image, text, audio, video) $\mapsto \phi_\theta(x) \in \mathbb{R}^m$; called *embeddings*, *representations*, or *features*. Examples: `cat1`, `cat2` close; `airplane` far. |
| `[00:02:52–00:03:23]`; p. 193 | Linear probe vs similarity search | Linear head $w^\top \phi_{\hat{\theta}}(x)$ (linear probe) less needed with end-to-end modern LLMs; similarity search is primary modern role. |
| `[00:04:11–00:05:34]`; p. 196 | Supervised pretraining notation | Notes write $U \phi_{\hat{\theta}}(x)$ (lecture blackboard briefly calls final matrix $W$); we adopt canonical notes notation $U \phi_{\hat{\theta}}(x)$ followed by softmax, discard $U$, keep penultimate layer $\phi_{\hat{\theta}}(x)$. |
| `[00:05:36–00:06:48]`; `[00:09:37–00:09:50]` | Label diversity examples | Narrow: MNIST `0–9` digits; extreme binary: `black and white` vs `colored` image. Broad: ImageNet `1,000` classes (`bulldog`, `Persian cat`, `fire truck`). |
| `[00:08:23–00:10:49]` | Classroom Q&A clarifications | (1) No "ground-truth embedding vector"; labels are discrete classes. (2) Raw pixel concatenation/averaging puts the same Persian cat in two positions far apart in pixel space. |
| `[00:04:57]`, `[00:13:35]` | Transcript ASR errata | Manual CC occasionally wrote *"new artworks"* for *"neural networks"* (`00:04:57`, `00:13:35`, `00:15:06`), *"loss by one layer"* for *"last but one layer"* (`00:05:07`), *"person cat"* for *"Persian cat"* (`00:16:01`), *"decelerator"* for *"desiderata"* (`00:21:41`), *"matrix i / i's ij"* for *"matrix S / S_ij"* (`00:32:29`, `00:33:45`). All verified against context & `main_notes.pdf`! |

### Act 2 · Contrastive Intuition, Augmentations & Balancing Forces (`s11..s20`; `[00:12:25–00:26:02]` + §16.2 pp. 196–197)

| Source Timestamp / Notes Page | Verified Item | Exact Grounded Value / Notation |
|---|---|---|
| `[00:07:17–00:08:22]`, `[00:12:48–00:13:49]`; pp. 196–197 | Augmentations & positive pairs | Notes example: two `huskies` close vs `husky` and `elephant` far; supervised contrastive noted. Augmentations: **random cropping** (most important: top-right vs bottom-left corner), flipping, blurring, Gaussian noise, color transformation (black-and-white / color shift). Views $\hat{x}, \tilde{x}$ form a **positive pair**. |
| `[00:13:53–00:15:32]` | Collapse & negative pair type check | Attraction-only collapses all inputs to a single constant point. Counterbalance: random image $z$ passed through augmentation ("type check") to yield $\hat{z}$; push $\phi_\theta(\hat{x}), \phi_\theta(\tilde{x})$ away from $\phi_\theta(\hat{z})$. |
| `[00:15:44–00:26:02]`; p. 197 fn. 1 | False-negative Q&A & hierarchy | Random pair $(x, z)$ may rarely collide (two Persian cats / two airplanes → "collateral damage"), yet unrelated pairs (airplane vs chair vs building) dominate. First-order: same-breed cats cluster tightly; broader hierarchy (cats vs dogs vs airplanes) is a secondary effect. Unlabeled diversity is abundant relative to test universe. |

### Act 3 · SimCLR, InfoNCE Loss & Mathematical Proof (`s21..s30`; `[00:26:02–00:38:47]`, `[00:43:45–00:45:16]` + §16.2 pp. 197–198)

| Source Timestamp / Notes Page | Verified Item | Exact Grounded Value / Notation |
|---|---|---|
| `[00:26:29–00:28:42]`, `[00:46:01–00:46:14]`; p. 197 | SimCLR mini-batch & $2B$ views | SimCLR [Chen et al., 2020]; mini-batch $(x^{(1)}, \dots, x^{(B)})$ with $B \in \{128, 1000, 4000\}$; $2B$ views $\hat{x}^{(1..B)}, \tilde{x}^{(1..B)}$. |
| `[00:28:46–00:30:11]`; p. 199 | Similarity matrix & cosine norm | $S_{ij} = \phi_\theta(\hat{x}^{(i)})^\top \phi_\theta(\tilde{x}^{(j)})$; with unit-norm embeddings, inner product equals cosine similarity $\cos\angle(\cdot, \cdot)$. Diagonal $S_{ii}$ big, off-diagonal $S_{ij}$ small. |
| `[00:30:46–00:38:23]`; pp. 197–198, fns. 2–3 | SimCLR loss & monotonicity proof | $L_{\text{pre}}(\theta) = -\sum_{i=1}^{B} \log \frac{\exp(S_{ii})}{\exp(S_{ii}) + \sum_{j\neq i}\exp(S_{ij})}$. With $A = \exp(S_{ii}) > 0$ and $B_{\text{neg}} = \sum_{j\neq i}\exp(S_{ij}) > 0$, $-\log\frac{A}{A+B_{\text{neg}}} = -\log(1 - \frac{B_{\text{neg}}}{A+B_{\text{neg}}})$ is strictly increasing in $B_{\text{neg}}$ and strictly decreasing in $A$. |
| `[00:34:50–00:36:32]` | Softmax classification view | $B$-way multi-class classification with logits $S_{ij}$ + softmax + cross-entropy ("which candidate is my friend"). |
| `[00:43:45–00:45:16]` | Compute cost & random epochs | $2B$ billion-parameter encoder forward passes dominate; $O(B^2)$ similarity matrix is cheap; on-the-fly random augmentation seeds supply fresh combinations across passes. |

### Act 4 · Hard Negatives, Same-Source Batches & Multimodal Pairs (`s31..s40`; `[00:38:47–00:49:25]` + §16.2)

| Source Timestamp / Notes Page | Verified Item | Exact Grounded Value / Notation |
|---|---|---|
| `[00:38:47–00:41:33]` | Positive/negative ratio | $B$ positive diagonal pairs vs $B(B-1)$ off-diagonal negatives; more negatives needed because random negatives carry weak signal. |
| `[00:41:35–00:43:45]`, `[00:45:16–00:45:54]` | Hard negative mining | Confusing distractors: image of `cat playing soccer` vs text about `FIFA World Cup` (no cat). Pushing mining too far blurs hard negatives into true positives; curated hard negatives can replace all-pairs random negatives. |
| `[00:46:01–00:48:14]` | Same-source & code batching | Sample all $B$ items from same source (`buildings` dataset vs open web). Startup code lesson: mixing `Java` and `C++` makes loss trivially small; batch within same programming language or same repository/codebase. |
| `[00:39:44–00:40:54]`, `[00:48:27–00:49:23]` | Multimodal & pure text pairs | Image $\hat{x}^{(i)}$ paired with text description $\tilde{x}^{(i)}$ trains shared image-text space (CLIP paradigm). For pure text documents: `title + headers` as $\tilde{x}^{(i)}$ paired with `raw body text` as $\hat{x}^{(i)}$. |

### Act 5 · Semantic Retrieval, Vector Databases, ANN & Evaluation (`s41..s50`; `[00:49:25–00:53:34]` + §16.3 pp. 198–200)

| Source Timestamp / Notes Page | Verified Item | Exact Grounded Value / Notation |
|---|---|---|
| `[00:49:25–00:51:09]`; pp. 198–199 | Semantic retrieval & example | Corpus $\mathcal{D} = \{d_1, \dots, d_N\}$, query $q$, top-$k$ list $d_{i_1}, \dots, d_{i_k}$. Notes example: *"how do I stop my model from memorizing the training set?"* retrieves overfitting & regularization with zero overlap on *"memorizing"*. Offline $\{\phi_\theta(d_i)\}$ stored in vector DB; 1 online forward pass for $\phi_\theta(q)$; maximize $\phi_\theta(q)^\top \phi_\theta(d_i)$. |
| `[00:51:09–00:52:32]`; p. 199 | Complexity & ANN indexes | Brute-force $O(Nm)$ per query. ANN: HNSW [Malkov & Yashunin, 2020], quantization, inverted-file indexes (IVF), and centroid-based ANN [Chen et al., 2021] (search small centroid index, fetch promising clusters in few large sequential reads from object storage, rerank). |
| pp. 199–200, Eqs. 16.1–16.3, fns. 4–5 | Retrieval evaluation metrics | Gold set $R(q)$, ranked list $\hat{R}(q)$; $\text{Recall@}k(q) = |R(q) \cap \{d_{i_1}, \dots, d_{i_k}\}| / |R(q)|$ (order-blind); graded relevance $s^*(q, d) \ge 0$; $\text{DCG@}k(q) = \sum_{j=1}^{k} \frac{s^*(q, d_{i_j(q)})}{\log_2(j+1)}$ (fn. 4: exponential gain $2^s - 1$); ideal sorted $\text{IDCG@}k(q)$; $\text{NDCG@}k(q) = \text{DCG@}k / \text{IDCG@}k$ (fn. 5: $0$ if $\text{IDCG} = 0$). |

### Act 6 · Retrieval-Augmented Generation (RAG), Governance & Frontier Search (`s51..s60`; `[00:53:34–01:00:33]` + §16.4 pp. 200–201)

| Source Timestamp / Notes Page | Verified Item | Exact Grounded Value / Notation |
|---|---|---|
| `[00:53:34–00:55:26]` | Off-the-shelf LLM gap vs fine-tuning | Generic LLMs lack enterprise proprietary data (`CEO memo`, `earnings projections`) and personal laptop files (`bank statements`). Fine-tuning & hosting a trillion-parameter model for a small corpus is expensive. |
| `[00:55:26–00:57:02]`; pp. 200–201, Fig. 16.2 | Two-step RAG & Eq. | Fig. 16.2 query: *"What do the CS229 notes say about bias–variance?"* over Stanford course notes, handouts, FAQs; retrieve top `5–10` relevant documents $\hat{R}(q)$, generate $y \sim p_\psi(y \mid q, \hat{R}(q))$ without modifying internal weights. |
| `[00:57:02–00:58:22]` | Governance, deletion & cost | Modular retrieval enables per-user permission filtering (`earnings projections` blocked at retrieval phase); deleting a document from the corpus guarantees immediate forgetting, contrasting with the open problem of unlearning in fine-tuned weights; far cheaper than custom hosting. |
| `[00:58:28–01:00:33]`; p. 201 | Frontier regex search & Ch. 17 bridge | Anthropic-style coding agents use LLMs to generate rich regular expressions over structured codebases (file trees, strict variable & function names). Semantic retrieval remains vital for unstructured prose and cross-modal queries; hybrid combinations active frontier. Bridge to Ch. 17 Large Language Models & §17.1 Tokenization. |

## Assets, Licensing & Archival Cotton-Paper Spacing

The Stanford CS229 lecture recording, manual English CC transcript, and official PDF course notes remain copyright Stanford University and their authors (Tengyu Ma, Andrew Ng, et al.). All visual animations, 3D hyperspheres, matrices, vector databases, and derivation sheets in this production are 100% programmatically rendered via native Remotion Canvas 2D / True 3B1B v4 engine—zero classroom video footage, zero original classroom audio, and zero raw PDF screenshots are bundled. Exactly **3 archival 300gsm cotton-paper plates (`g.paper`)** are scheduled: **`s06`** (Act 1, ~4.0 min), **`s25`** (Act 3, ~17.8 min, +13.8 min), and **`s54`** (Act 6, ~38.8 min, +21.0 min)—all strictly `>> 5 minutes` apart with 0 on-screen CJK.
