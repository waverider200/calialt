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

export default function App() {
  const { recovering } = useAuth()
  const { pathname } = useLocation()
  useEffect(() => { window.scrollTo(0, 0) }, [pathname])
  return (
    <Layout>
      {recovering ? (
        <NewPassword />
      ) : (
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/status" element={<Status />} />
          <Route path="/status/:code" element={<Status />} />
          <Route path="/guest" element={<Guest />} />
          <Route path="/repair" element={<Repair />} />
          <Route path="/signin" element={<Signin />} />
          <Route path="/forgot" element={<Forgot />} />
          <Route path="/signup" element={<Signup />} />
          <Route path="/account" element={<Account />} />
          <Route path="/order/:code" element={<Order />} />
          <Route path="*" element={<Home />} />
        </Routes>
      )}
    </Layout>
  )
}
