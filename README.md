# Agentic RAG 与智能体开发（第 2 版）

[中文官网](https://guotao0628.github.io/Agentic-RAG/) · [English](https://guotao0628.github.io/Agentic-RAG/en/)

本项目是清华大学出版社 2027 年 1 月中文版的配套网站。中文入口为 /，英文入口为 /en/。站点以 Astro 静态输出，Vue 负责目录、搜索、主题和本地阅读记录。

## 开发与预览

使用 Node.js 24 及 pnpm 11.25.0。首次安装执行 `pnpm install --frozen-lockfile`。如果本机已使用项目内缓存，可加 `--store-dir .pnpm-store`。

- `pnpm dev` 启动开发服务。
- `pnpm check` 运行 Astro 类型检查。
- `pnpm build` 将中英文页面生成到 dist。
- `pnpm preview --host 127.0.0.1 --port 4387` 预览构建结果。

## 测试与部署

可选的浏览器测试使用 Edge 和外部 Playwright。使 NODE_PATH 指向包含 playwright 的 node_modules，在预览服务运行时执行 `pnpm test:visual`。测试打开本地页面，在五种宽度检查布局和中英文交互，截图写入 tmp。设置 TEST_URL 可测试其他地址，结尾需带斜杠。

默认从域名根目录提供服务。若托管于子路径，请在构建前设置 SITE_BASE（例如 /Agentic-RAG/），按实际域名设置 SITE_URL。仅上传 dist 的内容。

## 资料维护

- src/data/book.ts 中的章节名和起始页按通读稿文前目录整理，学习路线依据译者序。付印后如页码变化，应同步修改。
- src/components/Site.vue 包含中英文介绍、书目信息、常见问题与配套资料链接。链接由文前二维码解码得到。正式上线前应确认出版方已经开放访问。
- public/cover.png 为选定的封面设计稿，public/code.png 为文前配套代码二维码。最终印刷版若有调整，请替换相应文件。
- 阅读状态和主题只保存在本机浏览器的 localStorage。源码不含图书正文，未配置分析服务、账户系统或外部数据接口。
