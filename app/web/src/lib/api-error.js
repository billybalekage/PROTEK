// Lit une erreur axios renvoyée par l'API PROTEK.
// Format du backend : { success: false, error: { code, message, details } }
export class LocalAuthError extends Error {
  constructor(message, { cause } = {}) {
    super(message, { cause })
    this.name = "LocalAuthError"
  }
}

export class BrowserAuthError extends LocalAuthError {
  constructor(message, options) {
    super(message, options)
    this.name = "BrowserAuthError"
  }
}

export function getApiError(err) {
  const response = err?.response
  const error = response?.data?.error

  if (err instanceof LocalAuthError || err?.name === "LocalAuthError" || err?.name === "BrowserAuthError") {
    return {
      status: null,
      code: err.name === "BrowserAuthError" ? "BROWSER_AUTH_ERROR" : "LOCAL_AUTH_ERROR",
      message: err.message,
      details: [],
    }
  }

  if (!response) {
    return {
      status: null,
      code: "NETWORK_ERROR",
      message: "Impossible de joindre le serveur. Vérifiez votre connexion internet.",
      details: [],
    }
  }

  return {
    status: response.status,
    code: error?.code ?? "UNKNOWN_ERROR",
    message: error?.message ?? "Une erreur est survenue. Réessayez.",
    details: Array.isArray(error?.details) ? error.details : [],
  }
}

// Place les erreurs VALIDATION_ERROR (422) sous les bons champs du formulaire.
// Retourne true si au moins une erreur a été placée sur un champ.
export function applyFieldErrors(details, setError, fieldNames) {
  const placed = new Set()

  for (const { field, message } of details) {
    if (field && fieldNames.includes(field) && !placed.has(field)) {
      setError(field, { message })
      placed.add(field)
    }
  }

  return placed.size > 0
}   