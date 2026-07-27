export type Quadrant =
  | 'inbox'
  | 'do_now'
  | 'schedule'
  | 'delegate'
  | 'eliminate'

export type ArchiveReason = 'completed' | 'daily_eliminate'
export type TaskPriority = 'low' | 'normal' | 'high'
export type ProfileRole = 'manager' | 'member'

export type Profile = {
  id: string
  display_name: string
  initials: string
  avatar_url: string | null
  role: ProfileRole
  created_at: string
  updated_at: string
}

export type Notification = {
  id: string
  recipient_id: string
  actor_id: string | null
  task_id: string | null
  kind: string
  message: string
  read_at: string | null
  created_at: string
}

export type Task = {
  id: string
  owner_id: string
  title: string
  quadrant: Quadrant
  due_date: string | null
  due_time: string | null
  tag: string | null
  position: number
  completed_at: string | null
  archived_at: string | null
  archive_reason: ArchiveReason | null
  created_at: string
  updated_at: string
  assignee_id: string | null
  priority: TaskPriority
  started_at: string | null
}

export type TaskUpdate = Partial<
  Pick<
    Task,
    | 'title'
    | 'quadrant'
    | 'due_date'
    | 'due_time'
    | 'tag'
    | 'position'
    | 'completed_at'
    | 'archived_at'
    | 'archive_reason'
    | 'assignee_id'
    | 'priority'
    | 'started_at'
  >
>

export type Database = {
  public: {
    Tables: {
      tasks: {
        Row: Task
        Insert: {
          id?: string
          owner_id: string
          title: string
          quadrant?: Quadrant
          due_date?: string | null
          due_time?: string | null
          tag?: string | null
          position?: number
          completed_at?: string | null
          archived_at?: string | null
          archive_reason?: ArchiveReason | null
          created_at?: string
          updated_at?: string
        }
        Update: TaskUpdate
        Relationships: []
      }
      profiles: { Row: Profile; Insert: Profile; Update: Partial<Profile>; Relationships: [] }
      notifications: { Row: Notification; Insert: Notification; Update: Partial<Notification>; Relationships: [] }
      team_members: {
        Row: { manager_id: string; member_id: string; created_at: string }
        Insert: { manager_id: string; member_id: string; created_at?: string }
        Update: { manager_id?: string; member_id?: string; created_at?: string }
        Relationships: []
      }
      task_comments: {
        Row: { id: string; task_id: string; author_id: string; body: string; created_at: string }
        Insert: { id?: string; task_id: string; author_id: string; body: string; created_at?: string }
        Update: { body?: string }
        Relationships: []
      }
    }
    Views: Record<string, never>
    Functions: {
      reorder_tasks: {
        Args: { p_updates: unknown }
        Returns: undefined
      }
      restore_task: {
        Args: { p_task_id: string }
        Returns: undefined
      }
      assign_task: {
        Args: { p_task_id: string; p_assignee_id: string; p_due_date?: string | null; p_due_time?: string | null; p_priority?: TaskPriority }
        Returns: Task
      }
      act_on_assigned_task: {
        Args: { p_task_id: string; p_action: string; p_message?: string | null }
        Returns: Task
      }
      add_task_comment: {
        Args: { p_task_id: string; p_body: string }
        Returns: { id: string; task_id: string; author_id: string; body: string; created_at: string }
      }
    }
    Enums: {
      task_quadrant: Quadrant
      task_archive_reason: ArchiveReason
      task_priority: TaskPriority
      profile_role: ProfileRole
    }
    CompositeTypes: Record<string, never>
  }
}

export type SortMode = 'manual' | 'due'

export type ReorderUpdate = {
  id: string
  quadrant: Quadrant
  position: number
}
