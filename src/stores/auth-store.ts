import { create } from 'zustand'
import { AuthService } from "~lib/auth-service"

interface AuthState {
    isAuthenticated: boolean
    token: string | null
    isLoading: boolean
    login: () => Promise<void>
    checkStatus: () => Promise<void>
    logout: () => Promise<void>
}

export const useAuthStore = create<AuthState>((set) => ({
    isAuthenticated: false,
    token: null,
    isLoading: true,

    checkStatus: async () => {
        set({ isLoading: true })
        const token = await AuthService.checkAuth()
        set({
            isAuthenticated: !!token,
            token,
            isLoading: false
        })
    },

    login: async () => {
        set({ isLoading: true })
        try {
            const token = await AuthService.login()
            set({ isAuthenticated: true, token, isLoading: false })
        } catch (error) {
            console.error("Login failed", error)
            set({ isAuthenticated: false, token: null, isLoading: false })
        }
    },

    logout: async () => {
        await AuthService.logout()
        set({ isAuthenticated: false, token: null })
    }
}))
