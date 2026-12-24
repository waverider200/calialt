import { useCallback, useEffect, useState } from 'react'
import { sb } from '../../../../shared/supabase.js'
import { fmt, zonedToDate } from '../../../../shared/format.js'
import { Note, Submit, useAction } from '../../../../shared/ui.jsx'

// Set the times customers can book: drop-off windows (trailer out) and pickup windows.
export default function Windows({ go }) {
  const [rows, setRows] = useState(null)
  const act = useAction()
  const [tz, setTz] = useState('America/Los_Angeles')
  useEffect(() => { sb.from('shop_settings').select('timezone').limit(1).maybeSingle().then(r => { if (r.data?.timezone) setTz(r.data.timezone) }) }, [])
  const load = useCallback(async () => {
    const since = new Date(Date.now() - 24 * 3600 * 1000).toISOString()
    const { data, error } = await sb.from('appointment_windows').select('*,orders(order_code)').gte('starts_at', since).order('starts_at')
    if (error) act.fail(error)
    setRows(data || [])
  }, []) // eslint-disable-line
  useEffect(() => { load() }, [load])

  const add = e => {
    e.preventDefault()
    const form = e.target, f = new FormData(form)
    const minutes = Number(f.get('minutes')) || 20
    const whole = f.get('whole') === 'on'
    const start = zonedToDate(f.get('date'), whole ? '10:00' : f.get('time'), tz)
    // A whole day fills 10:00 to 5:00 back to back; otherwise the count is up to you.
    const count = whole ? Math.floor((7 * 60) / minutes) : Math.min(Number(f.get('count')) || 1, 24)
    if (!whole && !f.get('time')) return act.setMsg({ kind: 'err', text: 'Pick a start time, or tick Fill the whole day.' })
    if (isNaN(start)) return act.setMsg({ kind: 'err', text: whole ? 'Pick a date.' : 'Pick a date and time.' })
    act.run(async () => {
      const list = Array.from({ length: count }, (_, i) => ({ kind: f.get('kind'), minutes, starts_at: new Date(start.getTime() + i * minutes * 60000).toISOString() }))
      const { error } = await sb.from('appointment_windows').insert(list)
      if (error) throw error
      act.ok(`Added ${count} window${count > 1 ? 's' : ''}.`)
      await load()
    })
  }
  const remove = id => act.run(async () => { const { error } = await sb.from('appointment_windows').delete().eq('id', id); if (error) throw error; await load() })
  const free = id => act.run(async () => { const { error } = await sb.from('appointment_windows').update({ order_id: null, booked_at: null }).eq('id', id); if (error) throw error; await load() })

  return (
    <section className="card">
      <h1>Appointments</h1>
      <p className="sub">Add the times when you will have the trailer out (drop-off) or are ready for pickups. Customers pick from these and cannot book anything else. Appointments can only be between 10:00 AM and 5:00 PM. Times are in this computer's time zone.</p>
      <form className="inline" onSubmit={add}>
        <label>Type<select name="kind"><option value="dropoff">Drop-off</option><option value="pickup">Pickup</option></select></label>
        <label>Date<input name="date" type="date" required /></label>
        <label>Start time<input name="time" type="time" min="10:00" max="16:40" /></label>
        <label>Minutes each<input name="minutes" type="number" min="5" max="240" defaultValue="20" /></label>
        <label>How many in a row<input name="count" type="number" min="1" max="24" defaultValue="1" /></label>
        <label className="check"><input type="checkbox" name="whole" /> Fill the whole day, 10 to 5</label>
        <Submit busy={act.busy}>Add</Submit>
      </form>
      <Note msg={act.msg} />
      <h3>Upcoming</h3>
      {rows && rows.length === 0 && <p className="sub">No windows yet. Customers cannot book until you add some.</p>}
      <div className="tablewrap"><table><thead><tr><th>When</th><th>Type</th><th>Minutes</th><th>Booked by</th><th></th></tr></thead><tbody>
        {(rows || []).map(w => (
          <tr key={w.id}>
            <td>{fmt(w.starts_at)}</td><td>{w.kind === 'dropoff' ? 'Drop-off' : 'Pickup'}</td><td>{w.minutes}</td>
            <td>{w.orders ? <button className="linklike" onClick={() => go('orders', w.orders.order_code)}>{w.orders.order_code}</button> : <span className="sub">open</span>}</td>
            <td>{w.order_id && <button className="btn small ghost" onClick={() => free(w.id)}>Unbook</button>} <button className="btn small ghost" onClick={() => remove(w.id)}>Remove</button></td>
          </tr>
        ))}
      </tbody></table></div>
    </section>
  )
}
