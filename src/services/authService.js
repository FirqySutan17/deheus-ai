
const COGNITO_DOMAIN = import.meta.env.VITE_COGNITO_DOMAIN
const CLIENT_ID = import.meta.env.VITE_COGNITO_CLIENT_ID
const REDIRECT_URI = import.meta.env.VITE_COGNITO_REDIRECT_URI
const LOGOUT_URI = import.meta.env.VITE_COGNITO_LOGOUT_URI
const SCOPES = import.meta.env.VITE_COGNITO_SCOPES

const STORAGE_KEYS = {
  accessToken: 'sales_agent_access_token',
  refreshToken: 'sales_agent_refresh_token',
  expiresAt: 'sales_agent_token_expires_at',
  codeVerifier: 'sales_agent_code_verifier',
  oauthState: 'sales_agent_oauth_state'
}

// =====================================================
// CONFIGURATION VALIDATION
// =====================================================

function validateConfig() {
  const required = {
    COGNITO_DOMAIN,
    CLIENT_ID,
    REDIRECT_URI,
    LOGOUT_URI,
    SCOPES
  }

  const missing = Object.entries(required)
    .filter(([, value]) => !value)
    .map(([key]) => key)

  if (missing.length > 0) {
    throw new Error(
      `Missing Cognito configuration: ${missing.join(', ')}`
    )
  }
}

// =====================================================
// PKCE UTILITIES
// =====================================================

function base64UrlEncode(bytes) {
  let binary = ''

  bytes.forEach(byte => {
    binary += String.fromCharCode(byte)
  })

  return btoa(binary)
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '')
}

function generateRandomString(length = 32) {
  const randomBytes = new Uint8Array(length)

  window.crypto.getRandomValues(randomBytes)

  return base64UrlEncode(randomBytes)
}

async function generateCodeChallenge(verifier) {
  const encoder = new TextEncoder()

  const data = encoder.encode(verifier)

  const digest = await window.crypto.subtle.digest(
    'SHA-256',
    data
  )

  return base64UrlEncode(new Uint8Array(digest))
}

// =====================================================
// START LOGIN
// =====================================================

export async function loginWithCognito() {
  validateConfig()

  const codeVerifier = generateRandomString(32)
  const codeChallenge = await generateCodeChallenge(codeVerifier)
  const state = generateRandomString(32)

  // Store temporary PKCE values for callback validation
  sessionStorage.setItem(
    STORAGE_KEYS.codeVerifier,
    codeVerifier
  )

  sessionStorage.setItem(
    STORAGE_KEYS.oauthState,
    state
  )

  const authorizeUrl = new URL(
    '/oauth2/authorize',
    COGNITO_DOMAIN
  )

  const params = {
    response_type: 'code',
    client_id: CLIENT_ID,
    redirect_uri: REDIRECT_URI,
    scope: SCOPES,
    code_challenge: codeChallenge,
    code_challenge_method: 'S256',
    state
  }

  Object.entries(params).forEach(([key, value]) => {
    authorizeUrl.searchParams.set(key, value)
  })

  // Redirect user to Cognito login
  window.location.assign(authorizeUrl.toString())
}

// =====================================================
// HANDLE AUTHENTICATION CALLBACK
// =====================================================

