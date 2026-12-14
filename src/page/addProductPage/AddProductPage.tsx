
import './AddProductPage.scss'
import { useState } from 'react'
import useProductStore from '../../store/productStore'
import { Link } from 'react-router-dom'

const AddProductPage=() => {
    const addProduct = useProductStore((state) => state.addProduct)
    const [successMessage, setSuccessMessage] = useState('')

    const [formData, setFormData] = useState({
        name: '',
        expiryDate: '',
        department: '',
        storage: '',
        quantity: '',
        unit: 'kg'
        })

   const handleSubmit = (event) => {
    event.preventDefault()

    const newProduct = {
        id: crypto.randomUUID(),
        ...formData
    }

    addProduct(newProduct)

     setFormData({
        name: '',
        expiryDate: '',
        department: '',
        storage: '',
        quantity: '',
        unit: 'kg'
    })

    setSuccessMessage('Product successfully added!')

        setTimeout(() => {
        setSuccessMessage('')
        }, 4000)

}



  return (
    <div className="add-product">
      <section className="add-product__header">
        <h2 className="add-product__title">Add new product </h2>
        <p className="add-product__subtitle">
          Enter product information and expiry date.
        </p>
      </section>
        <Link to="/" className="add-product__back">
            ← Back to Dashboard
        </Link>
      <form className="add-product__form" onSubmit={handleSubmit}>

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
            <option value="IRD">IRD</option>
            <option value="MMH">Restaurant MMH</option>
            <option value="MJ">Restaurant MJ</option>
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
            <option value="fridge">Fridge</option>
            <option value="freezer">Freezer</option>
            <option value="dry">Dry Storage</option>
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
            defaultValue="kg"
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

        <button className="add-product__submit" type="submit">
          + Add product
        </button>

      </form>
    </div>
  )
}


export default AddProductPage