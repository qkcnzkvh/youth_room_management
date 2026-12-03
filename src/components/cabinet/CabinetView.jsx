import { useEffect, useRef, useState } from 'react'
import EditableText from '../common/EditableText.jsx'
import { Link } from 'react-router-dom'
import { inCell } from '../../config/cabinets.js'
import { MAX_COLS, MAX_SPAN, collides, gridSize } from '../../lib/cabinetGrid.js'

const GAP = 10
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v))

// 캐비넷 모양: 칸마다 문 하나. 문을 누르면 그 칸의 비품 목록으로 들어간다.
// editing(관리자): 문마다 가로·세로 크기를 늘리고 줄이거나 삭제하고, 빈 자리를 눌러 칸을 만든다.
export default function CabinetView({ slug, cells, items, editing, onResize, onDelete, onAddAt, onDesc }) {
  const gridRef = useRef(null)
  const cleanup = useRef(null) // 진행 중인 드래그의 정리 함수 (동시에 하나만, 화면을 떠나면 해제)
  useEffect(() => () => cleanup.current?.(), [])
  const [drag, setDrag] = useState(null) // { id, preview:{row,col,colSpan,rowSpan}, valid }
  const used = gridSize(cells)
  const cols = editing ? Math.min(MAX_COLS, used.cols + 1) : used.cols
  const rows = editing ? used.rows + 1 : used.rows
  const unassigned = items.filter((i) => !cells.some((c) => inCell(i.slot, c.key)))
  const count = (key) => items.filter((i) => inCell(i.slot, key)).length

  const empties = []
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    if (!collides(cells, { id: null, row: r, col: c, rowSpan: 1, colSpan: 1 })) empties.push({ r, c })
  }

  // 드래그 시작: mode = 'move' | 'left' | 'right' | 'top' | 'bottom'. 놓을 때 자리가 비어 있으면 저장, 아니면 원래대로.
  const startDrag = (e, cell, mode) => {
    if (e.button !== undefined && e.button !== 0) return
    if (mode === 'move' && e.target.closest('button, input, .is-editable-text')) return
    if (cleanup.current) return // 이미 다른 손가락·칸을 끄는 중
    e.preventDefault(); e.stopPropagation()
    const el = e.currentTarget.closest('.door-edit')
    const gw = gridRef.current.getBoundingClientRect().width
    const colW = (gw - GAP * (cols - 1)) / cols + GAP
    const rowH = (el.getBoundingClientRect().height - GAP * (cell.rowSpan - 1)) / cell.rowSpan + GAP
    const x0 = e.clientX, y0 = e.clientY
    const calc = (ev) => {
      const dc = Math.round((ev.clientX - x0) / colW), dr = Math.round((ev.clientY - y0) / rowH)
      let p = { row: cell.row, col: cell.col, colSpan: cell.colSpan, rowSpan: cell.rowSpan }
      if (mode === 'move') p = { ...p, col: clamp(cell.col + dc, 0, cols - cell.colSpan), row: clamp(cell.row + dr, 0, rows - cell.rowSpan) }
      else if (mode === 'left') {
        const col = clamp(cell.col + dc, Math.max(0, cell.col + cell.colSpan - MAX_SPAN), cell.col + cell.colSpan - 1)
        p = { ...p, col, colSpan: cell.col + cell.colSpan - col }
      } else if (mode === 'top') {
        const row = clamp(cell.row + dr, Math.max(0, cell.row + cell.rowSpan - MAX_SPAN), cell.row + cell.rowSpan - 1)
        p = { ...p, row, rowSpan: cell.row + cell.rowSpan - row }
      } else if (mode === 'bottom') p = { ...p, rowSpan: clamp(cell.rowSpan + dr, 1, Math.min(MAX_SPAN, rows - cell.row)) }
      else p = { ...p, colSpan: clamp(cell.colSpan + dc, 1, Math.min(MAX_SPAN, cols - cell.col)) }
      return { preview: p, valid: !collides(cells, { ...cell, ...p }) }
    }
    const target = e.currentTarget
    target.setPointerCapture?.(e.pointerId)
    let last = { preview: { row: cell.row, col: cell.col, colSpan: cell.colSpan, rowSpan: cell.rowSpan }, valid: true }
    setDrag({ id: cell.id, ...last })
    const move = (ev) => { last = calc(ev); setDrag({ id: cell.id, ...last }) }
    const stop = () => {
      target.removeEventListener('pointermove', move)
      target.removeEventListener('pointerup', end)
      target.removeEventListener('pointercancel', end)
      cleanup.current = null
    }
    const end = (ev) => {
      stop()
      setDrag(null)
      const p = last.preview
      if (ev.type !== 'pointercancel' && last.valid && (p.row !== cell.row || p.col !== cell.col || p.colSpan !== cell.colSpan || p.rowSpan !== cell.rowSpan)) onResize(cell, p)
    }
    cleanup.current = stop
    target.addEventListener('pointermove', move)
    target.addEventListener('pointerup', end)
    target.addEventListener('pointercancel', end)
  }

  return (
    <div className="cabinet" aria-label="캐비넷">
      <div className="cabinet-grid" ref={gridRef} style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
        {empties.map(({ r, c }) => {
          const pos = { gridColumn: c + 1, gridRow: r + 1 }
          return editing
            ? <button key={`e${r}-${c}`} type="button" className="door door-empty door-add" style={pos} aria-label="여기에 칸 만들기" onClick={() => onAddAt(r, c)}>＋</button>
            : <div key={`e${r}-${c}`} className="door door-empty" style={pos} aria-hidden="true" />
        })}
        {cells.map((cell) => {
          const dr = drag?.id === cell.id ? drag : null
          const g = dr ? { ...cell, ...dr.preview } : cell
          const pos = { gridColumn: `${g.col + 1} / span ${g.colSpan}`, gridRow: `${g.row + 1} / span ${g.rowSpan}` }
          const n = count(cell.key)
          if (editing) {
            return (
              <div key={cell.id} className={`door door-edit${dr ? (dr.valid ? ' is-dragging' : ' is-blocked') : ''}`} style={pos} onPointerDown={(e) => startDrag(e, cell, 'move')}>
                <span className="edge edge-l" aria-hidden="true" onPointerDown={(e) => startDrag(e, cell, 'left')} />
                <span className="edge edge-r" aria-hidden="true" onPointerDown={(e) => startDrag(e, cell, 'right')} />
                <span className="edge edge-t" aria-hidden="true" onPointerDown={(e) => startDrag(e, cell, 'top')} />
                <span className="edge edge-b" aria-hidden="true" onPointerDown={(e) => startDrag(e, cell, 'bottom')} />
                <strong>{cell.key}</strong>
                <EditableText className="door-desc" value={cell.desc} canEdit={!cell.readOnly} onSave={(desc) => onDesc(cell, desc)} />
                <button type="button" className="door-del" aria-label={`${cell.key} 칸 삭제`} onClick={() => onDelete(cell)}>✕</button>
              </div>
            )
          }
          return (
            <Link key={cell.id} to={`/space/${slug}/${encodeURIComponent(cell.key)}`} className="door" style={pos} aria-label={`${cell.key} ${n}종`}>
              <strong>{cell.key}</strong>
              {cell.desc && <small>{cell.desc}</small>}
              <span className={`door-count${n === 0 ? ' is-zero' : ''}`}>{n}</span>
            </Link>
          )
        })}
      </div>
      {!editing && unassigned.length > 0 && (
        <Link to={`/space/${slug}/__none`} className="door door-wide" aria-label={`칸 미지정 ${unassigned.length}종`}>
          <strong>칸 미지정</strong>
          <span className="door-count">{unassigned.length}</span>
        </Link>
      )}
    </div>
  )
}
