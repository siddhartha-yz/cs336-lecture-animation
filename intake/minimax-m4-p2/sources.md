# 资料来源与事实核对 · MiniMax-M4 下集（强化学习规模化与多师蒸馏：MSynth、28 专家 MOPD、Forge 底座与真实世界闭环）

## 唯一一手主文献

- **MiniMax (2026)**, *MiniMax-M4: Scaling Model Intelligence Under Compute Constraints*（本地一手原稿：`local/sources/minimax-m4/MiniMax_M4_Technical_Report.pdf`，共 78 页；本集精编覆盖 **§6 Post-Training（pp. 29–64，含 §6.1 MSynth、§6.2 28 专家 RL、§6.3 MOPD、§6.4 Forge + AFlow、§6.5 标准基准评估、§6.6 真实世界前沿实测）**、**§7 Conclusion, Limitations, and Future Directions（pp. 64–65）** 与 **附录 B Evaluation Details（pp. 76–78）**，并承接上集 Part 1 末尾的 `2.74T / 66B / 1M` SFT 冷启动基座与 §1 Fig 2（p. 4）的 `21%` 后训练 RL 算力预算）。
- **结构核实**：原论文**不存在 §8**；标准基准评估（§6.5）与真实世界任务（§6.6）均隶属于 §6 Post-Training，§7 为结论、局限与未来方向。

## 报告内核心引用文献与基准工具（按本集涉及模块整理）

- **任务合成与标准化**：Harbor Framework Team (2026), *Harbor* `(Query, World, Verifier)` 容器化任务格式。
- **强化学习算法、低精度与多师蒸馏**：
  - MiniMax (2025), *MiniMax-M1*（CISPO: Clipped Importance Sampling Policy Optimization）。
  - Gupta et al. (2015), *Deep Learning with Limited Numerical Precision*（随机舍入 stochastic rounding）。
  - Ma et al. (2026), *MOPD*（Multi-Teacher On-Policy Distillation）；Jordan et al. (2024) / Liu et al. (2025), *Muon* 与 Newton–Schulz 正交化。
- **后训练基础设施、智能体框架与硬件协同**：
  - Forge（Colocated Rollout/Trainer、EPD 解耦、Fast MegaEngine、Checkpoint Service、Tree-MSA、Rollout-Driven EPLB、Online DSpark + RAR、Shared Vision Encoder、Tiered Fault Tolerance）与 AFlow（OpenAI/Anthropic 兼容零侵入推理网关，支持 Claude Code / Codex / OpenCode / MiniMax Code）。
  - Empyrean 华大九天模拟/数字全栈 EDA 工具（`PyAether`: `Aether` + `ALPS`；数字 7 工具链 `HimaSim, HimaSyn, HimaPDX, HimaFormal, HimaTime, RCExplorer, Argus`）、ASAP7 7 nm PDK、AMD Alveo V80 与 VeriTiger-QV19P FPGA、`MiniMax-H3`（`33.1B` DiT, `BF16`）。
- **密码学与安全说明（Footnote 3, p. 60）**：
  - §6.6.2（自动化密码分析）与 §6.6.3（真实仓库安全审计）评测使用的是**内部网络安全专用检查点（internal cybersecurity checkpoint）**，非公开发布权重；所有发现均遵循负责任披露流程，未涉及已标准化或生产环境密码体系。

---

## 逐幕精确页码、图号、公式与数值核对表

