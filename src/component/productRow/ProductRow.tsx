import './ProductRow.scss'
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { getDaysLeft, formatDate, daysLabel, getStatus } from '../../libs/dates'
import { friendlyError } from '../../libs/errors'
import type { Product } from '../../store/productStore'

type Props = {
  product: Product
  onClose: (
    id: string,
    status: 'used' | 'wasted',
    reason: string | null
  ) => Promise<void>
  onRefresh: () => Promise<void>
}

type Step = 'menu' | 'used' | 'waste'

const WASTE_REASONS = [
  { id: 'expired', label: 'Expired' },
  { id: 'damaged', label: 'Damaged' },
]

const ProductRow = ({ product, onClose, onRefresh }: Props) => {
  const { id, name, expiryDate, department, storage, quantity, unit } = product

  const days = getDaysLeft(expiryDate)
  const status = getStatus(days)
  const isExpired = status === 'expired'

  const [open, setOpen] = useState(false)
  const [step, setStep] = useState<Step>('menu')
  const [reason, setReason] = useState(isExpired ? 'expired' : 'damaged')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [stale, setStale] = useState(false)
  const dialogRef = useRef<HTMLDivElement>(null)

  const big = isExpired ? 'Expired' : formatDate(expiryDate)
  const small = isExpired
    ? `${formatDate(expiryDate)} · ${-days} d ago`
    : daysLabel(days)

  function openSheet() {
    setStep('menu')
    setError('')
    setStale(false)
    setReason(isExpired ? 'expired' : 'damaged')
    setOpen(true)
  }

  function closeSheet() {
    if (busy) return
    setOpen(false)
    // Если кто-то уже закрыл этот продукт, обновляем список
    if (stale) onRefresh().catch(() => {})
  }

  async function confirm(type: 'used' | 'wasted') {
    setBusy(true)
    setError('')
    try {
      await onClose(id, type, type === 'wasted' ? reason : null)
      // После успеха продукт исчезает из списка, и эта строка размонтируется
    } catch (e) {
      const message = friendlyError(e)
      if (/already closed/i.test(message)) setStale(true)
      setError(message)
      setBusy(false)
    }
  }

  // Фокус на панель при открытии
  useEffect(() => {
    if (open) dialogRef.current?.focus()
  }, [open])

  // Закрытие по Escape
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeSheet()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  })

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

      <button
        type="button"
        className="row__action-btn"
        onClick={openSheet}
        aria-label={`Actions for ${name}`}
      >
        Actions
      </button>

      {open &&
        createPortal(
          <div className="sheet__overlay" onClick={closeSheet}>
            <div
              className="sheet"
              role="dialog"
              aria-modal="true"
              aria-labelledby={`sheet-title-${id}`}
              tabIndex={-1}
              ref={dialogRef}
              onClick={(e) => e.stopPropagation()}
            >
              <h3 className="sheet__title" id={`sheet-title-${id}`}>
                {name}
              </h3>
              <p className="sheet__meta">
                {department} · {storage} · {quantity} {unit} · {formatDate(expiryDate)}
              </p>

              {error && (
                <p className="sheet__error" role="alert">
                  {error}
                </p>
              )}

              {step === 'menu' && (
                <>
                  <button
                    type="button"
                    className="sheet__btn"
                    disabled={isExpired}
                    onClick={() => setStep('used')}
                  >
                    Used
                  </button>
                  {isExpired && (
                    <p className="sheet__hint">
                      Expired products cannot be marked as used.
                    </p>
                  )}
                  <button
                    type="button"
                    className="sheet__btn"
                    onClick={() => setStep('waste')}
                  >
                    Wasted
                  </button>
                  <button
                    type="button"
                    className="sheet__btn sheet__btn--ghost"
                    onClick={closeSheet}
                  >
                    {stale ? 'Close and refresh' : 'Cancel'}
                  </button>
                </>
              )}

              {step === 'used' && (
                <>
                  <p className="sheet__question">
                    Mark this product as used? It will leave the list.
                  </p>
                  <button
                    type="button"
                    className="sheet__btn sheet__btn--primary"
                    disabled={busy}
                    onClick={() => confirm('used')}
                  >
                    {busy ? 'Saving…' : 'Yes, mark as used'}
                  </button>
                  <button
                    type="button"
                    className="sheet__btn sheet__btn--ghost"
                    disabled={busy}
                    onClick={() => setStep('menu')}
                  >
                    Back
                  </button>
                </>
              )}

              {step === 'waste' && (
                <>
                  <fieldset className="sheet__reasons">
                    <legend>Reason for waste</legend>
                    {WASTE_REASONS.map((r) => (
                      <label key={r.id} className="sheet__reason">
                        <input
                          type="radio"
                          name={`reason-${id}`}
                          value={r.id}
                          checked={reason === r.id}
                          onChange={() => setReason(r.id)}
                        />
                        {r.label}
                      </label>
                    ))}
                  </fieldset>
                  <button
                    type="button"
                    className="sheet__btn sheet__btn--danger"
                    disabled={busy}
                    onClick={() => confirm('wasted')}
                  >
                    {busy ? 'Saving…' : 'Confirm waste'}
                  </button>
                  <button
                    type="button"
                    className="sheet__btn sheet__btn--ghost"
                    disabled={busy}
                    onClick={() => setStep('menu')}
                  >
                    Back
                  </button>
                </>
              )}
            </div>
          </div>,
          document.body,
        )}
    </div>
  )
}

export default ProductRow
