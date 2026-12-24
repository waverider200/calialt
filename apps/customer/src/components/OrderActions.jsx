import { useCallback, useEffect, useState } from 'react'
import { Note, useAction } from '../../../../shared/ui.jsx'
import { sb } from '../../../../shared/supabase.js'
import { fmt } from '../../../../shared/format.js'
import { POLICY } from '../content.js'

// Shrinks a phone photo to about 1000 pixels wide so it uploads quickly.
function shrink(file) {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => {
      const k = Math.min(1, 1000 / Math.max(img.width, img.height))
      const c = document.createElement('canvas')
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k)
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height)
      resolve(c.toDataURL('image/jpeg', 0.72))
    }
    img.onerror = () => reject(new Error('That file is not a photo we can read.'))
    img.src = URL.createObjectURL(file)
  })
}

function Times({ code, pin, kind, onBooked }) {
  const [mine, setMine] = useState(null)
  const [open, setOpen] = useState(null)
  const [changing, setChanging] = useState(false)
  const act = useAction()
  const load = useCallback(async () => {
    const [a, b] = await Promise.all([
      sb.rpc('guest_my_windows', { p_order_code: code, p_pin: pin }),
      sb.rpc('guest_open_windows', { p_order_code: code, p_pin: pin, p_kind: kind })
    ])
    setMine((a.data || []).find(w => w.kind === kind) || null)
    setOpen(b.data || [])
  }, [code, pin, kind])
  useEffect(() => { load() }, [load])
  const book = id => act.run(async () => {
    const { data, error } = await sb.rpc('guest_book_window', { p_order_code: code, p_pin: pin, p_window_id: id })
    if (error) throw error
    if (!data) return act.setMsg({ kind: 'err', text: 'That time was just taken. Pick another.' })
    setChanging(false); await load(); onBooked?.()
  })
  if (mine === null && open === null) return <p className="sub">Loading times...</p>
  const word = kind === 'dropoff' ? 'drop-off' : 'pickup'
  const days = {}
  ;(open || []).forEach(w => { const d = new Date(w.starts_at); const k = d.toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' }); (days[k] = days[k] || []).push(w) })
  const clock = iso => new Date(iso).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })
  return (
    <div>
      {mine && !changing && (
        <p className="booked"><strong>{fmt(mine.starts_at)}</strong> <span className="sub">({mine.minutes} minutes)</span> <button type="button" className="linklike" onClick={() => setChanging(true)}>Change</button></p>
      )}
      {(!mine || changing) && (
        open.length === 0
          ? <p className="sub">No {word} times are open from today through the next 4 days. Check back soon, or message us below.</p>
          : Object.entries(days).map(([day, list]) => (
              <div className="day" key={day}>
                <span className="dayname">{day}</span>
                <span className="times">{list.map(w => <button key={w.id} type="button" className="btn ghost small" disabled={act.busy} onClick={() => book(w.id)}>{clock(w.starts_at)}</button>)}</span>
              </div>
            ))
      )}
      <Note msg={act.msg} />
    </div>
  )
}

