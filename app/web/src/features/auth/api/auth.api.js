import { http } from "@/lib/http"
import { clearAccessToken, setAccessToken } from "@/lib/store"
import { BrowserAuthError } from "@/lib/api-error"

const request = async (method, url, data) => {
  const response = await http.request({ method, url, data })
  const result = response.data?.data

  if (result?.accessToken) {
    setAccessToken(result.accessToken, result.accessTokenExpiresAt)
  }

  return result
}

export const signup = (data) => request("post", "/auth/signup", data)

export const verifyEmail = (data) =>
  request("post", "/auth/verify-email", data)

export const resendCode = (data) =>
  request("post", "/auth/resend-code", data)

export const login = (data) => request("post", "/auth/login", data)

export const loginWithGoogle = (data) =>
  request("post", "/auth/google", data)

export const verifyTwoFactor = (data) =>
  request("post", "/auth/2fa/verify", data)

export const resendTwoFactor = (data) =>
  request("post", "/auth/2fa/resend", data)

export const getPasskeyAuthenticationOptions = () =>
  request("post", "/auth/passkeys/authentication/options")

export const verifyPasskeyAuthentication = (data) =>
  request("post", "/auth/passkeys/authentication/verify", data)

const base64urlToArrayBuffer = (value) => {
  const padding = "=".repeat((4 - (value.length % 4)) % 4)
  const base64 = (value + padding).replace(/-/g, "+").replace(/_/g, "/")
  const binary = atob(base64)
  const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0))
  return bytes.buffer
}

const arrayBufferToBase64url = (value) =>
  btoa(String.fromCharCode(...new Uint8Array(value)))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "")

const prepareAuthenticationOptions = (options) => ({
  ...options,
  challenge: base64urlToArrayBuffer(options.challenge),
  allowCredentials: options.allowCredentials?.map((credential) => ({
    ...credential,
    id: base64urlToArrayBuffer(credential.id),
  })),
})

const prepareRegistrationOptions = (options) => ({
  ...options,
  challenge: base64urlToArrayBuffer(options.challenge),
  user: {
    ...options.user,
    id: base64urlToArrayBuffer(options.user.id),
  },
  excludeCredentials: options.excludeCredentials?.map((credential) => ({
    ...credential,
    id: base64urlToArrayBuffer(credential.id),
  })),
})

const serializeCredential = (credential) => ({
  id: credential.id,
  rawId: arrayBufferToBase64url(credential.rawId),
  type: credential.type,
  response: {
    clientDataJSON: arrayBufferToBase64url(
      credential.response.clientDataJSON,
    ),
    authenticatorData: arrayBufferToBase64url(
      credential.response.authenticatorData,
    ),
    signature: arrayBufferToBase64url(credential.response.signature),
    userHandle: credential.response.userHandle
      ? arrayBufferToBase64url(credential.response.userHandle)
      : undefined,
  },
})

const serializeRegistrationCredential = (credential) => ({
  id: credential.id,
  rawId: arrayBufferToBase64url(credential.rawId),
  type: credential.type,
  response: {
    attestationObject: arrayBufferToBase64url(
      credential.response.attestationObject,
    ),
    clientDataJSON: arrayBufferToBase64url(
      credential.response.clientDataJSON,
    ),
    transports: credential.response.getTransports?.() ?? [],
  },
})

const browserError = (message, cause) =>
  new BrowserAuthError(message, { cause })

const assertExpectedIdentity = async ({ userId, sessionId }) => {
  const result = await getMe()
  if (
    result?.user?.id !== userId ||
    (sessionId && result?.sessionId !== sessionId)
  ) {
    throw browserError(
      "La session a changé. Reconnectez-vous avant de continuer.",
    )
  }
}

export const authenticateWithPasskey = async () => {
  if (!window.PublicKeyCredential || !navigator.credentials) {
    throw browserError(
      "Les clés d'accès ne sont pas prises en charge par ce navigateur.",
    )
  }

  const { challengeId, options } =
    await getPasskeyAuthenticationOptions()
  let credential
  try {
    credential = await navigator.credentials.get({
      publicKey: prepareAuthenticationOptions(options),
    })
  } catch (err) {
    if (err instanceof BrowserAuthError) throw err
    throw browserError(
      err?.message || "Authentification par clé d'accès annulée.",
      err,
    )
  }
  if (!credential) {
    throw browserError("Authentification par clé d'accès annulée.")
  }

  return verifyPasskeyAuthentication({
    challengeId,
    response: serializeCredential(credential),
  })
}

