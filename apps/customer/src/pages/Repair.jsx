import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { sb } from '../../../../shared/supabase.js'
import { val } from '../../../../shared/format.js'
import EquipmentPicker from '../../../../shared/EquipmentPicker.jsx'
import { emptyEquipment, equipmentLabel, fromSaved } from '../../../../shared/equipment.js'
import { CopyButton, Note, RepairTag, Submit, useAction } from '../../../../shared/ui.jsx'
import { useAuth } from '../auth.jsx'
import { SITE } from '../content.js'
import { recallGuest } from './Guest.jsx'

const eqName = x => [x.unit_label, x.make, x.model, x.year].filter(Boolean).join(' ')

export default function Repair() {
  document.title = 'Start a repair | Calialt'
  const { session } = useAuth()
  const guest = recallGuest()
  const [saved, setSaved] = useState([])
  const [form, setForm] = useState({ eq: emptyEquipment, part: '', symptoms: '' })
  const [done, setDone] = useState(null)
  const act = useAction()
  const set = k => e => setForm(f => ({ ...f, [k]: e.target.value }))

  useEffect(() => {
    if (session) sb.from('buyer_equipment').select('*').order('created_at').then(r => setSaved(r.data || []))
  }, [session])

  const pick = e => {
    const x = saved[e.target.value]
    if (x) setForm(f => ({ ...f, eq: fromSaved(x), part: x.part_number || '' }))
  }

  const submit = e => {
    e.preventDefault()
    const f = new FormData(e.target)
    act.run(async () => {
      let r, cid = null, pin = null
      if (session) {
        r = await sb.rpc('create_my_order', { p_equipment: equipmentLabel(form.eq) || 'Not given', p_part_number: form.part, p_symptoms: form.symptoms })
      } else {
        cid = val(f, 'cid'); pin = val(f, 'pin')
        r = await sb.rpc('guest_create_order', { p_buyer_code: cid, p_pin: pin, p_equipment: equipmentLabel(form.eq) || 'Not given', p_part_number: form.part, p_symptoms: form.symptoms })
      }
      if (r.error) {
        if (/Finish setting up/.test(r.error.message)) return act.setMsg({ kind: 'err', text: 'Finish setting up your account first (open My account).' })
        throw r.error
      }
      if (!r.data) return act.setMsg({ kind: 'err', text: 'Customer ID or PIN did not match. Check your tag or the details you wrote down.' })
      setDone({ code: r.data, cid, pin })
    })
  }

  if (done) {
    const url = `${location.origin}/status/${encodeURIComponent(done.code)}`
    return (
      <section className="card narrow">
        <h1>Request received</h1>
        <p>Your order ID:</p>
        <div><span className="big">{done.code}</span><CopyButton text={done.code} /></div>
        <h3>Next steps</h3>
        <ol>
          <li>Print this tag and attach it to the unit.</li>
          <li>Drop it off{SITE.address && ` at ${SITE.address}`}{SITE.hours && ` (${SITE.hours})`}. We will confirm when it arrives.</li>
          <li>We bench test it and send you a quote here. Nothing is repaired until you approve.</li>
        </ol>
        <RepairTag shopName={SITE.name.toUpperCase()} code={done.code} pin={done.pin} cid={done.cid} url={url} />
        <p className="noprint">
          <Link className="btn" to={`/status/${encodeURIComponent(done.code)}`}>Check status</Link>{' '}
          <button className="btn ghost" onClick={() => { setDone(null); setForm({ eq: emptyEquipment, part: '', symptoms: '' }) }}>Request another repair</button>
        </p>
      </section>
    )
  }

  return (
    <section className="card narrow">
      <h1>Start a repair</h1>
      <form onSubmit={submit}>
        {session ? (
          <p className="sub">You are signed in. This repair will be added to your account.</p>
        ) : (
          <>
            <p className="sub">Enter your customer ID and PIN. No ID yet? <Link to="/guest">Get one in a minute</Link> or <Link to="/signin">sign in</Link>.</p>
            <label>Customer ID<input name="cid" defaultValue={guest?.cid || ''} placeholder="C-00001" autoCapitalize="characters" required /></label>
            <label>PIN<input name="pin" defaultValue={guest?.pin || ''} inputMode="numeric" required /></label>
          </>
        )}
        {saved.length > 0 && (
          <label>Saved equipment
            <select onChange={pick} defaultValue="">
              <option value="">Choose a saved machine (optional)</option>
              {saved.map((x, i) => <option key={x.id} value={i}>{eqName(x)}</option>)}
            </select>
          </label>
        )}
        <EquipmentPicker value={form.eq} onChange={eq => setForm(f => ({ ...f, eq }))} />
        <label>Part number from the alternator label<input value={form.part} onChange={set('part')} maxLength={100} /></label>
        <label>What is it doing?<textarea value={form.symptoms} onChange={set('symptoms')} maxLength={1000} placeholder="Dead battery, dim lights, noise, warning light..." required /></label>
        <p className="sub">One request per unit. You can send another after this one.</p>
        <Submit busy={act.busy}>Send repair request</Submit>
      </form>
      <Note msg={act.msg} />
    </section>
  )
}
