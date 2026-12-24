import { useEffect } from 'react'
import { Navigate, Route, Routes, useLocation, useParams } from 'react-router-dom'
import Layout from './components/Layout.jsx'
import Home from './pages/Home.jsx'
import { Signin, Signup } from './pages/Auth.jsx'
import Account from './pages/Account.jsx'
import Order from './pages/Order.jsx'
import Services from './pages/Services.jsx'
import Terms from './pages/Terms.jsx'
import NotFound from './pages/NotFound.jsx'

const Page = ({ children }) => <div className="wrap page">{children}</div>
// A repair tag's QR code opens /status/<order ID>: send the customer to that order (they sign in first if needed).
const ToOrder = () => <Navigate to={`/order/${encodeURIComponent(useParams().code)}`} replace />

export default function App() {
  const { pathname, hash } = useLocation()
  useEffect(() => {
    const el = hash && document.getElementById(hash.slice(1))
    if (el) el.scrollIntoView(); else window.scrollTo(0, 0)
  }, [pathname, hash])
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/signup" element={<Page><Signup /></Page>} />
        <Route path="/signin" element={<Page><Signin /></Page>} />
        <Route path="/account" element={<Page><Account /></Page>} />
        <Route path="/order/:code" element={<Page><Order /></Page>} />
        <Route path="/status/:code" element={<ToOrder />} />
        <Route path="/status" element={<Navigate to="/account" replace />} />
        <Route path="/repair" element={<Navigate to="/account?tab=new" replace />} />
        <Route path="/guest" element={<Navigate to="/signup" replace />} />
        <Route path="/services" element={<Page><Services /></Page>} />
        <Route path="/terms" element={<Page><Terms /></Page>} />
        <Route path="*" element={<Page><NotFound /></Page>} />
      </Routes>
    </Layout>
  )
}
