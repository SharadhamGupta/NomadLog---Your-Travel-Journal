/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { authApi, getApiError } from '../api/client.js'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    authApi.me().then(({ data }) => setUser(data.data)).catch(() => setUser(null)).finally(() => setLoading(false))
  }, [])

  const value = useMemo(() => ({
    user,
    loading,
    async login(payload) {
      const { data } = await authApi.login(payload)
      setUser(data.data)
    },
    async register(payload) {
      const { data } = await authApi.register(payload)
      setUser(data.data)
    },
    async logout() {
      await authApi.logout()
      setUser(null)
    },
    async updateProfile(payload) {
      const { data } = await authApi.updateProfile(payload)
      setUser(data.data)
    },
    async uploadAvatar(formData) {
      const { data } = await authApi.uploadAvatar(formData)
      setUser(data.data)
    },
    getApiError,
  }), [loading, user])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  return useContext(AuthContext)
}
