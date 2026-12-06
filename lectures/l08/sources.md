# 资料来源与事实核对 · L08 完整原课 44 分钟正片版（千卡集群实战兵法：ZeRO 算术、3D 并行与前沿大模型拆解）

## 一手视频与核心文献库
- **Stanford CS336 Spring 2026 Lecture 8 (Tatsunori Hashimoto)**: *Parallelism II — Distributed Training in Practice*, https://www.youtube.com/watch?v=6-cXp-aOmdg (`local/transcripts/l08/cs336-l08-2026.en.txt`, full verbatim transcript `00:00:05–01:20:02`).
- **Stanford CS336 Official Course Repository**: https://stanford-cs336.github.io/spring2025/ and https://github.com/stanford-cs336/lectures (Note: `l08/lecture_08.py` in the 2025 archive corresponds to Percy Liang's distributed primitives lecture, which became Lecture 7 in Spring 2026; Spring 2026 Lecture 8 is 100% Tatsunori Hashimoto's systems & 4D parallelism lecture).
- **Hardware Topologies & Collective Communication**:
  - NVIDIA *H100 Tensor Core GPU / DGX H100 Architecture Whitepaper* (`8× H100` NVSwitch node with `900 GB/s` bidirectional NVLink 4 per GPU vs `400 Gbps = 50 GB/s` unidirectional / `100 GB/s` bidirectional ConnectX-7 InfiniBand NIC; `GB200 NVL72` `72-GPU` rack-scale NVLink domain).
  - Jouppi et al. (2023), *TPU v4: An Optically Reconfigurable Supercomputer for Machine Learning with Hardware Support for Embeddings* (`ISCA 2023`, `arXiv:2304.01433`, 3D Torus ICI direct neighbor mesh); Google Cloud next-generation TPU inference/training fabric announcements discussed by Hashimoto (`[00:07:36–00:08:36]`, `TPU 8I` / `TPU 8T` & `Virgo` cross-rack switched network).
  - Huawei CloudMatrix `384` (`Ascend 910C` all-to-all optical rack architecture, `384` NPUs per supernode at `~4×` relative system power draw `[00:09:12–00:10:02]`, SemiAnalysis / Huawei CloudMatrix technical disclosures).
- **Data Parallelism, ZeRO & PyTorch FSDP**:
  - Rajbhandari, Rasley, Ruwase, & He (2019), *ZeRO: Memory Optimizations Toward Training Trillion Parameter Models* (`SC20`, `arXiv:1910.02054`, exact `2Ψ + 2Ψ + 12Ψ = 16Ψ` mixed-precision Adam byte ledger; `7.5B` model `120 GB -> 31.4 GB -> 16.6 GB -> 1.9 GB` across `64` GPUs).
  - Zhao et al. (2023), *PyTorch FSDP: Experiences on Scaling Fully Sharded Data Parallel* (`VLDB 2023`, `arXiv:2304.11277`, dual compute/communication stream prefetching & `3Ψ = 1.5× DDP` collective volume).
  - McCandlish et al. (2018), *An Empirical Model of Large-Batch Training* (`arXiv:1812.06162`, critical batch size diminishing returns).
- **Pipeline, Tensor, Sequence, Context & Expert Parallelism**:
  - Huang et al. (2019), *GPipe: Efficient Training of Giant Neural Networks using Pipeline Parallelism* (`NeurIPS 2019`, `arXiv:1811.06965`).
  - Shoeybi et al. (2019), *Megatron-LM: Training Multi-Billion Parameter Language Models Using Model Parallelism* (`arXiv:1909.08053`, column-parallel + row-parallel MLP/Attention pairing & conjugate `f`/`g` operators).
  - Narayanan et al. (2021), *Efficient Large-Scale Language Model Training on GPU Clusters Using Megatron-LM* (`SC21`, `arXiv:2104.04473`, `1F1B` flush schedule, interleaved `1F1B` virtual stages, and `1B -> 1T` parameter `3D` scaling sweeps across `3,072` A100 GPUs).
  - Korthikanti et al. (2022), *Reducing Activation Recomputation in Large Transformer Models* (`MLSys 2023`, `arXiv:2205.05198`, exact `s b h (34 + 5 a s / h)` activation byte ledger, Sequence Parallelism `SP`, and selective attention recomputation to `34 s b h / T`).
  - Qi, Wan, Huang, & Lin (2024, Sea AI Lab), *Zero Bubble Pipeline Parallelism* (`ICLR 2024`, `arXiv:2401.10241`, splitting backward into critical-path `B` input derivative and leaf-node `W` weight derivative).
  - Liu, Zaharia, & Abbeel (2023), *Ring Attention with Blockwise Transformers for Near-Infinite Context* (`ICLR 2024`, `arXiv:2310.01889`); Brandon et al. (2023), *Striped Attention: Faster Ring Attention for Causal Transformers* (`arXiv:2311.09431`).
  - NVIDIA *Megatron-Core MoE Parallelism Guidelines* & *Megatron-Bridge* (`HybridEP`, Parallel Folding decoupling Attention `TP` from MoE `EP`); DeepSeek-AI (2025), *DeepEP: An Efficient Expert-Parallel Communication Library* (auto-captioned in raw transcript `[00:56:17]` as `DPP`).
