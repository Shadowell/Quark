# Quark 产品与工程设计规格书

> 本文档为 **Quark（Multi-Agent App Builder）** 的完整设计与实现蓝图，面向 6–8 小时高质量交付周期，强调真实交互、真实编译、真实持久化与清晰取舍。

---

## 1. 产品定位、MVP 范围与取舍边界

### 1.1 定位与「内智外简」原则
Quark 是一个由多智能体团队驱动的 Web 应用构建平台。用户输入自然语言需求后，系统通过后台协同的 AI Agent 团队自动完成意图判定、需求拆解、架构设计、代码生成、编译验证与预览发布，最终产出**可交互、可持久化、可分享**的独立 Web 应用。

**核心产品原则——内智外简**：
- 把精细化意图路由、多角色任务拆解、单文件增量补丁与编译自愈全部收敛在后端自动完成。
- 前端**不向用户暴露繁琐的细粒度模式组合开关或强制暂停式任务编辑表**，只保留最核心、最直觉的控制项：Prompt 输入框、Gemini 模型与思考强度选择、视图切换、发布与账户入口。

### 1.2 核心范围（MVP 必做）
1. **全自动智能意图路由与 4 角色多智能体协同**：后端自动识别 `ask` / `patch` / `build`，按需调度 Maya（PM）、Leo（Architect）、Alex（Engineer）、Sam（QA），支持**多模态参考图附件**（照图建站，PNG/JPEG/WebP，单张 ≤ 5MB，最多 3 张）与**轻量应用风格预设**（默认 `auto`），并通过流式 SSE 推送折叠式步骤摘要、版本卡与下一步快捷建议。
2. **服务端 `esbuild` 编译与双闭环自愈**：多文件 React/TSX 实时打包、隔离 `iframe` 渲染、编译错误自动修复（最多 2 轮）、运行期错误 `postMessage` 捕获与一键修复。
3. **版本快照与回滚**：每次成功构建写入不可变版本（`v1`、`v2`…），支持切换预览与一键恢复。
4. **免注册 $10 体验 + 完整注册与数据无缝迁移**：访客自动建档并获 $10 额度；真实 Token 计费与原子扣减；超额返回 `402` 并引导注册；注册后游客项目/对话/版本/发布链接无损认领，并支持 BYOK（自带 Gemini API Key）。
5. **一键 Publish + 源码归档**：发布至云端 `/p/:slug` 公开链接直接上线访问；支持导出完整项目源码 ZIP 作为归档备份。
6. **云端应用数据服务（Cloud PostgreSQL REST API）**：生成应用直接通过标准 `fetch` 调用云端接口 `/api/apps/:projectId/data/:collection`（携带项目级受限 `X-App-Token`），将数据持久化至云端 PostgreSQL 16 的 `app_records` `JSONB` 表，终端用户全程零本地部署。

### 1.3 明确不做与预留扩展（6–8h 范围控制）
- 不做容器级远程 Node 后端沙箱，也不依赖 Windows 环境、CockroachDB 或要求用户在本地部署（所有构建、预览、数据与发布统一托管在云端 Linux + PostgreSQL 16 + `esbuild` + 标准云端 REST Data API 中）。
- **分析（Analytics / GA4）、SEO、GEO（生成式引擎优化）与广告模块** MVP 暂不实现具体功能，但在前端工作台顶栏 `更多` 菜单与模块注册结构中**预留可扩展 Panel Slot**，后续可直接插件化接入。
- 不做第三方 OAuth 登录与邮件验证码（邮箱 + 密码即可闭环，降低评审体验门槛）。
- 不做支付网关真收单（保留清晰的计费账本、额度门禁与 BYOK 入口，验证商业闭环逻辑）。
- 不引入重型 Agent 框架（如 LangGraph / CrewAI），采用约 300 行清晰可测试的 TypeScript 状态机，易于调试与代码评审。

---

## 2. 多智能体协同架构

### 2.1 角色分工

| 角色 | 代号 | 职责 | 输出协议 |
| --- | --- | --- | --- |
| Product Manager | **Maya** | 将用户需求拆解为简洁 PRD、核心页面与任务清单 | 结构化 JSON（`summary` / `tasks[]` / `pages[]`），前端渲染为 `Plan Card` |
| Architect | **Leo** | 规划文件目录树、组件职责边界、状态与云端集合数据模型（`app_records`） | 结构化 JSON（`files[]` / `dataModel` / `designTokens`） |
| Engineer | **Alex** | 按架构输出完整或增量 React + TypeScript + Tailwind 文件 | 自定义流式标签协议 `<quark_file path="...">...</quark_file>` |
| QA / Auto-Fixer | **Sam** | 接管编译报错与运行期报错，定位根因并驱动 Alex 修复 | 诊断摘要 JSON + 触发修复轮次（最多 2 轮） |

