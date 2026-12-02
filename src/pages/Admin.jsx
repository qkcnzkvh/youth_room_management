import { useCallback, useEffect, useState } from 'react'
import BackButton from '../components/common/BackButton.jsx'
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
  const [open, setOpen] = useState({ users: false, spaces: false })
  const toggle = (k) => setOpen((o) => ({ ...o, [k]: !o[k] }))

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

  const pending = (users ?? []).filter((u) => u.status === 'pending').length

  return (
    <main className="home space-page">
      <BackButton to="/" label="메인으로" />
      <header className="home-head space-head"><h1>관리자</h1></header>

      <button type="button" className="fold-head" aria-expanded={open.users} onClick={() => toggle('users')}>
        <span>사용자 관리{pending > 0 && <b className="badge pending">승인 대기 {pending}</b>}</span>
        <span className="fold-arrow">{open.users ? '▲' : '▼'}</span>
      </button>
      {open.users && (!users ? <p className="hint">불러오는 중…</p> : (
        <ul className="item-list">
          {users.map((u) => {
            const me = u.id === session.user.id
            return (
              <li key={u.id} className="user-row">
                <div className="user-name">
                  <strong>{u.name}{me && ' (나)'}</strong>
                  <small>{STATUS_LABEL[u.status]}</small>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={u.status === 'approved'}
                  aria-label={`${u.name} 승인`}
                  className={`switch${u.status === 'approved' ? ' on' : ''}`}
                  disabled={!!busyId || me}
                  onClick={() => update(u, { status: u.status === 'approved' ? 'blocked' : 'approved' }, u.status === 'approved' ? `${u.name} 해제` : `${u.name} 승인`)}
                ><span className="knob" /></button>
                <button
                  type="button"
                  aria-pressed={u.role === 'admin'}
                  className={`role-chip${u.role === 'admin' ? ' on' : ''}`}
                  disabled={!!busyId || me || u.status !== 'approved'}
                  onClick={() => update(u, { role: u.role === 'admin' ? 'user' : 'admin' }, u.role === 'admin' ? '관리자 해제' : '관리자 지정')}
                >관리자</button>
              </li>
            )
          })}
        </ul>
      ))}

      <button type="button" className="fold-head" aria-expanded={open.spaces} onClick={() => toggle('spaces')}>
        <span>공간 이름</span>
        <span className="fold-arrow">{open.spaces ? '▲' : '▼'}</span>
      </button>
      {open.spaces && (
        <ul className="item-list">
          {spaces.map((sp) => (
            <li key={sp.id} className="space-edit">
              <input className="space-name-input" value={names[sp.slug] ?? sp.name} maxLength={30} onChange={(e) => setNames((n) => ({ ...n, [sp.slug]: e.target.value }))} aria-label={`${sp.name} 이름`} />
              <button type="button" className="btn save-btn" onClick={() => rename(sp)} disabled={(names[sp.slug] ?? sp.name).trim() === sp.name}>저장</button>
            </li>
          ))}
        </ul>
      )}
    </main>
  )
}
