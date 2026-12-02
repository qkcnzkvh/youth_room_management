import { useState } from 'react'

const fmt = (slug, pts) => `  '${slug}': ${JSON.stringify(pts).replace(/\],\[/g, '], [')},`

export default function HotspotEditorPanel({ draft, selected, setSelected, names, onReset }) {
  const [msg, setMsg] = useState('')

  const copy = async (text, label) => {
    try {
      await navigator.clipboard.writeText(text)
      setMsg(`${label} 복사됨`)
    } catch {
      setMsg('복사 실패: 아래 텍스트를 직접 선택해 복사하세요')
    }
  }
  const all = `export const HOTSPOTS = {\n${Object.entries(draft).map(([s, p]) => fmt(s, p)).join('\n')}\n}`

  return (
    <aside className="editor-panel">
      <h3>영역 편집 (개발용)</h3>
      <p className="hint">점을 끌어 이동 · Alt+클릭: 점 추가 · 점 더블클릭: 삭제. 편집 내용은 이 브라우저에 임시 저장됩니다.</p>
      <ul>
        {Object.keys(draft).map((slug) => (
          <li key={slug}>
            <button type="button" className={slug === selected ? 'is-on' : ''} onClick={() => setSelected(slug)}>
              {names[slug] ?? slug}
            </button>
          </li>
        ))}
      </ul>
      <div className="editor-actions">
        <button type="button" onClick={() => selected && copy(fmt(selected, draft[selected]), names[selected])} disabled={!selected}>
          선택 영역 복사
        </button>
        <button type="button" onClick={() => copy(all, '전체')}>전체 복사</button>
        <button type="button" onClick={onReset}>초기화</button>
      </div>
      {msg && <p className="hint">{msg}</p>}
      <textarea readOnly value={all} rows={6} onFocus={(e) => e.target.select()} />
    </aside>
  )
}
