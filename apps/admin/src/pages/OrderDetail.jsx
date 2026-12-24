import { useCallback, useEffect, useState } from 'react'
import { sb } from '../../../../shared/supabase.js'
import { byTime, fmt, label, money, num, val } from '../../../../shared/format.js'
import { DataTable, Note, Pill, RepairTag, useAction } from '../../../../shared/ui.jsx'
import { CUSTOMER_SITE_URL, STATUSES } from '../config.js'

export default function OrderDetail({ code, onOpen, onChanged, refreshUnread }) {
  const [o, setO] = useState(undefined)
  const [showTag, setShowTag] = useState(false)
  const act = useAction()

  const load = useCallback(async () => {
    const { data, error } = await sb.from('orders')
      .select('*,buyers(*),units(*),parts_used(*),status_history(*),messages(*),appointment_windows(*),order_photos(*)').eq('order_code', code).maybeSingle()
    if (error) act.fail(error)
    setO(data)
    if (data) sb.from('messages').update({ read_at: new Date().toISOString() }).eq('order_id', data.id).eq('sender', 'customer').is('read_at', null).then(() => refreshUnread?.())
  }, [code]) // eslint-disable-line
  useEffect(() => { load() }, [load])

  if (o === undefined) return <Note msg={act.msg} />
  if (!o) return <p className="note err">Order not found.</p>

  const b = o.buyers || {}
  const units = [...(o.units || [])].sort((a, c) => a.unit_no - c.unit_no)
  const hist = [...(o.status_history || [])].sort(byTime())
  const msgs = [...(o.messages || [])].sort(byTime())
  // Run a database call, then reload this order. Errors show in the red box.
  const change = fn => act.run(async () => { const r = await fn(); if (r?.error) throw r.error; await load(); onChanged?.() })
  const patch = p => change(() => sb.from('orders').update(p).eq('id', o.id))

  const saveOrder = e => {
    e.preventDefault()
    const f = new FormData(e.target)
    patch({ status: val(f, 'status'), quote_amount: num(val(f, 'quote')), quote_estimate: val(f, 'estimate') || null, contact_check: val(f, 'cc'), internal_notes: val(f, 'notes') })
  }
  const openWarranty = () => {
    if (!confirm('Open a warranty claim linked to this order?')) return
    act.run(async () => {
      const r = await sb.rpc('staff_create_warranty_order', { p_original_order_code: code })
      if (r.error) throw r.error
      onOpen(r.data)
    })
  }

  return (
    <section className="card">
      <div className="row">
        <h2><span className="mono">{o.order_code}</span> {o.is_warranty_claim && <Pill>warranty claim</Pill>}</h2>
        <div className="noprint">
          <button className="btn small ghost" onClick={() => setShowTag(t => !t)}>Print tag</button>{' '}
          <button className="btn small ghost" onClick={openWarranty}>Open warranty claim</button>
        </div>
      </div>
      <p className="sub">{[b.buyer_code, b.name, b.business_name, b.phone, b.email].filter(Boolean).join(' · ')}{b.no_digital_contact && ' · NO DIGITAL CONTACT'}</p>
      {showTag && <RepairTag code={o.order_code} cid={b.buyer_code} url={`${location.origin}${import.meta.env.BASE_URL}?order=${encodeURIComponent(o.order_code)}`} />}
      <Note msg={act.msg} />

      <NextStep o={o} patch={patch} busy={act.busy} />

      <h3>Chat</h3>
      <Chat o={o} msgs={msgs} change={change} busy={act.busy} />

      <h3>Units and repair notes</h3>
      {units.map(u => <UnitForm key={u.id + (u.warranty_ends_on || '')} u={u} change={change} />)}
      <button className="btn small ghost" onClick={() => change(() => sb.from('units').insert({ order_id: o.id, unit_no: units.reduce((m, u) => Math.max(m, u.unit_no), 0) + 1 }))}>Add unit</button>

      <h3>Parts used</h3>
      <DataTable
        rows={o.parts_used || []}
        cols={[
          { key: 'description', title: 'Part' }, { key: 'cost', title: 'Cost', render: money },
          { key: 'id', title: '', render: id => <button className="btn small ghost" onClick={() => change(() => sb.from('parts_used').delete().eq('id', id))}>Remove</button> }
        ]}
      />
      <form className="inline" style={{ marginTop: 8 }} onSubmit={e => {
        e.preventDefault(); const form = e.target, f = new FormData(form)
        change(async () => { const r = await sb.from('parts_used').insert({ order_id: o.id, description: val(f, 'd'), cost: Number(val(f, 'c')) }); form.reset(); return r })
      }}>
        <input name="d" placeholder="Part (bearing, regulator...)" required />
        <input name="c" type="number" step="0.01" min="0" placeholder="Cost" required />
        <button className="btn small">Add part</button>
      </form>

      <Photos code={code} onError={act.fail} />

      <h3>History</h3>
      <ol>{hist.map(h => <li key={h.id}><strong>{label(h.status)}</strong> <span className="sub">{fmt(h.created_at)}</span></li>)}</ol>

      <details className="moreopts">
        <summary>More options: change status, quote, notes, paid</summary>
      <form onSubmit={saveOrder}>
        <div className="inline">
          <label>Status<select name="status" defaultValue={o.status}>{STATUSES.map(s => <option key={s} value={s}>{label(s)}</option>)}</select></label>
          <label>Quote amount<input name="quote" type="number" step="0.01" min="0" defaultValue={o.quote_amount ?? ''} /></label>
          <label>Estimated time (customer sees this)<input name="estimate" maxLength={200} placeholder="e.g. about a week" defaultValue={o.quote_estimate || ''} /></label>
          <label>Contact check<select name="cc" defaultValue={o.contact_check}>{['unchecked', 'ok', 'failed'].map(s => <option key={s}>{s}</option>)}</select></label>
        </div>
        <label>Internal notes (customers never see this)<textarea name="notes" defaultValue={o.internal_notes || ''} /></label>
        <button className="btn" disabled={act.busy}>Save</button>{' '}
        <button type="button" className="btn ghost" onClick={() => patch({ paid_at: o.paid_at ? null : new Date().toISOString() })}>
          {o.paid_at ? `Paid ${fmt(o.paid_at)} (undo)` : 'Mark paid'}
        </button>
      </form>

      </details>
    </section>
  )
}

