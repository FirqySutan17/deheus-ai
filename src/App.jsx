
import React, { useState } from 'react'

import Login from './pages/Login'
import Chat from './pages/Chat'
import Insights from './pages/Insights'
import Layout from './components/Layout'
import AuthCallback from './pages/AuthCallback'

import { useAuth } from './context/AuthContext'

export default function App() {
  if (window.location.pathname === '/auth/callback') {
    return <AuthCallback />
  }

  return <MainApp />
}

function MainApp() {
  const {
    user,
    isAuthenticated,
    isLoading,
    logout
  } = useAuth()

  const [activePage, setActivePage] = useState('chat')
  const [selectedChatId, setSelectedChatId] = useState(null)
  const [recentChats, setRecentChats] = useState([])
  const [searchValue, setSearchValue] = useState('')

  const currentUser = isAuthenticated
    ? {
        ...user,
        name: user?.name || 'De Heus User',
        role: 'Sales Agent User'
      }
    : null

  if (isLoading) {
    return (
      <main style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontFamily: 'Arial, sans-serif'
      }}>
        Checking authentication...
      </main>
    )
  }

  if (!isAuthenticated) {
    return <Login />
  }

  const handleNavigate = (page, newChat = false, chatId = null) => {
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
