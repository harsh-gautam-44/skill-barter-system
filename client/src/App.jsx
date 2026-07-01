import { Component } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { Provider } from 'react-redux'
import { store } from './app/store'
import { AuthProvider } from './context/AuthContext'
import { SocketProvider } from './context/SocketContext'
import Navbar from './components/layout/Navbar'
import PrivateRoute from './components/layout/PrivateRoute'
import LoginPage from './pages/LoginPage'
import RegisterPage from './pages/RegisterPage'
import DashboardPage from './pages/DashboardPage'
import ProfilePage from './pages/ProfilePage'
import PublicProfilePage from './pages/PublicProfilePage'
import MatchesPage from './pages/MatchesPage'
import ChatPage from './pages/ChatPage'
import SessionsPage from './pages/SessionsPage'
import FeedPage from './pages/FeedPage'
import VerificationPage from './pages/VerificationPage'

class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false }
  }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={styles.errorBoundary}>
          <h1 style={styles.errorTitle}>Something went wrong</h1>
          <p style={styles.errorText}>Refresh the page or return to the dashboard.</p>
        </div>
      )
    }

    return this.props.children
  }
}

function App() {
  return (
    <Provider store={store}>
      <ErrorBoundary>
        <BrowserRouter>
          <AuthProvider>
            <SocketProvider>
              <Navbar />
              <Routes>
                <Route path="/" element={<Navigate to="/dashboard" replace />} />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />

                <Route element={<PrivateRoute />}>
                  <Route path="/dashboard" element={<DashboardPage />} />
                  <Route path="/profile" element={<ProfilePage />} />
                  <Route path="/profile/:userId" element={<PublicProfilePage />} />
                  <Route path="/matches" element={<MatchesPage />} />
                  <Route path="/chat/:matchId" element={<ChatPage />} />
                  <Route path="/sessions" element={<SessionsPage />} />
                  <Route path="/feed" element={<FeedPage />} />
                  <Route path="/verification" element={<VerificationPage />} />
                </Route>
              </Routes>
            </SocketProvider>
          </AuthProvider>
        </BrowserRouter>
      </ErrorBoundary>
    </Provider>
  )
}

const styles = {
  errorBoundary: {
    padding: '3rem',
    maxWidth: '720px',
    margin: '0 auto',
    color: '#333',
  },
  errorTitle: {
    margin: '0 0 0.75rem 0',
    fontSize: '1.8rem',
  },
  errorText: {
    margin: 0,
    color: '#666',
  },
}

export default App
