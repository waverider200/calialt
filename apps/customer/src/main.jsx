import React from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import '../../../shared/base.css'
import './styles.css'
import { AccountProvider } from './account.jsx'
import App from './App.jsx'

createRoot(document.getElementById('root')).render(
  <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, '')}>
    <AccountProvider>
      <App />
    </AccountProvider>
  </BrowserRouter>
)
