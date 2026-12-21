<p align="center">
  <img src="./apps/web/public/favicon.svg" width="56" height="56" alt="Quark Logo" />
</p>

<h1 align="center">Quark</h1>

<p align="center">
  <strong>Multi-Agent App Builder — 用自然语言与参考视觉图，一键构建并发布高级 Web 应用</strong>
</p>

<p align="center">
  <a href="./README.md">English</a> · <strong>简体中文</strong>
</p>

<p align="center">
  <a href="https://quark.notenap.com"><strong>在线体验 → quark.notenap.com</strong></a>
  &nbsp;·&nbsp;
  <a href="https://github.com/Shadowell/Quark">GitHub</a>
  &nbsp;·&nbsp;
  <a href="./docs/DESIGN.md">设计规格书</a>
  &nbsp;·&nbsp;
  <a href="#功能实现进度表">功能进度表</a>
</p>

---

## 项目简介

**Quark** 是一个全云端托管的多智能体 Web 应用构建平台。用户只需输入自然语言需求（或上传参考图/线框草图），Quark 后端的多智能体团队便会自动完成意图判定、需求拆解、架构规划、多文件 React 19 + TypeScript + Tailwind 编码、服务端 `esbuild` 实时编译、错误自愈，并支持一键发布到专属泛域名 HTTPS 地址（`https://<唯一前缀>.quark.notenap.com`）。

### 核心原则：「内智外简」

不向用户暴露繁琐的 `Team / Fast / Plan` 手动开关或强制审批表，而是把精细化编排与自愈能力收敛在后端自动执行：

- **全自动智能意图路由（Smart Intent Router）**：自动将每条请求识别为 `ask`（纯问答，不改代码不重编）、`patch`（局部修改 1–2 个文件）或 `build`（完整 `Maya → Leo → Alex → Sam` 协作流水线）。
- **富内容编辑感主页与 5 套全局皮肤**：非对称双栏 Hero（内嵌实时 Composer 与交互式专家卡片）、3D 翻转效率对比卡、差异化 Bento 矩阵、6 大编号场景用例、能力对比表、FAQ 手风琴与深炭黑页脚，支持 5 套皮肤自由切换（代码编辑器始终保持暗色高对比）。
- **纯云端全托管与自动化 CI/CD**：多智能体编排、`esbuild` 打包、PostgreSQL 16 持久化、安全沙箱预览与泛域名发布全部运行在云端 Linux 容器中，并通过 GitHub Actions CI/CD 自动构建部署，终端用户全程零本地部署。

---

## 功能实现进度表

> 本表与仓库代码严格同步维护：已上线/验证的功能标记 **`✅ 已完成`**，尚未实现或预留扩展位的功能统一标记 **`⏳ 未实现`**，后续每完成一项同步打勾更新。