function UnitForm({ u, change }) {
  const save = e => {
    e.preventDefault()
    const f = new FormData(e.target)
    const v = k => val(f, k) || null
    change(() => sb.from('units').update({
      equipment: v('equipment'), part_number: v('part_number'), failure_type: v('failure_type'),
      warranty_ends_on: v('warranty_ends_on'), symptoms: v('symptoms'), test_result: v('test_result')
    }).eq('id', u.id))
  }
  return (
    <form className="unit" onSubmit={save}>
      <div className="inline">
        <label>Equipment<input name="equipment" defaultValue={u.equipment || ''} /></label>
        <label>Part number<input name="part_number" defaultValue={u.part_number || ''} /></label>
        <label>Failure type<input name="failure_type" defaultValue={u.failure_type || ''} /></label>
        <label>Warranty ends<input name="warranty_ends_on" type="date" defaultValue={u.warranty_ends_on || ''} /></label>
      </div>
      <label>Symptoms<input name="symptoms" defaultValue={u.symptoms || ''} /></label>
      <label>Repair notes (customer sees this)<input name="test_result" defaultValue={u.test_result || ''} /></label>
      <button className="btn small">Save unit {u.unit_no}</button>
    </form>
  )
}

function Photos({ code, onError }) {
  const [urls, setUrls] = useState(null)
  const load = useCallback(async () => {
    const { data: files } = await sb.storage.from('order-photos').list(code)
    const paths = (files || []).filter(f => f.name !== '.emptyFolderPlaceholder').map(f => `${code}/${f.name}`)
    if (!paths.length) return setUrls([])
    const { data } = await sb.storage.from('order-photos').createSignedUrls(paths, 3600)
    setUrls((data || []).filter(u => u.signedUrl).map(u => u.signedUrl))
  }, [code])
  useEffect(() => { load() }, [load])
  const upload = async e => {
    for (const file of e.target.files) {
      const r = await sb.storage.from('order-photos').upload(`${code}/${Date.now()}-${file.name.replace(/[^\w.-]/g, '_')}`, file)
      if (r.error) return onError(r.error)
    }
    load()
  }
  return (
    <>
      <h3>Photos</h3>
      <div className="photos">
        {urls && urls.length === 0 && <span className="sub">No photos yet.</span>}
        {(urls || []).map(u => <a key={u} href={u} target="_blank" rel="noopener noreferrer"><img src={u} alt="Check-in photo" /></a>)}
      </div>
      <p className="noprint"><input type="file" accept="image/*" multiple onChange={upload} /></p>
    </>
  )
}

