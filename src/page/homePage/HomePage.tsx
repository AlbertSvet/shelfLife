// import './HomePage.scss'
// import { Link } from 'react-router-dom'
// import ProductRow from '../../component/productRow/ProductRow'
// import ExpiredProducts from '../../component/expiredProducts/ExpiredProducts'
// import useProductStore from '../../store/productStore'
// import { getDaysLeft }from '../../libs/dates'

import './HomePage.scss'
import { Link } from 'react-router-dom'
import ProductRow from '../../component/productRow/ProductRow'
import useProductStore from '../../store/productStore'
import type { Product } from '../../store/productStore'
import { getDaysLeft } from '../../libs/dates'

const byDate = (a: Product, b: Product) => a.expiryDate.localeCompare(b.expiryDate)

export default function HomePage() {
  const products = useProductStore((state) => state.products)
  const removeProduct = useProductStore((state) => state.removeProduct)

  const expired = products.filter((p) => getDaysLeft(p.expiryDate) < 0).sort(byDate)

  const soon = products
    .filter((p) => {
      const days = getDaysLeft(p.expiryDate)
      return days >= 0 && days <= 5
    })
    .sort(byDate)

  const good = products.filter((p) => getDaysLeft(p.expiryDate) > 5).sort(byDate)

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

        {products.length === 0 && (
          <p className="home__group">No products yet. Add the first one.</p>
        )}
      </div>

      <Link to="/add-product">+ Add Product</Link>
    </div>
  )
}
