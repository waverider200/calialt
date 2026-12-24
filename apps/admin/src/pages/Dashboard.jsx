import { useEffect, useState } from 'react'
import { sb } from '../../../../shared/supabase.js'
import { fmt, label } from '../../../../shared/format.js'
import { DataTable, Note, Pill } from '../../../../shared/ui.jsx'
import { CLOSED, DASHBOARD_CARDS } from '../config.js'

// Each lane is a to-do list: orders in these statuses, and what you do with them.
const LANES = [
  { title: 'New requests', hint: 'Waiting for the customer to drop it off.', status: ['requested'] },
  { title: 'Dropped off: check in', hint: 'Arrived. Check it in and start diagnosing.', status: ['dropped_off', 'checked_in'] },
  { title: 'Diagnosing: send a quote', hint: 'Find the problem, then send the quote or mark beyond repair.', status: ['diagnosing'] },
  { title: 'Waiting for customer', hint: 'Quote sent, waiting for approval.', status: ['quote_sent'] },
  { title: 'Approved: start the repair', hint: 'The customer said yes.', status: ['approved'] },
  { title: 'In repair', hint: 'Press Repair finished when done.', status: ['in_repair', 'bench_tested'] },
  { title: 'Beyond repair', hint: 'Waiting on, or showing, the customer choice.', status: ['beyond_repair'] },
  { title: 'Declined: waiting on pickup', hint: 'Quote declined. They ask for pickup, then you mark it picked up.', status: ['declined'] },
  { title: 'Unclaimed', hint: 'Not picked up in time. Notices go out by themselves. Absorb only when you decide.', status: ['unclaimed'] },
  { title: 'Ready for pickup', hint: 'Finished. Mark picked up when they collect it.', status: ['ready_for_pickup'] }
]

export default function Dashboard({ go }) {
  const [data, setData] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    let live = true
    ;(async () => {
      const queries = [
        sb.from('v_orders_by_status').select('*'),
        sb.from('v_unread_messages').select('unread'),
        sb.from('orders').select('order_code,status,beyond_repair_choice,created_at,buyers(buyer_code,name,business_name)').not('status', 'in', `(${CLOSED.join(',')})`).order('created_at').limit(300),
        sb.from('appointment_windows').select('kind,starts_at,minutes,orders(order_code)').not('order_id', 'is', null).gte('starts_at', new Date(Date.now() - 3600000).toISOString()).lte('starts_at', new Date(Date.now() + 4 * 86400000).toISOString()).order('starts_at'),
        ...DASHBOARD_CARDS.map(c => {
          let q = sb.from(c.view).select('*')
          if (c.order) q = q.order(c.order[0], { ascending: c.order[1] })
          return c.limit ? q.limit(c.limit) : q
        })
      ]
      const r = await Promise.all(queries)
      if (!live) return
      const bad = r.find(x => x.error)
      if (bad) setError({ kind: 'err', text: bad.error.message })
      setData({ byStatus: r[0].data || [], unread: (r[1].data || []).reduce((a, x) => a + x.unread, 0), orders: r[2].data || [], appts: r[3].data || [], cards: r.slice(4).map(x => x.data || []) })
    })()
    return () => { live = false }
  }, [])

  if (!data) return <p className="sub">Loading...</p>
  const open = data.byStatus.filter(s => !CLOSED.includes(s.status)).reduce((a, s) => a + s.orders, 0)
  return (
    <>
      <Note msg={error} />
      <div className="topline">
        <h1>To do</h1>
        <span className="sub">{open} open orders{data.unread > 0 && <> &middot; <button className="linklike" onClick={() => go('orders')}>{data.unread} unread messages</button></>}</span>
      </div>
      {data.appts.length > 0 && (
        <section className="lane appt">
          <h2>Appointments in the next few days</h2>
          {data.appts.map((a, i) => (
            <button key={i} className="lrow" onClick={() => go('orders', a.orders?.order_code)}>
              <strong>{fmt(a.starts_at)}</strong> <Pill>{a.kind === 'dropoff' ? 'Drop-off' : 'Pickup'}</Pill> <span className="mono">{a.orders?.order_code}</span>
            </button>
          ))}
        </section>
      )}
      <div className="board">
        {LANES.map(l => {
          const list = data.orders.filter(o => l.status.includes(o.status))
          return (
            <section className={`lane${list.length ? ' has' : ''}`} key={l.title}>
              <h2>{l.title} <span className="count">{list.length}</span></h2>
              <p className="sub">{l.hint}</p>
              {list.length === 0 && <p className="sub">Nothing here.</p>}
              {list.map(o => (
                <button key={o.order_code} className="lrow" onClick={() => go('orders', o.order_code)}>
                  <span className="mono">{o.order_code}</span> <span>{o.buyers?.name || o.buyers?.business_name || o.buyers?.buyer_code}</span>
                  {o.beyond_repair_choice && <Pill>{o.beyond_repair_choice === 'pickup' ? 'wants pickup' : 'leaving for parts'}</Pill>}
                </button>
              ))}
            </section>
          )
        })}
      </div>
      <details className="numbers">
        <summary>Numbers and reports</summary>
        <div className="tiles">
          {data.byStatus.map(s => <div className="tile" key={s.status}><b>{s.orders}</b>{label(s.status)}</div>)}
        </div>
      <div className="grid">
        {DASHBOARD_CARDS.map((c, i) => (
          <section className="card" key={c.title}>
            <h2>{c.title}</h2>
            {c.note && <p className="sub">{c.note}</p>}
            <DataTable rows={data.cards[i]} cols={c.cols} />
          </section>
        ))}
      </div>
      </details>
    </>
  )
}
