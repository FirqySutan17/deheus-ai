
import React, { useState } from 'react'

import Login from './pages/Login'
import Chat from './pages/Chat'
import Insights from './pages/Insights'
import Layout from './components/Layout'
import AuthCallback from './pages/AuthCallback'

import { useAuth } from './context/AuthContext'

export default function App() {
  // Handle Cognito callback
  if (window.location.pathname === '/auth/callback') {
    return <AuthCallback />
  }

  const {
    user,
    isAuthenticated,
    isLoading,
    logout
  } = useAuth()

  // NAVIGATION
  const [activePage, setActivePage] = useState('chat')
  const [selectedChatId, setSelectedChatId] = useState(null)

  // CHAT DATA
  const [recentChats, setRecentChats] = useState([])

  // SEARCH
  const [searchValue, setSearchValue] = useState('')

  // CURRENT USER
  const currentUser = isAuthenticated
    ? {
        ...user,
        name: user?.name || 'De Heus User',
        role: 'Sales Agent User'
      }
    : null

  // WAIT FOR AUTH INITIALIZATION
  if (isLoading) {
    return (
      <main
        style={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontFamily: 'Arial, sans-serif'
        }}
      >
        Checking authentication...
      </main>
    )
  }

  // SHOW LOGIN PAGE
  if (!isAuthenticated) {
    return <Login />
  }

  // NAVIGATION
  const handleNavigate = (
    page,
    newChat = false,
    chatId = null
  ) => {
    setActivePage(page)

    if (newChat) {
      setSelectedChatId(null)
      setSearchValue('')

      window.dispatchEvent(
        new Event('sales-agent:new-chat')
      )

      return
    }

    if (chatId) {
      setSelectedChatId(chatId)
    }
  }

  // LOGOUT
  const handleLogout = () => {
    logout()
  }

  return (
    <Layout
      activePage={activePage}
      onNavigate={handleNavigate}
      recentChats={recentChats}
      currentUser={currentUser}
      onLogout={handleLogout}
      searchValue={searchValue}
      onSearchChange={setSearchValue}
    >
      {activePage === 'chat' ? (
        <Chat
          recentChats={recentChats}
          setRecentChats={setRecentChats}
          selectedChatId={selectedChatId}
          searchValue={searchValue}
          currentUser={currentUser}
        />
      ) : (
        <Insights />
      )}
    </Layout>
  )
}
