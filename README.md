# MockForge

AI-powered mock API & forms hosting platform. See [PLAN.md](./PLAN.md) for
the full technology, architecture, and build plan — this repo is the Phase 0
scaffold from that plan.

## Status

Scaffold only: folder structure, Prisma schema, and stub route handlers for
the three architectural planes (control plane, AI orchestration, mock
gateway). No `node_modules` yet — this machine didn't have Node.js installed
when the scaffold was created.

## Getting started

```bash
# 1. Install Node (nvm recommended)
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.1/install.sh | bash
nvm install --lts
corepack enable pnpm

# 2. Install dependencies
pnpm install

# 3. Copy env vars and fill in Supabase/Anthropic credentials
cp .env.example .env

# 4. Push the Prisma schema to your Supabase Postgres instance
pnpm db:generate
pnpm db:migrate

# 5. Run the dev server
pnpm dev
```

See [PLAN.md](./PLAN.md) section 8 for account setup (Supabase, Vercel,
Anthropic Console) and section 7 for the phase-by-phase build order.
