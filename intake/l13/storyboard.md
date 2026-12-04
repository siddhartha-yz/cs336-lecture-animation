# L13 分镜 · 训练数据从哪来：一个网页怎样走进语言模型

> **全片设计规格（对标 L08 / L09 Act 1 黄金样板）**
> - **核心叙事线索**：追踪一份原始网页从在线活服务器一路穿越抓取、版权审查、HTML 抽取、规则/分类器筛洗、合成改写直到严密许可溯源的完整生命链。一根 `#FFD43B` 亮金计量括线始终锁定当前环节的统计口径（文档、字节、词元、读入量或逐作品权利），杜绝混用分母与偷换单位。
> - **舞台与材质规范**：`1920×1080` 纯黑 `#000000` 暗底琉璃舞台（3B1B 16+1 高对比色板）。A 类无字数据体（漏斗流、保留柱、分布条、去重脉冲）采用 `fillOpacity: 0.78~0.92` + `1–1.5px #FFFFFF` 锐边；B 类载字容器（服务器、快照、规则闸、分类器、语料库）采用直角通透琉璃 `fillOpacity: 0.32~0.40` + `2px` 饱和色边 + `#FFFFFF` 纯白字；次要对象降为 `0.18`。零圆角卡片、零 3D 立方体、零汉字描边动画。
> - **版面安全区与字体**：核心装置占安全区宽 `62%–86%`、高 `52%–78%`，底沿严守 `y ≤ 890`，`y = 930–1060` 专留中文字幕。中文用 Noto Serif CJK SC、英数用 Computer Modern / Latin Modern；坐标与标签 `≥ 20px`、文献出处 `≥ 18px`；每镜配 **3 组 `中文 · English` 双语锚点**随口播词首轮替显影。
> - **声画帧钟与思考窗**：全片 84 镜严格绑定 `voice-manifest.json` 60fps 整数帧与 `intake/l13/word-timings.json` 词首节拍（误差 `≤ ±9f`）。7 处 `kind: "question"` 提问镜（`#07/#19/#29/#43/#55/#64/#77`）口播期间严禁挂载或旋转圆弧，尾音落定后保留末句问号字幕与最后姿态，挂载 `#FFD43B` 金色倒计时圆弧独走 `180f`（`3.0s`）再揭晓。
> - **文献暖纸调度（全片 2 处，间隔 37 镜 ≈ 18+ 分钟 ≥ 5 分钟）**：仅在第 **18** 镜（Act 2.6 `four_factors` · `17 U.S.C. § 107`）与第 **56** 镜（Act 5.8 `cited_pages` · `Touvron et al., 2023`）短暂切入 `#F2F1EC` 浅米白文献暖纸切面（`1px #C8C6BE` 直角细框、深色油墨短引自排版、右下角 `≥ 18px` 署名不上图号），读完退纸回黑；其余 82 镜全为纯黑 `#000000` 暗底琉璃。

---

## Act 1 · 谁把互联网变成了一份文件 · From Live Service to Snapshot

> 原录 `[00:00:04–00:14:20]` · 第 1–12 镜。全幕 12 镜均为纯黑 `#000000` 暗色琉璃舞台（不进暖纸）；第 7 镜为提问镜（挂 `180f` 金色思考窗）；核心装置占安全区宽 62%–86%、高 52%–78%，每镜严格配 3 组 `中文 · English` 双语锚点。

1. **`recipe_missing`**（Act 1.1 · `prose`）
   - **视觉装置**：纯黑舞台展开 `Llama 3 Technical Report` 三栏披露对照表（占安全区 86% 宽、72% 高，右下角 `18px` 宋体标 `Dubey et al., 2024 · Llama 3`）：左栏 `Architecture` 与中栏 `Training Procedures` 通体点亮 `#2EC492` 绿勾，唯独右栏 `Training Data` 化作深黑遮蔽槽，只留一句含糊短语 `"a variety of data sources"`，下方亮出两枚保密大锁——`Competitive Edge` 与 `Copyright Liability`。
   - **双语锚点**：架构流程公开数据成谜 · Open Weights, Opaque Data | 一句多种来源含糊带过 · "A Variety of Data Sources" | 商业壁垒与版权诉讼风险 · Competition & Legal Risk

2. **`curation_labor`**（Act 1.2 · `prose`）
   - **视觉装置**：左右分屏呈现人工智能数据劳动的形态迁移（占安全区 86% 宽、72% 高）：左屏旧范式 `Pre-Foundation: Hand-Labeling Examples` 退暗；右屏铺开一条宽阔的 `#29ABCA` 长尾清理矩阵 `Long-Tail Curation & Cleaning`，左侧 `Architecture / Kernels` 仅容少数人并肩，右侧长尾数据工位成排并行亮起，解释为何前沿实验室数据部门极为庞大。
   - **双语锚点**：从逐条标样转长尾治理 · From Labels to Curation | 数据清洗天然易并行摊开 · Long-Tail Effort Parallelizes | 实验室数据团队规模庞大 · Large Dedicated Data Teams

3. **`three_diets`**（Act 1.3 · `prose`）
   - **视觉装置**：构建三阶段漏斗式食谱演进台（占安全区 86% 宽、74% 高，右下角 `18px` 宋体标 `OLMo 2 · Dolmino · Tulu 3`）：自左向右体量逐级收窄、纯度色泽由深青跃升为亮金——`1. Pretraining (Web / Papers / Proofs)` → `2. Mid-Training (High-Quality / Long Context / Synthetic)` → `3. Post-Training (Chat / Code / Safety / RL)`；阶段界线以虚线呈现凸显实战模糊性。
   - **双语锚点**：三大阶段体量缩纯度升 · Volume Shrinks, Quality Rises | 预训中训后训三段食谱 · Pre / Mid / Post-Training | 全开源 OLMo 2 透视全链 · Full Transparency in OLMo 2

4. **`long_document`**（Act 1.4 · `number`）
   - **视觉装置**：展示随课代码中的中期长上下文适配装置（占安全区 86% 宽、74% 高，右下角 `18px` 宋体标 `Chen et al., 2023 · LongLoRA`）：上方亮红提示 `Full Attention = O(L²)` 令从头长训代价高昂；中央 `Llama 2 7B` 上下文窗口游标自 `4K` 丝滑拉长至 `#FFD43B` `100K Tokens`，左侧注入两路长文源 `PG-19 (Books)` 与 `Proof-Pile (Math)`，配合 `Shifted Sparse Attention + Position Interpolation`。
   - **双语锚点**：全注意力平方开销高昂 · Quadratic Full Attention | 窗口自四千延展至十万 · Llama 2 7B: 4K → 100K | 借书库与数学长文适配 · PG-19 Books & Proof-Pile

5. **`tasks_become_requests`**（Act 1.5 · `prose`）
   - **视觉装置**：演绎既有任务升级为指令模板的转换车间（占安全区 86% 宽、72% 高，右下角 `18px` 宋体标 `Super-NaturalInstructions · Flan 2022`）：左侧大批经典自然语言数据集排入转换槽，逐一套上亮青 `#19B5FE` 声明式指令外壳——`Super-NaturalInstructions (1,600+ Tasks)` 扩增至 `Flan 2022 (1,800+ Tasks)`，并排挂出 `Zero-Shot`、`Few-Shot`、`Reasoning Chains` 三类提示形态。
   - **双语锚点**：旧任务包装成声明指令 · Tasks Wrapped as Prompts | 千六至千八任务大合集 · 1,600+ to 1,800+ Tasks | 混入零样本与分步推理 · Zero/Few-Shot & Reasoning

6. **`who_wrote_the_turn`**（Act 1.6 · `reveal`）
   - **视觉装置**：四柱不同来源与不同单位的对话/指令清单台（占安全区 86% 宽、74% 高）：并排亮出四张高对比标签且用亮金括线严防单位混淆——`Alpaca: ~52K Synthetic Instructions (text-davinci-003)`、`Vicuna / ShareGPT: ~70K Multi-Turn Conversations`、`Llama 2 Chat: 27,540 Vendor Annotations`、`WildChat: 1M Real User Logs`，点明来源与计数单位截然不同。
   - **双语锚点**：合成指令与多轮对话异源 · Synthetic vs Shared Chats | 五万二指令不等七万对话 · 52K Items ≠ 70K Dialogs | 人工精标与真实日志并行 · Vendor Labels & WildChat

7. **`train_on_internet`**（Act 1.7 · `question`）
   - **视觉装置**：纯黑舞台左右对峙展开经典误解拆穿台（占安全区 86% 宽、74% 高）：左侧是闪烁动态的活网站集群 `Live Internet Servers & Apps`，右侧是顺序读取静态字节流的 `GPU Training Loop (Disk Files)`；中间横亘大片漆黑问号断崖，顶部悬停金色大问号 `Why Doesn't "Train on the Entire Internet" Type-Check?`。口播完全落音后定格画面，挂载并旋转 `180f`（`3.0s`）金色倒计时圆弧。
   - **双语锚点**：走廊口号训遍整个互联网 · "Trained on Entire Internet" | 活服务器对静态磁盘文件 · Live Servers vs Static Disk | 中间究竟横亘哪些环节？ · What Bridges Web to Files?
   - **思考窗**：口播期间不挂载、不转动圆弧。尾音结束后才起 `180f`（`3.0s`）`#FFD43B` 金色倒计时圆弧；保留末句问号字幕与最后姿态，满 180f 再揭晓。

