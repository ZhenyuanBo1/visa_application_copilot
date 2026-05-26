import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export const useAuthStore = create(
  persist(
    (set, get) => ({
      token: null,
      user: null,

      login: (token, user) => set({ token, user }),

      logout: () => {
        set({ token: null, user: null })
        window.location.href = '/'
      },

      updateUser: (updates) =>
        set((state) => ({ user: state.user ? { ...state.user, ...updates } : null })),

      isLoggedIn: () => !!get().token,
      isPro: () => get().user?.is_pro ?? false,
    }),
    { name: 'visa-auth' }
  )
)
