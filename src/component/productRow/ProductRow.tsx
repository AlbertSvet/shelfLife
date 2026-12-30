import './ProductRow.scss'
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  getDaysLeft,
  formatDate,
  daysLabel,
  getStatus,
  effectiveExpiry,
  todayStr,
  addDays,
} from '../../libs/dates'
import { friendlyError } from '../../libs/errors'
import { placeLabel, isCookingItem } from '../../libs/places'
import type { Product } from '../../store/productStore'

type Props = {
  product: Product
  onClose: (
    id: string,
    status: 'used' | 'wasted',
    reason: string | null
  ) => Promise<void>
  onOpen: (id: string, openedAt: string, useBy: string) => Promise<void>
  onQuantity: (id: string, quantity: number) => Promise<void>
  onRefresh: () => Promise<void>
  readOnly?: boolean // аккаунт «просмотр всех»: без кнопки Actions
}

type Step = 'menu' | 'used' | 'waste' | 'open' | 'qty'

const WASTE_REASONS = [
  { id: 'expired', label: 'Expired' },
  { id: 'damaged', label: 'Damaged' },
]

const ProductRow = ({ product, onClose, onOpen, onQuantity, onRefresh, readOnly = false }: Props) => {
  const { id, name, expiryDate, department, storage, quantity, unit, openedAt, useBy, producedAt, producedBy, createdAt, addedBy } = product
  // Дата добавления по времени Катара: 22.12.2026
  const addedOn = createdAt
    ? new Date(createdAt).toLocaleDateString('en-GB', { timeZone: 'Asia/Qatar' }).split('/').join('.')
    : ''
  const placeText = `${isCookingItem(product) ? 'Cooking · ' : ''}${placeLabel(storage)}`

  // Считаем по меньшей дате: оригинальный срок или «использовать до» после вскрытия
  const dueDate = effectiveExpiry(product)
  const days = getDaysLeft(dueDate)
  const status = getStatus(days)
  const isExpired = status === 'expired'

  const [open, setOpen] = useState(false)
  const [step, setStep] = useState<Step>('menu')
  const [reason, setReason] = useState(isExpired ? 'expired' : 'damaged')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [stale, setStale] = useState(false)
  const [openedOn, setOpenedOn] = useState(todayStr())
  const [useUntil, setUseUntil] = useState('')
  const [qty, setQty] = useState(String(quantity))
  const dialogRef = useRef<HTMLDivElement>(null)

  const big = isExpired ? 'Expired' : formatDate(dueDate)
  const small = isExpired
    ? `${formatDate(dueDate)} · ${-days} d ago`
    : daysLabel(days)

  function openSheet() {
    setStep('menu')
    setError('')
    setStale(false)
    setReason(isExpired ? 'expired' : 'damaged')
    setOpenedOn(openedAt ?? todayStr())
    setUseUntil(useBy ?? '')
    setQty(String(quantity))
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

  async function saveOpened() {
    setError('')
    if (!openedOn || !useUntil) {
      setError('Choose both dates.')
      return
    }
    if (useUntil < openedOn) {
      setError('"Use until" cannot be earlier than the opening date.')
      return
    }
    if (useUntil > expiryDate) {
      setError(`"Use until" cannot be later than the original expiry (${formatDate(expiryDate)}).`)
      return
    }
    setBusy(true)
    try {
      await onOpen(id, openedOn, useUntil)
      setBusy(false)
      setStep('menu')
      setOpen(false)
    } catch (e) {
      const message = friendlyError(e)
      if (/already closed/i.test(message)) setStale(true)
      setError(message)
      setBusy(false)
    }
  }

  async function saveQuantity() {
    setError('')
    const value = Number(qty.replace(',', '.'))
    if (!Number.isFinite(value) || value <= 0) {
      setError('Enter a quantity greater than 0. To remove the product use Used or Wasted.')
      return
    }
    if (value === quantity) {
      setStep('menu')
      setOpen(false)
      return
    }
    setBusy(true)
    try {
      await onQuantity(id, value)
      setBusy(false)
      setStep('menu')
      setOpen(false)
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
          {department} · {placeText} · {quantity} {unit}
        </span>
        {addedBy && !producedAt && (
          <span className="row__opened">
            Added {addedOn ? `${addedOn} ` : ''}by {addedBy}
          </span>
        )}
        {producedAt && (
          <span className="row__opened">
            Produced {formatDate(producedAt)}
            {producedBy ? ` · by ${producedBy}` : ''}
          </span>
        )}
        {useBy && openedAt && (
          <span className="row__opened">
            Opened {formatDate(openedAt)} · use by {formatDate(useBy)}
            {useBy < expiryDate ? ` (orig. ${formatDate(expiryDate)})` : ''}
          </span>
        )}
      </div>

      <div className="row__due">
        <strong>{big}</strong>
        <small>{small}</small>
      </div>

      {!readOnly && (
        <button
          type="button"
          className="row__action-btn"
          onClick={openSheet}
          aria-label={`Actions for ${name}`}
        >
          Actions
        </button>
      )}

      {open && !readOnly &&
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
                {department} · {placeText} · {quantity} {unit} · original expiry {formatDate(expiryDate)}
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
                    disabled={isExpired}
                    onClick={() => setStep('open')}
                  >
                    {useBy ? 'Change opened dates' : 'Opened'}
                  </button>
                  <button
                    type="button"
                    className="sheet__btn"
                    onClick={() => setStep('qty')}
                  >
                    Change quantity
                  </button>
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

              {step === 'qty' && (
                <>
                  <label className="sheet__field">
                    New quantity ({unit})
                    <input
                      type="number"
                      inputMode="decimal"
                      min="0.01"
                      step="0.01"
                      value={qty}
                      onChange={(e) => setQty(e.target.value)}
                    />
                  </label>
                  <p className="sheet__hint">
                    Currently {quantity} {unit}. When nothing is left use Used or Wasted.
                  </p>
                  <button
                    type="button"
                    className="sheet__btn sheet__btn--primary"
                    disabled={busy}
                    onClick={saveQuantity}
                  >
                    {busy ? 'Saving…' : 'Save'}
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

              {step === 'open' && (
                <>
                  <label className="sheet__field">
                    Opened on
                    <input
                      type="date"
                      value={openedOn}
                      max={expiryDate}
                      onChange={(e) => setOpenedOn(e.target.value)}
                    />
                  </label>
                  <label className="sheet__field">
                    Use until
                    <input
                      type="date"
                      value={useUntil}
                      min={openedOn}
                      max={expiryDate}
                      onChange={(e) => setUseUntil(e.target.value)}
                    />
                  </label>
                  <div className="sheet__quick">
                    {[1, 3, 7].map((n) => {
                      const target = addDays(openedOn || todayStr(), n)
                      return (
                        <button
                          key={n}
                          type="button"
                          className="sheet__chip"
                          disabled={target > expiryDate}
                          onClick={() => setUseUntil(target)}
                        >
                          +{n} d
                        </button>
                      )
                    })}
                  </div>
                  <p className="sheet__hint">
                    Cannot be later than the original expiry ({formatDate(expiryDate)}).
                  </p>
                  <button
                    type="button"
                    className="sheet__btn sheet__btn--primary"
                    disabled={busy}
                    onClick={saveOpened}
                  >
                    {busy ? 'Saving…' : 'Save'}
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
