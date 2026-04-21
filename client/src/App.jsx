import { useState, useMemo, useEffect } from 'react'

import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'

import PaymentForm from './components/PaymentForm'

import PaymentStatus from './components/PaymentStatus'

import AdminLogin from './pages/AdminLogin'

import AdminDashboard from './pages/AdminDashboard'

import SiteCodes from './pages/SiteCodes'

import Sessions from './pages/Sessions'

import Settlements from './pages/Settlements'

import SiteDashboard from './pages/SiteDashboard'

import WalletHub from './pages/WalletHub'

import { LanguageProvider } from './components/AdminLayout'

import { translations } from './translations'

import './App.css'

import './admin.css'



function PaymentPage() {

  const [sessionData, setSessionData] = useState(null)

  const [language, setLanguage] = useState('ko')

  const logoUrl = useMemo(() => `/logo_BLACK.jpg?v=${Date.now()}`, [])



  useEffect(() => {

    document.title = 'XTraders 결제 세션 생성';

  }, []);



  const handleSessionCreated = (data) => {

    setSessionData(data)

  }



  const handleReset = () => {

    setSessionData(null)

  }



  const toggleLanguage = () => {

    setLanguage(prev => prev === 'ko' ? 'en' : 'ko')

  }



  const t = translations[language]



  return (

    <div className="app">

      <header className="app-header">

        <div className="header-content">

          <img src={logoUrl} alt="Logo" className="header-logo" />

          <div>

            <p>{t.header.subtitle}</p>

          </div>

        </div>

      </header>



      <main className="app-main">

        {!sessionData ? (

          <PaymentForm onSessionCreated={handleSessionCreated} language={language} translations={translations} />

        ) : (

          <PaymentStatus sessionData={sessionData} onReset={handleReset} language={language} translations={translations} />

        )}

      </main>



      <footer className="app-footer">

        <button className="language-toggle" onClick={toggleLanguage}>

          {t.language.button}

        </button>

        <p>{t.footer.powered}</p>

      </footer>

    </div>

  )

}



function ProtectedRoute({ children }) {

  const token = localStorage.getItem('adminToken')

  return token ? children : <Navigate to="/admin/login" />

}



function App() {

  return (

    <BrowserRouter>

      <LanguageProvider>

        <Routes>

          <Route path="/" element={<PaymentPage />} />

          <Route path="/admin" element={<Navigate to="/admin/login" />} />

          <Route path="/admin/login" element={<AdminLogin />} />

          <Route path="/admin/dashboard" element={

            <ProtectedRoute>

              <AdminDashboard />

            </ProtectedRoute>

          } />

          <Route path="/admin/site-codes" element={

            <ProtectedRoute>

              <SiteCodes />

            </ProtectedRoute>

          } />

          <Route path="/admin/sessions" element={

            <ProtectedRoute>

              <Sessions />

            </ProtectedRoute>

          } />

          <Route path="/admin/settlements" element={

            <ProtectedRoute>

              <Settlements />

            </ProtectedRoute>

          } />

          <Route path="/site/dashboard" element={

            <ProtectedRoute>

              <SiteDashboard />

            </ProtectedRoute>

          } />

          <Route path="/admin/wallethub" element={

            <ProtectedRoute>

              <WalletHub />

            </ProtectedRoute>

          } />

        </Routes>

      </LanguageProvider>

    </BrowserRouter>

  )

}



export default App

