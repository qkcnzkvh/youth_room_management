import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import RoomMap from '../components/roomMap/RoomMap.jsx'
import HotspotLayer from '../components/roomMap/HotspotLayer.jsx'
import HotspotLabel from '../components/roomMap/HotspotLabel.jsx'
import HotspotEditorLayer from '../components/roomMap/HotspotEditor.jsx'
import HotspotEditorPanel from '../components/roomMap/HotspotEditorPanel.jsx'
import { HOTSPOTS } from '../config/hotspots.js'
import { centroid } from '../components/roomMap/geometry.js'
import { useItems } from '../lib/ItemsContext.jsx'

const DRAFT_KEY = 'hotspot-draft-v1'
const loadDraft = () => {
  try {
    return JSON.parse(localStorage.getItem(DRAFT_KEY)) ?? HOTSPOTS
  } catch {
    return HOTSPOTS
  }
}

export default function Home() {
  const navigate = useNavigate()
  const { spaces } = useItems()
  const [editMode, setEditMode] = useState(false)
  const [showOutlines, setShowOutlines] = useState(false)
  const [draft, setDraft] = useState(loadDraft)
  const [selected, setSelected] = useState(null)
  const [hover, setHover] = useState(null)
  const [touched, setTouched] = useState(null)
  const labelSlug = touched ?? hover

  const names = useMemo(() => Object.fromEntries(spaces.map((s) => [s.slug, s.name])), [spaces])
  const [zoomTo, setZoomTo] = useState(null)
  const timer = useRef(null)
  useEffect(() => () => clearTimeout(timer.current), [])
  // 눌린 공간 쪽으로 카메라가 다가가듯 확대한 뒤 이동한다(움직임 줄이기 설정이면 바로 이동).
  const goto = (slug) => {
    if (timer.current) return
    const pts = HOTSPOTS[slug]
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    if (!pts || reduce || editMode) return navigate(`/space/${slug}`)
    setTouched(null)
    setHover(null)
    setZoomTo(centroid(pts))
    timer.current = setTimeout(() => {
      timer.current = null
      navigate(`/space/${slug}`)
    }, 300)
  }

  useEffect(() => {
    if (!editMode) return
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(draft))
    } catch {
      /* 저장 실패는 무시 */
    }
  }, [draft, editMode])

  const reset = () => {
    setDraft(HOTSPOTS)
    try {
      localStorage.removeItem(DRAFT_KEY)
    } catch {
      /* 무시 */
    }
  }

  return (
    <main className="home">
      <header className="home-head">
        <h1>
          {import.meta.env.VITE_APP_TITLE} <span aria-hidden="true">🏡</span>
        </h1>
        <p>공간을 눌러 비품을 확인해 보세요</p>
      </header>

      <section className="map-card">
        <RoomMap
          zoomTo={zoomTo}
          onBackgroundClick={() => setTouched(null)}
          overlay={
            !editMode && labelSlug && HOTSPOTS[labelSlug] ? (
              <HotspotLabel points={HOTSPOTS[labelSlug]} name={names[labelSlug] ?? labelSlug} withButton={touched === labelSlug} onGo={() => goto(labelSlug)} />
            ) : null
          }
        >
          {editMode ? (
            <HotspotEditorLayer draft={draft} setDraft={setDraft} selected={selected} setSelected={setSelected} names={names} />
          ) : (
            <HotspotLayer
              hotspots={HOTSPOTS}
              names={names}
              activeSlug={labelSlug}
              touchedSlug={touched}
              onHover={setHover}
              onTouchSelect={setTouched}
              onNavigate={goto}
              showOutlines={showOutlines}
            />
          )}
        </RoomMap>
      </section>

      <nav className="chips" aria-label="공간 목록">
        {spaces.map((s) => (
          <button key={s.slug} type="button" className="chip" onClick={() => goto(s.slug)}>
            {s.name}
          </button>
        ))}
      </nav>

      {import.meta.env.DEV && (
        <div className="dev-tools">
          <label>
            <input type="checkbox" checked={showOutlines} onChange={(e) => setShowOutlines(e.target.checked)} /> 영역 윤곽 보기
          </label>
          <button type="button" className="chip" onClick={() => setEditMode((v) => !v)}>
            {editMode ? '편집 끝내기' : '영역 편집 모드'}
          </button>
        </div>
      )}
      {import.meta.env.DEV && editMode && (
        <HotspotEditorPanel draft={draft} selected={selected} setSelected={setSelected} names={names} onReset={reset} />
      )}
    </main>
  )
}
