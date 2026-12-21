"use client"

import { useContext } from "react"

import { AuthContext } from "@/features/auth/context/AuthProvider"

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error("useAuth doit être utilisé dans AuthProvider.")
  }
  return context
}