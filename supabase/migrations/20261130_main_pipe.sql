-- Adds the third real pipe: the Main pipe (flow sensor). Run once in Supabase > SQL Editor.
do $$
declare c record;
begin
  for c in select conname from pg_constraint
           where conrelid='public.pipes'::regclass and contype='c' and pg_get_constraintdef(oid) ilike '%pipe_code%'
  loop
    execute format('alter table public.pipes drop constraint %I', c.conname);
  end loop;
  alter table public.pipes add constraint pipes_pipe_code_check check (pipe_code in ('PIPE-A','PIPE-B','PIPE-MAIN'));
end $$;

insert into public.pipes(pipe_code,name,description)
values ('PIPE-MAIN','Main pipe','Right-hand main pipe after the Pipe A and Pipe B junction (flow sensor)')
on conflict (pipe_code) do nothing;

select pipe_code, name from public.pipes order by pipe_code;
