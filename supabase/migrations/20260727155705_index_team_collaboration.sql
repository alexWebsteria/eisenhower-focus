create index notifications_actor_id_idx on public.notifications (actor_id);
create index notifications_task_id_idx on public.notifications (task_id);
create index task_comments_author_id_idx on public.task_comments (author_id);
create index team_members_member_id_idx on public.team_members (member_id);
