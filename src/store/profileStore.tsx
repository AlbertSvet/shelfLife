import { create } from 'zustand'
import { supabase } from '../supa/supabase'

export type Profile = {
  departments: string[] // ['IRD', 'MJ'] или ['ALL'] (просмотр всех отделов)
  canEdit: boolean
  displayName: string | null
}

type ProfileState = {
  profile: Profile | null
  status: 'idle' | 'loading' | 'ready' | 'error'
  load: () => Promise<void>
  clear: () => void
}

const useProfileStore = create<ProfileState>((set, get) => ({
  profile: null,
  status: 'idle',

  load: async () => {
    if (get().status === 'loading') return
    set({ status: 'loading' })

    // Правила базы отдают только строку текущего пользователя
    const { data, error } = await supabase
      .from('profiles')
      .select('departments, can_edit, display_name')
      .maybeSingle()

    if (error) {
      console.error('Error loading profile:', error.message)
      set({ status: 'error', profile: null })
      return
    }

    set({
      status: 'ready',
      profile: data
        ? {
            departments: data.departments ?? [],
            canEdit: Boolean(data.can_edit),
            displayName: data.display_name ?? null,
          }
        : null,
    })
  },

  clear: () => set({ profile: null, status: 'idle' }),
}))

export default useProfileStore
