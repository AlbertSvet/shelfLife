import './HomePage.scss'
import { Link, useSearchParams } from 'react-router-dom'
import ProductRow from '../../component/productRow/ProductRow'
import DepartmentTabs from '../../component/departmentTabs/DepartmentTabs'
import useProductStore from '../../store/productStore'
import type { Product } from '../../store/productStore'
import { getDaysLeft } from '../../libs/dates'
import { ALL, DEPARTMENTS, isDepartment } from '../../libs/departments'
import { useEffect, useState } from 'react'


const byDate = (a: Product, b: Product) => a.expiryDate.localeCompare(b.expiryDate)

export default function HomePage() {
  const products = useProductStore((state) => state.products)
  const [groupByDepartment, setGroupByDepartment] = useState(false)

  const closeProduct = useProductStore((state) => state.closeProduct)

  // Выбранный таб хранится в адресе: /?dept=IRD
  const [params, setParams] = useSearchParams()
  const param = params.get('dept')
  const dept = isDepartment(param) ? param : ALL

  function changeDept(id: string) {
    if (id === ALL) setParams({})
    else setParams({ dept: id })
  }

 const activeProducts = products.filter((p) => p.status === 'active')

const visible = dept === ALL
  ? activeProducts
  : activeProducts.filter((p) => p.department === dept)

  // Красные кружки на табах: просрочено + истекает в ближайшие 5 дней
  const badges: Record<string, number> = { [ALL]: 0 }
  DEPARTMENTS.forEach((d) => {
    badges[d.id] = 0
  })
  activeProducts.forEach((p) => {
    if (getDaysLeft(p.expiryDate) <= 5) {
      badges[ALL] += 1
      if (p.department in badges) badges[p.department] += 1
    }
  })

  const expired = visible.filter((p) => getDaysLeft(p.expiryDate) < 0).sort(byDate)

  const soon = visible
    .filter((p) => {
      const days = getDaysLeft(p.expiryDate)
      return days >= 0 && days <= 5
    })
    .sort(byDate)

  const good = visible.filter((p) => getDaysLeft(p.expiryDate) > 5).sort(byDate)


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

      <DepartmentTabs active={dept} onChange={changeDept} badges={badges} />
      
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
                      onClose={closeProduct}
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
                    <ProductRow key={p.id} product={p} onRefresh={fetchProducts} onClose={closeProduct} />
                  ))}
                </section>
              )}

              {soon.length > 0 && (
                <section className="home__block">
                  <h3 className="home__group">Expiring within 5 days</h3>
                  {soon.map((p) => (
                    <ProductRow key={p.id} product={p} onRefresh={fetchProducts} onClose={closeProduct} />
                  ))}
                </section>
              )}

              {good.length > 0 && (
                <section className="home__block">
                  <h3 className="home__group">All good</h3>
                  {good.map((p) => (
                    <ProductRow key={p.id} product={p} onRefresh={fetchProducts} onClose={closeProduct} />
                  ))}
                </section>
              )}
            </>
          )}
          {visible.length === 0 && (
          <p className="home__group">No products yet. Add the first one.</p>
        )}
        
    </div>



    

      <Link 
        className="add-product__link"
        to={dept === ALL ? '/add-product' : `/add-product?dept=${dept}`}>
          + Add Product
      </Link>
    </div>
  )
}
