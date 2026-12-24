import { Link } from 'react-router-dom'
import { NO_BENCH, NO_CHARGE, SERVICES, SITE } from '../content.js'
import Icon from '../components/Icon.jsx'

export default function Services() {
  document.title = 'Services | ' + SITE.name
  return (
    <section className="card prose">
      <h1>What we repair</h1>
      <p>Alternator repair for the equipment your farm depends on. Take the alternator off your machine, book a drop-off appointment, and we do the rest.</p>
      <div className="cards">
        {SERVICES.map(s => (
          <div className="card" key={s.title}>
            <div className="ic"><Icon name={s.icon} /></div>
            <h3>{s.title}</h3>
            <p>{s.text}</p>
          </div>
        ))}
      </div>
      <h3>Good to know</h3>
      <p>{NO_BENCH}</p>
      <p>{NO_CHARGE.lead}</p>
      <p><Link className="btn" to="/signup">Start a repair</Link> <Link to="/terms">Warranty and pickup terms</Link></p>
    </section>
  )
}