8. **`snapshot_between`**（Act 1.8 · `reveal`）
   - **视觉装置**：金色圆弧收束瞬间，断崖中央稳稳落下一座三段式工程桥梁（占安全区 86% 宽、74% 高）：左侧 `Live Web Servers (HTTP Responses)` → 中央 `#FFD43B` `Web Crawler (Seed Links → Fetch)` → 右侧定格为 `#29ABCA` `Frozen Static Snapshot on Disk → Clean Text Files`；下方小注区分 `Live Web Training = RL Agent ≠ Standard Pretraining`。
   - **双语锚点**：活网交互属于强化学习 · Live Web = RL, Not Pretrain | 爬虫先将活网定格快照 · Crawler Freezes Snapshot | 再经清洗化作静态语料 · Parse Snapshot Into Text

9. **`beyond_a_link`**（Act 1.9 · `prose`）
   - **视觉装置**：纯黑舞台立起两堵挡在爬虫前方的架构高墙（占安全区 86% 宽、72% 高）：左墙 `1. Dynamic Deep-Web Apps (Discord)`，裸 URL 撞上按钮、表单与动态脚本无法直取；右墙 `2. Auth & Paywalls (Facebook / X / LinkedIn / NYT)`，铁锁紧闭仅向平台自有方开放，清晰界定公网爬虫的物理盲区。
   - **双语锚点**：动态应用隐藏于深网中 · Dynamic Apps in Deep Web | 网址不再完整代表内容 · URL ≠ Full Content Spec | 登录付费墙仅限平台自用 · Walled Gardens & Paywalls

10. **`polite_requests`**（Act 1.10 · `prose`）
    - **视觉装置**：在无登录墙的公开网页前方升起三道同心防护闸门（占安全区 86% 宽、74% 高）：第一闸 `#29ABCA` `Norms: robots.txt`（列出 `OAI-SearchBot`、`ClaudeBot` 等君子协定名单）；第二闸 `#FFD43B` `Technical: Cloudflare / CAPTCHA / IP Block / Rate Limit`；第三闸 `#F25C3B` `Legal: Terms of Service & Copyright Licenses`，层层分明。
    - **双语锚点**：首道礼仪防线 robots.txt · Voluntary robots.txt Norms | 技术拦截人机验证与限速 · CAPTCHA, IP & Rate Limits | 服务条款与底层版权许可 · Terms of Service & Rights

11. **`shrinking_access`**（Act 1.11 · `number`）
    - **视觉装置**：重绘 `Consent in Crisis` 历年封禁陡升曲线（占安全区 86% 宽、74% 高，右下角 `18px` 宋体标 `Longpre et al., 2024`）：横轴跨过 `2016 → 2024`，至 `2023` 初曲线平稳低走，越过 `Mid-2023` 亮金垂线后 `#E84C5C` 完全禁爬曲线猛然昂起，在核心追踪切片上逼近 `~50%`；右侧小警牌展示 `Read the Docs` 过载告警，体现失控爬虫对网站运维的真实伤害。
    - **双语锚点**：2023 年中起封禁骤然陡升 · Sharp Spike After Mid-2023 | 追踪核心切片禁爬近五成 · Tracked Slices Near ~50% | 狂刷服务器推高站长成本 · Bots Hammer Site Hosts

12. **`free_to_find`**（Act 1.12 · `prose`）
    - **视觉装置**：纯黑舞台切出互联网阴影角对照台（占安全区 84% 宽、72% 高）：左侧暗红节点标出 `Shadow Libraries (LibGen / Anna's Archive)` 借海外镜像绕开付费墙；中央一道醒目亮金分隔线标出 `Technically Downloadable ≠ Legally Cleared for Training`，顺势将视角推入第二幕版权法阵地。
    - **双语锚点**：影子图书馆绕开付费墙 · Shadow Libraries Bypass Paywalls | 海外镜像躲避下架禁令 · Offshore Mirror Evasion | 免费下得到不等合法用 · Downloadable ≠ Legally Free

---

## Act 2 · 有了副本，能拿它做什么 · Permission and Fair Use

> 原录 `[00:14:20–00:32:17]` · 第 13–24 镜。本幕仅在第 18 镜（Act 2.6 `four_factors`）切入全片第一处 `#F2F1EC` 浅米白文献暖纸切面（`17 U.S.C. § 107`），其余 11 镜均为纯黑 `#000000` 暗色琉璃舞台；第 19 镜为提问镜（挂 `180f` 金色思考窗）；核心装置占安全区宽 62%–86%、高 52%–78%，每镜严格配 3 组 `中文 · English` 双语锚点。

13. **`copy_in_hand`**（Act 2.1 · `prose`）
    - **视觉装置**：纯黑舞台展开知识产权四大柱廊（占安全区 86% 宽、72% 高）：`Patents`、`Trademarks`、`Trade Secrets` 退暗作衬，唯独 `#FFD43B` `Copyright Law` 通体高亮；下方时间轴串联 `1709 Statute of Anne` → `1976 US Copyright Act`，中央铭牌写明立法初衷 `Incentivize Creation of Intellectual Goods`。
    - **双语锚点**：合礼抓回仍须过版权关 · Polite Crawl Still Faces Law | 版权领衔文本知识产权 · Copyright Leads IP for Text | 根本宗旨激励智力创作 · Incentivize Intellectual Goods

14. **`facts_and_quicksort`**（Act 2.2 · `prose`）
    - **视觉装置**：左右分屏划出两条清脆的版权边界红线（占安全区 86% 宽、74% 高）：左屏对比 `Alphabetical Phone Book (Raw Facts — Not Copyrightable)` vs `Creative Arrangement`；右屏对比 `Quicksort Algorithm (Abstract Idea — Free)` vs `Your Specific Written Code (Concrete Expression — Protected)`，概念一秒透彻。
    - **双语锚点**：纯粹事实汇编不受保护 · Raw Facts Not Copyrightable | 保护具体表达不垄断思想 · Expression, Not the Idea | 快排思想开放代码受保护 · Algorithm Free, Code Protected

15. **`fixed_not_filed`**（Act 2.3 · `reveal`）
    - **视觉装置**：对比 `Patents` 与 `Copyright` 的极简确权门槛台（占安全区 86% 宽、72% 高）：左侧 `Patent` 堆满高额费用与漫长审批条；右侧 `1976 Act Copyright` 只需在键盘上敲下原创文本并固定于载体（网页/磁盘）瞬间点亮 `#2EC492` 版权盾牌——`Automatic on Fixation!`，底部清晰分列 `$65 Registration Fee (Only Needed to Sue in Court)`。
    - **双语锚点**：作品一经固定自动获权 · Automatic Upon Fixation | 无需花重金登记或申请 · Zero Filing Needed to Own | 起诉时仅须六十五元登记 · $65 Filing Only to Sue

16. **`public_domain`**（Act 2.4 · `prose`）
    - **视觉装置**：纯黑舞台横向延展一条漫长保护期时间轴（占安全区 86% 宽、72% 高）：右侧现代公网区域几乎整片亮起 `#F25C3B` 徽标 `Modern Web = Copyrighted by Default`；沿时间轴向左跨过数十年法定保护期届满线，落入左侧 `#2EC492` 敞开绿洲 `Public Domain (Expired Copyright · Free for Everyone)`，映照百年传世典籍。
    - **双语锚点**：当代网页默认全受保护 · Modern Web Copyrighted | 法定期满步入公有领域 · Expiration → Public Domain | 平衡创作激励与公共利益 · Balancing Creators & Public

17. **`permission_has_terms`**（Act 2.5 · `prose`）
    - **视觉装置**：从版权高墙前劈开两条合法通行道（占安全区 86% 宽、74% 高）：左道 `Path A: Licenses` 细分为双轨——上轨 `#2EC492` `Creative Commons (2001): Wikipedia / OpenCourseWare / Khan Academy`（自愿免费开放），下轨 `#FFD43B` `Paid Deals: Reddit / Shutterstock / Stack Overflow`；右道虚框预热 `Path B: Fair Use (§ 107)`。
    - **双语锚点**：知识共享架起开放桥梁 · Creative Commons Bridge | 巨头亦签付费商业授权 · Paid Platform Licensing Deals | 许可与合理使用双轨并行 · License vs Fair Use Paths

18. **`four_factors`**（Act 2.6 · `prose`）
    - **视觉装置**：镜首切入全片第一处 `#F2F1EC` 浅米白文献暖纸切面（`1px #C8C6BE` 细框，深色油墨自排版法条短语 `"the purpose and character of the use"` 与 `"the nature of the copyrighted work"`，右下角 `18px` 宋体仅署 `17 U.S.C. § 107`，不上图号）；退纸回纯黑舞台后，四枚悬浮琉璃天平盘均衡展开——① `Purpose & Character`、② `Nature of Work`、③ `Amount & Substantiality`、④ `Market Effect`，标明 `Holistic Weighing — Not a 3-of-4 Switch`。
    - **双语锚点**：版权法第 107 条四要素 · 17 U.S.C. § 107 Four Factors | 目的性质取量市场全盘衡 · Purpose / Nature / Amount / Market | 综合权衡非机械打勾器 · Holistic, Not Mechanical

