// 태그 정렬 규칙: "○○팀" 태그가 먼저, 그 다음 나머지. 같은 종류끼리는 가나다 순.
const isTeam = (t) => t.endsWith('팀')
const ko = (a, b) => a.localeCompare(b, 'ko')

export const compareTags = (a, b) => (isTeam(a) === isTeam(b) ? ko(a, b) : isTeam(a) ? -1 : 1)

// 한 비품의 태그를 보여줄 순서로 (팀이 맨 앞). 사용자가 붙인 순서는 같은 종류 안에서만 유지한다.
export const orderTags = (tags = []) => [...tags.filter(isTeam), ...tags.filter((t) => !isTeam(t))]

// 태그별 정렬용: 앞 태그부터 차례로 비교하고, 같으면 이름순.
export function compareByTags(a, b) {
  const x = orderTags(a.tags), y = orderTags(b.tags)
  for (let i = 0; i < Math.max(x.length, y.length); i++) {
    if (x[i] === undefined) return 1 // 태그가 적은 쪽(또는 없는 쪽)을 뒤로
    if (y[i] === undefined) return -1
    if (x[i] !== y[i]) return compareTags(x[i], y[i])
  }
  return a.name.localeCompare(b.name, 'ko', { numeric: true })
}
