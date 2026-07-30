import { supabase } from './supabase'
import type { ReorderUpdate, Task, TaskUpdate } from '../types'

export async function getActiveTasks() {
  const { data, error } = await supabase
    .from('tasks')
    .select('*')
    .is('archived_at', null)
    .order('position', { ascending: true })

  if (error) throw error
  return data as Task[]
}

export async function getArchivedTasks() {
  const { data, error } = await supabase
    .from('tasks')
    .select('*')
    .not('archived_at', 'is', null)
    .order('archived_at', { ascending: false })

  if (error) throw error
  return data as Task[]
}

export async function createInboxTask(ownerId: string, title: string) {
  const { data, error } = await supabase
    .from('tasks')
    .insert({
      owner_id: ownerId,
      title: title.trim(),
      quadrant: 'inbox',
      position: Date.now(),
    })
    .select()
    .single()

  if (error) throw error
  return data as Task
}

export async function updateTask(id: string, patch: TaskUpdate) {
  const { data, error } = await supabase
    .from('tasks')
    .update(patch)
    .eq('id', id)
    .select()
    .single()

  if (error) throw error
  return data as Task
}

export async function deleteTask(id: string) {
  const { error } = await supabase.from('tasks').delete().eq('id', id)
  if (error) throw error
}

export async function reorderTasks(updates: ReorderUpdate[]) {
  const { error } = await supabase.rpc('reorder_tasks', {
    p_updates: updates,
  })
  if (error) throw error
}

export async function restoreTask(id: string) {
  const { error } = await supabase.rpc('restore_task', { p_task_id: id })
  if (error) throw error
}
