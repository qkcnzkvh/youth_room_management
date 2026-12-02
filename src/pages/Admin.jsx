import { useCallback, useEffect, useState } from 'react'
import BackButton from '../components/common/BackButton.jsx'
import { useToast } from '../components/common/Toast.jsx'
import { useAuth } from '../lib/auth.jsx'
import { useItems } from '../lib/ItemsContext.jsx'
import { supabase } from '../lib/supabase.js'
import ConfirmDialog from '../components/common/ConfirmDialog.jsx'
import NameDialog from '../components/common/NameDialog.jsx'
import { firstFree, sortCells } from '../lib/cabinetGrid.js'

const STATUS_LABEL = { pending: '승인 대기', approved: '승인됨', blocked: '차단됨' }
const ORDER = { pending: 0, approved: 1, blocked: 2 }

// 캐비넷의 칸 한 줄: 이름·설명 수정, 삭제
function CellRow({ cell, onSave, onDelete }) {
  const [key, setKey] = useState(cell.key)
  const [desc, setDesc] = useState(cell.desc)
  const [busy, setBusy] = useState(false)
  const dirty = key.trim() !== cell.key || desc.trim() !== cell.desc
  const save = async () => {
    setBusy(true)
    try { await onSave(cell, { key, desc: desc.trim() }) } finally { setBusy(false) }
  }
  return (
    <li className="cell-edit">
      <input className="space-name-input" value={key} maxLength={30} onChange={(e) => setKey(e.target.value)} aria-label={`${cell.key} 칸 이름`} />
      <input className="space-name-input cell-desc" value={desc} maxLength={30} placeholder="설명(선택)" onChange={(e) => setDesc(e.target.value)} aria-label={`${cell.key} 설명`} />
      <button type="button" className="btn save-btn" disabled={!dirty || busy} onClick={save}>저장</button>
      <button type="button" className="btn danger cell-del" disabled={busy} onClick={() => onDelete(cell)} aria-label={`${cell.key} 삭제`}>삭제</button>
    </li>
  )
}

export default function Admin() {
  const { session } = useAuth()
  const { spaces, reload, isCabinet, cabinetCells, renameSpace, addCell, updateCell, deleteCell } = useItems()
  const toast = useToast()
  const [users, setUsers] = useState(null)
  const [busyId, setBusyId] = useState(null)
  const [names, setNames] = useState({})
  const [open, setOpen] = useState({ users: false, spaces: false })
  const [cellOpen, setCellOpen] = useState({})
  const [addingTo, setAddingTo] = useState(null) // space
  const [cellToDelete, setCellToDelete] = useState(null)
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
    try {
      await renameSpace(space, name)
      toast(`"${name}"(으)로 바꿨어요`)
    } catch (e) {
      toast(e.message || '이름을 바꾸지 못했어요.', 'error')
    }
  }

  const saveCell = async (cell, patch) => {
    try {
      await updateCell(cell, patch)
      toast('저장했어요')
    } catch (e) {
      toast(e.message || '저장하지 못했어요.', 'error')
    }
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
            <li key={sp.id} className="space-block">
              <div className="space-edit">
                <input className="space-name-input" value={names[sp.slug] ?? sp.name} maxLength={30} onChange={(e) => setNames((n) => ({ ...n, [sp.slug]: e.target.value }))} aria-label={`${sp.name} 이름`} />
                <button type="button" className="btn save-btn" onClick={() => rename(sp)} disabled={(names[sp.slug] ?? sp.name).trim() === sp.name}>저장</button>
              </div>
              {isCabinet(sp.slug) && (() => {
                const list = sortCells(cabinetCells(sp.slug))
                const readOnly = list.length > 0 && list[0].readOnly
                return (
                  <div className="cell-section">
                    <button type="button" className="sub-fold" aria-expanded={!!cellOpen[sp.slug]} onClick={() => setCellOpen((o) => ({ ...o, [sp.slug]: !o[sp.slug] }))}>
                      <span>하위 목록 · 칸 {list.length}개</span>
                      <span className="fold-arrow">{cellOpen[sp.slug] ? '▲' : '▼'}</span>
                    </button>
                    {cellOpen[sp.slug] && (readOnly ? (
                      <p className="hint">칸 편집을 쓰려면 먼저 Supabase SQL Editor에서 cabinet_cells.sql(과 칸 시드)을 실행해 주세요.</p>
                    ) : (
                      <>
                        <ul className="item-list">
                          {list.map((c) => <CellRow key={c.id} cell={c} onSave={saveCell} onDelete={setCellToDelete} />)}
                        </ul>
                        <button type="button" className="btn add-cell" onClick={() => setAddingTo(sp)}>+ 칸 추가</button>
                      </>
                    ))}
                  </div>
                )
              })()}
            </li>
          ))}
        </ul>
      )}
      {addingTo && (
        <NameDialog
          title={`${addingTo.name}에 칸 추가`}
          label="칸 이름"
          onCancel={() => setAddingTo(null)}
          onSubmit={async (name) => {
            try {
              await addCell(addingTo.slug, { key: name, ...firstFree(cabinetCells(addingTo.slug)) })
              toast(`"${name}" 칸을 만들었어요`)
              setAddingTo(null)
            } catch (e) {
              toast(e.message || '칸을 만들지 못했어요.', 'error')
            }
          }}
        />
      )}
      {cellToDelete && (
        <ConfirmDialog
          title="칸 삭제"
          message={`"${cellToDelete.key}" 칸을 없앨까요? 그 칸의 비품은 지워지지 않고 "칸 미지정"으로 옮겨져요.`}
          onCancel={() => setCellToDelete(null)}
          onConfirm={async () => {
            try { await deleteCell(cellToDelete); toast('칸을 삭제했어요') } catch (e) { toast(e.message || '삭제하지 못했어요.', 'error') }
            setCellToDelete(null)
          }}
        />
      )}
    </main>
  )
}
