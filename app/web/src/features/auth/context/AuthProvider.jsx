"use client"

import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react"

import { getMe, logout as logoutRequest } from "@/features/auth/api/auth.api"
import { clearAccessToken } from "@/lib/store"

export const AuthContext = createContext(null)
const LOCAL_LOGOUT_FLAG = "protek_local_logout"
const NETWORK_TIMEOUT_MS = 5000

const getMeWithTimeout = () =>
  Promise.race([
    getMe(),
    new Promise((_, reject) =>
      setTimeout(
        () => reject(new Error("Délai de connexion dépassé")),
        NETWORK_TIMEOUT_MS,
      ),
    ),
  ])

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [sessionId, setSessionId] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const requestGeneration = useRef(0)

  const setAuthenticatedUser = useCallback((result) => {
    requestGeneration.current += 1
    setUser(result?.user ?? null)
    setSessionId(result?.sessionId ?? null)
    sessionStorage.removeItem(LOCAL_LOGOUT_FLAG)
  }, [])

  const refreshUser = useCallback(async () => {
    const generation = requestGeneration.current
    try {
      const result = await getMe()
      if (generation !== requestGeneration.current) return null
      setUser(result?.user ?? null)
      setSessionId(result?.sessionId ?? null)
      return result?.user ?? null
    } catch {
      if (generation === requestGeneration.current) {
        setUser(null)
        setSessionId(null)
      }
      return null
    }
  }, [])

  useEffect(() => {
    let active = true
    const generation = requestGeneration.current

    if (sessionStorage.getItem(LOCAL_LOGOUT_FLAG) === "1") {
      setIsLoading(false)
      return () => {
        active = false
      }
    }

    getMeWithTimeout()
      .then((result) => {
        if (active && generation === requestGeneration.current) {
          setUser(result?.user ?? null)
          setSessionId(result?.sessionId ?? null)
        }
      })
      .catch(() => {
        if (active && generation === requestGeneration.current) {
          setUser(null)
          setSessionId(null)
        }
      })
      .finally(() => {
        if (active && generation === requestGeneration.current) {
          setIsLoading(false)
        }
      })

    return () => {
      active = false
    }
  }, [])

  const logout = useCallback(async () => {
    requestGeneration.current += 1
    try {
      await logoutRequest()
      sessionStorage.removeItem(LOCAL_LOGOUT_FLAG)
    } finally {
      clearAccessToken()
      setUser(null)
      setSessionId(null)
    }
  }, [])

  const value = useMemo(
    () => ({
      user,
      sessionId,
      isLoading,
      refreshUser,
      setAuthenticatedUser,
      logout,
      isAuthenticated: Boolean(user),
    }),
    [user, sessionId, isLoading, refreshUser, setAuthenticatedUser, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}