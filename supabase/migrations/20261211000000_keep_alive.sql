-- Keeps the free-tier Supabase project awake with a real table write.
--
-- A read-only lookup that matches zero rows can fail to register as database
-- activity in Postgres stats. This table holds exactly one row whose timestamp
-- is updated at most once every 12 hours through public.heartbeat(), called by
-- workers/keep-alive once a day.

create table public.keep_alive (
  id integer primary key check (id = 1),
  touched_at timestamptz not null default now()
);

alter table public.keep_alive enable row level security;
revoke all on public.keep_alive from public, anon, authenticated;

insert into public.keep_alive (id) values (1);

create function public.heartbeat()
returns timestamptz
language sql
volatile
security definer
set search_path = ''
as $$
  update public.keep_alive
     set touched_at = now()
   where id = 1
     and touched_at < now() - interval '12 hours'
  returning touched_at;
$$;

revoke all on function public.heartbeat() from public;
grant execute on function public.heartbeat() to anon, authenticated;
