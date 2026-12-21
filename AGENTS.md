# Quark — Agent 协作指南

本文件为在 `Quark` 仓库中工作的 AI 编码代理提供项目上下文与硬性约束。

## 1. 项目概览
- **定位**：Quark 是一个 Multi-Agent App Builder（多智能体驱动的 Web 应用构建平台），完整设计规格见 [`docs/DESIGN.md`](./docs/DESIGN.md)。
- **目标技术栈**：
  - 前端：`React 19` + `TypeScript` + `Vite` + `Tailwind CSS` + `CodeMirror 6` + `Lucide Icons`
  - 后端：`Node.js 22` + `TypeScript` + `Hono` + `esbuild` + `@google/genai`（`>= 2.32.0`，仅接入 Google Gemini）
  - 数据：`PostgreSQL 16`（`pg`）+ `Drizzle ORM`（`drizzle-kit` 管理迁移，`NUMERIC(12, 6)` 精确计费、`JSONB` 结构化字段）
  - 部署：`Docker Compose`（`postgres:16-alpine` + `quark` + `caddy`），单进程托管静态页 / API / SSE / `/preview` / `/p/:slug`

## 2. 架构红线与关键约定
1. **不引入重型 Agent 框架**：使用清晰可控的 TypeScript 状态机编排 Maya（PM）、Leo（Architect）、Alex（Engineer）、Sam（QA）。
2. **不依赖外部远程沙箱**：统一使用服务端 `esbuild` 将生成的多文件 React/TSX 打包为自包含 HTML，写入 `versions.bundle_html`。
3. **预览隔离安全**：`/preview` 与 `/p/:slug` 的 `iframe` 禁止授予 `allow-same-origin` 与宿主页共享 Cookie/localStorage。
4. **计费与门禁服务端权威**：所有 Gemini 调用必须经后端代理，在 PostgreSQL 事务内使用行锁与 `NUMERIC(12, 6)` 基于 `usageMetadata` 原子扣减余额；访客默认 `$10.00`，超额必须返回 HTTP `402`。
5. **注册无缝认领**：游客注册升级或登录时，必须在事务内保留/迁移既有项目、消息与版本，不得丢失。
6. **密钥与公开仓安全**：严禁在代码、文档、日志或提交中写入任何真实 API Key、`JWT_SECRET`、`ENCRYPTION_KEY`、数据库密码/导出文件或个人隐私信息。
7. **Gemini 模型与思考强度规范**：当前仅接入 Google Gemini（`@google/genai >= 2.32.0`），默认模型为 `gemini-helium`（Gemini 4 Helium）、默认思考强度为 `'medium'`（中等），两者均支持用户在前端动态选择（白名单由 `ENABLED_GEMINI_MODELS` 控制）。调用 Gemini 4 系列时必须使用 `config.thinkingConfig.thinkingLevel`，严禁使用已废弃的 `thinkingBudget`（会触发 400 错误）。
8. **纯云端全托管架构**：所有组件（前端、后端、Multi-Agent、`esbuild` 构建、PostgreSQL 16、预览与 `/p/:slug` 发布）均部署在云端 Linux 服务器（Docker Compose + Caddy HTTPS）。严禁依赖 Windows、CockroachDB、SQLite 或 `window.quarkDB` 全局对象注入，也不要求终端用户做任何本地部署；生成应用统一通过标准 `fetch` 调用云端 PostgreSQL REST API（`/api/apps/:projectId/data/:collection`）。
9. **「内智外简」交互与主题规范**：智能化意图路由（`ask` / `patch` / `build`）、多角色编排与编译自愈收敛在后端自动完成，前端不堆砌细粒度 Team/Fast/Plan 模式开关或强制审批表；支持轻量参考图附件（Gemini 4 原生多模态 `inlineData`，PNG/JPEG/WebP，单张 ≤ 5MB，最多 3 张）与可选应用风格预设（默认 `auto`）。聊天流默认以折叠步骤摘要 + 版本卡 + 2–3 条下一步快捷建议芯片呈现（点击步骤条才按需展开细节）。UI 默认明亮浅色工作台（代码区保持暗色高对比），支持顶栏一键切换暗色主题。分析（Analytics）/ SEO / GEO / 广告能力 MVP 暂不实现，仅在顶栏 `更多` 菜单预留可扩展 Panel Slot。

## 3. 开发推进顺序
按 `docs/DESIGN.md` 第 10 节分阶段推进：
1. Phase 1：脚手架 + PostgreSQL 16 7 表 Schema 与迁移 + Guest $10 鉴权/注册认领 + Gemini 代理与计费器
2. Phase 2：4 角色 Agent 编排 + SSE 流 + `<quark_file>` 解析器 + `esbuild` 编译与双闭环自愈 + `/preview` & `/p/:slug`
3. Phase 3：前端首页 + 左右分栏 Workspace + 编辑器/版本/App Data + 认证/账单/BYOK 弹窗
4. Phase 4：Docker + Caddy 部署至东京 VPS 并完成端到端实测
5. Phase 5：补充截图、更新 README 与运行说明

## 4. 语言与提交规范
- 文档与用户说明默认使用**简体中文**（代码标识符、命令、文件路径及专有名词保留英文）；仓库首页 `README.md` 为英文默认展示，并同步维护 `README.zh-CN.md` 中文版。
- **功能进度表同步维护**：每完成一项 `README.md` / `README.zh-CN.md` 中标注 `⏳ Pending` / `⏳ 待完成` 的功能后，必须在同一次变更中将双语表格对应项更新为 `✅ Done` / `✅ 已完成`。
- Git 提交使用 Conventional Commits（例如 `feat(server): 实现游客 $10 初始化与 Gemini 计费代理`）。
