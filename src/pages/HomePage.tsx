import { useMemo, useRef, useState } from 'react'
import {
  closestCorners,
  DndContext,
  DragEndEvent,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import { sortableKeyboardCoordinates } from '@dnd-kit/sortable'
import { ArrowDownUp, List, RotateCcw, Sparkles, UsersRound } from 'lucide-react'
import { AssignmentModal } from '../components/AssignmentModal'
import { QuickAdd } from '../components/QuickAdd'
import { TaskColumn } from '../components/TaskColumn'
import { TaskEditor } from '../components/TaskEditor'
import { useTasks } from '../hooks/useTasks'
import { actOnAssignedTask, addTaskComment, assignTask } from '../lib/team'
import { buildReorderUpdates, sortTasks } from '../lib/task-utils'
import type { Profile, Quadrant, SortMode, Task, TaskPriority } from '../types'

const matrixQuadrants: Exclude<Quadrant, 'inbox'>[] = [
  'do_now',
  'schedule',
  'delegate',
  'eliminate',
]

export function HomePage({ ownerId, currentProfile, profiles, selectedPersonId = '' }: { ownerId: string; currentProfile: Profile; profiles: Profile[]; selectedPersonId?: string }) {
  const {
    tasks,
    loading,
    error,
    refresh,
    addTask,
    editTask,
    removeTask,
    moveTasks,
  } = useTasks(ownerId)
  const [sortMode, setSortMode] = useState<SortMode>('manual')
  const [editingTask, setEditingTask] = useState<Task | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [recentlyMovedTaskId, setRecentlyMovedTaskId] = useState<string | null>(null)
  const [filter, setFilter] = useState<'all' | 'mine' | 'assigned'>('all')
  const [personId, setPersonId] = useState(selectedPersonId)
  const [assigningTask, setAssigningTask] = useState<Task | null>(null)
  const movedTaskTimer = useRef<number | undefined>(undefined)
  const canManage = currentProfile.role === 'manager'
  const teammates = profiles.filter((profile) => profile.role === 'member')

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 6 },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  )

  const tasksByQuadrant = useMemo(() => {
    const result = new Map<Quadrant, Task[]>()
    const quadrants: Quadrant[] = ['inbox', ...matrixQuadrants]
    for (const quadrant of quadrants) {
      result.set(
        quadrant,
        sortTasks(
          tasks.filter((task) => {
            if (task.quadrant !== quadrant || !canManage) return task.quadrant === quadrant
            if (personId) return task.assignee_id === personId
            if (filter === 'mine') return task.owner_id === currentProfile.id && !task.assignee_id
            if (filter === 'assigned') return task.owner_id === currentProfile.id && Boolean(task.assignee_id)
            return true
          }),
          sortMode,
        ),
      )
    }
    return result
  }, [canManage, currentProfile.id, filter, personId, sortMode, tasks])

  async function handleToggle(task: Task) {
    setActionError(null)
    try {
      await editTask(task.id, {
        completed_at: task.completed_at ? null : new Date().toISOString(),
      })
    } catch {
      setActionError('Non è stato possibile aggiornare il task.')
    }
  }

  async function handleDragEnd(event: DragEndEvent) {
    if (!canManage || sortMode !== 'manual' || !event.over) return

    const activeId = String(event.active.id)
    const overId = String(event.over.id)
    const activeTask = tasks.find((task) => task.id === activeId)
    if (!activeTask) return

    const targetQuadrant = overId.startsWith('zone:')
      ? (overId.slice(5) as Quadrant)
      : tasks.find((task) => task.id === overId)?.quadrant

    if (!targetQuadrant) return

    const updates = buildReorderUpdates(
      tasks,
      activeId,
      overId,
      targetQuadrant,
    )
    if (!updates.length) return

    setActionError(null)
    setRecentlyMovedTaskId(activeId)
    window.clearTimeout(movedTaskTimer.current)
    movedTaskTimer.current = window.setTimeout(() => {
      setRecentlyMovedTaskId(null)
    }, 620)

    try {
      await moveTasks(updates)
      if (targetQuadrant === 'delegate') {
        setAssigningTask({ ...activeTask, quadrant: targetQuadrant })
      }
    } catch {
      setActionError('Spostamento non riuscito. Ho ripristinato l’ordine.')
    }
  }

  const completedCount = tasks.filter((task) => task.completed_at).length
  const inboxTasks = tasksByQuadrant.get('inbox') ?? []

  async function handleAssign(task: Task, assigneeId: string, dueDate: string | null, priority: TaskPriority) {
    setActionError(null)
    try {
      await assignTask(task.id, assigneeId, dueDate, task.due_time, priority)
      await refresh()
    } catch {
      setActionError('Assegnazione non riuscita. Riprova.')
      throw new Error('Assignment failed')
    }
  }

  async function handleMemberAction(task: Task, action: 'start' | 'complete' | 'comment' | 'problem' | 'deadline_request', message?: string) {
    setActionError(null)
    try {
      if (action === 'comment') {
        await addTaskComment(task.id, message ?? '')
      } else {
        await actOnAssignedTask(task.id, action, message)
      }
      await refresh()
    } catch {
      setActionError('Non è stato possibile aggiornare il task.')
    }
  }

  return (
    <main className="home-page">
      <section className="page-intro">
        <div>
          <span className="section-kicker">
            <Sparkles size={13} />
            La tua giornata
          </span>
          <h1>Scegli cosa merita attenzione.</h1>
          <p>
            {tasks.length === 0
              ? 'Inizia dalla inbox: una cosa alla volta.'
              : canManage
                ? `${tasks.length} task attivi · ${completedCount} completati oggi`
                : `${tasks.length} task assegnati a te`}
          </p>
        </div>

        <div className="matrix-controls" aria-label="Filtra e ordina task">
          {canManage && <>
            <label className="collaborator-filter"><UsersRound size={15} /><span className="sr-only">Collaboratore</span><select value={personId} onChange={(event) => setPersonId(event.target.value)}><option value="">Tutti</option>{profiles.map((profile) => <option key={profile.id} value={profile.id}>{profile.display_name}</option>)}</select></label>
            <button className={filter === 'mine' && !personId ? 'is-active' : ''} onClick={() => { setFilter('mine'); setPersonId('') }}>Solo miei</button>
            <button className={filter === 'assigned' && !personId ? 'is-active' : ''} onClick={() => { setFilter('assigned'); setPersonId('') }}>Assegnati da me</button>
          </>}
          <div className="sort-switch">
          <button
            className={sortMode === 'manual' ? 'is-active' : ''}
            onClick={() => setSortMode('manual')}
            aria-pressed={sortMode === 'manual'}
          >
            <List size={15} />
            Manuale
          </button>
          <button
            className={sortMode === 'due' ? 'is-active' : ''}
            onClick={() => setSortMode('due')}
            aria-pressed={sortMode === 'due'}
          >
            <ArrowDownUp size={15} />
            Per scadenza
          </button>
          </div>
        </div>
      </section>

      {(error || actionError) && (
        <div className="page-error">
          <span>{error ?? actionError}</span>
          {error && (
            <button onClick={() => void refresh()}>
              <RotateCcw size={14} />
              Riprova
            </button>
          )}
        </div>
      )}

      {loading ? (
        <MatrixSkeleton />
      ) : (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCorners}
          onDragEnd={(event) => void handleDragEnd(event)}
        >
          <div className="workspace-grid">
            <TaskColumn
              quadrant="inbox"
              tasks={inboxTasks}
              dragDisabled={sortMode === 'due' || !canManage}
              recentlyMovedTaskId={recentlyMovedTaskId}
              currentProfile={currentProfile}
              profiles={profiles}
              canManage={canManage}
              onEdit={setEditingTask}
              onToggle={(task) => void (canManage ? handleToggle(task) : handleMemberAction(task, 'complete'))}
              onAssign={setAssigningTask}
              onMemberAction={(task, action, message) => void handleMemberAction(task, action, message)}
            >
              {canManage && <QuickAdd
                onAdd={async (title) => {
                  setActionError(null)
                  try {
                    return await addTask(title)
                  } catch {
                    setActionError('Non è stato possibile aggiungere il task.')
                  }
                }}
              />}
            </TaskColumn>

            <section className="matrix-wrap" aria-label="Matrice di Eisenhower">
              <div className="matrix-axis top">
                <span>Urgente</span>
                <span>Non urgente</span>
              </div>
              <div className="matrix-axis side">
                <span>Importante</span>
                <span>Non importante</span>
              </div>
              <div className="matrix-grid">
                {matrixQuadrants.map((quadrant) => (
                  <TaskColumn
                    key={quadrant}
                    quadrant={quadrant}
                    tasks={tasksByQuadrant.get(quadrant) ?? []}
                    dragDisabled={sortMode === 'due' || !canManage}
                    recentlyMovedTaskId={recentlyMovedTaskId}
                    currentProfile={currentProfile}
                    profiles={profiles}
                    canManage={canManage}
                    onEdit={setEditingTask}
                    onToggle={(task) => void (canManage ? handleToggle(task) : handleMemberAction(task, 'complete'))}
                    onAssign={setAssigningTask}
                    onMemberAction={(task, action, message) => void handleMemberAction(task, action, message)}
                  />
                ))}
              </div>
            </section>
          </div>
        </DndContext>
      )}

      {canManage && <TaskEditor
        task={editingTask}
        onClose={() => setEditingTask(null)}
        onSave={async (id, patch) => {
          setActionError(null)
          try {
            return await editTask(id, patch)
          } catch (cause) {
            setActionError('Non è stato possibile salvare le modifiche.')
            throw cause
          }
        }}
        onDelete={async (id) => {
          setActionError(null)
          try {
            await removeTask(id)
          } catch (cause) {
            setActionError('Non è stato possibile eliminare il task.')
            throw cause
          }
        }}
      />
      }
      <AssignmentModal task={assigningTask} teammates={teammates} onClose={() => setAssigningTask(null)} onAssign={handleAssign} />
    </main>
  )
}

function MatrixSkeleton() {
  return (
    <div className="workspace-grid skeleton-grid" aria-label="Caricamento task">
      <div className="skeleton inbox-skeleton" />
      <div className="matrix-grid">
        <div className="skeleton" />
        <div className="skeleton" />
        <div className="skeleton" />
        <div className="skeleton" />
      </div>
    </div>
  )
}
