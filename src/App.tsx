import { useEffect, useState } from 'react'
import { Archive, Bell, Grid2X2, LogOut, UsersRound } from 'lucide-react'
import { Brand } from './components/Brand'
import { useAuth } from './hooks/useAuth'
import { useTeam } from './hooks/useTeam'
import { supabase } from './lib/supabase'
import { ArchivePage } from './pages/ArchivePage'
import { HomePage } from './pages/HomePage'
import { LoginPage } from './pages/LoginPage'
import { TeamPage } from './pages/TeamPage'
import { version as appVersion } from '../package.json'

type Route = '/' | '/archive' | '/team'

export function App() {
  const { session, loading } = useAuth()
  const { profile, team, notifications, loading: teamLoading, markAllRead } = useTeam(session?.user.id)
  const [showNotifications, setShowNotifications] = useState(false)
  const [matrixPersonId, setMatrixPersonId] = useState('')
  const [route, setRoute] = useState<Route>(
    window.location.pathname === '/archive' ? '/archive' : window.location.pathname === '/team' ? '/team' : '/',
  )

  useEffect(() => {
    function onPopState() {
      setRoute(window.location.pathname === '/archive' ? '/archive' : window.location.pathname === '/team' ? '/team' : '/')
    }
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [])

  function navigate(nextRoute: Route) {
    window.history.pushState({}, '', nextRoute)
    setRoute(nextRoute)
  }

  if (loading || (session && (teamLoading || !profile))) {
    return (
      <div className="app-loading">
        <Brand />
        <span>Prepariamo il tuo spazio…</span>
      </div>
    )
  }

  if (!session || !profile) return <LoginPage />
  const isManager = profile.role === 'manager'
  const unreadCount = notifications.filter((item) => !item.read_at).length

  return (
    <div className="app-shell">
      <header className="app-header">
        <button className="brand-button" onClick={() => navigate('/')}>
          <Brand />
          <span className="app-version">v{appVersion}</span>
        </button>

        <nav aria-label="Navigazione principale">
          <button
            className={route === '/' ? 'is-active' : ''}
            onClick={() => { setMatrixPersonId(''); navigate('/') }}
          >
            <Grid2X2 size={16} />
            Matrice
          </button>
          {isManager && <button className={route === '/team' ? 'is-active' : ''} onClick={() => navigate('/team')}><UsersRound size={16} />Team</button>}
          <button
            className={route === '/archive' ? 'is-active' : ''}
            onClick={() => navigate('/archive')}
          >
            <Archive size={16} />
            Archivio
          </button>
        </nav>

        <div className="header-account">
          <div className="notification-wrap"><button className="icon-button notification-button" onClick={() => { setShowNotifications((current) => !current); if (unreadCount) void markAllRead() }} aria-label="Notifiche" title="Notifiche"><Bell size={17} />{unreadCount > 0 && <span>{unreadCount}</span>}</button>{showNotifications && <div className="notification-panel"><strong>Notifiche</strong>{notifications.length ? notifications.map((item) => <p key={item.id}>{item.message}</p>) : <p>Nessuna novità.</p>}</div>}</div>
          <div className="account-copy">
            <span>Il tuo spazio</span>
            <strong>{session.user.email}</strong>
          </div>
          <div className="avatar" aria-hidden="true">
            {session.user.email?.slice(0, 1).toUpperCase()}
          </div>
          <button
            className="icon-button"
            onClick={() => void supabase.auth.signOut()}
            aria-label="Esci"
            title="Esci"
          >
            <LogOut size={17} />
          </button>
        </div>
      </header>

      {route === '/' ? (
        <HomePage ownerId={session.user.id} currentProfile={profile} profiles={team} selectedPersonId={matrixPersonId} />
      ) : route === '/team' && isManager ? (
        <TeamPage teammates={team.filter((person) => person.role === 'member')} onOpenMatrix={(profileId) => { setMatrixPersonId(profileId); navigate('/') }} />
      ) : (
        <ArchivePage canRestore={isManager} />
      )}
    </div>
  )
}
