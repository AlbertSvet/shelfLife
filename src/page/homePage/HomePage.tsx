import './HomePage.scss'
import { Link, useSearchParams } from 'react-router-dom'
import ProductRow from '../../component/productRow/ProductRow'
import DepartmentTabs from '../../component/departmentTabs/DepartmentTabs'
import useProductStore from '../../store/productStore'
import type { Product } from '../../store/productStore'
import { getDaysLeft } from '../../libs/dates'
import { ALL, DEPARTMENTS, isDepartment } from '../../libs/departments'
import { useEffect } from 'react'

const byDate = (a: Product, b: Product) => a.expiryDate.localeCompare(b.expiryDate)

export default function HomePage() {
  const products = useProductStore((state) => state.products)
  const removeProduct = useProductStore((state) => state.removeProduct)

  // Выбранный таб хранится в адресе: /?dept=IRD
  const [params, setParams] = useSearchParams()
  const param = params.get('dept')
  const dept = isDepartment(param) ? param : ALL

  function changeDept(id: string) {
    if (id === ALL) setParams({})
    else setParams({ dept: id })
  }

  const visible = dept === ALL ? products : products.filter((p) => p.department === dept)

  // Красные кружки на табах: просрочено + истекает в ближайшие 5 дней
  const badges: Record<string, number> = { [ALL]: 0 }
  DEPARTMENTS.forEach((d) => {
    badges[d.id] = 0
  })
  products.forEach((p) => {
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


  const fetchProducts = useProductStore((state) => state.fetchProducts)

  useEffect(() => {
      fetchProducts().catch((error) => {
          console.error('Error loading products:', error)
      })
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

      <div className="home__lists">
        {expired.length > 0 && (
          <section className="home__block">
            <h3 className="home__group">Expired – remove or check</h3>
            {expired.map((p) => (
              <ProductRow key={p.id} product={p} onDelete={removeProduct} />
            ))}
          </section>
        )}

        {soon.length > 0 && (
          <section className="home__block">
            <h3 className="home__group">Expiring within 5 days</h3>
            {soon.map((p) => (
              <ProductRow key={p.id} product={p} onDelete={removeProduct} />
            ))}
          </section>
        )}

        {good.length > 0 && (
          <section className="home__block">
            <h3 className="home__group">All good</h3>
            {good.map((p) => (
              <ProductRow key={p.id} product={p} onDelete={removeProduct} />
            ))}
          </section>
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
