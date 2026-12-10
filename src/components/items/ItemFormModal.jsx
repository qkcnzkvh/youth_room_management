import { useRef, useState } from 'react'
import { inCell } from '../../config/cabinets.js'
import { compareTags, orderTags } from '../../lib/tags.js'
import { positionLabels } from '../../lib/cabinetGrid.js'

// 비품 추가/수정 폼. item이 있으면 수정, 없으면 추가.
// 칸은 만들어 둔 칸(cells), 없으면 이미 쓰인 칸 이름(slots) 중에서 고른다.
// 태그는 이미 만들어진 태그(allTags)에서 고르거나 새로 적어 추가한다.
export default function ItemFormModal({ item, slots = [], cells = [], allTags = [], defaultSlot = '', onSubmit, onCancel }) {
  const labels = positionLabels(cells)
  const [name, setName] = useState(item?.name ?? '')
  const [quantity, setQuantity] = useState(String(item?.quantity ?? 0))
  const [slot, setSlot] = useState(item ? item.slot ?? '' : defaultSlot)
  const [note, setNote] = useState(item?.note ?? '')
  const [photo, setPhoto] = useState(item?.photo ?? null)
  const [photoFile, setPhotoFile] = useState(null)
  const [tags, setTags] = useState(item?.tags ?? [])
  const [newTag, setNewTag] = useState('')
  const [created, setCreated] = useState([]) // 이 폼에서 새로 만든 태그: 껐다 켜도 목록에 남긴다
  const fileRef = useRef(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const pickPhoto = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('image/')) return setError('이미지 파일만 올릴 수 있어요.')
    if (file.size > 30 * 1024 * 1024) return setError('사진이 너무 커요. 30MB 이하만 올릴 수 있어요.') // 올릴 때 알아서 줄여지므로 넉넉하게
    setError('')
    setPhotoFile(file)
    const reader = new FileReader()
    reader.onload = () => setPhoto(reader.result)
    reader.readAsDataURL(file)
  }

  const toggleTag = (t) => setTags((list) => (list.includes(t) ? list.filter((x) => x !== t) : [...list, t]))
  // 한글은 글자를 조합하는 중에 Enter를 누르면 마지막 글자가 한 번 더 들어가므로(회계팀 → 회계팀, 팀), 조합 중인 Enter는 무시한다.
  const addTag = () => {
    const t = newTag.trim().replace(/^#/, '')
    if (!t) return
    setNewTag('')
    setCreated((list) => (list.includes(t) ? list : [...list, t]))
    setTags((list) => (list.includes(t) ? list : [...list, t]))
  }
  const tagChoices = [...new Set([...allTags, ...(item?.tags ?? []), ...created, ...tags])].sort(compareTags)

  const submit = async (e) => {
    e.preventDefault()
    const trimmed = name.trim()
    const qty = Number(quantity)
    if (!trimmed) return setError('이름을 입력해 주세요.')
    if (!Number.isInteger(qty) || qty < 0) return setError('수량은 0 이상의 정수여야 해요.')
    setSaving(true) // 저장 중 중복 제출 방지
    await onSubmit({ name: trimmed, quantity: qty, note: note.trim(), slot: slot.trim(), tags: orderTags(tags), photo, photoFile })
    setSaving(false)
  }

  return (
    <div className="modal-backdrop" onClick={onCancel}>
      <form className="modal" onSubmit={submit} onClick={(e) => e.stopPropagation()} aria-label={item ? '비품 수정' : '비품 추가'}>
        <h2>{item ? '비품 수정' : '비품 추가'}</h2>
        <label>이름<input value={name} onChange={(e) => setName(e.target.value)} autoFocus maxLength={40} /></label>
        <label>{item ? '수량' : '초기 수량'}<input type="number" min="0" step="1" inputMode="numeric" value={quantity} onChange={(e) => setQuantity(e.target.value)} /></label>
        {(cells.length > 0 || slots.length > 0) && (
          <label>칸
            <select value={(cells.find((c) => c.key === slot) ?? cells.find((c) => inCell(slot, c.key)))?.key ?? (slot && !cells.length && slots.includes(slot) ? slot : slot ? '__old' : '')} onChange={(e) => setSlot(e.target.value === '__old' ? item?.slot ?? '' : e.target.value)}>
              <option value="">칸 미지정</option>
              {cells.length > 0
                ? cells.map((c) => <option key={c.id} value={c.key}>{c.key} ({labels[c.id]})</option>)
                : slots.map((n) => <option key={n} value={n}>{n}</option>)}
              {slot && (cells.length > 0 ? !cells.some((c) => inCell(slot, c.key)) : !slots.includes(slot)) && <option value="__old">{slot} (없어진 칸)</option>}
            </select>
          </label>
        )}
        <div className="tag-field">
          <span>태그</span>
          {tagChoices.length > 0 && (
            <div className="tag-choices">
              {tagChoices.map((t) => (
                <button key={t} type="button" className={`tag-chip${tags.includes(t) ? ' on' : ''}`} aria-pressed={tags.includes(t)} onClick={() => toggleTag(t)}>{t}</button>
              ))}
            </div>
          )}
          <div className="tag-new">
            <input value={newTag} onChange={(e) => setNewTag(e.target.value)} onKeyDown={(e) => { if (e.key !== 'Enter') return; e.preventDefault(); if (e.nativeEvent.isComposing || e.keyCode === 229) return; addTag() }} maxLength={20} placeholder="새 태그 적고 추가" aria-label="새 태그" />
            <button type="button" className="btn" onClick={addTag} disabled={!newTag.trim()}>추가</button>
          </div>
        </div>
        <label>메모<input value={note} onChange={(e) => setNote(e.target.value)} maxLength={80} /></label>
        <div className="photo-field">
          <span>사진</span>
          <input ref={fileRef} type="file" accept="image/*" onChange={pickPhoto} hidden />
          {photo ? (
            <div className="photo-preview">
              <img src={photo} alt="미리보기" />
              <div className="photo-btns">
                <button type="button" className="btn" onClick={() => fileRef.current?.click()}>다른 사진 고르기</button>
                <button type="button" className="btn" onClick={() => { setPhoto(null); setPhotoFile(null); if (fileRef.current) fileRef.current.value = '' }}>사진 지우기</button>
              </div>
            </div>
          ) : (
            <button type="button" className="photo-drop" onClick={() => fileRef.current?.click()}>
              <span aria-hidden="true">📷</span>
              <strong>사진 고르기</strong>
              <small>눌러서 사진을 선택하세요</small>
            </button>
          )}
        </div>
        {error && <p className="form-error" role="alert">{error}</p>}
        <div className="modal-actions">
          <button type="button" className="btn" onClick={onCancel} disabled={saving}>취소</button>
          <button type="submit" className="btn primary" disabled={saving}>{saving ? '저장 중…' : item ? '저장' : '추가'}</button>
        </div>
      </form>
    </div>
  )
}
