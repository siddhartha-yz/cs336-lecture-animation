# 分镜 · L13（训练数据从哪来：一个网页怎样走进语言模型）

7 幕 × 12 镜，60 fps。英文 Orus 配音，中文字幕。沿同一份材料追来路：一对金色括线最初停在 Llama 3 未写明的来源处，后来框住收到的响应、筛中的文档、实际读入的词元，最后返回那个空位。括线每次只指一种对象；库存、训练读入量与作品权利各有自己的位置。

- **舞台与材质**：正文画布一律纯黑 `#000000`。下文颜色名取自 `PALETTE`，构图与材质遵循 `production/cs336-lecture-animation/references/VISUAL_CONSTITUTION_v2.md`。A 类无字数据体为高饱和实心几何（不透明度 0.86，1–1.5px 白边）；B 类载字容器为直角通透琉璃（0.36，2px 同色描边、纯白字）。green 为选入，coral 为排除，gold 为此刻所读的量；其余同级降至 0.18。轴线只用 axis。全程二维平面、无圆角；汉字整字轻微上浮淡入。
- **镜内与接点**：以同一对象、轴的零点或文本起行作参照，连续 2–4 镜传递姿态。位置与缩放走浮点缓动；非等比改形前 15f 先退内文，不对字体大小作插值。换装置按对应图元叠化（相邻帧总透明度差 <12），必要时走 24f 黑场，不设章门。稳定画面占安全区宽 55–86%、高 45–78%；图形止于 y=890，字幕使用 y=930–1060。中文用 Noto Serif CJK SC，英文和数学用 Latin Modern。轴签 ≥20px，出处 ≥18px；双语锚点依口播轮替，同屏非样本说明 ≤20 个汉字。
- **帧钟**：定轨后按 `intake/l13/voice-manifest.json` 取该镜实录 `row.frames`，按 `intake/l13/word-timings.json` 的 60 fps 词首帧触发动作和字幕，数值落在对应词首 ±9f 内；原视频时码只作定位。问句在 `f < row.frames` 不挂计时环，到 `f = row.frames` 才启动 `holdFrames = 180` 的金环（PALETTE.gold，#FFD43B），全窗保留最后一句问字幕，不提前揭晓。普通句一直覆盖到尾音。
- **仅两处暖纸**：镜 18（Act 2.6，美国版权法第 107 条）与镜 56（Act 5.8，初代 LLaMA 论文），以 `PALETTE.paper`（`#F2F1EC`）配 1px `#C8C6BE` 直边，窗外仍是黑场；仅短引自排，出处在右下，留读约 6–8 秒。按 160 词/分钟含先前思考窗，两镜约在 09:00 与 29:09 起；即使按 170 词/分钟、把两镜整镜都算作纸面，中间 37 镜的口播也超过 18 分钟。定轨约束以前次**退纸**到下次**入纸**为准，至少 18,000f / 300s。Act 1、3、4、6、7 全程黑底琉璃；Act 2、5 的其余镜亦为纯黑。

## Act 1 · 谁把互联网变成了一份文件 · From live service to snapshot · 原录 [00:00:04–00:14:20]

全幕纯黑 `#000000`，仅用实心数据体与深色琉璃。

1. **`recipe_missing`**（Act 1.1 · `prose`）
   - **视觉装置**：固定 Llama 3 的 B/blue 记录行，读头掠过 architecture、training，到 data 时停住；此行只留下透明内空与 A/gold 虚线括口。空位不填猜测的域名。
   - **双语锚点**：训练配方 · Recipe | 数据来源 · Sources

2. **`curation_labor`**（Act 1.2 · `prose`）
   - **视觉装置**：沿空位反向拉开 B/cyan 源名签，先显单项 label，再显 papers、code、web 三支。A/gold 括口沿支线依次落在选源、清理的接点；训练端位置不动。
   - **双语锚点**：人工标注 · Labeling | 语料整理 · Curation

3. **`three_diets`**（Act 1.3 · `prose`）
   - **视觉装置**：同一训练读头横穿三段 B/blue 料带；以 web、proofs、Dolmino、Tulu 3 为真实标签轮替入焦。A/green 选择括线逐段缩窄；base 固定在前两段之后，chat 在末端。
   - **双语锚点**：基座模型 · Base model | 对话模型 · Chat model

4. **`long_document`**（Act 1.4 · `number`）
   - **视觉装置**：承接中段料带，锁住 PG-19 文首，A/cyan 长度尺从 4K 向 100K 展开，B/blue 序列窗跟随右端。另在上方净空伸展边长为 n 的平面方阵，面积对应普通注意力的 n²。
   - **双语锚点**：上下文 · Context | 长文档 · Long document

