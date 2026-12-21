import { createContext, useContext, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { sb } from '../../../shared/supabase.js'

// Read before Supabase tidies the address bar: did the person arrive from a confirmation email?
const arrivedFromEmail = /(^|&)type=(signup|magiclink|invite|email_change)/.test(location.hash.slice(1))
export const linkError = new URLSearchParams(location.hash.slice(1)).get('error_description')

const Ctx = createContext(null)
export const useAuth = () => useContext(Ctx)

// Account details typed at sign-up are kept until the email is confirmed, then saved to the database.
export async function finishProfile() {
  let p
  try { p = JSON.parse(localStorage.getItem('calialt_pending') || 'null') } catch { p = null }
  if (!p) return
  const { error } = await sb.rpc('create_my_buyer', {
    p_name: p.name, p_phone: p.phone || null, p_kind: p.kind,
    p_business_name: p.business_name || null, p_business_type: p.business_type || null, p_wants_fleet: !!p.wants_fleet
  })
  if (!error) localStorage.removeItem('calialt_pending')
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [ready, setReady] = useState(false)
  const [recovering, setRecovering] = useState(false)
  const navigate = useNavigate()

  useEffect(() => {
    sb.auth.getSession().then(({ data }) => { setSession(data.session); setReady(true) })
    const { data } = sb.auth.onAuthStateChange((event, s) => {
      setSession(s)
      if (event === 'PASSWORD_RECOVERY') setRecovering(true)
      if (event === 'SIGNED_IN' && arrivedFromEmail) finishProfile().then(() => navigate('/account'))
    })
    return () => data.subscription.unsubscribe()
  }, [navigate])

  return <Ctx.Provider value={{ session, ready, recovering, setRecovering }}>{children}</Ctx.Provider>
}
