# VISUAL_CONSTITUTION v4（True 3B1B v4 Gold Standard · 纯英文极简画布 + 4× 无 Hinting 文字引擎 + 300gsm 档案棉纸）

> **v4 定位（全面适用于 Stanford CS229、MiniMax-M4 及后续全学科新课）**：确立 **“True 3Blue1Brown v4 金标标准”** —— 回归 Grant Sanderson / 3Blue1Brown 最纯粹的数学电影美学：**纯几何主角、零画内中文（`on_screen_terms: "en"`）、零底栏横幅、零闲置相机抖动、4× 超采样无 Hinting 顺滑文字引擎、300gsm 档案棉纸与钢笔水彩真迹卡、英文 `Orus` 学者原声 + 外挂中英双语字幕、本地零 Swap 渲染交付（严禁 GCS 上传）**，达成 **“一次过审（One-Pass Gold）”**。
>
> 注：`VISUAL_CONSTITUTION_v2.md`（CS336 `l01..l17` 封存基线）与 `VISUAL_CONSTITUTION_v3.md`（历史演进参考）原样保留；**Stanford CS229、MiniMax-M4 及一切新课程均以本 `VISUAL_CONSTITUTION_v4.md` 为最高优先级视觉、引擎与交付规范**。

---

> **CS229 Spring 2026 特例**：[E08-motion 视觉基准与 20 秒重放](../../../pipeline/examples/cs229-e08/README.md)。同一量在图与式之间连续变化。以样片的主体尺度与实际亮度为准，不为追求下方留白比例缩小主体；禁用辉光、沿线光点和拖尾。

## 铁律 1：True 3B1B v4 纯英文极简画布（零画内中文 · 纯几何优先）

1. **零画内中文（`on_screen_terms: "en"` · `[V4-NO-ON-SCREEN-CJK]` 阻塞门禁）**：
   - **1920×1080 视频画布上（包括 300gsm 档案棉纸卡内）严禁出现任何汉字（`[\u4e00-\u9fff]`）**！
   - 适用于 **Stanford CS229**、**MiniMax-M4** 及所有新课程。
   - 中文解释 **100% 承载于后置外挂与软封装字幕**（`.zh.srt` / `.zh.vtt` / `.zh.ass` + `zho mov_text` 软字幕轨），确保画面达到与 3Blue1Brown 原版一致的视觉纯净度与国际通用性。
   - `pipeline/check_guardrails.py` 在 `brief.json` 配置 `"on_screen_terms": "en"` 时自动激活 **`[V4-NO-ON-SCREEN-CJK]`** 阻塞门禁，任何场景源码（`src/acts/**/*.ts`、`src/scenes/**/*.ts`）字符串字面量中出现汉字即报错拦截。
2. **极简纯几何 + 零底栏 + 零解说长句（`[V4-TEXT-CLUTTER]` 阻塞门禁）**：
   - **0 底部总结横幅 / 三栏底栏 / `bilingualAnchor()` 字幕条**：彻底禁用 `bilingualAnchor(...)`（在 `kit.ts` 中标记 `@deprecated` 并由 `[V4-TEXT-CLUTTER]` 阻断）。
   - **0 顶部 PPT 标题栏 / 章节横幅 / 角标药丸**：严禁 `header(...)`、`headings()`、`anchors()`、`FIG/ACT/Stage/Step` 药丸、`g.glass()` 毛玻璃卡片、灰线占位框与 `border-radius >= 4px` 浮层。
   - **0 画内长句解说**：非纸卡 `g.text(...)` / `safeText(...)` 字符串字面量严禁超过 **48 字符**（`[V4-TEXT-CLUTTER]` 阻塞门禁；代码 `font: 'mono'`、出处 `'source'` 与 `PAPER_INK` 档案引文除外）。画布仅保留 **大尺度鲜活几何装置、清晰 `g.tex` MathJax 数学公式，以及极稀疏的 1–3 词 / 2–4 字符英文标签**。
