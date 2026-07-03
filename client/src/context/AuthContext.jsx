import { createContext, useContext, useState, useEffect } from 'react'
import { apiFetch } from '../services/api'

const AuthContext = createContext(null)

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [slowLoadMessage, setSlowLoadMessage] = useState('')

  useEffect(() => {
    const loadUser = async () => {
      const controller = new AbortController()
      const timeoutId = setTimeout(() => controller.abort(), 20000) // 20 second timeout
      
      // Show helpful message after 3 seconds
      const messageTimeoutId = setTimeout(() => {
        setSlowLoadMessage('Waking up the server, this may take up to a minute...')
      }, 3000)

      try {
        const response = await apiFetch('/auth/me', {
          signal: controller.signal
        })
        setUser(response.data)
      } catch (err) {
        // If timeout or any error, treat user as not authenticated
        console.log('Initial auth check failed:', err.name === 'AbortError' ? 'Timeout' : err.message)
        setUser(null)
      } finally {
        clearTimeout(timeoutId)
        clearTimeout(messageTimeoutId)
        setSlowLoadMessage('')
        setLoading(false)
      }
    }

    loadUser()
  }, [])

  const register = async (name, email, password) => {
    const response = await apiFetch('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password }),
    })
    localStorage.setItem('accessToken', response.data.accessToken)
    setUser(response.data.user)
    return response.data
  }

  const login = async (email, password) => {
    const response = await apiFetch('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    })
    localStorage.setItem('accessToken', response.data.accessToken)
    setUser(response.data.user)
    return response.data
  }

  const logout = async () => {
    try {
      await apiFetch('/auth/logout', { method: 'POST' })
    } catch (err) {
      console.error('Logout error:', err)
    } finally {
      localStorage.removeItem('accessToken')
      setUser(null)
    }
  }

  return (
    <AuthContext.Provider value={{ user, loading, register, login, logout }}>
      {loading && slowLoadMessage && (
        <div style={{
          position: 'fixed',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          background: 'white',
          padding: '20px 30px',
          borderRadius: '12px',
          boxShadow: '0 4px 20px rgba(0,0,0,0.15)',
          zIndex: 10000,
          textAlign: 'center',
          maxWidth: '400px'
        }}>
          <div style={{ 
            fontSize: '16px', 
            color: '#667eea',
            marginBottom: '10px'
          }}>
            ⏳ {slowLoadMessage}
          </div>
          <div style={{ fontSize: '14px', color: '#666' }}>
            First load after inactivity takes longer.
          </div>
        </div>
      )}
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
