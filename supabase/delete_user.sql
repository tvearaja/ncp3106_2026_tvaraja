-- Admin-only RPC that permanently deletes another account (auth user + profile).
-- Blocks deleting yourself. Run once in Supabase > SQL Editor (also included in schema.sql).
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
