# MockForge — Plan

**AI-powered mock API & forms hosting platform**
Small-team internal tool · cost-minimized stack · TypeScript end-to-end

---

## 1. Executive Summary

MockForge lets a small team describe an API in plain English and get a live,
callable mock endpoint back in seconds — complete with fake data, a data
editor, and usage reporting. It replaces ad-hoc `json-server` instances and
hand-rolled Postman mocks with one shared, multi-user platform.

Core loop: **describe → AI drafts the spec → review/edit → live URL → team
calls it from Postman/Cursor/their app → usage shows up in reports.**

---

## 2. Recommended Technology Stack

Everything below has a free or near-free tier, which matters for "small
team, minimize cost." All pieces speak TypeScript, matching your existing
Cursor + GitHub workflow.

| Layer | Choice | Why | Cost at small scale |
|---|---|---|---|
| Frontend + server | **Next.js 15** (App Router) + TypeScript | One framework for UI *and* API routes — the mock-serving engine and the admin UI live in the same app | Free (open source) |
| UI kit | **Tailwind CSS + shadcn/ui** | Fast to build, no design-system licensing, works great with Cursor's autocomplete | Free |
| Hosting | **Vercel** | Zero-ops deploys, GitHub-integrated, generous free tier, scales to serverless automatically | $0 (Hobby) → $20/mo (Pro) if you outgrow Hobby's non-commercial terms |
| Auth | **Supabase Auth** | Email/password out of the box (signup, login, reset), no need to hand-roll bcrypt/session logic | Free tier |
| Database | **Supabase Postgres** | Managed Postgres + Row Level Security for multi-tenant isolation, same account as Auth | Free tier (500MB, pauses when idle) |
| ORM | **Prisma** | Typed schema, migrations, plays well with Cursor/Claude code generation | Free |
| AI | **Anthropic Claude API** (Claude Sonnet 5) | Parses "describe your API" into a structured spec; generates realistic/contextual sample data | Pay-per-token — pennies at this volume |
| Bulk fake data | **@faker-js/faker** | Instant, free, offline generation of names/emails/dates/etc. for large record counts | Free |
| Charts | **Tremor** or **Recharts** | Reporting dashboards | Free |
| API interop | **Postman** (existing account) | Auto-export each project as an OpenAPI 3.0 spec + Postman Collection for import | Free (your existing account) |
| Rate limiting | **Upstash Redis** | Serverless Redis, per-API-key rate limits on public mock endpoints | Free tier |
| Source control / CI | **GitHub + GitHub Actions** | Lint/typecheck on push, auto-deploy via Vercel's GitHub integration | Free for private repos at this scale |
| Local/dev tooling | **Cursor**, **Claude Code** | Building and iterating on the codebase | Existing accounts |

**Not used, deliberately:** a separate backend framework (Express/FastAPI) or
container orchestration (Kubernetes) — unnecessary complexity for this
scale. Next.js route handlers cover both the admin API and the mock-serving
engine.

---

## 3. Architecture

Three logical planes inside **one Next.js app**:

```mermaid
flowchart TB
    subgraph Client["Browser"]
        UI["Admin UI (React)\nlogin · projects · AI composer · data grid · reports"]
        Caller["External caller\n(Postman, curl, another app under test)"]
    end

    subgraph Vercel["Vercel — Next.js App"]
        ControlAPI["Control-plane routes\n/app/api/projects, /endpoints, /data, /reports"]
        AIRoute["AI orchestration route\n/app/api/ai/generate-spec"]
        MockGW["Mock-serving gateway\n/app/api/m/[project]/[...path]"]
    end

    subgraph Supabase["Supabase"]
        Auth["Auth (email/password)"]
        DB["Postgres\nusers · projects · endpoints · mock records · logs · api keys\n(Row Level Security)"]
    end

    Claude["Anthropic Claude API"]
    Upstash["Upstash Redis\n(rate limiting)"]

    UI -->|session| Auth
    UI --> ControlAPI
    UI --> AIRoute
    ControlAPI --> DB
    AIRoute --> Claude
    AIRoute --> DB
    Caller -->|API key or public| MockGW
    MockGW --> DB
    MockGW --> Upstash
    MockGW -.->|async| DB
```

- **Control plane** — authenticated admin UI + routes for CRUD on
  projects/endpoints/data/reports. Gated by Supabase session.
- **AI orchestration** — a server route sends the user's plain-English
  request to Claude with a strict JSON schema (via tool use), gets back a
  structured endpoint spec, validates it with Zod, and returns a draft for
  the user to review before anything is saved.
- **Mock-serving gateway** — a catch-all route
  (`/api/m/[projectSlug]/[...path]`) that real external callers hit. On each
  request it looks up the matching endpoint definition, checks the API key
  (if the endpoint isn't public), returns a response (static JSON,
  faker-templated, or simulated CRUD against stored records), and logs the
  call asynchronously for reporting.