| 分类 | 功能项 | 状态 | 说明 |
| --- | --- | --- | --- |
| **多智能体引擎** | 智能意图路由（`ask` / `patch` / `build`） | ✅ 已完成 | 后端自动识别路由，无需用户手动切模式 |
| **多智能体引擎** | 4 角色协同状态机（`Maya` PM / `Leo` 架构 / `Alex` 工程 / `Sam` QA） | ✅ 已完成 | 自研 ~300 行清晰可控 TS 状态机 + SSE 流式推送 |
| **多智能体引擎** | `<quark_file>` 流式解析器与路径防穿越校验 | ✅ 已完成 | 支持任意分块拼接、白名单校验与非法路径拦截 |
| **多智能体引擎** | 智能下一步快捷建议芯片 | ✅ 已完成 | 每轮结束后自动生成 2–3 条可点击追问建议 |
| **AI 与多模态** | 真实 Google Gemini 4 Helium（`gemini-helium`）接入 | ✅ 已完成 | 官方 `@google/genai` SDK 直连；其他模型已通过环境变量隐藏 |
| **AI 与多模态** | 用户自选思考强度（`minimal`–`xhigh`，默认 `medium`） | ✅ 已完成 | 严格使用 `thinkingConfig.thinkingLevel`，禁用 `thinkingBudget` |
| **AI 与多模态** | 多模态参考图附件上传（照图建站） | ✅ 已完成 | 最多 3 张 PNG/JPEG/WebP（单张 ≤ 5MB），走 Gemini `inlineData` |
| **设计与落地页** | 6 套旗舰级落地页设计预设 | ✅ 已完成 | `自动` / `高定奢品` / `硬件旗舰` / `智能出行` / `黑金影像` / `极简清新` |
| **设计与落地页** | 旗舰品牌落地页设计规范与高级衬线/无衬线字体 | ✅ 已完成 | 全屏 Hero、参数叙事、配色/规格切换、`Playfair Display` & `Noto Serif SC` |
| **设计与落地页** | 富内容多智能体主页与 Logo `#06` | ✅ 已完成 | 非对称双栏 Hero、专家矩阵、3D 翻转对比卡、差异化 Bento、6 编号用例、对比表、FAQ、深炭黑页脚与「积木重构 Q」`#06` 徽标 |
| **设计与落地页** | 12 套多图交互案例模板（每套 ≥ 4 张实拍高清图） | ✅ 已完成 | 精选 48 张本地压缩实拍 JPEG，覆盖品牌落地页 / 跨境独立站 / ERP・CRM・履约台 / 云端全栈，内置多图 Bento 画廊与工程蓝图 |
| **设计与落地页** | 5 套全局页面皮肤（`ivory` / `sand` / `glacier` / `obsidian` / `emerald`） | ✅ 已完成 | 顶栏紧凑 `SkinPicker` 切换并持久化 `localStorage`；代码编辑区保持暗色高对比 |
| **构建、预览与代码** | 服务端 `esbuild` 虚拟文件系统打包 | ✅ 已完成 | 毫秒级将多文件 React 19 + TSX + CSS 编为自包含 HTML |
| **构建、预览与代码** | 双闭环自愈（编译自动修复 + 运行期一键修复） | ✅ 已完成 | 编译错误自动重试最多 2 轮；运行异常 `postMessage` 上报 + `Fix with AI` |
| **构建、预览与代码** | 安全隔离沙箱预览（`Desktop / Tablet / Mobile`） | ✅ 已完成 | 严格 `sandbox`，禁止授予 `allow-same-origin` |
| **构建、预览与代码** | 代码编辑器（`Cmd/Ctrl + S` 即时保存重编译） | ✅ 已完成 | 左侧文件树 + 右侧暗色等宽编辑器；编辑已发布版本自动分叉新草稿快照，保护线上稳定版本不中断 |
| **构建、预览与代码** | 不可变版本快照与一键回滚 | ✅ 已完成 | 每次成功构建生成 `v1`、`v2`… 并存入 PostgreSQL |
| **云端数据与发布** | 云端 PostgreSQL 16 REST Data API（`app_records`） | ✅ 已完成 | 集合级 JSONB 增删改查 + `X-App-Token` 隔离 + `Data` 面板 |
| **云端数据与发布** | 云端项目图片资源托管（`project_assets`） | ✅ 已完成 | 对话上传二维码 / 小程序码 / Logo / 产品实拍图自动持久化为 `/api/assets/:id`，直接嵌入页面且支持沙箱预览与泛域名跨域加载 |
| **云端数据与发布** | 一键泛域名发布（`https://<唯一前缀>.quark.notenap.com`） | ✅ 已完成 | 自动生成 7 位前缀、域名直点、发布成功最终访问链接弹窗（一键打开/复制）、行内编辑校验、下线与 `/p/:slug` 兼容兜底 |
| **云端数据与发布** | 自定义域名绑定与真实 DNS 解析校验 | ✅ 已完成 | 锚定式发布弹层、CNAME/A 记录一键复制与 `node:dns` 实时验证 |
| **云端数据与发布** | 发布前安全检查面板 | ✅ 已完成 | 检查构建状态、硬编码密钥扫描与隔离规范 |
| **云端数据与发布** | 源码归档 ZIP 导出 | ✅ 已完成 | 可选导出标准 Vite + React 19 + Tailwind 工程 ZIP |
| **账户、计费与迁移** | 免注册 `$10.00` 访客免费体验 | ✅ 已完成 | 首次访问自动建档并签发 HttpOnly JWT Cookie |
| **账户、计费与迁移** | 真实 Token 计费与 PG 事务行锁原子扣减 | ✅ 已完成 | 精确统计 input/output 与 `thoughtsTokens`（`NUMERIC(12,6)`）；顶栏、工作台与项目卡实时展示已耗金额 |
| **账户、计费与迁移** | HTTP `402` 超额拦截 + 注册无损认领项目 | ✅ 已完成 | PG 事务内原地升级游客并保留所有项目与流水 + 赠送欢迎额度 |
| **账户、计费与迁移** | BYOK（自带 Gemini API Key） | ✅ 已完成 | AES-256-GCM 加密存储，接口与 UI 仅展示脱敏尾号 |
| **云端基础设施与 CI/CD** | Docker Compose + PostgreSQL 16 + Wildcard HTTPS 部署 | ✅ 已完成 | 已上线东京 VPS（Nginx SNI + SSE 关闭缓冲 + Let's Encrypt 泛域名证书） |
| **云端基础设施与 CI/CD** | GitHub Actions CI/CD 自动部署（`.github/workflows/deploy.yml`） | ✅ 已完成 | 推送 `main` 自动执行类型检查/测试/构建门禁，通过后 SSH 滚动更新与健康校验 |
| **增长与扩展槽位** | 分析模块（GA4 / 访客行为统计） | ⏳ 未实现 | 已在工作台顶栏 `更多` 菜单预留可扩展 Panel Slot |
| **增长与扩展槽位** | SEO 自动诊断与优化 | ⏳ 未实现 | 已在工作台顶栏 `更多` 菜单预留可扩展 Panel Slot |
| **增长与扩展槽位** | GEO（生成式引擎优化） | ⏳ 未实现 | 已在工作台顶栏 `更多` 菜单预留可扩展 Panel Slot |
| **增长与扩展槽位** | 广告 / Google Ads 投放助手 | ⏳ 未实现 | 已在工作台顶栏 `更多` 菜单预留可扩展 Panel Slot |
| **后续规划** | 平台会员体系（Free / Pro / Team 档位与权益配额） | ⏳ 未实现 | 当前仅支持免注册 `$10` 体验、注册赠额与 BYOK，完整会员分档、月度配额与团队席位未实现 |
| **后续规划** | 会员订阅与在线充值支付（Stripe / 支付宝 / 微信支付） | ⏳ 未实现 | 平台订阅扣费、按量额度包充值、Webhook 幂等入账、发票与退款对账闭环未实现 |
| **后续规划** | 开放式多插件体系（Plugin / MCP 扩展） | ⏳ 未实现 | 将顶栏 `更多` 升级为标准前端 Panel Slot + 后端 Hook / MCP / Webhook 插件协议 |
| **后续规划** | 国际化 OAuth 与邮箱验证（Google / Outlook / GitHub） | ⏳ 未实现 | 支持 Google、Microsoft Outlook、GitHub 登录与国际邮箱验证（Magic Link），并支持为生成应用一键开启托管 Auth |
| **后续规划** | 支付收款插件（Stripe / 订阅计费） | ⏳ 未实现 | 基于 `app_records` 一键接入 Checkout、订阅 Webhook 与订单管理后台 |
| **后续规划** | 项目素材库与 AI 自动配图管线 | ⏳ 未实现 | 基于 `project_assets` 扩展可视化素材管理（替换 / WebP 压缩 / 预加载）及按需生图补图 |
| **后续规划** | 开放更多 Gemini 4 模型与按角色路由 | ⏳ 未实现 | 4 模型注册表已内置，当前通过 `ENABLED_GEMINI_MODELS` 仅开放 Helium |
| **后续规划** | 自定义域名自动签发独立 HTTPS 证书 | ⏳ 未实现 | 当前已支持 DNS 实时校验，独立域名自动 ACME 续签待接入 |
| **后续规划** | 多环境发布隔离（Preview / Prod） | ⏳ 未实现 | 草稿预发布环境与正式生产环境隔离上线 |
| **后续规划** | Preview 可视化点选元素编辑（Visual Editing） | ⏳ 未实现 | 在预览区点击元素直接带入上下文精准修改，并联动自动视觉/逻辑自检 |
| **后续规划** | 竞赛模式（Race Mode 多方案并行对比） | ⏳ 未实现 | 并行生成多个版本并择优保留 |
| **后续规划** | GitHub 双向同步与团队打点评审 | ⏳ 未实现 | 版本快照自动同步至用户 GitHub 仓库（Commit / PR），支持在线预览打点评论 |
| **后续规划** | 定时任务与自动化调度 | ⏳ 未实现 | MVP 后规划 |
| **后续规划** | 第三方 OAuth 连接器（GitHub / Stripe / Supabase） | ⏳ 未实现 | MVP 后规划 |
| **后续规划** | 语音输入 | ⏳ 未实现 | MVP 后规划 |

