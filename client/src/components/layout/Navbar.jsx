import { useState, useEffect, useRef } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { useSocket } from '../../context/SocketContext'
import CreditsWidget from '../credits/CreditsWidget'

const Navbar = () => {
  const { user, logout } = useAuth()
  const socket = useSocket()
  const navigate = useNavigate()
  const [notifications, setNotifications] = useState([])
  const [showDropdown, setShowDropdown] = useState(false)
  const dropdownRef = useRef(null)

  useEffect(() => {
    if (!socket || !user) return

    const handleSessionRequest = (data) => {
      setNotifications(prev => [{
        id: Date.now(),
        message: `${data.requesterName || 'Someone'} requested a session with you`,
        timestamp: new Date(),
        read: false,
      }, ...prev])
    }

    const handleMatchRequested = (data) => {
      setNotifications(prev => [{
        id: Date.now(),
        message: `${data.requesterName || 'Someone'} sent you a match request`,
        timestamp: new Date(),
        read: false,
      }, ...prev])
    }

    const handleMatchAccepted = (data) => {
      setNotifications(prev => [{
        id: Date.now(),
        message: `${data.userName || 'Someone'} accepted your match request`,
        timestamp: new Date(),
        read: false,
      }, ...prev])
    }

    const handleSessionAccepted = (data) => {
      setNotifications(prev => [{
        id: Date.now(),
        message: `${data.teacherName || 'Someone'} accepted your session request`,
        timestamp: new Date(),
        read: false,
      }, ...prev])
    }

    const handleSessionCompleted = (data) => {
      setNotifications(prev => [{
        id: Date.now(),
        message: `Session completed: ${data.skill || 'Unknown skill'}`,
        timestamp: new Date(),
        read: false,
      }, ...prev])
    }

    const handleRaiseDispute = (data) => {
      setNotifications(prev => [{
        id: Date.now(),
        message: `${data.userName || 'Someone'} raised a dispute on a session`,
        timestamp: new Date(),
        read: false,
      }, ...prev])
    }

    socket.on('session_request', handleSessionRequest)
    socket.on('match_requested', handleMatchRequested)
    socket.on('match_accepted', handleMatchAccepted)
    socket.on('session_accepted', handleSessionAccepted)
    socket.on('session_completed', handleSessionCompleted)
    socket.on('raiseDispute', handleRaiseDispute)

    return () => {
      socket.off('session_request', handleSessionRequest)
      socket.off('match_requested', handleMatchRequested)
      socket.off('match_accepted', handleMatchAccepted)
      socket.off('session_accepted', handleSessionAccepted)
      socket.off('session_completed', handleSessionCompleted)
      socket.off('raiseDispute', handleRaiseDispute)
    }
  }, [socket, user])

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setShowDropdown(false)
      }
    }

    if (showDropdown) {
      document.addEventListener('mousedown', handleClickOutside)
      return () => document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [showDropdown])

  const handleLogout = async () => {
    setNotifications([])
    await logout()
    navigate('/login')
  }

  const handleBellClick = () => {
    setShowDropdown(!showDropdown)
    if (!showDropdown) {
      setNotifications(prev => prev.map(n => ({ ...n, read: true })))
    }
  }

  const unreadCount = notifications.filter(n => !n.read).length

  const formatNotificationTime = (timestamp) => {
    const now = new Date()
    const diff = now - timestamp
    const minutes = Math.floor(diff / 60000)
    const hours = Math.floor(diff / 3600000)
    const days = Math.floor(diff / 86400000)

    if (minutes < 1) return 'Just now'
    if (minutes < 60) return `${minutes}m ago`
    if (hours < 24) return `${hours}h ago`
    return `${days}d ago`
  }

  return (
    <nav style={styles.nav}>
      <div style={styles.container}>
        <Link to="/" style={styles.logo}>
          Skill Barter
        </Link>

        <div style={styles.links}>
          {user ? (
            <>
              <Link to="/dashboard" style={styles.link}>Dashboard</Link>
              <Link to="/feed" style={styles.link}>Feed</Link>
              <Link to="/matches" style={styles.link}>Matches</Link>
              <Link to="/sessions" style={styles.link}>Sessions</Link>
              <Link to="/profile" style={styles.link}>Profile</Link>
              <Link to="/verification" style={styles.link}>Verify Skills</Link>
              <CreditsWidget />
              <div style={styles.bellWrapper} ref={dropdownRef}>
                <button onClick={handleBellClick} style={styles.bellButton}>
                  🔔
                  {unreadCount > 0 && (
                    <span style={styles.badge}>{unreadCount}</span>
                  )}
                </button>
                {showDropdown && (
                  <div style={styles.dropdown}>
                    <div style={styles.dropdownHeader}>Notifications</div>
                    {notifications.length === 0 ? (
                      <div style={styles.emptyNotif}>No notifications yet</div>
                    ) : (
                      notifications.slice(0, 10).map(n => (
                        <div key={n.id} style={{
                          ...styles.notifItem,
                          backgroundColor: n.read ? '#fff' : '#f0f7ff',
                        }}>
                          <div style={styles.notifMessage}>{n.message}</div>
                          <div style={styles.notifTime}>
                            {formatNotificationTime(n.timestamp)}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>
              <span style={styles.userName}>{user.name}</span>
              <button onClick={handleLogout} style={styles.button}>
                Logout
              </button>
            </>
          ) : (
            <>
              <Link to="/login" style={styles.link}>Login</Link>
              <Link to="/register" style={styles.link}>Register</Link>
            </>
          )}
        </div>
      </div>
    </nav>
  )
}

const styles = {
  nav: {
    backgroundColor: '#1a1a2e',
    color: 'white',
    padding: '1rem 0',
    boxShadow: '0 2px 10px rgba(0,0,0,0.1)',
  },
  container: {
    maxWidth: '1200px',
    margin: '0 auto',
    padding: '0 2rem',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  logo: {
    fontSize: '1.5rem',
    fontWeight: 'bold',
    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    WebkitBackgroundClip: 'text',
    WebkitTextFillColor: 'transparent',
    backgroundClip: 'text',
    textDecoration: 'none',
  },
  links: {
    display: 'flex',
    gap: '1.5rem',
    alignItems: 'center',
  },
  link: {
    color: 'white',
    textDecoration: 'none',
    transition: 'opacity 0.2s',
    fontWeight: '500',
  },
  userName: {
    color: '#aaa',
  },
  button: {
    background: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
    color: 'white',
    border: 'none',
    padding: '0.5rem 1rem',
    borderRadius: '8px',
    cursor: 'pointer',
    fontWeight: '600',
    transition: 'opacity 0.2s',
  },
  bellWrapper: {
    position: 'relative',
  },
  bellButton: {
    background: 'none',
    border: 'none',
    color: 'white',
    fontSize: '1.2rem',
    cursor: 'pointer',
    position: 'relative',
    padding: '0.25rem',
  },
  badge: {
    position: 'absolute',
    top: '-6px',
    right: '-6px',
    background: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
    color: 'white',
    borderRadius: '50%',
    fontSize: '0.65rem',
    width: '16px',
    height: '16px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontWeight: 'bold',
  },
  dropdown: {
    position: 'absolute',
    top: '100%',
    right: 0,
    backgroundColor: 'white',
    border: 'none',
    borderRadius: '16px',
    boxShadow: '0 10px 40px rgba(102,126,234,0.15)',
    width: '320px',
    maxHeight: '400px',
    overflowY: 'auto',
    zIndex: 1000,
    marginTop: '0.5rem',
  },
  dropdownHeader: {
    padding: '1rem 1.25rem',
    fontWeight: '700',
    color: '#2d3748',
    borderBottom: '1px solid #f0f0f0',
    fontSize: '1rem',
  },
  emptyNotif: {
    padding: '1.5rem',
    color: '#999',
    textAlign: 'center',
    fontSize: '0.9rem',
  },
  notifItem: {
    padding: '1rem 1.25rem',
    borderBottom: '1px solid #f8f8f8',
    cursor: 'default',
    transition: 'background-color 0.2s',
  },
  notifMessage: {
    color: '#2d3748',
    fontSize: '0.9rem',
    marginBottom: '0.25rem',
    fontWeight: '500',
  },
  notifTime: {
    color: '#999',
    fontSize: '0.75rem',
  },
}

export default Navbar