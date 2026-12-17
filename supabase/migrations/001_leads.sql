-- Raw English — lead pipeline
-- Leads enter ONLY through the `lead` edge function (service role). The public anon key
-- can't read or write anything here; André reads/updates through /admin after logging in.

create extension if not exists pgcrypto;

-- Stages of the funnel (order matters for the board)
do $$ begin
  create type english_lead_stage as enum ('novo', 'contato', 'agendada', 'aula_paga', 'matriculado', 'perdido');
exception when duplicate_object then null; end $$;

create table if not exists public.english_leads (
  id            uuid primary key default gen_random_uuid(),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  name          text not null check (char_length(name) between 2 and 80),
  whatsapp      text not null check (whatsapp ~ '^[0-9]{10,13}$'),   -- digits only, with DDD
  email         text check (email is null or char_length(email) <= 120),
  source        text not null default 'site',          -- form | mascot | test | ...
  interest      text,                                  -- avaliacao, essencial, pro, vip, empresa...
  level         text,                                  -- self-declared or test result
  test_score    smallint check (test_score between 0 and 15),
  best_time     text,
  goal          text check (goal is null or char_length(goal) <= 300),
  lang          text not null default 'pt',
  page          text,
  utm           jsonb not null default '{}'::jsonb,
  stage         english_lead_stage not null default 'novo',
  temperature   text not null default 'morno' check (temperature in ('quente', 'morno', 'frio')),
  score         smallint not null default 0,
  next_followup date,
  lost_reason   text,
  value_month   numeric(10,2),                         -- plan value once enrolled
  touches       int not null default 1                 -- how many times the same person came back
);

create unique index if not exists english_leads_whatsapp_open_idx
  on public.english_leads (whatsapp) where stage not in ('matriculado', 'perdido');
create index if not exists english_leads_stage_idx on public.english_leads (stage, created_at desc);
create index if not exists english_leads_followup_idx on public.english_leads (next_followup) where next_followup is not null;

-- Timeline: every submission, stage change, note and WhatsApp touch
create table if not exists public.english_lead_events (
  id         bigint generated always as identity primary key,
  lead_id    uuid not null references public.english_leads(id) on delete cascade,
  created_at timestamptz not null default now(),
  kind       text not null check (kind in ('entrada', 'retorno', 'etapa', 'nota', 'whatsapp', 'ligacao')),
  body       text check (char_length(body) <= 2000),
  meta       jsonb not null default '{}'::jsonb
);
create index if not exists english_lead_events_lead_idx on public.english_lead_events (lead_id, created_at desc);

-- Who can open /admin (André). Add rows by e-mail.
create table if not exists public.english_lead_admins (
  email text primary key
);

-- Simple per-IP rate limit used by the edge function (IP stored hashed)
create table if not exists public.english_lead_rate (
  ip_hash    text not null,
  created_at timestamptz not null default now()
);
create index if not exists english_lead_rate_idx on public.english_lead_rate (ip_hash, created_at desc);

-- updated_at + automatic stage event
create or replace function public.english_leads_touch() returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  if tg_op = 'UPDATE' and new.stage is distinct from old.stage then
    insert into public.english_lead_events (lead_id, kind, body, meta)
    values (new.id, 'etapa', old.stage || ' → ' || new.stage, jsonb_build_object('from', old.stage, 'to', new.stage));
  end if;
  return new;
end $$;

drop trigger if exists english_leads_touch on public.english_leads;
create trigger english_leads_touch before update on public.english_leads
  for each row execute function public.english_leads_touch();

-- ---------- Row Level Security ----------
create or replace function public.is_english_lead_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.english_lead_admins where email = lower(auth.jwt() ->> 'email'));
$$;

alter table public.english_leads       enable row level security;
alter table public.english_lead_events enable row level security;
alter table public.english_lead_admins enable row level security;
alter table public.english_lead_rate   enable row level security;

drop policy if exists english_leads_admin_all on public.english_leads;
create policy english_leads_admin_all on public.english_leads
  for all to authenticated using (public.is_english_lead_admin()) with check (public.is_english_lead_admin());

drop policy if exists english_events_admin_all on public.english_lead_events;
create policy english_events_admin_all on public.english_lead_events
  for all to authenticated using (public.is_english_lead_admin()) with check (public.is_english_lead_admin());

drop policy if exists english_admins_self on public.english_lead_admins;
create policy english_admins_self on public.english_lead_admins
  for select to authenticated using (email = lower(auth.jwt() ->> 'email'));
-- english_lead_rate: no policies → only the service role (edge function) touches it.

grant select, insert, update, delete on public.english_leads, public.english_lead_events to authenticated;
grant select on public.english_lead_admins to authenticated;
grant usage on type english_lead_stage to authenticated;

-- Funnel numbers for the dashboard
create or replace view public.english_lead_funnel with (security_invoker = true) as
  select stage, count(*)::int as total,
         count(*) filter (where created_at >= date_trunc('month', now()))::int as this_month
  from public.english_leads group by stage;
grant select on public.english_lead_funnel to authenticated;
