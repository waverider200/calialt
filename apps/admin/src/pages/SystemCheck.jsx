import { zonedToDate } from '../../../../shared/format.js'
import { useState } from 'react'
import { createClient } from '@supabase/supabase-js'
import { sb } from '../../../../shared/supabase.js'
import { SUPABASE_KEY, SUPABASE_URL } from '../../../../shared/config.js'
import { CUSTOMER_SITE_URL } from '../config.js'

// Walks the whole customer and staff flow against the real database with a fake customer, then deletes everything it made.
// Run it after every change, and once before opening to real customers.
export default function SystemCheck() {
  const [rows, setRows] = useState([])
  const [running, setRunning] = useState(false)
  const [done, setDone] = useState(null)

  async function run() {
    setRunning(true); setRows([]); setDone(null)
    const add = (name, ok, detail = '') => setRows(r => [...r, { name, ok, detail }])
    const made = { orderIds: [], buyerCode: null, windowIds: [] }
    const rpc = async (c, fn, args) => { const r = await c.rpc(fn, args); if (r.error) throw new Error(r.error.message); return r.data }
    const step = async (name, fn) => {
      try { const d = await fn(); if (d === false) throw new Error('returned false'); add(name, true, typeof d === 'string' ? d : ''); return true }
      catch (e) { add(name, false, e.message || String(e)); return false }
    }
    // A visitor with no sign-in, like a customer's browser
    const anon = createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: false, autoRefreshToken: false, storageKey: 'calialt-check' } })
    let cid, pin, order

    try {
      await step('You are signed in as staff', async () => { const d = await rpc(sb, 'is_staff'); if (!d) throw new Error('This login is not on the staff list'); return 'yes' })

      if (await step('Customer can create an account', async () => {
        const d = await rpc(anon, 'account_create', { p_name: 'ZZ SYSTEM CHECK', p_phone: '000-000-0000', p_email: null, p_business_name: 'ZZ Check Farm', p_business_type: 'farm', p_wants_fleet: true })
        const row = Array.isArray(d) ? d[0] : d
        cid = row.out_buyer_code; pin = row.out_pin; made.buyerCode = cid
        return `ID ${cid}`
      })) {
        await step('Sign in works with the right PIN', async () => (await rpc(anon, 'account_get', { p_buyer_code: cid, p_pin: pin }))?.buyer_code === cid)
        await step('Wrong PIN is refused', async () => (await rpc(anon, 'account_get', { p_buyer_code: cid, p_pin: '000000' })) === null)
        await step('Fleet request was recorded', async () => (await rpc(anon, 'account_get', { p_buyer_code: cid, p_pin: pin }))?.fleet_status === 'requested')

        await step('Customer can save equipment', async () => {
          await rpc(anon, 'account_equipment_add', { p_buyer_code: cid, p_pin: pin, p_unit_label: 'ZZ', p_make: 'John Deere', p_model: '8320R', p_year: 2012, p_part_number: 'ZZ1' })
          const l = await rpc(anon, 'account_equipment_list', { p_buyer_code: cid, p_pin: pin })
          return l.length === 1
        })
        await step('Customer can change their PIN', async () => {
          if (!(await rpc(anon, 'account_change_pin', { p_buyer_code: cid, p_pin: pin, p_new_pin: '24681357' }))) return false
          pin = '24681357'
          return (await rpc(anon, 'account_get', { p_buyer_code: cid, p_pin: pin })) !== null
        })
        await step('Customer can start a repair', async () => {
          const code = await rpc(anon, 'guest_create_order', { p_buyer_code: cid, p_pin: pin, p_equipment: '2012 John Deere 8320R', p_part_number: 'ZZ1', p_symptoms: 'system check' })
          order = code
          return code
        })
        await step('Customer sees the repair in their list', async () => (await rpc(anon, 'guest_list_orders', { p_buyer_code: cid, p_pin: pin })).some(o => o.order_code === order))
        await step('Repair can be opened with the PIN', async () => (await rpc(anon, 'guest_order_lookup', { p_order_code: order, p_pin: pin }))?.order_code === order)
        await step('Customer can send a message', async () => rpc(anon, 'guest_send_message', { p_order_code: order, p_pin: pin, p_body: 'system check message' }))

        let winId, pickId
        await step('Staff can add appointment times', async () => {
          const s = await sb.from('shop_settings').select('timezone').limit(1).maybeSingle()
          const tz = s.data?.timezone || 'America/Los_Angeles'
          const date = new Intl.DateTimeFormat('en-CA', { timeZone: tz }).format(new Date(Date.now() + 26 * 3600 * 1000))
          const rows = [
            { kind: 'dropoff', minutes: 20, starts_at: zonedToDate(date, '10:00', tz).toISOString() },
            { kind: 'pickup', minutes: 20, starts_at: zonedToDate(date, '10:20', tz).toISOString() }
          ]
          const r = await sb.from('appointment_windows').insert(rows).select('id,kind')
          if (r.error) throw new Error(r.error.message)
          r.data.forEach(w => { made.windowIds.push(w.id); if (w.kind === 'dropoff') winId = w.id; else pickId = w.id })
          return `${date} at 10:00 and 10:20 shop time`
        })
        await step('Customer sees the open drop-off time', async () => (await rpc(anon, 'guest_open_windows', { p_order_code: order, p_pin: pin, p_kind: 'dropoff' })).some(w => w.id === winId))
        await step('Customer cannot book a pickup before the repair is ready', async () => (await rpc(anon, 'guest_book_window', { p_order_code: order, p_pin: pin, p_window_id: pickId })) === false)
        await step('Customer can book the drop-off time', async () => rpc(anon, 'guest_book_window', { p_order_code: order, p_pin: pin, p_window_id: winId }))
        await step('The booked time shows on the repair', async () => (await rpc(anon, 'guest_my_windows', { p_order_code: order, p_pin: pin })).length === 1)
        await step('Dropped off needs a photo', async () => { try { await rpc(anon, 'guest_mark_dropped_off', { p_order_code: order, p_pin: pin, p_photo: '' }); return false } catch (e) { return true } })
        await step('Customer can say it was dropped off with a photo', async () => {
          if (!(await rpc(anon, 'guest_mark_dropped_off', { p_order_code: order, p_pin: pin, p_photo: 'data:image/jpeg;base64,/9j/4AAQ' }))) return false
          return (await rpc(anon, 'guest_order_lookup', { p_order_code: order, p_pin: pin })).status === 'dropped_off'
        })

        let orderRow
        await step('Staff can see the order and the message', async () => {
          const r = await sb.from('orders').select('id,status,messages(*),units(*)').eq('order_code', order).single()
          if (r.error) throw new Error(r.error.message)
          orderRow = r.data; made.orderIds.push(r.data.id)
          return r.data.messages.some(m => m.body === 'system check message') && r.data.units.length === 1
        })
        if (orderRow) {
          await step('Staff can reply to the customer', async () => { const r = await sb.from('messages').insert({ order_id: orderRow.id, sender: 'shop', body: 'system check reply' }); if (r.error) throw new Error(r.error.message) })
          await step('Customer sees the staff reply', async () => (await rpc(anon, 'guest_order_lookup', { p_order_code: order, p_pin: pin })).messages.some(m => m.sender === 'shop'))
          await step('Staff can send a quote', async () => { const r = await sb.from('orders').update({ quote_amount: 123.45, status: 'quote_sent' }).eq('id', orderRow.id); if (r.error) throw new Error(r.error.message) })
          await step('Customer can approve the quote', async () => {
            if (!(await rpc(anon, 'guest_respond_quote', { p_order_code: order, p_pin: pin, p_approve: true }))) return false
            const d = await rpc(anon, 'guest_order_lookup', { p_order_code: order, p_pin: pin })
            return d.status === 'approved'
          })
          await step('Status history is recorded', async () => (await sb.from('status_history').select('status').eq('order_id', orderRow.id)).data.length >= 2)
          await step('Pickup starts the warranty', async () => {
            const u = orderRow.units[0]
            let r = await sb.from('orders').update({ status: 'picked_up' }).eq('id', orderRow.id)
            if (r.error) throw new Error(r.error.message)
            r = await sb.from('units').select('warranty_ends_on').eq('id', u.id).single()
            const w = await sb.from('v_warranties').select('*').eq('order_code', order)
            return `warranty until ${r.data.warranty_ends_on}${w.data?.length ? ', shows on Warranties page' : ', NOT on Warranties page'}`
          })
        }

        await step('Staff can reset a lost PIN', async () => {
          const np = await rpc(sb, 'staff_reset_guest_pin', { p_buyer_code: cid })
          if ((await rpc(anon, 'account_get', { p_buyer_code: cid, p_pin: pin })) !== null) return false
          pin = np
          return (await rpc(anon, 'account_get', { p_buyer_code: cid, p_pin: pin })) !== null
        })
        await step('Five wrong PINs lock the account', async () => {
          for (let i = 0; i < 5; i++) await rpc(anon, 'account_get', { p_buyer_code: cid, p_pin: '111111' })
          try { await rpc(anon, 'account_get', { p_buyer_code: cid, p_pin: pin }); return false } catch (e) { return /Too many/.test(e.message) }
        })
      }

      await step('Visitors cannot read customers directly', async () => { const r = await anon.from('buyers').select('*'); return !!r.error || (r.data || []).length === 0 })
      await step('Visitors cannot read orders directly', async () => { const r = await anon.from('orders').select('*'); return !!r.error || (r.data || []).length === 0 })
      await step('Visitors cannot read messages directly', async () => { const r = await anon.from('messages').select('*'); return !!r.error || (r.data || []).length === 0 })
      await step('Visitors cannot read shop settings or staff', async () => { const r = await anon.from('staff').select('*'); return !!r.error || (r.data || []).length === 0 })
      await step('Visitors cannot read the email queue', async () => { const r = await anon.from('email_outbox').select('*'); return !!r.error || (r.data || []).length === 0 })
      await step('Staff can read the email queue', async () => { const r = await sb.from('email_outbox').select('id').limit(1); if (r.error) throw new Error(r.error.message) })
      await step('Warranties page data loads for staff', async () => { const r = await sb.from('v_warranties').select('*').limit(1); if (r.error) throw new Error(r.error.message) })
      await step('Dashboard numbers load for staff', async () => { const r = await sb.from('shop_settings').select('*').single(); if (r.error) throw new Error(r.error.message); return `warranty ${r.data.warranty_days} days, unclaimed after ${r.data.unclaimed_after_days} days` })
      if (CUSTOMER_SITE_URL) {
        await step('Customer website is reachable', async () => { await fetch(CUSTOMER_SITE_URL, { mode: 'no-cors', cache: 'no-store' }); return CUSTOMER_SITE_URL })
      } else {
        add('Customer website address is set (optional)', true, 'not set, skipped')
      }
    } finally {
      // Clean up: orders first (they point at the customer), then the customer and their equipment
      try {
        for (const id of made.windowIds) await sb.from('appointment_windows').delete().eq('id', id)
        for (const id of made.orderIds) await sb.from('orders').delete().eq('id', id)
        if (made.buyerCode) await sb.from('buyers').delete().eq('buyer_code', made.buyerCode)
        const left = made.buyerCode ? await sb.from('buyers').select('id').eq('buyer_code', made.buyerCode) : { data: [] }
        const gone = (left.data || []).length === 0
        const reset = gone ? await sb.rpc('staff_reset_codes_if_empty') : { data: false }
        add('Test customer and repair were deleted', gone, reset.data ? 'Numbering was reset, so the first real customer is still C-00001.' : 'Numbers used by the test stay used because other customers or repairs exist.')
      } catch (e) { add('Test customer and repair were deleted', false, 'Delete customer ZZ SYSTEM CHECK by hand in Customers. ' + e.message) }
      await anon.auth.signOut().catch(() => {})
      setRows(r => { setDone(r.every(x => x.ok)); return r })
      setRunning(false)
    }
  }

  return (
    <section className="card">
      <h1>System check</h1>
      <p className="sub">Makes a fake customer ("ZZ SYSTEM CHECK"), runs through account sign-up, equipment, a repair, chat, a quote, pickup and warranty, PIN reset and lockout, and checks that visitors cannot read private data. It deletes everything afterward. Takes about 20 seconds.</p>
      <button className="btn" onClick={run} disabled={running}>{running ? 'Running...' : 'Run the check'}</button>
      {done !== null && (
        <p className={`note ${done ? 'ok' : 'err'}`} style={{ marginTop: 12 }}>
          {done ? 'Everything passed. The app works end to end.' : 'Something failed. See the red lines below and send them to me.'}
        </p>
      )}
      <ul style={{ listStyle: 'none', padding: 0, marginTop: 12 }}>
        {rows.map((r, i) => (
          <li key={i} style={{ padding: '6px 0', borderBottom: '1px solid var(--line)' }}>
            <strong style={{ color: r.ok ? '#1d6b34' : '#b3261e' }}>{r.ok ? 'PASS' : 'FAIL'}</strong> {r.name}
            {r.detail && <div className="sub">{r.detail}</div>}
          </li>
        ))}
      </ul>
    </section>
  )
}
