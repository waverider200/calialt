import { useCallback, useEffect, useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { sb } from '../../../../shared/supabase.js'
import { fmt, val } from '../../../../shared/format.js'
import EquipmentPicker from '../../../../shared/EquipmentPicker.jsx'
import { emptyEquipment, OTHER } from '../../../../shared/equipment.js'
import { DataTable, Note, Submit, useAction } from '../../../../shared/ui.jsx'
import { finishProfile, useAuth } from '../auth.jsx'
import { STATUS } from '../content.js'

const eqName = x => [x.unit_label, x.make, x.model, x.year].filter(Boolean).join(' ')

export default function Account() {
  const [neq, setNeq] = useState(emptyEquipment)
  document.title = 'My account | Calialt'
  const { session, ready } = useAuth()
  const navigate = useNavigate()
  const [buyer, setBuyer] = useState(undefined)
  const [orders, setOrders] = useState([])
  const [eq, setEq] = useState([])
  const act = useAction()

  const load = useCallback(async () => {
    await finishProfile()
    const { data: b } = await sb.from('buyers').select('*').eq('auth_user_id', session.user.id).maybeSingle()
    setBuyer(b)
    if (!b) return
    const [o, e] = await Promise.all([
      sb.from('orders').select('order_code,status,created_at,units(equipment,part_number)').order('created_at', { ascending: false }),
      sb.from('buyer_equipment').select('*').order('created_at')
    ])
    setOrders(o.data || [])
    setEq(e.data || [])
  }, [session])

  useEffect(() => { if (session) load() }, [session, load])

  if (!ready) return null
  if (!session) return <Navigate to="/signin" replace />
  if (buyer === undefined) return <p className="sub">Loading...</p>

  const finish = e => {
    e.preventDefault()
    const f = new FormData(e.target)
    act.run(async () => {
      const { error } = await sb.rpc('create_my_buyer', { p_name: val(f, 'name'), p_phone: val(f, 'phone') || null, p_kind: 'individual' })
      if (error) throw error
      await load()
    })
  }
  if (!buyer) {
    return (
      <section className="card narrow">
        <h1>Finish your account</h1>
        <form onSubmit={finish}>
          <label>Your name<input name="name" required /></label>
          <label>Phone<input name="phone" type="tel" /></label>
          <Submit busy={act.busy}>Save</Submit>
        </form>
        <Note msg={act.msg} />
      </section>
    )
  }

  const addEq = e => {
    e.preventDefault()
    const form = e.target, f = new FormData(form)
    act.run(async () => {
      const { error } = await sb.from('buyer_equipment').insert({
        buyer_id: buyer.id, unit_label: val(f, 'label') || null, make: (neq.brand === OTHER ? neq.brandOther : neq.brand) || null, model: (neq.model === OTHER ? neq.modelOther : neq.model) || null, year: neq.year ? Number(neq.year) : null, part_number: val(f, 'part') || null
      })
      if (error) throw error
      form.reset()
      setNeq(emptyEquipment)
      await load()
    })
  }
  const delEq = id => act.run(async () => { await sb.from('buyer_equipment').delete().eq('id', id); await load() })
  const fleet = buyer.fleet_status === 'requested' ? 'Fleet terms requested, awaiting approval' : buyer.fleet_status === 'approved' ? 'Fleet account' : ''

  return (
    <>
      <section className="card">
        <div className="row">
          <div>
            <h1>{buyer.name || 'My account'}</h1>
            <p className="sub">Customer ID <span className="mono">{buyer.buyer_code}</span>{fleet && ` · ${fleet}`}</p>
          </div>
          <div>
            <Link className="btn" to="/repair">Start a repair</Link>{' '}
            <button className="btn ghost" onClick={async () => { await sb.auth.signOut(); navigate('/') }}>Sign out</button>
          </div>
        </div>
      </section>
      <section className="card">
        <h2>My repairs</h2>
        {orders.length ? (
          <DataTable
            rows={orders}
            cols={[
              { key: 'order_code', title: 'Order', render: v => <Link className="mono" to={`/order/${encodeURIComponent(v)}`}>{v}</Link> },
              { key: 'units', title: 'Equipment', render: u => (u || []).map(x => x.equipment).filter(Boolean).join(', ') },
              { key: 'status', title: 'Status', render: v => STATUS[v] || v },
              { key: 'created_at', title: 'Started', render: fmt }
            ]}
          />
        ) : (
          <p className="sub">No repairs yet. <Link to="/repair">Start your first one</Link>.</p>
        )}
      </section>
      <section className="card">
        <h2>My equipment</h2>
        {eq.length === 0 && <p className="sub">Save your machines here so you do not retype them when you start a repair.</p>}
        {eq.map(x => (
          <div className="unit row" key={x.id}>
            <span>{eqName(x)} {x.part_number && <span className="mono">{x.part_number}</span>}</span>
            <button className="btn small ghost" type="button" onClick={() => delEq(x.id)}>Remove</button>
          </div>
        ))}
        <form className="inline" style={{ marginTop: 12 }} onSubmit={addEq}>
          <input name="label" placeholder="Unit name or number" aria-label="Unit name or number" />
          <EquipmentPicker value={neq} onChange={setNeq} />
          <input name="part" placeholder="Alternator part number" aria-label="Alternator part number" />
          <Submit busy={act.busy} className="btn small">Add</Submit>
        </form>
        <Note msg={act.msg} />
      </section>
    </>
  )
}
