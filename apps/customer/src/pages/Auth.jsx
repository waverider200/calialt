import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useState } from 'react'
import { sb } from '../../../../shared/supabase.js'
import { val } from '../../../../shared/format.js'
import { CopyButton, Note, Submit, useAction } from '../../../../shared/ui.jsx'
import { useAccount } from '../account.jsx'
import { BUSINESS_TYPES } from '../content.js'

export function Signin() {
  document.title = 'Sign in | Calialt'
  const navigate = useNavigate()
  const next = useLocation().state?.next || '/account'
  const { save } = useAccount()
  const act = useAction()
  const submit = e => {
    e.preventDefault()
    const f = new FormData(e.target)
    act.run(async () => {
      const cid = val(f, 'cid').toUpperCase(), pin = val(f, 'pin')
      const { data, error } = await sb.rpc('account_get', { p_buyer_code: cid, p_pin: pin })
      if (error) throw error
      if (!data) return act.setMsg({ kind: 'err', text: 'That customer ID and PIN do not match. Check what you wrote down.' })
      save(cid, pin, f.get('keep') === 'on')
      navigate(next)
    })
  }
  return (
    <section className="card narrow">
      <h1>Sign in</h1>
      <form onSubmit={submit}>
        <label>Customer ID<input name="cid" placeholder="C-00001" autoComplete="username" autoCapitalize="characters" required /></label>
        <label>PIN<input name="pin" type="password" inputMode="numeric" autoComplete="current-password" required /></label>
        <label className="check"><input type="checkbox" name="keep" /> Keep me signed in on this device</label>
        <Submit busy={act.busy}>Sign in</Submit>
      </form>
      <Note msg={act.msg} />
      <p className="sub">Lost your PIN? Call or message the shop and we will reset it for you. New here? <Link to="/signup">Create an account</Link>.</p>
    </section>
  )
}

export function Signup() {
  document.title = 'Create an account | Calialt'
  const { save } = useAccount()
  const [made, setMade] = useState(null)
  const [biz, setBiz] = useState(false)
  const act = useAction()
  const submit = e => {
    e.preventDefault()
    const f = new FormData(e.target)
    act.run(async () => {
      if (!val(f, 'phone') && !val(f, 'email')) return act.setMsg({ kind: 'err', text: 'Please enter a phone number or an email so we can reach you.' })
      const { data, error } = await sb.rpc('account_create', {
        p_name: val(f, 'name'), p_phone: val(f, 'phone') || null, p_email: val(f, 'email') || null,
        p_business_name: biz ? val(f, 'business') || null : null, p_business_type: biz ? val(f, 'btype') || null : null,
        p_wants_fleet: biz && f.get('fleet') === 'on'
      })
      if (error) throw error
      const row = Array.isArray(data) ? data[0] : data
      save(row.out_buyer_code, row.out_pin, false)
      setMade({ cid: row.out_buyer_code, pin: row.out_pin })
    })
  }

  if (made) {
    return (
      <section className="card narrow">
        <h1>You're set</h1>
        <p>Customer ID</p>
        <div><span className="big">{made.cid}</span><CopyButton text={made.cid} /></div>
        <p>PIN</p>
        <div><span className="big">{made.pin}</span><CopyButton text={made.pin} /></div>
        <p className="note warn"><strong>Write these down now.</strong> The PIN is shown only once. You need both to sign in. You can change the PIN later in your account.</p>
        <Link className="btn" to="/account?tab=new">Start a repair</Link>{' '}
        <Link className="btn ghost" to="/account">Go to my account</Link>
      </section>
    )
  }
  return (
    <section className="card narrow">
      <h1>Create an account</h1>
      <p className="sub">No password to remember. You get a customer ID and a PIN. You can also ask us to set one up when you drop off.</p>
      <form onSubmit={submit}>
        <label>Name<input name="name" autoComplete="name" required maxLength={200} /></label>
        <label>Phone<input name="phone" type="tel" autoComplete="tel" maxLength={30} /></label>
        <label>Email (optional if you gave a phone)<input name="email" type="email" autoComplete="email" maxLength={200} /></label>
        <label className="check"><input type="checkbox" checked={biz} onChange={e => setBiz(e.target.checked)} /> This is for a farm or business</label>
        {biz && (
          <>
            <label>Farm or business name<input name="business" maxLength={200} required /></label>
            <label>Type
              <select name="btype" defaultValue="farm">
                {BUSINESS_TYPES.map(t => <option key={t} value={t}>{t[0].toUpperCase() + t.slice(1)}</option>)}
              </select>
            </label>
            <label className="check"><input type="checkbox" name="fleet" /> We have several machines and want to ask about account terms</label>
          </>
        )}
        <p className="sub">By continuing you agree that we may contact you about your repair.</p>
        <Submit busy={act.busy}>Create my account</Submit>
      </form>
      <Note msg={act.msg} />
      <p className="sub">Already have an ID? <Link to="/signin">Sign in</Link>.</p>
    </section>
  )
}
