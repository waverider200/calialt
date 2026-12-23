import { useCallback, useEffect, useState } from 'react'
import { sb } from '../../../shared/supabase.js'
import Login from './pages/Login.jsx'
import Dashboard from './pages/Dashboard.jsx'
import Orders from './pages/Orders.jsx'
import NewOrder from './pages/NewOrder.jsx'
import Customers from './pages/Customers.jsx'
import Warranties from './pages/Warranties.jsx'
import Windows from './pages/Windows.jsx'
import Settings from './pages/Settings.jsx'
import SystemCheck from './pages/SystemCheck.jsx'

// A repair tag's QR code opens <back office>/?order=CODE. Remember it through sign-in, then open that repair.
const scannedOrder = new URLSearchParams(location.search).get('order')

const TABS = [['dashboard', 'To do'], ['orders', 'Orders'], ['new', 'New order'], ['customers', 'Customers'], ['windows', 'Appointments']]
const MORE = [['warranties', 'Warranties'], ['settings', 'Settings'], ['check', 'System check']]

export default function App() {
  const [state, setState] = useState('loading') // loading | out | in
  const [problem, setProblem] = useState('')
  const [tab, setTab] = useState({ name: 'dashboard', arg: null })
  const [unread, setUnread] = useState(0)
  const [scanNote, setScanNote] = useState(null)

  const enter = useCallback(async () => {
    const { data: ok } = await sb.rpc('is_staff')
    if (!ok) {
      await sb.auth.signOut()
      setProblem('This account is not set up as staff.')
      return setState('out')
    }
    setProblem('')
    setState('in')
    if (scannedOrder) {
      const code = scannedOrder.toUpperCase()
      history.replaceState(null, '', location.pathname)
      // Scanning the tag means the unit has arrived: mark a new request as dropped off.
      const { data: o } = await sb.from('orders').select('id,status').eq('order_code', code).maybeSingle()
      if (!o) setScanNote({ kind: 'err', text: `No repair found for ${code}.` })
      else if (o.status === 'requested') {
        const { error } = await sb.from('orders').update({ status: 'dropped_off' }).eq('id', o.id)
        setScanNote(error
          ? { kind: 'err', text: `Could not mark ${code} as received: ${error.message}` }
          : { kind: 'ok', text: `${code} scanned and marked as dropped off.` })
      } else setScanNote({ kind: 'ok', text: `${code} scanned. Status is already "${o.status.replace(/_/g, ' ')}", so it was left as is.` })
      setTab({ name: 'orders', arg: o ? code : null })
    }
  }, [])

  useEffect(() => {
    sb.auth.getSession().then(({ data }) => (data.session ? enter() : setState('out')))
  }, [enter])

  const refreshUnread = useCallback(async () => {
    const { data } = await sb.from('v_unread_messages').select('unread')
    setUnread((data || []).reduce((a, r) => a + r.unread, 0))
  }, [])
  useEffect(() => {
    if (state !== 'in') return
    refreshUnread()
    const t = setInterval(refreshUnread, 30000)
    return () => clearInterval(t)
  }, [state, refreshUnread])

  const go = (name, arg = null) => setTab({ name, arg })

  if (state === 'loading') return null
  if (state === 'out') return <Login onDone={enter} problem={problem} />

  const Page = { dashboard: Dashboard, orders: Orders, new: NewOrder, customers: Customers, warranties: Warranties, windows: Windows, settings: Settings, check: SystemCheck }[tab.name]
  return (
    <>
      <header className="top">
        <div className="wrap bar">
          <div className="brand">CALIALT<small>BACK OFFICE</small></div>
          <nav>
            {TABS.map(([k, n]) => (
              <button key={k} className={k === tab.name ? 'on' : ''} onClick={() => go(k)}>
                {n}{k === 'orders' && unread > 0 && <span className="badge">{unread} new</span>}
              </button>
            ))}
            <details className="more">
              <summary className={MORE.some(m => m[0] === tab.name) ? 'on' : ''}>More</summary>
              <div className="menu">
                {MORE.map(([k, n]) => <button key={k} className={k === tab.name ? 'on' : ''} onClick={e => { e.target.closest('details').open = false; go(k) }}>{n}</button>)}
              </div>
            </details>
            <button onClick={async () => { await sb.auth.signOut(); setState('out') }}>Sign out</button>
          </nav>
        </div>
      </header>
      <main className="wrap">
        {scanNote && <p className={`note ${scanNote.kind}`} role="status">{scanNote.text} <button className="btn small ghost" onClick={() => setScanNote(null)}>Dismiss</button></p>}
        <Page key={tab.name + (tab.arg || '')} arg={tab.arg} go={go} refreshUnread={refreshUnread} />
      </main>
    </>
  )
}
