import { useEffect, useState } from 'react'
import { sb } from '../../../../shared/supabase.js'
import { DataTable, Note, Pill, useAction } from '../../../../shared/ui.jsx'

// Every unit that has a warranty end date. Active ones first, soonest to expire at the top.
export default function Warranties({ go }) {
  const [rows, setRows] = useState([])
  const [showExpired, setShowExpired] = useState(false)
  const [q, setQ] = useState('')
  const [loaded, setLoaded] = useState(false)
  const act = useAction()

  useEffect(() => {
    sb.from('v_warranties').select('*').order('warranty_ends_on', { ascending: true })
      .then(r => { if (r.error) act.fail(r.error); else setRows(r.data); setLoaded(true) })
  }, []) // eslint-disable-line

  const s = q.trim().toLowerCase()
  const match = r => !s || [r.order_code, r.buyer_code, r.customer_name, r.phone, r.equipment, r.part_number].join(' ').toLowerCase().includes(s)
  const active = rows.filter(r => r.is_active)
  const shown = rows.filter(r => (showExpired || r.is_active) && match(r))

  return (
    <section className="card">
      <div className="row">
        <div>
          <h1>Warranties</h1>
          <p className="sub">{loaded ? `${active.length} active` : 'Loading...'}. A warranty starts when a unit is picked up.</p>
        </div>
        <div className="inline">
          <input value={q} onChange={e => setQ(e.target.value)} placeholder="Search order, customer, equipment" />
          <label style={{ flex: '0 0 auto' }}><input type="checkbox" checked={showExpired} onChange={e => setShowExpired(e.target.checked)} /> Show expired</label>
        </div>
      </div>
      <Note msg={act.msg} />
      <DataTable
        rows={shown}
        onRow={r => go('orders', r.order_code)}
        cols={[
          { key: 'order_code', title: 'Order', render: (v, r) => <><span className="mono">{v}</span>{r.has_claim && <> <Pill>claim opened</Pill></>}</> },
          { key: 'customer_name', title: 'Customer', render: (v, r) => [r.buyer_code, v, r.phone].filter(Boolean).join(' · ') },
          { key: 'equipment', title: 'Equipment', render: (v, r) => [v, r.part_number].filter(Boolean).join(' · ') },
          { key: 'warranty_ends_on', title: 'Ends' },
          { key: 'days_left', title: 'Days left', render: (v, r) => (r.is_active ? (v === 0 ? 'Ends today' : v) : 'Expired') }
        ]}
      />
    </section>
  )
}