5. **`tasks_become_requests`**（Act 1.5 · `prose`）
   - **视觉装置**：保持任务输入与目标输出两根基线，B/purple 提示框包入原任务；依次显 Super-NaturalInstructions、Flan。相同的 A/green 目标格不动，上方先添示例位置，再显推理步骤位置。
   - **双语锚点**：任务指令 · Task instruction | 示例 · Demonstration

6. **`who_wrote_the_turn`**（Act 1.6 · `reveal`）
   - **视觉装置**：固定 B/purple 的问、答两槽，只换槽后署名：Llama 2 接人工标注，Alpaca 接生成模型，ShareGPT 接已分享记录。WildChat 只连 prompt；A/gold 来源线在模型重答时换支，不展示用户聊天。
   - **双语锚点**：提问者 · Prompter | 回答者 · Respondent

7. **`train_on_internet`**（Act 1.7 · `question`）
   - **视觉装置**：保留 Reddit 端 B/cyan 服务名与训练端固定的第一格词元；中间金括口为空，A/gold 光点只到服务出口，不越空隙。落音前不挂环，f = row.frames 才启动 180f / 3.0s 金色倒计时环，保持最后一句问字幕。
   - **双语锚点**：在线服务 · Live service | 训练输入 · Training input

8. **`snapshot_between`**（Act 1.8 · `reveal`）
   - **视觉装置**：承上一镜原位揭开两条路；A/cyan 请求点沿链接铺开，另一支以 B/green 的 dump 整批入场，汇合在同一截取时刻。右端只接冻结的副本，在线端仍然更新。
   - **双语锚点**：定时副本 · Snapshot | 批量导出 · Dump

9. **`beyond_a_link`**（Act 1.9 · `prose`）
   - **视觉装置**：地址栏不动，B/blue 的 Discord、新闻页两条路径在表单与登录处停下；A/cyan 可见点仅进入已返回的页面。透过固定的截取框，比较站内记录与站外副本，留空未知内容。
   - **双语锚点**：交互页面 · Dynamic page | 登录 · Sign-in

10. **`polite_requests`**（Act 1.10 · `prose`）
   - **视觉装置**：固定 nytimes.com 根路径与请求方向；在 B/blue 文本窗只点亮 robots.txt、User-agent、Disallow 三个真实字段名，再把 A/coral 限流记号放在响应端。条款在独立图层接到用途端。
   - **双语锚点**：抓取约定 · robots.txt | 服务条款 · Terms of service

11. **`shrinking_access`**（Act 1.11 · `number`）
   - **视觉装置**：锁定 B/cyan 的同一组受查站点，A/gold 时间游标经过 2023 年中；以首次限制的先后显现收紧方向，不画未知比例。请求读头再转向 Read the Docs 的服务器一侧，显现谁承受负载。
   - **双语锚点**：访问限制 · Restrictions | 服务器负担 · Server load

12. **`free_to_find`**（Act 1.12 · `prose`）
   - **视觉装置**：让 B/purple 出处标签随书名槽前移，在可访问的一侧停稳；A/gold 括线沿复制路径走到用途关口，不发放许可标记。保留同一份副本，下一幕沿着它追权利。
   - **双语锚点**：影子图书馆 · Shadow library | 使用权限 · Permission

## Act 2 · 有了副本，能拿它做什么 · Permission and fair use · 原录 [00:14:20–00:32:17]

底色 `#000000`；仅镜 18 嵌文献纸面。

13. **`copy_in_hand`**（Act 2.1 · `prose`）
   - **视觉装置**：接上幕留下的 B/purple 副本，A/green 到达点停在访问端；金括线从服务器一侧转向作品署名一侧，原副本不挪位。依次掠过 copyright、patent，只让前者留焦。
   - **双语锚点**：作品 · Work | 原创表达 · Original expression

14. **`facts_and_quicksort`**（Act 2.2 · `prose`）
   - **视觉装置**：固定 B/cyan 的「姓名／号码」真实字段结构，不造私人号码；焦点从字段滑向排列次序。转为 quicksort 时锁住同一输入与有序输出，A/gold 分叉在不同实现处，区分算法与具体代码。
   - **双语锚点**：事实 · Facts | 表达 · Expression

15. **`fixed_not_filed`**（Act 2.3 · `reveal`）
   - **视觉装置**：B/blue 网页沿时间线在 fixed 处锁定，A/green 权利点即亮；保持页面与零点不变，后方另起 registration 支线，只与诉讼入口相接。原先空着的标记位置继续为空。
   - **双语锚点**：作品固定 · Fixation | 权利登记 · Registration

