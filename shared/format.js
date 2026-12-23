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