### Act 1 · 后训练全景与 MSynth 自动化任务工厂（§6 Intro & §6.1, pp. 29–34, Fig 2, Fig 14–15）
- **后训练算力账本（pp. 4, 29–30, Fig 2）**：承接 `2.74T` 总参数 / `66B` 激活 / `1M` 上下文 SFT 冷启动检查点；全套 28 专家 RL + MOPD 后训练总算力仅为预训练的 **`21%`**（中训为 `20%`），全程零 loss spike，`1× → 100×` 相对 RL 算力区间内 Composite Benchmark Index 持续攀升未见饱和。
- **三大耦合支柱（pp. 29–30）**：(1) **MSynth**（自动化可验证 RL 任务合成），(2) **Domain-Specialized RL + MOPD**（支持从 28 专家扩展至数百专家及多轮 RL–蒸馏飞轮），(3) **Forge + AFlow**（异构集群高效率后训练基础设施）。
- **Harbor `(Query, World, Verifier)` 标准与四大场景（pp. 30–31, Fig 14）**：`instruction.md`、`environment/`、`tests/`（rollout 时对策略严格隐藏），覆盖 Coding、Cowork、Computer Use、Cybersecurity。
- **Coding 标准主干 4 阶段（p. 32, Fig 14）**：多语言 GitHub 仓库/PR 池 + **随机化工作区路径**防路径过拟合 → 多沙箱重复执行筛除 flaky 测试并分类 **F2P / M2P / P2P** → 对齐测试覆盖度生成无剧透规范 + 多语言/风格增强 → **回放前清理 Git 历史 + 双容器隔离判分**防 reward hacking。
- **三条靶向补短板管线（p. 33, Fig 14）**：
  1. *Weak-Category Synthesis*：按任务分类与生态画像定向补采弱项仓库/PR。
  2. *Online Failure-Pattern Mining*：从脱敏线上部署提炼文本 *pattern seeds* → 主动 *repo-fit check* → 生成完整 Harbor 任务与复现错误陷阱 → **target-model trigger calibration**（若目标策略重复采样不复现该错误则直接丢弃，而非人为调难）。
  3. *Workspace Snapshot Replay*：合规授权的内部编码反馈直接还原工作区快照（脱敏清理泄露物），与宽池标准任务**联合共训**防分布偏移与通用能力回退。
- **Mill 统一自动化精炼环（pp. 32–34, Fig 15）**：冻结 `instruction.md` 与 `environment/`，三名上下文严格隔离的 Agent（`Author`、`Solver`、`Reviewer`）加两枚无 Agent 规则模块（`Mechanical Gate`、`Controller`），经 4 阶段运转：
  1. 需求驱动编写（先盲看参考写独立 `alternative`，再开原测试/补丁写单需求 `trap`）；
  2. 无 Agent 机械门禁：`Reference ×2 = 1`、`No-op = 0`、`Every trap = 0`（压 FP）、`Every alternative = 1`（压 FN）；
  3. 盲测审查：`Solver × N` 盲测采样由无权看 traps/alternatives 的 `Reviewer` 按结构化缺陷与作弊分类表评为 `correct / FN / FP`；
  4. 状态控迭代：`Controller` 判定 `clean`（直出）、`usable`（留档兜底继续冲 clean）、`disputed`（全新 Author 沙箱带审评重修）、`unsolvable`（剔除）。

### Act 2 · 领域专精 RL：28 专家、CISPO、低精度稳定与联合效率控制（§6.2, pp. 34–39, Table 1, Eq 21–31, Fig 16–17）
- **Table 1（p. 35）28 位领域专家分布**：Coding `9`、Terminal Use & Agent `6`、Computer Use `4`、Design & Artifacts `2`、Science `2`、Cybersecurity `1`、Finance `2`、Other Specialized（Legal & Consulting、Circuit Engineering）`2`，合计 **`28` 专家跨 `7+` 领域**，均从共享 SFT 冷启动检查点在异构集群上并行独立训练。
- **Eq 21–22（p. 34）CISPO 目标与重要性采样比**：上界截断 `sg[min(r_{i,t}(θ), c)]` + 跨轨迹总 token 归一化，采用 **FP4 精度**训练以对齐线上推理部署。
- **Eq 23–24（pp. 35–36）LM Head Softmax 残差漂移与 AdamW $\varepsilon$ 阻尼**：2D 主干用 Muon，Embedding / Norm / LM Head 用 AdamW；未采样词元（`k ≠ y_t`）的梯度残差 `A_t π_θ(k | x, y_{<t}) h_t`（Eq 23）虽极小但覆盖近全词表，AdamW 过小 $\varepsilon$ 会将其归一化放大为剧烈漂移；调高 $\varepsilon$ 使其介于残差梯度与有效梯度之间（Eq 24），同时按领域启用高精度 SFT 主权重初始化或随机舍入（stochastic rounding）应对 FP4 更新敏感度。
- **Eq 25–31（pp. 36–37）& Fig 16（p. 38）推理力度控制与联合效率惩罚**：
  - 多力度 `b ∈ {low, medium, high, xhigh, max}`，指数衰减惩罚权重 `k(b) = k_0 exp(-(b - b_min)/τ)`（Eq 25–26）。
  - 单纯长度惩罚导致单轮思考变短但工具调用/返工轮次碎片化暴增；改为 **推理 token + 交互轮次联合惩罚**（Eq 27），并减去子组经验下分位数 `q_{x,b}^ℓ, q_{x,b}^n`（Eq 28–29）避免重尾轨迹撞顶 `C_max` 丢失上尾梯度。
  - 二值任务奖励下令 `C_max < 1` 严格保证正负样本排序不变（Eq 30–31）。
  - **Fig 16（`.paper()` 卡片 #1）**：DeepSWE v1.1（`mini-SWE-agent` & `OpenCode`）上，联合惩罚全力度档 pass@1 更高且总输出 token 降 **`~20%`**、交互轮数骤减、单轮思考更完整。
