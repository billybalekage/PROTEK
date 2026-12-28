"use client"

import { useState } from "react"

import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import { getApiError } from "@/lib/api-error"
import { notifyError } from "@/lib/notifications"

export function ResetPasswordForm({ initialEmail = "", onSubmit }) {
  const [email, setEmail] = useState(initialEmail)
  const [code, setCode] = useState("")
  const [newPassword, setNewPassword] = useState("")
  const [error, setError] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function submit(event) {
    event.preventDefault()
    setError("")
    setIsSubmitting(true)
    try {
      await onSubmit({ email, code, newPassword })
    } catch (err) {
      notifyError(err)
      setError(getApiError(err).message)
    } finally {
      setIsSubmitting(false)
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
        <label htmlFor="reset-email" className="text-sm font-medium">
          Adresse e-mail
        </label>
        <Input
          id="reset-email"
          type="email"
          autoComplete="email"
          value={email}
          disabled={isSubmitting}
          onChange={(event) => setEmail(event.target.value)}
        />
      </div>
      <div className="flex flex-col gap-2">
        <label htmlFor="reset-code" className="text-sm font-medium">
          Code à 6 chiffres
        </label>
        <Input
          id="reset-code"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={6}
          value={code}
          disabled={isSubmitting}
          onChange={(event) => setCode(event.target.value.replace(/\D/g, ""))}
        />
      </div>
      <div className="flex flex-col gap-2">
        <label htmlFor="reset-password" className="text-sm font-medium">
          Nouveau mot de passe
        </label>
        <Input
          id="reset-password"
          type="password"
          autoComplete="new-password"
          value={newPassword}
          disabled={isSubmitting}
          onChange={(event) => setNewPassword(event.target.value)}
        />
      </div>
      <Button
        type="submit"
        size="lg"
        disabled={
          isSubmitting ||
          !email.trim() ||
          !/^\d{6}$/.test(code) ||
          newPassword.length < 10
        }
      >
        {isSubmitting ? <Spinner /> : "Réinitialiser"}
      </Button>
    </form>
  )
}