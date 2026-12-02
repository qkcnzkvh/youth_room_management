import { ROOM_IMAGE_URL, ROOM_VIEWBOX } from '../../config/hotspots.js'

// 일러스트 레이어. 나중에 외부 이미지로 바꿀 때는 이미지와 ROOM_VIEWBOX만 맞추면 된다.
export default function RoomImage() {
  return <image href={ROOM_IMAGE_URL} x="0" y="0" width={ROOM_VIEWBOX.width} height={ROOM_VIEWBOX.height} />
}
