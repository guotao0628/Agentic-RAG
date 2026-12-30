# Agentic RAG 与智能体开发（第 2 版） · v0.6.0

维护者：郭涛 · 联系人：[guotao3s@163.com](mailto:guotao3s@163.com)

[中文官网](https://guotao0628.github.io/Agentic-RAG/) · [English](https://guotao0628.github.io/Agentic-RAG/en/)

清华大学出版社 2027 年 1 月中文版的配套网站。Astro 构建静态页面，Vue 负责交互，所有站内内容提供中英文入口。纸书节、小节标题保留中文以便对照。

## 读者功能

| 入口 | 功能 |
| --- | --- |
| 首页 | 19 章、344 条节和小节、章节检索、阅读路线、作者与译者简介、按 ISBN 搜索图书 |
| /map/ | 六张交互图、30 个节点、四条架构路径、对应章节与实验 |
| /labs/ | 分章练习、实验验收、环境配置、27 个 Notebook 和 1 个本体文件 |
| /reader/ | 19 篇原创导读、专注阅读、字号、收藏、笔记、已读进度与导出 |
| /frontier/ | 六篇研究短评、论文追踪、开源项目提交查询和本地关注列表 |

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