// The "what do I do now" panel at the top of a repair.
export default function OrderActions({ order: d, pin, reload }) {
  const code = d.order_code
  const act = useAction()
  const [photo, setPhoto] = useState(null)
  const [booked, setBooked] = useState(false)
  useEffect(() => {
    if (d.status !== 'requested') return
    sb.rpc('guest_my_windows', { p_order_code: d.order_code, p_pin: pin }).then(r => setBooked((r.data || []).some(w => w.kind === 'dropoff')))
  }, [d.status, d.order_code, pin, d.messages?.length])
  const pick = async e => {
    const f = e.target.files[0]
    if (!f) return
    act.run(async () => setPhoto(await shrink(f)))
  }
  const dropped = () => act.run(async () => {
    const { data, error } = await sb.rpc('guest_mark_dropped_off', { p_order_code: code, p_pin: pin, p_photo: photo })
    if (error) throw error
    if (!data) return act.setMsg({ kind: 'err', text: 'This repair is not waiting for drop-off.' })
    await reload()
  })
  const choose = c => act.run(async () => {
    const { data, error } = await sb.rpc('guest_beyond_repair_choice', { p_order_code: code, p_pin: pin, p_choice: c })
    if (error) throw error
    if (!data) return act.setMsg({ kind: 'err', text: 'Could not save your choice.' })
    await reload()
  })

  if (d.status === 'requested') {
    return (
      <section className="card todo">
        <h2>What to do now</h2>
        <ol className="stepper">
          <li>
            <strong>Print the tag and attach it</strong>
            <span className="sub">The tag is at the bottom of this page. Units without it cannot be processed.</span>
          </li>
          <li>
            <strong>Pick a drop-off time</strong>
            <span className="sub">By appointment only, as an anti-theft measure. Open from today through the next 4 days, between 10 AM and 5 PM.</span>
            <Times code={code} pin={pin} kind="dropoff" onBooked={() => { setBooked(true); reload() }} />
          </li>
          <li className={booked ? '' : 'off'}>
            <strong>Drop it off, then tell us</strong>
            {booked ? (
              <>
                <span className="sub">Put it in the trailer in your window, take a photo of it there, and press the button.</span>
                <label className="photo">Photo<input type="file" accept="image/*" capture="environment" onChange={pick} /></label>
                {photo && <img src={photo} alt="Your photo" style={{ maxWidth: 180, borderRadius: 4, marginBottom: 8 }} />}
                <button className="btn" type="button" disabled={!photo || act.busy} onClick={dropped}>I dropped it off</button>
              </>
            ) : <span className="sub">Available after you pick a time.</span>}
            <Note msg={act.msg} />
          </li>
        </ol>
      </section>
    )
  }
  if (d.status === 'beyond_repair') {
    return (
      <section className="card todo">
        <h2>Your alternator could not be repaired</h2>
        <p>There is no charge for opening it or assessing it. What would you like to do?</p>
        {!d.beyond_repair_choice && (
          <p>
            <button className="btn" type="button" disabled={act.busy} onClick={() => choose('pickup')}>I would like to pick up my alternator</button>{' '}
            <button className="btn ghost" type="button" disabled={act.busy} onClick={() => choose('leave')}>I would like to leave it with Calialt</button>
          </p>
        )}
        {d.beyond_repair_choice === 'pickup' && (
          <>
            <p className="note ok">You chose to pick it up. Now book a time.</p>
            <Times code={code} pin={pin} kind="pickup" onBooked={reload} />
          </>
        )}
        <Note msg={act.msg} />
      </section>
    )
  }
  if (d.status === 'declined') {
    return (
      <section className="card todo">
        <h2>Pick up your alternator</h2>
        <p>You declined the quote. Opening and assessing your alternator was free. Choose to pick it up and book a time.</p>
        {d.beyond_repair_choice !== 'pickup' ? (
          <p><button className="btn" type="button" disabled={act.busy} onClick={() => choose('pickup')}>I would like to pick up my alternator</button></p>
        ) : <Times code={code} pin={pin} kind="pickup" onBooked={reload} />}
        <Note msg={act.msg} />
      </section>
    )
  }
  if (d.status === 'unclaimed') {
    return (
      <section className="card todo">
        <h2>Your alternator is unclaimed</h2>
        <p>It was not picked up in time. A one-time storage fee applies. Book a pickup time now. If no action is taken, it will be absorbed by Calialt.</p>
        <Times code={code} pin={pin} kind="pickup" onBooked={reload} />
      </section>
    )
  }
  if (d.status === 'ready_for_pickup') {
    return (
      <section className="card todo">
        <h2>Book your pickup time</h2>
        <Times code={code} pin={pin} kind="pickup" onBooked={reload} />
      </section>
    )
  }
  if (d.status === 'left_for_parts') {
    return <section className="card todo"><h2>Left with Calialt</h2><p>You chose to leave it with us. We will use it for parts. Nothing more is needed from you.</p></section>
  }
  return null
}
