import { Link } from 'react-router-dom'
import { inCell } from '../../config/cabinets.js'

// 캐비넷 모양: 칸마다 문 하나. 문을 누르면 그 칸의 비품 목록으로 들어간다.
export default function CabinetView({ slug, rows, items }) {
  const cols = Math.max(...rows.map((r) => r.length))
  const keys = rows.flat().filter(Boolean).map((c) => c.key)
  const unassigned = items.filter((i) => !keys.some((k) => inCell(i.slot, k)))
  const count = (key) => items.filter((i) => inCell(i.slot, key)).length

  return (
    <div className="cabinet" aria-label="캐비넷">
      <div className="cabinet-grid" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
        {rows.flatMap((row, r) =>
          Array.from({ length: cols }, (_, c) => {
            const cell = row[c]
            if (!cell) return <div key={`${r}-${c}`} className="door door-empty" aria-hidden="true" />
            const n = count(cell.key)
            return (
              <Link key={cell.key} to={`/space/${slug}/${encodeURIComponent(cell.key)}`} className="door" aria-label={`${cell.key} ${n}종`}>
                <strong>{cell.key}</strong>
                {cell.desc && <small>{cell.desc}</small>}
                <span className={`door-count${n === 0 ? ' is-zero' : ''}`}>{n}</span>
              </Link>
            )
          }),
        )}
      </div>
      {unassigned.length > 0 && (
        <Link to={`/space/${slug}/__none`} className="door door-wide" aria-label={`칸 미지정 ${unassigned.length}종`}>
          <strong>칸 미지정</strong>
          <span className="door-count">{unassigned.length}</span>
        </Link>
      )}
    </div>
  )
}
