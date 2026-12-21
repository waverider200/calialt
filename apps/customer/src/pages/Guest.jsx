import { useState } from 'react'
import { Link } from 'react-router-dom'
import { sb } from '../../../../shared/supabase.js'
import { val } from '../../../../shared/format.js'
import { CopyButton, Note, Submit, useAction } from '../../../../shared/ui.jsx'

// Customer ID and PIN are remembered for this tab only, so the repair form can prefill them.
export function rememberGuest(v) { sessionStorage.setItem('calialt_guest', JSON.stringify(v)) }
export function recallGuest() {
  try { return JSON.parse(sessionStorage.getItem('calialt_guest') || 'null') } catch { return null }
}

export default function Guest() {
  document.title = 'Get a customer ID | Calialt'
  const [made, setMade] = useState(null)
  const act = useAction()

  const submit = e => {
    e.preventDefault()
    const f = new FormData(e.target)
    act.run(async () => {
      if (!val(f, 'phone') && !val(f, 'email')) return act.setMsg({ kind: 'err', text: 'Please enter a phone number or an email.' })
      const { data, error } = await sb.rpc('create_guest_buyer', { p_phone: val(f, 'phone') || null, p_email: val(f, 'email') || null })
      if (error) throw error
      const row = Array.isArray(data) ? data[0] : data
      const v = { cid: row.out_buyer_code, pin: row.out_pin }
      rememberGuest(v)
      setMade(v)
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
        <p className="note warn"><strong>Write these down now.</strong> The PIN is shown only once. You need it to check your repair.</p>
        <p className="sub">Later, use <Link to="/status">Check status</Link> with this ID and PIN to see all your repairs.</p>
        <Link className="btn" to="/repair">Start a repair</Link>
      </section>
    )
  }
  return (
    <section className="card narrow">
      <h1>Get a customer ID</h1>
      <p className="sub">No account needed. Give us a phone number or email so we can reach you about your repair. We keep only what we need to contact you about it.</p>
      <form onSubmit={submit}>
        <label>Phone number<input name="phone" type="tel" autoComplete="tel" /></label>
        <label>Email (optional)<input name="email" type="email" autoComplete="email" /></label>
        <p className="sub">By continuing you agree that we may contact you about your repair.</p>
        <Submit busy={act.busy}>Create my customer ID</Submit>
      </form>
      <Note msg={act.msg} />
    </section>
  )
}
