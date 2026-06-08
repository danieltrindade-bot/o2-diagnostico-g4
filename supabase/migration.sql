-- =============================================================================
-- Diagnóstico O2 + G4 — schema de captação de leads
-- Rode este SQL no painel do Supabase: Project → SQL Editor → New query → Run
-- =============================================================================

create extension if not exists "pgcrypto";

create table if not exists public.diagnostics (
  id               uuid primary key default gen_random_uuid(),
  created_at       timestamptz not null default now(),
  name             text not null,
  company          text not null,
  email            text not null,
  whatsapp         text not null,
  revenue_monthly  numeric not null default 0,
  challenges       text[] not null default '{}',
  challenges_other text not null default '',
  answers          jsonb not null default '{}'::jsonb,
  overall_score    integer not null default 0,
  grade            integer not null default 0,
  maturity_label   text not null default '',
  loss_min         numeric not null default 0,
  loss_max         numeric not null default 0
);

create index if not exists diagnostics_created_at_idx
  on public.diagnostics (created_at desc);

-- Row Level Security ----------------------------------------------------------
alter table public.diagnostics enable row level security;

-- Qualquer visitante (anon) pode ENVIAR um diagnóstico.
drop policy if exists "public can insert diagnostics" on public.diagnostics;
create policy "public can insert diagnostics"
  on public.diagnostics
  for insert
  to anon, authenticated
  with check (true);

-- Apenas usuários autenticados (admins) podem LER as respostas.
drop policy if exists "authenticated can read diagnostics" on public.diagnostics;
create policy "authenticated can read diagnostics"
  on public.diagnostics
  for select
  to authenticated
  using (true);

-- (Opcional) admins podem apagar.
drop policy if exists "authenticated can delete diagnostics" on public.diagnostics;
create policy "authenticated can delete diagnostics"
  on public.diagnostics
  for delete
  to authenticated
  using (true);
