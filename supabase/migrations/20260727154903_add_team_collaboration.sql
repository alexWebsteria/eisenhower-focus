create type public.profile_role as enum ('manager', 'member');
create type public.task_priority as enum ('low', 'normal', 'high');

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null check (char_length(btrim(display_name)) between 1 and 80),
  initials text not null check (char_length(btrim(initials)) between 1 and 3),
  avatar_url text,
  role public.profile_role not null default 'member',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.team_members (
  manager_id uuid not null references public.profiles (id) on delete cascade,
  member_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (manager_id, member_id),
  constraint team_members_distinct_check check (manager_id <> member_id)
);

alter table public.tasks
  add column assignee_id uuid references public.profiles (id) on delete set null,
  add column priority public.task_priority not null default 'normal',
  add column started_at timestamptz;

create table public.task_comments (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null references public.tasks (id) on delete cascade,
  author_id uuid not null references public.profiles (id) on delete cascade,
  body text not null check (char_length(btrim(body)) between 1 and 1000),
  created_at timestamptz not null default now()
);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_id uuid not null references public.profiles (id) on delete cascade,
  actor_id uuid references public.profiles (id) on delete set null,
  task_id uuid references public.tasks (id) on delete cascade,
  kind text not null check (kind in ('assigned', 'due_changed', 'comment', 'completed', 'problem', 'deadline_request', 'overdue')),
  message text not null check (char_length(btrim(message)) between 1 and 500),
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create index tasks_active_assignee_idx
  on public.tasks (assignee_id, due_date, due_time)
  where archived_at is null;

create index task_comments_task_created_idx
  on public.task_comments (task_id, created_at);

create index notifications_recipient_created_idx
  on public.notifications (recipient_id, created_at desc)
  where read_at is null;

create trigger profiles_set_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