- **多 Harness 共训、领域奖励与 Fig 17（pp. 37–39）**：跨外部 CLI/Agent 框架混合采样；可验证结果奖励（内核加速须先过正确性）+ 行为规则罚分；CUA 优先保留近期截图；无状态超长程任务采用局部片段训练并回写中间状态至 prompt 池。Fig 17 展示 `~400` 步内 `DeepSWE v1.1`、`ProgramBench`、`AutomationBench`、`OSWorld v2.1` 先拉升分数、后压降长度仍稳步提分。

### Act 3 · MOPD 多师在线策略蒸馏：从 28 专家归一到 Muon 动量与分阶段视界扩展（§6.3, pp. 39–43, Eq 32–36, Fig 18–19）
- **Eq 32–34（p. 40）采样词元在线监督**：学生在线采样 `{y_i}`，冻结专家 `E_d` 仅对采样词元做批量 prefill 打分（零专家采样、零全词表 logits、零结果奖励混杂）；原始对数概率差 `Δ_t^(d)` 截断至 `[-c_A^-, c_A^+]` 直接代入负 CISPO 损失 `L_MOPD(θ)`。
- **专家路由与四信号配比（pp. 40–41）**：采样权重 ≠ 实际有效 token 梯度占比（受环境失败、打分失败、截断、过滤与轨迹长度影响）；按四信号定配比：(1) 域内增益、(2) 域外泛化、(3) token 效率、(4) 学生吸收所需梯度预算。
- **Eq 35–36 & Fig 18（pp. 41–42）Muon 动量 $\beta = 0.95 \to 0.80$ 稳定性解析**：
  - 梯度分解 `g_s = μ_s^signal + μ_s^bias + ξ_s`（Eq 35）；Newton–Schulz 将奇异值归一到 `~1`，高动量 `0.95` 过度平滑各向同性噪声 `ξ_s`，反而放大微弱系统偏置 `μ_s^bias` 并加重时间相关随机游走漂移。
  - 理论预测 `β: 0.95 → 0.80` 使 100 步纯噪声位移缩至 **`0.466×`**，与全部 **`64` 层路由层**实测 **`0.464×`** 高度吻合。
  - 异步采样下的过冲不可逆：`β = 0.95` 早期陡降并停滞在 **`-0.060`**，而 `β = 0.80` 收敛至 **`-0.048`**（`β = 0.50` 持平无额外增益）。
  - Nesterov 放大（Eq 36 `u_s = (1 - β²) g_s + β² m_{s-1}`）：`β = 0.80` 时当步梯度已占 **`36%`** 线性权重与 **`74%`** 方差能量（`β = 0.50` 为 `96.4%`）。
- **Fig 19（pp. 42–43）分阶段视界扩展（Staged Horizon Expansion）**：直接全长蒸馏在长尾处偏离专家分布，使专家打分退化为系统性 *context bias* 淹没早期干净梯度；先在截断前缀对齐（仅用 **`10%–15%`** GPU-hours 即弥合 **`~80%+`** 差距），再按需扩展长尾验证行为，总计 **`40%`** 预算内追平或超越专家上限，而全长基线在 **`>2.5×`** 算力下于 DeepSWE v1.1 与 ProgramBench 仍低于专家线。
- **自适应多阶段 MOPD 流程（p. 43）**：实时监控基准、log-prob gap、轨迹留存率与有效 token 占比，支持中途热插拔/替换升级后的专家，形成多轮 Scale-Out → Scale-In 飞轮。

