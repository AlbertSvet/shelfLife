
import './AddProductPage.scss'
import { useEffect, useState } from 'react'
import type { FormEvent, KeyboardEvent as ReactKeyboardEvent } from 'react'
import useProductStore from '../../store/productStore'
import { Link, Navigate, useSearchParams } from 'react-router-dom'
import useProfileStore from '../../store/profileStore'
import { DEPARTMENTS, isDepartment, allowedDepartments } from '../../libs/departments'
import { STORAGES, COOKING_STORAGES, isPlace } from '../../libs/places'
import { formatDate, todayStr, addDays, calcExpiry } from '../../libs/dates'
import { supabase } from '../../supa/supabase'
import { friendlyError } from '../../libs/errors'

// 'Olive   Oil ' и 'olive oil' считаем одним названием
function normalizeName(value: string): string {
    return value.trim().replace(/\s+/g, ' ').toLowerCase()
}

type Template = {
    id: string
    name: string
    storage: string
    shelf_value: number
    shelf_unit: 'days' | 'months'
}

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
    // Права аккаунта: добавлять можно только в свои отделы
    const profile = useProfileStore((state) => state.profile)
    const allowed = allowedDepartments(profile?.departments)
    const canEdit = profile?.canEdit ?? false
    const initialDept =
        isDepartment(deptParam) && allowed.includes(deptParam)
            ? deptParam
            : allowed.length === 1
                ? allowed[0]
                : ''
    const placeParam = params.get('place')
    // Вкладка Cooking items открывает форму готового продукта; остальные вкладки это место хранения
    const initialKind: 'regular' | 'cooking' = placeParam === 'cooking' ? 'cooking' : 'regular'
    const initialPlace = isPlace(placeParam) && placeParam !== 'cooking' ? placeParam : ''
    // Вид формы определяет вкладка, с которой нажали «+ Add Product»
    const kind = initialKind

    // Cooking items: шаблоны отдела, дата производства, кто приготовил
    const [templates, setTemplates] = useState<Template[]>([])
    const [templateId, setTemplateId] = useState('')
    const [producedOn, setProducedOn] = useState(todayStr())
    // Имя сотрудника запоминается на устройстве (один пароль на всех, поэтому имя вводится вручную)
    const storedName = (() => {
        try {
            return (
                localStorage.getItem('shelflife.userName') ??
                localStorage.getItem('shelflife.preparedBy') ??
                ''
            )
        } catch {
            return ''
        }
    })()
    const [preparedBy, setPreparedBy] = useState(storedName)
    const [addedBy, setAddedBy] = useState(storedName)

    // Подсказки названий из уже внесённых продуктов
    type Known = { name: string }
    const [known, setKnown] = useState<Map<string, Known>>(new Map())
    const [suggestOpen, setSuggestOpen] = useState(false)
    const [activeIdx, setActiveIdx] = useState(-1)
    // Адрес возврата сохраняет выбранные вкладки
    const backQuery = new URLSearchParams()
    if (initialDept) backQuery.set('dept', initialDept)
    const backPlace = initialPlace || (initialKind === 'cooking' ? 'cooking' : '')
    if (backPlace) backQuery.set('place', backPlace)
    const backTo = backQuery.toString() ? `/?${backQuery.toString()}` : '/'

    const [formData, setFormData] = useState({
        name: '',
        expiryDate: '',
        department: initialDept,
        storage: initialPlace,
        quantity: '',
        unit: 'kg'
        })

    // Названия обычных продуктов (самое свежее написание). Закрытые тоже учитываются.
    useEffect(() => {
        if (kind !== 'regular') return
        let cancelled = false
        supabase
            .from('products')
            .select('name')
            .eq('kind', 'regular')
            .order('created_at', { ascending: false })
            .limit(1500)
            .then(({ data, error }) => {
                if (cancelled) return
                if (error) {
                    console.error('Error loading names:', error.message)
                    return
                }
                const map = new Map<string, Known>()
                for (const row of data ?? []) {
                    const key = normalizeName(row.name)
                    if (key && !map.has(key)) {
                        map.set(key, { name: row.name })
                    }
                }
                setKnown(map)
            })
        return () => {
            cancelled = true
        }
    }, [kind])

    // Подсказка подставляет только название; остальные поля заполняются вручную
    function changeName(value: string) {
        setFormData({ ...formData, name: value })
        setSuggestOpen(true) // список показываем только после ввода букв
        setActiveIdx(-1)
    }

    function pickSuggestion(value: string) {
        setFormData({ ...formData, name: value })
        setSuggestOpen(false)
        setActiveIdx(-1)
    }

    // Шаблоны готовых продуктов выбранного отдела
    useEffect(() => {
        if (kind !== 'cooking' || !formData.department) {
            setTemplates([])
            return
        }
        let cancelled = false
        supabase
            .from('cooking_templates')
            .select('id, name, storage, shelf_value, shelf_unit')
            .eq('department', formData.department)
            .eq('active', true)
            .order('name')
            .then(({ data, error }) => {
                if (cancelled) return
                if (error) {
                    console.error('Error loading templates:', error.message)
                    setTemplates([])
                } else {
                    setTemplates((data ?? []) as Template[])
                }
            })
        return () => {
            cancelled = true
        }
    }, [kind, formData.department])

    function applyTemplate(id: string) {
        setTemplateId(id)
        const t = templates.find((x) => x.id === id)
        if (!t) return
        setFormData({
            ...formData,
            name: t.name,
            storage: t.storage,
            expiryDate: calcExpiry(producedOn, t.shelf_value, t.shelf_unit),
        })
    }

    function changeProducedOn(value: string) {
        setProducedOn(value)
        const t = templates.find((x) => x.id === templateId)
        if (t && value) {
            setFormData({
                ...formData,
                expiryDate: calcExpiry(value, t.shelf_value, t.shelf_unit),
            })
        }
    }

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

    const isCooking = kind === 'cooking'

    if (!isCooking && !addedBy.trim()) {
        setFormError('Enter your name.')
        return
    }

    if (isCooking) {
        if (!['fridge', 'freezer'].includes(formData.storage)) {
            setFormError('Choose where it is stored: Fridge or Freezer.')
            return
        }
        if (!producedOn) {
            setFormError('Choose the production date.')
            return
        }
        if (formData.expiryDate && producedOn > formData.expiryDate) {
            setFormError('Production date cannot be later than the expiry date.')
            return
        }
        if (!preparedBy.trim()) {
            setFormError('Enter who prepared it (first and last name).')
            return
        }
    }

    if (isOpened && !isCooking) {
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
            openedAt: isOpened && !isCooking ? openedOn : null,
            useBy: isOpened && !isCooking ? useUntil : null,
            kind,
            // Единое написание: если такое название уже есть, берём его
            name: isCooking ? formData.name : (known.get(normalizeName(formData.name))?.name ?? formData.name.trim().replace(/\s+/g, ' ')),
            addedBy: isCooking ? preparedBy.trim() : addedBy.trim(),
            producedAt: isCooking ? producedOn : null,
            producedBy: isCooking ? preparedBy.trim() : null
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
        setTemplateId('')
        setProducedOn(todayStr())
        // Имя запоминаем: один человек часто добавляет несколько продуктов подряд
        try {
            localStorage.setItem('shelflife.userName', (isCooking ? preparedBy : addedBy).trim())
        } catch {
            // без хранилища просто не запомним
        }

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


  // Подсказки: названия, содержащие введённые буквы; сначала те, что начинаются с них
  const query = normalizeName(formData.name)
  const suggestions =
    kind === 'regular' && suggestOpen && query.length >= 1
      ? [...known.values()]
          .map((k) => k.name)
          .filter((n) => {
            const key = normalizeName(n)
            return key.includes(query) && key !== query
          })
          .sort((a, b) => {
            const aStart = normalizeName(a).startsWith(query) ? 0 : 1
            const bStart = normalizeName(b).startsWith(query) ? 0 : 1
            return aStart - bStart || a.localeCompare(b)
          })
          .slice(0, 6)
      : []

  function onNameKeyDown(e: ReactKeyboardEvent<HTMLInputElement>) {
    if (suggestions.length === 0) return
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActiveIdx((i) => (i + 1) % suggestions.length)
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActiveIdx((i) => (i <= 0 ? suggestions.length - 1 : i - 1))
    } else if (e.key === 'Enter' && activeIdx >= 0) {
      e.preventDefault()
      pickSuggestion(suggestions[activeIdx])
    } else if (e.key === 'Escape') {
      setSuggestOpen(false)
    }
  }

