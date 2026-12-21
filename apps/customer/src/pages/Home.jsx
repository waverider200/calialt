import { Link } from 'react-router-dom'
import { HERO, SERVICES, STEPS, SITE } from '../content.js'

export default function Home() {
  document.title = SITE.name + ': alternator and charging-system repair'
  return (
    <>
      <section className="hero">
        <div className="eyebrow">{HERO.eyebrow}</div>
        <h1>{HERO.title}</h1>
        <p>{HERO.text}{SITE.area && ` ${SITE.area}.`}</p>
        <Link className="btn" to="/repair">Start a repair</Link>{' '}
        <Link className="btn ghost" to="/status">Check a repair</Link>
      </section>

      <h2>What we repair</h2>
      <div className="cards">
        {SERVICES.map(s => (
          <div className="card" key={s.title}><h3>{s.title}</h3><p>{s.text}</p></div>
        ))}
      </div>

      <h2>How it works</h2>
      <div className="cards">
        {STEPS.map((s, i) => (
          <div className="step" key={s.title}>
            <b>{String(i + 1).padStart(2, '0')}</b>
            <h3>{s.title}</h3>
            <p>
              {s.text}
              {i === 1 && SITE.address && ` Bring it to ${SITE.address}.`}
              {i === 1 && SITE.hours && ` Hours: ${SITE.hours}.`}
            </p>
          </div>
        ))}
      </div>

      {(SITE.warranty || SITE.unclaimed) && (
        <section className="card">
          {SITE.warranty && <p><strong>Warranty:</strong> {SITE.warranty}.</p>}
          {SITE.unclaimed && <p className="sub">{SITE.unclaimed}</p>}
        </section>
      )}

      <section className="card">
        <h2>New or returning?</h2>
        <p>You can request a repair with just a phone number or email, or create an account to save your equipment and see all your repairs.</p>
        <Link className="btn" to="/guest">Get a customer ID</Link>{' '}
        <Link className="btn ghost" to="/signup">Create an account</Link>{' '}
        <Link className="btn ghost" to="/signin">Sign in</Link>
      </section>
    </>
  )
}
