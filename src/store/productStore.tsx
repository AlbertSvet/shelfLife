import { create } from 'zustand'

import { persist } from 'zustand/middleware'


export type Product = {
  id: string
  name: string
  expiryDate: string // 'YYYY-MM-DD'
  department: string
  storage: string
  quantity: string
  unit: string
}

type ProductState = {
  products: Product[]
  addProduct: (product: Product) => void
  removeProduct: (id: string) => void
}

const useProductStore = create(persist((set) => ({
    products: [],

    addProduct: (product) => {
        set((state) => ({
            products: [...state.products, product]
        }))
    },

     removeProduct: (id) => {
        set((state) => ({
            products: state.products.filter((product) => {
                return product.id !== id
            })
        }))
    }
})))

export default useProductStore