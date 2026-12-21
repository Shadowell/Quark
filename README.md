<p align="center">
  <img src="./apps/web/public/favicon.svg" width="56" height="56" alt="Quark Logo" />
</p>

<h1 align="center">Quark</h1>

<p align="center">
  <strong>Multi-Agent App Builder — Turn Natural Language &amp; Reference Visuals into Live, Published Web Apps</strong>
</p>

<p align="center">
  <strong>English</strong> · <a href="./README.zh-CN.md">简体中文</a>
</p>

<p align="center">
  <a href="https://quark.notenap.com"><strong>Live Demo → quark.notenap.com</strong></a>
  &nbsp;·&nbsp;
  <a href="https://github.com/Shadowell/Quark">GitHub</a>
  &nbsp;·&nbsp;
  <a href="./docs/DESIGN.md">Design Spec</a>
  &nbsp;·&nbsp;
  <a href="#feature-implementation-status">Feature Matrix</a>
</p>

---

## Overview

**Quark** is a cloud-hosted, multi-agent web application builder. Describe what you want in natural language (or attach reference screenshots/wireframes), and Quark's backend multi-agent team automatically plans, architects, writes multi-file React 19 + TypeScript + Tailwind code, compiles it with server-side `esbuild`, self-heals compile/runtime errors, and publishes your app to a live wildcard HTTPS subdomain (`https://<prefix>.quark.notenap.com`).

### Core Product Principle: Smart Inside, Simple Outside

Instead of overwhelming users with manual `Team / Fast / Plan` switches or rigid approval checklists, Quark keeps all orchestration complexity inside the backend:

- **Automatic Smart Intent Router**: Classifies every prompt into `ask` (answer without touching code), `patch` (targeted 1–2 file edit), or `build` (full `Maya → Leo → Alex → Sam` multi-agent pipeline).
- **Rich Editorial Multi-Agent Homepage & 5 Skins**: Asymmetric hero with live Composer and interactive 4-core + 2-slot AI team card, 3D flip efficiency metrics, Bento differentiators, 6 numbered use cases, capability comparison table, FAQ accordion, and 5 switchable skins (`ivory`, `sand`, `glacier`, `obsidian`, `emerald`) while keeping the code editor high-contrast dark.
- **100% Cloud-Hosted with CI/CD**: Everything — multi-agent orchestration, `esbuild` compilation, PostgreSQL 16 persistence, preview isolation, and wildcard subdomain publishing — runs on Linux cloud containers deployed via GitHub Actions CI/CD. End users never install or deploy anything locally.

---

## Feature Implementation Status

> This table is maintained alongside code changes. Completed items are marked `✅ Done`; unimplemented/reserved items are marked `⏳ Not Implemented` and checked off as they ship.

