# Agentic RAG 与智能体开发（第 2 版） · v1.0.0

维护者：郭涛 · 联系人：[guotao3s@163.com](mailto:guotao3s@163.com)

[中文官网](https://guotao0628.github.io/Agentic-RAG/) · [English](https://guotao0628.github.io/Agentic-RAG/en/)

清华大学出版社 2027 年 1 月中文版的配套网站。Astro 构建静态页面，Vue 负责交互，所有站内内容提供中英文入口。纸书节、小节标题保留中文以便对照。

## 读者功能

| 入口 | 功能 |
| --- | --- |
| 首页 | 19 章、344 条节和小节、全站检索和小节定位、阅读路线、作者与译者简介、按 ISBN 搜索图书 |
| /map/ | 六张交互图、31 个节点、四条架构路径、对应章节与实验 |
| /labs/ | 分章练习、实验验收、环境配置、27 个 Notebook 和 1 个本体文件 |
| /reader/ | 19 篇原创导读、专注阅读、字号、收藏、笔记、已读进度、备份恢复与冲突合并 |
| /frontier/ | 六篇研究短评、论文追踪、开源项目提交查询和本地关注列表 |

## v1.0.0 正式版

- 首次来访可从第 2 章开始。工程、数据与学生三条路线使用 track 参数，from 记录从哪一章暂时前往实验或地图。按章顺读和退出路线仍可单独使用。
- 支持 P.130、第8章第8节、08.08、中文术语、案例和导读检索。停用脚本时从首页的完整目录可直接进入 19 章。
- 浏览器拒写时可以重试、导出或确认放弃。刷新与关闭由浏览器决定是否提示。强制终止进程可能丢失待保存内容，请及时导出。导入上限为 32 MiB，单个版本最多 100 万个 UTF-16 代码单元。含两个合规段落的旧版超长合并稿可预览再恢复为两个版本，原文件应保留。
- 第 2、8、12、15、19 章提供本站原创离线微型实验。执行 python -I public/field_lab.py 将校验全部五项，加章号单独运行。2026 年 12 月 30 日在无第三方包的 Python 3.12.16 环境中核对结果。原版 Notebook 的依赖版本来自固定版本文件，未验证外部收费接口。
- 章节勘误提供邮件模板，用户核对后自行发送。已确认修订在首页勘误区按日期、版次、章节、页码及改动维护。正式印次变化后对照纸书复核页码和链接。
- 使用 pnpm test:release 验证离页保护、备份边界、路线往返、手机筛选、勘误及双语静态目录。构建验收还需 Python 3。若发布异常，先保留本地备份，再通过新提交恢复兼容的站点版本并复跑全部测试。

## 开发与验收

使用 Node.js 24 和 pnpm 11.25.0。首次安装运行 `pnpm install --frozen-lockfile`。使用项目内缓存时追加 `--store-dir .pnpm-store`。

- `pnpm dev` 启动开发服务。
- `pnpm check` 运行 Astro 检查。
- `pnpm build` 向 dist 输出 48 个页面和站点地图。
- `pnpm preview --host 127.0.0.1 --port 4387` 预览生产构建。

GitHub Pages 设置 SITE_BASE 为 /Agentic-RAG/，SITE_URL 为 https://guotao0628.github.io。对 main 的推送将触发 Actions 检查和构建，仅部署 dist。修改托管路径时还需修改 src/data/site.ts 中的正式地址和相关验收脚本。

浏览器测试使用本机 Edge 和外部 Playwright。将 NODE_PATH 指向包含 playwright 的 node_modules，设置 TEST_URL 为预览站点地址并以斜杠结尾。运行 `pnpm test:visual` 和 `pnpm test:acceptance`。后者默认检查 dist，可通过 BUILD_DIR 改为指定的生产构建目录。设置 LIVE=1 只测线上交互。测试使用独立临时浏览器上下文，截图写入 tmp。

## 内容与隐私

- src/data/book.ts 与 toc.json 保存中文版目录条目及起始页。目录按通读稿整理，付印后如有变动需复核。网站没有提供书稿全文或 PDF。
- src/data/lessons.ts 是网站原创导读与练习。第 1、16 章提供思考练习。第 13 章为 Protégé 文件，其余章节提供 Notebook 导航。
- 实验链接取自 [Packt 第二版配套代码](https://github.com/PacktPublishing/Unlocking-Data-with-Generative-AI-and-RAG-Second-Edition/tree/38f6c4a30f4bf87e38ca2ed636f12f3f843e103b)。升级源版本时同步核验 files.json、site.ts 和 Labs.vue。中文版资料链接来自文前二维码。
- src/data/topics.ts 与 papers.ts 保存专题及公开研究来源。论文为精选条目，可跳转 arXiv 检索新稿。用户点击查询按钮时，浏览器请求相应项目的 GitHub 公共提交接口，受网络和匿名速率限制。
- 阅读进度、笔记、字号、关注和主题保存在浏览器 localStorage。JSON 导出含明文笔记。网站没有账号、遥测或笔记上传接口。
- public/cover.png 使用选定的封面设计稿。购书入口为公开 ISBN 检索，不代表库存或预售承诺。

## 逐章核对表

核对范围为第 2 版章节主题、网站原创导读、练习、验收目标与资料映射。文件基准为 Packt 提交 38f6c4a，具体路径见 src/data/files.json。下表列出读者可复核的目标，外部 Notebook 和付费服务未逐项执行。

| 章 | 内容重点 | 导读 | 资料 | 验收目标 |
| --- | --- | --- | --- | --- |
| 01 | RAG 定义 | 版本与证据 | 导读练习 | 按生效日期区分新旧引文 |
| 02 | 完整管道 | 追踪中间结果 | RAG_PIPELINE | 找出缺失的例外条款，区分未召回与生成错误 |
| 03 | 实际应用 | 资料出处 | SOURCES | 跨文档结论可追溯至原段 |
| 04 | 系统组件 | 反查索引 | PIPELINE-REVIEW | 对应页码、片段与回答 |
| 05 | 安全管理 | 访问范围 | 密钥与攻防 3 例 | 虚构访客的候选和引用均无越权条目 |
| 06 | Gradio | 输入反馈 | GRADIO | 界面正确区分多轮输入与来源 |
| 07 | 向量与存储 | 近邻对照 | VECTORIZATION | 核对维度和排序，记录误判 |
| 08 | 相似性搜索 | 混合检索 | 距离与混合检索 3 例 | 比较正确型号在前三名中的位置 |
| 09 | 定量评估 | 检索与生成分开 | RAGA_EVAL | 证据命中和错误陈述分别计数 |
| 10 | LangChain 组件 | 控制变量 | 向量库、检索器、LLM | 替换单个组件后核对元数据和排序 |
| 11 | LangChain 进阶 | 保留结构 | DOCUMENT_LOADERS、TEXT_SPLITTERS、OUTPUT_PARSERS | 加载保留来源，切分保留标题与单位，解析标出缺项 |
| 12 | 智能体与 LangGraph | 停止策略 | AGENTS | 比较工具次数、缺证时的停止原因 |
| 13 | 本体 | 关系方向 | FinancialOntology.ttl | 用 Protégé 检查三元组方向 |
| 14 | 图检索 | 多跳证据 | GRAPHS | 用 Neo4j 对照路径和缺边结果 |
| 15 | 语义缓存 | 验证命中 | SEMANTIC_CACHE | 区分复用、日期变化和过期 |
| 16 | 智能体记忆 | 记忆分工 | 导读练习 | 区分四类记忆与保留期限 |
| 17 | 记忆实现 | 偏好更正 | 起始智能体、情景与语义 3 例 | 当前偏好有效且可追溯旧记录 |
| 18 | LangMem | 程序性规则 | BASELINE_PROC | 比较规则更新与回退条件 |
| 19 | 记忆集成 | 对照试验 | FULL_COALA、BONUS_ALGO_SELECTION | 报告轨迹、完成度和耗时差异 |

## 回归与恢复

- 阅读台可导入 v1 与 v2 JSON。导入前显示数量，确认后合并。关注列表从 v2 起随记录导出。原有 rag-desk、rag-read 和 rag-watch 保留在本机作旧版备份。新记录按章、专题、类型写入 agentic-rag:v2 命名空间。跨标签页出现同章分支时，可导出备份，再选择或合并版本。
- 路线用 track=0、1、2 表示工程、数据和学生路线。小节链接示例为 [8.8](https://guotao0628.github.io/Agentic-RAG/#sec-8.8)。切换语言保留查询参数及锚点。
- 运行 pnpm test:regression 复测并发、导入导出、拒写恢复、搜索、深链接、路线和封面请求。GitHub Actions 调用 pnpm build 时，由 scripts/build.cjs 在上传 Pages 产物前使用 Chrome 执行四组浏览器测试。本地可在设置 SITE_BASE、SITE_URL 和 NODE_PATH 后设置 TEST_BUILD=1 复测，TEST_PYTHON 可指定 Python 解释器。任何一组失败均停止部署。
- 目录回归对完整数据做摘要比对，并模拟第 8.8 节页码偏移一页，验证校验能拒绝错误数据。更新纸书页码时应独立核对后再更新 scripts/acceptance.cjs 中的基准值。
