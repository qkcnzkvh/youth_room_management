import { useToast } from '../common/Toast.jsx'
import { useItems } from '../../lib/ItemsContext.jsx'
import { orderTags } from '../../lib/tags.js'
import StockStepper from './StockStepper.jsx'

// 비품 카드: 사진(없으면 자리표시), 이름, 이름 줄 오른쪽에 수량, 그 아래 ▲▼ 조절(즉시 저장), 같은 줄 왼쪽에 수정/삭제.
export default function ItemCard({ item, onEdit, onDelete, highlight }) {
  const { adjustStock, setStock } = useItems()
  const toast = useToast()
  return (
    <li className={`item-card${highlight ? ' found' : ''}`} id={`item-${item.id}`}>
      <div className="item-photo" aria-hidden="true">
        {item.photo ? <img src={item.photo} alt="" /> : <span>📦</span>}
      </div>
      <div className="item-info">
        <strong>{item.name}</strong>
        {item.tags?.length > 0 && <span className="tag-row">{orderTags(item.tags).map((t) => <span key={t} className="tag">{t}</span>)}</span>}
        {item.note && <small>{item.note}</small>}
      </div>
      <StockStepper
        quantity={item.quantity}
        name={item.name}
        onAdjust={(d) => adjustStock(item.id, d)}
        onSet={(v) => setStock(item.id, v)}
        onResult={toast}
      />
      <div className="item-actions">
        <button type="button" aria-label={`${item.name} 수정`} onClick={() => onEdit(item)}>✏️</button>
        <button type="button" aria-label={`${item.name} 삭제`} onClick={() => onDelete(item)}>🗑️</button>
      </div>
    </li>
  )
}
