create extension if not exists pgcrypto;

create table if not exists public.pipes (
  id uuid primary key default gen_random_uuid(),
  pipe_code text not null unique check (pipe_code in ('PIPE-A','PIPE-B')),
  name text not null,
  description text,
  created_at timestamptz not null default now()
);

insert into public.pipes(pipe_code,name,description) values
  ('PIPE-A','Pipe A','FlowGuard monitored drainage pipe A'),
  ('PIPE-B','Pipe B','FlowGuard monitored drainage pipe B')
on conflict(pipe_code) do nothing;

alter table public.drains
  add column if not exists pipe_id uuid references public.pipes(id) on delete restrict;
create index if not exists drains_pipe_idx on public.drains(pipe_id);

alter table public.pipes enable row level security;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'pipes_pipe_code_check') then
    alter table public.pipes add constraint pipes_pipe_code_check check (pipe_code in ('PIPE-A','PIPE-B'));
  end if;
end $$;
drop policy if exists "approved staff read pipes" on public.pipes;
create policy "approved staff read pipes" on public.pipes for select to authenticated
  using (public.flowguard_is_approved_staff());
drop policy if exists "admin manage pipes" on public.pipes;
create policy "admin manage pipes" on public.pipes for all to authenticated
  using (public.flowguard_is_admin()) with check (public.flowguard_is_admin());

grant select, update on public.pipes to authenticated;
grant usage on schema public to anon, authenticated;

create or replace view public.public_drain_status as
  select d.id, d.drain_code, d.location, d.latitude, d.longitude,
         d.water_level, d.flow_rate, d.debris_status, d.last_reading,
         p.pipe_code
  from public.drains d
  left join public.pipes p on p.id = d.pipe_id;
grant select on public.public_drain_status to anon, authenticated;