19. **`index_or_substitute`**（Act 2.7 · `question`）
    - **视觉装置**：纯黑舞台重现 `Authors Guild v. Google (Google Books)` 经典对峙（占安全区 86% 宽、74% 高）：左侧百万册受版权保护实体书经扫描进入后台 `Full-Text Search Index`，右侧前台屏幕仅吐出极短几行检索片段 `Tiny Search Snippets` 而非完整章节；中央悬停金色大问号 `Why Did Courts Treat Search Indexing Differently From Republishing?`。口播完全落音后定格画面，挂载并旋转 `180f`（`3.0s`）金色倒计时圆弧。
    - **双语锚点**：谷歌扫描百万版权图书 · Google Scans Millions of Books | 后台建索引前台仅显片段 · Index Backend, Tiny Snippets | 法院为何区别于盗版传播？ · Why Not a Book Substitute?
    - **思考窗**：口播期间不挂载、不转动圆弧。尾音结束后才起 `180f`（`3.0s`）`#FFD43B` 金色倒计时圆弧；保留末句问号字幕与最后姿态，满 180f 再揭晓。

20. **`books_search`**（Act 2.8 · `reveal`）
    - **视觉装置**：金色圆弧收束瞬间，天平稳稳落向 `#2EC492` `Transformative Search Tool · No Market Substitute`（占安全区 86% 宽、74% 高，右下角 `18px` 宋体标 `Authors Guild v. Google, 2d Cir. 2015`）：时间线标出十一年诉讼终审胜诉，右侧亮起一条延伸虚线连向当代 AI 实验室的转换性训练抗辩 `Statistical Learning of World Patterns ≠ Re-Hosting`。
    - **双语锚点**：转换检索工具非市场替代 · Transformative, Not Substitute | 十一年诉讼终裁合理使用 · 11-Year Fair Use Precedent | 成为大模型训练重要援引 · Key Precedent for AI Labs

21. **`beyond_matching_strings`**（Act 2.9 · `prose`）
    - **视觉装置**：打破机器学习圈的「字符串重叠」迷思台（占安全区 86% 宽、72% 高）：左区亮红叉否定 `Copyright ≠ Pure Verbatim N-Gram Overlap`；右区展开两张清晰反例——`Characters & Plots (e.g., Harry Potter): Protected Without Exact Words` 与 `Creative Parody: Close Mimicry Still Favors Fair Use`，点明版权活在语义与经济学里。
    - **双语锚点**：版权绝非单纯逐字重叠 · Not Just N-Gram Overlap | 角色与剧情同样受保护 · Plots & Characters Protected | 戏仿虽近却偏合理使用 · Parody Favors Fair Use

22. **`complaint_and_copy`**（Act 2.10 · `prose`）
    - **视觉装置**：纯黑舞台并排点亮语言模型面临的四处法律痛点指示灯（占安全区 86% 宽、74% 高）：① `Mere Act of Copying to Disk`；② `Factor 4: Undercutting Original Writer's Market`；③ `Separate Platform ToS (e.g., YouTube No-Scraping)`；④ `NYT v. OpenAI (2023, Pending): Alleged Near-Verbatim News Outputs`。
    - **双语锚点**：落盘复制本身即涉权利 · Copying Itself Carries Risk | 抢占原作市场触碰第四项 · Market Harm Weighs Heavily | 纽约时报诉 OpenAI 仍在推进 · NYT Suit (2023) Pending

23. **`training_and_library`**（Act 2.11 · `number`）
    - **视觉装置**：双案并列剖析 2025 标志性联邦裁定（占安全区 86% 宽、74% 高，右下角 `18px` 宋体标 `Bartz v. Anthropic · Kadrey v. Meta (2025)`）：左卡 `Bartz v. Anthropic` 绿勾标 `Training & Buying/Scanning Physical Books = Fair Use`，红警标 `Pirated Shadow Library Copies = Illegal → $1.5B Settlement (~$3,000/Book)`；右卡 `Kadrey v. Meta` 区分训练裁定与 BT 种子传播争议，底部高亮 `Narrow Rulings ≠ Blanket License`。
    - **双语锚点**：购书扫描与训练获认可 · Training & Bought Scans Upheld | 盗版入库引发十五亿和解 · Piracy → $1.5B (~$3K/Book) | 现有判例窄化非万能免责 · Narrow Rulings, Not Blanket

24. **`license_clock`**（Act 2.12 · `prose`）
    - **视觉装置**：动态时间轴演绎「中途更换许可」问题（占安全区 84% 宽、72% 高）：一根 `#FFD43B` 竖直闸刀 `License Change Date` 切开 `Reddit` 持续涌入的帖子长流——左侧 `Historical Posts (Under Prior License)` 保留旧授权色，右侧源源不断冒出的 `Fresh New Posts Every Minute` 全部转为红锁 `New Restrictions Apply`，顺势推进第三幕网页爬取实操。
    - **双语锚点**：旧条款下旧文仍循旧约 · Prior Snapshot Under Old Terms | 活跃平台每刻生新内容 · New Posts Created Constantly | 改签条款拧紧未来水龙头 · New Terms Block Fresh Data

---

## Act 3 · 同一网页，两种训练文本 · From Response to Text

> 原录 `[00:32:17–00:45:07]` · 第 25–36 镜。全幕 12 镜均为纯黑 `#000000` 暗色琉璃舞台（不进暖纸）；第 29 镜为提问镜（挂 `180f` 金色思考窗）；核心装置占安全区宽 62%–86%、高 52%–78%，每镜严格配 3 组 `中文 · English` 双语锚点。

25. **`shared_crawl`**（Act 3.1 · `prose`）
    - **视觉装置**：纯黑舞台左右对照两条网页采集路线（占安全区 84% 宽、72% 高）：左侧前沿大厂点亮私有通道 `In-House Private Crawlers (Full Control)`；右侧向全社区敞开 `#29ABCA` 公共基石 `Common Crawl (Nonprofit Since 2007)`，为学术界与开源界托起共享网页原始底座。
    - **双语锚点**：大厂多自建私有爬虫 · Frontier Labs Run Own Crawlers | 公共抓取自 2007 开源共享 · Common Crawl Since 2007 | 省去行星级爬虫基建成本 · Shared Open Web Foundation

26. **`overlapping_months`**（Act 3.2 · `number`）
    - **视觉装置**：横向展开多份重叠的月度快照琉璃片（占安全区 86% 宽、74% 高）：标出 `~3–5B Pages / Recent Monthly Crawl` 与单份代表快照 `~2B Pages / 372 TB Text (No Images)`，片间重叠阴影清晰标示跨月复抓；下方并列校准尺提醒 `Site "300B Cumulative" ≠ Unique URLs` 与远方巨标 `Google Index ≥ 100 PB`。
    - **双语锚点**：单份代表快照三百七二 TB · ~2B Pages / 372 TB Text | 跨月快照存在大量重叠 · Monthly Crawls Overlap | 三千亿累计非独立网址数 · 300B Total ≠ Unique URLs

27. **`frontier_queue`**（Act 3.3 · `prose`）
    - **视觉装置**：动态演示分布式网络爬虫图遍历引擎（占安全区 86% 宽、74% 高）：左端 `Seed URLs` 进入 `Frontier Queue`，弹出地址经上百并发工作节点抓取网页并把新外链回推入队；外围环绕四枚精密控制阀——`Priority`、`robots.txt`、`Polite Delay`、`Revisit Cadence (News vs Static)`。
    - **双语锚点**：种子队列驱动广度遍历 · Seed Queue Graph Traversal | 跨上百台机器并行抓取 · Parallel Multi-Machine Crawl | 策略管礼貌优先级与重访 · Priority, Politeness & Revisit

28. **`address_collisions`**（Act 3.4 · `prose`）
    - **视觉装置**：纯黑舞台上下双图拆解「网址不等于内容身份」（占安全区 86% 宽、72% 高）：上图 `1 URL → Many Contents`（同一地址随 Cookie/状态吐出不同页面）；下图 `Many URLs → 1 Identical Content`（镜像站与追踪参数把同一篇文章反复复制落盘），标出 `Hidden Duplication Starts at Crawl Time`。
    - **双语锚点**：网址只是投递地址非身份 · URL ≠ Content Identity | 同址随状态回不同内容 · Same URL, Different State | 镜像多址指向同一正文 · Many URLs, Exact Duplicate

29. **`which_archive`**（Act 3.5 · `question`）
    - **视觉装置**：纯黑舞台并排摆出 Common Crawl 提供的两座巨型数据箱（占安全区 86% 宽、74% 高）：左箱体量庞大标 `#FFD43B` `WARC (Raw HTTP Response + Full HTML)`；右箱轻巧现成标 `#19B5FE` `WET (Pre-Extracted Plain Text)`；上方悬停金色大问号 `Train Straight on WET or Re-Extract From Raw WARC?`。口播完全落音后定格画面，挂载并旋转 `180f`（`3.0s`）金色倒计时圆弧。
    - **双语锚点**：WARC 保存原始网页响应 · WARC: Raw HTTP & HTML | WET 提供现成有损纯文本 · WET: Pre-Extracted Text | 该用现成文本还是重抽？ · Use WET or Re-Extract WARC?
    - **思考窗**：口播期间不挂载、不转动圆弧。尾音结束后才起 `180f`（`3.0s`）`#FFD43B` 金色倒计时圆弧；保留末句问号字幕与最后姿态，满 180f 再揭晓。

