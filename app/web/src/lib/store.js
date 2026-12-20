let accessToken = null
let accessTokenExpiresAt = null

export function getAccessToken() {
  if (!accessToken) return null

  if (
    accessTokenExpiresAt &&
    new Date(accessTokenExpiresAt).getTime() <= Date.now()
  ) {
    clearAccessToken()
    return null
  }

  return accessToken
}

export function setAccessToken(token, expiresAt = null) {
  accessToken = token
  accessTokenExpiresAt = expiresAt
}

export function clearAccessToken() {
  accessToken = null
  accessTokenExpiresAt = null
}