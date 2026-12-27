import { useEffect, useRef } from "react"

export function TurnstileWidget({ onToken }) {
  const container = useRef(null)

  useEffect(() => {
    const siteKey = import.meta.env.VITE_TURNSTILE_SITE_KEY
    if (!siteKey || !container.current) return

    const render = () => {
      if (!window.turnstile || !container.current) return
      window.turnstile.render(container.current, {
        sitekey: siteKey,
        callback: onToken,
        "expired-callback": () => onToken(""),
      })
    }

    if (window.turnstile) {
      render()
      return
    }

    const script = document.createElement("script")
    script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js"
    script.async = true
    script.onload = render
    document.head.appendChild(script)
    return () => script.remove()
  }, [onToken])

  return <div ref={container} />
}
