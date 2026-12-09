import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { MOCK_ITEMS } from '../mock/items.js'
import { MOCK_SPACES } from '../mock/spaces.js'
import { CABINETS } from '../config/cabinets.js'
import { cellsFromConfig, collides } from './cabinetGrid.js'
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
  const [cells, setCells] = useState(supabase ? [] : cellsFromConfig(CABINETS).map((c) => ({ ...c, readOnly: false })))
  const [status, setStatus] = useState(supabase ? 'loading' : 'ready') // loading | ready | error

  const load = useCallback(async () => {
    if (!supabase || !approved) return
    try {
      const data = await api.fetchAll()
      setSpaces(data.spaces)
      setItems(data.items)
      setCells(data.cells)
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
      setCells([])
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
    // 캐비넷 모양: DB에 칸이 있으면 그것을, 없으면(SQL 실행 전) 정적 설정을 읽기 전용으로 쓴다.
    const fallback = cellsFromConfig(CABINETS)
    const cabinetCells = (slug) => {
      const own = cells.filter((c) => c.slug === slug)
      return own.length || !supabase ? own : fallback.filter((c) => c.slug === slug)
    }
    const isCabinet = (slug) => !!CABINETS[slug] || cells.some((c) => c.slug === slug)
    const mockId = () => `mock-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
    return {
      spaces,
      items,
      cells,
      cabinetCells,
      isCabinet,
      status,
      reload: load,

      renameSpace: async (space, name) => {
        if (supabase) await api.renameSpaceRow(space.id, name)
        setSpaces((list) => list.map((s) => (s.id === space.id ? { ...s, name } : s)))
      },

      // 캐비넷 칸: c = { key, desc, row, col, rowSpan, colSpan }
      addCell: async (slug, c) => {
        const full = { rowSpan: 1, colSpan: 1, desc: '', ...c }
        if (collides(cells.filter((o) => o.slug === slug), { ...full, id: null })) throw new Error('그 자리에는 칸을 만들 수 없어요.')
        const cell = supabase ? await api.insertCell(spaceOf(slug).id, slug, full) : { ...full, id: mockId(), slug }
        setCells((list) => [...list, cell])
      },
      // patch: { key?, desc?, row?, col?, rowSpan?, colSpan? } — 이름이 바뀌면 그 칸의 비품 칸 글자도 같이 바뀐다.
      updateCell: async (cell, patch) => {
        const next = { ...cell, ...patch }
        if (collides(cells.filter((o) => o.slug === cell.slug), next)) throw new Error('다른 칸과 겹치거나 캐비넷 폭을 넘어요.')
        if (patch.key !== undefined && patch.key !== cell.key) {
          if (!patch.key.trim()) throw new Error('칸 이름을 입력해 주세요.')
          if (cells.some((o) => o.slug === cell.slug && o.id !== cell.id && o.key === patch.key.trim())) throw new Error('같은 이름의 칸이 이미 있어요.')
          next.key = patch.key.trim()
          if (supabase) await api.renameCellRpc(cell.id, next.key)
        }
        const layout = {}
        if (patch.desc !== undefined) layout.description = patch.desc
        if (patch.row !== undefined) layout.row_idx = patch.row
        if (patch.col !== undefined) layout.col_idx = patch.col
        if (patch.rowSpan !== undefined) layout.row_span = patch.rowSpan
        if (patch.colSpan !== undefined) layout.col_span = patch.colSpan
        if (supabase && Object.keys(layout).length) await api.updateCellRow(cell.id, layout)
        setCells((list) => list.map((o) => (o.id === cell.id ? next : o)))
        if (next.key !== cell.key) {
          const fix = (slot) => (slot === cell.key || slot.startsWith(`${cell.key} `) ? next.key + slot.slice(cell.key.length) : slot)
          setItems((list) => list.map((i) => (i.slug === cell.slug ? { ...i, slot: fix(i.slot) } : i)))
        }
      },
      deleteCell: async (cell) => {
        if (supabase) await api.deleteCellRow(cell.id)
        setCells((list) => list.filter((o) => o.id !== cell.id))
      },

      // data: { name, quantity, note, photo(미리보기/기존 URL 또는 null), photoFile(새 파일) }
      addItem: async (slug, data) => {
        if (!supabase) {
          setItems((list) => [...list, { id: Date.now(), slug, photo: data.photo, name: data.name, quantity: data.quantity, note: data.note, slot: data.slot ?? '', tags: data.tags ?? [] }])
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
        if (!supabase) return patch(item.id, { name: data.name, quantity: data.quantity, note: data.note, slot: data.slot ?? '', tags: data.tags ?? [], photo: data.photo })
        let photoPath = item.photoPath ?? null
        const oldPath = photoPath
        if (data.photoFile) photoPath = await api.uploadPhoto(data.photoFile)
        else if (!data.photo) photoPath = null
        try {
          // 수량은 재고 조절 함수가 맡으므로 여기서는 이름·메모·사진만 바꾼다. 수량이 달라졌으면 set_stock으로 따로 반영.
          let updated = await api.updateItemRow(item.id, item.slug, spaceOf(item.slug).id, { name: data.name, note: data.note, slot: data.slot ?? '', tags: data.tags ?? [], photo_path: photoPath })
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
  }, [spaces, items, cells, status, load])

  return <ItemsContext.Provider value={value}>{children}</ItemsContext.Provider>
}

export const useItems = () => useContext(ItemsContext)
