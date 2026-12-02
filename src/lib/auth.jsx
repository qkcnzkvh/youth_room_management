import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { supabase } from './supabase.js'

// 로그인은 "이름 + 숫자 4자리". Supabase Auth는 이메일/비밀번호(6자 이상)가 필요하므로
// 이름은 해시로 가짜 이메일을 만들고, 4자리는 고정 접미사를 붙여 비밀번호로 쓴다. (메일은 발송되지 않는다)
const normalize = (name) => name.normalize('NFC').trim()
async function toEmail(name) {
  const bytes = new TextEncoder().encode(normalize(name))
  const hash = await crypto.subtle.digest('SHA-256', bytes)
  const hex = [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, '0')).join('')
  return `u${hex.slice(0, 32)}@youth-room.com`
}
const toPassword = (pin) => `${pin}-youth`

export function validate(name, pin) {
  if (!normalize(name)) return '이름을 입력해 주세요.'
  if (normalize(name).length > 20) return '이름은 20자 이하로 입력해 주세요.'
  if (!/^\d{4}$/.test(pin)) return '비밀번호는 숫자 4자리여야 해요.'
  return ''
}

function friendly(error) {
  const msg = error.message || ''
  if (/already registered|already been registered/i.test(msg)) return '이미 사용 중인 이름이에요.'
  if (/invalid login/i.test(msg)) return '이름 또는 비밀번호가 맞지 않아요.'
  if (/rate limit|too many/i.test(msg)) return '시도가 너무 많아요. 잠시 뒤 다시 해 주세요.'
  console.error(error)
  return '처리하지 못했어요. 잠시 뒤 다시 시도해 주세요.'
}

const AuthContext = createContext({ enabled: false })

export function AuthProvider({ children }) {
  const [session, setSession] = useState(undefined) // undefined = 확인 중
  const [profile, setProfile] = useState(null)
  const [profileLoading, setProfileLoading] = useState(false)
  const userId = session?.user?.id

  useEffect(() => {
    if (!supabase) return
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase.auth.onAuthStateChange((_event, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])

  const refreshProfile = useCallback(async () => {
    if (!supabase || !userId) return setProfile(null)
    setProfileLoading(true)
    const { data, error } = await supabase.from('profiles').select('*').eq('id', userId).maybeSingle()
    if (error) console.error(error)
    setProfile(data ?? null)
    setProfileLoading(false)
  }, [userId])

  useEffect(() => {
    refreshProfile()
  }, [refreshProfile])

  useEffect(() => {
    if (!supabase) return
    const onVisible = () => document.visibilityState === 'visible' && refreshProfile()
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [refreshProfile])

  const value = useMemo(
    () => ({
      enabled: !!supabase,
      loading: !!supabase && (session === undefined || (!!userId && profileLoading && !profile)),
      session,
      profile,
      isAdmin: profile?.status === 'approved' && profile?.role === 'admin',
      refreshProfile,
      signIn: async (name, pin) => {
        const err = validate(name, pin)
        if (err) throw new Error(err)
        const { error } = await supabase.auth.signInWithPassword({ email: await toEmail(name), password: toPassword(pin) })
        if (error) throw new Error(friendly(error))
      },
      signUp: async (name, pin) => {
        const err = validate(name, pin)
        if (err) throw new Error(err)
        const { data, error } = await supabase.auth.signUp({
          email: await toEmail(name),
          password: toPassword(pin),
          options: { data: { name: normalize(name) } },
        })
        if (error) throw new Error(friendly(error))
        if (!data.session) throw new Error('가입은 됐지만 로그인되지 않았어요. 관리자에게 문의해 주세요.')
      },
      signOut: () => supabase.auth.signOut(),
    }),
    [session, profile, profileLoading, userId, refreshProfile],
  )
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export const useAuth = () => useContext(AuthContext)
