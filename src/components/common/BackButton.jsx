import { Link } from 'react-router-dom'

// 둥근 뒤로가기 화살표 버튼
export default function BackButton({ to = '/', label = '뒤로 가기' }) {
  return (
    <Link to={to} className="back-btn" aria-label={label} title={label}>
      <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
    </Link>
  )
}
