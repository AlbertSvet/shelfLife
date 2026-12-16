import { useState } from 'react'
import type { FormEvent } from 'react'
import './LoginPage.scss';
import { supabase } from '../../supa/supabase'
type Props = { onLogin: () => void }

export default function LoginPage({ onLogin }: Props) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')

async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()

    const { error } = await supabase.auth.signInWithPassword({
        email,
        password
    })

    if (error) {
        console.error('Login error:', error.message)
        return
    }

    onLogin()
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
        <label htmlFor="email">Staff email</label>
        <input
          id="email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoComplete="email"
          required
        />

        <label htmlFor="password">Password</label>
        <input
          id="password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="current-password"
          required
        />

        <button type="submit" className="login__btn">Sign in</button>
      </form>

     
    </main>
  )
}