30. **`warc_wet`**（Act 3.6 · `reveal`）
    - **视觉装置**：金色圆弧收束瞬间，放大镜切开两份同一网页的抽出文本对照（占安全区 86% 宽、74% 高，右下角 `18px` 宋体标 `DataComp-LM`）：左侧 `Default WET` 残留大片 `#E84C5C` 菜单栏与页脚噪声且丢掉正文层级；右侧经 `Trafilatura` / `Resiliparse` 直抽 `Raw WARC` 吐出 `#2EC492` 整洁正文，下游表现柱条清晰胜出。
    - **双语锚点**：WET 属有损转换残留噪声 · WET Is Lossy & Noisy | 自抽 WARC 显著提升模型 · Trafilatura / Resiliparse Win | 正文抽取是高杠杆环节 · High-Leverage Parsing Lever

31. **`encyclopedia_selection`**（Act 3.7 · `number`）
    - **视觉装置**：打开高纯度宝地一号 `Wikipedia (Since 2001)`（占安全区 86% 宽、74% 高）：中央环绕 `~67M Articles Across 300+ Languages` 璀璨星环；下方三道金色编辑准绳闸门——`No Original Research`、`Mandatory Citations (Including Offline Books)`、`Notability Bar`，右侧点亮核心贡献曲线 `Small Core of Prolific Editors + Anti-Vandalism Bots`。
    - **双语锚点**：多语种约六千七百万词条 · ~67M Multilingual Articles | 严守引文显著与无原创 · Citations & Notability Rules | 少数高产编辑与防破坏护航 · Core Editors & Bots

32. **`snapshot_can_lag`**（Act 3.8 · `reveal`）
    - **视觉装置**：演绎 `Carlini et al.` 维基定时转储投毒时间轴（占安全区 86% 宽、74% 高，右下角 `18px` 宋体标 `Carlini et al., 2023`）：顶部标示礼貌取数原则 `Download Periodic Dumps — Never Crawl`；下方时间线上，攻击者在 `Dump Trigger` 前数分钟注入红毒片段，虽很快被在线回滚修复，可已发出的静态压缩包却永久封印了那块红毒，证明须审具体版本。
    - **双语锚点**：定期下载整包切忌爬虫 · Use Periodic Dumps | 掐准转储前夕篡改词条 · Edit Right Before Dump | 在线回滚快照仍留毒文 · Frozen Dump Keeps Poison

33. **`repo_and_events`**（Act 3.9 · `prose`）
    - **视觉装置**：展开高纯度宝地二号 `GitHub (Since 2008)` 立体目录结构（占安全区 86% 宽、72% 高）：中央打破单文件幻想 `A Repo Is Not a Flat File`，层层展开 `Directory Tree`、`Commit History`、`Issues`、`Pull Requests`、`Review Comments`；右下标注宽松许可 `MIT / Apache` 与派生拷贝带来的重度代码重复。
    - **双语锚点**：代码锤炼通用逻辑推理 · Code Boosts Reasoning | 仓库是目录与协作立体网 · Tree, Commits, Issues & PRs | 拷贝派生造成大量代码重 · Forks Create Heavy Dupes

34. **`archive_of_events`**（Act 3.10 · `prose`）
    - **视觉装置**：双通道获取开源软件数据架构图（占安全区 86% 宽、72% 高）：上通道 `Source Trees` 经 `Software Heritage Foundation` 汇集 `GitHub + GitLab + Bitbucket` 完整源码仓库；下通道 `Collaboration Stream` 由 `GH Archive` 按小时完整归档评论、PR 与评审事件流，彻底告别蛮力抓网页。
    - **双语锚点**：软件遗产跨平台归档源码 · Software Heritage Source Trees | GH Archive 按小时录事件 · Hourly GitHub Event Stream | 捕获真实开发与调试过程 · Captures Real Dev Process

35. **`paper_is_not_text`**（Act 3.11 · `number`）
    - **视觉装置**：拆箱高纯度宝地三号 `arXiv (Since 1991 · ~3M Submissions)`（占安全区 86% 宽、74% 高）：单篇论文裂变为三枚清晰构件——① `Structured Metadata (Permissive)`、② `Compiled PDF (Messy Formula Parse)`、③ `Optional LaTeX Source (Clean Multi-File)`；右侧亮出 `Official Bulk Download` 与清晰逐篇 `Creative Commons` 许可标签。
    - **双语锚点**：三百万前沿论文三种载体 · ~3M Papers: Meta / PDF / LaTeX | 选 PDF 还是源码影响巨大 · PDF Parsing vs LaTeX Source | 官方批量下载且许可清晰 · Bulk Access & Clear Licenses

36. **`permissions_per_item`**（Act 3.12 · `prose`）
    - **视觉装置**：纯黑舞台承接课堂双提问收尾第三幕（占安全区 86% 宽、72% 高）：左槽预留 `Synthetic Data → Generally Usable (Audit Provenance in Act 7)`；右槽放大 `Billions of Crawled Pages` 中暗藏的几枚版权书红点，亮出坦率警牌 `Impossible to Manually Audit Every Site in a Web Crawl`，顺势推入第四幕历史语料配方演进。
    - **双语锚点**：合成数据可用但须溯源 · Synthetic Usable, Audit Later | 巨型抓取难逐站排盗版 · Can't Audit Billions of Sites | 逼出更审慎的筛选与准入 · Leads to Careful Curation

---

## Act 4 · 用什么当好文本的参照 · Votes, Likelihoods and Rules

> 原录 `[00:45:07–00:54:05]` · 第 37–48 镜。全幕 12 镜均为纯黑 `#000000` 暗色琉璃舞台（不进暖纸）；第 43 镜为提问镜（挂 `180f` 金色思考窗）；核心装置占安全区宽 62%–86%、高 52%–78%，每镜严格配 3 组 `中文 · English` 双语锚点。

37. **`bert_reads_books`**（Act 4.1 · `prose`）
    - **视觉装置**：纯黑舞台切入 2018 年 `BERT` 经典双源配方台（占安全区 86% 宽、72% 高，右下角 `18px` 宋体标 `Devlin et al., 2018 · Zhu et al., 2015`）：`Wikipedia` 与 `BookCorpus` 并列喂入 BERT；溯源箭头反向追查 `BookCorpus → Smashwords (Free Self-Published Ebooks)`，最终盖上红章 `Later Taken Down (ToS Violation)`，呼应前文。
    - **双语锚点**：BERT 仅靠百科加图书起步 · BERT: Wikipedia + Books | 图书源于免费自出版抓取 · Scraped Free Smashwords | 后因违约下架印证红线 · Removed Later Over ToS

38. **`book_sequence`**（Act 4.2 · `prose`）
    - **视觉装置**：口径对齐尺与序列结构跃迁对照台（占安全区 86% 宽、74% 高）：上方严格分列不同统计口径——`Zhu et al. (2015): 11,038 Books / 985M Words` vs `BERT Subset: 800M Words`（不混写成 token）；下方对比旧范式 `1BW: Shuffled Isolated Sentences` 跃升至新范式 `BERT: Continuous Multi-Paragraph Documents`。
    - **双语锚点**：严分原始书库与 BERT 用量 · 11,038 Books vs 800M Words | 告别打乱孤立单句旧时代 · Beyond Isolated Sentences | 喂入连续长文档学连贯性 · Continuous Document Context

39. **`reddit_points`**（Act 4.3 · `number`）
    - **视觉装置**：演示 `GPT-2 · WebText (2019)` 众包点赞代理机制（占安全区 86% 宽、74% 高，右下角 `18px` 宋体标 `Radford et al., 2019 · GPT-2`）：左侧 `Reddit Posts` 经 `#FFD43B` 门槛闸 `≥ 3 Karma Upvotes` 过筛，金色箭头穿过外链精准抓回右侧目标网页（明确标出 `Votes on Reddit → Text From Linked Pages`），汇成 `~8M Documents · 40 GB WebText`。
    - **双语锚点**：借 Reddit 三赞筛选外链 · Reddit Posts ≥ 3 Karma | 抓的是外链目标非评论区 · Linked Destination Pages | 攒出八百万篇四十 GB 语料 · ~8M Docs / 40 GB WebText

40. **`openwebtext_trace`**（Act 4.4 · `prose`）
    - **视觉装置**：在未公开的灰锁 `WebText` 旁平行点亮开源复刻链 `OpenWebText`（占安全区 84% 宽、72% 高）：`Retrace Reddit Links → Extract Text → English Filter → Near-Dedup`；底部铺开贯穿第四幕的三大质量参照尺悬念位：`1. Crowd Upvotes`、`2. Statistical LM`、`3. Explicit Rules`。
    - **双语锚点**：社区顺外链复刻开源版 · OpenWebText Replication | 抽正文筛英语加近似去重 · Extract, English & Dedup | 核心命题寻找好文本标尺 · Finding a Quality Proxy

41. **`ccnet_languages`**（Act 4.5 · `prose`）
    - **视觉装置**：展开 `CCNet (2019)` 多语种三段流水线（占安全区 86% 宽、74% 高，右下角 `18px` 宋体标 `Wenzek et al., 2019 · CCNet`）：`Raw Common Crawl` 依次穿过——① `Normalize & Paragraph Dedup`、② `fastText Language ID`（分流英语、乌尔都语等数十语种槽）、③ `Automated Statistical Quality Scoring`，告别英语专属手工规则。
    - **双语锚点**：专为多语种与低资源打造 · Built for Low-Resource Langs | 规范化段落去重加判语种 · Paragraph Dedup + fastText | 摆脱脆弱的纯英语手工法 · Beyond English-Only Hacks

