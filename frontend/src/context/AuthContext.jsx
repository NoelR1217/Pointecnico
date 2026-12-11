import React, { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { authService, getAuthToken, setAuthToken } from '../services/api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [checkingAuth, setCheckingAuth] = useState(true)

  const refreshProfile = useCallback(async () => {
    const token = getAuthToken()
    if (!token) {
      setUser(null)
      setCheckingAuth(false)
      return
    }
    try {
      const profile = await authService.getMe()
      setUser(profile)
    } catch (err) {
      setAuthToken(null)
      setUser(null)
    } finally {
      setCheckingAuth(false)
    }
  }, [])

  useEffect(() => {
    refreshProfile()
  }, [refreshProfile])

  const login = async (username, password) => {
    const data = await authService.login(username, password)
    setUser(data.user)
    return data.user
  }

  const register = async (payload) => {
    const data = await authService.register(payload)
    setUser(data.user)
    return data.user
  }

  const logout = async () => {
    await authService.logout()
    setUser(null)
  }

  const value = {
    user,
    checkingAuth,
    isAuthenticated: Boolean(user),
    isGestorOrAdmin: Boolean(user && (user.is_gestor || user.is_admin)),
    isAdmin: Boolean(user?.is_admin),
    login,
    register,
    logout,
    refreshProfile,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth debe usarse dentro de AuthProvider')
  return ctx
}
