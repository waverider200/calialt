import { useState } from 'react'
import { STATUS, SITE } from '../content.js'
import { fmt, money } from '../../../../shared/format.js'
import { Pill, useAction, Submit } from '../../../../shared/ui.jsx'

// Shows one order: status, quote buttons, units, progress and chat. Used by guests and signed-in customers.
export default function OrderCard({ order: d, onApprove, onSend }) {
  const [text, setText] = useState('')
  const act = useAction()
  const send = e => {
    e.preventDefault()
    act.run(async () => { await onSend(text.trim()); setText('') })
  }
  return (
    <section className="card">
      <div className="row">
        <h2 className="mono">{d.order_code}</h2>
        <Pill>{STATUS[d.status] || d.status}</Pill>
      </div>
      {d.status === 'quote_sent' && (
        <div className="quote">
          <p><strong>Your quote: {money(d.quote_amount)}</strong></p>
          {d.quote_estimate && <p>Estimated time: {d.quote_estimate}</p>}
          <p className="sub">Approve to let us start the repair. Nothing is repaired until you approve.</p>
          <button className="btn" type="button" onClick={() => act.run(() => onApprove(true))}>Approve repair</button>{' '}
          <button className="btn ghost" type="button" onClick={() => act.run(() => onApprove(false))}>Decline</button>
        </div>
      )}
      {d.status === 'ready_for_pickup' && (
        <p className="note ok">Your unit is ready. {SITE.address && `Pick it up at ${SITE.address}. `}Book a pickup time above.</p>
      )}
      <h3>Units</h3>
      {(d.units || []).length === 0 && <p className="sub">No units listed yet.</p>}
      {(d.units || []).map((u, i) => (
        <div className="unit" key={i}>
          <strong>{u.equipment || 'Unit'}</strong> {u.part_number && <span className="mono">{u.part_number}</span>}
          <br />{u.symptoms}
          {u.test_result && <><br /><em>Repair notes:</em> {u.test_result}</>}
          {u.warranty_ends_on && <><br /><em>Warranty until</em> {u.warranty_ends_on}</>}
        </div>
      ))}
      <h3>Progress</h3>
      <ol className="tl">
        {(d.history || []).map((h, i) => (
          <li key={i}>
            <strong>{STATUS[h.status] || h.status}</strong> <span className="sub">{fmt(h.at)}</span>
            {h.note && <><br />{h.note}</>}
          </li>
        ))}
      </ol>
      <h3>Messages</h3>
      {(d.messages || []).length === 0 && <p className="sub">No messages yet. Ask us anything about your repair.</p>}
      {(d.messages || []).map((m, i) => (
        <div className={`bubble ${m.sender}`} key={i}>
          <span className="sub">{m.sender === 'shop' ? SITE.name : 'You'} · {fmt(m.at)}</span>
          <br />{m.body}
        </div>
      ))}
      <form className="inline" style={{ marginTop: 10 }} onSubmit={send}>
        <input value={text} onChange={e => setText(e.target.value)} maxLength={2000} placeholder="Write a message" aria-label="Message" required />
        <Submit busy={act.busy}>Send</Submit>
      </form>
      {act.msg && <p className="note err">{act.msg.text}</p>}
    </section>
  )
}
