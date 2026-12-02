import { Link } from 'react-router-dom'
import { useAuth } from '../../lib/auth.jsx'

export default function AppHeader() {
  const { enabled, session, profile, isAdmin, signOut } = useAuth()
  if (!enabled || !session || profile?.status !== 'approved') return null
  return (
    <div className="app-header">
      <span>👤 {profile.name}{isAdmin && <b className="badge">마스터</b>}</span>
      {isAdmin && <Link to="/admin" className="chip">관리자</Link>}
      <button type="button" className="chip" onClick={signOut}>로그아웃</button>
    </div>
  )
}
