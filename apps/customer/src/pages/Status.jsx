import { useEffect, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { sb } from '../../../../shared/supabase.js'
import { fmt, val } from '../../../../shared/format.js'
import { DataTable, Note, Submit, useAction } from '../../../../shared/ui.jsx'
import OrderCard from '../components/OrderCard.jsx'
import { STATUS } from '../content.js'
import { recallGuest } from './Guest.jsx'

// Two ways in: order ID + PIN (a tag's QR code opens /status/<order ID>), or customer ID + PIN to list every repair.
export default function Status() {
  document.title = 'Check status | Calialt'
  const { code } = useParams()
  const startPin = useLocation().state?.pin
  const guest = recallGuest()
  const [mode, setMode] = useState('order')
  const [order, setOrder] = useState(null)
  const [list, setList] = useState(null)
  const [creds, setCreds] = useState(null)
  const act = useAction()

  async function lookup(c, pin) {
    const { data, error } = await sb.rpc('guest_order_lookup', { p_order_code: c, p_pin: pin })
    if (error) throw error
    setOrder(data)
    setCreds({ c, pin })
    if (!data) act.setMsg({ kind: 'err', text: 'No match. Check the order ID and PIN on your tag.' })
  }
  async function listAll(cid, pin) {
    const { data, error } = await sb.rpc('guest_list_orders', { p_buyer_code: cid, p_pin: pin })
    if (error) throw error
    setOrder(null)
    setList(data ? { cid, pin, orders: data } : null)
    if (!data) act.setMsg({ kind: 'err', text: 'No match. Check the customer ID and PIN you wrote down.' })
  }

  // Arrived from the home page box with order ID and PIN already entered
  useEffect(() => { if (code && startPin) act.run(() => lookup(code, startPin)) }, []) // eslint-disable-line

  const submitOrder = e => {
    e.preventDefault()
    const f = new FormData(e.target)
    setList(null)
    act.run(() => lookup(val(f, 'code'), val(f, 'pin')))
  }
  const submitList = e => {
    e.preventDefault()
    const f = new FormData(e.target)
    act.run(() => listAll(val(f, 'cid'), val(f, 'pin')))
  }
  const rpc = async (fn, args) => {
    const { error } = await sb.rpc(fn, { p_order_code: creds.c, p_pin: creds.pin, ...args })
    if (error) throw error
    await lookup(creds.c, creds.pin)
  }
  const switchMode = m => { setMode(m); setOrder(null); setList(null); act.setMsg(null) }

  return (
    <>
      <section className="card narrow">
        <h1>Check your repair</h1>
        <div className="tabs" role="tablist">
          <button role="tab" aria-selected={mode === 'order'} className={mode === 'order' ? 'on' : ''} onClick={() => switchMode('order')}>I have an order ID</button>
          <button role="tab" aria-selected={mode === 'cid'} className={mode === 'cid' ? 'on' : ''} onClick={() => switchMode('cid')}>I have a customer ID</button>
        </div>
        {mode === 'order' ? (
          <form key="order" onSubmit={submitOrder}>
            <p className="sub">Enter the order ID and PIN printed on your repair tag.</p>
            <label>Order ID<input name="code" placeholder="CA-26-0001" autoComplete="off" autoCapitalize="characters" defaultValue={code || ''} required /></label>
            <label>PIN<input name="pin" inputMode="numeric" autoComplete="off" autoFocus={!!code} defaultValue={guest?.pin || ''} required /></label>
            <Submit busy={act.busy}>Check status</Submit>
          </form>
        ) : (
          <form key="cid" onSubmit={submitList}>
            <p className="sub">See every repair on your customer ID.</p>
            <label>Customer ID<input name="cid" placeholder="C-00001" autoComplete="off" autoCapitalize="characters" defaultValue={guest?.cid || ''} required /></label>
            <label>PIN<input name="pin" inputMode="numeric" autoComplete="off" defaultValue={guest?.pin || ''} required /></label>
            <Submit busy={act.busy}>Show my repairs</Submit>
          </form>
        )}
        <Note msg={act.msg} />
        <p className="sub">No ID yet? <Link to="/guest">Get a customer ID</Link>, or <Link to="/signin">sign in</Link> if you have an account.</p>
      </section>

      {list && (
        <section className="card">
          <h2>Repairs for <span className="mono">{list.cid}</span></h2>
          {list.orders.length === 0 ? (
            <p className="sub">No repairs yet. <Link to="/repair">Start one</Link>.</p>
          ) : (
            <DataTable
              rows={list.orders}
              onRow={r => { setMode('order'); setList(null); act.run(() => lookup(r.order_code, list.pin)) }}
              cols={[
                { key: 'order_code', title: 'Order', render: v => <span className="mono">{v}</span> },
                { key: 'equipment', title: 'Equipment' },
                { key: 'status', title: 'Status', render: v => STATUS[v] || v },
                { key: 'created_at', title: 'Started', render: fmt }
              ]}
            />
          )}
          <p className="sub">Click a repair to open it.</p>
        </section>
      )}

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
