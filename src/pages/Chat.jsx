
import React, { useEffect, useMemo, useState } from 'react'

import {
  Icon,
  Avatar
} from '../components/ui'

import { useAuth } from '../context/AuthContext'
import { sendChatMessage } from '../services/chatService'

import './Chat.css'

// =====================================================
// CHAT SUGGESTIONS
// =====================================================

const SUGGESTIONS = [
  {
    icon: 'receipt_long',
    title: 'Customer Aging',
    description: 'Show me customers with overdue invoices.',
    prompt: 'Show me the customer aging report.'
  },
  {
    icon: 'trending_up',
    title: 'Sales Performance',
    description: 'Analyze sales performance by business unit.',
    prompt: 'Show me the latest sales performance.'
  },
  {
    icon: 'groups',
    title: 'Customer Overview',
    description: 'Give me an overview of our customers.',
    prompt: 'Give me an overview of our customers.'
  },
  {
    icon: 'payments',
    title: 'Outstanding Invoices',
    description: 'Find invoices that are still outstanding.',
    prompt: 'Show me outstanding customer invoices.'
  }
]

// =====================================================
// FORMAT API RESPONSE
// =====================================================

function formatAssistantResponse(result) {
  if (typeof result === 'string') {
    return result
  }

  if (result === null || result === undefined) {
    return 'The API returned an empty response.'
  }

  // Support common response fields without assuming
  // a single vendor response structure.
  if (typeof result === 'object') {
    const possibleFields = [
      'answer',
      'response',
      'message',
      'output',
      'content'
    ]

    for (const field of possibleFields) {
      if (typeof result[field] === 'string') {
        return result[field]
      }
    }

    // Preserve the complete response if its schema
    // differs from the expected fields.
    return JSON.stringify(result, null, 2)
  }

  return String(result)
}

// =====================================================
// WELCOME
// =====================================================

function Welcome({ onPrompt }) {
  const hour = new Date().getHours()

  const greeting =
    hour < 12
      ? 'Good morning'
      : hour < 18
        ? 'Good afternoon'
        : 'Good evening'

  return (
    <div className="chat-welcome">

      <div className="chat-welcome-icon">
        <Icon name="auto_awesome" size={27} />
      </div>

      <div className="chat-eyebrow">
        DE HEUS SALES INTELLIGENCE
      </div>

      <h1>
        {greeting}, welcome to Sales Agent.
      </h1>

      <p className="chat-welcome-description">
        Your business data, one conversation away.
        <br />
        What would you like to explore today?
      </p>

      <div className="chat-suggestion-grid">

        {SUGGESTIONS.map((item) => (
          <button
            type="button"
            key={item.title}
            className="chat-suggestion-card"
            onClick={() => onPrompt(item.prompt)}
          >
            <span className="chat-suggestion-icon">
              <Icon name={item.icon} size={21} />
            </span>

            <span className="chat-suggestion-content">
              <strong>{item.title}</strong>
              <small>{item.description}</small>
            </span>

            <Icon
              name="north_east"
              size={17}
              className="chat-suggestion-arrow"
            />
          </button>
        ))}

      </div>

      <div className="chat-welcome-note">
        <Icon name="verified_user" size={16} />
        Answers are based on approved De Heus business data and your access permissions.
      </div>

    </div>
  )
}

// =====================================================
// USER MESSAGE
// =====================================================

function UserMessage({ message }) {
  return (
    <div className="chat-user-message">

      <div className="chat-user-bubble">
        {message}
      </div>

      <Avatar
        initials="DU"
        className="chat-user-avatar"
      />

    </div>
  )
}

// =====================================================
// ASSISTANT MESSAGE
// =====================================================

