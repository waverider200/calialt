import { Link, useNavigate } from 'react-router-dom'
import { BEFORE, FAQ, HERO, HOW, NO_CHARGE, SERVICES, SITE } from '../content.js'
import { val } from '../../../../shared/format.js'
import Icon from '../components/Icon.jsx'

export default function Home() {
  document.title = SITE.name + ': farm equipment alternator repair'
  const navigate = useNavigate()
  const lookup = e => {
    e.preventDefault()
    const f = new FormData(e.target)
    navigate(`/status/${encodeURIComponent(val(f, 'code'))}`, { state: { pin: val(f, 'pin') } })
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
              <Link className="btn" to="/repair">Start a repair</Link>
              <a className="btn ghost" href="#how">See how it works</a>
            </div>
          </div>
          <form className="lookup" onSubmit={lookup}>
            <h2>Already brought one in?</h2>
            <p>Check your repair with the order ID and PIN on your tag.</p>
            <label>Order ID<input name="code" placeholder="CA-26-0001" autoComplete="off" autoCapitalize="characters" required /></label>
            <label>PIN<input name="pin" inputMode="numeric" autoComplete="off" required /></label>
            <button className="btn">Check status</button>
            <small>No tag yet? <Link to="/guest">Get a customer ID</Link> or <Link to="/signin">sign in</Link>.</small>
          </form>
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
          <h2>Choose how you want to work with us</h2>
          <p className="lead">Both ways get you an order ID and live status.</p>
          <div className="choice">
            <div className="card dark">
              <h3>Just this repair</h3>
              <p>Get a customer ID and PIN with only a phone number or email. No password, no account.</p>
              <Link className="btn" to="/guest">Get a customer ID</Link>
            </div>
            <div className="card">
              <h3>Create an account</h3>
              <ul>
                <li>See every repair in one place</li>
                <li>Save your equipment so you do not retype it</li>
                <li>Farms can request account terms</li>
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
            <details key={f.q}><summary>{f.q}</summary><p>{f.a}</p></details>
          ))}
        </section>
      </div>

      <div className="final">
        <div className="wrap row">
          <h2>Machine down? Start the repair now.</h2>
          <Link className="btn" to="/repair">Start a repair</Link>
        </div>
      </div>
    </>
  )
}
