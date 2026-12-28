"use client"

import { useState } from "react"

import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import { getApiError } from "@/lib/api-error"
import { notifyError } from "@/lib/notifications"

export function ForgotPasswordForm({ onSubmit }) {
  const [email, setEmail] = useState("")
  const [error, setError] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function submit(event) {
    event.preventDefault()
    setError("")
    setIsSubmitting(true)
    try {
      await onSubmit(email)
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
        <label htmlFor="forgot-email" className="text-sm font-medium">
          Adresse e-mail
        </label>
        <Input
          id="forgot-email"
          type="email"
          autoComplete="email"
          autoFocus
          value={email}
          disabled={isSubmitting}
          onChange={(event) => setEmail(event.target.value)}
        />
      </div>
      <Button type="submit" size="lg" disabled={isSubmitting || !email.trim()}>
        {isSubmitting ? <Spinner /> : "Envoyer le code"}
      </Button>
    </form>
  )
}