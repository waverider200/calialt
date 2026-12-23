import { useCallback, useEffect, useState } from 'react'
import { Link, Navigate, useLocation, useParams } from 'react-router-dom'
import { sb } from '../../../../shared/supabase.js'
import { RepairTag } from '../../../../shared/ui.jsx'
import { useAccount } from '../account.jsx'
import { SITE, tagUrl } from '../content.js'
import OrderActions from '../components/OrderActions.jsx'
import OrderCard from '../components/OrderCard.jsx'

export default function Order() {
  const { code } = useParams()
  document.title = `${code} | Calialt`
  const { creds, signedIn, signOut } = useAccount()
  const here = useLocation().pathname
  const [o, setO] = useState(undefined)

  const load = useCallback(async () => {
    const { data, error } = await sb.rpc('guest_order_lookup', { p_order_code: code, p_pin: creds.pin })
    if (error) throw error
    setO(data)
  }, [code, creds])
  useEffect(() => { if (signedIn) load().catch(() => setO(null)) }, [signedIn, load])

  if (!signedIn) return <Navigate to="/signin" state={{ next: here }} replace />
  if (o === undefined) return <p className="sub">Loading...</p>
  if (!o) {
    return (
      <>
        <p><Link to="/account">&larr; My account</Link></p>
        <p className="note err">We could not open {code}. It may belong to a different customer ID. <button className="btn small ghost" onClick={signOut}>Sign out</button> and sign in with the ID on your tag.</p>
      </>
    )
  }
  const rpc = async (fn, args) => {
    const { error } = await sb.rpc(fn, { p_order_code: code, p_pin: creds.pin, ...args })
    if (error) throw error
    await load()
  }
  return (
    <>
      <p className="noprint"><Link to="/account">&larr; My account</Link></p>
      <OrderActions order={o} pin={creds.pin} reload={load} />
      <OrderCard order={o} onApprove={ok => rpc('guest_respond_quote', { p_approve: ok })} onSend={body => rpc('guest_send_message', { p_body: body })} />
      <RepairTag shopName={SITE.name.toUpperCase()} code={code} cid={creds.cid} url={tagUrl(code)} />
    </>
  )
}