| Category | Feature | Status | Notes |
| --- | --- | --- | --- |
| **Multi-Agent Engine** | Smart Intent Router (`ask` / `patch` / `build`) | ✅ Done | Automatic backend routing; zero manual mode switches |
| **Multi-Agent Engine** | 4-Role Agent Pipeline (`Maya` PM / `Leo` Architect / `Alex` Engineer / `Sam` QA) | ✅ Done | Custom ~300-line TS state machine with SSE streaming |
| **Multi-Agent Engine** | Streaming File Parser (`<quark_file>`) & Path Safety | ✅ Done | Incremental XML-style parser with allowlist & traversal guards |
| **Multi-Agent Engine** | Smart Follow-Up Suggestion Chips | ✅ Done | 2–3 contextual next-step prompts after every turn |
| **AI & Multimodality** | Google Gemini 4 Helium (`gemini-helium`) Integration | ✅ Done | Official `@google/genai` SDK; other models hidden by default via env |
| **AI & Multimodality** | User-Selectable Thinking Level (`minimal`–`xhigh`) | ✅ Done | Uses `thinkingConfig.thinkingLevel` (no deprecated `thinkingBudget`) |
| **AI & Multimodality** | Multimodal Reference Image Upload | ✅ Done | Up to 3 PNG/JPEG/WebP images (≤ 5MB each) via Gemini `inlineData` |
| **Design & Landing Pages** | 6 Flagship Landing Page Style Presets | ✅ Done | `auto` / `luxury` / `flagship` / `ev_future` / `pro_cinema` / `clean` |
| **Design & Landing Pages** | Flagship Editorial Prompt Spec & Premium Typography | ✅ Done | Full-bleed hero, spec storytelling, `Playfair Display` & `Noto Serif SC` |
| **Design & Landing Pages** | Editorial Multi-Agent Homepage & Logo `#06` | ✅ Done | Asymmetric hero + AI team roster, 3D flip metrics, Bento cards, 6 use cases, comparison table, FAQ, dark footer, and Modular Monolith `#06` emblem |
| **Design & Landing Pages** | 12 Multi-Photo Interactive Showcase Templates (≥ 4 Photos Each) | ✅ Done | 48 curated local compressed JPEGs across brand landing pages, D2C stores, ERP/CRM/ops, and full-stack tools with live Bento galleries & engineering tab |
| **Design & Landing Pages** | 5 Global Page Skins (`ivory` / `sand` / `glacier` / `obsidian` / `emerald`) | ✅ Done | Header `SkinPicker` with `localStorage` persistence; code pane stays dark |
| **Build, Preview & Code** | Server-Side `esbuild` Virtual-FS Bundler | ✅ Done | Fast multi-file React 19 + TSX + CSS → self-contained HTML |
| **Build, Preview & Code** | Dual Self-Healing Loops (Compile Auto-Fix + Runtime Fix) | ✅ Done | Auto-retries compile errors up to 2 rounds; `QUARK_RUNTIME_ERROR` + `Fix with AI` |
| **Build, Preview & Code** | Isolated Sandboxed Preview (`Desktop / Tablet / Mobile`) | ✅ Done | Strict `sandbox` without `allow-same-origin` |
| **Build, Preview & Code** | Code Editor (`Cmd/Ctrl + S` Live Recompile) | ✅ Done | File tree + dark monospace editor; editing a published version safely forks a new draft snapshot without touching the live site |
| **Build, Preview & Code** | Immutable Version Snapshots & One-Click Restore | ✅ Done | Every successful build creates `v1`, `v2`, … in PostgreSQL |
| **Cloud Data & Publish** | Cloud PostgreSQL 16 REST Data API (`app_records`) | ✅ Done | Collection-scoped JSONB CRUD with `X-App-Token` isolation + `Data` tab |
| **Cloud Data & Publish** | Cloud Project Image Asset Hosting (`project_assets`) | ✅ Done | Upload QR codes, mini-program codes, logos, or product photos in chat and embed exact hosted `/api/assets/:id` URLs directly into generated apps (CORS-safe for preview & subdomains) |
| **Cloud Data & Publish** | One-Click Wildcard Subdomain Publishing | ✅ Done | `https://<prefix>.quark.notenap.com`, editable prefix, clickable live URL, post-publish success modal with open/copy CTAs, unpublish, `/p/:slug` fallback |
| **Cloud Data & Publish** | Custom Domain Binding & Real DNS Verification | ✅ Done | Anchored Publish popover with CNAME/A guide & live `node:dns` verify |
| **Cloud Data & Publish** | Publish Security Check Panel | ✅ Done | Real build readiness & hardcoded secret scan inside Publish popover |
| **Cloud Data & Publish** | Source Archive ZIP Export | ✅ Done | Optional Vite + React 19 + Tailwind project ZIP download |
| **Auth, Quota & Billing** | Guest `$10.00` Free Trial (No Registration Required) | ✅ Done | Auto-provisioned HttpOnly JWT session on first visit |
| **Auth, Quota & Billing** | Real Token Metering & Atomic PG Row-Lock Deduction | ✅ Done | Tracks input, output & Gemini 4 `thoughtsTokens` (`NUMERIC(12,6)`); live balance & spent amounts shown in header, workspace toolbar, and project cards |
| **Auth, Quota & Billing** | HTTP `402` Quota Gate + Register & Seamless Project Claim | ✅ Done | Upgrades guest in-place inside a PG transaction + welcome bonus credits |
| **Auth, Quota & Billing** | BYOK (Bring Your Own Gemini API Key) | ✅ Done | AES-256-GCM encrypted at rest, masked in UI responses |
| **Cloud Infra & CI/CD** | Docker Compose + PostgreSQL 16 + Wildcard TLS Deployment | ✅ Done | Live on Tokyo VPS behind Nginx SNI + unbuffered SSE + Let's Encrypt wildcard cert |
| **Cloud Infra & CI/CD** | GitHub Actions CI/CD Auto-Deploy (`.github/workflows/deploy.yml`) | ✅ Done | Automated typecheck/test/build CI gate followed by SSH deploy & health check |
| **Growth & Extensions** | Analytics (GA4 / Traffic Metrics) | ⏳ Not Implemented | Extensible Panel Slot reserved under toolbar `更多` |
| **Growth & Extensions** | SEO Audit & Auto-Optimization | ⏳ Not Implemented | Extensible Panel Slot reserved under toolbar `更多` |
| **Growth & Extensions** | GEO (Generative Engine Optimization) | ⏳ Not Implemented | Extensible Panel Slot reserved under toolbar `更多` |
| **Growth & Extensions** | Ads / Google Ads Campaign Assistant | ⏳ Not Implemented | Extensible Panel Slot reserved under toolbar `更多` |
| **Future Enhancements** | Platform Membership Tiers (Free / Pro / Team) | ⏳ Not Implemented | Subscription plans, monthly credit resets, quotas & team seats (currently guest `$10`, signup bonus & BYOK only) |
| **Future Enhancements** | Online Subscription & Top-Up Payments (Stripe / Alipay / WeChat Pay) | ⏳ Not Implemented | Platform membership billing, credit pack top-ups, idempotent webhooks, invoices & refunds |
| **Future Enhancements** | Open Multi-Plugin System (Plugin / MCP Marketplace) | ⏳ Not Implemented | Upgrade `更多` Panel Slots to a standard frontend/backend plugin & MCP/Webhook protocol |
| **Future Enhancements** | Global OAuth & Email Verification (Google / Outlook / GitHub) | ⏳ Not Implemented | Support Google, Microsoft Outlook, GitHub OAuth & verified email/Magic Link — plus one-click hosted Auth for generated apps |
| **Future Enhancements** | Payments & Subscriptions Plugin (Stripe / Checkout) | ⏳ Not Implemented | One-click checkout, subscription webhooks & order dashboard on top of `app_records` |
| **Future Enhancements** | Project Asset Library & AI Image Generation Pipeline | ⏳ Not Implemented | Visual asset tab built on `project_assets` (replace, WebP compression, preload) + on-demand image generation |
| **Future Enhancements** | Multi-Model Selector Re-Enabled & Per-Agent Routing | ⏳ Not Implemented | 4-model registry already built; hidden via `ENABLED_GEMINI_MODELS` |
| **Future Enhancements** | Automatic Per-Domain HTTPS Cert Issuance (Custom Domains) | ⏳ Not Implemented | DNS verification live; automatic ACME cert provisioning pending |
| **Future Enhancements** | Multi-Environment Publishing (Preview / Prod) | ⏳ Not Implemented | Isolated staging preview vs production promotion workflow |
| **Future Enhancements** | Preview Visual Element Picker (Click-to-Edit) | ⏳ Not Implemented | Select DOM element directly inside Preview to guide patches + automated visual/logic QA checks |
| **Future Enhancements** | Race Mode (Parallel Multi-Variant Generation) | ⏳ Not Implemented | Run 2+ candidates side-by-side and pick the winner |
| **Future Enhancements** | Two-Way GitHub Sync & Inline Team Review Comments | ⏳ Not Implemented | Auto-sync version snapshots to user GitHub repos (Commit/PR) & pinned preview feedback |
| **Future Enhancements** | Scheduled Tasks & Cron Automations | ⏳ Not Implemented | Deferred past MVP |
| **Future Enhancements** | External OAuth Connectors (GitHub / Stripe / Supabase) | ⏳ Not Implemented | Deferred past MVP |
| **Future Enhancements** | Voice Prompt Input | ⏳ Not Implemented | Deferred past MVP |

