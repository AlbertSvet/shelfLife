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
    status: 'active' | 'used' | 'wasted'
    closed_at: string | null
    closed_by: string | null
    reason: string | null
    openedAt: string | null
    useBy: string | null
    kind: 'regular' | 'cooking'
    producedAt: string | null
    producedBy: string | null
    createdAt: string | null
    addedBy: string | null
}

type NewProduct = Omit<Product, 'id' | 'status' | 'closed_at' | 'closed_by' | 'reason' | 'openedAt' | 'useBy' | 'kind' | 'producedAt' | 'producedBy' | 'createdAt' | 'addedBy'> & {
    openedAt?: string | null
    useBy?: string | null
    kind?: 'regular' | 'cooking'
    producedAt?: string | null
    producedBy?: string | null
    addedBy?: string | null
}

type ProductState = {
    products: Product[]
    fetchProducts: () => Promise<void>
    addProduct: (product: NewProduct) => Promise<void>
    removeProduct: (id: string) => Promise<void>,
    closeProduct: (id: string, status: 'used' | 'wasted', reason: string | null) => Promise<void>
    openProduct: (id: string, openedAt: string, useBy: string) => Promise<void>
    updateQuantity: (id: string, quantity: number) => Promise<void>
}

const useProductStore = create<ProductState>((set) => ({
    products: [],

    fetchProducts: async () => {
        const { data, error } = await supabase
            .from('products')
            .select('*')
            .eq('status', 'active')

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
            unit: item.unit,
            status: item.status,
            closed_at: item.closed_at,
            closed_by: item.closed_by,
            reason: item.reason,
            openedAt: item.opened_at ?? null,
            useBy: item.use_by_after_open ?? null,
            kind: item.kind ?? 'regular',
            producedAt: item.produced_at ?? null,
            producedBy: item.produced_by ?? null,
            createdAt: item.created_at ?? null,
            addedBy: item.added_by ?? null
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
                unit: product.unit,
                status: 'active',
                opened_at: product.openedAt ?? null,
                use_by_after_open: product.useBy ?? null,
                kind: product.kind ?? 'regular',
                produced_at: product.producedAt ?? null,
                produced_by: product.producedBy ?? null,
                added_by: product.addedBy ?? null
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
                    unit: data.unit,                   
                    status: data.status,
                    closed_at: data.closed_at,
                    closed_by: data.closed_by,
                    reason: data.reason,
                    openedAt: data.opened_at ?? null,
                    useBy: data.use_by_after_open ?? null,
                    kind: data.kind ?? 'regular',
                    producedAt: data.produced_at ?? null,
                    producedBy: data.produced_by ?? null,
                    createdAt: data.created_at ?? null,
                    addedBy: data.added_by ?? null
                }
            ]
        }))
    },

    closeProduct: async (id, status, reason) => {
        // Меняем только активные продукты: если кто-то уже закрыл, строк не найдётся.
        // Время и пользователя закрытия записывает база (триггер).
        const { data, error } = await supabase
            .from('products')
            .update({ status, reason })
            .eq('id', id)
            .eq('status', 'active')
            .select()
            .maybeSingle()

        if (error) {
            throw error
        }

        if (!data) {
            throw new Error('This product was already closed by someone else.')
        }

        set((state) => ({
            products: state.products.map((product) =>
                product.id === id
                    ? {
                        ...product,
                        status: data.status,
                        closed_at: data.closed_at,
                        closed_by: data.closed_by,
                        reason: data.reason
                    }
                    : product
            )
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
    },

    openProduct: async (id, openedAt, useBy) => {
        const { data, error } = await supabase
            .from('products')
            .update({ opened_at: openedAt, use_by_after_open: useBy })
            .eq('id', id)
            .eq('status', 'active')
            .select()
            .maybeSingle()

        if (error) {
            throw error
        }

        if (!data) {
            throw new Error('This product was already closed by someone else.')
        }

        set((state) => ({
            products: state.products.map((product) =>
                product.id === id
                    ? {
                        ...product,
                        openedAt: data.opened_at ?? null,
                        useBy: data.use_by_after_open ?? null
                    }
                    : product
            )
        }))
    },

    updateQuantity: async (id, quantity) => {
        const { data, error } = await supabase
            .from('products')
            .update({ quantity })
            .eq('id', id)
            .eq('status', 'active')
            .select()
            .maybeSingle()

        if (error) {
            throw error
        }

        if (!data) {
            throw new Error('This product was already closed by someone else.')
        }

        set((state) => ({
            products: state.products.map((product) =>
                product.id === id
                    ? { ...product, quantity: Number(data.quantity) }
                    : product
            )
        }))
    }
}))

export default useProductStore
