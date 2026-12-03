import { useState } from 'react'

// 삭제 같은 되돌릴 수 없는 동작 전에 한 번 더 묻는 대화상자. 처리 중에는 버튼을 막아 중복 실행을 방지한다.
export default function ConfirmDialog({ title, message, confirmLabel = '삭제', onConfirm, onCancel }) {
  const [busy, setBusy] = useState(false)
  const confirm = async () => {
    if (busy) return
    setBusy(true)
    try {
      await onConfirm()
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="modal-backdrop" onClick={busy ? undefined : onCancel}>
      <div className="modal" role="alertdialog" aria-modal="true" aria-label={title} aria-busy={busy} onClick={(e) => e.stopPropagation()}>
        <h2>{title}</h2>
        <p>{message}</p>
        <div className="modal-actions">
          <button type="button" className="btn" onClick={onCancel} disabled={busy}>취소</button>
          <button type="button" className="btn danger" onClick={confirm} disabled={busy}>{busy ? '처리 중…' : confirmLabel}</button>
        </div>
      </div>
    </div>
  )
}
