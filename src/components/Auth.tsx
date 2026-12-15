import { useState } from 'react'
import { supabase } from '../lib/supabase'

export function Auth() {
  const [mode, setMode] = useState<'in' | 'up'>('in')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true); setMsg(null)
    if (mode === 'in') {
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) setMsg({ kind: 'err', text: error.message === 'Invalid login credentials' ? 'E-mail ou senha incorretos.' : error.message })
    } else {
      const { data, error } = await supabase.auth.signUp({ email, password })
      if (error) setMsg({ kind: 'err', text: error.message })
      else if (!data.session) setMsg({ kind: 'ok', text: 'Conta criada. Confirme seu e-mail pelo link que enviamos e depois entre.' })
    }
    setBusy(false)
  }

  return (
    <div className="app">
      <form className="card auth" onSubmit={submit} style={{ maxWidth: 380, margin: '10vh auto' }}>
        <h1>Minha<b>Saúde</b></h1>
        <h2>{mode === 'in' ? 'Entrar' : 'Criar conta'}</h2>
        <label>E-mail
          <input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <label>Senha
          <input type="password" required minLength={6} autoComplete={mode === 'in' ? 'current-password' : 'new-password'} value={password} onChange={(e) => setPassword(e.target.value)} />
        </label>
        {msg && <div className={`notice ${msg.kind}`} role={msg.kind === 'err' ? 'alert' : 'status'}>{msg.text}</div>}
        <button type="submit" className="btn-pink" disabled={busy}>{busy ? 'Aguarde…' : mode === 'in' ? 'Entrar' : 'Criar conta'}</button>
        <button type="button" className="link" onClick={() => { setMode(mode === 'in' ? 'up' : 'in'); setMsg(null) }}>
          {mode === 'in' ? 'Não tem conta? Criar conta' : 'Já tem conta? Entrar'}
        </button>
      </form>
    </div>
  )
}
