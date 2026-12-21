import { Link, useNavigate } from 'react-router-dom'
import { useState } from 'react'
import { sb } from '../../../../shared/supabase.js'
import { val } from '../../../../shared/format.js'
import { Note, Submit, useAction } from '../../../../shared/ui.jsx'
import { finishProfile, linkError, useAuth } from '../auth.jsx'
import { BUSINESS_TYPES } from '../content.js'

export function Signin() {
  document.title = 'Sign in | Calialt'
  const navigate = useNavigate()
  const act = useAction()
  const submit = e => {
    e.preventDefault()
    const f = new FormData(e.target)
    act.run(async () => {
      const { error } = await sb.auth.signInWithPassword({ email: val(f, 'email'), password: String(f.get('password')) })
      if (error) throw error
      await finishProfile()
      navigate('/account')
    })
  }
  return (
    <section className="card narrow">
      <h1>Sign in</h1>
      {linkError && <p className="note err">{linkError.replace(/\+/g, ' ')}. Request a new link below.</p>}
      <form onSubmit={submit}>
        <label>Email<input name="email" type="email" autoComplete="email" required /></label>
        <label>Password<input name="password" type="password" autoComplete="current-password" required /></label>
        <Submit busy={act.busy}>Sign in</Submit>
      </form>
      <Note msg={act.msg} />
      {act.msg && <p className="sub">Just signed up? Open the confirmation email first. Not sure of your password? <Link to="/forgot">Reset it</Link>.</p>}
      <p className="sub"><Link to="/forgot">Forgot your password?</Link></p>
      <p className="sub">New here? <Link to="/signup">Create an account</Link>. Just one repair? <Link to="/guest">Get a customer ID</Link>.</p>
    </section>
  )
}

export function Forgot() {
  document.title = 'Reset password | Calialt'
  const act = useAction()
  const submit = e => {
    e.preventDefault()
    const f = new FormData(e.target)
    act.run(async () => {
      const { error } = await sb.auth.resetPasswordForEmail(val(f, 'email'), { redirectTo: location.origin + '/signin' })
      if (error) throw error
      act.ok('If that email has an account, a reset link is on its way.')
    })
  }
  return (
    <section className="card narrow">
      <h1>Reset your password</h1>
      <p className="sub">Enter your email and we will send you a link.</p>
      <form onSubmit={submit}>
        <label>Email<input name="email" type="email" autoComplete="email" required /></label>
        <Submit busy={act.busy}>Send reset link</Submit>
      </form>
      <Note msg={act.msg} />
    </section>
  )
}

export function NewPassword() {
  document.title = 'New password | Calialt'
  const { setRecovering } = useAuth()
  const navigate = useNavigate()
  const act = useAction()
  const submit = e => {
    e.preventDefault()
    const f = new FormData(e.target)
    act.run(async () => {
      const { error } = await sb.auth.updateUser({ password: String(f.get('password')) })
      if (error) throw error
      setRecovering(false)
      navigate('/account')
    })
  }
  return (
    <section className="card narrow">
      <h1>Choose a new password</h1>
      <form onSubmit={submit}>
        <label>New password (8 or more characters)<input name="password" type="password" minLength={8} autoComplete="new-password" required /></label>
        <Submit busy={act.busy}>Save password</Submit>
      </form>
      <Note msg={act.msg} />
    </section>
  )
}

export function Signup() {
  document.title = 'Create an account | Calialt'
  const navigate = useNavigate()
  const [kind, setKind] = useState('individual')
  const [sent, setSent] = useState(false)
  const act = useAction()
  const submit = e => {
    e.preventDefault()
    const f = new FormData(e.target)
    act.run(async () => {
      localStorage.setItem('calialt_pending', JSON.stringify({
        name: val(f, 'name'), phone: val(f, 'phone'), kind, business_name: val(f, 'business_name'),
        business_type: val(f, 'business_type'), wants_fleet: f.get('wants_fleet') === 'on'
      }))
      const { data, error } = await sb.auth.signUp({
        email: val(f, 'email'), password: String(f.get('password')), options: { emailRedirectTo: location.origin + '/account' }
      })
      if (error) throw error
      // When an email already has an account, Supabase pretends sign-up worked but creates nothing.
      if (data.user && data.user.identities && data.user.identities.length === 0) {
        localStorage.removeItem('calialt_pending')
        return act.setMsg({ kind: 'err', text: 'That email already has an account. Sign in, or use "Forgot your password?" to set a new password.' })
      }
      if (data.session) { await finishProfile(); navigate('/account') } else setSent(true)
    })
  }
  if (sent) {
    return (
      <section className="card narrow">
        <h1>Check your email</h1>
        <p>We sent you a confirmation link. Click it to finish creating your account.</p>
      </section>
    )
  }
  return (
    <section className="card narrow">
      <h1>Create an account</h1>
      <form onSubmit={submit}>
        <label>Your name<input name="name" maxLength={200} autoComplete="name" required /></label>
        <label>Phone<input name="phone" type="tel" maxLength={30} autoComplete="tel" /></label>
        <label>Email<input name="email" type="email" autoComplete="email" required /></label>
        <label>Password (8 or more characters)<input name="password" type="password" minLength={8} autoComplete="new-password" required /></label>
        <label>Account type
          <select value={kind} onChange={e => setKind(e.target.value)}>
            <option value="individual">Individual</option>
            <option value="business">Farm or business</option>
          </select>
        </label>
        {kind === 'business' && (
          <>
            <label>Business name<input name="business_name" maxLength={200} /></label>
            <label>Type
              <select name="business_type">{BUSINESS_TYPES.map(t => <option key={t} value={t}>{t[0].toUpperCase() + t.slice(1)}</option>)}</select>
            </label>
            <label><input type="checkbox" name="wants_fleet" /> Request account terms (we review and approve these)</label>
          </>
        )}
        <p className="sub">By creating an account you agree that we may contact you about your repairs.</p>
        <Submit busy={act.busy}>Create account</Submit>
      </form>
      <Note msg={act.msg} />
    </section>
  )
}