---

## Architecture

```text
                ┌────────────────────────────────────────────────────┐
                │         Frontend (React 19 + Vite + Tailwind)      │
                │  Editorial Home · 5 Skins · Workspace · Publish    │
                └─────────────────────────┬──────────────────────────┘
                                          │ HTTP / SSE (unbuffered)
                ┌─────────────────────────▼──────────────────────────┐
                │              Hono Server (Node.js 22)              │
                │  • Smart Intent Router & 4-Agent Orchestrator      │
                │  • esbuild Virtual-FS Bundler & Self-Healing       │
                │  • Host Dispatch (*.quark.notenap.com / Custom)    │
                │  • Auth, Guest $10 Quota, Token Billing & BYOK     │
                └──────┬──────────────────────────────────┬──────────┘
                       │                                  │
         ┌─────────────▼─────────────┐      ┌─────────────▼─────────────┐
         │    PostgreSQL 16 (pg)     │      │     Google Gemini API     │
         │    + Drizzle ORM (7 tbls) │      │    (@google/genai SDK)    │
         └───────────────────────────┘      └───────────────────────────┘
```

### Tech Stack

| Layer | Choice | Highlights |
| --- | --- | --- |
| Frontend | React 19 + TypeScript + Vite + Tailwind CSS v4 | Wide editorial layout (`max-w-[1400px]`), 5 switchable skins |
| Backend | Node.js 22 + TypeScript + Hono | Lightweight, native SSE streaming, single-process hosting |
| Bundler | `esbuild` | Millisecond multi-file React/TSX → standalone HTML |
| AI SDK | `@google/genai` (`^3.12.0`) | Default `gemini-helium` + `thinkingLevel: medium`, multimodal images |
| Database | PostgreSQL 16 (`pg`) + Drizzle ORM | `NUMERIC(12,6)` exact billing, `JSONB` metadata & app records, row-lock txns |
| CI/CD & Hosting | GitHub Actions + Docker Compose + Wildcard TLS | Automated test/build gate & SSH deploy with zero manual `rsync` |