### 2.2 全自动智能意图路由（Smart Intent Router）
用户只需直接输入自然语言，**无需手动切换模式开关**。后端在每轮请求开始时自动完成轻量意图分类，动态选择最优执行链路（兼顾速度、成本与质量）：

| 路由类型 | 触发场景 | 后端自动执行链路 |
| --- | --- | --- |
| **`ask`** | 纯咨询问答（解释代码、问方案、查用法） | 直接给出结构化解答，**不修改文件、不触发编译**，省时省额度 |
| **`patch`** | 局部微调（改文案/配色/布局、修小问题、加小按钮） | 携带当前版本文件快照直连 **Alex**，仅输出受影响的 1–2 个文件并重编译 |
| **`build`** | 0→1 新建项目或跨页面/含新数据模型的大改动 | 自动串联 **Maya (PM)** → **Leo (Architect)** → **Alex (Engineer)** → 云端 `esbuild` →（失败时）**Sam (QA)** 编译自愈 |

**前端呈现原则**：不展示繁琐的多开关与强制审批表单。执行过程中默认以**极简折叠步骤摘要**（如 `已处理 4 步`）实时推进，点击才按需展开查看路由决策、各角色耗时、Token/费用与可选思考摘要；本轮结束后输出简洁结果总结、内嵌**版本卡片**及 **2–3 条智能生成的下一步快捷建议芯片**。

### 2.3 多文件流式输出协议
为避免 LLM 将代码包进难解析的巨型 JSON 字符串（易因转义失败导致整体报废），Alex 统一采用 XML 风格分隔符协议流式输出：

```text
<quark_summary>实现支持数据持久化的个人记账看板，含收支录入、分类筛选与月度汇总。</quark_summary>
<quark_file path="src/App.tsx">
// complete TypeScript React file
</quark_file>
<quark_file path="src/components/TransactionForm.tsx">
// ...
</quark_file>
```

后端流式解析器规则：
- 增量识别 `<quark_file path="...">` 开始/结束标记，实时推送文件写入进度到前端。
- 对增量修改模式（`patch` 路由 / 自愈修复轮次），未出现在本次输出中的既有文件自动继承自上一版本快照。
- 对文件路径做严格白名单与防穿越校验（禁止 `..`、绝对路径及非 `src/` / `index.html` 合法扩展名）。

### 2.4 状态机流程图

```text
用户输入 Prompt
   │
   ├─ [前置守卫] 鉴权与余额校验（Guest/User balance_usd > 0，或配置了有效 BYOK）
   │              └─ 否则返回 HTTP 402 { code: "GUEST_QUOTA_EXCEEDED" | "QUOTA_EXCEEDED" }
   │
   ├─ [智能意图路由 Smart Intent Router]
   │    ├─ ask   → 直接解答（不改代码、不重编译）
   │    ├─ patch → Alex (Engineer) 局部修改受影响文件（继承上一版本其余文件）
   │    └─ build → Maya (PM) → Leo (Architect) → Alex (Engineer) 全流程生成
   │
   ├─ [落盘与编译]（仅 patch / build）合并文件快照 → esbuild 内存打包
   │    ├─ 成功 → 生成新 Version（build_status='success'）→ 扣减真实 Token 费用 → 生成 2–3 条下一步建议芯片 → 通知刷新 Preview
   │    └─ 失败 → attempt < 2 时交由 Sam (QA) 携带精确报错回传 Alex 修复
   │              └─ 超过 2 轮仍失败 → 保存 build_status='error' 与错误信息，前端展示详情并允许手动修复
```

### 2.5 SSE 事件格式约定
后端 `POST /api/projects/:id/chat` 使用 `text/event-stream` 推送，每条事件遵循 `event: <type>\ndata: <json>\n\n`：

