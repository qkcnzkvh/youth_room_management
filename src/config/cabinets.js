// 캐비넷(칸이 여러 개인 가구)의 모양. 여기에 있는 공간은 눌렀을 때 먼저 캐비넷 모양이 나오고, 칸을 한 번 더 눌러 들어간다.
// - private/cabinets.js 가 있으면(비공개) 그것을, 없으면 공개용 예시(cabinets.sample.js)를 쓴다.
import * as sample from './cabinets.sample.js'

const local = Object.values(import.meta.glob('/private/cabinets.js', { eager: true }))[0]
export const CABINETS = (local ?? sample).CABINETS

// 비품의 칸 이름('관리1 (잡화)')이 캐비넷 칸 key('관리1')에 속하는지
export const inCell = (slot, key) => slot === key || slot.startsWith(`${key} `)