3. **保留鲜活 3B1B 电影质感（绝不过度扁平化）**：
   - `#000000` 纯黑丝绒底色 + 16+1 锁定色板（`src/theme/palette.ts`）+ 55%–70% 呼吸负空间。
   - 积极善用 `src/cinema3d.ts`（3D 旋转损失碗 $J(\theta)$、最大间隔超平面、高斯混合密度面、PCA 椭球、核空间抬升）、`g.gradRect` 平滑渐变、焦点曲线/粒子克制 `glow` 辉光（CS229 Spring 2026 禁用）、`g.zoomRibbon([xLeft, xRight, y])` / `g.bezier` / `g.poly` 视觉流带与双区联动推演。
4. **继承全部零容忍金标防回归红线**：
   - 0 手动横拼拆散的 `g.tex` 公式（必须单条 `g.tex` 用 `\textcolor` / `\quad` / `aligned` 排版）；
   - 0 同位公式/标签交接重叠（严格相位互斥 `phaseSwap`，先降 `a = 0` 再淡入）；
   - 0 非零 `write:` 静止底值（`[TEX-WRITE-FLOOR]`）；0 `g.tex` 含中文（`[TEX-CJK]`）；0 非 `mono` 裸 ASCII 公式（`[TEX-RAW]`）；
   - 0 标签裁边（`x ∈ [48, 1872]`）；0 底部字幕区侵入（`y = 890..1080` 绝对净空，箭尖净空 `>= 18px`）；
   - 0 非提问镜 `?`/`？`；仅 `kind: "question"` 口播结束后挂 `holdFrames: 180`（`3.0s`）`#FFD43B` 倒计时圆弧于 `(960, 843)`；
   - `#345` 自然阿拉伯数字；0 AI 防御水印；连续运动浮点平滑（禁 `Math.round`/`Math.floor` 跳格）；颜色切换双层交叉渐变（禁阈值三元式）；`src/hard-cuts.ts` 0 unexpected hard cuts。

---

## 铁律 2：4× 超采样无 Hinting 文字引擎（`pipeline/templates/true3b1b/draw.ts`）

1. **根因与实验定论**：
   - 实测证明 `@napi-rs/canvas`（Skia）忽略 `ctx.textRendering = 'geometricPrecision'`，在慢速移动（`0.08 px/frame`）或 `rise` 浮入时，直接调用 `fillText()` 会因 FreeType 整数网格对齐触发 **`255` 级整行硬跳变**（严重文字闪烁）。
2. **规范引擎实现（`pipeline/templates/true3b1b/draw.ts`）**：
   - 所有经 `pipeline/scaffold_40m.py` 生成的新工程自动装配 `pipeline/templates/true3b1b/` 全部 7 个规范引擎模块（`paper-texture.ts`、`draw.ts`、`stage.ts`、`tex.ts`、`hard-cuts.ts`、`kit.ts`、`cinema3d.ts`）并在 `scripts/render-native-canvas.mjs` 自动注入 `globalThis.__skiaCreateCanvas = createCanvas`。
   - `draw.ts` 的 `text(g, m, onPaper)` 内置 **Cached 4× Supersampled Offscreen Text Sprite** 渲染器：
     - 以 `TEXT_BAKE_SIZE = 128` 一次性烘焙每个 `(fontSpec, resolvedColor, text)`（`rise < 1` 时按字形独立烘焙）至离屏画布，包围盒取自 `measureText` 并施加充裕的四边留白（`padX = ceil(128 * 0.22)`、`padY = ceil(128 * 0.20)`），确保斜体/上下标/宽字符永不裁切；
     - 采用 **LRU 上限 1024 项** 缓存（`TEXT_SPRITE_CACHE_LIMIT = 1024`）；
     - 逐帧绘制采用 `g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(...)` 按精确浮点坐标 `(x, y)` 缩放 `size / 128` 贴图，实现 **0 FreeType Hinting 跳格、慢移帧间最大像素差 `<= 45`（对比原生 `fillText` `255` 跳变）、与原生对齐误差 `< 1.0px`**；
     - 完整保留 `left`/`center`/`right` 对齐、`y0` 基线居中、`globalAlpha`、棉纸模式 `PAPER_INK.carbon` + `multiply` 混合，并在无离屏画布环境安全回退至 `fillText`。

