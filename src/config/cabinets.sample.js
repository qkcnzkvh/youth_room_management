// 공개용 예시 캐비넷 배치. 실제 배치는 private/cabinets.js(비공개)에 두면 그쪽이 우선 사용된다.
// rows: 위에서 아래로 줄, 각 줄은 왼쪽에서 오른쪽 칸. key는 비품의 '칸' 이름 앞부분과 같아야 한다. null은 빈 자리.
export const CABINETS = {
  'space-a': {
    rows: [[{ key: '칸 1', desc: '예시' }, { key: '칸 2' }]],
  },
}