16. **`public_domain`**（Act 2.4 · `prose`）
   - **视觉装置**：固定 B/blue 的作品行，在两条无年数的期限线上分别移动 A/gold 期满游标。拿 Shakespeare 作品名作已入公有领域的端点，不为另一条作品线填写统一到期日期。
   - **双语锚点**：保护期限 · Term | 公有领域 · Public domain

17. **`permission_has_terms`**（Act 2.5 · `prose`）
   - **视觉装置**：在 B/purple 的 Wikipedia 作品行下展开署名条件，作品权利点保持点亮；A/green 许可范围括线转到 Google／Reddit、OpenAI／Shutterstock 两对签约方之间，不标未披露条款。
   - **双语锚点**：许可条件 · License terms | 署名 · Attribution

18. **`four_factors`**（Act 2.6 · `prose`）
   - **视觉装置**：纸面①：黑场中嵌入直角文献切面，自排法条短语 “the purpose and character of the use” 与 “the nature of the copyrighted work”，出处「17 U.S.C. § 107」。A/gold 细括线循声换行；回黑后以取用范围、市场两处接点补齐四项，不做加分表。
   - **双语锚点**：使用目的 · Purpose | 市场影响 · Market effect

19. **`index_or_substitute`**（Act 2.7 · `question`）
   - **视觉装置**：固定 B/cyan 的 Google Books 索引与同一书脊长度，A/gold 观察窗停在 snippet；全文读口仍为空，暂不标市场效果。f = row.frames 才挂载 180f / 3.0s 金色倒计时环，口播期间不转，保留最后问句。
   - **双语锚点**：检索片段 · Snippet | 替代阅读 · Substitution

20. **`books_search`**（Act 2.8 · `reveal`）
   - **视觉装置**：金环退，A/green 路径从 snippet 接向原书，读者要看完仍须到书本端；另一路的 B/coral 全文窗才连到替代端。索引和书长保持上一镜的坐标，出处在黑底标案名。
   - **双语锚点**：图书检索 · Book search | 原作市场 · Original market

21. **`beyond_matching_strings`**（Act 2.9 · `prose`）
   - **视觉装置**：以 Harry Potter 人物名作 B/purple 锚，A/cyan 字串重叠窗退去而人物关系仍留；再把同一观察窗移到复制、训练、输出三个不同位置。市场连线从输出侧绕行，不穿文本。
   - **双语锚点**：逐字复现 · Verbatim recall | 转换性使用 · Transformative use

22. **`complaint_and_copy`**（Act 2.10 · `prose`）
   - **视觉装置**：让 A/coral 括线先停在 B/blue 的「起诉／输出」两行，只标 2023 与案名，不重现报文。平移到 Bartz，观察窗倒着走到取得副本的一端；两案状态各留在自身行。
   - **双语锚点**：诉方主张 · Allegation | 副本来路 · Acquisition

23. **`training_and_library`**（Act 2.11 · `number`）
   - **视觉装置**：并列 purchased print 与 pirated copy 两条 B/blue 来源行，A/gold 路标在不同取得点落下；USD 1.5B 和每本约 3,000 美元 只接 Bartz 的和解端。Meta 独行、独案，市场与训练判定不涂成全局许可。
   - **双语锚点**：取得副本 · Acquisition | 和解 · Settlement

24. **`license_clock`**（Act 2.12 · `prose`）
   - **视觉装置**：固定 Reddit 内容到达线，A/gold 时间针跨过换约点时，只给后到一批换上新的 B/purple 条款签；旧批不重涂。收束到下一幕抓取队列的时间列。
   - **双语锚点**：采集日期 · Collection date | 适用条款 · Applicable terms

## Act 3 · 同一网页，两种训练文本 · From response to text · 原录 [00:32:17–00:45:07]

全幕纯黑 `#000000`，仅用实心数据体与深色琉璃。

25. **`shared_crawl`**（Act 3.1 · `prose`）
   - **视觉装置**：把上幕的采集日期贴到 B/blue 的 Common Crawl 档案脊；一列 A/cyan 响应点在截取时刻冻结，从同一行分流到两个实验读头。原站端只过一批。
   - **双语锚点**：公共抓取 · Common Crawl | 共享快照 · Shared snapshot

26. **`overlapping_months`**（Act 3.2 · `number`）
   - **视觉装置**：两条同宽月份窗口沿固定时间轴套叠，共同 URL 用 A/green 对齐，不画推定的交集比例。只在被指到的单份 B/blue 快照旁显 ≈2B pages 与 ≈372 TB。
   - **双语锚点**：单轮快照 · One crawl | 重访 · Revisit

27. **`frontier_queue`**（Act 3.3 · `prose`）
   - **视觉装置**：B/cyan 队首对准固定的 fetch 刻线；一个 A/gold 地址点出列，响应中发现的链接沿上方净空返回队尾。按 host 分开的等候轨依次放行，不画真实请求。
   - **双语锚点**：待抓队列 · Crawl frontier | 主机 · Host