| event | data 字段示例 | 前端行为 |
| --- | --- | --- |
| `route_decision` | `{ intent: "ask" \| "patch" \| "build", reason: "..." }` | 写入可折叠步骤摘要，透明展示后台路由选择 |
| `agent_start` | `{ agent: "Maya", role: "PM", step: 1 }` | 更新折叠步骤条当前状态 |
| `agent_delta` | `{ agent: "Maya", chunk: "..." }` | 流式渲染解答或可展开思考摘要 |
| `plan_card` | `{ summary, tasks: [{ id, title, status }], pages }` | 存入步骤详情，供按需展开查看 |
| `arch_card` | `{ files: [{ path, purpose }], dataModel, designTokens }` | 存入步骤详情，供按需展开查看 |
| `file_start` | `{ path: "src/App.tsx" }` | 在折叠步骤中显示“编写中” |
| `file_done` | `{ path: "src/App.tsx", bytes: 2480 }` | 标记完成，点击可跳 Code Tab |
| `build_start` | `{ versionNum: 2, attempt: 1 }` | 预览区显示编译状态 |
| `build_error` | `{ attempt: 1, error: "...", autoFixing: true }` | 展示 Sam 介入修复提示 |
| `build_success` | `{ versionId, versionNum, previewUrl }` | 渲染版本卡并自动刷新右侧 Preview iframe |
| `suggestions` | `{ items: ["...", "...", "..."] }` | 在输入框上方展示 2–3 条智能下一步快捷建议芯片 |
| `usage_update` | `{ agent, model, thinkingLevel, inputTokens, outputTokens, thoughtsTokens, costUsd, balanceUsd }` | 更新顶栏余额胶囊与步骤详情里的节点级成本 |
| `done` | `{ projectId, versionId, totalCostUsd }` | 结束流式状态 |
| `error` | `{ code, message }` | 弹出可读错误提示或配额弹窗 |

### 2.6 模型与思考强度配置（仅接入 Google Gemini）
- **SDK 要求**：使用 `@google/genai >= 2.32.0`，当前阶段**仅接入 Google Gemini**。
- **默认配置**：默认模型为 **`gemini-helium`（Gemini 4 Helium）**，默认思考强度为 **`medium`（中等）**。
- **用户可自由选择**：后端通过 `ENABLED_GEMINI_MODELS` 维护可用模型白名单，并暴露 `GET /api/models` 供前端选择器动态渲染：
  - `gemini-helium`（Gemini 4 Helium，默认）
  - `gemini-4-hydrogen`（Gemini 4 Hydrogen）
  - `gemini-4-carbon`（Gemini 4 Carbon）
  - `gemini-4-neon`（Gemini 4 Neon）
- **思考强度（Reasoning / Thinking Level）**：支持用户在前端选择 `minimal` / `low` / `medium`（默认）/ `high` / `xhigh`。
- **调用参数约束（重要）**：调用 Gemini 4 系列模型时必须通过 `config.thinkingConfig.thinkingLevel` 传递思考强度；**严禁使用已废弃的 `thinkingBudget`**，否则 API 会返回 `400 Bad Request`。

---

## 3. 服务端 `esbuild` 编译沙箱与双闭环自愈

### 3.1 编译流程
1. 在内存中组装虚拟文件系统（基于 `versions` + `project_files`），通过自定义 `esbuild` plugin 解析相对路径与别名 `@/`。
2. 入口固定为虚拟 `entry.tsx`，挂载 `src/App.tsx` 并导入 `src/index.css`。
3. 常用依赖（`react`、`react-dom`、`lucide-react`、`recharts`）由服务端预置打包或统一映射，避免生成代码现场拉取不稳定 CDN 导致白屏。
4. 样式通过 Tailwind 浏览器运行时或预置基础工具类处理，输出一份**自包含的 `bundle_html`**，写入 `versions.bundle_html`。
5. 通过 `/preview/:projectId/:versionId` 与 `/p/:slug` 直接以 `text/html` 返回。

### 3.2 双闭环自愈机制
- **第一闭环（编译期自动修复）**：`esbuild` 返回结构化错误（文件名、行号、列号、报错文本），后端自动把错误信息与出错文件喂给 Sam/Alex，最多自动重试 2 轮。
- **第二闭环（运行期捕获与一键修复）**：在生成 HTML 的 `<head>` 注入极简错误采集脚本，拦截 `window.onerror` 与 `unhandledrejection`，通过 `window.parent.postMessage({ type: "QUARK_RUNTIME_ERROR", payload }, "*")` 上报给工作台；Preview 工具栏弹出红色异常条和 **「Fix with AI」** 按钮，一键将堆栈发给 Sam 触发 Fast 修复。

