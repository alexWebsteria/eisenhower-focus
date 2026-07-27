import { useDroppable } from '@dnd-kit/core'
import {
  SortableContext,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { Archive, Inbox as InboxIcon } from 'lucide-react'
import { quadrantMeta } from '../lib/task-utils'
import type { Quadrant, Task } from '../types'
import { TaskCard } from './TaskCard'
import type { Profile } from '../types'

type TaskColumnProps = {
  quadrant: Quadrant
  tasks: Task[]
  dragDisabled: boolean
  recentlyMovedTaskId: string | null
  currentProfile: Profile
  profiles: Profile[]
  canManage: boolean
  onEdit: (task: Task) => void
  onToggle: (task: Task) => void
  onAssign: (task: Task) => void
  onMemberAction: (task: Task, action: 'start' | 'complete' | 'comment' | 'problem' | 'deadline_request', message?: string) => void
  children?: React.ReactNode
}

export function TaskColumn({
  quadrant,
  tasks,
  dragDisabled,
  recentlyMovedTaskId,
  currentProfile,
  profiles,
  canManage,
  onEdit,
  onToggle,
  onAssign,
  onMemberAction,
  children,
}: TaskColumnProps) {
  const zoneId = `zone:${quadrant}`
  const { setNodeRef, isOver } = useDroppable({ id: zoneId })

  if (quadrant === 'inbox') {
    return (
      <aside className="inbox-panel">
        <div className="inbox-heading">
          <div>
            <span className="section-kicker">Raccogli</span>
            <h2>
              <InboxIcon size={19} />
              Inbox
            </h2>
          </div>
          <span className="count-badge">{tasks.length}</span>
        </div>

        {children}

        <div
          ref={setNodeRef}
          className={`inbox-dropzone ${isOver ? 'is-over' : ''}`}
        >
          <SortableContext
            items={tasks.map((task) => task.id)}
            strategy={verticalListSortingStrategy}
          >
            <div className="task-list">
              {tasks.map((task) => (
                <TaskCard
                  key={task.id}
                  task={task}
                  dragDisabled={dragDisabled}
                  isRecentlyMoved={task.id === recentlyMovedTaskId}
                  currentProfile={currentProfile}
                  profiles={profiles}
                  canManage={canManage}
                  onEdit={onEdit}
                  onToggle={onToggle}
                  onAssign={onAssign}
                  onMemberAction={onMemberAction}
                />
              ))}
            </div>
          </SortableContext>

          {tasks.length === 0 && (
            <div className="column-empty compact">
              <InboxIcon size={22} />
              <p>Scrivi al volo. Decidi dopo.</p>
            </div>
          )}
        </div>

        <div className="inbox-tip">
          <span className="tip-dot" />
          Trascina ogni task nella zona giusta
        </div>
      </aside>
    )
  }

  const meta = quadrantMeta[quadrant]

  return (
    <section
      ref={setNodeRef}
      className={`quadrant quadrant-${quadrant} ${isOver ? 'is-over' : ''}`}
      aria-labelledby={`quadrant-${quadrant}`}
    >
      <div className="quadrant-heading">
        <div>
          <span className="quadrant-eyebrow">{meta.eyebrow}</span>
          <h2 id={`quadrant-${quadrant}`}>{meta.title}</h2>
        </div>
        <span className="quadrant-number">
          {String(tasks.length).padStart(2, '0')}
        </span>
      </div>

      <SortableContext
        items={tasks.map((task) => task.id)}
        strategy={verticalListSortingStrategy}
      >
        <div className="task-list">
          {tasks.map((task) => (
            <TaskCard
              key={task.id}
              task={task}
              dragDisabled={dragDisabled}
              isRecentlyMoved={task.id === recentlyMovedTaskId}
              currentProfile={currentProfile}
              profiles={profiles}
              canManage={canManage}
              onEdit={onEdit}
              onToggle={onToggle}
              onAssign={onAssign}
              onMemberAction={onMemberAction}
            />
          ))}
        </div>
      </SortableContext>

      {tasks.length === 0 && (
        <div className="column-empty">
          <span>{meta.action}</span>
          <p>{meta.description}</p>
        </div>
      )}

      {quadrant === 'eliminate' && (
        <div className="archive-hint">
          <Archive size={13} />
          Archivio automatico alle 24:00
        </div>
      )}
    </section>
  )
}
