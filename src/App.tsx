import { useEffect, useState } from 'react'
import { Archive, Grid2X2, LogOut } from 'lucide-react'
import { Brand } from './components/Brand'
import { useAuth } from './hooks/useAuth'
import { supabase } from './lib/supabase'
import { ArchivePage } from './pages/ArchivePage'
import { HomePage } from './pages/HomePage'
import { LoginPage } from './pages/LoginPage'

type Route = '/' | '/archive'

export function App() {
  const { session, loading } = useAuth()
  const [route, setRoute] = useState<Route>(
    window.location.pathname === '/archive' ? '/archive' : '/',
  )

  useEffect(() => {
    function onPopState() {
      setRoute(window.location.pathname === '/archive' ? '/archive' : '/')
    }
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [])

  function navigate(nextRoute: Route) {
    window.history.pushState({}, '', nextRoute)
    setRoute(nextRoute)
  }

  if (loading) {
    return (
      <div className="app-loading">
        <Brand />
        <span>Prepariamo il tuo spazio…</span>
      </div>
    )
  }

  if (!session) return <LoginPage />

  return (
    <div className="app-shell">
      <header className="app-header">
        <button className="brand-button" onClick={() => navigate('/')}>
          <Brand />
        </button>

        <nav aria-label="Navigazione principale">
          <button
            className={route === '/' ? 'is-active' : ''}
            onClick={() => navigate('/')}
          >
            <Grid2X2 size={16} />
            Matrice
          </button>
          <button
            className={route === '/archive' ? 'is-active' : ''}
            onClick={() => navigate('/archive')}
          >
            <Archive size={16} />
            Archivio
          </button>
        </nav>

        <div className="header-account">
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
        <HomePage ownerId={session.user.id} />
      ) : (
        <ArchivePage />
      )}
    </div>
  )
}
