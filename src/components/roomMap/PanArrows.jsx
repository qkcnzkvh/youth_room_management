import { useCallback, useEffect, useState } from 'react'

// 일러스트가 화면보다 넓을 때만 나타나는 좌우 이동 화살표. 스와이프는 스크롤 영역이 기본으로 처리한다.
export default function PanArrows({ scrollerRef }) {
  const [state, setState] = useState({ left: false, right: false })

  const update = useCallback(() => {
    const el = scrollerRef.current
    if (!el) return
    setState({
      left: el.scrollLeft > 4,
      right: el.scrollLeft < el.scrollWidth - el.clientWidth - 4,
    })
  }, [scrollerRef])

  useEffect(() => {
    const el = scrollerRef.current
    if (!el) return
    update()
    el.addEventListener('scroll', update, { passive: true })
    const ro = new ResizeObserver(update)
    ro.observe(el)
    return () => {
      el.removeEventListener('scroll', update)
      ro.disconnect()
    }
  }, [scrollerRef, update])

  const pan = (dir) => {
    const el = scrollerRef.current
    el.scrollBy({ left: dir * el.clientWidth * 0.7, behavior: 'smooth' })
  }

  return (
    <>
      {state.left && (
        <button type="button" className="pan-arrow left" aria-label="왼쪽으로 이동" onClick={() => pan(-1)}>‹</button>
      )}
      {state.right && (
        <button type="button" className="pan-arrow right" aria-label="오른쪽으로 이동" onClick={() => pan(1)}>›</button>
      )}
    </>
  )
}
