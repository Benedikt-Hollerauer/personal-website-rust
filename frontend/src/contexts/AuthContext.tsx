import {
  createContext,
  useContext,
  useState,
  useEffect,
} from 'react'
import type { ReactNode } from 'react'
import { getAuthToken } from '../utils/api'

interface LoginResponse {
  token: string
  pid: string
  name: string
}

interface User {
  pid: string
  name: string
  email: string
}

interface AuthContextType {
  isAuthenticated: boolean
  user: User | null
  isAuthReady: boolean
  login: (email: string, password: string, remember: boolean) => Promise<void>
  logout: () => void
}

const AuthContext = createContext<AuthContextType | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  // A saved token counts as authenticated (optimistic) until /current rejects it
  const [isAuthenticated, setIsAuthenticated] = useState(() => !!getAuthToken())
  const [user, setUser] = useState<User | null>(null)
  const [isAuthReady, setIsAuthReady] = useState(() => !getAuthToken())

  useEffect(() => {
    const token = getAuthToken()
    if (token) {
      // Try to fetch current user data in background
      fetch('/api/auth/current', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      })
        .then((res) => {
          if (res.ok) {
            return res.json()
          } else if (res.status === 401 || res.status === 403) {
            // Only clear token if explicitly unauthorized
            throw new Error('Unauthorized')
          }
          // For other errors (404, 500, etc), keep the token
          return null
        })
        .then((data) => {
          if (data) {
            setUser(data)
          }
          setIsAuthReady(true)
        })
        .catch((err) => {
          // Only clear auth if explicitly unauthorized
          if (err.message === 'Unauthorized') {
            localStorage.removeItem('auth_token')
            sessionStorage.removeItem('auth_token')
            setIsAuthenticated(false)
            setUser(null)
          }
          setIsAuthReady(true)
        })
    }
  }, [])

  const login = async (
    email: string,
    password: string,
    remember: boolean,
  ) => {
    // Loco.rs login endpoint: POST /api/auth/login
    const response = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    })

    if (response.ok) {
      const data: LoginResponse = await response.json()
      
      // Store token based on remember preference
      const storage = remember ? localStorage : sessionStorage
      storage.setItem('auth_token', data.token)

      // Set user data
      setUser({
        pid: data.pid,
        name: data.name,
        email: email,
      })
      setIsAuthenticated(true)
      setIsAuthReady(true)
    } else {
      const errorData = await response.json().catch(() => ({ error: 'Unknown error' }))
      const errorMessage = errorData.description || errorData.error || 'Invalid email or password'
      throw new Error(errorMessage)
    }
  }

  const logout = () => {
    localStorage.removeItem('auth_token')
    sessionStorage.removeItem('auth_token')
    setUser(null)
    setIsAuthenticated(false)
  }

  return (
    <AuthContext.Provider value={{ isAuthenticated, user, isAuthReady, login, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components -- the hook belongs with its provider
export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider')
  }
  return context
}
