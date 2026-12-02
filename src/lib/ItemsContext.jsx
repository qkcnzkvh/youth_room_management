import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { MOCK_ITEMS } from '../mock/items.js'
import { MOCK_SPACES } from '../mock/spaces.js'
import * as api from './api.js'
import { useAuth } from './auth.jsx'
import { supabase } from './supabase.js'

// 공간·비품 데이터. Supabase가 설정되어 있으면 DB를, 아니면 임시 데이터(mock, 메모리)를 쓴다.
const ItemsContext = createContext(null)

async function mockLatency() {
  await new Promise((r) => setTimeout(r, 500))
  if (new URLSearchParams(location.search).has('fail')) throw new Error('저장하지 못했어요. 다시 시도해 주세요.')
}

export function ItemsProvider({ children }) {
  const { profile } = useAuth()
  const approved = profile?.status === 'approved'
  const [spaces, setSpaces] = useState(supabase ? [] : MOCK_SPACES)
  const [items, setItems] = useState(supabase ? [] : MOCK_ITEMS)
  const [status, setStatus] = useState(supabase ? 'loading' : 'ready') // loading | ready | error

  const load = useCallback(async () => {
    if (!supabase || !approved) return
    try {
      const data = await api.fetchAll()
      setSpaces(data.spaces)
      setItems(data.items)
      setStatus('ready')
    } catch (e) {
      console.error(e)
      setStatus((s) => (s === 'ready' ? s : 'error')) // 이미 불러온 뒤의 재조회 실패는 화면을 유지
    }
  }, [approved])

  // 처음 한 번 + 다른 사람이 바꿨을 수 있으니 탭으로 돌아올 때 다시 불러온다.
  useEffect(() => {
    if (supabase && !approved) { // 로그아웃·미승인 상태에서는 이전 사용자의 데이터를 비운다
      setSpaces([])
      setItems([])
      setStatus('loading')
    }
    load()
    const onVisible = () => document.visibilityState === 'visible' && load()
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [load, approved])

  const patch = (id, fields) => setItems((list) => list.map((i) => (i.id === id ? { ...i, ...fields } : i)))

  const value = useMemo(() => {
    const spaceOf = (slug) => spaces.find((s) => s.slug === slug)
    return {
      spaces,
      items,
      status,
      reload: load,

      // data: { name, quantity, note, photo(미리보기/기존 URL 또는 null), photoFile(새 파일) }
      addItem: async (slug, data) => {
        if (!supabase) {
          setItems((list) => [...list, { id: Date.now(), slug, photo: data.photo, name: data.name, quantity: data.quantity, note: data.note, slot: data.slot ?? '' }])
          return
        }
        const photoPath = data.photoFile ? await api.uploadPhoto(data.photoFile) : null
        try {
          const item = await api.insertItem(spaceOf(slug).id, slug, { ...data, photoPath })
          setItems((list) => [...list, item])
        } catch (e) {
          api.removePhoto(photoPath)
          throw e
        }
      },
      updateItem: async (item, data) => {
        if (!supabase) return patch(item.id, { name: data.name, quantity: data.quantity, note: data.note, slot: data.slot ?? '', photo: data.photo })
        let photoPath = item.photoPath ?? null
        const oldPath = photoPath
        if (data.photoFile) photoPath = await api.uploadPhoto(data.photoFile)
        else if (!data.photo) photoPath = null
        try {
          // 수량은 재고 조절 함수가 맡으므로 여기서는 이름·메모·사진만 바꾼다. 수량이 달라졌으면 set_stock으로 따로 반영.
          let updated = await api.updateItemRow(item.id, item.slug, spaceOf(item.slug).id, { name: data.name, note: data.note, slot: data.slot ?? '', photo_path: photoPath })
          if (data.quantity !== item.quantity) updated = { ...updated, quantity: await api.rpcSet(item.id, data.quantity) }
          setItems((list) => list.map((i) => (i.id === item.id ? updated : i)))
          if (oldPath && oldPath !== photoPath) api.removePhoto(oldPath)
        } catch (e) {
          if (photoPath && photoPath !== oldPath) api.removePhoto(photoPath)
          throw e
        }
      },
      deleteItem: async (item) => {
        if (supabase) {
          await api.deleteItemRow(item.id)
          api.removePhoto(item.photoPath)
        }
        setItems((list) => list.filter((i) => i.id !== item.id))
      },

      // 재고: DB 함수가 quantity = quantity + delta 를 처리하고 새 수량을 돌려준다.
      adjustStock: async (id, delta) => {
        if (!supabase) {
          await mockLatency()
          return patch(id, { quantity: Math.max(0, items.find((i) => i.id === id).quantity + delta) })
        }
        patch(id, { quantity: await api.rpcAdjust(id, delta) })
      },
      setStock: async (id, value) => {
        if (!supabase) {
          await mockLatency()
          if (!Number.isInteger(value) || value < 0) throw new Error('수량은 0 이상의 정수여야 해요.')
          return patch(id, { quantity: value })
        }
        patch(id, { quantity: await api.rpcSet(id, value) })
      },
    }
  }, [spaces, items, status, load])

  return <ItemsContext.Provider value={value}>{children}</ItemsContext.Provider>
}

export const useItems = () => useContext(ItemsContext)
