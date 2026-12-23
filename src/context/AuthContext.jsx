import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback
} from 'react'

import {
  loginWithCognito,
  logoutFromCognito,
  getAccessToken
} from '../services/authService'

// =====================================================
// CREATE AUTH CONTEXT
// =====================================================

const AuthContext = createContext(null)

// =====================================================
// AUTH PROVIDER
// =====================================================

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [authError, setAuthError] = useState(null)

  // ---------------------------------------------------
  // INITIALIZE AUTHENTICATION
  // ---------------------------------------------------

  useEffect(() => {
    let mounted = true

    async function initializeAuth() {
      try {
        const token = await getAccessToken()

        if (mounted && token) {
          setIsAuthenticated(true)
          setUser({ authenticated: true })
        }
      } catch (error) {
        if (mounted) {
          setIsAuthenticated(false)
          setUser(null)
        }
      } finally {
        if (mounted) {
          setIsLoading(false)
        }
      }
    }

    initializeAuth()

    return () => {
      mounted = false
    }
  }, [])

  // ---------------------------------------------------
  // LOGIN
  // ---------------------------------------------------

  const login = useCallback(async () => {
    try {
      setAuthError(null)

      await loginWithCognito()
    } catch (error) {
      setAuthError(error.message)
      throw error
    }
  }, [])

  // ---------------------------------------------------
  // LOGOUT
  // ---------------------------------------------------

  const logout = useCallback(() => {
    setAuthError(null)
    logoutFromCognito()
  }, [])

  // ---------------------------------------------------
  // GET CURRENT ACCESS TOKEN
  // ---------------------------------------------------

  const getToken = useCallback(async () => {
    try {
      return await getAccessToken()
    } catch (error) {
      setIsAuthenticated(false)
      setUser(null)
      throw error
    }
  }, [])

  // ---------------------------------------------------
  // CONTEXT VALUE
  // ---------------------------------------------------

  const value = {
    user,
    isAuthenticated,
    isLoading,
    authError,
    login,
    logout,
    getToken
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}

// =====================================================
// CUSTOM AUTH HOOK
// =====================================================

export function useAuth() {
  const context = useContext(AuthContext)

  if (!context) {
    throw new Error(
      'useAuth must be used inside AuthProvider'
    )
  }

  return context
}
