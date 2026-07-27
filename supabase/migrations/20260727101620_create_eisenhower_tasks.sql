create type public.task_quadrant as enum (
  'inbox',
  'do_now',
  'schedule',
  'delegate',
  'eliminate'
);

create type public.task_archive_reason as enum (
  'completed',
  'daily_eliminate'
);

create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  title text not null,
  quadrant public.task_quadrant not null default 'inbox',
  due_date date,
  due_time time without time zone,
  tag text,
  position bigint not null default 0,
  completed_at timestamptz,
  archived_at timestamptz,
  archive_reason public.task_archive_reason,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint tasks_title_length_check
    check (char_length(btrim(title)) between 1 and 240),
  constraint tasks_tag_length_check
    check (tag is null or char_length(btrim(tag)) between 1 and 40),
  constraint tasks_due_time_requires_date_check
    check (due_time is null or due_date is not null),
  constraint tasks_archive_metadata_check
    check (
      (archived_at is null and archive_reason is null)
      or
      (archived_at is not null and archive_reason is not null)
    )
);

comment on table public.tasks is
  'Personal Eisenhower tasks. Archived rows are retained, never deleted by the app.';

create index tasks_owner_id_idx
  on public.tasks (owner_id);

create index tasks_active_quadrant_position_idx
  on public.tasks (owner_id, quadrant, position)
  where archived_at is null;

create index tasks_active_due_idx
  on public.tasks (owner_id, due_date, due_time)
  where archived_at is null and due_date is not null;

create index tasks_archive_date_idx
  on public.tasks (owner_id, archived_at desc)
  where archived_at is not null;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger tasks_set_updated_at
before update on public.tasks
for each row execute function public.set_updated_at();

alter table public.tasks enable row level security;

create policy "Users can read their tasks"
on public.tasks
for select
to authenticated
using ((select auth.uid()) = owner_id);

create policy "Users can create their tasks"
on public.tasks
for insert
to authenticated
with check ((select auth.uid()) = owner_id);

create policy "Users can update their tasks"
on public.tasks
for update
to authenticated
using ((select auth.uid()) = owner_id)
with check ((select auth.uid()) = owner_id);

revoke all on table public.tasks from anon;
grant usage on schema public to authenticated;
grant select, insert, update on table public.tasks to authenticated;

create or replace function public.reorder_tasks(p_updates jsonb)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  update_count integer;
  distinct_count integer;
begin
  if jsonb_typeof(p_updates) <> 'array' then
    raise exception 'p_updates must be a JSON array';
  end if;

  update_count := jsonb_array_length(p_updates);
  if update_count = 0 then
    return;
  end if;

  if update_count > 500 then
    raise exception 'At most 500 tasks can be reordered at once';
  end if;

  select count(distinct update_row.id)
  into distinct_count
  from jsonb_to_recordset(p_updates)
    as update_row(id uuid, quadrant text, position bigint);

  if distinct_count <> update_count then
    raise exception 'Task IDs must be unique';
  end if;

  if exists (
    select 1
    from jsonb_to_recordset(p_updates)
      as update_row(id uuid, quadrant text, position bigint)
    left join public.tasks task on task.id = update_row.id
    where task.id is null
      or task.owner_id is distinct from (select auth.uid())
      or task.archived_at is not null
      or update_row.position < 0
      or update_row.quadrant not in (
        'inbox',
        'do_now',
        'schedule',
        'delegate',
        'eliminate'
      )
  ) then
    raise exception 'Invalid or unauthorized task reorder';
  end if;

  update public.tasks task
  set
    quadrant = update_row.quadrant::public.task_quadrant,
    position = update_row.position
  from jsonb_to_recordset(p_updates)
    as update_row(id uuid, quadrant text, position bigint)
  where task.id = update_row.id
    and task.owner_id = (select auth.uid())
    and task.archived_at is null;
end;
$$;

create or replace function public.restore_task(p_task_id uuid)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  next_position bigint;
begin
  select coalesce(max(task.position), 0) + 1000
  into next_position
  from public.tasks task
  where task.owner_id = (select auth.uid())
    and task.quadrant = 'inbox'
    and task.archived_at is null;

  update public.tasks task
  set
    quadrant = 'inbox',
    position = next_position,
    completed_at = null,
    archived_at = null,
    archive_reason = null
  where task.id = p_task_id
    and task.owner_id = (select auth.uid())
    and task.archived_at is not null;

  if not found then
    raise exception 'Archived task not found';
  end if;
end;
$$;

revoke all on function public.set_updated_at() from public, anon, authenticated;
revoke all on function public.reorder_tasks(jsonb) from public, anon;
revoke all on function public.restore_task(uuid) from public, anon;
grant execute on function public.reorder_tasks(jsonb) to authenticated;
grant execute on function public.restore_task(uuid) to authenticated;

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create or replace function private.run_daily_archive(
  p_now timestamptz default now()
)
returns integer
language plpgsql
security invoker
set search_path = ''
as $$
declare
  local_timestamp timestamp without time zone;
  archived_count integer;
begin
  local_timestamp := timezone('Europe/Rome', p_now);

  if extract(hour from local_timestamp) <> 0
    or extract(minute from local_timestamp) <> 0 then
    return 0;
  end if;

  update public.tasks task
  set
    archived_at = p_now,
    archive_reason = case
      when task.completed_at is not null
        then 'completed'::public.task_archive_reason
      else 'daily_eliminate'::public.task_archive_reason
    end
  where task.archived_at is null
    and (
      task.completed_at is not null
      or task.quadrant = 'eliminate'
    );

  get diagnostics archived_count = row_count;
  return archived_count;
end;
$$;

revoke all on function private.run_daily_archive(timestamptz)
from public, anon, authenticated;

create extension if not exists pg_cron with schema pg_catalog;

select cron.schedule(
  'eisenhower-midnight-archive',
  '0 22,23 * * *',
  $job$select private.run_daily_archive();$job$
);