42. **`wiki_as_reference`**（Act 4.6 · `reveal`）
    - **视觉装置**：特写放大 `CCNet` 第三步核心机制（占安全区 86% 宽、74% 高）：用目标语种 `Wikipedia` 训练轻量 `KenLM 5-Gram LM`，将其化作金色困惑度滤网扫过海量网页池——高困惑度杂乱网页被剔除，低困惑度「类维基」正文顺利通关，右侧柱条显示 `CCNet + Common Crawl` 明显超越单用 `Wikipedia` 训练的 BERT。
    - **双语锚点**：维基五元模型作统计标尺 · Wikipedia KenLM 5-Gram | 按困惑度留类维基网页 · Keep Wikipedia-Like Pages | 体量扩张表现超越纯百科 · Outperforms Wiki-Only BERT

43. **`rule_instead`**（Act 4.7 · `question`）
    - **视觉装置**：纯黑舞台并列摆开前两种路线——左槽 `Reddit Upvotes`、中槽 `Wikipedia 5-Gram LM`，右侧切入 `Google T5 · C4 (2019)` 空心金框（占安全区 86% 宽、74% 高）：面对浑浊的 `Raw Common Crawl`，T5 团队果断对前两种方法摆手，中央悬停金色大问号 `How Did C4 Clean Common Crawl With Zero Models & Zero Upvotes?`。口播完全落音后定格画面，挂载并旋转 `180f`（`3.0s`）金色倒计时圆弧。
    - **双语锚点**：跳过社交点赞与打分模型 · No Upvotes, No Scoring LM | 面对浑浊原始网页抓取 · Raw Crawl Mostly Junk | C4 凭何手雕出清洁语料？ · How Did C4 Clean the Crawl?
    - **思考窗**：口播期间不挂载、不转动圆弧。尾音结束后才起 `180f`（`3.0s`）`#FFD43B` 金色倒计时圆弧；保留末句问号字幕与最后姿态，满 180f 再揭晓。

44. **`line_and_page`**（Act 4.8 · `reveal`）
    - **视觉装置**：金色圆弧收束瞬间，展开 `C4` 明文启发式四道透明铁闸（占安全区 86% 宽、74% 高，右下角 `18px` 宋体标 `Raffel et al., 2019 · C4`）：① `End-of-Line Punctuation`（砍导航菜单）；② `Line & Page Length`（并列标明 T5 原文 `≥3 words/line, ≥5 sents/page` 与随课笔记 `≥5 words, ≥3 sents`）；③ `Drop Bad Words & Boilerplate`；④ `English Confidence ≥ 0.99`。
    - **双语锚点**：规则精准落到每行每页 · Line & Page Level Rules | 标点行长句数清掉导航栏 · Strip Menus & Boilerplate | 英语置信门槛高达零点九九 · English Confidence ≥ 0.99

45. **`brace_cost`**（Act 4.9 · `prose`）
    - **视觉装置**：放大镜聚焦 C4 规则表里一行红色意外杀手 `Drop Any Page Containing "{"`（占安全区 86% 宽、74% 高，右下角 `18px` 宋体标 `Dodge et al., 2021`）：本意清除杂乱 JavaScript 的闸刀顺手把整片宝贵源代码全部拦在门外！右侧同步弹出 `Dodge et al.` 成品域名解剖条，显现 `Wikipedia` 与海量 `Patents` 占据显眼份额。
    - **双语锚点**：删花括号本意清前端脚本 · Drop "{" to Strip JS | 误把海量源代码一刀切净 · Silently Wiped Out Code | 审计揭露大量专利文献 · Audit Reveals Patent Bulk

46. **`c4_yield`**（Act 4.10 · `number`）
    - **视觉装置**：构建同分母 `C4` 提纯漏斗（占安全区 86% 宽、74% 高）：顶部倒入单次 `2019-04 Common Crawl` 原始池 `1.4T Tokens`，经过四道规则闸后底部汇出 `#2EC492` `156B Clean Tokens (806 GB)`，亮金百分比标出 `~11% Retained`；底部与 `40 GB WebText` 柱条并列对照，凸显 `~20×` 规模飞跃。
    - **双语锚点**：一点四万亿提纯剩一千五百六 · 1.4T → 156B Clean Tokens | 单快照保留率约百分之十一 · ~11% Retention (806 GB) | 体量达到 WebText 二十倍 · ~20× Larger Than WebText

47. **`missing_links`**（Act 4.11 · `number`）
    - **视觉装置**：纯黑舞台左右对拼覆盖率实测柱（占安全区 84% 宽、72% 高）：右侧原版 `OpenAI WebText` 高柱立在 `40 GB`；左侧用同一份 `≥ 3 Karma` 外链清单横扫整整 `12 Common Crawl Snapshots` 却只捞回 `#FFD43B` `17 GB`，中间亮起红色落差括号 `Missing Pages → Common Crawl Is Incomplete`，提醒绝非全网完整镜像。
    - **双语锚点**：十二份快照回捞外链页 · 12 CC Dumps vs Reddit Links | 仅复原十七 GB 对原版四十 · 17 GB vs 40 GB Original | 实证公共抓取并非全网镜像 · Proves CC Is Incomplete

48. **`gpt_three_mixture`**（Act 4.12 · `prose`）
    - **视觉装置**：展开 `GPT-3 (2020)` 五合一带权混合配比盘（占安全区 86% 宽、74% 高，右下角 `18px` 宋体标 `Brown et al., 2020 · GPT-3`）：五条库存柱明确标出 `Filtered CC (~570 GB / 410B)`、`WebText2 (19B)`、`Books1 (12B)`、`Books2 (55B)`、`Wikipedia (3B)`（库存和 `~499B` ≠ 实际训练读入 `300B`），两套图书标出灰雾问号 `Mystery Book Corpora`，并点亮 `Quality Classifier + Fuzzy Dedup`，推门切入第五幕。
    - **双语锚点**：五源混合配权训练三千亿 · 5-Source Mix, 300B Read | 分类器加模糊去重筛网页 · Classifier + Fuzzy Dedup | Books1 与 Books2 至今成谜 · Books1 & Books2 Mystery
---

## Act 5 · 一本书怎样传进下一代语料 · How Datasets Inherit Sources

> 原录 `[00:54:05–01:04:37]` · 第 49–60 镜。本幕仅在第 56 镜（Act 5.8 `cited_pages`）切入全片第二处也是最后一处 `#F2F1EC` 浅米白文献暖纸切面（`Touvron et al., 2023`，距第 18 镜相隔 37 镜 ≈ 18+ 分钟 ≥ 5 分钟），其余 11 镜均为纯黑 `#000000` 暗色琉璃舞台；第 55 镜为提问镜（挂 `180f` 金色思考窗）；核心装置占安全区宽 62%–86%、高 52%–78%，每镜严格配 3 组 `中文 · English` 双语锚点。

49. **`pile_volunteers`**（Act 5.1 · `prose`）
    - **视觉装置**：纯黑舞台铺开 `The Pile (2020)` 二十二源星群拼接盘（占安全区 86% 宽、74% 高，右下角 `18px` 宋体标 `Gao et al., 2020 · The Pile`）：由 `EleutherAI` Discord 志愿者协作点亮 `825 GB / ~275B Tokens` 总铭牌，环绕高亮核心板块：`Pile-CC`、`PubMed Central (~5M)`、`arXiv`、`GitHub`、`Wikipedia`、`IRC`、`Philosophy`、`Books`。
    - **双语锚点**：志愿者协作打造二十二源 · 22 Curated Open Sources | 总量八百二十五 GB 语料 · 825 GB / ~275B Tokens | 医学论文代码聊天一网打尽 · PubMed, arXiv, GitHub & IRC

50. **`what_is_available`**（Act 5.2 · `prose`）
    - **视觉装置**：聚焦 `The Pile` 中独一份的邮件槽 `Enron Email Dataset`（占安全区 84% 宽、72% 高）：左侧锁闭的灰色现实云标 `Private Everyday Emails (Never Public)`，右侧孤零零亮起一束聚光灯打在 `~500K Emails / 150 Enron Executives (2002 Investigation)`，旁附幽默分布警牌 `Weird Distribution for Everyday Email — Simply What Existed!`。
    - **双语锚点**：现实私人邮件极少公开 · Private Emails Stay Hidden | 只能收录安然调查五十万封 · ~500K Enron Collapse Emails | 数据集受限于恰好可得源 · Skewed by What Exists

51. **`books_split`**（Act 5.3 · `reveal`）
    - **视觉装置**：左右分岔剧烈对比 `The Pile` 的两套图书上游（占安全区 86% 宽、74% 高）：左轨 `#2EC492` 绿灯标 `Project Gutenberg (1971) → PG-19 (Published Before 1919 · Copyright Cleared)`；右轨 `#E84C5C` 红警追踪 `Books3 (~196K Contemporary Books) ← Bibliotik Shadow Library` 并盖红印 `Taken Down · Legal Lightning Rod`。
    - **双语锚点**：古登堡与 PG-19 严查公版 · Gutenberg & PG-19 (<1919) | Books3 溯源影子图书馆 · Books3 (~196K) ← Bibliotik | 两套书源法律命运天壤别 · Opposite Legal Provenance

