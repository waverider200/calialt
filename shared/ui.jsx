import { useEffect, useState } from 'react'
import QRCode from 'qrcode'
import { friendly } from './format.js'

// Runs an async action, locks the button while it runs, and keeps a message to show.
export function useAction() {
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState(null)
  const run = async fn => {
    setBusy(true)
    setMsg(null)
    try {
      await fn()
    } catch (e) {
      console.error(e)
      setMsg({ kind: 'err', text: friendly(e) })
    } finally {
      setBusy(false)
    }
  }
  const fail = e => setMsg({ kind: 'err', text: friendly(e) })
  const ok = text => setMsg({ kind: 'ok', text })
  return { busy, msg, setMsg, run, fail, ok }
}

export function Note({ msg }) {
  if (!msg) return null
  return (
    <p className={`note ${msg.kind || 'err'}`} role="alert">
      {msg.text}
    </p>
  )
}

export function Pill({ children }) {
  return <span className="pill">{children}</span>
}

export function Submit({ busy, children, className = 'btn' }) {
  return (
    <button className={className} disabled={busy}>
      {busy ? 'Working...' : children}
    </button>
  )
}

export function CopyButton({ text }) {
  const [done, setDone] = useState(false)
  return (
    <button
      type="button"
      className="btn small ghost noprint"
      onClick={() => navigator.clipboard?.writeText(text).then(() => setDone(true))}
    >
      {done ? 'Copied' : 'Copy'}
    </button>
  )
}

// cols: [{ key, title, render?(value, row) }]
export function DataTable({ rows, cols, onRow }) {
  if (!rows || !rows.length) return <p className="sub">Nothing yet.</p>
  return (
    <div className="tablewrap">
      <table>
        <thead>
          <tr>
            {cols.map(c => (
              <th key={c.title}>{c.title}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={r.id ?? r.unit_id ?? r.order_code ?? r.buyer_code ?? i} className={onRow ? 'click' : undefined} onClick={onRow ? () => onRow(r) : undefined}>
              {cols.map(c => (
                <td key={c.title}>{c.render ? c.render(r[c.key], r) : r[c.key]}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

// Printable repair tag. `url` is what the QR code opens.
export function RepairTag({ shopName = 'CALIALT', code, pin, cid, url }) {
  const [qr, setQr] = useState('')
  useEffect(() => {
    QRCode.toDataURL(url || code, { width: 220, margin: 1 }).then(setQr).catch(() => setQr(''))
  }, [url, code])
  return (
    <>
      <div className="tag">
        <strong>{shopName} repair tag</strong>
        <div className="mono" style={{ fontSize: 26, margin: '6px 0' }}>{code}</div>
        {cid && <div>Customer ID: <span className="mono">{cid}</span></div>}
        {pin && <div>PIN: <span className="mono">{pin}</span></div>}
        {qr && <img src={qr} width="110" height="110" alt="QR code for this order" style={{ display: 'block', marginTop: 8 }} />}
        <div className="tagwarn"><strong>Must be attached to the alternator.</strong> Units delivered without this tag cannot be processed.</div>
      </div>
      <p className="noprint">
        <button type="button" className="btn ghost" onClick={() => window.print()}>Print tag</button>
      </p>
    </>
  )
}
