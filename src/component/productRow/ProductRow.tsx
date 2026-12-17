
import './ProductRow.scss'
import { getDaysLeft, formatDate, daysLabel, getStatus } from '../../libs/dates'
import type { Product } from '../../store/productStore'
import { useState } from 'react'
type Props = {
  product: Product
  onDelete: (id: string) => void
  onClose: (
    id: string,
    status: 'used' | 'wasted',
    reason: string | null
  ) => Promise<void>
}

const ProductRow = ({ product, onDelete, onClose }: Props) => {
  const [showWasteOptions, setShowWasteOptions] = useState(false)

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

      <div className="row__actions">
          <button
            type="button"
            onClick={() => onClose(id, 'used', null)}
          >
            Used
          </button>

          <button
            type="button"
            onClick={() => setShowWasteOptions(!showWasteOptions)}
          >
            Wasted
          </button>

          <button
            type="button"
            className="row__delete"
            onClick={() => onDelete(id)}
          >
            Delete
          </button>
      </div>

        {showWasteOptions && (
            <div className="waste-modal__overlay">
              <div className="waste-modal">
                <h3>Mark product as wasted</h3>
                <p>Select a reason:</p>

                <button
                  type="button"
                  onClick={() => onClose(id, 'wasted', 'expired')}
                >
                  Expired
                </button>

                <button
                  type="button"
                  onClick={() => onClose(id, 'wasted', 'damaged')}
                >
                  Damaged
                </button>

                <button
                  type="button"
                  onClick={() => setShowWasteOptions(false)}
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
      
    </div>
    
  )
  
}


export default ProductRow