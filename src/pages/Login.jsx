import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../lib/auth.jsx'

export default function Login() {
  const { enabled, session, signIn, signUp } = useAuth()
  const navigate = useNavigate()
  const [mode, setMode] = useState('login') // login | signup
  const [name, setName] = useState('')
  const [pin, setPin] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!enabled || session) navigate('/', { replace: true })
  }, [enabled, session, navigate])

  const submit = async (e) => {
    e.preventDefault()
    if (busy) return
    setBusy(true)
    setError('')
    try {
      await (mode === 'login' ? signIn(name, pin) : signUp(name, pin))
      navigate('/', { replace: true })
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="home auth-page">
      <header className="home-head">
        <h1>{import.meta.env.VITE_APP_TITLE}</h1>
        <p>{mode === 'login' ? '이름과 비밀번호로 들어와요' : '가입 후 마스터가 승인하면 사용할 수 있어요'}</p>
      </header>
      <form className="map-card auth-card" onSubmit={submit}>
        <div className="tabs" role="tablist">
          <button type="button" role="tab" aria-selected={mode === 'login'} className={mode === 'login' ? 'is-on' : ''} onClick={() => { setMode('login'); setError('') }}>로그인</button>
          <button type="button" role="tab" aria-selected={mode === 'signup'} className={mode === 'signup' ? 'is-on' : ''} onClick={() => { setMode('signup'); setError('') }}>회원가입</button>
        </div>
        <label>이름<input value={name} onChange={(e) => setName(e.target.value)} maxLength={20} autoComplete="username" placeholder="예: 홍길동" /></label>
        <label>비밀번호 (숫자 4자리)
          <input value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 4))} type="password" inputMode="numeric" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} placeholder="••••" />
        </label>
        {error && <p className="form-error" role="alert">{error}</p>}
        <button type="submit" className="btn primary" disabled={busy}>{busy ? '잠시만요…' : mode === 'login' ? '로그인' : '가입하기'}</button>
      </form>
    </main>
  )
}