---

## 系统架构

```text
                ┌────────────────────────────────────────────────────┐
                │         前端 (React 19 + Vite + Tailwind v4)       │
                │    富内容首页 · 5 套皮肤 · 工作台 · 锚定发布弹层   │
                └─────────────────────────┬──────────────────────────┘
                                          │ HTTP / SSE（无缓冲流式）
                ┌─────────────────────────▼──────────────────────────┐
                │              Hono 服务端 (Node.js 22)              │
                │  • Smart Intent Router & 4 角色多智能体编排        │
                │  • esbuild 虚拟文件系统打包与双闭环自愈            │
                │  • Host 泛域名 / 自定义域名分发路由                │
                │  • Auth / $10 游客计费 / 注册认领 / BYOK           │
                └──────┬──────────────────────────────────┬──────────┘
                       │                                  │
         ┌─────────────▼─────────────┐      ┌─────────────▼─────────────┐
         │    PostgreSQL 16 (pg)     │      │     Google Gemini API     │
         │    + Drizzle ORM (7 表)   │      │    (@google/genai SDK)    │
         └───────────────────────────┘      └───────────────────────────┘
```

### 技术栈

| 层级 | 选型 | 亮点 |
| --- | --- | --- |
| 前端 | React 19 + TypeScript + Vite + Tailwind CSS v4 | 宽屏高质感布局（`max-w-[1400px]`），5 套全局皮肤 |
| 后端 | Node.js 22 + TypeScript + Hono | 轻快高性能，原生友好 SSE 流式输出，单进程托管 |
| 实时编译 | `esbuild` | 毫秒级多文件 React/TSX 打包为自包含 HTML |
| AI SDK | `@google/genai` (`^3.12.0`) | 默认 `gemini-helium` + `thinkingLevel: medium`，支持多模态图片 |
| 数据持久化 | PostgreSQL 16 (`pg`) + Drizzle ORM | `NUMERIC(12,6)` 精确计费、`JSONB` 集合存储、事务行锁并发安全 |
| CI/CD 与云端部署 | GitHub Actions + Docker Compose + Wildcard TLS | 全自动测试构建门禁 + SSH 滚动部署，告别本地手动 `rsync` |

