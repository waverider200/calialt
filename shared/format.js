const NAMES = { bench_tested: 'repaired' } // the shop has no bench tester
export const label = s => NAMES[s] ?? String(s ?? '').replace(/_/g, ' ')
export const fmt = d => (d ? new Date(d).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }) : '')
export const money = n => (n == null ? '' : '$' + Number(n).toFixed(2))
export const yes = v => (v ? 'Yes' : '')
export const num = v => (v === '' || v == null ? null : Number(v))
export const val = (f, k) => String(f.get(k) || '').trim()
export const byTime = (key = 'created_at') => (a, b) => String(a[key]).localeCompare(String(b[key]))

export function friendly(err) {
  const m = (err && err.message) || String(err)
  if (/Failed to fetch|NetworkError|Load failed/i.test(m)) return 'Could not reach the server. Check your connection and try again.'
  if (/Invalid login credentials/i.test(m)) return 'That email and password do not match.'
  if (/Email not confirmed/i.test(m)) return 'Please confirm your email first. Check your inbox for the link.'
  if (/already registered/i.test(m)) return 'That email already has an account. Try signing in.'
  return m
}

// Turns a date ('2027-02-01') and time ('10:00') typed as shop time into the real moment, whatever time zone this browser is in.
export function zonedToDate(date, time, tz) {
  const [y, m, d] = String(date).split('-').map(Number)
  const [hh, mm] = String(time).split(':').map(Number)
  if ([y, m, d, hh, mm].some(n => Number.isNaN(n))) return new Date(NaN)
  const want = Date.UTC(y, m - 1, d, hh, mm)
  let t = want
  for (let i = 0; i < 3; i++) {
    const parts = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' })
      .formatToParts(new Date(t)).filter(p => p.type !== 'literal').map(p => [p.type, Number(p.value)]))
    t += want - Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute)
  }
  return new Date(t)
}
