import { supabase } from './supabase'
import type { Notification, Profile, Task, TaskPriority } from '../types'

export async function getProfile() {
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) throw new Error('Sessione non valida')

  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single()
  if (error) throw error
  return data as Profile
}

export async function getTeamProfiles() {
  const { data, error } = await supabase.from('profiles').select('*')
  if (error) throw error
  return data as Profile[]
}

export async function getNotifications() {
  const { data, error } = await supabase
    .from('notifications')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(12)
  if (error) throw error
  return data as Notification[]
}

export async function markNotificationsRead(ids: string[]) {
  if (!ids.length) return
  const { error } = await supabase
    .from('notifications')
    .update({ read_at: new Date().toISOString() })
    .in('id', ids)
  if (error) throw error
}

export async function assignTask(
  taskId: string,
  assigneeId: string,
  dueDate: string | null,
  dueTime: string | null,
  priority: TaskPriority,
) {
  const { data, error } = await supabase.rpc('assign_task', {
    p_task_id: taskId,
    p_assignee_id: assigneeId,
    p_due_date: dueDate,
    p_due_time: dueTime,
    p_priority: priority,
  })
  if (error) throw error
  return data as Task
}

export async function actOnAssignedTask(
  taskId: string,
  action: 'start' | 'complete' | 'problem' | 'deadline_request',
  message?: string,
) {
  const { data, error } = await supabase.rpc('act_on_assigned_task', {
    p_task_id: taskId,
    p_action: action,
    p_message: message ?? null,
  })
  if (error) throw error
  return data as Task
}

export async function addTaskComment(taskId: string, body: string) {
  const { error } = await supabase.rpc('add_task_comment', {
    p_task_id: taskId,
    p_body: body,
  })
  if (error) throw error
}