if (!canEdit) {
    return <Navigate to="/" replace />
}

  const expiryField = (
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
  )

  return (
    <div className="add-product">
      <section className="add-product__header">
        <h2 className="add-product__title">{kind === 'cooking' ? 'Add cooking item' : 'Add new product'}</h2>
        <p className="add-product__subtitle">
          {kind === 'cooking'
            ? 'Choose the ready product, production date and who prepared it.'
            : 'Enter product information and expiry date.'}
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
          <label htmlFor="department">Department</label>
          <select 
            id="department" 
            required 
            disabled={allowed.length === 1}
            name="department"
            value={formData.department}
            onChange={(e) => setFormData({ ...formData, department: e.target.value })}
          >
            <option value="" disabled>Select department</option>
            {DEPARTMENTS.filter((d) => allowed.includes(d.id)).map((d) => (
              <option key={d.id} value={d.id}>{d.label}</option>
            ))}
          </select>
        </div>

        {kind === 'cooking' && (
          <div className="add-product__field">
            <label htmlFor="template">Ready product from the list</label>
            <select
              id="template"
              value={templateId}
              disabled={!formData.department}
              onChange={(e) => applyTemplate(e.target.value)}
            >
              <option value="">
                {!formData.department
                  ? 'Choose department first'
                  : templates.length === 0
                    ? 'No saved list for this department (type manually)'
                    : 'Choose from the list (or type manually below)'}
              </option>
              {templates.map((t) => (
                <option key={t.id} value={t.id}>{t.name}</option>
              ))}
            </select>
          </div>
        )}

        <div className="add-product__field">
          <label htmlFor="name">Product name</label>
          <div className="add-product__suggest">
            <input
              value={formData.name}
              onChange={(e) => changeName(e.target.value)}
              onKeyDown={onNameKeyDown}
              onBlur={() => setSuggestOpen(false)}
              type="text"
              id="name"
              name="name"
              autoComplete="off"
              aria-autocomplete="list"
              aria-expanded={suggestions.length > 0}
              aria-controls="name-suggestions"
              placeholder="e.g. Chicken breast"
              required
            />
            {suggestions.length > 0 && (
              <ul
                className="add-product__suggest-list"
                id="name-suggestions"
                role="listbox"
                // не даём полю потерять фокус до нажатия на подсказку
                onMouseDown={(e) => e.preventDefault()}
              >
                {suggestions.map((n, i) => (
                  <li
                    key={n}
                    role="option"
                    aria-selected={i === activeIdx}
                    className={`add-product__suggest-item ${i === activeIdx ? 'add-product__suggest-item--on' : ''}`}
                    onClick={() => pickSuggestion(n)}
                  >
                    {n}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {kind === 'regular' && expiryField}

        <div className="add-product__field">
          <label htmlFor="storage">{kind === 'cooking' ? 'Stored in' : 'Storage location'}</label>
          <select id="storage" required 
            name="storage"
            value={formData.storage}
            onChange={(e) => setFormData({ ...formData, storage: e.target.value })}
          >
            <option value="" disabled>Select storage</option>
            {(kind === 'cooking' ? COOKING_STORAGES : STORAGES).map((pl) => (
              <option key={pl.id} value={pl.id}>{pl.label}</option>
            ))}
          </select>
        </div>

        {kind === 'cooking' && (
          <>
            <div className="add-product__field">
              <label htmlFor="producedOn">Produced on</label>
              <input
                type="date"
                id="producedOn"
                value={producedOn}
                max={formData.expiryDate || undefined}
                onChange={(e) => changeProducedOn(e.target.value)}
                required
              />
            </div>
            {expiryField}
            <div className="add-product__field">
              <label htmlFor="preparedBy">Prepared by (first and last name)</label>
              <input
                type="text"
                id="preparedBy"
                value={preparedBy}
                maxLength={100}
                placeholder="e.g. Albert Svetlov"
                autoComplete="name"
                onChange={(e) => setPreparedBy(e.target.value)}
                required
              />
            </div>
          </>
        )}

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

        {kind === 'regular' && (
          <div className="add-product__field">
            <label htmlFor="addedBy">Your name (who adds it)</label>
            <input
              type="text"
              id="addedBy"
              value={addedBy}
              maxLength={100}
              placeholder="e.g. Albert S."
              autoComplete="name"
              onChange={(e) => setAddedBy(e.target.value)}
              required
            />
          </div>
        )}

        {kind === 'regular' && (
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
        )}

        <button className="add-product__submit" type="submit" disabled={saving}>
          {saving ? 'Saving…' : 'Add product'}
        </button>

      </form>
    </div>
  )
}


export default AddProductPage