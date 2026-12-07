# VISUAL_CONSTITUTION v3（精炼 3B1B Cinema 黄金平衡 · v6 One-Pass Gold）

> **v3 定位（自 Stanford CS229 与后续全学科新课起全面生效）**：吸收 Stanford CS336 全 17 讲（`l01..l17`）与 MiniMax-M4 实战教训，确立 **“精炼 3Blue1Brown Cinema 黄金平衡（Refined 3B1B Cinema Golden Balance）”** —— 一边以铁律清零一切 PPT 化、SaaS 仪表盘堆砌、公式拼接撞字、文字裁边、TTS 崩坏与字幕缺口；另一边**绝不过度扁平化**，完整保留 `cinema3d.ts` 3D 数学舞台、平滑渐变、克制柔光、丝带流向与灵动空间编舞，目标达成 **“一次过审（One-Pass Gold · 只审一遍就够）”**。
>
> 注：历史 `VISUAL_CONSTITUTION_v2.md` 作为 CS336 既有工程归档与单测基线原样保留；新课程一律以本 `VISUAL_CONSTITUTION_v3.md` 为最高优先级视觉与声画规范。

---

## 铁律 1：十二条零容忍视觉与文本禁令（Hard Bans）

命中以下任一项即视为阻塞缺陷（Blocking），必须修至 0 违规方可放行：

1. **0 左上角 PPT 标题 / 角标药丸**：严禁 `header(...)` 顶栏大标题/副标题/横贯分割线，严禁右上角/左上角 `FIG`、`ACT`、`Stage 01`、`Step 1` 药丸标签，严禁 `border-radius >= 4px` 幻灯片卡片与 `box-shadow`。
2. **0 顶部闪烁 `headings()` / `anchors()` 横幅**：画面顶部只留给自然悬浮居中的核心数学公式或丝绒纯黑呼吸留白；严禁反复闪现的顶部条幅或“章节标题栏”。
3. **0 `g.glass()` 毛玻璃仪表盘卡片**：彻底禁用 `g.glass()`、`backdrop-filter` 与 SaaS 监控面板式多栏卡片堆砌。
4. **0 灰线占位框**：严禁抽象灰色矩形框或“三条灰横线代表文档/代码”的占位符；一切数据对象必须以真实微缩矩阵、真实公式、真实坐标采样或真实代码/词元呈现。
5. **0 显式 `"Act N"` / `"Next:"` 报幕路标**：画面与口播双禁 `"Act 1..7"`、`"第 X 幕"`、`"Bridge → Act"`、`"Next:"` 等剧透式报幕；以数学/工程因果关系自然推进叙事。
6. **0 手动横拼拆散的 `g.tex` 公式行（`L16 15:48` 教训）**：严禁将同一条连续数学公式拆成多个横向 `g.tex()` 调用再靠猜测像素 `x` 偏移硬拼；必须合并为单个 `g.tex()`，通过 `\textcolor{${P.cyan}}{...}`、`\quad`、`\underbrace`、`aligned` 等交由 MathJax 精确控制字距与基线对齐。
7. **0 镜内公式/标签交接重叠**：同一空间位置替换旧公式或旧标签时，必须遵循 **严格相位互斥** —— 旧项先完全淡出至 `a = 0` 后，新项再从 `a = 0` 淡入，严禁双层残影互叠。
8. **0 非零 `write:` 静止底值（`[TEX-WRITE-FLOOR]`）**：严禁写 `write: mix(0.45, 1, t)` 或 `0.35 + 0.65 * u` 等带非零底值的书写动画导致公式长时间停滞在“半写态描边轮廓”；`write` 必须干净地从 `0` 演进到 `1.0`（且 `f = 0` 不可半写态起手）。
9. **0 `g.tex` 含中文（`[TEX-CJK]`）与非 `mono` `g.text()` 裸公式（`[TEX-RAW]`）**：一切公式、上下标、分数、求和、积分、向量帽号必须走 `g.tex()`；中文严禁塞进 `g.tex()`；`English · 中文` 中点双语对保持克制（单帧建议 `<= 2–3` 处，严禁每个柱子/刻度机械刷屏）。
10. **0 柱状图/标注标签裁边（`L15 openData.ts` 教训）**：所有水平柱右侧数值、图例、外延 callout 标注在布局前必须按真实画布渲染宽度（Canvas `measureText` / `texBounds`）精确度量，强制预留 **`>= 40px` 画布边缘安全留白（`x ∈ [40, 1880]`）** 及容器内边距，严禁文字贴边或截断。
11. **0 底部字幕安全区侵入（`y = 890..1080` 绝对净空）**：所有图形、坐标轴刻度、公式、标注与出处角标严禁进入 `y > 890px`；箭尖距目标对象留白 `>= 18px`；提问镜（`kind: "question"`）额外为 `(960, 843)` 金色 3 秒倒计时圆弧留足净空。
12. **0 非提问镜 `?` / `？`**：`narration.json` 中仅 `kind: "question"` 提问镜允许含英文 `?` 或中文 `？`（且仅提问镜在口播结束后挂载 `holdFrames: 180` / `3.0s` `#FFD43B` 思考圆弧，口播结束前严禁抢跑旋转）。