---

## 铁律 3：零抖动锁定 2D 相机与 `60-frame static-shimmer = 0` 硬核验

1. **永久锁定 2D 相机（`kit.ts` + `[V4-BREATHE-JITTER]`）**：
   - `kit.ts` 中的 `breatheCam()` 永久默认 `ampScale = 0`, `ampY = 0` 并忽略一切闲置正弦微抖，仅当存在显式非恒等确定性运镜（`|scale - 1| > 1e-6 || |dx| > 1e-6 || |dy| > 1e-6`）时才施加 `g.camera(scale, dx, dy, pivot)`。
   - `pipeline/check_guardrails.py` 永久启用 **`[V4-BREATHE-JITTER]`** 阻塞门禁：任何场景向 `breatheCam()` 传入非零 `ampScale`/`ampY`，或在 `g.camera()` 中使用 `Math.sin`/`Math.cos` 周期振荡，一律直接报错阻断。
2. **`60-frame static-shimmer = 0` 实测门禁**：
   - 所有静态阅读帧与 `3.0s` 提问定格帧在原生 Skia 渲染下必须满足连续 60 帧像素零漂移（`maxDelta === 0`，`0` 抖动像素）。

---

## 铁律 4：300gsm 档案棉纸与水彩钢笔真迹原语（`paper-texture.ts`）

1. **博物馆级确定性棉纸材质（0 帧间噪点闪烁）**：
   - `g.paper(box, a, seed)` 绘制 100% 确定性种子 fBM 300gsm Arches/Fabriano 暖棉纸（含预烘焙双层柔影、微纤维棉絮纹理与顶层纸齿吸墨罩层），跨幕间距须 **`>= 5 分钟`**。
   - 配套原语：`g.watercolor(...)`（边缘水痕沉积水彩晕染）、`g.inkLine(...)` / `g.inkBezier(...)`（钢笔笔锋微颤与湿墨微光）、`g.booktabsRule(...)`（经典双线学术表格分割线）、`g.tex(..., {ink: 'fountain'})`（钢笔书写湿墨高光）。
2. **受控档案墨水色板（`PAPER_INK`）**：
   - 纸卡内允许使用 `src/paper-texture.ts` 锁定的 `PAPER_INK` 14 色档案钢笔与水彩常量（`carbon` `#1E1B17`、`sepia` `#5B5246`、`faintRule` `#8C7F6B`、`prussian` `#165E83`、`vermilion` `#B03A2E`、`ochre` `#B3571E`、`emerald` `#1F6E56`、`iris` `#5E3E8C` 及 6 色水彩晕染 `*Wash`），由 `check_palette.py` 与 `scripts/check-act-frames.ts` 联合校验；场景代码严禁硬编码十六进制色值，必须引用 `PAPER_INK.*` 或 `PALETTE.*`。
   - **纸卡内同样严格执行零汉字（`on_screen_terms: "en"`）**，仅放英文文献标题、定理公式、手绘几何与极简英文标注。

---

## 铁律 5：锁定英文 `Orus` 声线、一手真源与 CS229 Master 时长规范

1. **全系列统一英文学者原声（CS229 & MiniMax-M4 及新课）**：
   - **Backend / Location**：Vertex AI（`backend: "vertex"`, `location: "global"`）
   - **Model / Voice**：`gemini-3.8-flash-tts` + **`gemini:Orus`**（`audio_language: "en"`、`subtitle_language: "zh"`、`subtitle_mode: "external"`、`on_screen_terms: "en"`；移除任何中文 `tts_style`，复用经过 CS336 全 17 讲验证的自然学者英语讲授人设）。
   - **100% 一手真源逐字锚定（LLM 严禁自由发挥编造）**：CS229 逐集 100% 锚定 Stanford Online Autumn 2018 英文原录（`local/transcripts/<slug>/<slug>-2018.en.txt`）与官方完整讲义 `local/sources/cs229/main_notes.pdf` / `main_notes.txt`；严禁编造课堂外故事、鸡汤过渡或推测数字。
