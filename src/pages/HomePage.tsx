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
import { ArrowDownUp, List, RotateCcw, Sparkles } from 'lucide-react'
import { QuickAdd } from '../components/QuickAdd'
import { TaskColumn } from '../components/TaskColumn'
import { TaskEditor } from '../components/TaskEditor'
import { useTasks } from '../hooks/useTasks'
import { buildReorderUpdates, sortTasks } from '../lib/task-utils'
import type { Quadrant, SortMode, Task } from '../types'

const matrixQuadrants: Exclude<Quadrant, 'inbox'>[] = [
  'do_now',
  'schedule',
  'delegate',
  'eliminate',
]

export function HomePage({ ownerId }: { ownerId: string }) {
  const {
    tasks,
    loading,
    error,
    refresh,
    addTask,
    editTask,
    moveTasks,
  } = useTasks(ownerId)
  const [sortMode, setSortMode] = useState<SortMode>('manual')
  const [editingTask, setEditingTask] = useState<Task | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [recentlyMovedTaskId, setRecentlyMovedTaskId] = useState<string | null>(null)
  const movedTaskTimer = useRef<number | undefined>(undefined)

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
          tasks.filter((task) => task.quadrant === quadrant),
          sortMode,
        ),
      )
    }
    return result
  }, [sortMode, tasks])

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
    if (sortMode !== 'manual' || !event.over) return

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
    } catch {
      setActionError('Spostamento non riuscito. Ho ripristinato l’ordine.')
    }
  }

  const completedCount = tasks.filter((task) => task.completed_at).length
  const inboxTasks = tasksByQuadrant.get('inbox') ?? []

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
              : `${tasks.length} task attivi · ${completedCount} completati oggi`}
          </p>
        </div>

        <div className="sort-switch" aria-label="Ordina task">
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
              dragDisabled={sortMode === 'due'}
              recentlyMovedTaskId={recentlyMovedTaskId}
              onEdit={setEditingTask}
              onToggle={(task) => void handleToggle(task)}
            >
              <QuickAdd
                onAdd={async (title) => {
                  setActionError(null)
                  try {
                    return await addTask(title)
                  } catch {
                    setActionError('Non è stato possibile aggiungere il task.')
                  }
                }}
              />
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
                    dragDisabled={sortMode === 'due'}
                    recentlyMovedTaskId={recentlyMovedTaskId}
                    onEdit={setEditingTask}
                    onToggle={(task) => void handleToggle(task)}
                  />
                ))}
              </div>
            </section>
          </div>
        </DndContext>
      )}

      <TaskEditor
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
      />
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
