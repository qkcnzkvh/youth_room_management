import { useLayoutEffect, useRef } from 'react'
import { ROOM_CENTER_X, ROOM_VIEWBOX } from '../../config/hotspots.js'
import RoomImage from './RoomImage.jsx'
import PanArrows from './PanArrows.jsx'

// 일러스트와 클릭 영역(children)이 같은 좌표계를 쓰도록 하나의 <svg>에 겹친다.
// 화면이 좁으면 일러스트를 최소 너비로 유지하고 가로로 이동한다(잘려 보이지 않게 화살표·스와이프).
// overlay는 svg 위에 얹는 HTML(이름표 등). onBackgroundClick은 빈 곳을 눌렀을 때.
export default function RoomMap({ children, overlay, onBackgroundClick, zoomTo }) {
  const scrollerRef = useRef(null)
  // 처음 열 때 메인 공간(방)이 화면 가운데에 오도록 가로 위치를 맞춘다(일러스트가 화면보다 넓을 때만 의미가 있다).
  useLayoutEffect(() => {
    const el = scrollerRef.current
    if (el) el.scrollLeft = (ROOM_CENTER_X / ROOM_VIEWBOX.width) * el.scrollWidth - el.clientWidth / 2
  }, [])
  return (
    <div className="room-frame">
      <div className={`room-scroll${zoomTo ? ' is-zooming' : ''}`} ref={scrollerRef}>
        <div
          className={`room-wrap${zoomTo ? ' zoom-in' : ''}`}
          style={zoomTo ? { transformOrigin: `${(zoomTo[0] / ROOM_VIEWBOX.width) * 100}% ${(zoomTo[1] / ROOM_VIEWBOX.height) * 100}%` } : undefined}
          onClick={onBackgroundClick}
        >
          <svg
            className="room-map"
            viewBox={`0 0 ${ROOM_VIEWBOX.width} ${ROOM_VIEWBOX.height}`}
            role="group"
            aria-label="전체 일러스트"
          >
            <RoomImage />
            {children}
          </svg>
          {overlay}
        </div>
      </div>
      <PanArrows scrollerRef={scrollerRef} />
    </div>
  )
}
