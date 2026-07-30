import { FormEvent, useEffect, useState } from 'react'
import { CalendarDays, Clock3, Save, Tag, Trash2, X } from 'lucide-react'
import type { Task, TaskUpdate } from '../types'

type TaskEditorProps = {
  task: Task | null
  onClose: () => void
  onSave: (id: string, patch: TaskUpdate) => Promise<unknown>
  onDelete: (id: string) => Promise<unknown>
}

export function TaskEditor({ task, onClose, onSave, onDelete }: TaskEditorProps) {
  const [title, setTitle] = useState('')
  const [dueDate, setDueDate] = useState('')
  const [dueTime, setDueTime] = useState('')
  const [tag, setTag] = useState('')
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    if (!task) return
    setTitle(task.title)
    setDueDate(task.due_date ?? '')
    setDueTime(task.due_time?.slice(0, 5) ?? '')
    setTag(task.tag ?? '')
  }, [task])

  useEffect(() => {
    if (!task) return
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [task, onClose])

  if (!task) return null

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (!task || !title.trim()) return

    setSaving(true)
    try {
      await onSave(task.id, {
        title: title.trim(),
        due_date: dueDate || null,
        due_time: dueDate && dueTime ? `${dueTime}:00` : null,
        tag: tag.trim() || null,
      })
      onClose()
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete() {
    if (!task || !window.confirm(`Eliminare definitivamente il task “${task.title}”?`)) return

    setDeleting(true)
    try {
      await onDelete(task.id)
      onClose()
    } catch {
      // L'errore viene mostrato dalla pagina, lasciando aperta la finestra di modifica.
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <section
        className="task-editor"
        role="dialog"
        aria-modal="true"
        aria-labelledby="editor-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="editor-heading">
          <div>
            <span className="section-kicker">Metti a fuoco</span>
            <h2 id="editor-title">Dettagli del task</h2>
          </div>
          <button className="icon-button" onClick={onClose} aria-label="Chiudi">
            <X size={19} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <label className="field">
            <span>Titolo</span>
            <textarea
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              rows={3}
              maxLength={240}
              autoFocus
              required
            />
          </label>

          <div className="editor-grid">
            <label className="field">
              <span>
                <CalendarDays size={15} />
                Scadenza
              </span>
              <input
                type="date"
                value={dueDate}
                onChange={(event) => {
                  setDueDate(event.target.value)
                  if (!event.target.value) setDueTime('')
                }}
              />
            </label>

            <label className="field">
              <span>
                <Clock3 size={15} />
                Ora
              </span>
              <input
                type="time"
                value={dueTime}
                onChange={(event) => setDueTime(event.target.value)}
                disabled={!dueDate}
              />
            </label>
          </div>

          <label className="field">
            <span>
              <Tag size={15} />
              Tag
            </span>
            <input
              type="text"
              value={tag}
              onChange={(event) => setTag(event.target.value)}
              placeholder="es. Lavoro"
              maxLength={40}
            />
          </label>

          <div className="editor-actions">
            <button
              type="button"
              className="button danger"
              onClick={() => void handleDelete()}
              disabled={saving || deleting}
            >
              <Trash2 size={16} />
              {deleting ? 'Eliminazione…' : 'Elimina'}
            </button>
            <button type="button" className="button ghost" onClick={onClose}>
              Annulla
            </button>
            <button
              type="submit"
              className="button primary"
              disabled={!title.trim() || saving || deleting}
            >
              <Save size={16} />
              {saving ? 'Salvataggio…' : 'Salva modifiche'}
            </button>
          </div>
        </form>
      </section>
    </div>
  )
}
