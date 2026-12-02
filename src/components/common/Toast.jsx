import { createContext, useCallback, useContext, useRef, useState } from 'react'

// 성공/실패 알림. useToast()가 돌려주는 함수로 호출: toast('저장됨', 'ok' | 'error')
const ToastContext = createContext(() => {})

export function ToastProvider({ children }) {
  const [toast, setToast] = useState(null)
  const timer = useRef(null)

  const show = useCallback((message, type = 'ok') => {
    clearTimeout(timer.current)
    setToast({ message, type, key: Date.now() })
    timer.current = setTimeout(() => setToast(null), 2200)
  }, [])

  return (
    <ToastContext.Provider value={show}>
      {children}
      <div className="toast-region" role="status" aria-live="polite">
        {toast && (
          <div key={toast.key} className={`toast ${toast.type}`}>
            {toast.type === 'ok' ? '✓ ' : '⚠ '}
            {toast.message}
          </div>
        )}
      </div>
    </ToastContext.Provider>
  )
}

export const useToast = () => useContext(ToastContext)
