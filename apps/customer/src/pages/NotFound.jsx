import { Link } from 'react-router-dom'

export default function NotFound() {
  document.title = 'Page not found | Calialt'
  return (
    <section className="card narrow">
      <h1>Page not found</h1>
      <p>That page does not exist. Try one of these:</p>
      <p><Link className="btn" to="/">Home</Link> <Link className="btn ghost" to="/status">Check status</Link></p>
    </section>
  )
}
