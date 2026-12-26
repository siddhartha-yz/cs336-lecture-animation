# True 3B1B Studio & Lecture Animation Pipeline (`cs336-lecture-animation`)

**[MIT 6.041 概率系统分析与应用概率 · 全 25 讲动画源码](mit6041/)**　从第 9 讲的回形针实验开始，自己渲染一帧。

**所有课程先读 [个人文献阅读器 · 文案与制作规范](studio/EDITORIAL.md)。** 以自己舒服地读原著、跟原课为先，发布合集其次。保留作者原话，只做可追溯的轻编辑和翻译；不由模型创作旁白。

**新课和重制默认走[原课原声与板书同步](studio/READING.md#原课原声与板书同步)。** 有可用原录音就保留连续讲授，先降噪，复用配乐并随人声动态让位，另留无配乐音轨。说话跟词，写字跟笔，等回答不加金环。以下合成时钟示例用于基准测试。

**[跟教授的语气走](studio/READING.md#跟教授的语气走)**：推导留住上一步，教授打趣才接笑点。少标题，用亮色和同一对象的变化讲清关系。用曲前核对[音乐授权范围与每集署名](studio/MUSIC.md)。

一个面向多学科的 **True 3Blue1Brown v4 数学与课程动画开源框架（[`studio/`](studio/)）** 与 **全栈课程制作流水线**：
- **可复用的 Agent-Agnostic 动画框架（[`studio/`](studio/)）**：自包含、无 Remotion/Chromium 依赖、开箱即用的原生 Skia `1080p60` 渲染引擎与硬性质量门禁（`0.25s` 全片碰撞 X 光、像素净空与 `60f` 零抖动校验），任何新开的 Coding Agent（Neon / Claude Code / Codex / Gemini CLI）只需把工作区指向 `studio/` 即可 **zero-shot 稳定复现 True 3B1B v4 视觉品质**。
- **全长课程生产流水线（`pipeline/` + `lectures/` + `intake/`）**：忠实于一手课堂原录与官方讲义（LLM 不参与文字创作），支持纯英文极简画布、3D 数学舞台、300gsm 档案棉纸推导卡、可插拔配音与离线零云费中英双语软字幕封装。

---

## 1. 快速开始：使用独立的 `studio/` 可复用框架（推荐）

如果你想在任意新题材（3–15 分钟数学/物理/CS 科普或论文精讲）上直接复现 True 3B1B v4 风格，**无需阅读整个仓库的历史文件**，直接进入 [`studio/`](studio/) 即可：

```bash
cd studio
npm ci
```

- **单入口协议**：[studio/README.md](studio/README.md) · [studio/AGENTS.md](studio/AGENTS.md) · [studio/SKILL.md](studio/SKILL.md) · [studio/VISUAL_CONSTITUTION.md](studio/VISUAL_CONSTITUTION.md)
- **4 个金标样板代码**：[`studio/patterns/`](studio/patterns/)（3D 曲面、300gsm 棉纸推导卡、思考题倒计时净空、`phaseSwap` 公式接力）
- **纯净会话 Zero-Shot 盲测基准**：将全新 Agent 会话的工作区根目录直接设为 `studio/`，粘贴 [studio/benchmarks/eigenvalues-geometry/PROMPT.md](studio/benchmarks/eigenvalues-geometry/PROMPT.md) 即可端到端生成 5 镜 `1080p60` 动画与离线双语软字幕。

```bash
# 核心 6 步工作流（在 studio/ 目录下执行）
./bin/studio init <slug> --source <source.md> --title "<Title>" --acts 1
./bin/studio clock <slug> --mode synthetic     # 零成本 60fps 词钟；真实配音用 web-export / web-import
./bin/studio scaffold <slug>
./bin/studio check <slug>                      # 静态护栏 + tsc + 0.25s 碰撞 X 光 + Skia 像素/抖动硬门禁
./bin/studio preview <slug>                    # 强制 1080p 抽帧自审（未审禁止出片）
./bin/studio render <slug> --workers 1         # 零拷贝 Skia + systemd 4G 内存硬限 + 离线 EN/ZH 软字幕
./bin/studio qa <slug>                         # ffprobe 容器硬核验 + 5 帧终审抽帧
```

### True 3B1B v4 核心视觉与工程标准
| 维度 | 工程落地 |
| :--- | :--- |
| **画布美学** | 纯黑丝绒舞台 (`#000000`) + 纯英文极简几何画布（零画内中文、零 PPT 标题栏/底部总结条）、单条分色 MathJax `g.tex` 公式 |
| **文字与排版** | `draw.ts` 4× 超采样无 Hinting 精灵文字渲染 + 比例衬线字体 `Latin Modern Roman` |
| **3D 与档案棉纸** | `cinema3d.ts` 3D 透视数学舞台 + `paper-texture.ts` 300gsm 档案棉纸、钢笔水彩原语与 `PAPER_INK` 色板 |
| **防崩与确定性门禁** | 零拷贝 `cv.data()` + Linux `systemd-run` (`MemoryMax=4G`, `MemorySwapMax=0`) + `60f` 静态零抖动 (`static-shimmer = 0`) + 全片 `0.25s` 碰撞 X 光 (`0 overlaps`) |
| **可插拔声音与字幕** | 支持 `synthetic` 确定性时钟、Web TTS 文本块导出/WAV 导入，以及零云端费用的离线中英 `.srt`/`.vtt`/`.ass` + `mov_text` 无损软封装 |

---

## 2. 多学科全长课程实战流水线（v6 · True 3B1B v4 Gold）

本仓库同时沉淀了多套 30–60 分钟全长高校课程的端到端生产流水线与源码归档：

| 系列 / 讲次 | 状态 | 入口 |
| :--- | :--- | :--- |
| **True 3B1B Studio（可复用独立框架）** | **已发布并合入 `main`** | [`studio/`](studio/) · [studio/README.md](studio/README.md) |
| **Stanford CS336 全 17 讲（`L01–L17`）** | **已全系列过审并合入 `main`**（1,428 镜 / ~13h） | `lectures/l01/` … `lectures/l17/` · `intake/l01/` … `intake/l17/` · `reviews/` |
| **Stanford CS229 机器学习（`L01–L18`）** | **`L01–L02` 已合入 `main`；`L03–L18` 全部出片待逐讲审片** | `lectures/cs229-l01/` · `lectures/cs229-l02/` · [CS229 路线图](docs/cs229-roadmap.md) |
| **MiniMax-M4 论文精讲（上集 §1–§5）** | **7/7 幕完工 · OPEN PR `#198`** | [全库状态快照](PIPELINE_STATE.md) |
| **历史早期归档（L12 Cairo / L15 上）** | **只读封存** | [LECTURE12.md](LECTURE12.md) · [`lectures/l15-upper/`](lectures/l15-upper/) |

### 全长课程协作规范与文档
- **导演、声音与终审规范**：[GEMINI.md](GEMINI.md)
- **分幕动画实现规范**：[AGENTS.md](AGENTS.md)
- **视觉宪法 v4（True 3B1B v4 Gold）**：[VISUAL_CONSTITUTION_v4.md](production/cs336-lecture-animation/references/VISUAL_CONSTITUTION_v4.md)
- **流程与指南**：[制作流程 v6](docs/production-flow.md) · [新课程快速上手指南](docs/new-course-quickstart.md) · [全库实时状态快照](PIPELINE_STATE.md)

---

> **仓库卫生声明**：GitHub 仅存放文本源稿、动画引擎与场景代码、字体与开源许可、门禁脚本与审片归档；所有 API 密钥、配音母带与渲染成品 MP4 均留在本地 `local/` 或 `studio/projects/`（已 gitignore），绝不进入 Git。