function Customer({ o }) {
  const wins = [...(o.appointment_windows || [])].sort((a, b) => a.starts_at.localeCompare(b.starts_at))
  const photos = o.order_photos || []
  const choice = { pickup: 'Customer chose: PICK IT UP', leave: 'Customer chose: LEAVE IT WITH CALIALT for parts' }[o.beyond_repair_choice]
  if (!wins.length && !photos.length && !choice) return null
  return (
    <div className="card" style={{ padding: 12 }}>
      <h3 style={{ marginTop: 0 }}>Customer bookings and choices</h3>
      {choice && <p><strong>{choice}</strong></p>}
      {wins.map(w => <p key={w.id}>{w.kind === 'dropoff' ? 'Drop-off' : 'Pickup'} booked for <strong>{fmt(w.starts_at)}</strong> ({w.minutes} minutes)</p>)}
      {photos.length > 0 && <><p className="sub">Photo the customer took when they dropped it off:</p>
        <div className="photos">{photos.map(p => <a key={p.id} href={p.data} target="_blank" rel="noopener noreferrer"><img src={p.data} alt="Customer drop-off photo" /></a>)}</div></>}
    </div>
  )
}

function Chat({ o, msgs, change, busy }) {
  return (
    <>
      {msgs.length === 0 && <p className="sub">No messages.</p>}
      {msgs.map(m => (
        <div className={`bubble ${m.sender}`} key={m.id}>
          <span className="sub">{m.sender === 'shop' ? 'You' : 'Customer'} &middot; {fmt(m.created_at)}</span><br />{m.body}
        </div>
      ))}
      <form className="inline" style={{ marginTop: 8 }} onSubmit={e => {
        e.preventDefault(); const form = e.target, f = new FormData(form)
        change(async () => { const r = await sb.from('messages').insert({ order_id: o.id, sender: 'shop', body: val(f, 't') }); form.reset(); return r })
      }}>
        <input name="t" maxLength={2000} placeholder="Reply to the customer" required />
        <button className="btn" disabled={busy}>Send</button>
      </form>
    </>
  )
}

