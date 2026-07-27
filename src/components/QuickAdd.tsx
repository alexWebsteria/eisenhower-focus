import { FormEvent, useState } from 'react'
import { CornerDownLeft, Plus } from 'lucide-react'

export function QuickAdd({
  onAdd,
}: {
  onAdd: (title: string) => Promise<unknown>
}) {
  const [title, setTitle] = useState('')
  const [saving, setSaving] = useState(false)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const cleanTitle = title.trim()
    if (!cleanTitle || saving) return

    setSaving(true)
    try {
      await onAdd(cleanTitle)
      setTitle('')
    } finally {
      setSaving(false)
    }
  }

  return (
    <form className="quick-add" onSubmit={handleSubmit}>
      <label htmlFor="quick-task">Aggiungi al volo</label>
      <div className="quick-add-control">
        <Plus size={17} aria-hidden="true" />
        <input
          id="quick-task"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder="Cosa hai in mente?"
          autoComplete="off"
          maxLength={240}
        />
        <button type="submit" disabled={!title.trim() || saving}>
          <CornerDownLeft size={15} />
          <span className="sr-only">Aggiungi task</span>
        </button>
      </div>
      <p>Premi Invio per salvare nell’inbox</p>
    </form>
  )
}
