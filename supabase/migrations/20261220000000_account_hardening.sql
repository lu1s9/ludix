-- V1.2 security & GRC hardening:
--   1. Cumulative per-account storage quota (100 images / 50 MB) and strict
--      `<uid>/<hash-or-uuid>.jpg` path enforcement on `activity-images`.
--   2. Server-side check for unreferenced image paths so deleted or edited
--      activities can safely clean up orphan JPEGs without breaking shared
--      content-hash references in other activities.
--   3. Self-service account deletion (`delete_my_account`) for ARCO / GDPR
--      Art. 17 / Google Play compliance.

-- Zero-argument quota check: uses auth.uid() internally so an account can
-- never probe another account's storage usage (prevents BOLA / enumeration).
create or replace function public.can_upload_image()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select
    (select auth.uid()) is not null
    and count(*) < 100
    and coalesce(sum(coalesce((metadata ->> 'size')::bigint, 0)), 0) < 52428800
  from storage.objects
  where bucket_id = 'activity-images'
    and (storage.foldername(name))[1] = (select auth.uid())::text;
$$;

revoke all on function public.can_upload_image() from public, anon;
grant execute on function public.can_upload_image() to authenticated;

drop policy if exists "Owners upload their images" on storage.objects;

create policy "Owners upload their images"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'activity-images'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and name ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[0-9a-f-]{36,64}\.jpg$'
    and public.can_upload_image()
  );

-- Returns only the caller's candidate `<uid>/<file>.jpg` paths that are no
-- longer referenced by any of the caller's remaining activities.
create or replace function public.unreferenced_image_paths(candidate_paths text[])
returns text[]
language sql
stable
security invoker
set search_path = ''
as $$
  select coalesce(array_agg(distinct p), '{}'::text[])
  from unnest(coalesce(candidate_paths, '{}'::text[])) as p
  where split_part(p, '/', 1) = (select auth.uid())::text
    and p ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[0-9a-f-]{36,64}\.jpg$'
    and not exists (
      select 1
      from public.activities a
      where a.owner_id = (select auth.uid())
        and strpos(a.data::text, p) > 0
    );
$$;

revoke all on function public.unreferenced_image_paths(text[]) from public, anon;
grant execute on function public.unreferenced_image_paths(text[]) to authenticated;

-- Permanently deletes the signed-in user's activities and auth account.
-- Callers should first remove files under `activity-images/<uid>/` via the
-- Storage API so underlying object-storage blobs are deleted cleanly.
create or replace function public.delete_my_account()
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'not_authenticated' using errcode = 'insufficient_privilege';
  end if;

  delete from public.activities where owner_id = uid;
  delete from auth.users where id = uid;
end;
$$;

revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
