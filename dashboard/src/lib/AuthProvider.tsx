import { createContext, useContext, useEffect, useState, type ReactNode } from "react"
import { getToken, logout as apiLogout, type AuthUser } from "@/lib/api"

interface AuthContextType {
  user: AuthUser | null
  token: string | null
  loading: boolean
  setUser: (user: AuthUser | null, token?: string) => void
  logout: () => void
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  token: null,
  loading: true,
  setUser: () => {},
  logout: () => {},
})

export function useAuth() {
  return useContext(AuthContext)
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUserState] = useState<AuthUser | null>(null)
  const [token, setToken] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const stored = getToken()
    if (stored) {
      try {
        const payload = JSON.parse(atob(stored.split(".")[1])) as {
          id?: string
          sub?: string
          email?: string
          name?: string
          role?: "user" | "admin"
        }
        if (payload.role && payload.role !== "admin") {
          apiLogout()
        } else {
          setUserState({
            id: payload.id ?? payload.sub ?? "",
            email: payload.email ?? "",
            name: payload.name,
            role: payload.role,
          })
          setToken(stored)
        }
      } catch {
        apiLogout()
      }
    }
    setLoading(false)
  }, [])

  function setUser(next: AuthUser | null, newToken?: string) {
    setUserState(next)
    if (newToken) setToken(newToken)
  }

  function logout() {
    apiLogout()
    setUserState(null)
    setToken(null)
  }

  return (
    <AuthContext.Provider value={{ user, token, loading, setUser, logout }}>
      {children}
    </AuthContext.Provider>
  )
}
