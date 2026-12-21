import { useState } from 'react'
import { sb } from '../../../../shared/supabase.js'
import { val } from '../../../../shared/format.js'
import EquipmentPicker from '../../../../shared/EquipmentPicker.jsx'
import { emptyEquipment, equipmentLabel } from '../../../../shared/equipment.js'
import { Note, RepairTag, Submit, useAction } from '../../../../shared/ui.jsx'
import { CUSTOMER_SITE_URL } from '../config.js'

export default function NewOrder() {
  const [tag, setTag] = useState(null)
  const [eq, setEq] = useState(emptyEquipment)
  const act = useAction()

  const submit = e => {
    e.preventDefault()
    const form = e.target, f = new FormData(form)
    act.run(async () => {
      let cid = val(f, 'cid').toUpperCase(), pin = null, buyerId
      if (cid) {
        const { data } = await sb.from('buyers').select('id').eq('buyer_code', cid).maybeSingle()
        if (!data) return act.setMsg({ kind: 'err', text: 'No customer with that ID.' })
        buyerId = data.id
      } else {
        const r = await sb.rpc('staff_create_walkin', { p_name: val(f, 'name') || null, p_phone: val(f, 'phone') || null, p_email: val(f, 'email') || null })
        if (r.error) throw r.error
        const row = Array.isArray(r.data) ? r.data[0] : r.data
        cid = row.out_buyer_code; pin = row.out_pin
        buyerId = (await sb.from('buyers').select('id').eq('buyer_code', cid).single()).data.id
      }
      const { data: o, error } = await sb.from('orders').insert({ buyer_id: buyerId, status: 'dropped_off' }).select('id,order_code').single()
      if (error) throw error
      const u = await sb.from('units').insert({ order_id: o.id, unit_no: 1, equipment: equipmentLabel(eq) || 'Not given', part_number: val(f, 'part') || null, symptoms: val(f, 'symptoms') || null })
      if (u.error) throw u.error
      act.ok(`Created ${o.order_code} for ${cid}.${pin ? ` New PIN: ${pin} (shown once, it is also on the tag).` : ''}`)
      setTag({ code: o.order_code, pin, cid })
      form.reset()
      setEq(emptyEquipment)
    })
  }

  return (
    <>
      <section className="card" style={{ maxWidth: 720 }}>
        <h1>New order</h1>
        <p className="sub">Existing customer: enter their customer ID. New walk-in: leave it empty and fill in whatever they give you. Contact details can be blank.</p>
        <form onSubmit={submit}>
          <label>Existing customer ID<input name="cid" placeholder="C-00001" /></label>
          <div className="inline">
            <label>Name<input name="name" /></label>
            <label>Phone<input name="phone" type="tel" /></label>
            <label>Email<input name="email" type="email" /></label>
          </div>
          <div className="inline">
            <EquipmentPicker value={eq} onChange={setEq} />
            <label>Part number<input name="part" /></label>
          </div>
          <label>Symptoms<textarea name="symptoms" /></label>
          <Submit busy={act.busy}>Create order</Submit>
        </form>
        <Note msg={act.msg} />
      </section>
      {tag && <RepairTag code={tag.code} pin={tag.pin} cid={tag.cid} url={CUSTOMER_SITE_URL ? `${CUSTOMER_SITE_URL}/status/${tag.code}` : tag.code} />}
    </>
  )
}