### 3.3 安全隔离
- 预览与发布 `iframe` 使用 `sandbox="allow-scripts allow-forms allow-modals allow-popups"`，隔离宿主页面的 Cookie 与 `localStorage`（**禁止**挂载 `allow-same-origin` 与宿主页共享凭据）。
- 权限隔离方式：生成应用不共享宿主页会话，而是通过服务端为该项目签发的受限 `X-App-Token` 请求云端 `/api/apps/:projectId/data/:collection` 接口（服务端严格校验 Token 与 `projectId` 归属），仅允许访问该应用自身的数据集合，兼顾安全性与云端持久化可用性。

---

## 4. 延展能力设计

### 4.1 一键 Publish（`/p/:slug`）
- 点击工作台右上角 `Publish`，后端为当前成功构建的 `version_id` 生成唯一且可读的 `slug`（如 `expense-tracker-k7m2`），写入 `projects.published_slug` 与 `projects.published_version_id`。
- 访问 `https://<APP_BASE_URL>/p/:slug` 即可直接打开完整可交互网页，无需登录。
- 重新迭代生成 `v3` 后再次点击 `Publish` 可原地更新线上版本，URL 保持不变。

### 4.2 源码归档导出（可选）
- `GET /api/projects/:id/export` 将指定版本的 `project_files` 实时打包为标准 Vite + React + Tailwind 工程 ZIP（自动补齐 `package.json`、`vite.config.ts`、`tsconfig.json` 与 `README.md`），仅供用户可选下载归档；**核心交付始终是云端一键 Publish（`/p/:slug`）直接在线使用，不要求用户在本地部署**。

### 4.3 云端应用数据服务（Cloud PostgreSQL REST API）
为生成的应用提供开箱即用的云端结构化持久化能力（无需任何自定义全局对象注入）：
- API（携带项目级受限请求头 `X-App-Token`）：
  - `GET /api/apps/:projectId/data/:collection` — 查询集合记录列表
  - `POST /api/apps/:projectId/data/:collection` — 新增一条 JSONB 记录
  - `PUT /api/apps/:projectId/data/:collection/:recordId` — 更新指定记录
  - `DELETE /api/apps/:projectId/data/:collection/:recordId` — 删除指定记录
- 调用方式：Alex 生成的应用代码直接通过标准 `fetch` 访问上述云端接口，数据实时持久化在云端 PostgreSQL 16 的 `app_records` 表中（按 `project_id` + `collection` 隔离）。
- 工作台右侧提供 `App Data` Tab，按集合实时查看或清空该应用存储在云端 PostgreSQL 中的业务数据。

---

## 5. 免注册 $10 体验、计费与注册无缝迁移

### 5.1 匿名访客自动初始化
- 客户端首次请求任意 `/api/*` 且未携带有效会话 Cookie 时，后端中间件自动创建一条 `users` 记录（`is_guest = 1`，`balance_usd = GUEST_FREE_QUOTA_USD`，默认 `10.00`），签发 JWT 并通过 `Set-Cookie`（`HttpOnly`, `SameSite=Lax`, 生产环境 `Secure`）下发。
- 用户无需注册即可直接创建项目、调用多 Agent、编译预览、发布分享。

### 5.2 真实 Token 计费与原子扣减
- 所有 Gemini API 调用统一经由后端 `BillingService` 封装，调用结束后读取 `response.usageMetadata` 中的 `promptTokenCount`、`candidatesTokenCount` 与 `thoughtsTokenCount`（Gemini 4 的思考 token 按输出 token 计费）。
- 费用计算公式：
  `costUsd = ((inputTokens * inputPricePer1M + (outputTokens + thoughtsTokens) * outputPricePer1M) / 1_000_000) * BILLING_MULTIPLIER`
- 在 PostgreSQL 事务中加行级锁（`SELECT ... FOR UPDATE`）原子执行：
  1. 插入 `usage_logs` 流水（含 `model`、`thinking_level` 与 `thoughts_tokens`）。
  2. 原子条件更新 `users`：`balance_usd = GREATEST(0, balance_usd - costUsd)`、`total_spent_usd = total_spent_usd + costUsd`（使用 `NUMERIC(12, 6)` 存储金额，杜绝浮点精度误差与并发超扣）。
