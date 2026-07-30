create policy "Owners can delete their tasks"
on public.tasks
for delete
to authenticated
using ((select auth.uid()) = owner_id);
