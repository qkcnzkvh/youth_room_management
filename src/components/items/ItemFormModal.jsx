import { useState } from 'react'
import { inCell } from '../../config/cabinets.js'
import { positionLabels } from '../../lib/cabinetGrid.js'

// 비품 추가/수정 폼. item이 있으면 수정, 없으면 추가. 사진과 메모는 선택.
// cells(만들어 둔 칸)가 있으면 칸은 그 목록에서 고르고, 없으면 직접 적는다.
export default function ItemFormModal({ item, slots = [], cells = [], defaultSlot = '', onSubmit, onCancel }) {
  const labels = positionLabels(cells)
  const [name, setName] = useState(item?.name ?? '')
  const [quantity, setQuantity] = useState(String(item?.quantity ?? 0))
  const [slot, setSlot] = useState(item ? item.slot ?? '' : defaultSlot)
  const [note, setNote] = useState(item?.note ?? '')
  const [photo, setPhoto] = useState(item?.photo ?? null)
  const [photoFile, setPhotoFile] = useState(null)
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

  const submit = async (e) => {
    e.preventDefault()
    const trimmed = name.trim()
    const qty = Number(quantity)
    if (!trimmed) return setError('이름을 입력해 주세요.')
    if (!Number.isInteger(qty) || qty < 0) return setError('수량은 0 이상의 정수여야 해요.')
    setSaving(true) // 저장 중 중복 제출 방지
    await onSubmit({ name: trimmed, quantity: qty, note: note.trim(), slot: slot.trim(), photo, photoFile })
    setSaving(false)
  }

  return (
    <div className="modal-backdrop" onClick={onCancel}>
      <form className="modal" onSubmit={submit} onClick={(e) => e.stopPropagation()} aria-label={item ? '비품 수정' : '비품 추가'}>
        <h2>{item ? '비품 수정' : '비품 추가'}</h2>
        <label>이름<input value={name} onChange={(e) => setName(e.target.value)} autoFocus maxLength={40} /></label>
        <label>{item ? '수량' : '초기 수량'}<input type="number" min="0" step="1" inputMode="numeric" value={quantity} onChange={(e) => setQuantity(e.target.value)} /></label>
        {cells.length > 0 ? (
          <label>칸 (선택)
            <select value={(cells.find((c) => c.key === slot) ?? cells.find((c) => inCell(slot, c.key)))?.key ?? (slot ? '__old' : '')} onChange={(e) => setSlot(e.target.value === '__old' ? item?.slot ?? '' : e.target.value)}>
              <option value="">칸 미지정</option>
              {cells.map((c) => <option key={c.id} value={c.key}>{c.key} ({labels[c.id]})</option>)}
              {slot && !cells.some((c) => inCell(slot, c.key)) && <option value="__old">{slot} (없어진 칸)</option>}
            </select>
          </label>
        ) : (
          <label>칸 (선택)
            <input list="slot-options" value={slot} onChange={(e) => setSlot(e.target.value)} maxLength={30} placeholder="예: 관리1 (서랍·선반 이름)" />
            <datalist id="slot-options">{slots.map((s) => <option key={s} value={s} />)}</datalist>
          </label>
        )}
        <label>메모 (선택)<input value={note} onChange={(e) => setNote(e.target.value)} maxLength={80} /></label>
        <div className="photo-field">
          <span>사진 (선택)</span>
          {photo && <img src={photo} alt="미리보기" />}
          <input type="file" accept="image/*" onChange={pickPhoto} />
          {photo && <button type="button" className="btn" onClick={() => { setPhoto(null); setPhotoFile(null) }}>사진 지우기</button>}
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