### Act 4 · Forge 后训练底座（上）：预测式 Rollout 调度、半异步快车道与增量专家热切换（§6.4 Intro & §6.4.1, pp. 43–49, Fig 20–24）
- **Fig 20–21（pp. 44–45）总体架构、EPD 解耦与迭代时间轴**：Colocated Rollout/Trainer 共享算力池；Rollout 采用 Encode–Prefill–Decode（EPD）解耦，P/D 节点靠预捕获图与保留虚拟地址实现 **`5–10 s`** 原地热切换且不丢前缀，专用 **Fast MegaEngine** 兜底长尾低延迟解码；迭代内先全员 Prefill 重填失效 KV，再动态 P/D 切分，尾声切入半异步快车道（主池转训练，Fast MegaEngine 零重填直迁 KV 完结拖尾并记分段策略版本），最后经 Checkpoint Service 权重同步（WS）；OPD 下 Expert Nodes 与采样并行打分并在训练期兼任拖尾快车道。
- **Fig 22（pp. 46–47）预测式 Rollout 调度**：RL Rollout 是封闭全局可控系统，AFlow 维护全局会话表 + 统一轨迹预测器（每 **`5 s`** 上报工具返回波峰与剩余轮数/词元），驱动 Forge 前瞻成本模型提前切 P/D 与早送 Top-K 长尾至 Fast MegaEngine → 有效采样吞吐较固定 P/D 提升 **`+51%`**、较滞后响应式切换提升 **`+13%`**；半异步快车道零吞吐损失下将 **P90 / P99** 离策略陈旧度（staleness）直降 **`37%`** 与 **`68%`**。
- **Fig 23–24（pp. 47–49）Checkpoint Service 与增量专家热切换（`.paper()` 卡片 #2）**：统一分层存储（文件系统 / 分布式 DRAM+SSD 池 / HBM）与跨框架格式转换；单次 MOPD 可并行挂 **`>40`** 个偏斜分布垂直专家，RDMA 预加载池将 3T 权重切换从 **`>100 s`** 压至 **`<10 s`**；Expert Scheduler 在 Normal（最大队列）与 Blocking（优先切换卡住 Windowed FIFO 队首的专家）双模式下运转；**Delta-Based Expert Hot-Switching** 基于共享基座预计算并压缩权重增量至完整检查点的 **`1%–10%`**，经 RDMA 拉取并在加速器上直接解压。

### Act 5 · Forge 后训练底座（下）：双向协同优化、分级在线容错与 AFlow 零侵入框架（§6.4.2–§6.4.4, pp. 49–54, Fig 25–27）
- **Fig 25（pp. 49–50）Tree-MSA 与主路径优先打包**：沿 MSA2 KV 块边界将共享前缀的多回合/压栈/子代理调用合并为前缀树，树注意力实现精确损失与梯度等价；固定行容量 `M` 下 **Main-Path-First Packing** 避免插入序打包导致的深前缀跨行复制，并配树感知 MSA2 索引器与扫描负载均衡 CP。
- **Fig 26（pp. 50–51）Rollout 驱动的 EPLB**：用第 `n - 1` 步精确逐 token 路由统计驱动：(1) mini-batch 跨节点 **Expert Shuffle**（权重+优化器态同迁），(2) 逐层节点内临时缓冲 **Expert Duplication**（零常驻显存开销），(3) 第 `n` 步 Rollout 静态常驻放置 → 训练效率 **`~15%`**、Rollout Decode **`+18%`**、Prefill **`+6%`**（小 EP 场景）。
- **Fig 27（pp. 51–52）在线 DSpark 共训与 Rollout Anchor Replay（RAR）**：5 层 DSpark 复用主干隐藏态在线共训；RL 漂移令冻结草稿 EAL 从 **`4.42`** 跌至 **`4.23`**（50 步 `-0.2`），而均匀锚点联合训练同样贴着冻结曲线下滑；**RAR** 回放真实采样拒收/锚点位置（集中于高熵目标词元），稳稳将 EAL 托回 **`4.4–4.6`**。
- **Shared Vision Encoder（pp. 52–53）**：冻结 ViT + 按位一致预处理 → 专用 EPD 节点缓存视觉特征入全局存储池（缺页经 PP Stage 0 前置 RDMA 远程流水线补齐）→ 端到端多模态 RL 吞吐 **`+4.6%`**。
- **分级在线容错（p. 53）**：逐迭代异步快照将单次故障进度损失封顶在 **1 iteration** 且归还主机内存给 KV 池；本地 holder 守护进程按引用持有 HBM 权重句柄，进程重启 **`~7 s`** 秒级收回不丢前缀；机器级 ECC/NIC 故障从可抢占备用节点池（平时贡献低优采样与 DRAM/SSD）无重启热替换。
- **AFlow 零侵入智能体框架（pp. 53–54）**：在模型边界架设 OpenAI/Anthropic 兼容推理网关，零改源码挂载 Claude Code / Codex / OpenCode / MiniMax Code 等黑盒框架，并按主对话/上下文压缩/辅助调用分类实现选择性梯度掩码；三层架构：声明式任务表示（AFlow / Harbor / Uni-Agent）+ `Agent`/`Service` 抽象 + 多工位长程有状态运行时。