28. **`address_collisions`**（Act 3.4 · `prose`）
   - **视觉装置**：锁定 B/blue 内容列，以镜像的两根 A/cyan 地址线合到同一文本，再让同一地址在两次访问时分到两个版本。请求计数随线走，内容端只在变更时亮。
   - **双语锚点**：镜像 · Mirror | 内容版本 · Revision

29. **`which_archive`**（Act 3.5 · `question`）
   - **视觉装置**：B/blue 响应窗中排开 HTML 的 title、nav、article 标签与位置；A/gold 括线将其中一支压成文本行，另一支保留标签。f = row.frames 才开始 180f / 3.0s 金色倒计时环，口播时不挂环，问字幕留在原位。
   - **双语锚点**：原始响应 · Raw response | 正文提取 · Extraction

30. **`warc_wet`**（Act 3.6 · `reveal`）
   - **视觉装置**：环退回保留标签的一支；B/cyan 的 WARC 记录保持原位，从中另引 WET、Trafilatura、Resiliparse 三条文本带，A/green 括住各自保留的结构。下游只示提取方法带来差别，不编分数。
   - **双语锚点**：响应档 · WARC | 纯文本档 · WET

31. **`encyclopedia_selection`**（Act 3.7 · `number`）
   - **视觉装置**：沿 B/green 条目的 references 段引出网页和书籍两路；条目位置不变，A/gold 取样括线停在 notability 条件。约 67M 仅标录课时、跨语种的条目总数。
   - **双语锚点**：显著性 · Notability | 引用 · References

32. **`snapshot_can_lag`**（Act 3.8 · `reveal`）
   - **视觉装置**：固定 B/cyan 的 live 与 dump 两行、同一条目位置，A/coral 勘误标记在在线版淡出，旧副本仍保留原版本。日期留在副本旁，下一镜借此时间列，不演示破坏操作。
   - **双语锚点**：在线修订 · Live revision | 存档副本 · Archived copy

33. **`repo_and_events`**（Act 3.9 · `prose`）
   - **视觉装置**：B/blue 仓库树内分开 files、issues、pull requests、comments；A/cyan 同文件记号在父仓与 fork 对齐，再在各自仓内指到许可字段。固定文件列，不把评论画进源文件。
   - **双语锚点**：仓库 · Repository | 派生仓库 · Fork

34. **`archive_of_events`**（Act 3.10 · `prose`）
   - **视觉装置**：把上镜时间列展开成小时格，A/gold 事件点按序落在 GH Archive；下行 B/purple 仓库树汇入 Software Heritage。固定 commit 连接位置，展开文件时不把事件点变成文件。
   - **双语锚点**：事件流 · Event stream | 源文件 · Source file

35. **`paper_is_not_text`**（Act 3.11 · `number`）
   - **视觉装置**：固定 B/cyan 的 arXiv:1810.04805 同一标识，metadata、PDF 与可选 source 分支依次点亮。A/gold 抽取括线在 PDF 版面与 TeX 文件树间移动，不假装每篇都有源码。
   - **双语锚点**：论文编号 · Paper ID | 可选源文件 · Optional source

36. **`permissions_per_item`**（Act 3.12 · `prose`）
   - **视觉装置**：沿同一标识打开 B/purple 的 metadata、article 两个许可字段，A/green 选取标只跟满足条件的作品行。收回网页端的未知许可线，让 Wikipedia 与 books 两个真实名称进入下一幕。
   - **双语锚点**：元数据 · Metadata | 逐项许可 · Item license

## Act 4 · 用什么当好文本的参照 · Votes, likelihoods and rules · 原录 [00:45:07–00:54:05]

全幕纯黑 `#000000`，仅用实心数据体与深色琉璃。

37. **`bert_reads_books`**（Act 4.1 · `prose`）
   - **视觉装置**：上幕 books 槽展开为 B/blue 的 Smashwords 目录名与 price 字段；A/gold 筛选括口停在 0，旁边单列 2024 · ≈500K catalog，不把平台总量写成入选量。
   - **双语锚点**：自出版 · Self-publishing | 标价 · Price

38. **`book_sequence`**（Act 4.2 · `prose`）
   - **视觉装置**：价格和 B/purple 授权槽保持分离；沿 BERT 文档边界接起两段连续 A/green 句带，再和 One Billion Word 的独立句边界交替聚焦。书的署名始终固定。
   - **双语锚点**：文档上下文 · Document context | 孤立句 · Isolated sentence

