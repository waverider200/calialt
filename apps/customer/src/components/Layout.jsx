import { NavLink, Link } from 'react-router-dom'
import { SITE } from '../content.js'
import { useAccount } from '../account.jsx'

export default function Layout({ children }) {
  const { signedIn } = useAccount()
  const link = (to, text) => <NavLink to={to} end={to === '/'} className={({ isActive }) => (isActive ? 'active' : '')}>{text}</NavLink>
  return (
    <>
      <header className="top">
        <div className="wrap bar">
          <Link className="brand" to="/">CALIALT</Link>
          <nav aria-label="Main">
            {link('/', 'Home')}
            <Link to="/#faq">Questions</Link>
            {signedIn ? link('/account', 'My account') : link('/signin', 'Sign in')}
            {!signedIn && link('/signup', 'Create account')}
          </nav>
        </div>
      </header>
      <main>{children}</main>
      <footer>
        <div className="wrap row">
          <div>
            <strong style={{ color: '#F4F2EC' }}>{SITE.name}</strong>
            <br />
            {[SITE.phone, SITE.email].filter(Boolean).join(' · ')}
          </div>
          <div>
            <Link to="/services">Services</Link> · <Link to="/terms">Warranty and pickup terms</Link>
            <br />
            {SITE.address}
            {SITE.address && SITE.hours && <br />}
            {SITE.hours}
          </div>
        </div>
      </footer>
    </>
  )
}