### Act 6 · 全面基准评估与推理力度可控扩展（§6.5 & App B, pp. 54–57, 76–78, Table 2, Fig 28）
- **评估设置与 Table 2 全景（pp. 54–57, `.paper()` 卡片 #3）**：`T = 1.0`、`top-p = 0.95`、`Max` 推理力度，5 大域 **30 项基准**（含 3 个人类投票盲测竞技场），对标 4 款开源（M4、Kimi K3.1 Pro、DS-V4.1-Flash-1017、GLM-5.3）与 4 款闭源旗舰（Claude Fable 5.2、Claude Opus 5.5、GPT-6.2 Sol、Gemini 4 Neon）。M4 斩获 **`27 / 30` 开源 SOTA**（坦诚标注 Kimi K3.1 Pro 领先的 3 项：`Terminal Bench 4.1: 56.6 vs 68.2`、`PMPP-Hard: 85.5 vs 86.9`、`GDPx v1.0: 5.3 vs 6.3`）。
- **分域核心精确分数（Table 2, p. 55）**：
  - *Agentic Coding (`10/11` OW)*：`FrontierCode-AA 2.0 = 33.0`、`SWE-Marathon v1.2 = 44.0`、`SWE-SWEEP = 3.9`、`Frontier SWE-v2 = 38.8`、`ProgramBench = 40.0`、`NL2Repo-Pro = 44.3`、`Vibe Code Bench v1.1.1 = 76.4`、`Code++ = 50.3`、`Code Arena = 1725.0`、`DesignArena (HTML) = 1440.0`（紧贴 Opus 5.5 `1445.0`、超越 Neon `1437.0`）。
  - *Research & Systems Eng (`5/6` OW)*：`Terminal Bench Science = 42.9`、`FrontierCS 2 = 46.6`（`+12.6` 领先次优开源）、`FrontierRSI v1.1 = 15.8`、`Posttrain Bench v1.2 = 38.2`、`RSI-Infra Bench = 22.5`（`+8.3` 领先）、`PMPP-Hard = 85.5`。
  - *General Agent (`3/4` OW)*：`Agent Arena = 1194.0`、`Vals Index v2.2 = 61.7`、**`OSWorld v2.1 = 80.0`**（距 Opus 5.5 `81.8` 仅差 `1.8` 分；附录 B 注明 Fable 5.2 `89.3` 为 Offline Set）、`GDPx v1.0 = 5.3`。
  - *Chip Engineering (`2/2` OW)*：`Analog Design Bench = 88.7`、**`Razavi-Bench = 94.3`**（领先 Kimi `84.8` 达 `+9.5` 分、超越 GPT-6.2 Sol `92.7`）。
  - *Finance & Business (`7/7` OW 横扫)*：`Finance Agent v2 = 66.7`、`Vals Finance Index = 63.7`、**`Frontier Finance = 64.1`**（超越 Opus 5.5 `57.2` 与 GPT-6.2 Sol `47.0`）、`Banker Tool Bench = 75.5`、`EMB = 72.8`、`Tax Agent Bench = 44.5`、`YC-Bench = $2.9M`（追平 Opus 5.5）。
- **Fig 28（p. 56）五档推理力度弹性曲线（`low → medium → high → xhigh → max`）**：
  - `Code++ (Internal)`：`32.0 → 40.0 → 47.0 → 49.0 → 50.3`（**`+18.3`** 分，仅 **`1.5×`** token）；
  - `OSWorld v2.1`：`69.4 → 74.6 → 75.0 → 78.4 → 80.0`（**`+10.6`** 分，**`1.9×`** token）；
  - `Frontier Finance`：`56.7 → 59.9 → 61.5 → 62.6 → 64.1`（**`+7.4`** 分，**`5.7×`** token）。

