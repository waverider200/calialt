import { useCallback, useEffect, useState } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { sb } from '../../../../shared/supabase.js'
import { fmt, val } from '../../../../shared/format.js'
import EquipmentPicker from '../../../../shared/EquipmentPicker.jsx'
import { OTHER, emptyEquipment, equipmentLabel, fromSaved } from '../../../../shared/equipment.js'
import { CopyButton, Note, Pill, RepairTag, Submit, useAction } from '../../../../shared/ui.jsx'
import { useAccount } from '../account.jsx'
import { ACTION_STATUSES, BUSINESS_TYPES, NEXT, SITE, STATUS, TAG_WARNING, tagUrl } from '../content.js'

const eqName = x => [x.unit_label, x.make, x.model, x.year].filter(Boolean).join(' ')
const TABS = [['repairs', 'My repairs'], ['new', 'Start a repair'], ['equipment', 'My equipment'], ['profile', 'My details']]

export default function Account() {
  document.title = 'My account | Calialt'
  const { creds, signedIn, signOut, call } = useAccount()
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const tab = TABS.some(t => t[0] === params.get('tab')) ? params.get('tab') : 'repairs'
  const [profile, setProfile] = useState(undefined)
  const [orders, setOrders] = useState([])
  const [eq, setEq] = useState([])

  const load = useCallback(async () => {
    const [p, o, e] = await Promise.all([call('account_get'), call('guest_list_orders'), call('account_equipment_list')])
    setProfile(p); setOrders(o || []); setEq(e || [])
  }, [call])
  useEffect(() => { if (signedIn) load().catch(() => setProfile(null)) }, [signedIn, load])

  if (!signedIn) return <Navigate to="/signin" replace />
  if (profile === undefined) return <p className="sub">Loading...</p>
  if (!profile) {
    return (
      <section className="card narrow">
        <h1>Please sign in again</h1>
        <p className="note err">Your customer ID and PIN no longer match (the PIN may have been reset).</p>
        <button className="btn" onClick={() => { signOut(); navigate('/signin') }}>Sign in</button>
      </section>
    )
  }
  const fleet = profile.fleet_status === 'requested' ? 'Account terms requested, awaiting approval' : profile.fleet_status === 'approved' ? 'Account terms approved' : ''
  const go = t => setParams(t === 'repairs' ? {} : { tab: t })

  return (
    <>
      <section className="card">
        <div className="row">
          <div>
            <h1>{profile.name || 'My account'}</h1>
            <p className="sub">Your customer ID: <strong className="mono">{profile.buyer_code}</strong>{profile.business_name && ` · ${profile.business_name}`}{fleet && ` · ${fleet}`}</p>
            <p className="sub">Keep your ID and PIN handy. You need both to sign in.</p>
          </div>
          <button className="btn ghost" onClick={() => { signOut(); navigate('/') }}>Sign out</button>
        </div>
        <div className="tabs" role="tablist">
          {TABS.map(([k, label]) => (
            <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? 'on' : ''} onClick={() => go(k)}>{label}</button>
          ))}
        </div>
      </section>

      {tab === 'repairs' && (
        <>
          {orders.length === 0 ? (
            <section className="card">
              <h2>Welcome</h2>
              <p>You have no repairs yet. To get an alternator repaired:</p>
              <ol>
                <li>Press <strong>Start a repair</strong> and tell us about your machine.</li>
                <li>Print the tag and attach it to the alternator.</li>
                <li>Pick a drop-off time and put it in the trailer.</li>
              </ol>
              <button className="btn" onClick={() => go('new')}>Start a repair</button>
            </section>
          ) : (
            <>
              {(() => {
                const n = orders.filter(o => ACTION_STATUSES.includes(o.status)).length
                return n > 0
                  ? <p className="note warn"><strong>{n === 1 ? '1 repair needs' : `${n} repairs need`} something from you.</strong> They are marked below.</p>
                  : <p className="sub">Nothing needs you right now. Open a repair to see its progress or message us.</p>
              })()}
              {orders.map(o => {
                const act = ACTION_STATUSES.includes(o.status)
                return (
                  <button key={o.order_code} className={`rcard${act ? ' action' : ''}`} onClick={() => navigate(`/order/${encodeURIComponent(o.order_code)}`)}>
                    <span className="top"><strong>{o.equipment || 'Alternator'}</strong><Pill>{STATUS[o.status] || o.status}</Pill></span>
                    <span className="sub"><span className="mono">{o.order_code}</span> · started {fmt(o.created_at)}</span>
                    <p className="next">{act && <strong>Your turn: </strong>}{NEXT[o.status] || ''}</p>
                    <span className="go">{act ? 'Open and do it \u2192' : 'Open \u2192'}</span>
                  </button>
                )
              })}
              <p><button className="btn ghost" onClick={() => go('new')}>Start another repair</button></p>
            </>
          )}
        </>
      )}
      {tab === 'new' && <NewRepair eq={eq} creds={creds} onDone={load} />}
      {tab === 'equipment' && <Equipment eq={eq} call={call} reload={load} />}
      {tab === 'profile' && <Details profile={profile} call={call} reload={load} />}
    </>
  )
}