52. **`questions_on_the_web`**（Act 5.4 · `prose`）
    - **视觉装置**：展示 `Stack Exchange (Since 2008)` 原生问答金矿（占安全区 86% 宽、72% 高）：中央呈现课堂代码所引短题名样例 `"Is he not ... vs. is not he ..."` 搭配结构化 `Q → A + Upvote Metadata` XML 节点；底端亮出点睛认知 `Pretraining Web Already Contains Natural Q&A Examples`。
    - **双语锚点**：网页原生自带问答形态 · Natural Q&A on the Web | 自带得票元数据便于筛选 · Upvote Metadata for Filtering | 官方 XML 转储无须硬爬 · Official Downloadable XML

53. **`massiveweb_rules`**（Act 5.5 · `prose`）
    - **视觉装置**：打开 DeepMind `Gopher (2021)` 的 `MassiveText` 配方盒（占安全区 86% 宽、74% 高，右下角 `18px` 宋体标 `Rae et al., 2021 · Gopher`）：左侧灰锁槽标 `Books / News / GitHub (Source Undisclosed)`；右侧全透明展开 `MassiveWeb` 四道可控规则闸——`English`、`Heavy Dedup`、`SafeSearch`、`Manual Rules (≥80% Alphabetic Words)`，凸显可控规则派阵营。
    - **双语锚点**：Gopher 详录网页清洗规则 · Thorough MassiveWeb Docs | 至少八成词须含字母字符 · ≥80% Alphabetic Words Rule | 偏爱透明可控手工规则派 · Manual Control Over Black-Box

54. **`text_on_disk`**（Act 5.6 · `number`）
    - **视觉装置**：建立铁面双栏账目尺杜绝单位混淆（占安全区 86% 宽、74% 高）：左侧巨型硬盘仓储柱立在 `#19B5FE` `MassiveText Inventory on Disk: 10.5 TB`；右侧金色实际读入槽仅取其中一小截 `#FFD43B` `Gopher Training Read: 300B Tokens (~12% of Available Pool)`，大括号醒目标出 `Storage Inventory ≠ Actual Training Budget`。
    - **双语锚点**：硬盘总库存高达十点五 TB · 10.5 TB Storage Warehouse | 实际训练只读入三千亿词 · Trained on 300B (~12%) | 严分库存体积与训练读量 · Inventory ≠ Read Budget

55. **`which_wikipedia`**（Act 5.7 · `question`）
    - **视觉装置**：纯黑舞台切入 `LLaMA 1 (2023)` 分类器十字路口（占安全区 86% 宽、74% 高）：左侧旧方案 `CCNet` 直接拿 `Wikipedia Articles` 作正例，旁标痛点 `Too Stylized & Stiff`；右侧伸出两条虚线触角悬停金色大问号 `How Did LLaMA 1 Keep Wikipedia's Editorial Taste Without Stiff Encyclopedia Style?`。口播完全落音后定格画面，挂载并旋转 `180f`（`3.0s`）金色倒计时圆弧。
    - **双语锚点**：维基词条文风过于刻板 · Wiki Articles Too Stylized | LLaMA 1 仍借用百科品位 · Keeping Editorial Quality | 如何取其眼光去其刻板？ · How Did LLaMA 1 Adapt It?
    - **思考窗**：口播期间不挂载、不转动圆弧。尾音结束后才起 `180f`（`3.0s`）`#FFD43B` 金色倒计时圆弧；保留末句问号字幕与最后姿态，满 180f 再揭晓。

56. **`cited_pages`**（Act 5.8 · `reveal`）
    - **视觉装置**：金色圆弧收束瞬间，亮金括线跳到维基词条底部的外部参考链接 `Pages Cited by Wikipedia → Positive Examples`！随后镜中短暂切入全片第二处也是最后一处 `#F2F1EC` 浅米白文献暖纸切面（`1px #C8C6BE` 细框，深色油墨自排版原摘要短语 `"using publicly available datasets exclusively"`，右下角 `18px` 宋体仅署 `Touvron et al., 2023`，不上图号）；退纸回黑后，红色溯源线从 LLaMA 1 配方的 `Books3` 直线回指 `Bibliotik`，点破为何此后巨头对数据集体沉默。
    - **双语锚点**：拿维基引用外页当正例 · Wikipedia-Cited Pages = Pos | 摘要宣称仅用公开数据集 · "Publicly Available Exclusively" | Books3 引爆诉讼令业界沉默 · Books3 Fallout Silenced Labs

57. **`recipe_travels`**（Act 5.9 · `number`）
    - **视觉装置**：绘制下游数据配方族谱传染树（占安全区 86% 宽、74% 高）：`LLaMA 1 Recipe (~1.2T–1.4T, Unreleased)` → `Together RedPajama v1 (Open Repro · Inherited Books3, Later Stripped)` → `Cerebras SlimPajama (627B Deduped)`；右下另辟独立虚线框明确区隔 `RedPajama v2 (84 Dumps / ~30T — Separate Raw Pool)`。
    - **双语锚点**：开源复刻继承原配方隐患 · RedPajama v1 Inherited Books3 | 去重精炼得六千亿瘦身版 · SlimPajama: 627B Deduped | 二代为三十万亿独立大池 · v2 (~30T) Is Separate Pool

58. **`web_alone`**（Act 5.10 · `number`）
    - **视觉装置**：构建 `Falcon · RefinedWeb (2023)` 纯网页极简漏斗（占安全区 86% 宽、74% 高，右下角 `18px` 宋体标 `Penedo et al., 2023 · RefinedWeb`）：左侧将图书与专用小源淡暗推开，打出旗号 `Web Data Alone Can Rival Mixes`；主管道串联 `Raw WARC → Trafilatura → Gopher Rules (No ML Filter) → 5-Gram MinHash` → `5T Total (~600B Released)`。
    - **双语锚点**：单靠精洗网页挑战多源混 · RefinedWeb: Pure-Web Bet | 避开模型筛改用规则与去重 · Rules + 5-Gram MinHash | 五万亿总量公开六千亿 · 5T Total / ~600B Released

59. **`fineweb_passes`**（Act 5.11 · `number`）
    - **视觉装置**：升级为 `Hugging Face · FineWeb (2024)` 巨型开源流水线（占安全区 86% 宽、74% 高，右下角 `18px` 宋体标 `Penedo et al., 2024 · FineWeb`）：`95 Common Crawl Dumps` 依次流过 `Extraction` → `English p(en) > 0.65` → `Ablated Rules` → `Fuzzy Dedup` → `PII Masking (Emails / Public IPs)` → 汇成璀璨 `#2EC492` `15T Tokens`（旁挂衍生子集 `FineWeb-Edu`），底部时间标尺映照 `40 GB → 15T` 五年巨变。
    - **双语锚点**：横扫九十五份公共快照 · 95 Common Crawl Dumps | 英语门槛零点六五加脱敏 · p(en)>0.65 & PII Masking | 开源巨库飙升至十五万亿 · 15T Open Corpus (+ Edu)

60. **`dolma_mixed_sources`**（Act 5.12 · `prose`）
    - **视觉装置**：呈现 `AI2 · Dolma (3T Tokens)` 透明多源大合集及清洗分工台（占安全区 86% 宽、74% 高，右下角 `18px` 宋体标 `Soldaini et al., 2024 · Dolma`）：左列源箱并列 `CC`、`C4`、`The Stack`、`Gutenberg`、`Wiki`、`Pushshift Reddit (2005–2023)`、`PeS2o (40M Papers)`；右列四枚独立模块各司其职——`Model Lang-ID`、`Rule Quality`、`Bloom Filter Dedup`、`Rules + Jigsaw Toxicity`，顺势转入第六幕模型过滤革命。
    - **双语锚点**：三万亿多源透明合集 · Dolma: 3T Open Mix | 收录学术论文与 Reddit 档 · PeS2o (40M) & Pushshift | 四类清洗工具严格分工 · Lang / Rules / Bloom / Toxicity

---

## Act 6 · 两百四十万亿词元，留下哪些 · What Survives the Filter

> 原录 `[01:04:37–01:11:00]` · 第 61–72 镜。本幕全 12 镜均为纯黑 `#000000` 暗色琉璃舞台（不进暖纸）；第 64 镜为提问镜（挂 `180f` 金色思考窗）；核心装置占安全区宽 62%–86%、高 52%–78%，每镜严格配 3 组 `中文 · English` 双语锚点。

61. **`hold_training_fixed`**（Act 6.1 · `prose`）
    - **视觉装置**：纯黑舞台搭起 `DataComp-LM (DCLM)` 受控科学擂台（占安全区 86% 宽、72% 高，右下角 `18px` 宋体标 `Li et al., 2024 · DCLM`）：右侧用亮金锁死 `Fixed Model Architecture + Fixed Training Budget`，左侧轮番插拔竞争的数据清洗管线，标志着开源界正式转向 `Model-Based Quality Filtering = New Norm`。
    - **双语锚点**：锁死架构与算力公平比数据 · Hold Model & Compute Fixed | 模型式质量筛选终成主流 · Learned Filtering Becomes Norm | DCLM 基线语料广为采用 · Widely Adopted Open Baseline

