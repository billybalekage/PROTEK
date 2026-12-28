import toast from "react-hot-toast"

import { getApiError } from "@/lib/api-error"

export function notifySuccess(message) {
  toast.success(message, { id: `success-${message}` })
}

export function notifyError(error) {
  const { message } = getApiError(error)
  toast.error(message, { id: `error-${message}` })
}
