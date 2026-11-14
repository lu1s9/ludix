-- Activities saved to an account, and the images they use.
--
-- Access rules:
--   * An owner can read, create, update and delete their own activities.
--   * Nobody else can read the table. A shared activity is reached only
--     through get_public_activity(id), so it takes knowing the id (the link)
--     to open one: shared activities cannot be listed or enumerated.

create table public.activities (
  id uuid primary key,
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  -- The activity JSON, same contract the app validates (src/core/types.ts).
  data jsonb not null,
  is_public boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint activities_data_matches_id check ((data ->> 'id') = id::text),
  -- Images live in Storage, so the JSON stays small. This caps abuse.
  constraint activities_data_size check (octet_length(data::text) <= 300000)
);

create index activities_owner_id_idx on public.activities (owner_id);

alter table public.activities enable row level security;

create policy "Owners read their activities"
  on public.activities for select to authenticated
  using ((select auth.uid()) = owner_id);

create policy "Owners create their activities"
  on public.activities for insert to authenticated
  with check ((select auth.uid()) = owner_id);

create policy "Owners update their activities"
  on public.activities for update to authenticated
  using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);

create policy "Owners delete their activities"
  on public.activities for delete to authenticated
  using ((select auth.uid()) = owner_id);

-- Table privileges: signed-in users only. RLS then narrows it to their rows.
revoke all on public.activities from anon, authenticated;
grant select, insert, update, delete on public.activities to authenticated;

-- Keeps updated_at honest and stops a row from changing owner.
create function public.activities_before_write()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'UPDATE' then
    new.owner_id := old.owner_id;
    new.created_at := old.created_at;
  end if;
  new.updated_at := now();
  return new;
end;
$$;

create trigger activities_before_write
  before insert or update on public.activities
  for each row execute function public.activities_before_write();

-- A generous per-account cap, so one account cannot fill the database.
create function public.activities_enforce_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- Saving an existing activity arrives as an upsert, which fires this
  -- trigger too. It adds no row, so it must never be refused.
  if exists (select 1 from public.activities where id = new.id) then
    return new;
  end if;
  -- One insert at a time per account: without this lock, simultaneous
  -- inserts would each count the rows before the others commit.
  perform pg_advisory_xact_lock(hashtextextended(new.owner_id::text, 0));
  if (select count(*) from public.activities where owner_id = new.owner_id) >= 500 then
    raise exception 'activity_limit_reached' using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

create trigger activities_enforce_limit
  before insert on public.activities
  for each row execute function public.activities_enforce_limit();

-- The only way to read someone else's activity: by id, and only if shared.
-- Also serves as the daily keep-alive query (see workers/keep-alive).
create function public.get_public_activity(activity_id uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select data from public.activities where id = activity_id and is_public;
$$;

revoke all on function public.get_public_activity(uuid) from public;
grant execute on function public.get_public_activity(uuid) to anon, authenticated;
revoke all on function public.activities_before_write() from public, anon, authenticated;
revoke all on function public.activities_enforce_limit() from public, anon, authenticated;

-- Images. The bucket is public so shared activities can show them to
-- anyone who has the link; file names are content hashes, not guessable.
-- Each account writes only inside its own folder: <user id>/<file>.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('activity-images', 'activity-images', true, 1048576, array['image/jpeg']);

create policy "Owners upload their images"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'activity-images'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "Owners read their images"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'activity-images'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "Owners delete their images"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'activity-images'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