---

## 云端部署与 CI/CD

### 自动部署（GitHub Actions）

每次推送至 `main` 分支（或手动触发 `workflow_dispatch`），[`.github/workflows/deploy.yml`](./.github/workflows/deploy.yml) 自动完成：

1. **`ci` 任务**：在 Node 22 + pnpm 11 环境执行 `pnpm install --frozen-lockfile`、`pnpm typecheck`、`pnpm test`、`pnpm build`。
2. **`deploy` 任务**：CI 全部通过后，通过 SSH 连接生产服务器执行 `git fetch origin main && git reset --hard origin/main`，使用 Docker Compose 重建 `quark` 容器（完整保留 `.env` 与 PostgreSQL 数据），并校验 `https://quark.notenap.com/api/health`。

必需的 GitHub Actions Secrets：

| Secret 名称 | 用途说明 |
| --- | --- |
| `TOKYO_HOST` | 生产服务器主机名或公网 IP |
| `TOKYO_USER` | SSH 部署用户名 |
| `TOKYO_SSH_KEY` | 专用 Ed25519 部署私钥 |

### 首次服务器初始化（Docker Compose）

1. 在 Linux 云服务器复制环境变量模板并填入真实配置（`GEMINI_API_KEY`、`POSTGRES_PASSWORD`、`JWT_SECRET`、`ENCRYPTION_KEY`、`PUBLISH_BASE_DOMAIN`、`PUBLISH_SERVER_IP`）：

   ```bash
   cp .env.example .env
   ```

2. 启动 PostgreSQL 16、Quark 与反向代理（支持独立 Caddy 或共存宿主机 Nginx SNI 两种模式）：

   ```bash
   # 独立 Caddy 自动 HTTPS 模式
   docker compose up -d --build

   # 与宿主机现有 Nginx SNI 共存模式（生产 VPS 当前模式）
   docker compose -f docker-compose.yml -f docker-compose.tokyo.yml up -d --build
   ```

3. 若需开启泛域名发布（`*.your-domain.com`），请添加泛域名 `A` 记录指向服务器公网 IP，签发泛域名 TLS 证书，并在反代层为 `/api/projects/*/chat` 关闭缓冲（Caddy：`flush_interval -1`；Nginx：`proxy_buffering off`）。

---

## 目录结构

```text
Quark/
├── .github/workflows/deploy.yml   # GitHub Actions CI/CD 流水线
├── apps/
│   ├── web/                       # React 19 SPA（富内容首页、5 套皮肤、案例画廊、工作台）
│   │   └── public/
│   │       ├── favicon.svg        # 定制「积木重构 Q」#06 几何徽标
│   │       └── showcase/          # 48 张精选压缩实拍图（12 个模板 × 4 张）
│   └── server/                    # Hono API（意图路由、Agent、esbuild、计费、域名、PG）
├── deploy/nginx/                  # 泛域名 Nginx SNI 配置模板
├── docs/DESIGN.md                 # 完整产品与工程设计规格书
├── docker-compose.yml             # 独立部署编排（Postgres 16 + Quark + Caddy）
├── docker-compose.tokyo.yml       # 宿主机 Nginx 共存覆盖配置
├── Dockerfile                     # 多阶段 Node 22 Alpine 镜像构建
├── Caddyfile                      # Caddy HTTPS 与无缓冲 SSE 配置
├── .env.example                   # 环境变量模板（仅含占位值）
├── AGENTS.md                      # 工程协作约定
├── README.md                      # 英文主文档（默认展示）
└── README.zh-CN.md                # 简体中文文档
```

---

## 许可证

MIT