function AssistantMessage({ message }) {
  const content = message.content || ''

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(content)
    } catch (error) {
      console.error('Unable to copy response:', error)
    }
  }

  return (
    <div className="chat-assistant-message">

      <div className="chat-assistant-avatar">
        <Icon name="auto_awesome" size={18} />
      </div>

      <div className="chat-assistant-body">

        <div className="chat-assistant-heading">
          <strong>Sales Agent</strong>
          <span>Just now</span>
        </div>

        <div
          className="chat-response-intro"
          style={{ whiteSpace: 'pre-wrap' }}
        >
          {content}
        </div>

        <div className="chat-response-actions">

          <button
            type="button"
            title="Copy response"
            onClick={handleCopy}
          >
            <Icon name="content_copy" size={16} />
            Copy
          </button>

          <button
            type="button"
            title="Helpful"
          >
            <Icon name="thumb_up" size={16} />
          </button>

          <button
            type="button"
            title="Not helpful"
          >
            <Icon name="thumb_down" size={16} />
          </button>

        </div>

      </div>

    </div>
  )
}

// =====================================================
// TYPING INDICATOR
// =====================================================

function TypingIndicator() {
  return (
    <div className="chat-typing">

      <div className="chat-assistant-avatar">
        <Icon name="auto_awesome" size={18} />
      </div>

      <div className="chat-typing-content">
        <span />
        <span />
        <span />
        <small>Sales Agent is thinking...</small>
      </div>

    </div>
  )
}

// =====================================================
// CHAT COMPOSER
// =====================================================

function ChatComposer({
  value,
  onChange,
  onSend,
  loading
}) {
  return (
    <div className="chat-composer-area">

      <form
        className="chat-composer"
        onSubmit={(event) => {
          event.preventDefault()
          onSend()
        }}
      >

        <textarea
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={(event) => {
            if (
              event.key === 'Enter' &&
              !event.shiftKey &&
              !event.nativeEvent.isComposing
            ) {
              event.preventDefault()
              onSend()
            }
          }}
          placeholder="Ask anything about your customers, sales, or invoices..."
          rows={2}
          disabled={loading}
        />

        <div className="chat-composer-footer">

          <div className="chat-composer-hint">
            <span>Enter</span> to send
            <span className="composer-hint-divider">·</span>
            Shift + Enter for new line
          </div>

          <button
            type="submit"
            className="chat-send-button"
            disabled={!value.trim() || loading}
            aria-label="Send message"
          >
            <Icon name="send" size={18} />
          </button>

        </div>

      </form>

      <p className="chat-disclaimer">
        AI-generated responses may contain errors. Please verify important business information against the source data.
      </p>

    </div>
  )
}

// =====================================================
// MAIN CHAT PAGE
// =====================================================

