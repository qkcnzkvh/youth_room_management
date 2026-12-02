import { Navigate } from 'react-router-dom'
import { useAuth } from '../../lib/auth.jsx'

// 로그인 + 승인된 사용자만 통과. admin이면 관리자만 통과. Supabase 미설정(mock) 상태에서는 그대로 통과.
export default function AuthGuard({ admin = false, children }) {
  const { enabled, loading, session, profile, isAdmin } = useAuth()
  if (!enabled) return children
  if (loading) return <main className="home"><p className="hint" style={{ textAlign: 'center' }}>확인하는 중…</p></main>
  if (!session) return <Navigate to="/login" replace />
  if (profile?.status !== 'approved') return <Navigate to="/pending" replace />
  if (admin && !isAdmin) return <Navigate to="/" replace />
  return children
}
