import { supabase } from './supabase.js'

const BUCKET = 'item-photos'

// DB 오류를 사용자에게 보여줄 한국어 메시지로 바꾼다.
function fail(error) {
  if (error.code === 'P0001' || error.code === 'P0002') throw new Error(error.message)
  console.error(error)
  throw new Error('저장하지 못했어요. 잠시 후 다시 시도해 주세요.')
}
const check = ({ data, error }) => (error ? fail(error) : data)

export const photoUrl = (path) => (path ? supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl : null)

const toItem = (row, slugById) => ({
  id: row.id,
  slug: slugById[row.space_id],
  name: row.name,
  quantity: row.quantity,
  note: row.note ?? '',
  slot: row.slot ?? '',
  photoPath: row.photo_path,
  photo: photoUrl(row.photo_path),
})

export async function fetchAll() {
  const spaces = check(await supabase.from('spaces').select('id, slug, name, sort_order').order('sort_order'))
  const rows = check(await supabase.from('items').select('*').order('id'))
  const slugById = Object.fromEntries(spaces.map((s) => [s.id, s.slug]))
  return { spaces, items: rows.map((r) => toItem(r, slugById)) }
}

export async function uploadPhoto(file) {
  const ext = (file.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '')
  const path = `${crypto.randomUUID()}.${ext || 'jpg'}`
  const { error } = await supabase.storage.from(BUCKET).upload(path, file, { contentType: file.type })
  if (error) fail(error)
  return path
}

export const removePhoto = (path) => path && supabase.storage.from(BUCKET).remove([path])

export async function insertItem(spaceId, slug, { name, quantity, note, slot, photoPath }) {
  const row = check(
    await supabase.from('items').insert({ space_id: spaceId, name, quantity, note, slot: slot ?? '', photo_path: photoPath ?? null }).select().single(),
  )
  return toItem(row, { [spaceId]: slug })
}

export async function updateItemRow(id, slug, spaceId, patch) {
  const row = check(await supabase.from('items').update(patch).eq('id', id).select().single())
  return toItem(row, { [spaceId]: slug })
}

export async function deleteItemRow(id) {
  check(await supabase.from('items').delete().eq('id', id))
}

export const rpcAdjust = async (id, delta) => check(await supabase.rpc('adjust_stock', { p_item_id: id, p_delta: delta }))
export const rpcSet = async (id, value) => check(await supabase.rpc('set_stock', { p_item_id: id, p_value: value }))
