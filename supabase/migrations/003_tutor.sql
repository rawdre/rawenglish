-- Raw English — AI Tutor v2 (students, usage log). Accessed ONLY by the english-tutor edge function
-- (service role). RLS on with no policies = the public anon key sees nothing.

create table if not exists public.english_students (
  id          uuid primary key default gen_random_uuid(),
  created_at  timestamptz not null default now(),
  code        text not null unique check (code ~ '^[a-z0-9-]{4,32}$'),
  name        text check (char_length(name) <= 60),
  whatsapp    text check (whatsapp is null or whatsapp ~ '^[0-9]{10,13}$'),
  level       text not null default 'beginner' check (level in ('beginner', 'intermediate', 'advanced')),
  active      boolean not null default true,
  daily_limit int not null default 150,
  xp          int not null default 0,
  streak      int not null default 0,
  last_day    date,
  notes       text
);

create table if not exists public.english_tutor_turns (
  id          bigint generated always as identity primary key,
  student_id  uuid not null references public.english_students(id) on delete cascade,
  created_at  timestamptz not null default now(),
  mode        text not null,
  topic       text,
  user_text   text check (char_length(user_text) <= 1000),
  reply       text,
  correction  jsonb,
  tokens_in   int,
  tokens_out  int
);
create index if not exists english_tutor_turns_student_idx on public.english_tutor_turns (student_id, created_at desc);

alter table public.english_students enable row level security;
alter table public.english_tutor_turns enable row level security;

-- Existing codes from the old app (students.json) so current students keep logging in.
insert into public.english_students (code, level) values ('raw2026a', 'beginner'), ('raw2026b', 'advanced')
on conflict (code) do nothing;

-- Admin login throttle (failed attempts, hashed IP). Service role only.
create table if not exists public.english_admin_fails (
  ip_hash    text not null,
  created_at timestamptz not null default now()
);
create index if not exists english_admin_fails_idx on public.english_admin_fails (ip_hash, created_at desc);
alter table public.english_admin_fails enable row level security;
