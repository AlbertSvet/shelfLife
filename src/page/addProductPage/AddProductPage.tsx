
import './AddProductPage.scss'
import { useState } from 'react'
import type { FormEvent } from 'react'
import useProductStore from '../../store/productStore'
import { Link, useSearchParams } from 'react-router-dom'
import { DEPARTMENTS, isDepartment } from '../../libs/departments'
import { PLACES, isPlace } from '../../libs/places'
import { formatDate, todayStr, addDays } from '../../libs/dates'
import { friendlyError } from '../../libs/errors'

const AddProductPage=() => {
    const addProduct = useProductStore((state) => state.addProduct)
    const [successMessage, setSuccessMessage] = useState('')
    const [saving, setSaving] = useState(false)
    const [formError, setFormError] = useState('')

    // Если продукт уже вскрыт: дата вскрытия и «использовать до»
    const [isOpened, setIsOpened] = useState(false)
    const [openedOn, setOpenedOn] = useState(todayStr())
    const [useUntil, setUseUntil] = useState('')

    // Отдел приходит из активного таба: /add-product?dept=IRD
    const [params] = useSearchParams()
    const deptParam = params.get('dept')
    const initialDept = isDepartment(deptParam) ? deptParam : ''
    const placeParam = params.get('place')
    const initialPlace = isPlace(placeParam) ? placeParam : ''
    // Адрес возврата сохраняет выбранные вкладки
    const backQuery = new URLSearchParams()
    if (initialDept) backQuery.set('dept', initialDept)
    if (initialPlace) backQuery.set('place', initialPlace)
    const backTo = backQuery.toString() ? `/?${backQuery.toString()}` : '/'

    const [formData, setFormData] = useState({
        name: '',
        expiryDate: '',
        department: initialDept,
        storage: initialPlace,
        quantity: '',
        unit: 'kg'
        })

//    const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
//     event.preventDefault()

//     const newProduct = {
//         id: crypto.randomUUID(),
//         ...formData
//     }

//     addProduct(newProduct)

//      setFormData({
//         name: '',
//         expiryDate: '',
//         department: initialDept,
//         storage: '',
//         quantity: '',
//         unit: 'kg'
//     })

//     setSuccessMessage('Product successfully added!')

//         setTimeout(() => {
//         setSuccessMessage('')
//         }, 4000)

// }

const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (saving) return
    setFormError('')

    if (isOpened) {
        if (!openedOn || !useUntil) {
            setFormError('Choose both opened dates, or untick "Already opened".')
            return
        }
        if (useUntil < openedOn) {
            setFormError('"Use until" cannot be earlier than the opening date.')
            return
        }
        if (useUntil > formData.expiryDate) {
            setFormError(`"Use until" cannot be later than the original expiry (${formatDate(formData.expiryDate)}).`)
            return
        }
    }

    setSaving(true)

    try {
        const newProduct = {
            ...formData,
            quantity: Number(formData.quantity),
            openedAt: isOpened ? openedOn : null,
            useBy: isOpened ? useUntil : null
        }

        await addProduct(newProduct)

        setFormData({
            name: '',
            expiryDate: '',
            department: initialDept,
            storage: initialPlace,
            quantity: '',
            unit: 'kg'
        })

        setIsOpened(false)
        setOpenedOn(todayStr())
        setUseUntil('')

        setSuccessMessage('Product successfully added!')

        setTimeout(() => {
            setSuccessMessage('')
        }, 4000)

    } catch (error) {
        console.error('Error adding product:', error)
        setFormError(friendlyError(error))
    } finally {
        setSaving(false)
    }
}


  return (
    <div className="add-product">
      <section className="add-product__header">
        <h2 className="add-product__title">Add new product </h2>
        <p className="add-product__subtitle">
          Enter product information and expiry date.
        </p>
      </section>
        <Link to={backTo} className="add-product__back">
            ← Back to Dashboard
        </Link>
      <form className="add-product__form" onSubmit={handleSubmit}>

        {formError && (
            <p className="add-product__error" role="alert">
                {formError}
            </p>
        )}
        {successMessage && (
            <p className="add-product__success">
                {successMessage}
            </p>
        )}
        <div className="add-product__field">
          <label htmlFor="name">Product name</label>
          <input
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            type="text"
            id="name"
            name="name"
            placeholder="e.g. Chicken breast"
            required
          />
        </div>

        <div className="add-product__field">
          <label htmlFor="expiry">Expiry date</label>
          <input
            value={formData.expiryDate}
            onChange={(e) => setFormData({ ...formData, expiryDate: e.target.value })}
            type="date"
            id="expiry"
            name="expiryDate"
            required
          />
        </div>

        <div className="add-product__field">
          <label htmlFor="department">Department</label>
          <select 
            id="department" 
            required 
            name="department"
            value={formData.department}
            onChange={(e) => setFormData({ ...formData, department: e.target.value })}
          >
            <option value="" disabled>Select department</option>
            {DEPARTMENTS.map((d) => (
              <option key={d.id} value={d.id}>{d.label}</option>
            ))}
          </select>
        </div>

        <div className="add-product__field">
          <label htmlFor="storage">Storage location</label>
          <select id="storage" required 
            name="storage"
            value={formData.storage}
            onChange={(e) => setFormData({ ...formData, storage: e.target.value })}
          >
            <option value="" disabled>Select storage</option>
            {PLACES.map((pl) => (
              <option key={pl.id} value={pl.id}>{pl.label}</option>
            ))}
          </select>
        </div>

        <div className="add-product__row">
          <div className="add-product__field">
            <label htmlFor="quantity">Quantity</label>
            <input
               type="number"
                id="quantity"
                name="quantity"
                min="0.01"
                step="0.01"
                placeholder="0"
                value={formData.quantity}
                onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
                required
            />
          </div>

          <div className="add-product__field">
            <label htmlFor="unit">Unit</label>
            <select 
            id="unit" 
            name="unit"
            value={formData.unit}
            onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
            >
              <option value="kg">kg</option>
              <option value="g">g</option>
              <option value="pcs">pcs</option>
              <option value="l">L</option>
              <option value="box">Box</option>
            </select>
          </div>
        </div>

        <div className="add-product__opened">
          <label className="add-product__check">
            <input
              type="checkbox"
              checked={isOpened}
              onChange={(e) => setIsOpened(e.target.checked)}
            />
            Already opened
          </label>

          {isOpened && (
            <>
              <div className="add-product__row">
                <div className="add-product__field">
                  <label htmlFor="openedOn">Opened on</label>
                  <input
                    type="date"
                    id="openedOn"
                    value={openedOn}
                    max={formData.expiryDate || undefined}
                    onChange={(e) => setOpenedOn(e.target.value)}
                  />
                </div>
                <div className="add-product__field">
                  <label htmlFor="useUntil">Use until</label>
                  <input
                    type="date"
                    id="useUntil"
                    value={useUntil}
                    min={openedOn}
                    max={formData.expiryDate || undefined}
                    onChange={(e) => setUseUntil(e.target.value)}
                  />
                </div>
              </div>
              <div className="add-product__quick">
                {[1, 3, 7].map((n) => {
                  const target = addDays(openedOn || todayStr(), n)
                  return (
                    <button
                      key={n}
                      type="button"
                      className="add-product__chip"
                      disabled={!!formData.expiryDate && target > formData.expiryDate}
                      onClick={() => setUseUntil(target)}
                    >
                      +{n} d
                    </button>
                  )
                })}
              </div>
              <p className="add-product__hint">
                Cannot be later than the original expiry date.
              </p>
            </>
          )}
        </div>

        <button className="add-product__submit" type="submit" disabled={saving}>
          {saving ? 'Saving…' : 'Add product'}
        </button>

      </form>
    </div>
  )
}


export default AddProductPage