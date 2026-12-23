
const CHAT_API_URL = import.meta.env.VITE_CHAT_API_URL

// =====================================================
// SEND CHAT MESSAGE
// =====================================================

export async function sendChatMessage({
  prompt,
  conversationId,
  accessToken
}) {
  if (!CHAT_API_URL) {
    throw new Error('Chat API URL is not configured.')
  }

  if (!prompt?.trim()) {
    throw new Error('Message cannot be empty.')
  }

  if (!conversationId) {
    throw new Error('Conversation ID is required.')
  }

  if (!accessToken) {
    throw new Error('Access token is required.')
  }

  const response = await fetch(CHAT_API_URL, {
    method: 'POST',

    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${accessToken}`
    },

    body: JSON.stringify({
      prompt: prompt.trim(),
      conversation_id: conversationId
    })
  })

  // Read response as text first
  const responseText = await response.text()

  let result = null

  try {
    result = responseText
      ? JSON.parse(responseText)
      : null
  } catch {
    result = responseText
  }

  // Handle API errors
  if (!response.ok) {
    const errorMessage =
      typeof result === 'object' && result !== null
        ? result.message ||
          result.error ||
          result.errorMessage
        : result

    throw new Error(
      errorMessage ||
      `Chat API request failed (${response.status}).`
    )
  }

  return result
}
