begin;

insert into auth.users (id, email, created_at, updated_at)
values
  ('11111111-1111-4111-8111-111111111111', 'rls-owner@example.invalid', now(), now()),
  ('22222222-2222-4222-8222-222222222222', 'rls-other@example.invalid', now(), now());

insert into public.tasks (id, owner_id, title, quadrant, position, completed_at)
values
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1', '11111111-1111-4111-8111-111111111111', 'Completed test', 'do_now', 1000, now()),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa2', '11111111-1111-4111-8111-111111111111', 'Eliminate test', 'eliminate', 1000, null),
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa3', '11111111-1111-4111-8111-111111111111', 'Active test', 'schedule', 1000, null),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb1', '22222222-2222-4222-8222-222222222222', 'Other user task', 'schedule', 1000, null);

select set_config(
  'request.jwt.claim.sub',
  '11111111-1111-4111-8111-111111111111',
  true
);
set local role authenticated;

do $$
begin
  if (select count(*) from public.tasks) <> 3 then
    raise exception 'RLS select isolation failed';
  end if;

  begin
    insert into public.tasks (owner_id, title)
    values ('22222222-2222-4222-8222-222222222222', 'Forbidden insert');
    raise exception 'RLS insert ownership check failed';
  exception
    when insufficient_privilege then null;
  end;
end;
$$;

select public.reorder_tasks(
  '[{"id":"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa3","quadrant":"do_now","position":2000}]'::jsonb
);

reset role;

do $$
declare
  archived_count integer;
begin
  archived_count := private.run_daily_archive(
    timestamptz '2026-07-15 22:00:00+00'
  );

  if archived_count <> 2 then
    raise exception 'Expected 2 archived rows, got %', archived_count;
  end if;

  if (
    select count(*)
    from public.tasks
    where owner_id = '11111111-1111-4111-8111-111111111111'
      and archived_at is null
  ) <> 1 then
    raise exception 'Daily archive scope failed';
  end if;
end;
$$;

select set_config(
  'request.jwt.claim.sub',
  '11111111-1111-4111-8111-111111111111',
  true
);
set local role authenticated;

select public.restore_task('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1');

do $$
begin
  if not exists (
    select 1
    from public.tasks
    where id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1'
      and quadrant = 'inbox'
      and completed_at is null
      and archived_at is null
      and archive_reason is null
  ) then
    raise exception 'Restore behavior failed';
  end if;
end;
$$;

reset role;
rollback;