39. **`reddit_points`**（Act 4.3 · `number`）
   - **视觉装置**：B/cyan 的 Reddit 帖与目标 URL 并排；A/gold 门槛锁在帖子侧 ≥3 karma，达标才将金括线沿外链移到页面。≈8M、40 GB 只落在收取完成的外部文档一侧。
   - **双语锚点**：帖子得分 · Karma | 外链目标 · Destination

40. **`openwebtext_trace`**（Act 4.4 · `prose`）
   - **视觉装置**：原 WebText 一行停在 B/blue 的规则端，另起 OpenWebText 行；A/green 流依次穿过 external URL、English、near duplicate 三处。失效链接保留空位，不以估计页数补齐。
   - **双语锚点**：开放复做 · Open replication | 近重复 · Near duplicate

41. **`ccnet_languages`**（Act 4.5 · `prose`）
   - **视觉装置**：锁住 CCNet 的 B/blue 段落行界；重复段折合，A/green 语种选针在 English、Urdu 间切换。右端保持同一份已选语言集合，质量槽尚空。
   - **双语锚点**：段落去重 · Paragraph deduplication | 语种 · Language

42. **`wiki_as_reference`**（Act 4.6 · `reveal`）
   - **视觉装置**：B/cyan 的 Wikipedia 窄带接入 KenLM 五词窗，A/gold 光标每次只移动一个位置，再把文档按相似性排序。对照只标 CCNet 训练与 Wikipedia 训练的实测优劣，不填分差。
   - **双语锚点**：百科参照 · Wikipedia reference | 五元模型 · Five-gram model

43. **`rule_instead`**（Act 4.7 · `question`）
   - **视觉装置**：同一 B/blue 快照卷轴锁在 April 2019 · 1.4T；A/gold 取样窗掠过句末、导航与 terms of use，到末句留空规则槽。f = row.frames 才挂 180f / 3.0s 金色倒计时环，口播不转，最后问字幕不退。
   - **双语锚点**：文本特征 · Text feature | 初筛 · First pass

44. **`line_and_page`**（Act 4.8 · `reveal`）
   - **视觉装置**：B/blue 页框保持完整，A/gold 括号先仅括一行、再括整页；L219–220 的 ≥5 words／≥3 sentences 与 Raffel 的 ≥3／≥5 分两拍显名。行、页标签不换位，不叠两版数字。
   - **双语锚点**：行内词数 · Words per line | 全页句数 · Sentences per page