62. **`pool_not_budget`**（Act 6.2 · `number`）
    - **视觉装置**：纯黑舞台以极具压迫感的满幅深蓝巨槽呈现 `DCLM-pool: 240 Trillion Unfiltered Tokens`（占安全区 86% 宽、74% 高）：巨槽内部绝大部分被灰暗杂波与垃圾模板占据，凸显 `Raw Volume Is No Longer the Bottleneck — Carving Out Gold Is the Real Game`。
    - **双语锚点**：原始未筛大池两百四十万亿 · DCLM-pool: 240T Raw Tokens | 原始体量早已不是瓶颈 · Raw Volume Not the Bottleneck | 核心决战精准淘出高质金沙 · Carving Out Valuable Slice

63. **`before_the_score`**（Act 6.3 · `prose`）
    - **视觉装置**：将 `240T` 巨槽接入四级前置结构化漏斗（占安全区 86% 宽、74% 高）：`1. Clean WARC Extraction` → `2. Fast English Language ID` → `3. Heuristic Trash Rules` → `4. Aggressive Near-Dedup`，最后端留出一道待点亮的金色终极闸门 `5. Learned Quality Classifier`。
    - **双语锚点**：WARC 抽取先清底层结构 · Clean WARC Text First | 语种规则去重三级前置筛 · Lang-ID, Rules & Near-Dedup | 清完显性垃圾再进分类器 · Classifier Cuts Final Layer

64. **`choose_positive`**（Act 6.4 · `question`）
    - **视觉装置**：纯黑舞台特写放大轻量级线性分类器训练台 `fastText Classifier`（占安全区 86% 宽、74% 高）：右侧负例槽先落位，左侧正例槽里先前两代老牌方案 `Wikipedia Articles` 与 `Wikipedia Citations` 退居角落，中央正例槽亮起空心金框悬停大问号 `What Unexpected Pair of Positive Sources Did DCLM Pick to Beat Every Heuristic?`。口播完全落音后定格画面，挂载并旋转 `180f`（`3.0s`）金色倒计时圆弧。
    - **双语锚点**：训练极速线性质量分类器 · Train fastText Classifier | 超越传统维基词条与外链 · Beyond Wikipedia Proxies | DCLM 究竟选了哪对奇兵正例？ · What Positive Pair Won?
    - **思考窗**：口播期间不挂载、不转动圆弧。尾音结束后才起 `180f`（`3.0s`）`#FFD43B` 金色倒计时圆弧；保留末句问号字幕与最后姿态，满 180f 再揭晓。

65. **`positive_pair`**（Act 6.5 · `reveal`）
    - **视觉装置**：金色圆弧收束瞬间，两枚极具反差感的正例徽章跃入正例槽合计 `200K Positives`（占安全区 86% 宽、74% 高）：左徽章 `#29ABCA` `OpenHermes 2.5 (GPT-4 Instruction Responses)` + 右徽章 `#FFD43B` `Reddit ELI5 (Lucid Everyday Explanations)`；右侧受控下游评测柱条瞬间全面压倒既有手工规则管线。
    - **双语锚点**：二十万正例双源奇兵合璧 · 200K Positives Combined | 指令集配通俗科普问答 · OpenHermes 2.5 + Reddit ELI5 | 受控评测横扫旧手工管线 · Crushes Earlier Heuristics

66. **`negative_is_relative`**（Act 6.6 · `prose`）
    - **视觉装置**：绘制二维特征空间相对决策超平面（占安全区 86% 宽、74% 高）：右侧蓝群落为 `200K Negatives: Random RefinedWeb`（旁标温和澄清 `Not Trash — Strong Average Web!`），左侧金群落为 `OpenHermes + ELI5`；一道鲜明 `#FFD43B` 线性决策界将空间切开，箭头指向 `Relative Boundary Steers Toward Clear Instruction & Explanation`。
    - **双语锚点**：负例随机抽自精洗 RefinedWeb · 200K RefinedWeb Negatives | 并非把网页当成劣质垃圾 · Not Trash, Just Baseline | 分类器学的是相对质量边界 · Learns Relative Boundary

67. **`what_survives`**（Act 6.7 · `number`）
    - **视觉装置**：全景展示 `DCLM` 极限压缩漏斗收口（占安全区 86% 宽、74% 高）：顶端宽幅 `240T Raw Pool` 骤然收窄为底端一道熠熠生辉的细金束 `3.8T DCLM-Baseline`；清晰并列两项口径——`Pipeline Chart Read: ~1.4%` 与 `Rounded Token Ratio: 3.8/240 ≈ 1.58%`，右侧亮起黄灯悬念 `>98% Discarded → Enough Tokens for 15T–36T Runs?`。
    - **双语锚点**：两百四十万亿骤缩三点八 · 240T → 3.8T Baseline | 狠丢逾九成八换极高单效 · >98% Dropped (~1.4%–1.58%) | 触发超长训练数据枯竭忧 · Triggers Scale Supply Worry

68. **`more_than_a_cutoff`**（Act 6.8 · `prose`）
    - **视觉装置**：切入 `NVIDIA · Nemotron-CC (2024)` 的反问舞台（占安全区 86% 宽、72% 高，右下角 `18px` 宋体标 `NVIDIA, 2024 · Nemotron-CC`）：左侧展示激进筛法倒掉约 `~90%+` 网页的红色废料堆，右侧立起 `15T` 与 `36T` 旗舰超长预算高塔，中央亮起醒目命题 `Don't Just Filter Harder — Preserve & Upgrade Volume!`。
    - **双语锚点**：激进筛法丢弃约九成以上 · Aggressive Filters Drop ~90%+ | 旗舰长训亟需更多不重复词 · Flagship Runs Need More Tokens | 从单纯狠筛转向扩容提纯 · Preserve & Upgrade Volume

69. **`two_classifiers`**（Act 6.9 · `prose`）
    - **视觉装置**：拆解 `Nemotron-CC` 抽取与双分类器组合引擎（占安全区 86% 宽、74% 高）：入口改用 `#29ABCA` `jusText` 保留更多有效正文；中央双轨汇聚——上轨 `Nemotron-340B-Instruct (Edu Scores) → Distilled Fast Student Classifier`，下轨 `Proven DCLM Classifier`，双器联手避免单一狭隘盲区。
    - **双语锚点**：换用 jusText 保住正文体量 · jusText Preserves More Text | 教师模型蒸馏教育分类器 · 340B Teacher → Fast Student | 联合 DCLM 形成双器合璧 · Ensemble With DCLM Filter

70. **`rewrite_not_drop`**（Act 6.10 · `reveal`）
    - **视觉装置**：上下双轨演绎 `Nemotron-CC` 预训练合成数据炼金术（占安全区 86% 宽、74% 高）：上轨 `Low-Scoring Noisy Page` 不再进垃圾桶，而是穿过 `#FFD43B` `LM Rephraser → Crisp Wikipedia-Style Prose`；下轨 `High-Scoring Page` 经 `#2EC492` `LM Task Generator` 裂变出 `Q&A Pairs`、`Summaries`、`Key-Info Extraction`，一页变多份高能信号。
    - **双语锚点**：低分杂乱页改述成百科风 · Rephrase Low-Score Pages | 高分精品页衍生问答摘要 · Generate Q&A & Summaries | 合成数据直入预训练主战场 · Synthetic Data in Pretraining

71. **`subset_not_sum`**（Act 6.11 · `number`）
    - **视觉装置**：用同心嵌套容器严格展示 `Nemotron-CC` 体积口径防加错（占安全区 86% 宽、74% 高）：外层亮青大方框为 `6.3T Total Nemotron-CC`（明显大于旁侧 `3.8T DCLM-Baseline`），内层嵌套一块发光亮金核心 `1.1T High-Quality Subset (Inside 6.3T — Not Added!)`，清晰标明下游强胜绩对应哪一切片。
    - **双语锚点**：总量六点三万亿大幅扩容 · 6.3T Total Nemotron-CC | 内含一点一万亿顶尖子集 · 1.1T Elite Slice Inside | 核查胜绩对应总池或切片 · Check Full Pool vs Subset

72. **`epochs_count_twice`**（Act 6.12 · `prose`）
    - **视觉装置**：终结第六幕的读入量口径警示台（占安全区 86% 宽、72% 高）：上方并列三根读入条——`Nemotron-CC (6.3T)`、`Llama 3 (15T Read)`、`Qwen 3 (36T Read)`；中央回环箭动画演示 `Same Corpus × 2 Epochs = 2× Reported Training Tokens`，底端定调 `No Universal Cutoff — Balance Volume & Quality`，推门切入第七幕代码与彻底溯源。
    - **双语锚点**：公开词元多为累计读入量 · Counts Measure Tokens Read | 同一语料读两轮账面翻倍 · 2 Epochs = 2× Token Count | 规模与纯度无放之四海阈 · No Universal Filter Cutoff

---

## Act 7 · 追到每条训练样本的来处 · Provenance to the Last Document

> 原录 `[01:11:00–01:21:56]` · 第 73–84 镜。本幕全 12 镜均为纯黑 `#000000` 暗色琉璃舞台（不进暖纸）；第 77 镜为提问镜（挂 `180f` 金色思考窗）；核心装置占安全区宽 62%–86%、高 52%–78%，每镜严格配 3 组 `中文 · English` 双语锚点。