export const registerPasskey = async ({
  deviceName,
  expectedUserId,
  expectedSessionId,
  currentPassword,
} = {}) => {
  if (!window.PublicKeyCredential || !navigator.credentials) {
    throw browserError(
      "Les clés d'accès ne sont pas prises en charge par ce navigateur.",
    )
  }

  await assertExpectedIdentity({
    userId: expectedUserId,
    sessionId: expectedSessionId,
  })
  const { challengeId, options } = await getPasskeyRegistrationOptions({
    currentPassword,
  })
  await assertExpectedIdentity({
    userId: expectedUserId,
    sessionId: expectedSessionId,
  })
  let credential
  try {
    credential = await navigator.credentials.create({
      publicKey: prepareRegistrationOptions(options),
    })
  } catch (err) {
    if (err instanceof BrowserAuthError) throw err
    throw browserError(
      err?.message || "Enregistrement de la clé d'accès annulé.",
      err,
    )
  }
  if (!credential) {
    throw browserError("Enregistrement de la clé d'accès annulé.")
  }
  await assertExpectedIdentity({
    userId: expectedUserId,
    sessionId: expectedSessionId,
  })

  return verifyPasskeyRegistration({
    challengeId,
    response: serializeRegistrationCredential(credential),
    deviceName,
  })
}

export const refresh = () => request("post", "/auth/refresh", {})

export const logout = async (data = {}) => {
  try {
    return await request("post", "/auth/logout", data)
  } finally {
    clearAccessToken()
  }
}

export const forgotPassword = (data) =>
  request("post", "/auth/forgot-password", data)

export const resetPassword = (data) =>
  request("post", "/auth/reset-password", data)

export const getMe = () => request("get", "/auth/me")

export const enableTwoFactor = (data) =>
  request("post", "/auth/2fa/enable", data)

export const verifyTwoFactorEnrollment = (data) =>
  request("post", "/auth/2fa/enable/verify", data)

export const requestDisableTwoFactor = (data) =>
  request("post", "/auth/2fa/disable/request", data)

export const disableTwoFactor = (data) =>
  request("post", "/auth/2fa/disable", data)

export const getPasskeyRegistrationOptions = (data) =>
  request("post", "/auth/passkeys/registration/options", data)

export const verifyPasskeyRegistration = (data) =>
  request("post", "/auth/passkeys/registration/verify", data)

export const acceptInvitation = ({ organizationId, invitationId, token }) =>
  request(
    "post",
    `/organizations/${organizationId}/invitations/accept`,
    { invitationId, token },
  )

export const changePassword = (data) =>
  request("post", "/auth/change-password", data)

export const requestEmailChange = (data) =>
  request("post", "/auth/email-change", data)

export const confirmEmailChange = (data) =>
  request("post", "/auth/email-change/confirm", data)

export const listSessions = () => request("get", "/auth/sessions")

export const revokeOtherSessions = () =>
  request("post", "/auth/sessions/revoke-others")

export const revokeSession = (sessionId) =>
  request("delete", `/auth/sessions/${sessionId}`)

export const authApi = {
  signup,
  verifyEmail,
  resendCode,
  login,
  loginWithGoogle,
  verifyTwoFactor,
  resendTwoFactor,
  getPasskeyAuthenticationOptions,
  verifyPasskeyAuthentication,
  authenticateWithPasskey,
  registerPasskey,
  refresh,
  logout,
  forgotPassword,
  resetPassword,
  getMe,
  enableTwoFactor,
  verifyTwoFactorEnrollment,
  requestDisableTwoFactor,
  disableTwoFactor,
  getPasskeyRegistrationOptions,
  verifyPasskeyRegistration,
  acceptInvitation,
  changePassword,
  requestEmailChange,
  confirmEmailChange,
  listSessions,
  revokeOtherSessions,
  revokeSession,
}

export default authApi
