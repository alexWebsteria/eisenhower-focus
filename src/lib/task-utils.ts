import type {
  ArchiveReason,
  Quadrant,
  ReorderUpdate,
  Task,
} from '../types'

export const quadrantMeta: Record<
  Exclude<Quadrant, 'inbox'>,
  {
    title: string
    eyebrow: string
    description: string
    action: string
  }
> = {
  do_now: {
    title: 'Fai ora',
    eyebrow: 'Importante · Urgente',
    description: 'Ciò che richiede attenzione immediata.',
    action: 'Agisci',
  },
  schedule: {
    title: 'Pianifica',
    eyebrow: 'Importante · Non urgente',
    description: 'Il lavoro che costruisce risultati nel tempo.',
    action: 'Decidi quando',
  },
  delegate: {
    title: 'Assegna / Delega',
    eyebrow: 'Non importante · Urgente',
    description: 'Da affidare o risolvere velocemente.',
    action: 'Assegna',
  },
  eliminate: {
    title: 'Elimina',
    eyebrow: 'Non importante · Non urgente',
    description: 'Resta qui fino all’archivio di mezzanotte.',
    action: 'Lascia andare',
  },
}

export function sortTasks(tasks: Task[], mode: 'manual' | 'due') {
  const copy = [...tasks]

  if (mode === 'manual') {
    return copy.sort((a, b) => a.position - b.position)
  }

  return copy.sort((a, b) => {
    if (!a.due_date && !b.due_date) return a.position - b.position
    if (!a.due_date) return 1
    if (!b.due_date) return -1

    const aValue = `${a.due_date}T${a.due_time ?? '23:59:59'}`
    const bValue = `${b.due_date}T${b.due_time ?? '23:59:59'}`
    return aValue.localeCompare(bValue) || a.position - b.position
  })
}

export function formatDueDate(task: Pick<Task, 'due_date' | 'due_time'>) {
  if (!task.due_date) return null

  const date = new Date(`${task.due_date}T12:00:00`)
  const today = new Date()
  const tomorrow = new Date()
  tomorrow.setDate(today.getDate() + 1)

  const isoToday = toLocalDate(today)
  const isoTomorrow = toLocalDate(tomorrow)
  let label: string

  if (task.due_date === isoToday) label = 'Oggi'
  else if (task.due_date === isoTomorrow) label = 'Domani'
  else {
    label = new Intl.DateTimeFormat('it-IT', {
      day: 'numeric',
      month: 'short',
    }).format(date)
  }

  if (task.due_time) {
    label += ` · ${task.due_time.slice(0, 5)}`
  }

  return label
}

export function toLocalDate(date: Date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function getTagTone(tag: string | null) {
  if (!tag) return 0
  let hash = 0
  for (const character of tag) {
    hash = (hash * 31 + character.charCodeAt(0)) | 0
  }
  return Math.abs(hash) % 6
}

export function archiveReasonLabel(reason: Task['archive_reason']) {
  return reason === 'daily_eliminate'
    ? 'Pulizia giornaliera'
    : 'Task completato'
}

export function buildReorderUpdates(
  tasks: Task[],
  activeId: string,
  overId: string,
  targetQuadrant: Quadrant,
): ReorderUpdate[] {
  const activeTask = tasks.find((task) => task.id === activeId)
  if (!activeTask) return []

  const sourceQuadrant = activeTask.quadrant

  if (sourceQuadrant === targetQuadrant) {
    const list = sortTasks(
      tasks.filter((task) => task.quadrant === sourceQuadrant),
      'manual',
    )
    const oldIndex = list.findIndex((task) => task.id === activeId)
    const newIndex = overId.startsWith('zone:')
      ? list.length - 1
      : list.findIndex((task) => task.id === overId)

    if (oldIndex < 0 || newIndex < 0) return []

    const [moved] = list.splice(oldIndex, 1)
    list.splice(newIndex, 0, moved)
    return withPositions(list, targetQuadrant)
  }

  const sourceList = sortTasks(
    tasks.filter(
      (task) => task.quadrant === sourceQuadrant && task.id !== activeId,
    ),
    'manual',
  )
  const targetList = sortTasks(
    tasks.filter(
      (task) => task.quadrant === targetQuadrant && task.id !== activeId,
    ),
    'manual',
  )
  const overIndex = targetList.findIndex((task) => task.id === overId)
  targetList.splice(
    overIndex >= 0 ? overIndex : targetList.length,
    0,
    activeTask,
  )

  return [
    ...withPositions(targetList, targetQuadrant),
    ...withPositions(sourceList, sourceQuadrant),
  ]
}

export function filterArchivedTasks(
  tasks: Task[],
  filters: {
    search: string
    tag: string
    reason: ArchiveReason | ''
    date: string
  },
) {
  const query = filters.search.trim().toLocaleLowerCase('it')
  return tasks.filter((task) => {
    if (query && !task.title.toLocaleLowerCase('it').includes(query)) {
      return false
    }
    if (filters.tag && task.tag !== filters.tag) return false
    if (filters.reason && task.archive_reason !== filters.reason) return false
    if (
      filters.date &&
      (!task.archived_at || toRomeDate(task.archived_at) !== filters.date)
    ) {
      return false
    }
    return true
  })
}

export function toRomeDate(isoTimestamp: string) {
  const parts = new Intl.DateTimeFormat('en', {
    timeZone: 'Europe/Rome',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date(isoTimestamp))
  const values = Object.fromEntries(
    parts
      .filter((part) => part.type !== 'literal')
      .map((part) => [part.type, part.value]),
  )
  return `${values.year}-${values.month}-${values.day}`
}

function withPositions(
  tasks: Task[],
  quadrant: Quadrant,
): ReorderUpdate[] {
  return tasks.map((task, index) => ({
    id: task.id,
    quadrant,
    position: (index + 1) * 1000,
  }))
}
