-- =============================================================================
-- TraceContract PostgreSQL Schema (Supabase)
-- AI-Powered Scope-Creep Detection & Change-Order Governance SaaS
-- =============================================================================

create extension if not exists "pgcrypto";

-- -----------------------------------------------------------------------------
-- 1. Projects
-- -----------------------------------------------------------------------------
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  client_name text not null,
  hourly_rate numeric(10, 2) not null default 50 check (hourly_rate >= 0),
  slack_channel_id text unique,
  raw_sow_text text,
  status text not null default 'active' check (status in ('active', 'completed')),
  created_at timestamptz not null default now()
);

create index if not exists idx_projects_status
  on public.projects (status);

create index if not exists idx_projects_created_at
  on public.projects (created_at desc);

create index if not exists idx_projects_slack_channel_id
  on public.projects (slack_channel_id)
  where slack_channel_id is not null;

-- -----------------------------------------------------------------------------
-- 2. Scope Items (Structured SOW Truth Source)
-- -----------------------------------------------------------------------------
create table if not exists public.scope_items (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  category text not null check (category in ('deliverable', 'exclusion', 'timeline', 'revision_limit')),
  title text not null,
  description text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_scope_items_project_id
  on public.scope_items (project_id);

create index if not exists idx_scope_items_project_category
  on public.scope_items (project_id, category);

-- -----------------------------------------------------------------------------
-- 3. Scope Alerts (Analyzed Client Messages & Change-Order Drafts)
-- -----------------------------------------------------------------------------
create table if not exists public.scope_alerts (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  source text not null check (source in ('slack', 'simulator')),
  sender_name text,
  client_message text not null,
  is_scope_creep boolean not null default false,
  confidence_score integer not null default 0 check (confidence_score >= 0 and confidence_score <= 100),
  contract_gap_reasoning text,
  estimated_hours numeric(8, 2) not null default 0 check (estimated_hours >= 0),
  calculated_cost numeric(12, 2) not null default 0 check (calculated_cost >= 0),
  suggested_reply text,
  status text not null default 'pending' check (status in ('pending', 'approved_billed', 'waived_free', 'dismissed')),
  created_at timestamptz not null default now()
);

create index if not exists idx_scope_alerts_project_id
  on public.scope_alerts (project_id, created_at desc);

create index if not exists idx_scope_alerts_status
  on public.scope_alerts (status);

create index if not exists idx_scope_alerts_is_scope_creep
  on public.scope_alerts (is_scope_creep)
  where is_scope_creep = true;

-- -----------------------------------------------------------------------------
-- Optional Row-Level Security (Uncomment and adapt when adding Supabase Auth)
-- -----------------------------------------------------------------------------
-- alter table public.projects enable row level security;
-- alter table public.scope_items enable row level security;
-- alter table public.scope_alerts enable row level security;
