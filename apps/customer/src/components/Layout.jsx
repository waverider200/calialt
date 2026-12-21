import { NavLink, Link } from 'react-router-dom'
import { SITE } from '../content.js'
import { useAuth } from '../auth.jsx'

export default function Layout({ children }) {
  const { session } = useAuth()
  const link = (to, text) => <NavLink to={to} end={to === '/'} className={({ isActive }) => (isActive ? 'active' : '')}>{text}</NavLink>
  return (
    <>
      <header className="top">
        <div className="wrap bar">
          <Link className="brand" to="/">CALIALT</Link>
          <nav aria-label="Main">
            {link('/', 'Home')}
            {link('/repair', 'Start a repair')}
            {link('/status', 'Check status')}
            {session ? link('/account', 'My account') : link('/signin', 'Sign in')}
          </nav>
        </div>
      </header>
      <main className="wrap">{children}</main>
      <footer>
        <div className="wrap row">
          <div>
            <strong style={{ color: '#F4F2EC' }}>{SITE.name}</strong>
            <br />
            {[SITE.phone, SITE.email].filter(Boolean).join(' · ')}
          </div>
          <div>
            {SITE.address}
            {SITE.address && SITE.hours && <br />}
            {SITE.hours}
          </div>
        </div>
      </footer>
    </>
  )
}
