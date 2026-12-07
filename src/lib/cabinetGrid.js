// 캐비넷 칸 배치 계산. 칸 = { id, slug, key(이름), desc, row, col, rowSpan, colSpan }
export const MAX_COLS = 4
export const MAX_SPAN = 4

// 정적 설정(rows 배열, null=빈 자리)을 칸 목록으로 바꾼다. DB에 칸이 없을 때의 대체·예시용.
export function cellsFromConfig(cabinets) {
  return Object.entries(cabinets).flatMap(([slug, { rows }]) =>
    rows.flatMap((row, r) =>
      row.flatMap((c, i) => (c ? [{ id: `cfg-${slug}-${c.key}`, slug, key: c.key, desc: c.desc ?? '', row: r, col: i, rowSpan: 1, colSpan: 1, readOnly: true }] : [])),
    ),
  )
}

// 칸의 위치 표시: 맨 윗줄은 1, 둘째 줄은 2. 한 줄에 칸이 여럿이면 왼쪽부터 2-1, 2-2. { 칸 id: '2-1' }
export function positionLabels(cells) {
  const out = {}
  for (const c of cells) {
    const sameRow = cells.filter((o) => o.row === c.row).sort((a, b) => a.col - b.col)
    out[c.id] = sameRow.length > 1 ? `${c.row + 1}-${sameRow.indexOf(c) + 1}` : String(c.row + 1)
  }
  return out
}

export const sortCells = (cells) => [...cells].sort((a, b) => a.row - b.row || a.col - b.col)

export function gridSize(cells) {
  return {
    cols: Math.max(1, ...cells.map((c) => c.col + c.colSpan)),
    rows: Math.max(1, ...cells.map((c) => c.row + c.rowSpan)),
  }
}

const hit = (a, b) => a.col < b.col + b.colSpan && b.col < a.col + a.colSpan && a.row < b.row + b.rowSpan && b.row < a.row + a.rowSpan

// c가 다른 칸과 겹치거나 폭(MAX_COLS)을 넘으면 true
export const collides = (cells, c) => c.col < 0 || c.row < 0 || c.col + c.colSpan > MAX_COLS || cells.some((o) => o.id !== c.id && hit(o, c))

// 비어 있는 첫 자리(왼쪽 위부터). 없으면 새 줄의 첫 칸.
export function firstFree(cells) {
  const { cols, rows } = gridSize(cells)
  const w = Math.max(cols, 2)
  for (let r = 0; r < rows; r++) for (let c = 0; c < w; c++) {
    if (!collides(cells, { id: null, row: r, col: c, rowSpan: 1, colSpan: 1 })) return { row: r, col: c }
  }
  return { row: rows, col: 0 }
}
