import { useState } from 'react'
import type { FormEvent } from 'react'
import './LoginPage.scss'
import { supabase } from '../../supa/supabase'
import { toEmail } from '../../libs/auth'

type Props = { onLogin: () => void }

type AuthLikeError = { message?: string; code?: string; status?: number }

// Превращает ошибку входа в понятное сообщение
function loginMessage(err: AuthLikeError): string {
  const msg = (err.message ?? '').toLowerCase()
  const code = err.code ?? ''
  const status = err.status ?? 0

  // нет интернета / сервер не отвечает
  if (!navigator.onLine || /failed to fetch|network|load failed|fetch/.test(msg) || status === 0) {
    return 'No internet connection. Check Wi-Fi or mobile data and try again.'
  }
  if (code === 'invalid_credentials' || /invalid login credentials/.test(msg)) {
    return 'Wrong email or password. Check the keyboard language and Caps Lock.'
  }
  if (code === 'email_not_confirmed' || /not confirmed/.test(msg)) {
    return 'This account is not activated yet. Ask the administrator.'
  }
  if (code === 'user_banned' || /banned/.test(msg)) {
    return 'This account is disabled. Contact the administrator.'
  }
  if (status === 429 || /rate limit|too many/.test(msg)) {
    return 'Too many attempts. Wait a minute and try again.'
  }
  if (status >= 500) {
    return 'Server is not available right now. Try again in a few minutes.'
  }
  return 'Could not sign in. Try again.'
}

export default function LoginPage({ onLogin }: Props) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [showPassword, setShowPassword] = useState(false)

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (busy) return

    setBusy(true)
    setError('')

    try {
      const { error: authError } = await supabase.auth.signInWithPassword({
        email: toEmail(email),
        password,
      })

      if (authError) {
        console.error('Login error:', authError.message)
        setError(loginMessage(authError))
        return
      }

      onLogin()
    } catch (err) {
      // например, сеть пропала посреди запроса
      console.error('Login error:', err)
      setError(loginMessage(err as AuthLikeError))
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="login">
      <h1 className="login__title">ShelfLife</h1>
      <p className="login__sub">
        Know what expires before it does.
        <br />
        Expiry tracking for hotel kitchens.
      </p>

      <form className="login__form" onSubmit={handleSubmit}>
        <label htmlFor="email">Login</label>
        <input
          id="email"
          type="text"
          inputMode="email"
          autoCorrect="off"
          spellCheck={false}
          value={email}
          onChange={(e) => {
            setEmail(e.target.value)
            setError('')
          }}
          autoComplete="username"
          autoCapitalize="none"
          required
        />

        <label htmlFor="password">Password</label>
        <div className="login__pass">
          <input
            id="password"
            type={showPassword ? 'text' : 'password'}
            value={password}
            onChange={(e) => {
              setPassword(e.target.value)
              setError('')
            }}
            autoComplete="current-password"
            required
          />
          <button
            type="button"
            className="login__eye"
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            aria-pressed={showPassword}
            onClick={() => setShowPassword((v) => !v)}
          >
            {showPassword ? 'Hide' : 'Show'}
          </button>
        </div>

        {error && (
          <p className="login__error" role="alert">
            {error}
          </p>
        )}

        <button type="submit" className="login__btn" disabled={busy}>
          {busy ? 'Signing in…' : 'Sign in'}
        </button>
      </form>
    </main>
  )
}