> **同步沿用的基础金标硬红线**：
> - **`#345` 自然阿拉伯数字**：画面一切小数、百分比、参数量、维数与容量单位一律使用自然阿拉伯数字（如 `0.98`、`2.74T`、`66B`、`64.7%`、`372 TB`），严禁汉字拼数、截断残词与 Unicode 组合帽号（`\u0302`）。
> - **零 AI 防御水印**：全局禁止 `教学示意`、`教学算例`、`读图约值`、`示意图形`、`不按比例`、`核心结论`、`本节小结`、`关键洞察`、`来源口径`、`复剪包`、`讲义`、`课程幻灯`、`Slide`。
> - **平滑运动与平滑变色**：连续位移/扫描/游标严禁 `Math.round`/`Math.floor` 跳格；颜色切换严禁用阈值三元式（如 `t > 0.05 ? P.cyan : P.blue`），一律采用 `1 - t` 与 `t` 双层透明度平滑交叉渐变；跨镜与镜内通过 `src/hard-cuts.ts` 校验 `0 unexpected hard cuts`；`.paper()` 暖纸文献卡跨幕间距须 `>= 5 分钟`。

---

## 铁律 2：保留鲜活 3B1B Cinema 电影质感（绝不过度扁平化！）

反 PPT 与反霓虹泛滥 **绝不等于** 把画面退化成枯燥灰白的纯平线框图。新课程必须完整保留并善用以下 Cinema v3 电影级表现原语：

1. **纯黑丝绒画布 + 16+1 锁死色板 + 55%–70% 呼吸负空间**：
   - 底色唯一合法值 `#000000`（除每 `>= 5 分钟` 最多 1 次的 `#F2F1EC` 文献真迹纸卡外，严禁深灰/藏青渐变背景与铺满全屏的装饰网格）。
   - 色板严格锁死 `src/theme/palette.ts`（`bg`、`paper`、`white`、`axis`、`gloss`、`cyan`、`blue`、`lightCyan`、`gold`、`yellow`、`green`、`orange`、`coral`、`magenta`、`pink`、`purple`），严禁裸十六进制色值。
2. **大力善用 `src/cinema3d.ts` 3D 数学舞台**：
   - 凡涉及多维优化、几何直觉与高维映射，优先构建带平滑相机轨道与画家排序半透明曲面的真 3D 数学舞台：例如旋转二次/非凸损失碗 $J(\theta)$、梯度下降曲面轨迹、SVM 最大间隔超平面与支持向量、高斯混合密度曲面（GMM）、PCA 协方差椭球与主轴投影、核技巧高维抬升 $\phi(x)$、MDP 值函数地形与 Roofline 计算屋顶面。
3. **宝石级渐变与克制柔光（`gradRect` / `glow`）**：
   - 柱状图、矩阵热力块、概率条与分层结构块优先使用 `g.gradRect`（16+1 色板内相邻色平滑渐变），保持明澈饱满质感。
   - **克制柔光**：对当前聚焦曲线、运动中的梯度粒子、核心方程高亮项与焦点数据环保留柔和 `glow` 辉光，形成 3B1B 标志性的“黑板光晕层次”；但严禁给大块卡片边框或密集正文文字加刺眼重霓虹光晕。
