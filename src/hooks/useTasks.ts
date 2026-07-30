import { useCallback, useEffect, useState } from 'react'
import {
  createInboxTask,
  deleteTask,
  getActiveTasks,
  reorderTasks,
  updateTask,
} from '../lib/tasks'
import type { ReorderUpdate, Task, TaskUpdate } from '../types'

export function useTasks(ownerId: string) {
  const [tasks, setTasks] = useState<Task[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      setTasks(await getActiveTasks())
    } catch (cause) {
      setError(getErrorMessage(cause))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void refresh()
  }, [refresh])

  const addTask = useCallback(
    async (title: string) => {
      const created = await createInboxTask(ownerId, title)
      setTasks((current) => [...current, created])
      return created
    },
    [ownerId],
  )

  const editTask = useCallback(async (id: string, patch: TaskUpdate) => {
    const previous = tasks
    setTasks((current) =>
      current.map((task) => (task.id === id ? { ...task, ...patch } : task)),
    )

    try {
      const updated = await updateTask(id, patch)
      setTasks((current) =>
        current.map((task) => (task.id === id ? updated : task)),
      )
      return updated
    } catch (cause) {
      setTasks(previous)
      throw cause
    }
  }, [tasks])

  const removeTask = useCallback(async (id: string) => {
    await deleteTask(id)
    setTasks((current) => current.filter((task) => task.id !== id))
  }, [])

  const moveTasks = useCallback(
    async (updates: ReorderUpdate[]) => {
      const previous = tasks
      const byId = new Map(updates.map((update) => [update.id, update]))

      setTasks((current) =>
        current.map((task) => {
          const update = byId.get(task.id)
          return update ? { ...task, ...update } : task
        }),
      )

      try {
        await reorderTasks(updates)
      } catch (cause) {
        setTasks(previous)
        throw cause
      }
    },
    [tasks],
  )

  return {
    tasks,
    loading,
    error,
    refresh,
    addTask,
    editTask,
    removeTask,
    moveTasks,
  }
}

function getErrorMessage(cause: unknown) {
  return cause instanceof Error
    ? cause.message
    : 'Non è stato possibile caricare i task.'
}
