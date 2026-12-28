import axios from "axios"

import {
  clearAccessToken,
  getAccessToken,
  setAccessToken,
} from "@/lib/store"
import { notifyError, notifySuccess } from "@/lib/notifications"

const apiUrl = import.meta.env.VITE_API_URL?.replace(/\/$/, "") || "/api/v1"

export const http = axios.create({
  baseURL: apiUrl,
  withCredentials: true,
  headers: {
    Accept: "application/json",
    "Content-Type": "application/json",
    "X-Protek-Client": "web",
  },
})

http.interceptors.request.use((config) => {
  const token = getAccessToken()

  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  } else {
    delete config.headers.Authorization
  }

  return config
})

let refreshPromise = null

const refreshAccessToken = () => {
  if (!refreshPromise) {
    refreshPromise = http
      .post("/auth/refresh", {}, { _retry: true })
      .then(({ data }) => {
        const { accessToken, accessTokenExpiresAt } = data.data

        setAccessToken(accessToken, accessTokenExpiresAt)
        return accessToken
      })
      .finally(() => {
        refreshPromise = null
      })
  }

  return refreshPromise
}

http.interceptors.response.use(
  (response) => {
    const message = response.data?.message
    if (typeof message === "string" && message.trim()) {
      notifySuccess(message)
    }
    return response
  },
  async (error) => {
    const config = error.config
    const url = config?.url || ""
    const isAuthenticationRequest =
      url.includes("/auth/login") ||
      url.includes("/auth/google") ||
      url.includes("/auth/2fa/verify") ||
      url.includes("/auth/passkeys/authentication/verify")

    if (
      error.response?.status !== 401 ||
      !config ||
      config?._retry ||
      url.includes("/auth/refresh") ||
      isAuthenticationRequest
    ) {
      notifyError(error)
      return Promise.reject(error)
    }

    config._retry = true

    try {
      const accessToken = await refreshAccessToken()
      config.headers.Authorization = `Bearer ${accessToken}`
      return http(config)
    } catch (refreshError) {
      clearAccessToken()
      notifyError(refreshError)
      return Promise.reject(refreshError)
    }
  },
)

export default http