4. **视觉流带、空间编舞与双区联动**：
   - 善用 `g.zoomRibbon`（签名严格为 `[xLeft, xRight, y]`）、`g.bezier`、`g.poly`、动态花括号、聚光压暗（主角 `1.0` vs 背景项 `0.18–0.24`）与轻呼吸 `g.camera(...)`。
   - 连续推导段落坚持 **“左/下实时几何或数值装置 + 右/上 `g.tex` 分色联动符号推演”**，严禁超过 `25s` 的纯白公式静态独角戏。

---

## 铁律 3：严格一手真源逐字纪律（LLM 不参与文字创作）

1. **100% 锚定真实课堂原录 + 官方教材/讲义**：
   - 课堂录像经 `yt-dlp` 采集原录留存于 `local/transcripts/<slug>/`，原始关键时间戳与讲者原话整理入 `intake/<slug>/transcript.md`。
   - 官方讲义、教材与论文留存于 `local/sources/<course>/`（如 Stanford CS229 的 `local/sources/cs229/main_notes.pdf`），并在 `intake/<slug>/sources.md` 标明精确章节、定理与公式编号。
2. **严禁 LLM 自由发挥创作**：
   - 禁止编造课堂原录与官方讲义之外的比喻、故事、鸡汤开场、过渡废话或“推测数字”。
   - 所有数学符号约定（如 CS229 的 $x^{(i)}, y^{(i)}, h_\theta(x), J(\theta)$）、实验数据、算例与推导步骤必须逐一可溯源至原录或官方讲义。

---

## 铁律 4：音频全链路、中文/英文口播卫生与外挂字幕一次过审门禁

1. **双语课程音色配置（按课程锁定）**：
   - **英文原声课程（默认，如 CS336 / MiniMax-M4）**：`audio_language: "en"`，`gemini-3.8-flash-tts` + `Orus`（145–170 wpm）。
   - **中文授课课程（如 Stanford CS229 全系列 `cs229-l01..l20`）**：`audio_language: "zh"`，锁定 **Vertex AI (`backend: "vertex"`, `location: "global"`) · `gemini-3.8-flash-tts` · `Algieba` (`gemini:Algieba`)**（目标语速 ~300–350 字/分钟，配合规范化 `speechMetadata.style`；详参 `docs/cs229-roadmap.md`）。
2. **中文口播连字符排雷红线（Mandarin TTS Text Hygiene）**：
   - 中文 `tts` 文本中**严禁在技术术语内残留 ASCII 连字符 `-`**，防止 Gemini TTS 误读为 `"杠"`：
     - `UTF-8` → `UTF 8` 或 `UTF八`
     - `k-means` → `K均值`
     - `n-gram` → `n gram`
     - `mini-batch` → `小批量`
     - `L1-norm` / `L2-norm` → `L1范数` / `L2范数`
   - 同样严禁中英文 `tts` 残留原始 LaTeX 源码、裸下划线（如 `d_in`）或生造缩略词。
3. **强制音频质检门禁（`act_audio.py verify-boundaries --verify-stt`）**：
   - 永久开启 **`[TTS-GLITCH-SILENCE]` 镜内异常静音/声码器崩坏门禁**：干声内部出现 `>= 1.40s` 异常静音或电流掉音断层直接报错拦截（`>= 1.20s` 告警提示抽听）；
   - 开启 **时长越界 / Prompt-Leak 核查** 与 `#449` 首尾 5 词 Cloud STT 边界核验，杜绝跨镜错切与系统提示词读出；
   - 凡经重录或边界平移的镜头，必须实耳抽听接缝确认自然无爆音；
   - 严禁加载任何本地 Whisper / PyTorch ASR 模型，词钟对齐统一走 `pipeline/cloud_align.py <slug> --mode stt --backend vertex`。
