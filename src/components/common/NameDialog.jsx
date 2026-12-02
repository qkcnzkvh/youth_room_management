import { useState } from 'react'

// 새 칸 이름 같은 짧은 글을 입력받는 대화상자.
export default function NameDialog({ title, label = '이름', confirmLabel = '추가', onSubmit, onCancel }) {
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)
  const submit = async (e) => {
    e.preventDefault()
    if (!name.trim() || busy) return
    setBusy(true)
    try { await onSubmit(name.trim()) } finally { setBusy(false) }
  }
  return (
    <div className="modal-backdrop" onClick={onCancel}>
      <form className="modal" role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()} onSubmit={submit}>
        <h2>{title}</h2>
        <label>{label}<input autoFocus maxLength={30} value={name} onChange={(e) => setName(e.target.value)} /></label>
        <div className="modal-actions">
          <button type="button" className="btn" onClick={onCancel}>취소</button>
          <button type="submit" className="btn primary" disabled={!name.trim() || busy}>{confirmLabel}</button>
        </div>
      </form>
    </div>
  )
}
