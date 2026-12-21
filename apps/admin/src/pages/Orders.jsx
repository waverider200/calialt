import { useCallback, useEffect, useState } from 'react'
import { sb } from '../../../../shared/supabase.js'
import { fmt, label, money } from '../../../../shared/format.js'
import { DataTable, Note, Pill, useAction } from '../../../../shared/ui.jsx'
import { STATUSES } from '../config.js'
import OrderDetail from './OrderDetail.jsx'

export default function Orders({ arg, refreshUnread }) {
  const [status, setStatus] = useState('')
  const [q, setQ] = useState('')
  const [rows, setRows] = useState([])
  const [open, setOpen] = useState(arg)
  const act = useAction()

  const load = useCallback(async () => {
    let query = sb.from('orders')
      .select('id,order_code,status,quote_amount,created_at,is_warranty_claim,buyers(buyer_code,name,business_name,phone)')
      .order('created_at', { ascending: false }).limit(300)
    if (status) query = query.eq('status', status)
    const { data, error } = await query
    if (error) act.fail(error); else setRows(data)
  }, [status]) // eslint-disable-line
  useEffect(() => { load() }, [load])

  const s = q.trim().toLowerCase()
  const shown = rows.filter(o => !s || o.order_code.toLowerCase().includes(s) || (o.buyers?.buyer_code || '').toLowerCase().includes(s))
  return (
    <>
      <section className="card">
        <div className="row">
          <h1>Orders</h1>
          <div className="inline">
            <select value={status} onChange={e => setStatus(e.target.value)}>
              <option value="">All statuses</option>
              {STATUSES.map(x => <option key={x} value={x}>{label(x)}</option>)}
            </select>
            <input value={q} onChange={e => setQ(e.target.value)} placeholder="Search order or customer ID" />
            <button className="btn small" onClick={load}>Refresh</button>
          </div>
        </div>
        <Note msg={act.msg} />
        <DataTable
          rows={shown}
          onRow={r => setOpen(r.order_code)}
          cols={[
            { key: 'order_code', title: 'Order', render: (v, r) => <><span className="mono">{v}</span>{r.is_warranty_claim && <> <Pill>warranty</Pill></>}</> },
            { key: 'status', title: 'Status', render: v => <Pill>{label(v)}</Pill> },
            { key: 'buyers', title: 'Customer', render: b => [b?.buyer_code, b?.name || b?.business_name, b?.phone].filter(Boolean).join(' · ') },
            { key: 'quote_amount', title: 'Quote', render: money }, { key: 'created_at', title: 'Created', render: fmt }
          ]}
        />
      </section>
      {open && <OrderDetail key={open} code={open} onOpen={c => { setOpen(c); load() }} onChanged={load} refreshUnread={refreshUnread} />}
    </>
  )
}
