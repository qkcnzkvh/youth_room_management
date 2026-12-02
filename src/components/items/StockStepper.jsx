import { useState } from 'react'

// - / 수량 / + 조절기. 저장 버튼 없이 바로 저장하고, 저장 중에는 입력을 막는다.
// onAdjust(delta) / onSet(value)는 Promise를 돌려주고, 실패하면 throw한다.
export default function StockStepper({ quantity, name, onAdjust, onSet, onResult }) {
  const [busy, setBusy] = useState(false)
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState('')

  const run = async (fn, okMsg) => {
    if (busy) return
    setBusy(true)
    try {
      await fn()
      onResult(okMsg, 'ok')
    } catch (e) {
      onResult(e.message || '저장하지 못했어요. 다시 시도해 주세요.', 'error')
    } finally {
      setBusy(false)
    }
  }

  const commit = () => {
    setEditing(false)
    const v = Number(draft)
    if (draft.trim() === '' || !Number.isInteger(v) || v < 0) {
      if (draft.trim() !== '') onResult('수량은 0 이상의 정수여야 해요.', 'error')
      return
    }
    if (v !== quantity) run(() => onSet(v), `${name}: ${v}개로 저장했어요`)
  }

  // 수량(이름 줄 오른쪽)과 ▲▼(그 아래)를 카드 그리드의 각 칸에 직접 배치하도록 display: contents 로 감싼다.
  return (
    <div className="stock" aria-busy={busy}>
      {editing ? (
        <input
          className="stock-input"
          type="number"
          min="0"
          step="1"
          inputMode="numeric"
          autoFocus
          onFocus={(e) => e.target.select()}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === 'Enter') e.currentTarget.blur()
            if (e.key === 'Escape') {
              setDraft('')
              setEditing(false)
            }
          }}
          aria-label={`${name} 수량 직접 입력`}
        />
      ) : (
        <button type="button" className={`stock-qty${quantity === 0 ? ' is-zero' : ''}`} disabled={busy} aria-label={`${name} 수량 ${quantity}개, 눌러서 직접 입력`} onClick={() => { setDraft(String(quantity)); setEditing(true) }}>
          {busy ? '…' : quantity}
        </button>
      )}
      <div className="stock-arrows">
        <button type="button" aria-label={`${name} 수량 늘리기`} disabled={busy} onClick={() => run(() => onAdjust(1), `${name}: ${quantity + 1}개`)}>▲</button>
        <button type="button" aria-label={`${name} 수량 줄이기`} disabled={busy || quantity <= 0} onClick={() => run(() => onAdjust(-1), `${name}: ${quantity - 1}개`)}>▼</button>
      </div>
    </div>
  )
}