---

## Cloud Deployment & CI/CD

### Automated Deployment (GitHub Actions)

Every push to `main` (and manual `workflow_dispatch`) triggers [`.github/workflows/deploy.yml`](./.github/workflows/deploy.yml):

1. **`ci` job**: Runs `pnpm install --frozen-lockfile`, `pnpm typecheck`, `pnpm test`, and `pnpm build` on Node 22 + pnpm 11.
2. **`deploy` job**: After `ci` passes, connects over SSH to the production Linux host, executes `git fetch origin main && git reset --hard origin/main`, rebuilds the `quark` container with Docker Compose (preserving `.env` and PostgreSQL data), and verifies `https://quark.notenap.com/api/health`.

Required GitHub repository secrets:

| Secret | Description |
| --- | --- |
| `TOKYO_HOST` | Production VPS hostname or public IP address |
| `TOKYO_USER` | SSH deployment user |
| `TOKYO_SSH_KEY` | Dedicated Ed25519 private SSH deploy key |

### Initial Server Setup (Docker Compose)

1. Copy the environment template on your Linux server and configure secrets (`GEMINI_API_KEY`, `POSTGRES_PASSWORD`, `JWT_SECRET`, `ENCRYPTION_KEY`, `PUBLISH_BASE_DOMAIN`, `PUBLISH_SERVER_IP`):

   ```bash
   cp .env.example .env
   ```

2. Launch PostgreSQL 16, Quark, and reverse proxy (standalone Caddy mode or host Nginx SNI override):

   ```bash
   # Standalone with Caddy auto-HTTPS
   docker compose up -d --build

   # Coexisting behind host Nginx SNI (production VPS pattern)
   docker compose -f docker-compose.yml -f docker-compose.tokyo.yml up -d --build
   ```

3. For wildcard subdomain publishing (`*.your-domain.com`), add a wildcard `A` record pointing to your server IP, issue a wildcard TLS certificate, and ensure SSE buffering is disabled on `/api/projects/*/chat` (`flush_interval -1` in Caddy or `proxy_buffering off` in Nginx).

---

## Project Structure

```text
Quark/
├── .github/workflows/deploy.yml   # GitHub Actions CI/CD pipeline
├── apps/
│   ├── web/                       # React 19 SPA (Rich Home, 5 Skins, Showcase, Workspace)
│   │   └── public/
│   │       ├── favicon.svg        # Modular Monolith #06 geometric emblem
│   │       └── showcase/          # 48 curated compressed photos (4 per template × 12)
│   └── server/                    # Hono API (Router, Agents, esbuild, Billing, Domains, PG)
├── deploy/nginx/                  # Reference Nginx wildcard SNI site config
├── docs/DESIGN.md                 # Detailed product & architecture specification
├── docker-compose.yml             # Standalone Compose (Postgres 16 + Quark + Caddy)
├── docker-compose.tokyo.yml       # Host-Nginx coexistence override
├── Dockerfile                     # Multi-stage Node 22 Alpine build
├── Caddyfile                      # Caddy HTTPS & unbuffered SSE config
├── .env.example                   # Environment template (placeholders only)
├── AGENTS.md                      # Engineering conventions
├── README.md                      # English documentation (default)
└── README.zh-CN.md                # Simplified Chinese documentation
```

---

## License

MIT
