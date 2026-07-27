import { useEffect, useMemo, useState } from 'react'
import { AlertTriangle, CalendarDays, CheckCircle2, UsersRound } from 'lucide-react'
import { getActiveTasks } from '../lib/tasks'
import { toLocalDate } from '../lib/task-utils'
import type { Profile, Task } from '../types'

export function TeamPage({ teammates, onOpenMatrix }: { teammates: Profile[]; onOpenMatrix: (profileId: string) => void }) {
  const [tasks, setTasks] = useState<Task[]>([])
  useEffect(() => { void getActiveTasks().then(setTasks) }, [])
  const today = toLocalDate(new Date())
  const rows = useMemo(() => teammates.map((person) => {
    const items = tasks.filter((task) => task.assignee_id === person.id)
    return { person, todo: items.filter((task) => !task.completed_at).length, overdue: items.filter((task) => !task.completed_at && task.due_date && task.due_date < today).length, today: items.filter((task) => !task.completed_at && task.due_date === today).length }
  }), [tasks, teammates, today])

  return <main className="team-page">
    <section className="team-hero"><div><span className="section-kicker"><UsersRound size={13} />Visione responsabile</span><h1>Team</h1><p>Carico, scadenze e priorità in un colpo d’occhio.</p></div></section>
    <section className="team-table" aria-label="Riepilogo team"><div className="team-row team-heading"><span>Collaboratore</span><span>Da fare</span><span>In ritardo</span><span>Oggi</span></div>{rows.map(({ person, todo, overdue, today: todayCount }) => <button key={person.id} className="team-row" onClick={() => onOpenMatrix(person.id)}><span className="team-person"><span className="task-avatar">{person.initials}</span><strong>{person.display_name}</strong></span><span><CheckCircle2 size={15} />{todo}</span><span className={overdue ? 'has-overdue' : ''}><AlertTriangle size={15} />{overdue}</span><span><CalendarDays size={15} />{todayCount}</span></button>)}</section>
  </main>
}
