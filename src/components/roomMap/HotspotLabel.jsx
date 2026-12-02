import { ROOM_VIEWBOX } from '../../config/hotspots.js'

// 강조된 영역 위에 뜨는 이름표. 터치일 때는 이동 버튼을 함께 보여준다.
export default function HotspotLabel({ points, name, withButton, onGo }) {
  const xs = points.map((p) => p[0])
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2
  const top = Math.min(...points.map((p) => p[1]))
  const left = Math.min(88, Math.max(12, (cx / ROOM_VIEWBOX.width) * 100))
  return (
    <div
      className={`hotspot-label${withButton ? ' has-button' : ''}`}
      style={{ left: `${left}%`, top: `${(top / ROOM_VIEWBOX.height) * 100}%` }}
      onClick={(e) => e.stopPropagation()}
    >
      <span>{name}</span>
      {withButton && (
        <button type="button" onClick={onGo}>
          이동 ›
        </button>
      )}
    </div>
  )
}
