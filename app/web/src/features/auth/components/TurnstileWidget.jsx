import { useEffect, useRef, useState } from "react"

import { Alert, AlertDescription } from "@/components/ui/alert"
import { Spinner } from "@/components/ui/spinner"

const TURNSTILE_SCRIPT_URL =
  "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"

export function TurnstileWidget({ onToken }) {
  const containerRef = useRef(null)
  const onTokenRef = useRef(onToken)
  const siteKey = import.meta.env.VITE_TURNSTILE_SITE_KEY
  const [hasLoaded, setHasLoaded] = useState(() =>
    typeof window !== "undefined" && Boolean(window.turnstile),
  )
  const [error, setError] = useState("")

  useEffect(() => {
    onTokenRef.current = onToken
  }, [onToken])

  useEffect(() => {
    if (!siteKey) return undefined

    let active = true
    let widgetId
    let script =
      document.querySelector('script[src^="https://challenges.cloudflare.com/turnstile/v0/api.js"]')
    const createdScript = !script

    const showError = (message) => {
      if (!active) return
      onTokenRef.current("")
      setError(message)
    }

    const renderWidget = (loadedNow = false) => {
      if (!active || !containerRef.current || !window.turnstile) return

      try {
        widgetId = window.turnstile.render(containerRef.current, {
          sitekey: siteKey,
          callback: (token) => {
            setError("")
            onTokenRef.current(token)
          },
          "expired-callback": () =>
            showError("La vérification a expiré. Veuillez recommencer."),
          "error-callback": () =>
            showError("La vérification a échoué. Veuillez réessayer."),
        })
        if (loadedNow) setHasLoaded(true)
      } catch {
        showError("Le contrôle anti-robot n’a pas pu être chargé.")
      }
    }

    if (window.turnstile) {
      renderWidget()
    } else {
      if (!script) {
        script = document.createElement("script")
        script.src = TURNSTILE_SCRIPT_URL
        script.async = true
        script.defer = true
      }

      const handleLoad = () => renderWidget(true)
      const handleError = () =>
        showError("Le contrôle anti-robot est indisponible. Rechargez la page.")

      script.addEventListener("load", handleLoad)
      script.addEventListener("error", handleError)
      if (createdScript) document.head.appendChild(script)

      return () => {
        active = false
        script.removeEventListener("load", handleLoad)
        script.removeEventListener("error", handleError)
        if (widgetId !== undefined) window.turnstile?.remove(widgetId)
      }
    }

    return () => {
      active = false
      if (widgetId !== undefined) window.turnstile?.remove(widgetId)
    }
  }, [siteKey])

  if (!siteKey) {
    return (
      <Alert variant="destructive">
        <AlertDescription>
          La vérification anti-robot n’est pas configurée. Contactez
          l’administrateur.
        </AlertDescription>
      </Alert>
    )
  }

  return (
    <div className="flex flex-col gap-3">
      {!hasLoaded && !error && (
        <div
          className="flex items-center gap-2 text-sm text-muted-foreground"
          role="status"
          aria-live="polite"
        >
          <Spinner />
          Chargement du contrôle anti-robot…
        </div>
      )}
      <div ref={containerRef} />
      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
    </div>
  )
}
