import { useEffect, useState, useRef } from 'react'
import { useParams } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { useSocket } from '../context/SocketContext'
import { useAuth } from '../context/AuthContext'
import {
  fetchMessages,
  uploadFile,
  addMessage,
  updateMessageReadStatus,
  setTyping,
} from '../features/chat/chatSlice'
import { clearMatchUnread } from '../features/matches/matchesSlice'

const ChatPage = () => {
  const { matchId } = useParams()
  const dispatch = useDispatch()
  const socket = useSocket()
  const { user } = useAuth()
  const { messages = [], status, typing = {} } = useSelector((state) => state.chat)

  const [messageInput, setMessageInput] = useState('')
  const [isTyping, setIsTyping] = useState(false)
  const [selectedFile, setSelectedFile] = useState(null)
  const [filePreview, setFilePreview] = useState(null)
  const messagesEndRef = useRef(null)
  const typingTimeoutRef = useRef(null)

  // Debug logging
  useEffect(() => {
    console.log('ChatPage mounted', { matchId, user, socket: !!socket })
  }, [])

  useEffect(() => {
    console.log('Chat state updated', { messages: messages.length, status, typing })
  }, [messages, status, typing])

  // Fetch messages on mount
  useEffect(() => {
    console.log('Fetching messages for matchId:', matchId)
    if (matchId) {
      dispatch(fetchMessages(matchId))
        .unwrap()
        .then((result) => {
          console.log('Messages fetched successfully:', result)
        })
        .catch((error) => {
          console.error('Failed to fetch messages:', error)
        })
    }
  }, [matchId, dispatch])

  // Join Socket.io room
  useEffect(() => {
    if (socket && matchId) {
      console.log('Joining Socket.io room:', matchId)
      socket.emit('join_match', { matchId })
      
      // Optimistically clear unread badge locally
      dispatch(clearMatchUnread(matchId))
    } else {
      console.log('Cannot join room:', { socket: !!socket, matchId })
    }
  }, [socket, matchId, dispatch])

  // Listen for Socket.io events
  useEffect(() => {
    if (!socket) {
      console.log('No socket available for event listeners')
      return
    }

    console.log('Setting up Socket.io event listeners')

    const handleNewMessage = ({ message }) => {
      console.log('Received new_message event:', message)
      dispatch(addMessage(message))
      // scrollToBottom will be called automatically via useEffect
    }

    const handleUserTyping = ({ userId, userName }) => {
      console.log('User typing:', { userId, userName })
      dispatch(setTyping({ userId, isTyping: true }))
    }

    const handleUserStoppedTyping = ({ userId }) => {
      console.log('User stopped typing:', userId)
      dispatch(setTyping({ userId, isTyping: false }))
    }

    const handleMessageRead = ({ messageId, readBy }) => {
      console.log('Message read:', { messageId, readBy })
      dispatch(updateMessageReadStatus({ messageId, readBy }))
    }

    socket.on('new_message', handleNewMessage)
    socket.on('user_typing', handleUserTyping)
    socket.on('user_stopped_typing', handleUserStoppedTyping)
    socket.on('message_read', handleMessageRead)

    return () => {
      console.log('Cleaning up Socket.io event listeners')
      socket.off('new_message', handleNewMessage)
      socket.off('user_typing', handleUserTyping)
      socket.off('user_stopped_typing', handleUserStoppedTyping)
      socket.off('message_read', handleMessageRead)
    }
  }, [socket, dispatch])

  // Auto-scroll to bottom when messages change
  useEffect(() => {
    scrollToBottom()
  }, [messages])

  // Auto-scroll to bottom
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  // Send message
  const handleSendMessage = () => {
    if (!messageInput.trim() || !socket) return

    socket.emit('send_message', {
      matchId,
      content: messageInput,
    })

    setMessageInput('')
    handleStopTyping()
  }

  // Handle typing
  const handleTyping = () => {
    if (!isTyping && socket) {
      setIsTyping(true)
      socket.emit('typing_start', { matchId })
    }

    clearTimeout(typingTimeoutRef.current)
    typingTimeoutRef.current = setTimeout(() => {
      handleStopTyping()
    }, 3000)
  }

  const handleStopTyping = () => {
    if (isTyping && socket) {
      setIsTyping(false)
      socket.emit('typing_stop', { matchId })
    }
  }

  // File upload
  const handleFileSelect = (e) => {
    const file = e.target.files[0]
    if (file) {
      setSelectedFile(file)

      // Create preview for images
      if (file.type.startsWith('image/')) {
        const reader = new FileReader()
        reader.onloadend = () => {
          setFilePreview(reader.result)
        }
        reader.readAsDataURL(file)
      } else {
        setFilePreview(null)
      }
    }
  }

  const handleFileUpload = async () => {
    if (selectedFile && socket) {
      try {
        console.log('Uploading file:', selectedFile.name)
        
        // Upload file via REST API (this creates the message in DB)
        const result = await dispatch(uploadFile({ 
          matchId, 
          file: selectedFile, 
          caption: messageInput 
        })).unwrap()
        
        console.log('File uploaded successfully:', result)
        
        // The uploadFile thunk already adds the message to Redux state
        // Now we need to broadcast it to other users via socket
        const uploadedMessage = result.data?.message
        
        if (uploadedMessage) {
          // Broadcast the already-created message to other users in the room
          // Note: We emit 'new_message' directly instead of 'send_message'
          // to avoid creating a duplicate message in the database
          console.log('Broadcasting file message to other users')
          socket.emit('broadcast_message', {
            matchId,
            message: uploadedMessage,
          })
        }
        
        // Clear form
        setSelectedFile(null)
        setFilePreview(null)
        setMessageInput('')
      } catch (error) {
        console.error('File upload failed:', error)
        alert('Failed to upload file: ' + (error.message || 'Unknown error'))
      }
    } else if (!socket) {
      console.error('Cannot upload file: socket not connected')
      alert('Cannot upload file: not connected to chat server')
    }
  }

  const handleCancelFile = () => {
    setSelectedFile(null)
    setFilePreview(null)
  }

  // Mark as read
  const markAsRead = (messageId) => {
    if (socket) {
      socket.emit('mark_read', { matchId, messageId })
    }
  }

  // Get file URL
  const getFileUrl = (fileUrl) => {
    return `http://localhost:5000/uploads/chat/${fileUrl}`
  }

  // Format timestamp
  const formatTime = (timestamp) => {
    const date = new Date(timestamp)
    return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
  }

  // Get typing users
  const typingUsers = Object.entries(typing || {})
    .filter(([userId, isTyping]) => isTyping && userId !== user?._id)
    .map(([userId]) => userId)

  if (!matchId) {
    return <div style={styles.error}>No match ID provided</div>
  }

  if (!user) {
    return <div style={styles.loading}>Loading user data...</div>
  }

  if (status === 'loading') {
    return <div style={styles.loading}>Loading messages...</div>
  }

  if (status === 'failed') {
    return (
      <div style={styles.error}>
        <p>Failed to load messages</p>
        <button onClick={() => dispatch(fetchMessages(matchId))}>Retry</button>
      </div>
    )
  }

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <h2>Chat</h2>
      </div>

      <div style={styles.messagesContainer}>
        {messages && messages.length > 0 ? (
          messages.map((message) => {
            if (!message || !message.sender) {
              console.warn('Invalid message object:', message)
              return null
            }

            const isOwnMessage = message.sender._id === user?._id

            return (
              <div
                key={message._id}
                style={{
                  ...styles.messageWrapper,
                  justifyContent: isOwnMessage ? 'flex-end' : 'flex-start',
                }}
              >
              <div
                style={{
                  ...styles.messageBubble,
                  backgroundColor: isOwnMessage ? '#007bff' : '#e9ecef',
                  color: isOwnMessage ? '#fff' : '#000',
                }}
              >
                {!isOwnMessage && (
                  <div style={styles.senderName}>{message.sender.name}</div>
                )}

                {message.type === 'text' && (
                  <div style={styles.messageContent}>{message.content}</div>
                )}

                {message.type === 'file' && message.fileType === 'image' && (
                  <div>
                    {message.content && (
                      <div style={styles.messageContent}>{message.content}</div>
                    )}
                    <img
                      src={getFileUrl(message.fileUrl)}
                      alt="Shared image"
                      style={styles.image}
                    />
                  </div>
                )}

                {message.type === 'file' && message.fileType === 'file' && (
                  <div>
                    {message.content && (
                      <div style={styles.messageContent}>{message.content}</div>
                    )}
                    <a
                      href={getFileUrl(message.fileUrl)}
                      download
                      style={styles.fileLink}
                    >
                      📎 {message.fileUrl}
                    </a>
                  </div>
                )}

                <div style={styles.timestamp}>{formatTime(message.createdAt)}</div>

                {isOwnMessage && message.readBy && message.readBy.length > 1 && (
                  <div style={styles.readReceipt}>✓✓</div>
                )}
              </div>
            </div>
          )
        })
        ) : (
          <div style={styles.emptyState}>
            <p>No messages yet. Start the conversation!</p>
          </div>
        )}

        {typingUsers.length > 0 && (
          <div style={styles.typingIndicator}>Someone is typing...</div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {selectedFile && (
        <div style={styles.filePreviewContainer}>
          <div style={styles.filePreview}>
            {filePreview ? (
              <img src={filePreview} alt="Preview" style={styles.previewImage} />
            ) : (
              <div style={styles.fileInfo}>📎 {selectedFile.name}</div>
            )}
            <button onClick={handleCancelFile} style={styles.cancelButton}>
              ✕
            </button>
          </div>
        </div>
      )}

      <div style={styles.inputContainer}>
        <input
          type="file"
          id="file-input"
          style={{ display: 'none' }}
          onChange={handleFileSelect}
          accept="image/*,.pdf,.zip"
        />
        <label htmlFor="file-input" style={styles.fileButton}>
          📎
        </label>

        <input
          type="text"
          value={messageInput}
          onChange={(e) => {
            setMessageInput(e.target.value)
            handleTyping()
          }}
          onKeyPress={(e) => {
            if (e.key === 'Enter' && !selectedFile) {
              handleSendMessage()
            }
          }}
          placeholder="Type a message..."
          style={styles.input}
        />

        <button
          onClick={selectedFile ? handleFileUpload : handleSendMessage}
          disabled={!messageInput.trim() && !selectedFile}
          style={styles.sendButton}
        >
          {selectedFile ? 'Upload' : 'Send'}
        </button>
      </div>
    </div>
  )
}

const styles = {
  container: {
    display: 'flex',
    flexDirection: 'column',
    height: 'calc(100vh - 60px)',
    maxWidth: '900px',
    margin: '0 auto',
    backgroundColor: '#fff',
  },
  header: {
    padding: '20px',
    borderBottom: '1px solid #dee2e6',
    backgroundColor: '#f8f9fa',
  },
  loading: {
    padding: '40px',
    textAlign: 'center',
    fontSize: '18px',
    color: '#6c757d',
  },
  error: {
    padding: '40px',
    textAlign: 'center',
    fontSize: '18px',
    color: '#dc3545',
  },
  messagesContainer: {
    flex: 1,
    overflowY: 'auto',
    padding: '20px',
    display: 'flex',
    flexDirection: 'column',
    gap: '10px',
  },
  messageWrapper: {
    display: 'flex',
    width: '100%',
  },
  messageBubble: {
    maxWidth: '70%',
    padding: '10px 15px',
    borderRadius: '15px',
    wordWrap: 'break-word',
  },
  senderName: {
    fontSize: '12px',
    fontWeight: 'bold',
    marginBottom: '5px',
    opacity: 0.8,
  },
  messageContent: {
    marginBottom: '5px',
  },
  timestamp: {
    fontSize: '11px',
    opacity: 0.7,
    marginTop: '5px',
  },
  readReceipt: {
    fontSize: '12px',
    textAlign: 'right',
    marginTop: '2px',
  },
  image: {
    maxWidth: '100%',
    borderRadius: '8px',
    marginTop: '5px',
  },
  fileLink: {
    color: 'inherit',
    textDecoration: 'underline',
    display: 'block',
    marginTop: '5px',
  },
  typingIndicator: {
    fontSize: '14px',
    color: '#6c757d',
    fontStyle: 'italic',
    padding: '5px 10px',
  },
  emptyState: {
    textAlign: 'center',
    padding: '40px',
    color: '#6c757d',
    fontSize: '16px',
  },
  filePreviewContainer: {
    padding: '10px 20px',
    borderTop: '1px solid #dee2e6',
    backgroundColor: '#f8f9fa',
  },
  filePreview: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    padding: '10px',
    backgroundColor: '#fff',
    borderRadius: '8px',
    border: '1px solid #dee2e6',
  },
  previewImage: {
    maxWidth: '100px',
    maxHeight: '100px',
    borderRadius: '4px',
  },
  fileInfo: {
    flex: 1,
  },
  cancelButton: {
    padding: '5px 10px',
    backgroundColor: '#dc3545',
    color: '#fff',
    border: 'none',
    borderRadius: '4px',
    cursor: 'pointer',
  },
  inputContainer: {
    display: 'flex',
    gap: '10px',
    padding: '20px',
    borderTop: '1px solid #dee2e6',
    backgroundColor: '#f8f9fa',
  },
  fileButton: {
    padding: '10px 15px',
    backgroundColor: '#6c757d',
    color: '#fff',
    border: 'none',
    borderRadius: '4px',
    cursor: 'pointer',
    fontSize: '18px',
  },
  input: {
    flex: 1,
    padding: '10px 15px',
    border: '1px solid #ced4da',
    borderRadius: '4px',
    fontSize: '16px',
  },
  sendButton: {
    padding: '10px 20px',
    backgroundColor: '#007bff',
    color: '#fff',
    border: 'none',
    borderRadius: '4px',
    cursor: 'pointer',
    fontSize: '16px',
  },
}

export default ChatPage
