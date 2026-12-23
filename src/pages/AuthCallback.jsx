
import React, { useEffect, useRef, useState } from 'react'
import { handleCognitoCallback } from '../services/authService'

export default function AuthCallback() {
  const hasStarted = useRef(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    // Prevent duplicate execution in React StrictMode
    if (hasStarted.current) return

    hasStarted.current = true

    async function processCallback() {
      try {
        await handleCognitoCallback()

        // Reload application so AuthProvider can read the new token
        window.location.replace('/')
      } catch (err) {
        console.error('Cognito callback error:', err)
        setError(err.message || 'Authentication failed.')
      }
    }

    processCallback()
  }, [])

  return (
    <main
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '24px',
        fontFamily: 'Arial, sans-serif',
        textAlign: 'center'
      }}
    >
      <div>
        {error ? (
          <>
            <h2>Authentication Failed</h2>
            <p>{error}</p>

            <button
              type="button"
              onClick={() => window.location.replace('/')}
            >
              Back to Login
            </button>
          </>
        ) : (
          <>
            <h2>Completing Sign In...</h2>
            <p>Please wait while we verify your account.</p>
          </>
        )}
      </div>
    </main>
  )
}
