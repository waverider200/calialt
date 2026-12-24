// Sends the emails waiting in public.email_outbox through Resend.
// Secrets set in the Supabase dashboard (never in chat): RESEND_API_KEY and EMAIL_FROM.
// The schedule proves itself with a secret kept inside the database.
import { createClient } from 'jsr:@supabase/supabase-js@2'

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

Deno.serve(async (req) => {
  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
  const { data: secret } = await db.rpc('email_job_secret')
  const given = req.headers.get('x-send-secret')
  if (!secret || !given || given !== secret) return new Response('Not allowed', { status: 401 })

  const key = Deno.env.get('RESEND_API_KEY')
  const from = Deno.env.get('EMAIL_FROM')
  if (!key || !from) return new Response(JSON.stringify({ sent: 0, note: 'Email is not set up yet (needs RESEND_API_KEY and EMAIL_FROM).' }), { status: 200 })

  const { data: rows, error } = await db.from('email_outbox').select('*').is('sent_at', null).lt('attempts', 5).order('id').limit(20)
  if (error) return new Response(JSON.stringify({ error: error.message }), { status: 500 })

  let sent = 0, failed = 0
  for (const m of rows || []) {
    const html = '<div style="font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:1.5;color:#111">' +
      esc(m.body).replace(/\n/g, '<br>') + '</div>'
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json', 'Idempotency-Key': `calialt-outbox-${m.id}` },
      body: JSON.stringify({ from, to: [m.to_email], subject: m.subject, text: m.body, html })
    })
    if (r.ok) {
      sent++
      await db.from('email_outbox').update({ sent_at: new Date().toISOString(), attempts: (m.attempts || 0) + 1, last_error: null }).eq('id', m.id)
    } else {
      failed++
      const t = (await r.text()).slice(0, 300)
      await db.from('email_outbox').update({ attempts: (m.attempts || 0) + 1, last_error: `${r.status} ${t}` }).eq('id', m.id)
    }
  }
  return new Response(JSON.stringify({ sent, failed }), { headers: { 'Content-Type': 'application/json' } })
})
