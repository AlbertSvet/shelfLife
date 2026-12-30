import './HomePage.scss'
import { Link, useSearchParams } from 'react-router-dom'
import ProductRow from '../../component/productRow/ProductRow'
import DepartmentTabs from '../../component/departmentTabs/DepartmentTabs'
import PlaceTabs from '../../component/placeTabs/PlaceTabs'
import useProductStore from '../../store/productStore'
import type { Product } from '../../store/productStore'
import { getDaysLeft, effectiveExpiry, formatDate, todayStr } from '../../libs/dates'
import { copyText } from '../../libs/clipboard'
import { ALL, DEPARTMENTS, isDepartment, allowedDepartments } from '../../libs/departments'
import useProfileStore from '../../store/profileStore'
import { PLACES, isPlace, isCookingItem } from '../../libs/places'
import { useEffect, useState } from 'react'


const byDate = (a: Product, b: Product) =>
  effectiveExpiry(a).localeCompare(effectiveExpiry(b))

export default function HomePage() {
  const products = useProductStore((state) => state.products)
  const [groupByDepartment, setGroupByDepartment] = useState(false)

  // Права аккаунта: какие отделы видит и может ли менять
  const profile = useProfileStore((state) => state.profile)
  const allowed = allowedDepartments(profile?.departments)
  const canEdit = profile?.canEdit ?? false
  const multi = allowed.length > 1

  const closeProduct = useProductStore((state) => state.closeProduct)
  const openProduct = useProductStore((state) => state.openProduct)
  const updateQuantity = useProductStore((state) => state.updateQuantity)

  // Выбранные вкладки хранятся в адресе: /?dept=IRD&place=fridge
  const [params, setParams] = useSearchParams()
  const deptParam = params.get('dept')
  const placeParam = params.get('place')
  // Аккаунт с одним отделом всегда в нём; остальные: из адреса или All
  const dept =
    isDepartment(deptParam) && allowed.includes(deptParam)
      ? deptParam
      : multi
        ? ALL
        : (allowed[0] ?? ALL)
  const place = isPlace(placeParam) ? placeParam : ALL

  function updateParams(nextDept: string, nextPlace: string) {
    const next: Record<string, string> = {}
    if (nextDept !== ALL) next.dept = nextDept
    if (nextPlace !== ALL) next.place = nextPlace
    setParams(next)
  }

  // Смена отдела сохраняет выбранное место хранения
  const changeDept = (id: string) => updateParams(id, place)
  const changePlace = (id: string) => updateParams(dept, id)

  const activeProducts = products.filter((p) => p.status === 'active')

  // Продукты выбранного отдела, затем выбранного места хранения
  const inDept =
    dept === ALL ? activeProducts : activeProducts.filter((p) => p.department === dept)
  // Cooking items видны во вкладке Cooking items и во вкладке All.
  // В Fridge / Freezer / Dry store показываются только обычные продукты.
  const visible =
    place === ALL
      ? inDept
      : place === 'cooking'
        ? inDept.filter(isCookingItem)
        : inDept.filter((p) => p.storage === place && !isCookingItem(p))

  // Красные кружки: просрочено + истекает в ближайшие 5 дней.
  // На вкладках отделов считаем все места хранения, на вкладках мест: внутри выбранного отдела.
  const badges: Record<string, number> = { [ALL]: 0 }
  DEPARTMENTS.forEach((d) => {
    badges[d.id] = 0
  })
  const placeBadges: Record<string, number> = { [ALL]: 0 }
  PLACES.forEach((pl) => {
    placeBadges[pl.id] = 0
  })

  activeProducts.forEach((p) => {
    if (getDaysLeft(effectiveExpiry(p)) <= 5) {
      badges[ALL] += 1
      if (p.department in badges) badges[p.department] += 1
    }
  })
  inDept.forEach((p) => {
    if (getDaysLeft(effectiveExpiry(p)) <= 5) {
      placeBadges[ALL] += 1
      if (isCookingItem(p)) placeBadges.cooking += 1
      else if (p.storage in placeBadges) placeBadges[p.storage] += 1
    }
  })

  // Ссылка добавления подставляет выбранные отдел и место
  const addParams = new URLSearchParams()
  if (dept !== ALL) addParams.set('dept', dept)
  if (place !== ALL) addParams.set('place', place)
  const addQuery = addParams.toString()

  const expired = visible.filter((p) => getDaysLeft(effectiveExpiry(p)) < 0).sort(byDate)

  const soon = visible
    .filter((p) => {
      const days = getDaysLeft(effectiveExpiry(p))
      return days >= 0 && days <= 5
    })
    .sort(byDate)

  // Кнопка «Copy list»: название, количество и срок для продуктов «в течение 5 дней»
  const [copyState, setCopyState] = useState<'' | 'ok' | 'fail'>('')

  async function copySoon() {
    const where = dept === ALL ? '' : ` (${DEPARTMENTS.find((d) => d.id === dept)?.label ?? dept})`
    const lines = soon.map(
      (p) => `- ${p.name} · ${p.quantity} ${p.unit} · until ${formatDate(effectiveExpiry(p))}`
    )
    const text = `Expiring within 5 days${where}, ${formatDate(todayStr())}\n${lines.join('\n')}`
    setCopyState((await copyText(text)) ? 'ok' : 'fail')
    setTimeout(() => setCopyState(''), 2500)
  }

  const good = visible.filter((p) => getDaysLeft(effectiveExpiry(p)) > 5).sort(byDate)


    // сортировка по отделам
      const knownIds: string[] = DEPARTMENTS.map((d) => d.id)
      const groupedProducts = [
    ...DEPARTMENTS.map((department) => ({
      ...department,
      products: visible
        .filter((p) => p.department === department.id)
        .sort(byDate)
    })),
    // Продукты с отделом, которого нет в списке, не должны пропадать
    {
      id: 'OTHER',
      label: 'Other',
      products: visible
        .filter((p) => !knownIds.includes(p.department))
        .sort(byDate)
    }
  ]

  const fetchProducts = useProductStore((state) => state.fetchProducts)

  useEffect(() => {
      fetchProducts().catch((error) => {
          console.error('Error loading products:', error)
      })
  }, [fetchProducts])

  // Обновляем список, когда пользователь возвращается на вкладку
  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState === 'visible') {
        fetchProducts().catch((error) => {
          console.error('Error refreshing products:', error)
        })
      }
    }
    document.addEventListener('visibilitychange', refresh)
    return () => document.removeEventListener('visibilitychange', refresh)
  }, [fetchProducts])

  return (
    <div className="home">
      <section className="home__summary">
        <h2 className="home__title">{expired.length + soon.length} items need attention</h2>
        <div className="home__counts">
          <div className="home__count home__count--expired">
            <b>{expired.length}</b>
            <span>Expired</span>
          </div>
          <div className="home__count home__count--soon">
            <b>{soon.length}</b>
            <span>Within 5 days</span>
          </div>
          <div className="home__count home__count--ok">
            <b>{good.length}</b>
            <span>All good</span>
          </div>
        </div>
      </section>

      {multi && (
        <DepartmentTabs
          active={dept}
          onChange={changeDept}
          badges={badges}
          allowed={allowed}
          showAll
        />
      )}
      <PlaceTabs active={place} onChange={changePlace} badges={placeBadges} />
      
      {/* сортировка по отделам */}
            {dept === ALL && (
        <button
          type="button"
          className="home__group-toggle"
          onClick={() => setGroupByDepartment(!groupByDepartment)}
        >
          {groupByDepartment ? 'Show all products' : 'Group by department'}
        </button>
      )}

      
          <div className="home__lists">
          {groupByDepartment ? (
            groupedProducts.map((department) => {
              if (department.products.length === 0) {
                return null
              }

              return (
                <section className="home__block" key={department.id}>
                  <h3 className="home__group">
                    {department.label} ({department.products.length})
                  </h3>

                  {department.products.map((p) => (
                    <ProductRow
                      key={p.id}
                      product={p}
                      onRefresh={fetchProducts}
                      onClose={closeProduct} onOpen={openProduct} onQuantity={updateQuantity} readOnly={!canEdit}
                    />
                  ))}
                </section>
              )
            })
          ) : (
            <>
              {expired.length > 0 && (
                <section className="home__block">
                  <h3 className="home__group">Expired – remove or check</h3>
                  {expired.map((p) => (
                    <ProductRow key={p.id} product={p} onRefresh={fetchProducts} onClose={closeProduct} onOpen={openProduct} onQuantity={updateQuantity} readOnly={!canEdit} />
                  ))}
                </section>
              )}

              {soon.length > 0 && (
                <section className="home__block">
                  <div className="home__group-head">
                    <h3 className="home__group">Expiring within 5 days</h3>
                    <button type="button" className="home__copy" onClick={copySoon}>
                      {copyState === 'ok' ? 'Copied ✓' : copyState === 'fail' ? 'Copy failed' : 'Copy list'}
                    </button>
                  </div>
                  {soon.map((p) => (
                    <ProductRow key={p.id} product={p} onRefresh={fetchProducts} onClose={closeProduct} onOpen={openProduct} onQuantity={updateQuantity} readOnly={!canEdit} />
                  ))}
                </section>
              )}

              {good.length > 0 && (
                <section className="home__block">
                  <h3 className="home__group">All good</h3>
                  {good.map((p) => (
                    <ProductRow key={p.id} product={p} onRefresh={fetchProducts} onClose={closeProduct} onOpen={openProduct} onQuantity={updateQuantity} readOnly={!canEdit} />
                  ))}
                </section>
              )}
            </>
          )}
          {visible.length === 0 && (
          <p className="home__group">No products here yet. Add the first one.</p>
        )}
        
    </div>



    

      {canEdit && (
        <Link
          className="add-product__link"
          to={addQuery ? `/add-product?${addQuery}` : '/add-product'}>
            + Add Product
        </Link>
      )}
    </div>
  )
}
