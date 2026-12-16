// import { create } from 'zustand'
// import { persist } from 'zustand/middleware'

// export type Product = {
//   id: string
//   name: string
//   expiryDate: string // 'YYYY-MM-DD'
//   department: string
//   storage: string
//   quantity: string
//   unit: string
// }

// type ProductState = {
//   products: Product[]
//   addProduct: (product: Product) => void
//   removeProduct: (id: string) => void
// }

// const useProductStore = create<ProductState>()(
//   persist(
//     (set) => ({
//       products: [],

//       addProduct: (product) =>
//         set((state) => ({ products: [...state.products, product] })),

//       removeProduct: (id) =>
//         set((state) => ({
//           products: state.products.filter((p) => p.id !== id),
//         })),
//     }),
//     { name: 'shelflife-products' },
//   ),
// )

// export default useProductStore



import { create } from 'zustand'
import { supabase } from '../supa/supabase'

export type Product = {
    id: string
    name: string
    expiryDate: string
    department: string
    storage: string
    quantity: number
    unit: string
}

type NewProduct = Omit<Product, 'id'>

type ProductState = {
    products: Product[]
    fetchProducts: () => Promise<void>
    addProduct: (product: NewProduct) => Promise<void>
    removeProduct: (id: string) => Promise<void>
}

const useProductStore = create<ProductState>((set) => ({
    products: [],

    fetchProducts: async () => {
        const { data, error } = await supabase
            .from('products')
            .select('*')

        if (error) {
            throw error
        }

        const products = data.map((item) => ({
            id: item.id,
            name: item.name,
            expiryDate: item.expiry_date,
            department: item.department,
            storage: item.storage,
            quantity: Number(item.quantity),
            unit: item.unit
        }))

        set({ products })
    },

    addProduct: async (product) => {
        const { data, error } = await supabase
            .from('products')
            .insert({
                name: product.name,
                expiry_date: product.expiryDate,
                department: product.department,
                storage: product.storage,
                quantity: Number(product.quantity),
                unit: product.unit
            })
            .select()
            .single()

        if (error) {
            throw error
        }

        set((state) => ({
            products: [
                ...state.products,
                {
                    id: data.id,
                    name: data.name,
                    expiryDate: data.expiry_date,
                    department: data.department,
                    storage: data.storage,
                    quantity: Number(data.quantity),
                    unit: data.unit
                }
            ]
        }))
    },

    removeProduct: async (id) => {
        const { error } = await supabase
            .from('products')
            .delete()
            .eq('id', id)

        if (error) {
            throw error
        }

        set((state) => ({
            products: state.products.filter((product) => {
                return product.id !== id
            })
        }))
    }
}))

export default useProductStore