45. **`brace_cost`**（Act 4.9 · `prose`）
   - **视觉装置**：锁定 B/cyan 同一页框，读到真实字符「{」时 A/coral 范围沿整页闭合；再换到 terms of use 和 langdetect 0.99，仅末者使用概率刻度。下一镜从整页边界拉远。
   - **双语锚点**：花括号 · Brace | 整页剔除 · Page exclusion

46. **`c4_yield`**（Act 4.10 · `number`）
   - **视觉装置**：同量纲 A/cyan 词元条从 1.4T 裁至 156B，另列 806 GB 不混尺；B/purple 来源窗只突出 patents，与 WebText 对比时单独切为 GB 轴并钉住 40。
   - **双语锚点**：保留词元 · Retained tokens | 专利文本 · Patents

47. **`missing_links`**（Act 4.11 · `number`）
   - **视觉装置**：十二份快照在固定的目标链接列下逐张对齐；A/cyan 量条 17 GB 对 WebText 的 40 GB。B/blue 外链集合边界从头保留到镜末，不画全网饼图。
   - **双语锚点**：十二份快照 · Twelve dumps | 命中文本 · Matched text

48. **`gpt_three_mixture`**（Act 4.12 · `prose`）
   - **视觉装置**：固定 B/blue 的五个来源行，A/gold 570 GB／≈400B 括线只落在 filtered CC；WebText2、Books1、Books2、Wikipedia 另行汇入。重叠沿上方归并，训练读数单独留轨。
   - **双语锚点**：混合语料 · Mixture | 抓取部分 · Crawl component

## Act 5 · 一本书怎样传进下一代语料 · How datasets inherit sources · 原录 [00:54:05–01:04:37]

底色 `#000000`；仅镜 56 嵌文献纸面。

49. **`pile_volunteers`**（Act 5.1 · `prose`）
   - **视觉装置**：B/blue 来源架从 GPT-3 的未公开书名槽展开，定格 Pile-CC、PubMed Central、arXiv、Enron 四个真实入口；A/gold 总括位置标出 22 sources，体积与词元分栏。
   - **双语锚点**：来源集合 · Sources | 混合语料 · The Pile

50. **`what_is_available`**（Act 5.2 · `prose`）
   - **视觉装置**：固定上镜四个 B/blue 入口；A/gold 来源括线从 WARC→jusText 移到论文，再停在 Enron 的 ≈500K／≈150 users。不给邮件正文或私信地址，不从调查样本外推比例。
   - **双语锚点**：网页提取 · Pile-CC | 调查邮件 · Enron email

51. **`books_split`**（Act 5.3 · `reveal`）
   - **视觉装置**：B/cyan、B/purple 两本书的章节带对齐；A/gold 括线逆行，分到 Gutenberg→PG-19 和 Bibliotik→Books3。只在后者出现 196K，保持来源字标，不显示书页内容。
   - **双语锚点**：权利核查 · Clearance | 上游来源 · Provenance

52. **`questions_on_the_web`**（Act 5.4 · `prose`）
   - **视觉装置**：固定 B/cyan 问题 “Is he not the carpenter’s son?”（L301 题名节选），答案和 vote 字段依次展开；A/green 选择指针指向 vote，不造分值、答主或回答。末态留住问答边界。
   - **双语锚点**：真实问答 · Community Q&A | 票数 · Votes

53. **`massiveweb_rules`**（Act 5.5 · `prose`）
   - **视觉装置**：在 B/blue 的 MassiveText 混合物里只抽出 MassiveWeb；A/gold 分子括住含字母的词，分母固定为全部词，0.80 阈值落定。SafeSearch 单列，未披露来源不补域名。
   - **双语锚点**：字母占比 · Alphabetic words | 手写规则 · Manual rule

54. **`text_on_disk`**（Act 5.6 · `number`）
   - **视觉装置**：固定 B/blue 整库标记 10.5 TB；另一条同单位 A/green 词元库存尺只点亮 ≈12%，旁标 300B tokens。两条尺不共享长度单位，读头停在训练端。
   - **双语锚点**：库存 · Available corpus | 实际读入 · Training exposure

55. **`which_wikipedia`**（Act 5.7 · `question`）
   - **视觉装置**：B/cyan 百科条目与外部引用页共用一根固定方向的连线；A/gold 选择括线悬在中点，不提前选边。f = row.frames 才启动 180f / 3.0s 金色倒计时环；口播不挂环，问句留住。
   - **双语锚点**：条目正文 · Article | 引用目标 · Cited page

56. **`cited_pages`**（Act 5.8 · `reveal`）
   - **视觉装置**：金括线选中链接的外端，显 CCNet 与 LLaMA 不同的参照。纸面②自排原文短语 “using publicly available datasets exclusively”，角标「Touvron et al., 2023」；退回黑底后沿 Books3 回追 Bibliotik，保留作品权利线。
   - **双语锚点**：被引页面 · Cited pages | 公开可得 · Publicly available

57. **`recipe_travels`**（Act 5.9 · `number`）
   - **视觉装置**：B/cyan 的注释、宏与 answers 三个字段沿原始文档位置操作，排序箭头绕文字上方。A/gold 括线落在 v1 的传承链 The Pile→LLaMA 配方→RedPajama，移除标记随 Books3 走。
   - **双语锚点**：答案排序 · Answer order | 配方传承 · Recipe lineage

58. **`web_alone`**（Act 5.10 · `number`）
   - **视觉装置**：B/blue 的 raw HTML 沿同页变成正文，A/gold 五词窗平滑扫过；保留集合以 A/cyan 词元尺 5T 为满宽，开放段 600B 独立点亮。Falcon 字标接在训练端。
   - **双语锚点**：网页语料 · RefinedWeb | 公开部分 · Released subset

59. **`fineweb_passes`**（Act 5.11 · `number`）
   - **视觉装置**：95 道 A/cyan 快照刻线汇入 B/blue 的 FineWeb 处理窗；p(en)>0.65 与 MinHash 轮替入焦，用 email、IP 字段名展示匿名化。15T 只在通过全部筛选的文本端落数。
   - **双语锚点**：语言概率 · Language probability | 匿名化 · Anonymization

60. **`dolma_mixed_sources`**（Act 5.12 · `prose`）
   - **视觉装置**：B/cyan 的 Dolma 汇流排并入 Pushshift、PeS2o、The Stack、C4；依次只照亮语种、质量、有害内容、去重所在的 A/gold 节点，3T 总括住所有来源。把质量节点单独交给下幕。
   - **双语锚点**：混合来源 · Source mix | 质量筛选 · Quality filtering

## Act 6 · 两百四十万亿词元，留下哪些 · What survives the filter · 原录 [01:04:37–01:11:00]

全幕纯黑 `#000000`，仅用实心数据体与深色琉璃。

61. **`hold_training_fixed`**（Act 6.1 · `prose`）
   - **视觉装置**：B/blue 两路实验共用同一个数据池、训练规程与评测端，只有中间的 A/gold 选文括线可以变。随后取一路的 DCLM-Baseline 入料口拉近，不伪造模型分差。
   - **双语锚点**：共同起点 · Shared pool | 对照实验 · Controlled comparison

62. **`pool_not_budget`**（Act 6.2 · `number`）
   - **视觉装置**：锁住 A/cyan 的 240T 总池长尺与零点，B/blue 训练入口与库存右端之间留出选择区。重复组、非英语、待判网页只用名称轮替聚焦，不虚构三者占比。
   - **双语锚点**：候选池 · DCLM-pool | 训练预算 · Training budget

63. **`before_the_score`**（Act 6.3 · `prose`）
   - **视觉装置**：B/cyan 同一文档沿语种、规则、去重三个口前移，A/gold 光点在 quality classifier 入口停下；已剔除的重复项留在旧位置压暗，正负类的两个入口暂时空着。
   - **双语锚点**：前置筛选 · Preliminary filters | 质量分 · Quality score

64. **`choose_positive`**（Act 6.4 · `question`）
   - **视觉装置**：固定 B/blue 的普通网页参照行；空的正样本槽旁依次亮起问句位、指令位，不给来源名。f = row.frames 才启动 180f / 3.0s 金色倒计时环，口播中不出现，保留末句字幕。
   - **双语锚点**：正样本 · Positive examples | 对照文本 · Contrast text

65. **`positive_pair`**（Act 6.5 · `reveal`）
   - **视觉装置**：环退后，B/green 两支分别补上 OpenHermes-2.5 与 ELI5；A/gold 总括线一次圈住两支才出现 200K。两支不等分，不把合计数拆给每个来源。
   - **双语锚点**：指令样本 · Instruction data | 通俗问答 · ELI5

66. **`negative_is_relative`**（Act 6.6 · `prose`）
   - **视觉装置**：对齐 A/green 200K 正例与 A/purple 200K 负例，两根等长样本条固定；B/cyan 的 fastText 得分只接筛选端。训练比较移到右侧另开结果行，不把分类分当任务分。
   - **双语锚点**：相对负类 · Negative class | 下游成绩 · Downstream score

67. **`what_survives`**（Act 6.7 · `number`）
   - **视觉装置**：固定 A/cyan 的 240T 母尺，以真实比例截出 3.8T 再放大局部；B/blue 并列来源标「图上 · 1.4%」「两数相除 · ≈1.58%」，不可把前者用作尺长。跨镜留局部边界。
   - **双语锚点**：最终保留量 · Retained tokens | 占比 · Share

68. **`more_than_a_cutoff`**（Act 6.8 · `prose`）
   - **视觉装置**：从保留边界反向推回固定 WARC 输入，B/cyan 两套提取器只切焦至 jusText，A/green 词元带延展但不报未给出的增量。右端分成评分与改写两处，先亮评分。
   - **双语锚点**：正文提取 · Extraction | 保留规模 · Token supply

69. **`two_classifiers`**（Act 6.9 · `prose`）
   - **视觉装置**：B/purple 的 Nemotron-340B-Instruct 只连样本评分，蒸馏后由小分类器扫过固定全文池；另一支接 DCLM。两枚 A/gold 读针同时指同页，各自保留来源，不设未给的融合权重。
   - **双语锚点**：教育价值 · Educational value | 分类器组合 · Ensemble

70. **`rewrite_not_drop`**（Act 6.10 · `reveal`）
   - **视觉装置**：沿同一 B/cyan 源页保留出处线；低分端接 rephrase，高分端轮替 QA、summary、extraction，生成物用 B/purple 标，与原始页并存。A/gold 读头回到 pretraining 入口。
   - **双语锚点**：改写 · Rephrase | 生成任务 · Generate tasks

71. **`subset_not_sum`**（Act 6.11 · `number`）
   - **视觉装置**：同一 A/cyan 尺标 6.3T，用 A/green 内括线标其中 1.1T；固定外边界，另将子集的模型接到 B/blue 评测行。两段不堆叠，成绩行不编数字。
   - **双语锚点**：完整语料 · Full corpus | 优质子集 · High-quality subset

72. **`epochs_count_twice`**（Act 6.12 · `prose`）
   - **视觉装置**：同一小段 A/green 词元带经过固定读头两轮，第二轮只增长训练计数，不增长文档数。Llama 3 的 15T 与 Qwen 3 的 36T 标在训练侧，不以此倒推各跑了几轮。
   - **双语锚点**：训练读入量 · Tokens seen | 独立文本 · Distinct text

## Act 7 · 追到每条训练样本的来处 · Provenance to the last document · 原录 [01:11:00–01:21:56]

全幕纯黑 `#000000`，仅用实心数据体与深色琉璃。

73. **`stack_inventory`**（Act 7.1 · `number`）
   - **视觉装置**：B/blue 仓库名沿时间列进入采集端；固定文件标识排，A/cyan 引用数从 51B 对到 5B unique，仓库 137M 留在另一单位列。重复引用合向同一文件，不画其余样本。
   - **双语锚点**：仓库数 · Repositories | 不同文件 · Unique files

74. **`permissive_code`**（Act 7.2 · `prose`）
   - **视觉装置**：来源 B/green 许可栏只点亮 MIT、Apache；A/gold 3.1 TB 出现在近重去除之后。把 v1 留在上排，v2 下排从 Software Heritage、GH Archive 和文档三支进场。
   - **双语锚点**：宽松许可 · Permissive license | 开发记录 · Development history

75. **`code_without_noise`**（Act 7.3 · `prose`）
   - **视觉装置**：固定 B/blue 的 PR 事件时间列，bot、review、comment 字段逐行筛过；A/coral 遮退自动事件，人工审查仍在原位。对 binary 和个人信息仅用类型标记，不展示载荷或用户内容。
   - **双语锚点**：自动事件 · Bot events | 人工审查 · Human review

76. **`shared_ir`**（Act 7.4 · `reveal`）
   - **视觉装置**：保持 B/blue 的 LLVM IR 中栏坐标不动，Nim、C 在不同拍接入各自编译结果；A/gold 连线强调同种表示形式，不暗示两份程序产出逐字相同的指令。
   - **双语锚点**：中间表示 · LLVM IR | 成对源码 · Paired source

77. **`how_much_context`**（Act 7.5 · `question`）
   - **视觉装置**：以随课代码第 12 行的原文 text("### Pretraining") 为中心，把 B/cyan 窗口连续拉到邻行、函数；是观察窗而非捏造一条提交。口播时环不出现，f = row.frames 才走 180f / 3.0s 金色倒计时环，末句字幕留住。
   - **双语锚点**：变更行 · Changed line | 上下文窗 · Context window

78. **`linearize_review`**（Act 7.6 · `reveal`）
   - **视觉装置**：环退，保留上镜的焦点行，将 B/cyan 差异、B/purple 评论、review state 沿 A/gold 序列读头逐个铺开。原事件树留在侧边作参照，只写字段名，不冒充某次真实审查。
   - **双语锚点**：事件顺序 · Event order | 序列化 · Linearization

79. **`common_pile_admission`**（Act 7.7 · `prose`）
   - **视觉装置**：维持固定归档边界，反转 A/gold 搜索方向：从空的 B/green 入选排向外找 Stack v2、政府记录、百科；待查许可项留在边界外。作品数未知不填充装饰点。
   - **双语锚点**：公有领域 · Public domain | 开放许可 · Open license

80. **`eight_terabytes`**（Act 7.8 · `number`）
   - **视觉装置**：B/green 入选排按 government、wikis、papers、code 逐项递入，A/gold 8 TB 只在总括端出现，无分项权重就不堆叠出占比。来路线挨着每一项保留。
   - **双语锚点**：政府记录 · Proceedings | 收录总量 · Corpus size

81. **`license_laundering`**（Act 7.9 · `prose`）
   - **视觉装置**：B/purple 的 CC BY 签先落在未获授权副本旁，A/gold 路线追到权利人处中断；随后固定 Dolma 外框，放大内层作品行。外层许可证不复制到内层。
   - **双语锚点**：许可漂白 · License laundering | 单件作品 · Individual work

82. **`synthetic_provenance`**（Act 7.10 · `prose`）
   - **视觉装置**：固定 B/cyan 的权重标签，一条 A/purple 输出线可达生成文本，上游作品线却在未知处断开。Common Pile 入选括口保持不动，生成分支退出，不将项目选择画成禁令。
   - **双语锚点**：权重许可 · Weight license | 生成文本 · Generated text

83. **`open_corpus_results`**（Act 7.11 · `prose`）
   - **视觉装置**：B/blue 对照列保留 early LLaMA、MPT、Qwen 的名字，每次只亮原录支持的比较方向；A/gold 8 TB 一直属于语料端，不造评测刻度。将模型输出与开篇的空白来源行叠合。
   - **双语锚点**：开放语料 · Open corpus | 模型比较 · Model comparison

84. **`closing_end`**（Act 7.12 · `prose`）
   - **视觉装置**：让同一来源线依次倒放 filter、text、snapshot、service，到开篇的空栏处填回这一条可追溯路径。末词对齐后固定 B/blue 的 Data II 与 A/gold 的选文括线，保留 120f / 2.0s 再平滑收黑。
   - **双语锚点**：过滤与去重 · Filtering and deduplication | 下一讲 · Data II
