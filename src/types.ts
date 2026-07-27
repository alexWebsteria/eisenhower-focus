export type Quadrant =
  | 'inbox'
  | 'do_now'
  | 'schedule'
  | 'delegate'
  | 'eliminate'

export type ArchiveReason = 'completed' | 'daily_eliminate'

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
    }
    Enums: {
      task_quadrant: Quadrant
      task_archive_reason: ArchiveReason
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
