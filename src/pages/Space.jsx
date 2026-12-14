import { useEffect, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import BackButton from '../components/common/BackButton.jsx'
import ScrollTopButton from '../components/common/ScrollTopButton.jsx'
import CabinetView from '../components/cabinet/CabinetView.jsx'
import { inCell } from '../config/cabinets.js'
import EditableTitle from '../components/common/EditableTitle.jsx'
import NameDialog from '../components/common/NameDialog.jsx'
import { positionLabels, sortCells } from '../lib/cabinetGrid.js'
import { useAuth } from '../lib/auth.jsx'
import { supabase } from '../lib/supabase.js'
import ConfirmDialog from '../components/common/ConfirmDialog.jsx'
import ItemCard from '../components/items/ItemCard.jsx'
import ItemFormModal from '../components/items/ItemFormModal.jsx'
import { compareByTags, compareTags, orderTags } from '../lib/tags.js'
import { useItems } from '../lib/ItemsContext.jsx'
import { useToast } from '../components/common/Toast.jsx'

// 공간별 비품 목록과 추가·수정·삭제.
// 캐비넷 공간(CABINETS)은 /space/:slug 에서 캐비넷 모양을 먼저 보여주고, /space/:slug/:cell 에서 그 칸의 비품을 보여준다.
export default function Space({ notFound }) {
  const { slug, cell } = useParams()
  const [params] = useSearchParams()
  const foundId = params.get('item') // 메인 검색에서 넘어온 비품
  const { spaces, status, reload, items: allItems, addItem, updateItem, deleteItem, isCabinet, cabinetCells, renameSpace, addCell, updateCell, deleteCell } = useItems()
  const { isAdmin } = useAuth()
  const navigate = useNavigate()
  const canEdit = isAdmin || !supabase // 임시 데이터 모드에서는 누구나(시험용)
  const [layoutEdit, setLayoutEdit] = useState(false)
  const [newCellAt, setNewCellAt] = useState(null) // { row, col }
  const [cellToDelete, setCellToDelete] = useState(null)
  const toast = useToast()
  const [form, setForm] = useState(null) // null | 'new' | item
  const [toDelete, setToDelete] = useState(null)
  const [sortBy, setSortBy] = useState('name') // name | tag
  const space = spaces.find((s) => s.slug === slug)
  useEffect(() => {
    if (foundId) document.getElementById(`item-${foundId}`)?.scrollIntoView({ block: 'center', behavior: 'smooth' })
  }, [foundId, status, allItems.length])

  if (status === 'loading') {
    return <main className="home"><p className="hint" style={{ textAlign: 'center' }}>불러오는 중…</p></main>
  }
  if (status === 'error') {
    return (
      <main className="home">
        <BackButton to="/" label="메인으로" />
        <section className="map-card placeholder-card">
          <h1>불러오지 못했어요</h1>
          <p>네트워크나 설정을 확인한 뒤 다시 시도해 주세요.</p>
          <button type="button" className="btn primary" onClick={reload}>다시 불러오기</button>
        </section>
      </main>
    )
  }
  if (notFound || !space) {
    return (
      <main className="home">
        <BackButton to="/" label="메인으로" />
        <section className="map-card placeholder-card">
          <h1>찾을 수 없는 공간이에요</h1>
          <p>{slug ? `"${slug}"` : '이 주소'}에 해당하는 공간이 없습니다.</p>
        </section>
      </main>
    )
  }

  const byName = (a, b) => a.name.localeCompare(b.name, 'ko', { numeric: true })
  const items = allItems.filter((i) => i.slug === slug).sort(byName) // 기본은 가나다 순
  const cabinet = isCabinet(slug) ? sortCells(cabinetCells(slug)) : null
  const cellKeys = cabinet ?? []
  const cellInfo = cell && cell !== '__none' ? cellKeys.find((c) => c.key === cell) : null
  const inCabinetOverview = cabinet && !cell && (cabinet.length > 0 || layoutEdit) // 칸이 아직 없으면 평소처럼 비품 목록
  // 캐비넷 안의 한 칸: 그 칸 비품만. 그 외 공간: 칸 이름이 있으면 칸별 묶음.
  const shown = !cabinet || !cell
    ? items
    : cell === '__none'
      ? items.filter((i) => !cellKeys.some((c) => inCell(i.slot, c.key)))
      : items.filter((i) => inCell(i.slot, cell))
  const slots = [...new Set(items.map((i) => i.slot).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'ko', { numeric: true }))
  const allTags = [...new Set(allItems.flatMap((i) => i.tags ?? []))].sort(compareTags)
  const tagSort = sortBy === 'tag' && allTags.length > 0
  const useGroups = !tagSort && !(cabinet && cabinet.length > 0) && slots.length > 0
  const primary = (i) => orderTags(i.tags)[0] // 팀 태그가 있으면 팀이 묶음 기준, 묶음 안은 나머지 태그 → 이름순
  const tagGroups = tagSort
    ? [...new Set(shown.map(primary).filter(Boolean))].sort(compareTags).map((t) => ({ name: `#${t}`, list: shown.filter((i) => primary(i) === t).sort(compareByTags) }))
    : []
  const groups = tagSort
    ? [...tagGroups, ...(shown.some((i) => !i.tags?.length) ? [{ name: '태그 없음', list: shown.filter((i) => !i.tags?.length) }] : [])]
    : useGroups
    ? [...slots.map((name) => ({ name, list: shown.filter((i) => i.slot === name) })), ...(shown.some((i) => !i.slot) ? [{ name: '칸 미지정', list: shown.filter((i) => !i.slot) }] : [])]
    : [{ name: null, list: shown }]
  const defaultSlot = cell && cell !== '__none' ? (shown[0]?.slot || cell) : ''
  const layoutEditable = canEdit && !!cabinet && !cell && !cabinet[0]?.readOnly
  const run = async (fn, okMsg) => {
    try { await fn(); if (okMsg) toast(okMsg) } catch (e) { toast(e.message || '저장하지 못했어요.', 'error'); throw e }
  }
  const title = cell ? (cell === '__none' ? '칸 미지정' : cell) : space.name
  const cellPos = cellInfo ? positionLabels(cellKeys)[cellInfo.id] : null
  return (
    <main className="home space-page">
      <BackButton to={cell ? `/space/${slug}` : '/'} label={cell ? `${space.name}로` : '메인으로'} />
      <header className="home-head space-head">
        <div className="title-row">
        <EditableTitle
          key={title}
          value={title}
          canEdit={canEdit && cell !== '__none' && !(cell && cellInfo?.readOnly)}
          onSave={(name) => run(async () => {
            if (cell) {
              await updateCell(cellInfo, { key: name })
              navigate(`/space/${slug}/${encodeURIComponent(name)}`, { replace: true })
            } else {
              await renameSpace(space, name)
            }
          }, `"${name}"(으)로 바꿨어요`)}
        />
        {layoutEditable && (
          <button type="button" className={`btn edit-layout${layoutEdit ? ' primary' : ''}`} onClick={() => setLayoutEdit((v) => !v)}>
            {layoutEdit ? '완료' : '배치 바꾸기'}
          </button>
        )}
        </div>
        {cell ? (
          <p>
            {space.name}
            {cellPos && ` · ${cellPos}`}
            {` · 비품 ${shown.length}종`}
          </p>
        ) : (
          <p>{`비품 ${items.length}종`}</p>
        )}
        {!inCabinetOverview && <button type="button" className="btn primary add-btn" onClick={() => setForm('new')}>+ 비품 추가</button>}
      </header>
      {inCabinetOverview && <CabinetView
          slug={slug}
          cells={cabinet}
          items={items}
          editing={layoutEdit && layoutEditable}
          onAddAt={(row, col) => setNewCellAt({ row, col })}
          onResize={(c, patch) => run(() => updateCell(c, patch)).catch(() => {})}
          onDelete={setCellToDelete}
        />}
      {!inCabinetOverview && allTags.length > 0 && shown.length > 0 && (
        <div className="sort-bar" role="group" aria-label="정렬">
          <span>정렬</span>
          <button type="button" className={`tag-chip${!tagSort ? ' on' : ''}`} aria-pressed={!tagSort} onClick={() => setSortBy('name')}>이름순</button>
          <button type="button" className={`tag-chip${tagSort ? ' on' : ''}`} aria-pressed={tagSort} onClick={() => setSortBy('tag')}>태그별</button>
        </div>
      )}
      {!inCabinetOverview && (shown.length === 0 ? (
        <section className="map-card placeholder-card">
          <p>아직 등록된 비품이 없어요.</p>
        </section>
      ) : (
        groups.map((g) => (
          <section key={g.name ?? 'all'}>
            {g.name && <h2 className="slot-title">{g.name} <small>{g.list.length}</small></h2>}
            <ul className="item-list">
              {g.list.map((item) => (
                <ItemCard key={item.id} item={item} highlight={String(item.id) === foundId} onEdit={setForm} onDelete={setToDelete} />
              ))}
            </ul>
          </section>
        ))
      ))}
      {!inCabinetOverview && <ScrollTopButton />}
      {form && (
        <ItemFormModal
          item={form === 'new' ? null : form}
          slots={slots}
          cells={cellKeys}
          allTags={allTags}
          defaultSlot={defaultSlot}
          onCancel={() => setForm(null)}
          onSubmit={async (data) => {
            try {
              if (form === 'new') await addItem(slug, data)
              else await updateItem(form, data)
              toast(form === 'new' ? '비품을 추가했어요' : '저장했어요')
              setForm(null)
            } catch (e) {
              toast(e.message, 'error') // 실패하면 폼을 열어 둬서 입력을 잃지 않게 한다
            }
          }}
        />
      )}
      {newCellAt && (
        <NameDialog
          title="새 칸 만들기"
          label="칸 이름"
          onCancel={() => setNewCellAt(null)}
          onSubmit={async (name) => {
            try {
              await run(() => addCell(slug, { key: name, ...newCellAt }), `"${name}" 칸을 만들었어요`)
              setNewCellAt(null)
            } catch { /* 안내는 run 이 띄움 */ }
          }}
        />
      )}
      {cellToDelete && (
        <ConfirmDialog
          title="칸 삭제"
          message={`"${cellToDelete.key}" 칸을 없앨까요? 그 칸의 비품은 지워지지 않고 "칸 미지정"으로 옮겨져요.`}
          onCancel={() => setCellToDelete(null)}
          onConfirm={async () => {
            try { await run(() => deleteCell(cellToDelete), '칸을 삭제했어요') } catch { /* 안내는 run 이 띄움 */ }
            setCellToDelete(null)
          }}
        />
      )}
      {toDelete && (
        <ConfirmDialog
          title="비품 삭제"
          message={`"${toDelete.name}"을(를) 삭제할까요? 되돌릴 수 없어요.`}
          onCancel={() => setToDelete(null)}
          onConfirm={async () => {
            try {
              await deleteItem(toDelete)
              toast('삭제했어요')
            } catch (e) {
              toast(e.message, 'error')
            }
            setToDelete(null)
          }}
        />
      )}
    </main>
  )
}
