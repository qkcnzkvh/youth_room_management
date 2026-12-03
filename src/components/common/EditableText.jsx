import { useState } from 'react'

// 한 줄 글씨(설명 등). 편집 권한이 있으면 더블클릭(터치는 빠르게 두 번 탭)으로 바로 고친다. 비워서 저장하면 지워진다.
export default function EditableText({ value, canEdit, onSave, placeholder = '설명 추가', maxLength = 60, className = '' }) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState('')
  const [saving, setSaving] = useState(false)

  const finish = async (save) => {
    if (saving) return
    const next = draft.trim()
    if (!save || next === (value ?? '')) return setEditing(false)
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
        className={`text-input ${className}`}
        autoFocus
        maxLength={maxLength}
        value={draft}
        disabled={saving}
        placeholder={placeholder}
        aria-label="설명 수정"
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
  if (!value && !canEdit) return null
  return (
    <span
      className={`${className}${canEdit ? ' is-editable-text' : ''}${value ? '' : ' is-empty'}`}
      title={canEdit ? '더블클릭(두 번 탭)해서 수정' : undefined}
      onDoubleClick={canEdit ? (e) => { e.stopPropagation(); setDraft(value ?? ''); setEditing(true) } : undefined}
    >
      {value || placeholder}
    </span>
  )
}
