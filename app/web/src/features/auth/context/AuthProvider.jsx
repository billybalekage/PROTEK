"use client"

import { createContext, useCallback, useEffect, useMemo, useState } from "react"

import { getMe, logout as logoutRequest } from "@/features/auth/api/auth.api"
import { clearAccessToken } from "@/lib/store"

export const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [isLoading, setIsLoading] = useState(true)

  const refreshUser = useCallback(async () => {
    try {
      const result = await getMe()
      setUser(result?.user ?? null)
      return result?.user ?? null
    } catch {
      setUser(null)
      return null
    }
  }, [])

  useEffect(() => {
    let active = true

    getMe()
      .then((result) => {
        if (active) setUser(result?.user ?? null)
      })
      .catch(() => {
        if (active) setUser(null)
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })

    return () => {
      active = false
    }
  }, [])

  const logout = useCallback(async () => {
    try {
      await logoutRequest()
    } finally {
      clearAccessToken()
      setUser(null)
    }
  }, [])

  const value = useMemo(
    () => ({
      user,
      isLoading,
      refreshUser,
      logout,
      isAuthenticated: Boolean(user),
    }),
    [user, isLoading, refreshUser, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}