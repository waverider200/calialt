import { useEffect, useState } from 'react'
import { sb } from '../../../../shared/supabase.js'
import { byTime, fmt, label, money, val } from '../../../../shared/format.js'
import { DataTable, Note, Pill, useAction } from '../../../../shared/ui.jsx'

export default function Customers({ arg, go }) {
  const [rows, setRows] = useState([])
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(arg)
  const act = useAction()
  useEffect(() => {
    sb.from('v_buyer_summary').select('*').order('last_order_at', { ascending: false, nullsFirst: false })
      .then(r => (r.error ? act.fail(r.error) : setRows(r.data)))
  }, []) // eslint-disable-line
  const s = q.trim().toLowerCase()
  const shown = rows.filter(r => !s || [r.buyer_code, r.name, r.business_name].join(' ').toLowerCase().includes(s))
  return (
    <>
      <section className="card">
        <div className="row">
          <h1>Customers</h1>
          <input value={q} onChange={e => setQ(e.target.value)} placeholder="Search ID, name or business" style={{ maxWidth: 280 }} />
        </div>
        <Note msg={act.msg} />
        <DataTable
          rows={shown}
          onRow={r => setOpen(r.buyer_code)}
          cols={[
            { key: 'buyer_code', title: 'ID', render: v => <span className="mono">{v}</span> },
            { key: 'kind', title: 'Type' }, { key: 'name', title: 'Name' }, { key: 'business_name', title: 'Business' },
            { key: 'fleet_status', title: 'Account terms', render: v => (v === 'none' ? '' : v) },
            { key: 'orders', title: 'Orders' }, { key: 'total_paid', title: 'Paid', render: money }, { key: 'last_order_at', title: 'Last order', render: fmt }
          ]}
        />
      </section>
      {open && <CustomerDetail key={open} code={open} go={go} />}
    </>
  )
}

function CustomerDetail({ code, go }) {
  const [b, setB] = useState(undefined)
  const act = useAction()
  useEffect(() => {
    sb.from('buyers').select('*,orders(order_code,status,created_at,quote_amount)').eq('buyer_code', code).maybeSingle().then(r => setB(r.data))
  }, [code])
  if (b === undefined) return null
  if (!b) return <p className="note err">Not found.</p>

  const save = e => {
    e.preventDefault()
    const f = new FormData(e.target)
    act.run(async () => {
      const { error } = await sb.from('buyers').update({
        name: val(f, 'name') || null, phone: val(f, 'phone') || null, email: val(f, 'email') || null,
        business_name: val(f, 'business_name') || null, fleet_status: val(f, 'fleet_status'),
        net30_approved: f.get('net30') === 'on', notes: val(f, 'notes') || null
      }).eq('id', b.id)
      if (error) throw error
      act.ok('Saved.')
    })
  }
  const resetPin = () => {
    if (!confirm('Make a new PIN? The old one stops working.')) return
    act.run(async () => {
      const r = await sb.rpc('staff_reset_guest_pin', { p_buyer_code: code })
      if (r.error) throw r.error
      act.ok(`New PIN: ${r.data} (shown once, tell the customer)`)
    })
  }
  return (
    <section className="card">
      <h2><span className="mono">{b.buyer_code}</span> {b.kind !== 'individual' && <Pill>{b.kind === 'business' ? 'business' : 'customer'}</Pill>}</h2>
      <Note msg={act.msg} />
      <form onSubmit={save}>
        <div className="inline">
          <label>Name<input name="name" defaultValue={b.name || ''} /></label>
          <label>Phone<input name="phone" defaultValue={b.phone || ''} /></label>
          <label>Email<input name="email" defaultValue={b.email || ''} /></label>
        </div>
        <div className="inline">
          <label>Business<input name="business_name" defaultValue={b.business_name || ''} /></label>
          <label>Account terms
            <select name="fleet_status" defaultValue={b.fleet_status}>
              {['none', 'requested', 'approved'].map(s => <option key={s}>{s}</option>)}
            </select>
          </label>
          <label><input type="checkbox" name="net30" defaultChecked={b.net30_approved} /> Net-30 approved</label>
        </div>
        <label>Notes<textarea name="notes" defaultValue={b.notes || ''} /></label>
        <button className="btn">Save customer</button>
        {b.kind !== 'individual' && <> <button type="button" className="btn ghost" onClick={resetPin}>Reset PIN</button></>}
      </form>
      <h3>Orders</h3>
      <DataTable
        rows={[...(b.orders || [])].sort((x, y) => byTime()(y, x))}
        cols={[
          { key: 'order_code', title: 'Order', render: v => <a href="#" className="mono" onClick={e => { e.preventDefault(); go('orders', v) }}>{v}</a> },
          { key: 'status', title: 'Status', render: label }, { key: 'quote_amount', title: 'Quote', render: money }, { key: 'created_at', title: 'Created', render: fmt }
        ]}
      />
    </section>
  )
}
