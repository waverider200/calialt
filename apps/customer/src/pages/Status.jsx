import { useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { useEffect } from 'react'
import { sb } from '../../../../shared/supabase.js'
import { val } from '../../../../shared/format.js'
import { Note, Submit, useAction } from '../../../../shared/ui.jsx'
import OrderCard from '../components/OrderCard.jsx'

// Guest lookup with order ID + PIN. A tag's QR code opens /status/<order ID>.
export default function Status() {
  document.title = 'Check status | Calialt'
  const { code } = useParams()
  const [order, setOrder] = useState(null)
  const [creds, setCreds] = useState(null)
  const act = useAction()
  const startPin = useLocation().state?.pin

  async function lookup(c, pin) {
    const { data, error } = await sb.rpc('guest_order_lookup', { p_order_code: c, p_pin: pin })
    if (error) throw error
    setOrder(data)
    setCreds({ c, pin })
    if (!data) act.setMsg({ kind: 'err', text: 'No match. Check the order ID and PIN on your tag.' })
  }
  // Arrived from the home page box with order ID and PIN already entered
  useEffect(() => { if (code && startPin) act.run(() => lookup(code, startPin)) }, []) // eslint-disable-line

  const submit = e => {
    e.preventDefault()
    const f = new FormData(e.target)
    act.run(() => lookup(val(f, 'code'), val(f, 'pin')))
  }
  const rpc = async (fn, args) => {
    const { error } = await sb.rpc(fn, { p_order_code: creds.c, p_pin: creds.pin, ...args })
    if (error) throw error
    await lookup(creds.c, creds.pin)
  }

  return (
    <>
      <section className="card narrow">
        <h1>Check your repair</h1>
        <p className="sub">Enter the order ID and PIN printed on your repair tag.</p>
        <form onSubmit={submit}>
          <label>Order ID<input name="code" placeholder="CA-26-0001" autoComplete="off" autoCapitalize="characters" defaultValue={code || ''} required /></label>
          <label>PIN<input name="pin" inputMode="numeric" autoComplete="off" autoFocus={!!code} required /></label>
          <Submit busy={act.busy}>Check status</Submit>
        </form>
        <Note msg={act.msg} />
        <p className="sub">No tag? <Link to="/guest">Get a customer ID</Link> or <Link to="/signin">sign in</Link> to see your account.</p>
      </section>
      {order && (
        <OrderCard
          order={order}
          onApprove={ok => rpc('guest_respond_quote', { p_approve: ok })}
          onSend={body => rpc('guest_send_message', { p_body: body })}
        />
      )}
    </>
  )
}
