import { describe, expect, it } from 'vitest'
import {
  buildReorderUpdates,
  filterArchivedTasks,
  getTagTone,
  sortTasks,
} from './task-utils'
import type { Task } from '../types'

function task(overrides: Partial<Task> & Pick<Task, 'id'>): Task {
  const { id, ...rest } = overrides
  return {
    id,
    owner_id: 'owner-1',
    title: `Task ${overrides.id}`,
    quadrant: 'inbox',
    due_date: null,
    due_time: null,
    tag: null,
    position: 1000,
    completed_at: null,
    archived_at: null,
    archive_reason: null,
    created_at: '2026-07-27T10:00:00Z',
    updated_at: '2026-07-27T10:00:00Z',
    assignee_id: null,
    priority: 'normal',
    started_at: null,
    ...rest,
  }
}

describe('sortTasks', () => {
  it('preserva l’ordine manuale', () => {
    const tasks = [
      task({ id: 'second', position: 2000 }),
      task({ id: 'first', position: 1000 }),
    ]

    expect(sortTasks(tasks, 'manual').map((item) => item.id)).toEqual([
      'first',
      'second',
    ])
  })

  it('ordina per scadenza senza modificare l’array originale', () => {
    const tasks = [
      task({ id: 'none', position: 1000 }),
      task({ id: 'later', due_date: '2026-08-02', position: 2000 }),
      task({
        id: 'soon',
        due_date: '2026-07-28',
        due_time: '09:00:00',
        position: 3000,
      }),
    ]

    expect(sortTasks(tasks, 'due').map((item) => item.id)).toEqual([
      'soon',
      'later',
      'none',
    ])
    expect(tasks[0].id).toBe('none')
  })
})

describe('buildReorderUpdates', () => {
  it('riordina nella stessa colonna', () => {
    const tasks = [
      task({ id: 'a', quadrant: 'do_now', position: 1000 }),
      task({ id: 'b', quadrant: 'do_now', position: 2000 }),
      task({ id: 'c', quadrant: 'do_now', position: 3000 }),
    ]

    const updates = buildReorderUpdates(tasks, 'a', 'c', 'do_now')
    expect(updates.map((item) => item.id)).toEqual(['b', 'c', 'a'])
    expect(updates.map((item) => item.position)).toEqual([1000, 2000, 3000])
  })

  it('sposta un task tra inbox e quadrante aggiornando entrambe le liste', () => {
    const tasks = [
      task({ id: 'inbox-a', quadrant: 'inbox', position: 1000 }),
      task({ id: 'inbox-b', quadrant: 'inbox', position: 2000 }),
      task({ id: 'matrix-a', quadrant: 'schedule', position: 1000 }),
    ]

    const updates = buildReorderUpdates(
      tasks,
      'inbox-a',
      'matrix-a',
      'schedule',
    )

    expect(updates).toEqual([
      { id: 'inbox-a', quadrant: 'schedule', position: 1000 },
      { id: 'matrix-a', quadrant: 'schedule', position: 2000 },
      { id: 'inbox-b', quadrant: 'inbox', position: 1000 },
    ])
  })
})

describe('filterArchivedTasks', () => {
  const tasks = [
    task({
      id: 'one',
      title: 'Inviare fattura',
      tag: 'Lavoro',
      archived_at: '2026-07-27T22:00:00Z',
      archive_reason: 'completed',
    }),
    task({
      id: 'two',
      title: 'Disiscriversi newsletter',
      tag: 'Personale',
      archived_at: '2026-07-26T22:00:00Z',
      archive_reason: 'daily_eliminate',
    }),
  ]

  it('combina ricerca, tag, motivo e data', () => {
    const result = filterArchivedTasks(tasks, {
      search: 'fattura',
      tag: 'Lavoro',
      reason: 'completed',
      date: '2026-07-28',
    })

    expect(result.map((item) => item.id)).toEqual(['one'])
  })
})

describe('getTagTone', () => {
  it('restituisce un tono stabile nella palette', () => {
    expect(getTagTone('Lavoro')).toBe(getTagTone('Lavoro'))
    expect(getTagTone('Lavoro')).toBeGreaterThanOrEqual(0)
    expect(getTagTone('Lavoro')).toBeLessThan(6)
  })
})
