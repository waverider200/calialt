import { useEffect, useState } from 'react'
import { sb } from '../../../../shared/supabase.js'
import { label } from '../../../../shared/format.js'
import { DataTable, Note } from '../../../../shared/ui.jsx'
import { CLOSED, DASHBOARD_CARDS } from '../config.js'

export default function Dashboard() {
  const [data, setData] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    let live = true
    ;(async () => {
      const queries = [
        sb.from('v_orders_by_status').select('*'),
        sb.from('v_unread_messages').select('unread'),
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
      setData({ byStatus: r[0].data || [], unread: (r[1].data || []).reduce((a, x) => a + x.unread, 0), cards: r.slice(2).map(x => x.data || []) })
    })()
    return () => { live = false }
  }, [])

  if (!data) return <p className="sub">Loading...</p>
  const open = data.byStatus.filter(s => !CLOSED.includes(s.status)).reduce((a, s) => a + s.orders, 0)
  return (
    <>
      <Note msg={error} />
      <div className="tiles">
        <div className="tile"><b>{open}</b>open orders</div>
        {data.byStatus.map(s => <div className="tile" key={s.status}><b>{s.orders}</b>{label(s.status)}</div>)}
        <div className="tile"><b>{data.unread}</b>unread messages</div>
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
    </>
  )
}