### Act 7 · 真实世界前沿实测、自造芯片闭环与坦诚局限展望（§6.6 & §7, pp. 57–65, Fig 29–31）
- **复合代码化设计（§6.6.1, Fig 29–31, pp. 57–60）**：`5 m` 跨度石拱桥（`0.38 m` 拱顶石）、`200` 钩/`80` 纹板提花机；*Grey Tide* FPS 严格复刻 `6.058 m`（20 尺）/`12.192 m`（40 尺）ISO 集装箱；*Mont Blanc* 滑雪模拟器 `10 m` 网格对照 IGN `4 m` LiDAR 共 `2,002` 个点，中位绝对误差 **`0.30 m`**（最大 `14.1 m`）；*Marina Bay* `75 s` 飞行穿越 `7` 种视觉风格（`29.83 s` Canvas→CSS 3D 无缝擦除）；铁路转向架 `1/8×` 慢放与共享仿真力学曲线同步叠层。
- **自动化密码分析与仓库审计（§6.6.2–§6.6.3, pp. 60–61，明确注明 Footnote 3 内部安全专用检查点与负责任披露）**：
  - `COLM_0` `2` 次查询伪造；`SBC_VOLE` `1` 个签名 `0.06 s` 还原全密钥（全 `6` 参数集）；NSA `ARADI` 单核破 `8` 轮（`2.4–16.0 s`）及理论 `9–12` 轮；SHA-3 候选 `Waterfall`（`0.045 s`）与 `Blender-256`（`0.73 s`）首次实用碰撞；`LOCKER` 线性系统 `42 PB → 58 MB` `<2 s` 破全 `9` 参数集；`ROLLO-I-128` `5.97 s`；TII McEliece 系统缩小 `6.59×`、破 `94` 题 Track-2（含 `55` 题首破）提速 **`6,180×–43,400×`**；`HAWK` 提速 **`690×`**（单核 `30.9 min`）；推翻两条布尔弯函数 **Tokareva 猜想**并用 **Lean 4** 形式化证明。
  - `10` 个跨 `6` 语言生态开源仓库共确认 **`556`** 处漏洞（`198` 历史 CVE + `358` 新发现），无引导 Claude Code 审计达 **`>48.2%`** Pass@1（`F_2 = 52.4%`）、**`>70.9%`** Pass@3。
- **真实金融 `Finance-Last-Exam`（§6.6.4, pp. 62–63）**：`116` 文件/`7,877` 页 LBO（`3,846` 活公式、`957` 跨表链接、`0` 错误、`10` 项完整性校验）+ IC 简报 `<2 hrs`；`150` 文件/`11,464` 页 IPO DD（`45` 页 `51` 表报告 `<1 hr`）；`587` 文件/`6,242` 页私有化分析 `<30 min`；`621,255` 行加拿大商用车险精算（`CAD 485.5M` 组合，`~3 hrs` 输出 `25` 表 `557,450` 行 `20,815` 活公式 `0` 错误，剔除 `244,805` 干扰项、去重 `49,559` 行对齐 `CAD 430.7M` 误差 `0.05%` 避免 `3.9×` 虚增，查出真实 `10.47%` 佣金而非 `10.0%` 诱饵）；共同基金 `118` 表 `18,100` 行 `0` 错误 + 严守 `65%` 底线与 `10%` ADV 上限的去杠杆方案。
- **真实芯片设计与 EDA（§6.6.5, pp. 63–64）**：模拟芯片经 `PyAether`（`Aether` + `ALPS`）迁移 **`200`** 个开源拓扑；数字芯片经华大九天 **7 工具链**在 **ASAP7 7 nm PDK**（数百万门）完成完整 RTL-to-GDS 设计出 **专用 MSA 硬件加速器** → 在 **AMD Alveo V80** 与 **VeriTiger-QV19P** FPGA 上 **`100 MHz`** 闭合时序、通过 **`49.2M`** 比特精确测试向量、每层 32K 注意力仅 **`136 μs`** → 与 GPU 联调实跑开源 **`MiniMax-H3`（`33.1B` DiT, `BF16`）** 生成经验证的 **`960×544`, `5.17 s`** 同步立体声视频！
- **§7 坦诚局限与未来方向（pp. 64–65）**：全部 8 条显式坦诚总结——预训练规模与领域覆盖缺口、中训数据与阶段评估缺口、软件工程距顶级闭源前沿的剩余差距、推理力度自适应分配与声明–产物一致性、桌面 CUA 相对人工的速度开销与 Windows 焦点冲突、代码驱动设计的有机物体真实感与 AAA 规模瓶颈、科学深度与广度仍处早期、以及 Hero Run 与 MOPD 多师行为冲突（合一模型尚未在每一项专长上同时追平全部单科专家峰值与词元效率）。
