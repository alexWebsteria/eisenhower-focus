import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { CalendarDays, Check, GripVertical, MessageCircle, Play, Plus, Tag } from 'lucide-react'
import { formatDueDate, getTagTone } from '../lib/task-utils'
import type { Profile, Task } from '../types'

type TaskCardProps = {
  task: Task
  dragDisabled?: boolean
  isRecentlyMoved?: boolean
  currentProfile: Profile
  profiles: Profile[]
  canManage: boolean
  onEdit: (task: Task) => void
  onToggle: (task: Task) => void
  onAssign: (task: Task) => void
  onMemberAction: (task: Task, action: 'start' | 'complete' | 'comment' | 'problem' | 'deadline_request', message?: string) => void
}

export function TaskCard({
  task,
  dragDisabled = false,
  isRecentlyMoved = false,
  currentProfile,
  profiles,
  canManage,
  onEdit,
  onToggle,
  onAssign,
  onMemberAction,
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
  const assignee = profiles.find((profile) => profile.id === task.assignee_id)
  const isMine = task.assignee_id === currentProfile.id
  const shownPerson = assignee ?? (task.owner_id === currentProfile.id ? currentProfile : null)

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

      <button className="task-open" onClick={() => canManage && onEdit(task)}>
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
            {task.priority === 'high' && <span className="priority-pill">Alta priorità</span>}
          </div>
        )}
        {assignee && (
          <p className="assignment-label">Assegnato a {assignee.display_name} · da {task.owner_id === currentProfile.id ? currentProfile.display_name : 'te'}</p>
        )}
        {isMine && !canManage && (
          <div className="member-actions" onPointerDown={(event) => event.stopPropagation()}>
            {!task.started_at && <button type="button" onClick={() => onMemberAction(task, 'start')}><Play size={12} />Avvia</button>}
            <button type="button" onClick={() => onMemberAction(task, 'complete')}><Check size={12} />Completa</button>
            <button type="button" onClick={() => {
              const message = window.prompt('Scrivi un commento')
              if (message?.trim()) onMemberAction(task, 'comment', message)
            }}><MessageCircle size={12} />Commenta</button>
            <button type="button" onClick={() => {
              const message = window.prompt('Quale problema hai riscontrato?')
              if (message?.trim()) onMemberAction(task, 'problem', message)
            }}>Problema</button>
            <button type="button" onClick={() => onMemberAction(task, 'deadline_request', 'Richiede una nuova scadenza.')}>Nuova scadenza</button>
          </div>
        )}
        </div>
      </button>

      <span className="drag-handle" aria-hidden="true">
        <GripVertical size={17} />
      </span>
      <button
        type="button"
        className={`task-assignee ${shownPerson ? '' : 'is-empty'}`}
        aria-label={shownPerson ? `Assegnatario: ${shownPerson.display_name}` : 'Assegna task'}
        title={shownPerson ? `${shownPerson.display_name}${assignee ? ' · assegnatario' : ' · proprietario'}` : 'Nessun assegnatario'}
        onPointerDown={(event) => event.stopPropagation()}
        onClick={(event) => {
          event.stopPropagation()
          if (canManage) onAssign(task)
        }}
      >
        {shownPerson ? shownPerson.initials : <Plus size={14} />}
      </button>
    </article>
  )
}