// The big "what do I do now" box: one button for the usual next move.
function NextStep({ o, patch, busy }) {
  const [ask, setAsk] = useState(null) // which confirmation is open
  const confirmBtn = (key, question, yes, to) => ask === key ? (
    <>
      <p><strong>Are you sure?</strong> {question}</p>
      <button className="btn" disabled={busy} onClick={() => { setAsk(null); patch({ status: to }) }}>{yes}</button>{' '}
      <button className="btn ghost" onClick={() => setAsk(null)}>Cancel</button>
    </>
  ) : null
  const go = (label, to) => <button className="btn" disabled={busy} onClick={() => patch({ status: to })}>{label}</button>
  const ask_ = (label, key, ghost) => <button className={`btn${ghost ? ' ghost' : ''}`} onClick={() => setAsk(key)}>{label}</button>
  const beyond = ask === 'beyond'
    ? confirmBtn('beyond', 'This tells the customer it could not be repaired and shows them the pick-up / leave-it choice. There is no charge.', 'Yes, beyond repair', 'beyond_repair')
    : ask_('Beyond repair', 'beyond', true)
  let title = '', body = null
  const st = o.status
  if (st === 'requested') { title = 'Waiting for the customer to drop it off'; body = <>{go('Mark dropped off', 'dropped_off')}<p className="sub">Scanning the tag does this for you.</p></> }
  else if (st === 'dropped_off') { title = 'It arrived'; body = go('Check it in', 'checked_in') }
  else if (st === 'checked_in') { title = 'Checked in'; body = <>{go('Start diagnosing', 'diagnosing')} {beyond}</> }
  else if (st === 'diagnosing') {
    title = 'Diagnosing: send the quote'
    body = (
      <>
        <form className="inline" onSubmit={e => { e.preventDefault(); const f = new FormData(e.target); patch({ status: 'quote_sent', quote_amount: num(val(f, 'amount')), quote_estimate: val(f, 'est') || null }) }}>
          <label>Quote amount ($)<input name="amount" type="number" step="0.01" min="0" required defaultValue={o.quote_amount ?? ''} /></label>
          <label>Estimated time<input name="est" maxLength={200} placeholder="e.g. about a week" defaultValue={o.quote_estimate || ''} /></label>
          <button className="btn" disabled={busy}>Send quote to customer</button>
        </form>
        <p style={{ marginTop: 10 }}>{beyond}</p>
      </>
    )
  }
  else if (st === 'quote_sent') { title = 'Waiting for the customer to approve the quote'; body = <p className="sub">They see the price and estimated time on their repair page.</p> }
  else if (st === 'approved') { title = 'Approved by the customer'; body = go('Start repair', 'in_repair') }
  else if (st === 'in_repair' || st === 'bench_tested') {
    title = 'In repair'
    body = ask === 'finish'
      ? confirmBtn('finish', `This marks ${o.order_code} as finished. The customer sees it and can book a pickup time.`, 'Yes, repair finished', 'ready_for_pickup')
      : <>{ask_('Repair finished', 'finish')} {beyond}</>
  }
  else if (st === 'ready_for_pickup') {
    title = 'Ready for pickup'
    body = ask === 'picked' ? confirmBtn('picked', 'This closes the repair and starts the warranty from today.', 'Yes, picked up', 'picked_up') : ask_('Mark picked up', 'picked')
  }
  else if (st === 'beyond_repair') {
    title = o.beyond_repair_choice === 'pickup' ? 'Customer chose to pick it up' : 'Waiting for the customer to choose'
    body = o.beyond_repair_choice === 'pickup'
      ? (ask === 'picked' ? confirmBtn('picked', 'This closes the repair.', 'Yes, picked up', 'picked_up') : ask_('Mark picked up', 'picked'))
      : <p className="sub">They see two buttons: pick it up, or leave it with Calialt.</p>
  }
  else if (st === 'declined') {
    title = o.beyond_repair_choice === 'pickup' ? 'Customer declined the quote and will pick it up' : 'Quote declined: waiting for the customer to ask for pickup'
    body = o.beyond_repair_choice === 'pickup'
      ? (ask === 'picked' ? confirmBtn('picked', 'This closes the repair.', 'Yes, picked up', 'picked_up') : ask_('Mark picked up', 'picked'))
      : <p className="sub">They see a button to ask for pickup. No fee for opening or assessing it. After the unclaimed period the system sends the unclaimed notice by itself.</p>
  }
  else if (st === 'unclaimed') {
    const fmt = t => t ? new Date(t).toLocaleDateString() : null
    title = o.unclaimed_final_notice_at ? 'Unclaimed: final notice sent' : 'Unclaimed: notice sent'
    body = (
      <>
        <p className="sub">Unclaimed notice sent {fmt(o.unclaimed_notice_at) || 'earlier'}{o.unclaimed_final_notice_at ? `. Final notice sent ${fmt(o.unclaimed_final_notice_at)}.` : '.'} Storage fee on record: ${o.storage_fee_charged ?? 0}. Absorbing is your decision. Nothing happens by itself.</p>
        {ask === 'picked' ? confirmBtn('picked', 'This closes the repair.', 'Yes, picked up', 'picked_up') : ask_('Mark picked up', 'picked')}{' '}
        {ask === 'absorb' ? confirmBtn('absorb', 'This marks the unit as absorbed by Calialt (kept, sold or salvaged for parts). It cannot be undone from here.', 'Yes, absorb it', 'left_for_parts') : ask_('Absorb it', 'absorb')}
      </>
    )
  }
  else if (st === 'left_for_parts') { title = 'Left with Calialt for parts'; body = <p className="sub">Nothing more to do.</p> }
  else if (st === 'picked_up') { title = 'Picked up'; body = <p className="sub">Done. The warranty runs from the pickup day.</p> }
  else { title = label(st); body = <p className="sub">Use More options below to change this order.</p> }
  return (
    <div className="nextstep">
      <h3>{title}</h3>
      {body}
    </div>
  )
}
