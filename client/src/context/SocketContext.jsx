import { createContext, useContext, useEffect, useState } from 'react'
import { io } from 'socket.io-client'
import { useAuth } from './AuthContext'

const SocketContext = createContext(null)

export const SocketProvider = ({ children }) => {
  const { user } = useAuth()
  const [socket, setSocket] = useState(null)

  useEffect(() => {
    if (!user) {
      console.log('SocketProvider: No user, not connecting')
      return
    }

    console.log('SocketProvider: Connecting to socket server')
    const socketUrl = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000'
    const token = localStorage.getItem('accessToken')
    
    console.log('Socket URL:', socketUrl)
    console.log('Token available:', !!token)

    const s = io(socketUrl, {
      auth: { token },
    })

    s.on('connect', () => {
      console.log('Socket connected:', s.id)
    })

    s.on('connect_error', (error) => {
      console.error('Socket connection error:', error)
    })

    s.on('disconnect', (reason) => {
      console.log('Socket disconnected:', reason)
    })

    setSocket(s)

    return () => {
      console.log('SocketProvider: Disconnecting socket')
      s.disconnect()
    }
  }, [user])

  return <SocketContext.Provider value={socket}>{children}</SocketContext.Provider>
}

export const useSocket = () => useContext(SocketContext)
