import { Navigate } from 'react-router-dom'
import { useAuth } from '../lib/auth.jsx'

// 승인 대기 / 차단 안내
export default function Pending() {
  const { enabled, loading, session, profile, refreshProfile, signOut } = useAuth()
  if (!enabled) return <Navigate to="/" replace />
  if (loading) return <main className="home"><p className="hint" style={{ textAlign: 'center' }}>확인하는 중…</p></main>
  if (!session) return <Navigate to="/login" replace />
  if (profile?.status === 'approved') return <Navigate to="/" replace />

  const blocked = profile?.status === 'blocked'
  return (
    <main className="home auth-page">
      <section className="map-card placeholder-card">
        <h1>{blocked ? '사용이 중지되었어요' : '승인을 기다리고 있어요'}</h1>
        <p>{blocked ? '마스터에게 문의해 주세요.' : `${profile?.name ?? ''}님, 마스터가 승인하면 비품을 볼 수 있어요.`}</p>
        <div className="modal-actions" style={{ justifyContent: 'center', marginTop: 16 }}>
          <button type="button" className="btn primary" onClick={refreshProfile}>상태 다시 확인</button>
          <button type="button" className="btn" onClick={signOut}>로그아웃</button>
        </div>
      </section>
    </main>
  )
}
