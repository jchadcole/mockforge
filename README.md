# MockForge

AI-powered mock API hosting platform. Describe an API in plain English, get
a live mock endpoint back — plus manual endpoint authoring, per-project API
keys, team membership with roles, and usage reporting.

See [PLAN.md](./PLAN.md) for the full technology, architecture, and build
plan this project follows.

## Status

Phases 1–5 of the build plan are done and verified: auth, project/endpoint/
API-key management, AI-powered endpoint generation via Claude, and a
per-project reporting dashboard. Endpoints currently support static
responses with path parameters (e.g. `/tickets/:id`); real CRUD-backed data
(POST/PATCH/DELETE actually mutating records a later GET reflects) is not
built yet — see PLAN.md's Phase 6.

## Getting started

```bash
# 1. Install Node (nvm recommended) if you don't have it
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.1/install.sh | bash
nvm install --lts
corepack enable pnpm

# 2. Install dependencies
pnpm install

# 3. Copy env vars and fill in your Supabase/Anthropic credentials
cp .env.example .env

# 4. Push the Prisma schema to your Supabase Postgres instance
pnpm db:generate
pnpm db:migrate

# 5. Run the dev server
pnpm dev
```

See PLAN.md section 8 for account setup (Supabase, Vercel, Anthropic
Console) and section 7 for the phase-by-phase build order.
