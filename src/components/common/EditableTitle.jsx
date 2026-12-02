import { useState } from 'react'

// 제목. 편집 권한이 있으면 더블클릭(터치는 빠르게 두 번 탭)으로 바로 이름을 고친다.
export default function EditableTitle({ value, canEdit, onSave }) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState('')
  const [saving, setSaving] = useState(false)

  const finish = async (save) => {
    if (saving) return
    const next = draft.trim()
    if (!save || !next || next === value) return setEditing(false)
    setSaving(true)
    try {
      await onSave(next)
      setEditing(false)
    } catch {
      /* onSave가 오류 안내를 띄운다. 입력은 그대로 둔다. */
    } finally {
      setSaving(false)
    }
  }

  if (editing) {
    return (
      <input
        className="title-input"
        autoFocus
        maxLength={30}
        value={draft}
        disabled={saving}
        aria-label="이름 수정"
        onFocus={(e) => e.target.select()}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={() => finish(true)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') finish(true)
          if (e.key === 'Escape') setEditing(false)
        }}
      />
    )
  }
  return (
    <h1
      className={canEdit ? 'is-editable' : undefined}
      onDoubleClick={canEdit ? () => { setDraft(value); setEditing(true) } : undefined}
    >
      {value}
    </h1>
  )
}
