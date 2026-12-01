-- Run each block in Supabase -> SQL Editor -> New query -> Run

-- 1) Fix "permission denied for table drains"
grant usage on schema public to service_role;
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;

-- 2) Pile height columns
alter table public.sensor_readings add column if not exists pile_cm numeric(6,2);
alter table public.drains add column if not exists last_pile_cm numeric(6,2);
alter table public.drains add column if not exists last_disposed_at timestamptz;
