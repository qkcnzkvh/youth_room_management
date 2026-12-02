import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useToast } from '../components/common/Toast.jsx'
import { useAuth } from '../lib/auth.jsx'
import { useItems } from '../lib/ItemsContext.jsx'
import { supabase } from '../lib/supabase.js'

const STATUS_LABEL = { pending: '승인 대기', approved: '승인됨', blocked: '차단됨' }
const ORDER = { pending: 0, approved: 1, blocked: 2 }

export default function Admin() {
  const { session } = useAuth()
  const { spaces, reload } = useItems()
  const toast = useToast()
  const [users, setUsers] = useState(null)
  const [busyId, setBusyId] = useState(null)
  const [names, setNames] = useState({})

  const loadUsers = useCallback(async () => {
    const { data, error } = await supabase.from('profiles').select('*').order('created_at')
    if (error) return toast('사용자 목록을 불러오지 못했어요.', 'error')
    setUsers(data.sort((a, b) => ORDER[a.status] - ORDER[b.status]))
  }, [toast])
  useEffect(() => { loadUsers() }, [loadUsers])

  const update = async (user, patch, msg) => {
    if (busyId) return
    setBusyId(user.id)
    const { error } = await supabase.from('profiles').update(patch).eq('id', user.id)
    setBusyId(null)
    if (error) return toast('변경하지 못했어요.', 'error')
    toast(msg)
    loadUsers()
  }

  const rename = async (space) => {
    const name = (names[space.slug] ?? space.name).trim()
    if (!name) return toast('이름을 입력해 주세요.', 'error')
    if (name === space.name) return
    const { error } = await supabase.from('spaces').update({ name }).eq('id', space.id)
    if (error) return toast('이름을 바꾸지 못했어요.', 'error')
    toast(`"${name}"(으)로 바꿨어요`)
    reload()
  }

  return (
    <main className="home space-page">
      <Link to="/" className="chip">← 메인으로</Link>
      <header className="home-head space-head"><h1>관리자</h1></header>

      <h2 className="section-title">사용자</h2>
      {!users ? <p className="hint">불러오는 중…</p> : (
        <ul className="item-list">
          {users.map((u) => {
            const me = u.id === session.user.id
            return (
              <li key={u.id} className="item-card user-row">
                <div className="item-info">
                  <strong>{u.name}{me && ' (나)'}{u.role === 'admin' && <b className="badge">마스터</b>}</strong>
                  <small>{STATUS_LABEL[u.status]}</small>
                </div>
                {!me && (
                  <div className="user-actions">
                    {u.status !== 'approved' && <button type="button" className="btn primary" disabled={!!busyId} onClick={() => update(u, { status: 'approved' }, `${u.name} 승인`)}>승인</button>}
                    {u.status === 'approved' && <button type="button" className="btn danger" disabled={!!busyId} onClick={() => update(u, { status: 'blocked' }, `${u.name} 해제`)}>해제</button>}
                    {u.status === 'approved' && (
                      <button type="button" className="btn" disabled={!!busyId} onClick={() => update(u, { role: u.role === 'admin' ? 'user' : 'admin' }, u.role === 'admin' ? '관리자 해제' : '관리자 지정')}>
                        {u.role === 'admin' ? '관리자 해제' : '관리자 지정'}
                      </button>
                    )}
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      )}

      <h2 className="section-title">공간 이름</h2>
      <ul className="item-list">
        {spaces.map((s) => (
          <li key={s.id} className="item-card">
            <input className="space-name-input" value={names[s.slug] ?? s.name} maxLength={30} onChange={(e) => setNames((n) => ({ ...n, [s.slug]: e.target.value }))} aria-label={`${s.name} 이름`} />
            <button type="button" className="btn" onClick={() => rename(s)} disabled={(names[s.slug] ?? s.name).trim() === s.name}>저장</button>
          </li>
        ))}
      </ul>
    </main>
  )
}