4. **解耦外挂字幕一次过审门禁（`subtitle_mode: "external"`）**：
   - 渲染一律走 `--no-subtitles`（`ANIM_BURN_SUBTITLES=0`），产出干净 1080p60 母片；
   - 外挂字幕统一经 `pipeline/subtitles.py build <slug> --backend vertex --workers 3`（带重试与校验）生成 `.zh.srt` / `.en.srt` / `.zh.vtt`，并 1 秒无损软封装 `mov_text` 进终版 MP4；
   - **0 覆盖断档门禁（P2 `23:41` 教训）**：必须核验全片所有意群均有连续字幕覆盖、无翻译超时丢段或大段空白断档；
   - **跨词敏感拼接核查**：核查中文字幕单行及跨行拼接防误杀（如 `机器学习时代`→`机器学习早期阶段`、`加性交叉项`→`相加交叉项`、`块中共同`→`块内同时`、`8 台独立`→`8 台物理`）。
5. **克制配乐（L08 配方）**：
   - Lyria 3 纯器乐四乐章无缝母带，成片约 `-16.7 LUFS`，提问 3 秒思考窗净余量 `>= 18 dB`，严禁预告片大鼓/悲情大提琴触发词。

---

## 铁律 5：零 Swap 本地低负载原生渲染纪律

为避免本地出片抢占前台工作或触发系统 Swap 卡死：

1. **统一渲染参数**：`--engine native --low-priority --native-workers 3 --no-subtitles`。
2. **Linux 零 Swap 低优先级隔离**：通过 `render_host.py --low-priority` 自动包装（或通过独立 `.sh` 脚本显式调用）：
   ```bash
   systemd-run --user --scope \
     -p CPUWeight=15 -p IOWeight=15 -p MemorySwapMax=0 -p MemoryHigh=4G -- \
     nice -n 19 ionice -c 3 <command>
   ```
   - **严禁**把含 `$VAR` 的长命令塞进 `bash -c "..."` 传给 `systemd-run`（易发生变量提前展开或转义错位）；凡复杂组合任务一律写成独立 `.sh` 脚本后再用 `systemd-run` 启动。
3. **NVMe 临时目录红线**：本机 `/tmp` 为内存盘（tmpfs），一切渲染缓存、抽帧 PNG、切片与环境变量 `TMPDIR` 必须指向 NVMe `local/tmp/`，审毕即删。

---

## 铁律 6：一次过审签核协议（One-Pass Review Signoff · “只审一遍就够”）

任何 Pilot 或整集在呈报用户之前，必须全部完成以下 **五步闭环自证**，严禁把未核验成品直接甩给用户：

1. **独立只读代码与确定性门禁审计**：
   - `lecture.py check <slug>`、`check_palette.py`、`check_guardrails.py --strict-sub-coverage --strict-gold`、`act_audio.py verify-boundaries <slug> --verify-stt`（0 `[TTS-GLITCH-SILENCE]` / 0 `#449` 错切）、`unittest`、`scripts/rebuild-font.py`、`npm run typecheck`、`npm run check:frames`（以及逐 `0.25s` 包围盒审计脚本，如有）全部 0 errors。
2. **容器与声画同步 `ffprobe` 硬核验**：
   - `1920x1080@60fps`、`start_time = 0`、`AV Δ <= 1ms`、`mov_text` 软字幕轨完整。
3. **1080p 实拍关键帧逐幕目视审计**：
   - 抽取每幕代表性稳定帧、复杂公式帧、3D 舞台帧、柱状图/标注边界帧及全部 `3.0s` 提问定格帧至 `local/tmp/` 亲眼检视，确认 **12 条 Hard Bans 全部 0 命中**、Cinema 质感饱满、字幕区 `y=890..1080` 干净。
4. **终版 MP4 实耳抽听**：
   - 亲耳抽听开场、所有重录/修正镜头、跨幕接缝、提问思考窗与片尾淡出，确认 0 声码器崩坏、0 半句截断、0 连字符读 `"杠"`、0 BGM 压人声，并抽查外挂字幕 0 断档。
5. **Drive 交付与 OPEN PR 停审**：
   - 通过 `pipeline/drive_folder.py` 原地更新至 `<COURSE>-Renders`（仅终版 `*-full-bgm.mp4` + `.zh.srt`/`.en.srt`/`.zh.vtt`），同步 GCS；
   - 推送分支并保持 **OPEN PR**（标 `stage:approved`），附完整审计证据与 Drive 链接，**等待用户人工确认后再合并**。
