-- Single administrator rule: only one profile may ever hold role 'admin'.
-- The admin cannot be deleted, demoted, rejected or disabled. The admin cannot be deleted by the RPC either.
-- Run once in Supabase > SQL Editor.
--
-- BEFORE running: check that at most one admin exists. This index fails if there are two.
--   select id, role, status from public.profiles where role = 'admin';
--
-- AFTER running: make the first account the admin (replace the UUID, from Authentication > Users):
--   update public.profiles set role = 'admin', status = 'approved' where id = 'YOUR_FIRST_ACCOUNT_UUID';

-- At most one row can have role = 'admin'.
create unique index if not exists flowguard_single_admin
  on public.profiles ((role)) where role = 'admin';

-- Blocks changes to, or deletion of, the admin row (also for direct API calls).
create or replace function public.flowguard_protect_admin()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'DELETE' then
    if old.role = 'admin' then
      raise exception 'The administrator account cannot be deleted.';
    end if;
    return old;
  end if;
  if old.role = 'admin' and (new.role <> 'admin' or new.status <> 'approved') then
    raise exception 'The administrator account cannot be demoted, rejected or disabled.';
  end if;
  return new;
end;
$$;

drop trigger if exists flowguard_protect_admin on public.profiles;
create trigger flowguard_protect_admin
  before update or delete on public.profiles
  for each row execute function public.flowguard_protect_admin();

-- Admin-only account deletion (also in supabase/delete_user.sql).
create or replace function public.flowguard_delete_user(target_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.flowguard_is_admin() then
    raise exception 'Administrator access required.';
  end if;
  if target_id = auth.uid() then
    raise exception 'You cannot delete your own account.';
  end if;
  delete from auth.users where id = target_id;
end;
$$;

revoke all on function public.flowguard_delete_user(uuid) from public;
grant execute on function public.flowguard_delete_user(uuid) to authenticated;
