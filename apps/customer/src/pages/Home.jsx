import { Link, useNavigate } from 'react-router-dom'
import { BEFORE, FAQ, HERO, INFO_URL, HOW, NO_BENCH, NO_CHARGE, SERVICES, SITE } from '../content.js'
import { sb } from '../../../../shared/supabase.js'
import { useAccount } from '../account.jsx'
import { Note, useAction } from '../../../../shared/ui.jsx'
import { val } from '../../../../shared/format.js'
import Icon from '../components/Icon.jsx'

export default function Home() {
  document.title = SITE.name + ': farm equipment alternator repair'
  const navigate = useNavigate()
  const { save, signedIn } = useAccount()
  const act = useAction()
  const lookup = e => {
    e.preventDefault()
    const f = new FormData(e.target)
    act.run(async () => {
      const cid = val(f, 'cid').toUpperCase(), pin = val(f, 'pin')
      const { data, error } = await sb.rpc('account_get', { p_buyer_code: cid, p_pin: pin })
      if (error) throw error
      if (!data) return act.setMsg({ kind: 'err', text: 'That customer ID and PIN do not match.' })
      save(cid, pin, false)
      navigate('/account')
    })
  }
  return (
    <>
      <section className="hero">
        <div className="wrap hero-grid">
          <div>
            <div className="eyebrow">{HERO.eyebrow}</div>
            <h1>{HERO.title} <em>{HERO.titleAccent}</em></h1>
            <p>{HERO.text}</p>
            <div className="cta">
              <Link className="btn" to="/account?tab=new">Start a repair</Link>
              <a className="btn ghost" href="#how">See how it works</a>
            </div>
          </div>
          {signedIn ? (
            <div className="lookup">
              <h2>Welcome back</h2>
              <p>See your repairs, message us or start a new one.</p>
              <Link className="btn" to="/account">Go to my account</Link>
            </div>
          ) : (
            <form className="lookup" onSubmit={lookup}>
              <h2>Check your repair</h2>
              <p>Sign in with your customer ID and PIN.</p>
              <label>Customer ID<input name="cid" placeholder="C-00001" autoComplete="off" autoCapitalize="characters" required /></label>
              <label>PIN<input name="pin" type="password" inputMode="numeric" autoComplete="off" required /></label>
              <button className="btn">Sign in</button>
              <Note msg={act.msg} />
              <small>New here? <Link to="/signup">Create an account</Link>.</small>
            </form>
          )}
        </div>
      </section>

      <div className="band">
        <section className="block" id="repair">
          <h2>What we repair</h2>
          <p className="lead">Alternator repair for the equipment your farm depends on. Give us the part number and what it is doing, and we tell you if it can be repaired.</p>
          <div className="cards">
            {SERVICES.map(s => (
              <div className="card" key={s.title}>
                <div className="ic"><Icon name={s.icon} /></div>
                <h3>{s.title}</h3>
                <p>{s.text}</p>
              </div>
            ))}
          </div>
        </section>
      </div>

      <div className="band alt" id="how">
        <section className="block">
          <h2>How it works</h2>
          <p className="lead">{HOW.lead}</p>
          <p className="note warn"><strong>Drop-off is by appointment only</strong>, as an anti-theft measure. You book a 25-minute window and put the tagged alternator in the drop trailer. We may not meet you. {NO_BENCH}</p>
          <div className="steps">
            {HOW.steps.map((s, i) => (
              <div className="step" key={s.title}>
                <b>{String(i + 1).padStart(2, '0')}</b>
                <h3>{s.title}</h3>
                <p>{s.text}</p>
              </div>
            ))}
          </div>
        </section>
      </div>

      <div className="band alt tight">
        <section className="nocharge">
          <div className="eyebrow dark">{NO_CHARGE.eyebrow}</div>
          <h2>{NO_CHARGE.title}</h2>
          <p className="lead">{NO_CHARGE.lead}</p>
          <div className="two">
            {NO_CHARGE.options.map(o => <div key={o.title}><h3>{o.title}</h3><p>{o.text}</p></div>)}
          </div>
        </section>
      </div>

      <div className="band">
        <section className="block">
          <h2>{BEFORE.title}</h2>
          <p className="lead">{BEFORE.lead}</p>
          <div className="send">
            {BEFORE.items.map(i => <div className="card" key={i.title}><h3>{i.title}</h3><p>{i.text}</p></div>)}
          </div>
        </section>
      </div>

      <div className="band alt">
        <section className="block">
          <h2>One ID for every repair</h2>
          <p className="lead">Create an account in a minute, or ask us to set one up when you drop off. You get a customer ID and a PIN. There is no password to remember.</p>
          <div className="choice">
            <div className="card dark">
              <h3>What you can do</h3>
              <ul>
                <li>See live status on every repair</li>
                <li>Message us about a repair</li>
                <li>Save your machines so you do not retype them</li>
                <li>Start a repair before you bring the alternator in</li>
              </ul>
              <Link className="btn" to="/signup">Create an account</Link>{' '}
              <Link className="btn ghost" to="/signin">Sign in</Link>
            </div>
          </div>
        </section>
      </div>

      <div className="band">
        <section className="block faq" id="faq">
          <h2>Questions</h2>
          {FAQ.map(f => (
            <details key={f.q}><summary>{f.q}</summary><p>{f.a} <a href={`${INFO_URL}#${f.more}`}>More</a></p></details>
          ))}
        </section>
      </div>

      <div className="final">
        <div className="wrap row">
          <h2>Machine down? Start the repair now.</h2>
          <Link className="btn" to="/account?tab=new">Start a repair</Link>
        </div>
      </div>
    </>
  )
}