create or replace function private.handle_new_team_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  local_name text;
begin
  local_name := coalesce(nullif(split_part(new.email, '@', 1), ''), 'Nuovo utente');

  insert into public.profiles (id, display_name, initials, role)
  values (
    new.id,
    initcap(replace(local_name, '.', ' ')),
    upper(left(regexp_replace(local_name, '[^a-zA-Z0-9]', '', 'g'), 2)),
    'member'
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists create_team_profile on auth.users;
create trigger create_team_profile
after insert on auth.users
for each row execute function private.handle_new_team_user();

with owner_profile as (
  select coalesce(
    (select owner_id from public.tasks order by created_at limit 1),
    (select id from auth.users order by created_at limit 1)
  ) as id
)
insert into public.profiles (id, display_name, initials, role)
select
  auth_user.id,
  case
    when auth_user.id = owner_profile.id then 'Alessandro'
    when auth_user.email = 'op1@test.it' then 'Operatore 1'
    when auth_user.email = 'op2@test.it' then 'Operatore 2'
    else initcap(replace(split_part(auth_user.email, '@', 1), '.', ' '))
  end,
  case
    when auth_user.id = owner_profile.id then 'A'
    when auth_user.email = 'op1@test.it' then 'O1'
    when auth_user.email = 'op2@test.it' then 'O2'
    else upper(left(regexp_replace(split_part(auth_user.email, '@', 1), '[^a-zA-Z0-9]', '', 'g'), 2))
  end,
  case when auth_user.id = owner_profile.id then 'manager'::public.profile_role else 'member'::public.profile_role end
from auth.users auth_user
cross join owner_profile
on conflict (id) do update
set display_name = excluded.display_name,
    initials = excluded.initials,
    role = excluded.role;

insert into public.team_members (manager_id, member_id)
select manager.id, member.id
from public.profiles manager
join public.profiles member on member.id <> manager.id
where manager.role = 'manager'
  and member.role = 'member'
on conflict do nothing;

alter table public.profiles enable row level security;
alter table public.team_members enable row level security;
alter table public.task_comments enable row level security;
alter table public.notifications enable row level security;

drop policy if exists "Users can read their tasks" on public.tasks;
drop policy if exists "Users can update their tasks" on public.tasks;

create policy "Owners and assignees can read tasks"
on public.tasks for select to authenticated
using ((select auth.uid()) = owner_id or (select auth.uid()) = assignee_id);

create policy "Owners can update their tasks"
on public.tasks for update to authenticated
using ((select auth.uid()) = owner_id)
with check ((select auth.uid()) = owner_id);

create policy "Users can see their team profiles"
on public.profiles for select to authenticated
using (
  id = (select auth.uid())
  or exists (
    select 1 from public.team_members member
    where (member.manager_id = (select auth.uid()) and member.member_id = profiles.id)
       or (member.member_id = (select auth.uid()) and member.manager_id = profiles.id)
  )
);

create policy "Users can update their own profile"
on public.profiles for update to authenticated
using (id = (select auth.uid()))
with check (id = (select auth.uid()));

create policy "Users can see their team membership"
on public.team_members for select to authenticated
using (manager_id = (select auth.uid()) or member_id = (select auth.uid()));

create policy "Task participants can read comments"
on public.task_comments for select to authenticated
using (
  exists (
    select 1 from public.tasks task
    where task.id = task_comments.task_id
      and (task.owner_id = (select auth.uid()) or task.assignee_id = (select auth.uid()))
  )
);

create policy "Users can read their notifications"
on public.notifications for select to authenticated
using (recipient_id = (select auth.uid()));

create policy "Users can mark their notifications as read"
on public.notifications for update to authenticated
using (recipient_id = (select auth.uid()))
with check (recipient_id = (select auth.uid()));

create or replace function public.assign_task(
  p_task_id uuid,
  p_assignee_id uuid,
  p_due_date date default null,
  p_due_time time default null,
  p_priority public.task_priority default 'normal'
)
returns public.tasks
language plpgsql
security definer
set search_path = ''
as $$
declare
  assigned_task public.tasks;
begin
  if (select auth.uid()) is null then
    raise exception 'Authentication required';
  end if;

  select * into assigned_task
  from public.tasks
  where id = p_task_id
    and owner_id = (select auth.uid())
  for update;

  if not found then
    raise exception 'Task not found or not owned by the current user';
  end if;

  if not exists (
    select 1 from public.team_members
    where manager_id = (select auth.uid())
      and member_id = p_assignee_id
  ) then
    raise exception 'Assignee is not part of your team';
  end if;

  update public.tasks
  set assignee_id = p_assignee_id,
      due_date = coalesce(p_due_date, due_date),
      due_time = case when p_due_date is null then due_time else p_due_time end,
      priority = coalesce(p_priority, priority)
  where id = p_task_id
  returning * into assigned_task;

  insert into public.notifications (recipient_id, actor_id, task_id, kind, message)
  values (
    p_assignee_id,
    (select auth.uid()),
    p_task_id,
    'assigned',
    'Ti ha assegnato: ' || assigned_task.title
  );

  return assigned_task;
end;
$$;

create or replace function public.add_task_comment(
  p_task_id uuid,
  p_body text
)
returns public.task_comments
language plpgsql
security definer
set search_path = ''
as $$
declare
  target_task public.tasks;
  created_comment public.task_comments;
  target_id uuid;
begin
  if (select auth.uid()) is null or char_length(btrim(coalesce(p_body, ''))) = 0 then
    raise exception 'A comment and authentication are required';
  end if;

  select * into target_task
  from public.tasks
  where id = p_task_id
    and (owner_id = (select auth.uid()) or assignee_id = (select auth.uid()));

  if not found then
    raise exception 'Task not found or inaccessible';
  end if;

  insert into public.task_comments (task_id, author_id, body)
  values (p_task_id, (select auth.uid()), btrim(p_body))
  returning * into created_comment;

  target_id := case
    when target_task.owner_id = (select auth.uid()) then target_task.assignee_id
    else target_task.owner_id
  end;

  if target_id is not null and target_id <> (select auth.uid()) then
    insert into public.notifications (recipient_id, actor_id, task_id, kind, message)
    values (target_id, (select auth.uid()), p_task_id, 'comment', 'Nuovo commento su: ' || target_task.title);
  end if;

  return created_comment;
end;
$$;

create or replace function public.act_on_assigned_task(
  p_task_id uuid,
  p_action text,
  p_message text default null
)
returns public.tasks
language plpgsql
security definer
set search_path = ''
as $$
declare
  target_task public.tasks;
  notification_kind text;
  notification_message text;
begin
  if (select auth.uid()) is null then
    raise exception 'Authentication required';
  end if;

  select * into target_task
  from public.tasks
  where id = p_task_id
    and assignee_id = (select auth.uid())
  for update;

  if not found then
    raise exception 'Task not assigned to the current user';
  end if;

  case p_action
    when 'start' then
      update public.tasks set started_at = coalesce(started_at, now()) where id = p_task_id returning * into target_task;
      notification_kind := 'comment';
      notification_message := 'Ha avviato: ' || target_task.title;
    when 'complete' then
      update public.tasks set completed_at = now() where id = p_task_id returning * into target_task;
      notification_kind := 'completed';
      notification_message := 'Ha completato: ' || target_task.title;
    when 'problem' then
      insert into public.task_comments (task_id, author_id, body)
      values (p_task_id, (select auth.uid()), coalesce(nullif(btrim(p_message), ''), 'Ha segnalato un problema.'));
      notification_kind := 'problem';
      notification_message := 'Ha segnalato un problema su: ' || target_task.title;
    when 'deadline_request' then
      insert into public.task_comments (task_id, author_id, body)
      values (p_task_id, (select auth.uid()), coalesce(nullif(btrim(p_message), ''), 'Ha richiesto una nuova scadenza.'));
      notification_kind := 'deadline_request';
      notification_message := 'Ha richiesto una nuova scadenza per: ' || target_task.title;
    else
      raise exception 'Unsupported task action';
  end case;

  insert into public.notifications (recipient_id, actor_id, task_id, kind, message)
  values (target_task.owner_id, (select auth.uid()), p_task_id, notification_kind, notification_message);

  return target_task;
end;
$$;

revoke all on table public.profiles, public.team_members, public.task_comments, public.notifications from anon;
grant select, update on table public.profiles to authenticated;
grant select on table public.team_members to authenticated;
grant select on table public.task_comments to authenticated;
grant select, update on table public.notifications to authenticated;
grant usage on type public.profile_role, public.task_priority to authenticated;

revoke all on function public.assign_task(uuid, uuid, date, time without time zone, public.task_priority) from public, anon;
revoke all on function public.add_task_comment(uuid, text) from public, anon;
revoke all on function public.act_on_assigned_task(uuid, text, text) from public, anon;
grant execute on function public.assign_task(uuid, uuid, date, time without time zone, public.task_priority) to authenticated;
grant execute on function public.add_task_comment(uuid, text) to authenticated;
grant execute on function public.act_on_assigned_task(uuid, text, text) to authenticated;