export default function Chat({
  recentChats = [],
  setRecentChats,
  searchValue = '',
  selectedChatId = null,
  currentUser
}) {
  const { getToken } = useAuth()

  const [input, setInput] = useState('')
  const [activeChatId, setActiveChatId] = useState(null)
  const [loading, setLoading] = useState(false)

  // ---------------------------------------------------
  // ACTIVE CONVERSATION
  // ---------------------------------------------------

  const activeChat = useMemo(
    () => recentChats.find(
      (chat) => chat.id === activeChatId
    ),
    [recentChats, activeChatId]
  )

  const messages = activeChat?.messages || []

  // ---------------------------------------------------
  // FILTER RECENT CHATS
  // ---------------------------------------------------

  const filteredChats = useMemo(() => {
    if (!searchValue.trim()) return recentChats

    return recentChats.filter((chat) =>
      chat.title.toLowerCase().includes(
        searchValue.toLowerCase()
      )
    )
  }, [recentChats, searchValue])

  // ---------------------------------------------------
  // SELECT CHAT
  // ---------------------------------------------------

  useEffect(() => {
    if (selectedChatId) {
      setActiveChatId(selectedChatId)
    }
  }, [selectedChatId])

  // ---------------------------------------------------
  // NEW CHAT EVENT
  // ---------------------------------------------------

  useEffect(() => {
    const handleNewChat = () => {
      setActiveChatId(null)
      setInput('')
      setLoading(false)
    }

    window.addEventListener(
      'sales-agent:new-chat',
      handleNewChat
    )

    return () => {
      window.removeEventListener(
        'sales-agent:new-chat',
        handleNewChat
      )
    }
  }, [])

  // ---------------------------------------------------
  // UPDATE CONVERSATION
  // ---------------------------------------------------

  const updateConversation = (chatId, updater) => {
    setRecentChats?.((previous) =>
      previous.map((chat) =>
        chat.id === chatId
          ? updater(chat)
          : chat
      )
    )
  }

  // ---------------------------------------------------
  // SEND MESSAGE TO VENDOR API
  // ---------------------------------------------------

  const sendMessage = async (text = input) => {
    const question = text.trim()

    if (!question || loading || !setRecentChats) {
      return
    }

    setLoading(true)
    setInput('')

    const now = Date.now()

    // Frontend conversation ID
    let localChatId = activeChatId

    // Vendor conversation ID
    let conversationId = null

    if (!localChatId) {
      localChatId = crypto.randomUUID()
      conversationId = crypto.randomUUID()

      const newConversation = {
        id: localChatId,
        conversationId,
        title: question.length > 42
          ? `${question.slice(0, 42)}...`
          : question,
        createdAt: now,
        updatedAt: now,
        messages: []
      }

      setRecentChats((previous) => [
        newConversation,
        ...previous
      ])

      setActiveChatId(localChatId)
    } else {
      conversationId = activeChat?.conversationId

      // Support conversations created before UUID integration
      if (!conversationId) {
        conversationId = crypto.randomUUID()
      }
    }

    const userMessage = {
      id: crypto.randomUUID(),
      role: 'user',
      content: question
    }

    // Add user message immediately
    setRecentChats((previous) =>
      previous.map((chat) =>
        chat.id === localChatId
          ? {
              ...chat,
              conversationId,
              messages: [
                ...(chat.messages || []),
                userMessage
              ],
              updatedAt: now
            }
          : chat
      )
    )

    try {
      // Get current Cognito access token
      const accessToken = await getToken()

      // Call vendor Chat API
      const result = await sendChatMessage({
        prompt: question,
        conversationId,
        accessToken
      })

      const assistantResponse = formatAssistantResponse(result)

      // Add assistant response
      updateConversation(
        localChatId,
        (chat) => ({
          ...chat,
          messages: [
            ...(chat.messages || []),
            {
              id: crypto.randomUUID(),
              role: 'assistant',
              content: assistantResponse
            }
          ],
          updatedAt: Date.now()
        })
      )

    } catch (error) {
      console.error('Chat API error:', error)

      // Show API error in conversation
      updateConversation(
        localChatId,
        (chat) => ({
          ...chat,
          messages: [
            ...(chat.messages || []),
            {
              id: crypto.randomUUID(),
              role: 'assistant',
              content: `Sorry, I couldn't process your request.\n\n${error.message}`,
              isError: true
            }
          ],
          updatedAt: Date.now()
        })
      )

    } finally {
      setLoading(false)
    }
  }

  // ---------------------------------------------------
  // RENDER
  // ---------------------------------------------------

  return (
    <div className="chat-page">

      <div className="chat-conversation-area">

        {messages.length === 0 ? (
          <Welcome onPrompt={sendMessage} />
        ) : (
          <div className="chat-conversation">

            <div className="chat-date-divider">
              <span>Today</span>
            </div>

            {messages.map((message) => (
              <div key={message.id}>
                {message.role === 'user' ? (
                  <UserMessage
                    message={message.content}
                  />
                ) : (
                  <AssistantMessage
                    message={message}
                  />
                )}
              </div>
            ))}

            {loading && <TypingIndicator />}

          </div>
        )}

      </div>

      <ChatComposer
        value={input}
        onChange={setInput}
        onSend={sendMessage}
        loading={loading}
      />

    </div>
  )
}