function NewRepair({ eq, creds, onDone }) {
  const { call } = useAccount()
  const [form, setForm] = useState({ eq: emptyEquipment, part: '', symptoms: '' })
  const [done, setDone] = useState(null)
  const act = useAction()
  const pick = e => {
    const x = eq[e.target.value]
    if (x) setForm(f => ({ ...f, eq: fromSaved(x), part: x.part_number || '' }))
  }
  const submit = e => {
    e.preventDefault()
    act.run(async () => {
      const code = await call('guest_create_order', { p_equipment: equipmentLabel(form.eq) || 'Not given', p_part_number: form.part, p_symptoms: form.symptoms })
      if (!code) return act.setMsg({ kind: 'err', text: 'Your sign-in no longer matches. Please sign in again.' })
      setDone(code)
      onDone()
    })
  }
  if (done) {
    return (
      <section className="card narrow">
        <h1>Request received</h1>
        <p>Your order ID:</p>
        <div><span className="big">{done}</span><CopyButton text={done} /></div>
        <h3>Next steps</h3>
        <ol>
          <li>Remove the alternator from your machine. Print the tag below and attach it to the alternator.</li>
          <li>Open this repair and pick a 20-minute drop-off time. Drop-off is by appointment only, as an anti-theft measure.</li>
          <li>During your window{SITE.address && `, at ${SITE.address}`}, put the alternator with its tag attached in the drop trailer. We may not meet you. Then press \"I dropped it off\" on the repair and take a photo.</li>
          <li>We open it, find the problem and send you a quote here. Nothing is repaired until you approve.</li>
        </ol>
        <p className="note warn"><strong>{TAG_WARNING}</strong></p>
        <RepairTag shopName={SITE.name.toUpperCase()} code={done} cid={creds.cid} url={tagUrl(done)} />
        <p className="noprint">
          <Link className="btn" to={`/order/${encodeURIComponent(done)}`}>Open this repair</Link>{' '}
          <button className="btn ghost" onClick={() => { setDone(null); setForm({ eq: emptyEquipment, part: '', symptoms: '' }) }}>Request another repair</button>
        </p>
      </section>
    )
  }
  return (
    <section className="card narrow">
      <h2>Start a repair</h2>
      <form onSubmit={submit}>
        {eq.length > 0 && (
          <label>Saved equipment
            <select onChange={pick} defaultValue="">
              <option value="">Choose a saved machine (optional)</option>
              {eq.map((x, i) => <option key={x.id} value={i}>{eqName(x)}</option>)}
            </select>
          </label>
        )}
        <EquipmentPicker value={form.eq} onChange={q => setForm(f => ({ ...f, eq: q }))} />
        <label>Part number from the alternator label<input value={form.part} onChange={e => setForm(f => ({ ...f, part: e.target.value }))} maxLength={100} /></label>
        <label>What is it doing?<textarea value={form.symptoms} onChange={e => setForm(f => ({ ...f, symptoms: e.target.value }))} maxLength={1000} placeholder="Dead battery, dim lights, noise, warning light..." required /></label>
        <p className="sub">One request per alternator. You can send another after this one.</p>
        <Submit busy={act.busy}>Send repair request</Submit>
      </form>
      <Note msg={act.msg} />
    </section>
  )
}

