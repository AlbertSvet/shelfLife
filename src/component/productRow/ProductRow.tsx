// import './ProductRow.scss'
// import { getDaysLeft, formatDate, daysLabel } from '../../libs/dates'
// const ProductRow = ({ product, onDelete }) => {
//     const { name, expiryDate, department, storage, quantity, unit , id} = product;
    
//     const days = getDaysLeft(product.expiryDate)
//     return (
//         <div className="row row--soon">
//             <div className="row__main">
//             <b className="row__name">{name}</b>
//             <span className="row__place">{department}</span>
//             </div>
//             <div className="row__due"><strong>{formatDate(product.expiryDate)}</strong><small>{daysLabel(days)}</small></div>
//             <div>
//                 <button
//                 type="button"
//                 onClick={() => onDelete(id)}
//             >
//                 Delete
//             </button>
//             </div>
            
//         </div>
//     )
// }

// export default ProductRow


import './ProductRow.scss'
import { getDaysLeft, formatDate, daysLabel, getStatus } from '../../libs/dates'
import type { Product } from '../../store/productStore'

type Props = {
  product: Product
  onDelete: (id: string) => void
}

const ProductRow = ({ product, onDelete }: Props) => {
  const { id, name, expiryDate, department, storage, quantity, unit } = product

  const days = getDaysLeft(expiryDate)
  const status = getStatus(days)

  const big = status === 'expired' ? 'Expired' : formatDate(expiryDate)
  const small =
    status === 'expired'
      ? `${formatDate(expiryDate)} · ${-days} d ago`
      : daysLabel(days)

  return (
    <div className={`row row--${status}`}>
      <div className="row__main">
        <b className="row__name">{name}</b>
        <span className="row__place">
          {department} · {storage} · {quantity} {unit}
        </span>
      </div>

      <div className="row__due">
        <strong>{big}</strong>
        <small>{small}</small>
      </div>

      <button type="button" className="row__delete" onClick={() => onDelete(id)}>
        Delete
      </button>
    </div>
  )
}

export default ProductRow