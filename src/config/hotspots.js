// 일러스트와 클릭 영역의 선택기.
// - private/room.svg + private/hotspots.js 가 있으면(비공개, GitHub에 올리지 않음) 그것을 쓴다.
// - 없으면 공개용 예시(sample-room.svg, hotspots.sample.js)를 쓴다.
// 일러스트를 바꾸면 메인 화면의 "영역 편집 모드"로 영역을 다시 맞추고 private/hotspots.js 에 붙여넣는다.
import sampleImage from '../assets/room/sample-room.svg'
import * as sample from './hotspots.sample.js'

const localSpots = Object.values(import.meta.glob('/private/hotspots.js', { eager: true }))[0]
const localImage = Object.values(import.meta.glob('/private/room.svg', { eager: true, query: '?url', import: 'default' }))[0]

const useLocal = Boolean(localSpots && localImage)
export const ROOM_VIEWBOX = useLocal ? localSpots.ROOM_VIEWBOX : sample.ROOM_VIEWBOX
export const ROOM_CENTER_X = useLocal ? (localSpots.ROOM_CENTER_X ?? localSpots.ROOM_VIEWBOX.width / 2) : (sample.ROOM_CENTER_X ?? sample.ROOM_VIEWBOX.width / 2)
export const HOTSPOTS = useLocal ? localSpots.HOTSPOTS : sample.HOTSPOTS
export const ROOM_IMAGE_URL = useLocal ? localImage : sampleImage