function Equipment({ eq, call, reload }) {
  const [neq, setNeq] = useState(emptyEquipment)
  const act = useAction()
  const add = e => {
    e.preventDefault()
    const form = e.target, f = new FormData(form)
    act.run(async () => {
      await call('account_equipment_add', {
        p_unit_label: val(f, 'label') || null, p_make: (neq.brand === OTHER ? neq.brandOther : neq.brand) || null,
        p_model: (neq.model === OTHER ? neq.modelOther : neq.model) || null, p_year: neq.year ? Number(neq.year) : null, p_part_number: val(f, 'part') || null
      })
      form.reset(); setNeq(emptyEquipment); await reload()
    })
  }
  const del = id => act.run(async () => { await call('account_equipment_delete', { p_id: id }); await reload() })
  return (
    <section className="card">
      <h2>My equipment</h2>
      {eq.length === 0 && <p className="sub">Save your machines here so you do not retype them when you start a repair.</p>}
      {eq.map(x => (
        <div className="unit row" key={x.id}>
          <span>{eqName(x)} {x.part_number && <span className="mono">{x.part_number}</span>}</span>
          <button className="btn small ghost" type="button" onClick={() => del(x.id)}>Remove</button>
        </div>
      ))}
      <form style={{ marginTop: 12 }} onSubmit={add}>
        <label>Unit name or number (optional)<input name="label" maxLength={100} placeholder="e.g. Red tractor, Truck 3" /></label>
        <EquipmentPicker value={neq} onChange={setNeq} />
        <label>Alternator part number (optional)<input name="part" maxLength={100} /></label>
        <Submit busy={act.busy}>Add to my equipment</Submit>
      </form>
      <Note msg={act.msg} />
    </section>
  )
}

function Details({ profile, call, reload }) {
  const { save, creds } = useAccount()
  const [biz, setBiz] = useState(!!profile.business_name)
  const act = useAction()
  const pinAct = useAction()
  const submit = e => {
    e.preventDefault()
    const f = new FormData(e.target)
    act.run(async () => {
      const ok = await call('account_update', {
        p_name: val(f, 'name'), p_phone: val(f, 'phone') || null, p_email: val(f, 'email') || null,
        p_business_name: biz ? val(f, 'business') || null : null, p_business_type: biz ? val(f, 'btype') || null : null, p_wants_fleet: biz && f.get('fleet') === 'on'
      })
      if (!ok) return act.setMsg({ kind: 'err', text: 'Your sign-in no longer matches. Please sign in again.' })
      await call('account_set_email_alerts', { p_on: f.get('alerts') === 'on' })
      await reload(); act.ok('Saved.')
    })
  }
  const changePin = e => {
    e.preventDefault()
    const form = e.target, f = new FormData(form)
    pinAct.run(async () => {
      const np = val(f, 'newpin')
      if (!/^\d{4,8}$/.test(np)) return pinAct.setMsg({ kind: 'err', text: 'The new PIN must be 4 to 8 digits.' })
      const ok = await call('account_change_pin', { p_new_pin: np })
      if (!ok) return pinAct.setMsg({ kind: 'err', text: 'Could not change the PIN.' })
      const wasKept = !!localStorage.getItem('calialt_account')
      save(creds.cid, np, wasKept)
      form.reset(); pinAct.ok('PIN changed. Write the new one down.')
    })
  }
  return (
    <>
      <section className="card narrow">
        <h2>My details</h2>
        <form onSubmit={submit}>
          <label>Name<input name="name" defaultValue={profile.name || ''} required maxLength={200} /></label>
          <label>Phone<input name="phone" type="tel" defaultValue={profile.phone || ''} maxLength={30} /></label>
          <label>Email<input name="email" type="email" defaultValue={profile.email || ''} maxLength={200} /></label>
          <label className="check"><input type="checkbox" name="alerts" defaultChecked={profile.email_alerts !== false} /> Email me updates about my repairs (needs an email above)</label>
          <label className="check"><input type="checkbox" checked={biz} onChange={e => setBiz(e.target.checked)} /> This is for a farm or business</label>
          {biz && (
            <>
              <label>Farm or business name<input name="business" defaultValue={profile.business_name || ''} required maxLength={200} /></label>
              <label>Type
                <select name="btype" defaultValue={profile.business_type || 'farm'}>
                  {BUSINESS_TYPES.map(t => <option key={t} value={t}>{t[0].toUpperCase() + t.slice(1)}</option>)}
                </select>
              </label>
              {profile.fleet_status === 'none' && <label className="check"><input type="checkbox" name="fleet" /> We have several machines and want to ask about account terms</label>}
            </>
          )}
          <Submit busy={act.busy}>Save</Submit>
        </form>
        <Note msg={act.msg} />
      </section>
      <section className="card narrow">
        <h2>Change my PIN</h2>
        <form onSubmit={changePin}>
          <label>New PIN (4 to 8 digits)<input name="newpin" type="password" inputMode="numeric" autoComplete="new-password" required /></label>
          <Submit busy={pinAct.busy}>Change PIN</Submit>
        </form>
        <Note msg={pinAct.msg} />
      </section>
    </>
  )
}