- 参考模型单价配置集中维护在服务端 `pricing.ts` 的 Gemini 4 模型注册表中（覆盖 `gemini-helium`、`gemini-4-hydrogen`、`gemini-4-carbon`、`gemini-4-neon`），前端余额弹窗同步展示单价表与明细流水，做到透明可审计。

### 5.3 超额拦截门禁
- 每次调用 `POST /api/projects/:id/chat` 前校验：
  - 若用户配置了有效 BYOK Key，则允许继续使用（仅记录 Token，不扣平台余额）。
  - 否则校验 `balance_usd > 0`。若 `<= 0`，返回：
    - 游客：HTTP `402`，`{ code: "GUEST_QUOTA_EXCEEDED", message: "免费体验额度（$10.00）已用完，注册即可保留当前项目并继续使用" }`
    - 注册用户：HTTP `402`，`{ code: "QUOTA_EXCEEDED", message: "账户额度已用完，可在设置中配置自带 Gemini API Key（BYOK）继续使用" }`
- 前端捕获 `402` 后自动弹出认证/升级弹窗。

### 5.4 注册/登录与游客数据无损认领
- 密码存储：Node 内置 `crypto.scrypt` + 随机盐值（`salt:hash`），无需引入原生 bcrypt 编译依赖。
- **注册认领逻辑（事务内完成）**：
  1. 若当前请求已持有 `is_guest = 1` 的会话用户，直接将该 Guest 记录“原地升级”为正式账号：设置 `email`、`password_hash`、`is_guest = 0`，并在现有余额基础上叠加 `REGISTERED_BONUS_USD`（默认 `+$20.00`）。
  2. 所有 `projects`、`messages`、`usage_logs` 均关联同一个 `user_id`，**零拷贝无缝保留**项目、版本、历史与已发布 URL。
- **登录逻辑**：
  - 校验邮箱与密码；若当前同时存在有项目的 Guest 会话，在事务内将 Guest 的 `projects` 与 `usage_logs` 归属转移到目标正式账号，再签发正式账号 Cookie。
- **BYOK（自带 Gemini API Key）**：
  - 使用 `ENCRYPTION_KEY`（AES-256-GCM）加密后写入 `users.byok_api_key_enc`，接口返回永不回传明文，仅返回 `hasByok: true` 及脱敏尾号。

---

## 6. PostgreSQL 16 数据模型（7 张核心表）

使用 `pg`（`node-postgres` 连接池）+ `Drizzle ORM`，通过 `drizzle-kit` 管理迁移脚本（`DATABASE_URL` 指向 PostgreSQL 16 实例），并充分利用 `UUID`、`NUMERIC(12, 6)`、`JSONB` 与 `TIMESTAMPTZ` 原生类型特性。

1. **`users`**
   - `id` (`UUID` PK, `defaultRandom()`)
   - `email` (`TEXT` UNIQUE, nullable — 游客为空)
   - `password_hash` (`TEXT`, nullable)
   - `is_guest` (`BOOLEAN` NOT NULL DEFAULT `true`)
   - `balance_usd` (`NUMERIC(12, 6)` NOT NULL DEFAULT `'10.000000'`)
   - `total_spent_usd` (`NUMERIC(12, 6)` NOT NULL DEFAULT `'0.000000'`)
   - `byok_api_key_enc` (`TEXT`, nullable)
   - `created_at` (`TIMESTAMPTZ` NOT NULL DEFAULT `now()`)
   - `updated_at` (`TIMESTAMPTZ` NOT NULL DEFAULT `now()`)

2. **`projects`**
   - `id` (`UUID` PK, `defaultRandom()`)
   - `user_id` (`UUID` NOT NULL FK → `users.id`)
   - `name` (`TEXT` NOT NULL)
   - `description` (`TEXT` NOT NULL DEFAULT `''`)
   - `current_version_id` (`UUID`, nullable)
   - `published_slug` (`TEXT` UNIQUE, nullable)
   - `published_version_id` (`UUID`, nullable)
   - `created_at` (`TIMESTAMPTZ` NOT NULL DEFAULT `now()`)
   - `updated_at` (`TIMESTAMPTZ` NOT NULL DEFAULT `now()`)
   - 索引：`(user_id, updated_at DESC)`

