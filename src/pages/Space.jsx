import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import ConfirmDialog from '../components/common/ConfirmDialog.jsx'
import ItemCard from '../components/items/ItemCard.jsx'
import ItemFormModal from '../components/items/ItemFormModal.jsx'
import { useItems } from '../lib/ItemsContext.jsx'
import { useToast } from '../components/common/Toast.jsx'

// 공간별 비품 목록과 추가·수정·삭제. 지금은 임시 저장소(메모리)를 쓴다.
export default function Space({ notFound }) {
  const { slug } = useParams()
  const { spaces, status, reload, items: allItems, addItem, updateItem, deleteItem } = useItems()
  const toast = useToast()
  const [form, setForm] = useState(null) // null | 'new' | item
  const [toDelete, setToDelete] = useState(null)
  const space = spaces.find((s) => s.slug === slug)

  if (status === 'loading') {
    return <main className="home"><p className="hint" style={{ textAlign: 'center' }}>불러오는 중…</p></main>
  }
  if (status === 'error') {
    return (
      <main className="home">
        <Link to="/" className="chip">← 메인으로</Link>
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
        <Link to="/" className="chip">← 메인으로</Link>
        <section className="map-card placeholder-card">
          <h1>찾을 수 없는 공간이에요</h1>
          <p>{slug ? `"${slug}"` : '이 주소'}에 해당하는 공간이 없습니다.</p>
        </section>
      </main>
    )
  }

  const items = allItems.filter((i) => i.slug === slug)
  // 칸(서랍)이 하나라도 지정된 공간은 칸별로 묶어 보여준다. 칸 미지정 비품은 맨 아래.
  const slots = [...new Set(items.map((i) => i.slot).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'ko', { numeric: true }))
  const groups = slots.length
    ? [...slots.map((name) => ({ name, list: items.filter((i) => i.slot === name) })), ...(items.some((i) => !i.slot) ? [{ name: '칸 미지정', list: items.filter((i) => !i.slot) }] : [])]
    : [{ name: null, list: items }]
  return (
    <main className="home space-page">
      <Link to="/" className="chip">← 메인으로</Link>
      <header className="home-head space-head">
        <h1>{space.name}</h1>
        <p>비품 {items.length}종</p>
        <button type="button" className="btn primary add-btn" onClick={() => setForm('new')}>+ 비품 추가</button>
      </header>
      {items.length === 0 ? (
        <section className="map-card placeholder-card">
          <p>아직 등록된 비품이 없어요.</p>
        </section>
      ) : (
        groups.map((g) => (
          <section key={g.name ?? 'all'}>
            {g.name && <h2 className="slot-title">{g.name} <small>{g.list.length}</small></h2>}
            <ul className="item-list">
              {g.list.map((item) => (
                <ItemCard key={item.id} item={item} onEdit={setForm} onDelete={setToDelete} />
              ))}
            </ul>
          </section>
        ))
      )}
      {form && (
        <ItemFormModal
          item={form === 'new' ? null : form}
          slots={slots}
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
