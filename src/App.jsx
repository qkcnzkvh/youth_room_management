import { Route, Routes } from 'react-router-dom'
import AppHeader from './components/common/AppHeader.jsx'
import AuthGuard from './components/common/AuthGuard.jsx'
import Admin from './pages/Admin.jsx'
import Login from './pages/Login.jsx'
import Pending from './pages/Pending.jsx'
import Home from './pages/Home.jsx'
import Space from './pages/Space.jsx'

export default function App() {
  return (
    <>
      <AppHeader />
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/pending" element={<Pending />} />
        <Route path="/" element={<AuthGuard><Home /></AuthGuard>} />
        <Route path="/space/:slug" element={<AuthGuard><Space /></AuthGuard>} />
        <Route path="/space/:slug/:cell" element={<AuthGuard><Space /></AuthGuard>} />
        <Route path="/admin" element={<AuthGuard admin><Admin /></AuthGuard>} />
        <Route path="*" element={<AuthGuard><Space notFound /></AuthGuard>} />
      </Routes>
    </>
  )
}
