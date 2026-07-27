import { FormEvent, useEffect, useState } from 'react'
import { CalendarDays, Send, X } from 'lucide-react'
import type { Profile, Task, TaskPriority } from '../types'

type Props = {
  task: Task | null
  teammates: Profile[]
  onClose: () => void
  onAssign: (task: Task, assigneeId: string, dueDate: string | null, priority: TaskPriority) => Promise<void>
}

export function AssignmentModal({ task, teammates, onClose, onAssign }: Props) {
  const [assigneeId, setAssigneeId] = useState('')
  const [dueDate, setDueDate] = useState('')
  const [priority, setPriority] = useState<TaskPriority>('high')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!task) return
    setAssigneeId(task.assignee_id ?? teammates[0]?.id ?? '')
    setDueDate(task.due_date ?? '')
    setPriority(task.priority ?? 'high')
  }, [task, teammates])

  if (!task) return null
  const selectedTask = task

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (!assigneeId) return
    setSaving(true)
    try {
      await onAssign(selectedTask, assigneeId, dueDate || null, priority)
      onClose()
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <section className="assignment-modal" role="dialog" aria-modal="true" aria-labelledby="assignment-title" onMouseDown={(event) => event.stopPropagation()}>
        <div className="editor-heading">
          <div>
            <span className="section-kicker">Assegna / Delega</span>
            <h2 id="assignment-title">A chi vuoi assegnarla?</h2>
          </div>
          <button className="icon-button" onClick={onClose} aria-label="Chiudi"><X size={19} /></button>
        </div>
        <p className="assignment-task-title">{task.title}</p>
        <form onSubmit={submit}>
          <div className="assignee-options">
            {teammates.map((person) => (
              <label key={person.id} className={`assignee-option ${assigneeId === person.id ? 'is-selected' : ''}`}>
                <input type="radio" name="assignee" value={person.id} checked={assigneeId === person.id} onChange={() => setAssigneeId(person.id)} />
                <span className="task-avatar">{person.initials}</span>
                <span><strong>{person.display_name}</strong><small>Disponibile</small></span>
              </label>
            ))}
          </div>
          <div className="editor-grid">
            <label className="field"><span><CalendarDays size={15} />Scadenza</span><input type="date" value={dueDate} onChange={(event) => setDueDate(event.target.value)} /></label>
            <label className="field"><span>Priorità</span><select value={priority} onChange={(event) => setPriority(event.target.value as TaskPriority)}><option value="low">Bassa</option><option value="normal">Normale</option><option value="high">Alta</option></select></label>
          </div>
          <div className="editor-actions"><button type="button" className="button ghost" onClick={onClose}>Annulla</button><button type="submit" className="button primary" disabled={!assigneeId || saving}><Send size={16} />{saving ? 'Assegnazione…' : 'Assegna task'}</button></div>
        </form>
      </section>
    </div>
  )
}
