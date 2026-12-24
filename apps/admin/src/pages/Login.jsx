import { useEffect } from 'react'
import { sb } from '../../../../shared/supabase.js'
import { val } from '../../../../shared/format.js'
import { Note, Submit, useAction } from '../../../../shared/ui.jsx'

export default function Login({ onDone, problem }) {
  const act = useAction()
  useEffect(() => { if (problem) act.setMsg({ kind: 'err', text: problem }) }, [problem]) // eslint-disable-line
  const submit = e => {
    e.preventDefault()
    const f = new FormData(e.target)
    act.run(async () => {
      const { error } = await sb.auth.signInWithPassword({ email: (u => u.includes('@') ? u : u + '@calialt.staff')(val(f, 'email').trim().toLowerCase()), password: String(f.get('password')) })
      if (error) throw error
      await onDone()
    })
  }
  return (
    <main className="wrap">
      <section className="card login">
        <h1>Back office</h1>
        <p className="sub">Staff sign-in only.</p>
        <form onSubmit={submit}>
          <label>Username or email<input name="email" type="text" autoComplete="username" autoCapitalize="none" required /></label>
          <label>Password<input name="password" type="password" autoComplete="current-password" required /></label>
          <Submit busy={act.busy}>Sign in</Submit>
        </form>
        <Note msg={act.msg} />
      </section>
    </main>
  )
}
