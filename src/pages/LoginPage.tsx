import { FormEvent, useState } from 'react'
import { ArrowRight, LockKeyhole, Mail, Sparkles } from 'lucide-react'
import { Brand } from '../components/Brand'
import { supabase } from '../lib/supabase'

export function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError(null)
    setLoading(true)

    const { error: signInError } = await supabase.auth.signInWithPassword({
      email,
      password,
    })

    if (signInError) {
      setError('Credenziali non valide. Controlla email e password.')
      setLoading(false)
    }
  }

  return (
    <main className="login-page">
      <div className="login-art" aria-hidden="true">
        <div className="login-brand">
          <Brand />
        </div>
        <div className="login-copy">
          <span className="hero-pill">
            <Sparkles size={15} />
            La priorità, finalmente visibile
          </span>
          <h1>
            Meno rumore.
            <br />
            Più <em>focus.</em>
          </h1>
          <p>
            Raccogli ogni pensiero, scegli cosa conta e lascia che la matrice
            faccia spazio nella tua giornata.
          </p>
        </div>
        <div className="mini-matrix">
          <span className="mini-card one" />
          <span className="mini-card two" />
          <span className="mini-card three" />
          <span className="mini-card four" />
        </div>
      </div>

      <div className="login-panel">
        <form className="login-card" onSubmit={handleSubmit}>
          <span className="section-kicker">Bentornato</span>
          <h2>Entra nel tuo spazio</h2>
          <p className="login-subtitle">
            L’accesso è riservato all’account personale creato in Supabase.
          </p>

          <label className="field">
            <span>Email</span>
            <div className="input-with-icon">
              <Mail size={17} />
              <input
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="nome@email.it"
                autoComplete="email"
                required
              />
            </div>
          </label>

          <label className="field">
            <span>Password</span>
            <div className="input-with-icon">
              <LockKeyhole size={17} />
              <input
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="••••••••"
                autoComplete="current-password"
                required
              />
            </div>
          </label>

          {error && <div className="form-error">{error}</div>}

          <button
            className="button primary login-button"
            type="submit"
            disabled={loading}
          >
            {loading ? 'Accesso…' : 'Entra'}
            {!loading && <ArrowRight size={17} />}
          </button>
        </form>
      </div>
    </main>
  )
}