export async function handleCognitoCallback() {
  validateConfig()

  const urlParams = new URLSearchParams(
    window.location.search
  )

  const error = urlParams.get('error')

  if (error) {
    const description = urlParams.get('error_description')

    throw new Error(
      description || error
    )
  }

  const code = urlParams.get('code')
  const returnedState = urlParams.get('state')

  const savedState = sessionStorage.getItem(
    STORAGE_KEYS.oauthState
  )

  const codeVerifier = sessionStorage.getItem(
    STORAGE_KEYS.codeVerifier
  )

  if (!code || !returnedState || !savedState || !codeVerifier) {
    throw new Error('Invalid authentication callback.')
  }

  // Prevent OAuth state mismatch / CSRF
  if (returnedState !== savedState) {
    throw new Error('Authentication state validation failed.')
  }

  const body = new URLSearchParams({
    grant_type: 'authorization_code',
    client_id: CLIENT_ID,
    code,
    redirect_uri: REDIRECT_URI,
    code_verifier: codeVerifier
  })

  const response = await fetch(
    `${COGNITO_DOMAIN}/oauth2/token`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded'
      },
      body: body.toString()
    }
  )

  const result = await response.json()

  if (!response.ok) {
    throw new Error(
      result.error_description ||
      result.error ||
      'Failed to exchange authorization code.'
    )
  }

  if (!result.access_token) {
    throw new Error('Access token was not returned by Cognito.')
  }

  // Store token in current browser session
  sessionStorage.setItem(
    STORAGE_KEYS.accessToken,
    result.access_token
  )

  if (result.refresh_token) {
    sessionStorage.setItem(
      STORAGE_KEYS.refreshToken,
      result.refresh_token
    )
  }

  sessionStorage.setItem(
    STORAGE_KEYS.expiresAt,
    String(Date.now() + result.expires_in * 1000)
  )

  // Remove temporary PKCE values
  sessionStorage.removeItem(STORAGE_KEYS.codeVerifier)
  sessionStorage.removeItem(STORAGE_KEYS.oauthState)

  // Remove authorization code from browser URL
  window.history.replaceState(
    {},
    document.title,
    window.location.pathname
  )

  return result
}

// =====================================================
// REFRESH ACCESS TOKEN
// =====================================================

async function refreshAccessToken() {
  const refreshToken = sessionStorage.getItem(
    STORAGE_KEYS.refreshToken
  )

  if (!refreshToken) {
    throw new Error('AUTH_SESSION_EXPIRED')
  }

  const body = new URLSearchParams({
    grant_type: 'refresh_token',
    client_id: CLIENT_ID,
    refresh_token: refreshToken
  })

  const response = await fetch(
    `${COGNITO_DOMAIN}/oauth2/token`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded'
      },
      body: body.toString()
    }
  )

  const result = await response.json()

  if (!response.ok || !result.access_token) {
    clearAuthSession()
    throw new Error('AUTH_SESSION_EXPIRED')
  }

  sessionStorage.setItem(
    STORAGE_KEYS.accessToken,
    result.access_token
  )

  // Cognito may return a rotated refresh token
  if (result.refresh_token) {
    sessionStorage.setItem(
      STORAGE_KEYS.refreshToken,
      result.refresh_token
    )
  }

  sessionStorage.setItem(
    STORAGE_KEYS.expiresAt,
    String(Date.now() + result.expires_in * 1000)
  )

  return result.access_token
}

// =====================================================
// GET VALID ACCESS TOKEN
// =====================================================

export async function getAccessToken() {
  const accessToken = sessionStorage.getItem(
    STORAGE_KEYS.accessToken
  )

  const expiresAt = Number(
    sessionStorage.getItem(STORAGE_KEYS.expiresAt)
  )

  if (!accessToken || !expiresAt) {
    throw new Error('AUTH_SESSION_EXPIRED')
  }

  // Refresh 60 seconds before expiration
  if (Date.now() >= expiresAt - 60000) {
    return await refreshAccessToken()
  }

  return accessToken
}

// =====================================================
// CHECK AUTHENTICATION
// =====================================================

export function isAuthenticated() {
  const token = sessionStorage.getItem(
    STORAGE_KEYS.accessToken
  )

  const expiresAt = Number(
    sessionStorage.getItem(STORAGE_KEYS.expiresAt)
  )

  return Boolean(
    token &&
    expiresAt &&
    Date.now() < expiresAt
  )
}

// =====================================================
// CLEAR AUTHENTICATION SESSION
// =====================================================

export function clearAuthSession() {
  Object.values(STORAGE_KEYS).forEach(key => {
    sessionStorage.removeItem(key)
  })
}

// =====================================================
// LOGOUT
// =====================================================

export function logoutFromCognito() {
  validateConfig()

  clearAuthSession()

  const logoutUrl = new URL(
    '/logout',
    COGNITO_DOMAIN
  )

  logoutUrl.searchParams.set('client_id', CLIENT_ID)
  logoutUrl.searchParams.set('logout_uri', LOGOUT_URI)

  window.location.assign(logoutUrl.toString())
}
