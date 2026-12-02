import { Link } from 'react-router-dom'
import { inCell } from '../../config/cabinets.js'
import { MAX_COLS, MAX_SPAN, collides, gridSize } from '../../lib/cabinetGrid.js'

const Stepper = ({ label, value, max, onChange }) => (
  <span className="size-step" onClick={(e) => e.stopPropagation()}>
    {label}
    <button type="button" aria-label={`${label} 줄이기`} disabled={value <= 1} onClick={() => onChange(value - 1)}>−</button>
    <b>{value}</b>
    <button type="button" aria-label={`${label} 늘리기`} disabled={value >= max} onClick={() => onChange(value + 1)}>+</button>
  </span>
)

// 캐비넷 모양: 칸마다 문 하나. 문을 누르면 그 칸의 비품 목록으로 들어간다.
// editing(관리자): 문마다 가로·세로 크기를 늘리고 줄이거나 삭제하고, 빈 자리를 눌러 칸을 만든다.
export default function CabinetView({ slug, cells, items, editing, onResize, onDelete, onAddAt }) {
  const used = gridSize(cells)
  const cols = editing ? Math.min(MAX_COLS, used.cols + 1) : used.cols
  const rows = editing ? used.rows + 1 : used.rows
  const unassigned = items.filter((i) => !cells.some((c) => inCell(i.slot, c.key)))
  const count = (key) => items.filter((i) => inCell(i.slot, key)).length

  const empties = []
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    if (!collides(cells, { id: null, row: r, col: c, rowSpan: 1, colSpan: 1 })) empties.push({ r, c })
  }

  return (
    <div className="cabinet" aria-label="캐비넷">
      <div className="cabinet-grid" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
        {empties.map(({ r, c }) => {
          const pos = { gridColumn: c + 1, gridRow: r + 1 }
          return editing
            ? <button key={`e${r}-${c}`} type="button" className="door door-empty door-add" style={pos} aria-label="여기에 칸 만들기" onClick={() => onAddAt(r, c)}>＋</button>
            : <div key={`e${r}-${c}`} className="door door-empty" style={pos} aria-hidden="true" />
        })}
        {cells.map((cell) => {
          const pos = { gridColumn: `${cell.col + 1} / span ${cell.colSpan}`, gridRow: `${cell.row + 1} / span ${cell.rowSpan}` }
          const n = count(cell.key)
          if (editing) {
            return (
              <div key={cell.id} className="door door-edit" style={pos}>
                <strong>{cell.key}</strong>
                <div className="size-row">
                  <Stepper label="가로" value={cell.colSpan} max={Math.min(MAX_SPAN, MAX_COLS - cell.col)} onChange={(v) => onResize(cell, { colSpan: v })} />
                  <Stepper label="세로" value={cell.rowSpan} max={MAX_SPAN} onChange={(v) => onResize(cell, { rowSpan: v })} />
                </div>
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
