import { useEffect, useMemo, useState } from 'react'
import {
  Archive,
  CalendarDays,
  RotateCcw,
  Search,
  Tag,
} from 'lucide-react'
import { getArchivedTasks, restoreTask } from '../lib/tasks'
import {
  archiveReasonLabel,
  filterArchivedTasks,
  formatDueDate,
  getTagTone,
} from '../lib/task-utils'
import type { ArchiveReason, Task } from '../types'

export function ArchivePage({ canRestore = true }: { canRestore?: boolean }) {
  const [tasks, setTasks] = useState<Task[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [tag, setTag] = useState('')
  const [reason, setReason] = useState<ArchiveReason | ''>('')
  const [date, setDate] = useState('')
  const [restoringId, setRestoringId] = useState<string | null>(null)

  async function load() {
    setLoading(true)
    setError(null)
    try {
      setTasks(await getArchivedTasks())
    } catch {
      setError('Non è stato possibile caricare l’archivio.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void load()
  }, [])

  const tags = useMemo(
    () =>
      Array.from(
        new Set(tasks.map((task) => task.tag).filter(Boolean) as string[]),
      ).sort((a, b) => a.localeCompare(b)),
    [tasks],
  )

  const filteredTasks = useMemo(() => {
    return filterArchivedTasks(tasks, { search, tag, reason, date })
  }, [date, reason, search, tag, tasks])

  async function handleRestore(task: Task) {
    setRestoringId(task.id)
    setError(null)
    try {
      await restoreTask(task.id)
      setTasks((current) => current.filter((item) => item.id !== task.id))
    } catch {
      setError('Ripristino non riuscito. Riprova.')
    } finally {
      setRestoringId(null)
    }
  }

  const hasFilters = Boolean(search || tag || reason || date)

  return (
    <main className="archive-page">
      <section className="archive-hero">
        <div>
          <span className="section-kicker">
            <Archive size={13} />
            Memoria, non disordine
          </span>
          <h1>Archivio</h1>
          <p>
            Qui trovi ciò che hai concluso o lasciato andare. Nulla viene
            eliminato.
          </p>
        </div>
        <div className="archive-total">
          <strong>{tasks.length}</strong>
          <span>task conservati</span>
        </div>
      </section>

      <section className="archive-toolbar" aria-label="Filtri archivio">
        <label className="search-control">
          <Search size={17} />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Cerca nell’archivio…"
          />
        </label>

        <label>
          <span className="sr-only">Filtra per tag</span>
          <select value={tag} onChange={(event) => setTag(event.target.value)}>
            <option value="">Tutti i tag</option>
            {tags.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </label>

        <label>
          <span className="sr-only">Filtra per motivo</span>
          <select
            value={reason}
            onChange={(event) =>
              setReason(event.target.value as ArchiveReason | '')
            }
          >
            <option value="">Tutti i motivi</option>
            <option value="completed">Completati</option>
            <option value="daily_eliminate">Pulizia giornaliera</option>
          </select>
        </label>

        <label>
          <span className="sr-only">Filtra per data</span>
          <input
            type="date"
            value={date}
            onChange={(event) => setDate(event.target.value)}
          />
        </label>

        {hasFilters && (
          <button
            className="button ghost clear-filters"
            onClick={() => {
              setSearch('')
              setTag('')
              setReason('')
              setDate('')
            }}
          >
            Azzera filtri
          </button>
        )}
      </section>

      {error && (
        <div className="page-error">
          <span>{error}</span>
          <button onClick={() => void load()}>
            <RotateCcw size={14} />
            Riprova
          </button>
        </div>
      )}

      {loading ? (
        <div className="archive-list">
          <div className="skeleton archive-row-skeleton" />
          <div className="skeleton archive-row-skeleton" />
          <div className="skeleton archive-row-skeleton" />
        </div>
      ) : filteredTasks.length ? (
        <div className="archive-list">
          <div className="archive-list-heading">
            <span>Task</span>
            <span>Archiviato</span>
            <span>Motivo</span>
            <span className="sr-only">Azioni</span>
          </div>
          {filteredTasks.map((task) => (
            <ArchiveRow
              key={task.id}
              task={task}
              restoring={restoringId === task.id}
              canRestore={canRestore}
              onRestore={() => void handleRestore(task)}
            />
          ))}
        </div>
      ) : (
        <div className="archive-empty">
          <div className="empty-icon">
            <Archive size={30} />
          </div>
          <h2>{hasFilters ? 'Nessun risultato' : 'Archivio vuoto'}</h2>
          <p>
            {hasFilters
              ? 'Prova a cambiare o azzerare i filtri.'
              : 'I task archiviati a mezzanotte appariranno qui.'}
          </p>
        </div>
      )}
    </main>
  )
}

function ArchiveRow({
  task,
  restoring,
  canRestore,
  onRestore,
}: {
  task: Task
  restoring: boolean
  canRestore: boolean
  onRestore: () => void
}) {
  const due = formatDueDate(task)
  const archivedAt = task.archived_at
    ? new Intl.DateTimeFormat('it-IT', {
        dateStyle: 'medium',
        timeStyle: 'short',
        timeZone: 'Europe/Rome',
      }).format(new Date(task.archived_at))
    : '—'

  return (
    <article className="archive-row">
      <div className="archive-task-main">
        <h2>{task.title}</h2>
        <div className="task-meta">
          {due && (
            <span className="due-label">
              <CalendarDays size={13} />
              {due}
            </span>
          )}
          {task.tag && (
            <span className="tag-pill" data-tone={getTagTone(task.tag)}>
              <Tag size={11} />
              {task.tag}
            </span>
          )}
        </div>
      </div>
      <time dateTime={task.archived_at ?? undefined}>{archivedAt}</time>
      <span className={`reason-badge reason-${task.archive_reason}`}>
        {archiveReasonLabel(task.archive_reason)}
      </span>
      {canRestore ? <button
        className="button restore-button"
        onClick={onRestore}
        disabled={restoring}
      >
        <RotateCcw size={15} />
        {restoring ? 'Ripristino…' : 'Ripristina'}
      </button> : <span className="reason-badge">Consultazione</span>}
    </article>
  )
}
