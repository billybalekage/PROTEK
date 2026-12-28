"use client"

import { useState } from "react"

import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import {
  changePassword,
  confirmEmailChange,
  disableTwoFactor,
  enableTwoFactor,
  registerPasskey,
  requestDisableTwoFactor,
  requestEmailChange,
  verifyTwoFactorEnrollment,
} from "@/features/auth/api/auth.api"
import { useAuth } from "@/features/auth/hooks/useAuth"
import { getApiError } from "@/lib/api-error"
import { notifyError, notifySuccess } from "@/lib/notifications"

function Field({ label, children }) {
  return (
    <div className="flex flex-col gap-2">
      <label className="text-sm font-medium">{label}</label>
      {children}
    </div>
  )
}

export default function AccountPage() {
  const { user, sessionId, refreshUser } = useAuth()
  const [message, setMessage] = useState("")
  const [error, setError] = useState("")
  const [busy, setBusy] = useState("")
  const [currentPassword, setCurrentPassword] = useState("")
  const [newPassword, setNewPassword] = useState("")
  const [newEmail, setNewEmail] = useState("")
  const [emailCode, setEmailCode] = useState("")
  const [twoFactorCode, setTwoFactorCode] = useState("")
  const [twoFactorStep, setTwoFactorStep] = useState("")
  const [emailStep, setEmailStep] = useState(false)

  async function run(key, callback, successMessage) {
    setBusy(key)
    setError("")
    setMessage("")
    try {
      const result = await callback()
      await refreshUser()
      const notice = result?.message || successMessage
      setMessage(notice)
      notifySuccess(notice)
      return result
    } catch (err) {
      notifyError(err)
      setError(getApiError(err).message)
      return null
    } finally {
      setBusy("")
    }
  }

  async function submitPassword(event) {
    event.preventDefault()
    await run(
      "password",
      () => changePassword({ currentPassword, newPassword }),
      "Mot de passe modifié.",
    )
  }

  async function submitEmail(event) {
    event.preventDefault()
    const result = await run(
      "email",
      () => requestEmailChange({ newEmail, currentPassword }),
      "Un code de confirmation a été envoyé à votre nouvelle adresse.",
    )
    if (result) setEmailStep(true)
  }

  async function confirmEmail(event) {
    event.preventDefault()
    const result = await run(
      "email-confirm",
      () => confirmEmailChange({ code: emailCode }),
      "Adresse e-mail modifiée.",
    )
    if (result) setEmailStep(false)
  }

  async function startTwoFactor() {
    const result = await run(
      "2fa-start",
      () => enableTwoFactor({ currentPassword }),
      "Un code a été envoyé pour activer la double authentification.",
    )
    if (result) setTwoFactorStep("enable")
  }

  async function startDisableTwoFactor() {
    const result = await run(
      "2fa-start",
      () => requestDisableTwoFactor({ currentPassword }),
      "Un code a été envoyé pour désactiver la double authentification.",
    )
    if (result) setTwoFactorStep("disable")
  }

  async function confirmTwoFactor(event) {
    event.preventDefault()
    const callback =
      twoFactorStep === "disable"
        ? () => disableTwoFactor({ code: twoFactorCode })
        : () => verifyTwoFactorEnrollment({ code: twoFactorCode })
    const result = await run(
      "2fa-confirm",
      callback,
      twoFactorStep === "disable"
        ? "Double authentification désactivée."
        : "Double authentification activée.",
    )
    if (result) setTwoFactorStep("")
  }

  async function registerKey() {
    await run(
      "passkey",
      () =>
        registerPasskey({
          deviceName: "Navigateur",
          expectedUserId: user?.id,
          expectedSessionId: sessionId,
          currentPassword,
        }),
      "Clé d’accès ajoutée à votre compte.",
    )
  }

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-6">
      <div>
        <h1 className="text-2xl font-bold">Mon compte</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {user?.fullName} · {user?.email}
        </p>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      {message && (
        <Alert>
          <AlertDescription>{message}</AlertDescription>
        </Alert>
      )}

      <section className="flex flex-col gap-4 rounded-lg border p-5">
        <h2 className="text-lg font-semibold">Changer le mot de passe</h2>
        <form onSubmit={submitPassword} className="flex flex-col gap-4">
          <Field label="Mot de passe actuel">
            <Input
              type="password"
              autoComplete="current-password"
              value={currentPassword}
              onChange={(event) => setCurrentPassword(event.target.value)}
            />
          </Field>
          <Field label="Nouveau mot de passe">
            <Input
              type="password"
              autoComplete="new-password"
              value={newPassword}
              onChange={(event) => setNewPassword(event.target.value)}
            />
          </Field>
          <Button type="submit" disabled={busy === "password"}>
            {busy === "password" ? <Spinner /> : "Changer"}
          </Button>
        </form>
      </section>

      <section className="flex flex-col gap-4 rounded-lg border p-5">
        <h2 className="text-lg font-semibold">Adresse e-mail</h2>
        {!emailStep ? (
          <form onSubmit={submitEmail} className="flex flex-col gap-4">
            <Field label="Nouvelle adresse">
              <Input
                type="email"
                value={newEmail}
                onChange={(event) => setNewEmail(event.target.value)}
              />
            </Field>
            <Field label="Mot de passe actuel">
              <Input
                type="password"
                value={currentPassword}
                onChange={(event) => setCurrentPassword(event.target.value)}
              />
            </Field>
            <Button type="submit" disabled={busy === "email"}>
              {busy === "email" ? <Spinner /> : "Envoyer le code"}
            </Button>
          </form>
        ) : (
          <form onSubmit={confirmEmail} className="flex flex-col gap-4">
            <Field label="Code reçu sur la nouvelle adresse">
              <Input
                inputMode="numeric"
                maxLength={6}
                value={emailCode}
                onChange={(event) =>
                  setEmailCode(event.target.value.replace(/\D/g, ""))
                }
              />
            </Field>
            <Button type="submit" disabled={busy === "email-confirm"}>
              {busy === "email-confirm" ? <Spinner /> : "Confirmer"}
            </Button>
          </form>
        )}
      </section>

      <section className="flex flex-col gap-4 rounded-lg border p-5">
        <h2 className="text-lg font-semibold">Sécurité</h2>
        <p className="text-sm text-muted-foreground">
          Double authentification :{" "}
          {user?.twoFactorEnabled ? "activée" : "désactivée"}
        </p>
        {!twoFactorStep ? (
          <Button
            variant="outline"
            disabled={busy === "2fa-start"}
            onClick={
              user?.twoFactorEnabled
                ? startDisableTwoFactor
                : startTwoFactor
            }
          >
            {busy === "2fa-start" ? (
              <Spinner />
            ) : user?.twoFactorEnabled ? (
              "Désactiver la 2FA"
            ) : (
              "Activer la 2FA"
            )}
          </Button>
        ) : (
          <form onSubmit={confirmTwoFactor} className="flex flex-col gap-4">
            <Field label="Code reçu par e-mail">
              <Input
                inputMode="numeric"
                maxLength={6}
                value={twoFactorCode}
                onChange={(event) =>
                  setTwoFactorCode(event.target.value.replace(/\D/g, ""))
                }
              />
            </Field>
            <Button type="submit" disabled={busy === "2fa-confirm"}>
              {busy === "2fa-confirm" ? <Spinner /> : "Confirmer"}
            </Button>
          </form>
        )}

        <Button
          variant="outline"
          disabled={busy === "passkey"}
          onClick={registerKey}
        >
          {busy === "passkey" ? <Spinner /> : "Ajouter une clé d'accès"}
        </Button>
      </section>
    </main>
  )
}
