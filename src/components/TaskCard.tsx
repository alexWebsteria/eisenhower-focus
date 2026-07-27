import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { CalendarDays, Check, GripVertical, Tag } from 'lucide-react'
import { formatDueDate, getTagTone } from '../lib/task-utils'
import type { Task } from '../types'

type TaskCardProps = {
  task: Task
  dragDisabled?: boolean
  isRecentlyMoved?: boolean
  onEdit: (task: Task) => void
  onToggle: (task: Task) => void
}

export function TaskCard({
  task,
  dragDisabled = false,
  isRecentlyMoved = false,
  onEdit,
  onToggle,
}: TaskCardProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: task.id,
    disabled: dragDisabled,
    animateLayoutChanges: ({ isSorting, wasDragging }) =>
      isSorting || wasDragging,
    transition: {
      duration: 420,
      easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
    },
  })
  const dueLabel = formatDueDate(task)

  return (
    <article
      ref={setNodeRef}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
      }}
      {...attributes}
      {...listeners}
      className={`task-card ${task.completed_at ? 'is-complete' : ''} ${
        isDragging ? 'is-dragging' : ''
      } ${isRecentlyMoved ? 'is-recently-moved' : ''}`}
    >
      <button
        className="task-check"
        aria-label={
          task.completed_at
            ? `Segna “${task.title}” come da fare`
            : `Completa “${task.title}”`
        }
        aria-pressed={Boolean(task.completed_at)}
        onPointerDown={(event) => event.stopPropagation()}
        onClick={(event) => {
          event.stopPropagation()
          onToggle(task)
        }}
      >
        {task.completed_at && <Check size={13} strokeWidth={3} />}
      </button>

      <button className="task-open" onClick={() => onEdit(task)}>
        <div className="task-card-body">
        <h3>{task.title}</h3>
        {(dueLabel || task.tag) && (
          <div className="task-meta">
            {dueLabel && (
              <span className="due-label">
                <CalendarDays size={13} />
                {dueLabel}
              </span>
            )}
            {task.tag && (
              <span className="tag-pill" data-tone={getTagTone(task.tag)}>
                <Tag size={11} />
                {task.tag}
              </span>
            )}
          </div>
        )}
        </div>
      </button>

      <span className="drag-handle" aria-hidden="true">
        <GripVertical size={17} />
      </span>
    </article>
  )
}
