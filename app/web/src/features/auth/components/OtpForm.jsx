"use client"

import { useState } from "react"

import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import { getApiError } from "@/lib/api-error"
import { notifyError } from "@/lib/notifications"

export function OtpForm({
  onSubmit,
  onResend,
  submitLabel = "Valider",
  resendLabel = "Renvoyer le code",
}) {
  const [code, setCode] = useState("")
  const [error, setError] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isResending, setIsResending] = useState(false)

  async function submit(event) {
    event.preventDefault()
    if (!/^\d{6}$/.test(code)) {
      setError("Saisissez le code à 6 chiffres.")
      return
    }

    setError("")
    setIsSubmitting(true)
    try {
      await onSubmit(code)
    } catch (err) {
      notifyError(err)
      setError(getApiError(err).message)
    } finally {
      setIsSubmitting(false)
    }
  }

  async function resend() {
    setError("")
    setIsResending(true)
    try {
      await onResend()
    } catch (err) {
      notifyError(err)
      setError(getApiError(err).message)
    } finally {
      setIsResending(false)
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-5" noValidate>
      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <div className="flex flex-col gap-2">
        <label htmlFor="otp-code" className="text-sm font-medium">
          Code à 6 chiffres
        </label>
        <Input
          id="otp-code"
          inputMode="numeric"
          autoComplete="one-time-code"
          autoFocus
          maxLength={6}
          value={code}
          disabled={isSubmitting || isResending}
          onChange={(event) => setCode(event.target.value.replace(/\D/g, ""))}
        />
      </div>

      <Button type="submit" size="lg" disabled={isSubmitting || isResending}>
        {isSubmitting ? <Spinner /> : submitLabel}
      </Button>

      {onResend && (
        <Button
          type="button"
          variant="ghost"
          disabled={isSubmitting || isResending}
          onClick={resend}
        >
          {isResending ? <Spinner /> : resendLabel}
        </Button>
      )}
    </form>
  )
}