3. **`messages`**
   - `id` (`UUID` PK, `defaultRandom()`)
   - `project_id` (`UUID` NOT NULL FK → `projects.id` ON DELETE CASCADE)
   - `role` (`TEXT` NOT NULL — `'user' | 'agent' | 'system'`)
   - `agent_name` (`TEXT`, nullable — `'Maya' | 'Leo' | 'Alex' | 'Sam'`)
   - `content` (`TEXT` NOT NULL)
   - `metadata` (`JSONB`, nullable — Plan Card、架构卡、文件变更、本轮费用)
   - `created_at` (`TIMESTAMPTZ` NOT NULL DEFAULT `now()`)
   - 索引：`(project_id, created_at ASC)`

4. **`versions`**
   - `id` (`UUID` PK, `defaultRandom()`)
   - `project_id` (`UUID` NOT NULL FK → `projects.id` ON DELETE CASCADE)
   - `version_num` (`INTEGER` NOT NULL)
   - `summary` (`TEXT` NOT NULL)
   - `bundle_html` (`TEXT`, nullable)
   - `build_status` (`TEXT` NOT NULL — `'building' | 'success' | 'error'`)
   - `build_error` (`TEXT`, nullable)
   - `created_at` (`TIMESTAMPTZ` NOT NULL DEFAULT `now()`)
   - 唯一索引：`(project_id, version_num)`

5. **`project_files`**
   - `id` (`UUID` PK, `defaultRandom()`)
   - `version_id` (`UUID` NOT NULL FK → `versions.id` ON DELETE CASCADE)
   - `path` (`TEXT` NOT NULL)
   - `content` (`TEXT` NOT NULL)
   - 唯一索引：`(version_id, path)`

6. **`usage_logs`**
   - `id` (`UUID` PK, `defaultRandom()`)
   - `user_id` (`UUID` NOT NULL FK → `users.id`)
   - `project_id` (`UUID`, nullable FK → `projects.id` ON DELETE SET NULL)
   - `agent_name` (`TEXT` NOT NULL)
   - `model` (`TEXT` NOT NULL)
   - `thinking_level` (`TEXT` NOT NULL DEFAULT `'medium'`)
   - `input_tokens` (`INTEGER` NOT NULL)
   - `output_tokens` (`INTEGER` NOT NULL)
   - `thoughts_tokens` (`INTEGER` NOT NULL DEFAULT `0`)
   - `cost_usd` (`NUMERIC(12, 6)` NOT NULL)
   - `billing_source` (`TEXT` NOT NULL — `'platform' | 'byok'`)
   - `created_at` (`TIMESTAMPTZ` NOT NULL DEFAULT `now()`)
   - 索引：`(user_id, created_at DESC)`

7. **`app_records`**
   - `id` (`UUID` PK, `defaultRandom()`)
   - `project_id` (`UUID` NOT NULL FK → `projects.id` ON DELETE CASCADE)
   - `collection` (`TEXT` NOT NULL — 业务集合名，如 `'tasks'` / `'transactions'`)
   - `data` (`JSONB` NOT NULL — 记录 JSON 正文)
   - `created_at` (`TIMESTAMPTZ` NOT NULL DEFAULT `now()`)
   - `updated_at` (`TIMESTAMPTZ` NOT NULL DEFAULT `now()`)
   - 索引：`(project_id, collection, created_at DESC)`

---

## 7. API 接口清单

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| `GET` | `/api/health` | 健康检查（DB 可读状态与版本） |
| `GET` | `/api/models` | 返回可用 Gemini 模型列表、默认模型、可用思考强度与参考单价 |
| `GET` | `/api/auth/me` | 获取当前用户（无 Cookie 自动创建 $10 游客） |
| `POST` | `/api/auth/register` | 邮箱注册并无缝认领游客数据，发放欢迎额度 |
| `POST` | `/api/auth/login` | 邮箱登录（合并当前游客项目） |
| `POST` | `/api/auth/logout` | 退出登录（下次访问可重新获得独立游客会话） |
| `PUT` | `/api/auth/byok` | 保存/清除加密的 BYOK Gemini API Key |
| `GET` | `/api/billing/usage` | 查询余额、总花费、计费倍率与最近流水 |
| `GET` | `/api/projects` | 获取当前用户的项目列表 |
| `POST` | `/api/projects` | 创建新项目 |
| `GET` | `/api/projects/:id` | 获取项目详情、消息历史与版本列表 |
| `PATCH` | `/api/projects/:id` | 重命名或更新项目描述 |
| `DELETE` | `/api/projects/:id` | 删除项目 |
| `POST` | `/api/projects/:id/chat` | **核心 SSE 接口**：接收用户选择的 `model` 与 `thinkingLevel`，驱动多 Agent 生成/修改/修复 |
| `GET` | `/api/projects/:id/versions/:versionId/files` | 获取指定版本全部源码文件 |
| `PUT` | `/api/projects/:id/versions/:versionId/files` | 手动保存代码文件并立即触发 `esbuild` 重编译 |
| `POST` | `/api/projects/:id/versions/:versionId/restore` | 一键回滚当前版本到指定快照 |
| `POST` | `/api/projects/:id/publish` | 发布/更新当前版本到 `/p/:slug` |
| `GET` | `/api/projects/:id/export` | 导出指定版本源码归档 ZIP（可选备份） |
| `GET/POST` | `/api/apps/:projectId/data/:collection` | 云端 PostgreSQL REST Data API：查询/新增集合记录 |
| `PUT/DELETE` | `/api/apps/:projectId/data/:collection/:recordId` | 云端 PostgreSQL REST Data API：更新/删除集合记录 |
| `GET` | `/preview/:projectId/:versionId` | 返回工作台沙箱预览 HTML |
| `GET` | `/p/:slug` | 返回公开已发布应用 HTML |