73. **`stack_inventory`**（Act 7.1 · `number`）
    - **视觉装置**：纯黑舞台构建 `The Stack v1 (2022)` 开源代码采集漏斗（占安全区 86% 宽、74% 高，右下角 `18px` 宋体标 `Kocetkov et al., 2022 · The Stack`）：自上而下逐层标清精确单位——`2015–2022 Public Repo Index` → `137M Cloned Repositories` → `51B Raw Files` → 精确去重坍缩为 `#29ABCA` `5B Distinct Files`。
    - **双语锚点**：克隆一点三七亿开源仓库 · 137M Public Repositories | 五百一十亿文件含巨量复 · 51B Raw Code Files | 精确去重剩五十亿独立档 · 5B Distinct Files Remain

74. **`permissive_code`**（Act 7.2 · `prose`）
    - **视觉装置**：紧承 `5B Distinct Files` 穿过两道严密铁闸（占安全区 86% 宽、72% 高）：闸一 `#2EC492` `Permissive Open Licenses Only (MIT / Apache)` 筛除无许可代码；闸二 `#FFD43B` `MinHash + Jaccard Near-Dedup` 清理派生拷贝，最终落入 `3.1 TB Clean Permissive Code`（底注 `File Count Drop ≠ Saved Terabytes`）。
    - **双语锚点**：严筛 MIT 与 Apache 宽松许可 · Permissive Licenses Only | 模糊去重清派生与模板 · MinHash + Jaccard Dedup | 最终提纯三点一 TB 源码 · 3.1 TB Permissive Code

75. **`code_without_noise`**（Act 7.3 · `prose`）
    - **视觉装置**：升级展开 `StarCoder 2 · The Stack v2 (2024)` 全周期工程生态台（占安全区 86% 宽、74% 高，右下角 `18px` 宋体标 `Lozhkov et al., 2024 · The Stack v2`）：输入汇集 `Software Heritage Repos` + `GitHub Issues / Comments / PRs` + `Tech Docs`；五枚滤网依次踢出 `Binaries`、`Malware`、`Bot PRs`、`PII`，最后经 `Balanced Subsampling` 输出纯净工程流。
    - **双语锚点**：纳入源码议题评论与文档 · Repos, Issues, PRs & Docs | 剔除二进制病毒与机器人 · Strip Binaries, Malware & Bots | 隐私脱敏并做均衡抽样 · PII Removal & Subsampling

76. **`shared_ir`**（Act 7.4 · `reveal`）
    - **视觉装置**：亮眼展示 `The Stack v2` 小众编程语言迁移神技（占安全区 86% 宽、74% 高）：左侧宽广高资源语流 `C / Mainstream Languages` 与右侧细小低资源语流 `Nim` 双双经编译器向下汇聚至同一块璀璨 `#FFD43B` 共享底层基座 `LLVM Intermediate Representation (IR)`，随后将 `(Nim Source ↔ LLVM IR)` 成对打包送入模型，实现跨语言知识迁移。
    - **双语锚点**：冷门语言 Nim 公开样本稀缺 · Scarce Low-Resource Nim | 编译对齐共享底层 LLVM IR · Shared LLVM IR Bridge | 成对配齐跨语言迁移功力 · Paired Code + IR Transfer

77. **`how_much_context`**（Act 7.5 · `question`）
    - **视觉装置**：纯黑舞台展开一条网状 `GitHub Pull Request` 协作图（占安全区 86% 宽、74% 高）：中央高亮一条孤立的绿色改动行 `+ fix_bug(x)`，周围浮现三圈不同半径的虚线包围框——`1-Line Diff Only`、`± Few Neighboring Lines`、`Entire Surrounding File + Review Thread`；顶部悬停金色大问号 `When Linearizing a PR Diff, How Much Context Should You Include?`。口播完全落音后定格画面，挂载并旋转 `180f`（`3.0s`）金色倒计时圆弧。
    - **双语锚点**：拉取请求天生是非线性网 · PRs Are Non-Linear Graphs | 单行改动难学工程全貌 · 1-Line Diff Alone Is Blind | 展平序列化该裹多少上下文？ · How Much Context to Wrap?
    - **思考窗**：口播期间不挂载、不转动圆弧。尾音结束后才起 `180f`（`3.0s`）`#FFD43B` 金色倒计时圆弧；保留末句问号字幕与最后姿态，满 180f 再揭晓。

78. **`linearize_review`**（Act 7.6 · `reveal`）
    - **视觉装置**：金色圆弧收束瞬间，网状 PR 丝滑展平为一条极具秩序感的 `#29ABCA` 类 XML 线性词元带（占安全区 86% 宽、74% 高）：依次亮出 `<pr>` → `<file_context + diff_hunks>` → `<review_comment>` → `<review_status: changes_requested / approved>`，证明模型不仅学代码语法，更在学真实的软件评审协作流程。
    - **双语锚点**：裹入邻行或整文件上下文 · Wrap Neighboring Lines / File | 类 XML 序列化差异与评论 · XML-Like Structured Sequence | 习得真实软件评审协作流 · Learns Code Review Workflow

79. **`common_pile_admission`**（Act 7.7 · `prose`）
    - **视觉装置**：纯黑舞台猛然翻转准入闸门开关（占安全区 86% 宽、72% 高，右下角 `18px` 宋体标 `Common Pile Team, 2025`）：旧模式 `Scrape First → Appeal to Fair Use` 淡退，新模式 `#2EC492` 严守门闸亮起 `Default = NO · Admit ONLY Proven Public Domain or Open License`，开启全片最硬核的合规极限测试。
    - **双语锚点**：反转准入默认一票否决 · Invert Admission: Default No | 只收实证公版或开放许可 · Only Verified Open Rights | 检验彻底合规能走多远 · Testing Pure Open Frontier

80. **`eight_terabytes`**（Act 7.8 · `number`）
    - **视觉装置**：展开 `Common Pile v0.1 (8 TB)` 多维清白语料藏宝图（占安全区 86% 宽、74% 高）：八枚亮青与亮金琉璃块拼合成 `8 TB Strictly Vetted Open Text`——`The Stack v2 Code`、`Government Proceedings`、`Wikis`、`Open News`、`CC Academic Papers`、`Public Forums`、`Edu Resources`、`Public-Domain Books`，角标明确区分 `Common Pile (2025) ≠ The Pile (2020)`。
    - **双语锚点**：搜罗政府记录维基与论文 · Gov Records, Wikis & Papers | 严格核验拼出八 TB 语料 · 8 TB Strictly Vetted Text | 切莫混淆早期 The Pile · Common Pile ≠ The Pile

81. **`license_laundering`**（Act 7.9 · `prose`）
    - **视觉装置**：放大镜揭露开源数据集两大隐蔽雷区（占安全区 86% 宽、74% 高）：左雷区 `1. License Laundering`——非权利人随手往版权文件贴上假 `CC-BY` 贴纸；右雷区 `2. Collection Card ≠ Individual Works`——打开一个贴着宽松许可外标的 `Hugging Face / Dolma` 合集箱，里面赫然散落着多份无独立授权的红标单体文档。
    - **双语锚点**：提防伪贴开放标签洗白 · Beware License Laundering | 合集许可不等单体获授权 · Collection ≠ Item Rights | 开源卡片仍须深挖底层文档 · Audit Down to Every Work

82. **`synthetic_provenance`**（Act 7.10 · `prose`）
    - **视觉装置**：纯黑舞台演绎 Common Pile 毅然割舍合成数据的端到端溯源链（占安全区 84% 宽、72% 高）：`Unlicensed Copyrighted Corpus` → `MIT Open-Weight Teacher LM` → `Synthetic Outputs` 入口被 `#FFD43B` 严密护栏果断拦截（标出 `Forgoes Synthetic Data to Avoid Indirect Data Laundering`），守住彻底清白底线。
    - **双语锚点**：主动全面放弃合成文本 · Deliberately Skips Synthetic | 开源权重难证上游全清白 · MIT Weights Hide Upstream | 拒绝钻漏洞守住端到端溯源 · Rejects Indirect Laundering

83. **`open_corpus_results`**（Act 7.11 · `prose`）
    - **视觉装置**：呈现 `Common Pile` 实战评测阶梯定性对照图（占安全区 84% 宽、72% 高，不捏造未报精确分）：中央 `#29ABCA` `Common Pile Model` 稳稳超越左侧 2023 老将 `LLaMA 1 / MPT`，同时仍低于右侧更多词元加持的强劲 `Qwen` 家族，底部亮起开放展望 `Not the Final Word — More Open Mileage Ahead`。
    - **双语锚点**：稳压初代 LLaMA 与 MPT · Beats Older LLaMA 1 & MPT | 仍不敌海量词元 Qwen 强敌 · Still Trails Larger Qwen | 开放许可路线尚留深挖空间 · Not the Final Word Yet

84. **`closing_end`**（Act 7.12 · `prose`）
    - **视觉装置**：纯黑终章全景回望整条数据生命链（占安全区 86% 宽、72% 高）：`Live Services → Crawlers → Copyright & Licenses → Extraction → Filtering → Dedup → Model` 在深黑中次第点亮；中央浮现坦诚点睛句 `Data Doesn't Fall From the Sky — Still Messy & Vibe-Driven (Assignment 4 Research Frontier)`，随后右下温和亮起下讲预告牌 `Next · Lecture 14: Data II (Post-Training, Filtering & Deduplication)`，伴随尾音缓缓淡出。
    - **双语锚点**：数据从不凭空从天而降 · Data Doesn't Fall From Sky | 仍多凭经验直觉待突破 · Still Messy & Vibe-Driven | 下讲深挖后训练过滤去重 · Next: Data II & Deduplication
