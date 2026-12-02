import { useRef } from 'react'
import { polygonArea, toPoints } from './geometry.js'

// 클릭 영역 레이어. 면적이 큰 것부터 그려 작은 영역이 위에 놓이므로 겹치면 작은 쪽이 먼저 눌린다.
// 마우스: hover로 강조, 클릭하면 이동. 터치/펜: 첫 탭은 강조(이름·이동 버튼 표시), 같은 영역을 한 번 더 누르거나 이동 버튼을 누르면 이동.
export default function HotspotLayer({ hotspots, names, activeSlug, touchedSlug, onHover, onTouchSelect, onNavigate, showOutlines }) {
  const pointerType = useRef('mouse')
  const entries = Object.entries(hotspots).sort((a, b) => polygonArea(b[1]) - polygonArea(a[1]))

  const handleClick = (e, slug) => {
    e.stopPropagation()
    if (pointerType.current === 'mouse') onNavigate(slug)
    else if (slug === touchedSlug) onNavigate(slug) // 터치로 이미 선택된 영역을 한 번 더 누르면 이동
    else onTouchSelect(slug)
  }

  return (
    <g className={`hotspot-layer${showOutlines ? ' is-outlined' : ''}`}>
      {entries.map(([slug, pts]) => (
        <polygon
          key={slug}
          className={`hotspot${slug === activeSlug ? ' is-active' : ''}`}
          points={toPoints(pts)}
          role="link"
          tabIndex={0}
          aria-label={names[slug] ?? slug}
          onPointerDown={(e) => { pointerType.current = e.pointerType }}
          onPointerEnter={(e) => e.pointerType === 'mouse' && onHover(slug)}
          onPointerLeave={(e) => e.pointerType === 'mouse' && onHover(null)}
          onFocus={() => onHover(slug)}
          onBlur={() => onHover(null)}
          onClick={(e) => handleClick(e, slug)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault()
              onNavigate(slug)
            }
          }}
        />
      ))}
    </g>
  )
}
