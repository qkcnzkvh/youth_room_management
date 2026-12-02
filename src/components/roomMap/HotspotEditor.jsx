import { useRef } from 'react'
import { centroid, polygonArea, toPoints } from './geometry.js'

// 개발용 영역 편집 레이어. 점을 끌어 이동, Alt+클릭(선택된 영역)으로 점 추가, 점 더블클릭으로 삭제.
export default function HotspotEditorLayer({ draft, setDraft, selected, setSelected, names }) {
  const dragRef = useRef(null)

  const toSvg = (e, svg) => {
    const pt = svg.createSVGPoint()
    pt.x = e.clientX
    pt.y = e.clientY
    const p = pt.matrixTransform(svg.getScreenCTM().inverse())
    return [Math.round(p.x), Math.round(p.y)]
  }

  const setPoints = (slug, fn) => setDraft((d) => ({ ...d, [slug]: fn(d[slug]) }))

  const onDown = (e, slug, i) => {
    e.stopPropagation()
    e.currentTarget.setPointerCapture(e.pointerId)
    dragRef.current = { slug, i, svg: e.currentTarget.ownerSVGElement }
  }
  const onMove = (e) => {
    const d = dragRef.current
    if (!d) return
    const p = toSvg(e, d.svg)
    setPoints(d.slug, (pts) => pts.map((q, k) => (k === d.i ? p : q)))
  }
  const onUp = () => {
    dragRef.current = null
  }

  const addPoint = (e, slug) => {
    if (!e.altKey || slug !== selected) return
    const p = toSvg(e, e.currentTarget.ownerSVGElement)
    setPoints(slug, (pts) => {
      let best = 0
      let bestD = Infinity
      pts.forEach((a, i) => {
        const b = pts[(i + 1) % pts.length]
        const dx = b[0] - a[0]
        const dy = b[1] - a[1]
        const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1)))
        const d = Math.hypot(p[0] - (a[0] + t * dx), p[1] - (a[1] + t * dy))
        if (d < bestD) {
          bestD = d
          best = i
        }
      })
      return [...pts.slice(0, best + 1), p, ...pts.slice(best + 1)]
    })
  }

  const entries = Object.entries(draft).sort((a, b) => polygonArea(b[1]) - polygonArea(a[1]))
  return (
    <g className="hotspot-editor">
      {entries.map(([slug, pts]) => (
        <polygon
          key={slug}
          className={`edit-poly${slug === selected ? ' is-selected' : ''}`}
          points={toPoints(pts)}
          onClick={(e) => (e.altKey ? addPoint(e, slug) : setSelected(slug))}
        />
      ))}
      {entries.map(([slug, pts]) => {
        const [cx, cy] = centroid(pts)
        return (
          <text key={slug} x={cx} y={cy} className="edit-label" textAnchor="middle">
            {names[slug] ?? slug}
          </text>
        )
      })}
      {selected &&
        draft[selected]?.map(([x, y], i) => (
          <circle
            key={i}
            className="edit-handle"
            cx={x}
            cy={y}
            r="6"
            onPointerDown={(e) => onDown(e, selected, i)}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onDoubleClick={() => setPoints(selected, (pts) => (pts.length > 3 ? pts.filter((_, k) => k !== i) : pts))}
          />
        ))}
    </g>
  )
}
