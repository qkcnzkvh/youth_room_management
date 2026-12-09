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
  tags: row.tags ?? [],
  photoPath: row.photo_path,
  photo: photoUrl(row.photo_path),
})

const toCell = (row, slugById) => ({
  id: row.id,
  slug: slugById[row.space_id],
  key: row.name,
  desc: row.description ?? '',
  row: row.row_idx,
  col: row.col_idx,
  rowSpan: row.row_span,
  colSpan: row.col_span,
})

export async function fetchAll() {
  const spaces = check(await supabase.from('spaces').select('id, slug, name, sort_order').order('sort_order'))
  const rows = check(await supabase.from('items').select('*').order('id'))
  const slugById = Object.fromEntries(spaces.map((s) => [s.id, s.slug]))
  // 칸 테이블(cabinet_cells.sql)을 아직 만들지 않았어도 앱이 멈추지 않게, 실패하면 빈 목록으로 둔다.
  const { data: cellRows, error } = await supabase.from('cabinet_cells').select('*')
  if (error) console.warn('cabinet_cells를 불러오지 못했어요(SQL 미실행?):', error.message)
  return { spaces, items: rows.map((r) => toItem(r, slugById)), cells: (cellRows ?? []).map((r) => toCell(r, slugById)) }
}

export async function renameSpaceRow(id, name) {
  check(await supabase.from('spaces').update({ name }).eq('id', id))
}

export async function insertCell(spaceId, slug, c) {
  const row = check(
    await supabase.from('cabinet_cells').insert({ space_id: spaceId, name: c.key, description: c.desc ?? '', row_idx: c.row, col_idx: c.col, row_span: c.rowSpan ?? 1, col_span: c.colSpan ?? 1 }).select().single(),
  )
  return toCell(row, { [spaceId]: slug })
}

export async function updateCellRow(id, patch) {
  check(await supabase.from('cabinet_cells').update(patch).eq('id', id))
}
export const renameCellRpc = async (id, name) => check(await supabase.rpc('rename_cabinet_cell', { p_id: id, p_name: name }))
export const deleteCellRow = async (id) => check(await supabase.from('cabinet_cells').delete().eq('id', id))

const MAX_SIDE = 1024
const JPEG_QUALITY = 0.8

// 긴 변을 MAX_SIDE 이하로 줄여 JPEG로 다시 저장한다. 실패하거나 더 커지면 원본을 그대로 쓴다.
async function shrinkImage(file) {
  try {
    const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' })
    const scale = Math.min(1, MAX_SIDE / Math.max(bmp.width, bmp.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(bmp.width * scale)
    canvas.height = Math.round(bmp.height * scale)
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.drawImage(bmp, 0, 0, canvas.width, canvas.height)
    bmp.close?.()
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', JPEG_QUALITY))
    if (blob && blob.size < file.size) return { body: blob, type: 'image/jpeg', ext: 'jpg' }
  } catch {
    // 브라우저가 못 읽는 형식이면 원본 업로드
  }
  const ext = (file.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '')
  return { body: file, type: file.type, ext: ext || 'jpg' }
}

export async function uploadPhoto(file) {
  const { body, type, ext } = await shrinkImage(file)
  const path = `${crypto.randomUUID()}.${ext}`
  const { error } = await supabase.storage.from(BUCKET).upload(path, body, { contentType: type })
  if (error) fail(error)
  return path
}

export const removePhoto = (path) => path && supabase.storage.from(BUCKET).remove([path])

export async function insertItem(spaceId, slug, { name, quantity, note, slot, tags, photoPath }) {
  const row = check(
    await supabase.from('items').insert({ space_id: spaceId, name, quantity, note, slot: slot ?? '', tags: tags ?? [], photo_path: photoPath ?? null }).select().single(),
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
