import { useCallback, useEffect, useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { sb } from '../../../../shared/supabase.js'
import { byTime } from '../../../../shared/format.js'
import { RepairTag } from '../../../../shared/ui.jsx'
import { useAuth } from '../auth.jsx'
import { SITE } from '../content.js'
import OrderCard from '../components/OrderCard.jsx'

export default function Order() {
  const { code } = useParams()
  document.title = `${code} | Calialt`
  const { session, ready } = useAuth()
  const [o, setO] = useState(undefined)

  const load = useCallback(async () => {
    const { data } = await sb.from('orders')
      .select('id,order_code,status,quote_amount,updated_at,units(*),status_history(*),messages(*)')
      .eq('order_code', code).maybeSingle()
    setO(data)
  }, [code])
  useEffect(() => { if (session) load() }, [session, load])

  if (!ready) return null
  if (!session) return <Navigate to="/signin" replace />
  if (o === undefined) return <p className="sub">Loading...</p>
  if (!o) return <><p><Link to="/account">&larr; My account</Link></p><p className="note err">Order not found.</p></>

  const d = {
    ...o,
    units: [...(o.units || [])].sort((a, b) => a.unit_no - b.unit_no),
    history: [...(o.status_history || [])].sort(byTime()).map(h => ({ status: h.status, note: h.note, at: h.created_at })),
    messages: [...(o.messages || [])].sort(byTime()).map(m => ({ sender: m.sender, body: m.body, at: m.created_at }))
  }
  return (
    <>
      <p className="noprint"><Link to="/account">&larr; My account</Link></p>
      <OrderCard
        order={d}
        onApprove={async ok => {
          const { error } = await sb.rpc('respond_to_my_quote', { p_order_code: code, p_approve: ok })
          if (error) throw error
          await load()
        }}
        onSend={async body => {
          const { error } = await sb.from('messages').insert({ order_id: o.id, sender: 'customer', body })
          if (error) throw error
          await load()
        }}
      />
      <RepairTag shopName={SITE.name.toUpperCase()} code={code} url={`${location.origin}/status/${encodeURIComponent(code)}`} />
    </>
  )
}