---

## 8. 前端 UI 与 3 个核心视图

整体视觉采用 **默认明亮浅色高质感工作台**（清爽留白、细腻边框、克制蓝色主操作，代码编辑器区域保持暗色高对比），并支持在顶栏**一键切换暗色主题**。界面遵循「内智外简」，去除繁琐的细粒度开关。

### 8.1 首页（Landing & 项目广场）
- **顶栏**：`Quark` 品牌标识 | 主题切换（浅色 / 暗色）| 余额胶囊（如 `Guest · $9.82 / $10.00`，点击展开透明账单明细与 BYOK）| `登录 / 注册` 入口。
- **居中 Hero 创作框**：大号多行 Prompt 输入框；左下角保留**参考图附件上传按钮**（最多 3 张，≤ 5MB/张）、**轻量应用风格预设**（默认 `自动`，可选 `极简清新 / 商务专业 / 活力暖色 / 暗夜科技`）、**Gemini 模型选择器**与**思考强度选择器**（默认 `Gemini 4 Helium` + `Medium`，可切换 `minimal / low / medium / high / xhigh`），无需手动选模式；下方提供 4 个一键填充示例卡片：
  - SaaS 定价页与交互式计算器
  - 个人收支记账看板（云端 PG 持久化示例）
  - 番茄钟与任务看板（云端 PG 持久化示例）
  - 产品发布会倒计时落地页
- **我的项目网格**：展示项目名称、版本号、更新时间、已发布外链入口与删除操作。

### 8.2 工作台（Workspace，左右分栏可拖拽）
- **顶部工具栏（48px）**：
  - 左侧：返回首页 | 可编辑项目名
  - 中部精简视图切换：`Preview` | `Code` | `Data`（云端 PG 集合数据）| `Versions` | **`更多`（扩展槽位：分析 Analytics / SEO / GEO，MVP 标示为可扩展占位 / Coming Soon）**
  - 右侧：主题切换 | 余额胶囊 | `Download ZIP`（归档图标）| `Publish` 主按钮 | 账户入口
- **左栏（约 38%）：极简智能对话流**
  - 消息流：用户指令 → **默认折叠的执行过程摘要**（如 `已处理 4 步 ⌄`，点击可按需展开路由决策、Plan/架构、文件变更与各节点耗时/Token/成本）→ 简洁结果总结 → 内嵌 **版本卡片**（含版本号、摘要、点击预览/切换）。
  - 输入区上方：本轮结束后自动展示 **2–3 条智能下一步快捷建议芯片**（点击一键发送迭代）。
  - 底部输入区：Prompt 输入框 + **参考图附件上传** + **风格预设** + **Gemini 模型选择器** + **思考强度选择器**（默认 `Gemini 4 Helium` + `Medium`）+ 发送/停止按钮（**不堆砌手动 Team/Fast 模式开关**）。
