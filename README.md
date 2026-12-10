# TraceContract

**AI-Powered Scope-Creep Detection & Change-Order Governance SaaS** for software agencies and freelancers.

TraceContract sits between your signed Statement of Work (SOW) and live client messages (Slack Events API or the built-in Client Chat Simulator). It extracts structured Deliverables, Explicit Exclusions, Revision Limits, and Timelines from PDFs or text, monitors incoming client asks in real time, flags contractual gaps with confidence scores, calculates Change-Order quotes (`estimated_hours × hourly_rate`), and auto-drafts warm, collaborative Change-Order responses.

---

## Quick Start (Under 2 Minutes — Zero Cloud Keys Required)

TraceContract ships with a pre-seeded **Local Demo Database** (`E-Commerce Web App for NovaRetail — $3,500 SOW, $60/hr`) and a built-in deterministic fallback engine so you can run and test the entire workflow immediately before adding cloud credentials.

### 1. Install Dependencies
```bash
npm install
```

### 2. Start the Development Server
```bash
npm run dev
```

### 3. Test the Live Client Chat Simulator
1. Open [http://localhost:3000](http://localhost:3000).
2. Click **Launch Demo Simulator** (or open **E-Commerce Web App for NovaRetail**).
3. In the right-hand **Client Chat Simulator**, click the one-click test prompt:
   > *"Can we also add Apple Pay and a dark mode toggle before Friday?"*
4. Watch TraceContract instantly:
   - Flag the message against NovaRetail's SOW Explicit Exclusions,
   - Calculate extra hours & Change-Order cost (`hrs × $60/hr`),
   - Populate a polite Change-Order draft in the Center Panel where you can edit hours live, copy to clipboard, **Approve & Mark Billed**, or **Waive as Goodwill**.
5. Click **+ New Project** (`/projects/new`) and click **Load Sample SaaS Contract** (or drag-and-drop any `.pdf` SOW) to test live contract ingestion and editable scope badges.

---

## Production Setup (OpenAI / Groq + Supabase + Slack)

### 1. Configure Environment Variables
```bash
cp .env.example .env.local
```

Update `.env.local` with your credentials:
- **AI Provider (Vercel AI SDK `generateObject`):** Set either `OPENAI_API_KEY` (default `gpt-4o-mini`) or `GROQ_API_KEY` (default `llama-3.3-70b-versatile`).
- **Database (Supabase):** Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` (or `SUPABASE_SERVICE_ROLE_KEY`).
- **Slack Events Webhook:** Set `SLACK_SIGNING_SECRET`, plus optional `SLACK_BOT_TOKEN` (`xoxb-...`) and `SLACK_PM_USER_ID` (`U...`) for private ephemeral scope alerts.

### 2. Run the Supabase Database Migration
Open your **Supabase Dashboard → SQL Editor**, paste the contents of [`supabase/schema.sql`](./supabase/schema.sql), and execute it.

Or via the Supabase CLI:
```bash
supabase db push --file supabase/schema.sql
```

### 3. Connect Slack Events API
1. In your Slack App settings, enable **Event Subscriptions** and set the Request URL to:
   ```text
   https://<your-domain>/api/webhooks/slack
   ```
   TraceContract handles Slack's `url_verification` challenge automatically and verifies every incoming request via `X-Slack-Signature` (HMAC-SHA256 + 5-minute replay window).
2. Subscribe to bot events: `message.channels` (and/or `message.groups`).
3. Invite your Slack bot to a client channel and bind that channel's ID (e.g., `C07NOVARETAIL`) inside the project's **Contract Truth Source** panel.

---

## Project Architecture

```text
├── app/
│   ├── api/
│   │   ├── alerts/[id]/route.ts       # PATCH alert hours, reply draft & billing status
│   │   ├── contracts/parse/route.ts   # POST PDF or text SOW parser (Zod + generateObject)
│   │   ├── health/route.ts            # GET storage, AI engine & Slack readiness
│   │   ├── messages/analyze/route.ts  # POST real-time scope-creep analyzer
│   │   ├── projects/route.ts          # GET dashboard overview, POST new project
│   │   ├── projects/[id]/route.ts     # GET / PATCH / DELETE single project
│   │   └── webhooks/slack/route.ts    # POST Slack Events API listener (HMAC-SHA256)
│   ├── projects/
│   │   ├── [id]/page.tsx              # 3-panel Project Governance Workspace
│   │   └── new/page.tsx               # Drag-and-drop SOW PDF & Text Ingestion
│   ├── layout.tsx
│   └── page.tsx                       # Revenue Protection Overview Dashboard
├── components/
│   ├── contracts/                     # SOW uploader & editable scope badge reviewer
│   ├── layout/                        # High-trust B2B SaaS top navbar
│   ├── ui/                            # Shadcn/UI primitives (Button, Card, Badge, etc.)
│   └── workspace/                     # Contract Truth, Alert Feed & Chat Simulator panels
├── lib/
│   ├── ai/                            # Vercel AI SDK provider, Zod schemas, parser & analyzer
│   ├── db/                            # Supabase client, local JSON store, unified repository
│   ├── pdf/                           # Server-side PDF text extraction (`unpdf`)
│   └── slack/                         # HMAC-SHA256 signature verification & Block Kit client
├── supabase/
│   └── schema.sql                     # PostgreSQL tables, constraints & indexes
└── types/
    └── index.ts                       # Shared strict TypeScript domain types
```

---

## Scripts

```bash
npm run dev        # Start local Next.js dev server
npm run typecheck  # Run strict TypeScript check (tsc --noEmit)
npm run build      # Create production Next.js build
npm run start      # Run production server
```
