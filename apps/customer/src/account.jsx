import { createContext, useCallback, useContext, useState } from 'react'
import { sb } from '../../../shared/supabase.js'

// The signed-in customer: customer ID + PIN. Kept for this tab only, or on this device if they tick "stay signed in".
const KEY = 'calialt_account'
const read = () => {
  for (const store of [sessionStorage, localStorage]) {
    try { const v = JSON.parse(store.getItem(KEY) || 'null'); if (v?.cid && v?.pin) return v } catch { /* ignore */ }
  }
  return null
}
const Ctx = createContext(null)
export const useAccount = () => useContext(Ctx)

export function AccountProvider({ children }) {
  const [creds, setCreds] = useState(read)

  const save = useCallback((cid, pin, keep) => {
    sessionStorage.removeItem(KEY); localStorage.removeItem(KEY)
    ;(keep ? localStorage : sessionStorage).setItem(KEY, JSON.stringify({ cid, pin }))
    setCreds({ cid, pin })
  }, [])
  const signOut = useCallback(() => {
    sessionStorage.removeItem(KEY); localStorage.removeItem(KEY)
    setCreds(null)
  }, [])
  // Calls a database function with the customer's ID and PIN added. A null/false answer means the ID/PIN no longer match.
  const call = useCallback(async (fn, args = {}) => {
    const { data, error } = await sb.rpc(fn, { p_buyer_code: creds.cid, p_pin: creds.pin, ...args })
    if (error) throw error
    return data
  }, [creds])

  return <Ctx.Provider value={{ creds, save, signOut, call, signedIn: !!creds }}>{children}</Ctx.Provider>
}
