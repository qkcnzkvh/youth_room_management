import { createClient } from '@supabase/supabase-js'

// .env.local 의 값으로 연결한다. 값이 없으면 null → 앱은 임시 데이터(mock)로 동작한다.
// 주소 끝의 /rest/v1/ 같은 경로가 붙어 있어도 기본 주소만 쓴다.
const rawUrl = import.meta.env.VITE_SUPABASE_URL?.trim()
const key = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim()
const url = rawUrl ? new URL(rawUrl).origin : ''

export const supabase = url && key ? createClient(url, key) : null