This split matters: the mock gateway must stay fast and simple (it's what
your team's other tools actually call), while the control plane can be as
rich as needed.

---

## 4. Data Model

```prisma
model Profile {
  id          String   @id // = Supabase auth.users.id
  email       String   @unique
  displayName String?
  avatarUrl   String?
  createdAt   DateTime @default(now())

  ownedProjects  Project[]       @relation("ProjectOwner")
  memberships    ProjectMember[]
}

model Project {
  id          String   @id @default(cuid())
  name        String
  slug        String   @unique
  description String?
  ownerId     String
  owner       Profile  @relation("ProjectOwner", fields: [ownerId], references: [id])
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  members     ProjectMember[]
  endpoints   Endpoint[]
  records     MockRecord[]
  apiKeys     ApiKey[]
  requestLogs RequestLog[]
}

model ProjectMember {
  projectId String
  userId    String
  role      Role     @default(EDITOR)
  project   Project  @relation(fields: [projectId], references: [id])
  member    Profile  @relation(fields: [userId], references: [id])

  @@id([projectId, userId])
}

enum Role {
  OWNER
  EDITOR
  VIEWER
}

model Endpoint {
  id             String   @id @default(cuid())
  projectId      String
  project        Project  @relation(fields: [projectId], references: [id])
  method         String   // GET/POST/PUT/PATCH/DELETE
  path           String   // e.g. /todos/:id
  description    String?
  requestSchema  Json?    // JSON Schema for validation
  responseSchema Json?    // JSON Schema describing shape
  responseMode   ResponseMode @default(STATIC)
  staticResponse Json?
  statusCode     Int      @default(200)
  latencyMs      Int      @default(0)
  authRequired   Boolean  @default(true)
  createdAt      DateTime @default(now())
  updatedAt      DateTime @updatedAt

  @@unique([projectId, method, path])
}

enum ResponseMode {
  STATIC     // fixed JSON
  TEMPLATED  // faker-templated per call
  CRUD       // reads/writes MockRecord rows as a fake table
}

model MockRecord {
  id         String   @id @default(cuid())
  projectId  String
  project    Project  @relation(fields: [projectId], references: [id])
  collection String   // groups records, e.g. "todos"
  data       Json
  createdAt  DateTime @default(now())
  updatedAt  DateTime @updatedAt
}

model ApiKey {
  id         String    @id @default(cuid())
  projectId  String
  project    Project   @relation(fields: [projectId], references: [id])
  label      String
  keyHash    String    // never store raw key
  keyPrefix  String    // shown in UI, e.g. "mf_live_ab12"
  createdAt  DateTime  @default(now())
  lastUsedAt DateTime?
  revokedAt  DateTime?
}

model RequestLog {
  id          String   @id @default(cuid())
  projectId   String
  project     Project  @relation(fields: [projectId], references: [id])
  endpointId  String?
  method      String
  path        String
  statusCode  Int
  latencyMs   Int
  apiKeyId    String?
  requestedAt DateTime @default(now())
  ip          String?
  userAgent   String?
}
```

Design choices worth noting:
- `Json` columns (`requestSchema`, `responseSchema`, `staticResponse`,
  `data`) keep the schema additive — new field shapes don't require
  migrations, which matters since you expect to add functionality later.
- `ProjectMember` (not a heavier Org/Team concept) is enough for "multiple
  users" + small-team sharing without over-building.
- `ResponseMode` is an enum specifically so new modes (e.g. a future
  `PROXY` mode that forwards to a real backend) can be added later without
  breaking existing projects.

---

## 5. Core Feature Design

### AI-powered creation (the headline feature)
1. User opens a project and types a plain-English description in a chat-style
   composer: *"REST API for a todo list — id, title, done, dueDate. Support
   list, get, create, update, delete."*
2. Server route sends this to Claude with a Zod-backed tool schema
   requesting a structured spec (endpoints, methods, paths, request/response
   schemas, 5 sample records).
3. Claude's structured output is validated, then rendered as an **editable
   draft** — nothing is saved yet.
4. User reviews/tweaks in a form (or just says "add pagination" and Claude
   revises the draft — conversational refinement, not one-shot).
5. On confirm: `Endpoint` rows + seed `MockRecord` rows are created, and the
   mock URLs go live immediately.

### Manual/mixed authoring
Power users can skip AI entirely: a form-based endpoint editor (method,
path, JSON Schema for request/response, static response body, status code,
simulated latency) for people who want precise control.

### Data management
A "Data" tab per project shows a spreadsheet-style grid (TanStack Table)
bound to `MockRecord` rows for a collection. Inline edit/add/delete, plus:
- **Generate N rows** — Faker maps schema field types (name, email, date,
  number ranges, enums) to realistic bulk data instantly, no API cost.
- **Generate realistic/contextual data** — routes a small batch through
  Claude when domain-specific plausibility matters more than volume (e.g.
  "generate 10 realistic support tickets"), capped in size to control cost.

### Reporting
Per-project dashboard: requests over time, status-code breakdown, top
endpoints, average latency, plus a cross-project rollup on the home
dashboard. CSV export. Backed by `RequestLog`, written asynchronously by the
mock gateway so logging never slows down a mock response.

### Multi-user collaboration
Invite a teammate to a project by email; role (`OWNER` / `EDITOR` /
`VIEWER`) gates what they can do. `OWNER` also manages membership, API keys,
and project deletion.

---

## 6. Security & Multi-Tenancy

- **Row Level Security** in Supabase Postgres scopes every control-plane
  query by project membership — a user literally cannot query another
  team's rows, even if application code has a bug.
- **API keys** for the mock gateway are hashed at rest; only a prefix
  (`mf_live_ab12…`) is ever shown again after creation.
- Endpoints are **public or key-gated per-endpoint** — public is useful for
  quick demos, key-gated is the default for anything meant to simulate a
  real integration.
- **Rate limiting** per API key via Upstash, so one runaway test script
  can't take down the shared instance for the rest of the team.
- All input (AI-drafted specs included) is validated with **Zod** before
  it touches the database.
- Secrets (`ANTHROPIC_API_KEY`, `DATABASE_URL`, Supabase service role key)
  live only in Vercel environment variables — never shipped to the client.

---

## 7. Build Plan

Rough phases for a small team building part-time. Each phase produces
something demoable.

| Phase | Deliverable |
|---|---|
| 0 | Repo scaffold, Supabase + Vercel + Anthropic accounts wired up |
| 1 | Auth (signup/login/reset) + user profile page |
| 2 | Project CRUD + membership/invites |
| 3 | Manual endpoint builder + mock-serving gateway (static responses only) |
| 4 | Request logging + basic reporting dashboard |
| 5 | AI-powered spec generation (the headline feature) |
| 6 | Data tab: manual grid editing + Faker bulk generation |
| 7 | AI-assisted contextual data generation |
| 8 | API keys, per-endpoint auth, rate limiting |
| 9 | OpenAPI/Postman export, polish, write the real user manual against the real UI |

Phases 3–4 are the minimum viable product — a team can already replace
`json-server` at that point. Phase 5 is what makes it *MockForge* instead
of "yet another mock server."

---

## 8. Local Development Setup

This machine currently has **git only** — no Node.js. To build:

```bash
# 1. Install Node via nvm (recommended over a system-wide installer)
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.1/install.sh | bash
nvm install --lts

# 2. Enable pnpm
corepack enable pnpm

# 3. From the project root, once scaffolded:
pnpm install
pnpm dev
```

Accounts to create (all free tier to start):
- **Supabase** — new project → grab `DATABASE_URL`, anon key, service role key
- **Vercel** — import the GitHub repo → auto-deploy on push
- **Anthropic Console** (console.anthropic.com — separate from your claude.ai
  login) → generate an `ANTHROPIC_API_KEY`
- **Upstash** — new Redis database → grab REST URL + token (can defer to
  Phase 8)

---

## 9. User Manual (v1 target)

*(Written against the planned UI — doubles as the acceptance spec for
Phases 0–9, and becomes the real manual once built.)*

**Signing up / logging in**
Go to the app URL → "Sign up" with email + password → check email to
confirm → log in. Forgot password uses the standard reset-email flow.

**Creating a project — the AI way**
Dashboard → "New Project" → type what you need in plain English (e.g. "An
API for managing customer support tickets: id, subject, status, priority,
createdAt. Full CRUD."). Review the drafted endpoints and sample data. Ask
for changes in the same box ("add a `PATCH /tickets/:id/status`
endpoint") or edit fields directly. Click **Confirm** to go live.

**Creating a project — manually**
Project → "Add Endpoint" → choose method + path → define request/response
JSON Schema → set a static response body, status code, and optional
simulated latency → Save.

**Calling your mock API**
Every project gets a base URL:
`https://<your-app>.vercel.app/api/m/<project-slug>/...`
If the endpoint requires auth, pass your project's API key as
`Authorization: Bearer <key>`. Import the project's OpenAPI/Postman export
(Project → "Export") to get a ready-made Postman collection.

**Managing data**
Project → "Data" tab → pick a collection → edit rows inline, add/delete
rows, or click "Generate Data" to bulk-create realistic records (choose
Faker for speed or AI for contextual realism).

**Reports**
Project → "Reports" tab for that project's traffic; the main Dashboard
shows a rollup across every project you're a member of. Export to CSV from
either view.

**Team & profile**
Profile menu → "Settings" to update your display name/avatar/password.
Inside a project, "Members" tab to invite teammates by email and set their
role (Owner / Editor / Viewer). "API Keys" tab to create/revoke keys.

---

## 10. Cost Summary

At small-team scale, everything above fits inside free tiers except AI
tokens, which run pennies per month for this usage pattern:

| Item | Monthly cost |
|---|---|
| Vercel Hobby | $0 (upgrade to Pro, $20/mo, only if Hobby's non-commercial terms become an issue) |
| Supabase Free | $0 (500MB DB, pauses when idle) |
| Anthropic API | ~$1–5/mo at light internal usage |
| Upstash Free | $0 |
| **Total** | **~$0–5/mo**, up to ~$25/mo if you graduate to Vercel Pro |
