import { useEffect } from 'react'
import { Route, Routes, useLocation } from 'react-router-dom'
import Layout from './components/Layout.jsx'
import { useAuth } from './auth.jsx'
import Home from './pages/Home.jsx'
import Status from './pages/Status.jsx'
import Guest from './pages/Guest.jsx'
import Repair from './pages/Repair.jsx'
import { Signin, Forgot, Signup, NewPassword } from './pages/Auth.jsx'
import Account from './pages/Account.jsx'
import Order from './pages/Order.jsx'
import Terms from './pages/Terms.jsx'
import NotFound from './pages/NotFound.jsx'

const Page = ({ children }) => <div className="wrap page">{children}</div>

export default function App() {
  const { recovering } = useAuth()
  const { pathname, hash } = useLocation()
  useEffect(() => {
    // Jump to a section like /#faq, otherwise start at the top of the page
    const el = hash && document.getElementById(hash.slice(1))
    if (el) el.scrollIntoView(); else window.scrollTo(0, 0)
  }, [pathname, hash])
  return (
    <Layout>
      {recovering ? (
        <div className="wrap page"><NewPassword /></div>
      ) : (
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/status" element={<Page><Status /></Page>} />
          <Route path="/status/:code" element={<Page><Status /></Page>} />
          <Route path="/guest" element={<Page><Guest /></Page>} />
          <Route path="/repair" element={<Page><Repair /></Page>} />
          <Route path="/signin" element={<Page><Signin /></Page>} />
          <Route path="/forgot" element={<Page><Forgot /></Page>} />
          <Route path="/signup" element={<Page><Signup /></Page>} />
          <Route path="/account" element={<Page><Account /></Page>} />
          <Route path="/order/:code" element={<Page><Order /></Page>} />
          <Route path="/terms" element={<Page><Terms /></Page>} />
          <Route path="*" element={<Page><NotFound /></Page>} />
        </Routes>
      )}
    </Layout>
  )
}