- **Frontier Training Blueprints**:
  - Groeneveld et al. / Soldaini et al. (2024, AI2), *OLMo: Accelerating the Science of Language Models* & *Dolma* (`7B` pure `FSDP` scaling `[01:12:48]`).
  - Young et al. (2024, 01.AI), *Yi: Open Foundation Models by 01.AI* (`ZeRO-1 + TP + PP` `[01:14:24]`).
  - Gemma Team (2024, Google), *Gemma 2: Improving Open Language Models at a Practical Size* (`arXiv:2408.00118`, `FSDP + TP + SP` with `PP = 1` over TPU 3D Torus `[01:16:24]`).
  - Dubey et al. (2024, Meta), *The Llama 3 Herd of Models* (`arXiv:2407.21783`, `405B` on `16,384` H100 GPUs: `[TP=8, CP=1, PP=16, FSDP=128]` @ `8K` -> `[TP=8, CP=8, PP=16, FSDP=16]` @ `128K`, plus `148` GPU hardware failures across 54 days `[01:14:49–01:16:20]`).
  - DeepSeek-AI (2024), *DeepSeek-V3 Technical Report* (`arXiv:2412.19437`, `671B` total / `37B` active on `2,048` H800 GPUs: `TP=1`, `PP=16` `DualPipe` bidirectional overlap, `EP=64` across `8` nodes, `ZeRO-1` DP, `FP8`); alongside `Mixtral 8x22B`, `Qwen 3` (`EP=32, PP=8, TP=2`), and `NVIDIA Nemotron 3 Super` (`[01:17:06–01:18:22]`).

---

## 逐幕关键数值与术语勘误核对表

1. **Act 1 · 硬件拓扑与带宽断崖 (`[00:02:11–00:10:45]`)**:
   - **H100 Intra-Node vs Inter-Node**: `8-GPU` H100 SXM5 node provides `900 GB/s` bidirectional NVLink 4 per GPU via NVSwitch; cross-node `400 Gbps` InfiniBand NDR NIC provides `50 GB/s` unidirectional (`100 GB/s` bidirectional) per GPU — a `~9×–10×` bandwidth cliff across the 8-GPU box boundary.
   - **Auto-Caption Verification (`[00:07:38–00:08:30]`)**: Raw auto-captions transcribe *"deep TPU AI and T"* / *"PPU AI"* / *"TPU 8T"* and *"Virgo network"* for Google's Spring 2026 TPU inference (`8I` / Ironwood-follow-on) and training (`8T`) disclosures moving cross-rack links toward switched fat-tree/all-to-all connectivity.
   - **Huawei CloudMatrix `384` (`[00:09:12–00:10:02]`)**: Explicitly cited by Hashimoto as `384` Ascend 910 chips linked via fiber-optic switches in a multi-rack supernode consuming **`~4×` the power** of an equivalent NVIDIA system.

