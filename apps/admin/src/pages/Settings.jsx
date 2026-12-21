import { useEffect, useState } from 'react'
import { sb } from '../../../../shared/supabase.js'
import { num } from '../../../../shared/format.js'
import { Note, Submit, useAction } from '../../../../shared/ui.jsx'
import { SETTINGS_FIELDS } from '../config.js'

export default function Settings() {
  const [s, setS] = useState(null)
  const act = useAction()
  useEffect(() => {
    sb.from('shop_settings').select('*').single().then(r => (r.error ? act.fail(r.error) : setS(r.data)))
  }, []) // eslint-disable-line

  if (!s) return <Note msg={act.msg} />
  const submit = e => {
    e.preventDefault()
    const f = new FormData(e.target)
    const patch = {}
    for (const fld of SETTINGS_FIELDS) {
      const v = String(f.get(fld.key) || '').trim()
      patch[fld.key] = fld.type === 'number' ? num(v) : v || null
    }
    patch.shop_name = patch.shop_name || 'Calialt'
    act.run(async () => {
      const { error } = await sb.from('shop_settings').update(patch).eq('id', true)
      if (error) throw error
      act.ok('Saved.')
    })
  }
  return (
    <section className="card" style={{ maxWidth: 560 }}>
      <h1>Settings</h1>
      <form onSubmit={submit}>
        {SETTINGS_FIELDS.map(f => (
          <label key={f.key}>{f.label}
            <input name={f.key} type={f.type} min={f.min} step={f.step} defaultValue={s[f.key] ?? ''} />
          </label>
        ))}
        <Submit busy={act.busy}>Save</Submit>
      </form>
      <Note msg={act.msg} />
    </section>
  )
}