- **右栏（约 62%）：实时预览与可扩展面板**
  - `Preview`：Desktop / Tablet / Mobile 视口切换、手动刷新、新窗口打开、底部运行期报错条（带 `Fix with AI` 一键修复）。
  - `Code`：左侧文件树 + 右侧 CodeMirror 6 编辑器（保持暗色高对比），支持 `Cmd/Ctrl + S` 保存并立即重编译。
  - `Data`：按集合展示当前应用存储在云端 PostgreSQL `app_records` 表中的 JSONB 记录，支持刷新与清空。
  - `Versions`：构建历史时间线、状态、摘要与 `Restore` 回滚按钮。
  - `更多` 扩展槽位（`Panel Slot`）：以左侧二级导航预留 `分析（GA4）` / `SEO` / `GEO` / `广告` 插件入口与统一接口契约，MVP 仅渲染优雅的“即将支持 / 扩展预留”空状态页，不接外部第三方 OAuth。

### 8.3 认证、账单与 BYOK 弹窗
- 登录 / 注册双 Tab；当触发 `402 GUEST_QUOTA_EXCEEDED` 时自动打开，顶部高亮提示剩余额度归零及「注册即可无缝保留现有项目」。
- 独立账单明细与 BYOK 设置面板：展示 Gemini 4 模型单价、调用流水（时间/Agent/Model/Thinking Level/Token/Cost），以及自带 Gemini API Key 的保存与清除操作。

---

## 9. 东京服务器部署方案

使用 Docker Compose 编排 **3 个容器**（`postgres` + `quark` + `caddy`），`quark` 单进程 Node.js (Hono) 同时托管前端静态产物、API、SSE、`/preview` 与 `/p/:slug`，运维清晰且具备完整的生产级数据库能力。

1. **Docker 镜像（多阶段构建）**
   - Stage 1：构建前端 `apps/web` 与服务端 `apps/server`。
   - Stage 2：轻量 Node 22 镜像，仅安装生产依赖与 `esbuild`，启动前自动执行 Drizzle 数据库迁移。
2. **Docker Compose（3 容器编排）**
   - `postgres`：`postgres:16-alpine`，挂载命名卷 `pg_data:/var/lib/postgresql/data`，配置健康检查（`pg_isready`），不向公网暴露 5432 端口。
   - `quark`：依赖 `postgres` 健康状态后启动，监听内部 `3001` 端口，通过 `DATABASE_URL` 连接内网 `postgres:5432`。
   - `caddy`：负责自动申请/续期 Let's Encrypt HTTPS 证书，反代到 `quark:3001`，并**关闭 SSE 路径缓冲**（`flush_interval -1`）确保流式打字机体验顺畅。
3. **环境变量与数据安全**
   - 生产 `.env` 仅保存在服务器宿主机，绝不提交到 Git。
   - 定期通过 `docker compose exec -T postgres pg_dump -U "$POSTGRES_USER" "$POSTGRES_DB" > backup.sql` 备份数据库。

---

## 10. 6–8 小时开发排期与验收清单

| 阶段 | 预计耗时 | 核心交付 | 验收标准 |
| --- | --- | --- | --- |
| Phase 1 | 1.5h | Monorepo 脚手架、PostgreSQL 16 + Drizzle 7 表 Schema 与迁移、Guest $10 初始化、注册/登录认领、Gemini 计费代理 | 云端/容器 PostgreSQL 16 启动并跑通迁移；新访问自动拿 $10；调通一次真实 Gemini 请求并准确扣费落库；`BILLING_MULTIPLIER` 调高后可复现 402 → 注册无缝认领 |
| Phase 2 | 2.0h | 4 角色 Agent 状态机、SSE 推送、流式文件解析、`esbuild` 打包、双闭环自愈、`/preview` & `/p/:slug` | 输入一句话可流式走完 Maya→Leo→Alex→编译成功；故意注入语法错误可触发 Sam 自动修复 |
| Phase 3 | 2.5h | 首页与模板、左右分栏 Workspace、Plan Card、Preview 视口切换、CodeMirror 编辑重编译、Versions 回滚、App Data、Auth/Billing/BYOK 弹窗 | 端到端无需注册顺畅体验；手动改代码 `Cmd+S` 秒级刷新；生成记账/待办应用刷新页面数据仍在 |
| Phase 4 | 1.0h | `postgres:16-alpine` + `quark` + `caddy` Docker Compose 编排与东京 VPS 正式上线 | 公网 HTTPS 域名可访问、SSE 不卡缓冲、重启容器 PostgreSQL 数据不丢 |
| Phase 5 | 0.5h | 完善 README 截图/说明、整理架构取舍与后续演进路线 | 文档清晰、仓库可公开分享且无任何密钥或私密信息泄露 |