2. **Act 2 · ZeRO `16Ψ` 显存账本与通信等价性 (`[00:12:01–00:30:42]`)**:
   - **Static Byte Formula**: `2Ψ` (BF16 weights) + `2Ψ` (BF16 grads) + `4Ψ` (FP32 master weights) + `4Ψ` (FP32 `m`) + `4Ψ` (FP32 `v`) = **`16Ψ` bytes**. For `Ψ = 7.5B`, `16 × 7.5 = 120 GB` (`DDP`) $\to$ `31.4 GB` (`ZeRO-1`) $\to$ `16.6 GB` (`ZeRO-2`) $\to$ **`1.9 GB`** (`ZeRO-3` at $N_d = 64$, matching Hashimoto's exact `[00:16:22]` reading *"from 120 to 1.9"*).
   - **Collective Volume Convention**: Measured in parameter elements, `All-Reduce` = `2Ψ` (`4Ψ` BF16 bytes); `Reduce-Scatter` = `1Ψ` (`2Ψ` bytes); `All-Gather` = `1Ψ` (`2Ψ` bytes). Hence `DDP = 2Ψ`, `ZeRO-1 = 2Ψ` (`1.0×`), `ZeRO-2 = 2Ψ` (`1.0×`), `ZeRO-3 / FSDP = 3Ψ` (`1.5×`, `6Ψ` BF16 bytes).

3. **Act 3 · 流水线并行与零气泡拆分 (`[00:31:50–00:39:22]`)**:
   - **Bubble Ratio**: With $P$ stages and $M$ micro-batches, bubble-to-useful-compute ratio is **`(P - 1) / M`** (fraction of total step time `(P - 1) / (M + P - 1)`).
   - **Activation Peak**: `GPipe` stores **`M`** micro-batches at Stage 0; `1F1B` caps live activations at **`P`** micro-batches; interleaved `1F1B` ($v$ chunks/GPU) cuts bubble by `1/v` at `v×` P2P traffic.
   - **Zero-Bubble (`Qi et al., 2024`)**: Backward pass of $Y = X W$ splits into input gradient **`B`** ($dX = dY W^\top$, critical path to Stage $p-1$) and weight gradient **`W`** ($dW = X^\top dY$, leaf node deferred to fill pipeline bubbles).

4. **Act 4 · 张量并行与序列并行精确激活公式 (`[00:39:27–00:53:18]`)**:
   - **Megatron `TP`**: Column-parallel $W_1$ + Row-parallel $W_2$ (MLP) and Column-parallel $W_{QKV}$ + Row-parallel $W_O$ (Attention) = `2` `All-Reduce`s in forward + `2` conjugate `All-Reduce`s in backward per Transformer block (`TP <= 8` on GPU NVLink).
   - **Korthikanti et al. (2022) Activation Bytes per Layer**:
     - Baseline: `s b h (34 + 5 a s / h)` bytes.
     - `TP` only: `s b h (10 + 24 / T + 5 (a s / h) / T)` bytes (`10 s b h` unsharded floor in LayerNorm/Dropout/residuals).
     - `TP + SP`: `s b h (34 + 5 a s / h) / T` bytes at **zero extra communication** (`Reduce-Scatter + All-Gather ≡ All-Reduce`).
     - `TP + SP + Selective Attention Recomputation / FlashAttention`: **`34 s b h / T` bytes** lower bound (`[00:51:40]`).

5. **Act 5–7 · Ring Attention、DeepEP 与前沿集群配置 (`[00:53:21–01:20:02]`)**:
   - **Auto-Caption Verification (`[00:56:17]`, `[01:12:48]`, `[01:20:02]`)**: Raw auto-captions write *"DPP"* for DeepSeek's **`DeepEP`** expert-parallel library (famous for undocumented `PTX` instructions `[00:57:37]`), initially slip *"Dolma"* then self-correct to **`OLMo`** trained on Dolma (`[01:12:51]`), and transcribe *"scaling loss"* at `[01:20:02]` for Lecture 9 **Scaling Laws**.
   - **Meta `Llama 3 405B` (`16,384` H100s)**: Main `8K` pretraining `[TP=8, CP=1, PP=16, FSDP=128]`; `128K` context extension `[TP=8, CP=8, PP=16, FSDP=16]`; `148` GPU failures (`[01:15:19–01:16:12]`).
   - **`DeepSeek-V3` (`2,048` H800s)**: `TP = 1`, `PP = 16` (`DualPipe` bidirectional overlap), `EP = 64` (`8` nodes × `8` GPUs), `ZeRO-1` DP, `FP8` (`[01:13:41–01:14:22]`).
   - **Megatron-Bridge Wild MoE Configs (`[01:17:32–01:18:22]`)**: `Mixtral 8x22B` (`EP=8, PP=4, TP=4`), `Qwen 3` (`EP=32, PP=8, TP=2`), `Nemotron 3 Super` (`EP + CP`).