2. **Stanford CS229 Master Edition 时长锁定（Option A · 对齐 CS336 40–48 分钟深度）**：
   - **`cs229-l02..l20` + `cs229-d01`（6 幕 × 10 镜 = 60 镜）**：锁定 **`42–46 分钟`**（`duration_minutes: [38.0, 50.0]`，单镜约 **105–118 英文词**，全片约 **6,300–7,000 英文词** @ ~155 wpm），完整展开 Andrew Ng 全部黑板推导、几何直觉与真实课堂问答。
   - **`cs229-l01`（5 幕 × 8 镜 = 40 镜）**：锁定 **`30–34 分钟`**（单镜约 **115–125 英文词**，全片约 **4,600–5,000 英文词** @ ~155 wpm）。
3. **声音质检、Cloud STT 词钟与 L08 克制配乐**：
   - 永久开启 `act_audio.py verify-boundaries <slug> --verify-stt`（拦截 `>= 1.40s` `[TTS-GLITCH-SILENCE]` 声码器崩坏、Prompt-Leak 与 `#449` 错切）；
   - 词钟统一走 `pipeline/cloud_align.py <slug> --mode stt --backend vertex`（严禁任何本地 Whisper / PyTorch ASR 模型）；
   - Lyria 3 L08 克制纯器乐配乐（成片约 `-16.7 LUFS`，`3.0s` 提问思考窗净余量 `>= 18 dB`）；
   - 后置外挂双语字幕经 `pipeline/subtitles.py build <slug> --backend vertex --workers 3 --soft-mux ...` 生成 `.zh.srt` / `.en.srt` / `.zh.vtt` / `.zh.ass` 并 1s 无损软封装 `mov_text`（0 覆盖断档 + 跨词敏感拼接核查）。

---

## 铁律 6：零 Swap 本地优先交付（严禁 GCS 上传）与一次过审签核

1. **零 Swap 低负载原生 Skia 出片**：
   - 统一使用 `--engine native --low-priority --native-workers 3 --no-subtitles`（底层 `systemd-run --user --scope -p CPUWeight=15 -p IOWeight=15 -p MemorySwapMax=0 -p MemoryHigh=4G -- nice -n 19 ionice -c 3`；复杂组合任务写独立 `.sh`，严禁 `bash -c "...$VAR..."`）。
   - 本机 `/tmp` 为内存盘（tmpfs），一切 `TMPDIR`、渲染缓存与审片抽帧 PNG 必须放 NVMe `local/tmp/`，审毕即删。
2. **Local-Only Render Delivery Policy（严禁上传 GCS）**：
   - 所有渲染成品母片（`local/renders/<slug>/<slug>-40m-full-bgm.mp4`）与外挂字幕 sidecars（`.zh.srt` / `.en.srt` / `.zh.vtt` / `.zh.ass`）**一律本地保留于 `local/renders/<slug>/`**（绝不进 Git，**严禁上传至任何 Google Cloud Storage `gs://` 存储桶**）。
   - 仅当用户明确要求云端分享时，方可通过 `pipeline/drive_folder.py` 按需上传至对应课程 Google Drive 目录（如 `CS229-Renders`）。
3. **One-Pass Review Signoff 五步闭环与 OPEN PR 停审红线**：
   - 呈报用户前必须完成：① 确定性门禁全绿（`lecture.py check`、`verify-boundaries --verify-stt`、`check_palette.py`、`check_guardrails.py --strict-sub-coverage --strict-gold`、`unittest`、`rebuild-font.py`、`typecheck`、`check:frames`）；② `ffprobe` 硬核验（`1920x1080@60fps`、`start_time=0`、`AV Δ <= 1ms`、`mov_text` 完整）；③ NVMe `local/tmp/` 1080p 关键帧目视审查 + `60-frame static-shimmer = 0` 核验；④ 终版 MP4 实耳抽听；⑤ 推送分支并保持 **OPEN PR**（标 `stage:approved`），**绝不未经用户确认合并进 `main`**。
