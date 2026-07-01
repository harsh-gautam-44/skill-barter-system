import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import { apiFetch, apiUpload } from '../../services/api'

export const fetchMessages = createAsyncThunk(
  'chat/fetchMessages',
  async (matchId, { rejectWithValue }) => {
    try {
      return await apiFetch(`/chat/${matchId}/messages`)
    } catch (err) {
      return rejectWithValue(err.message)
    }
  }
)

export const uploadFile = createAsyncThunk(
  'chat/uploadFile',
  async ({ matchId, file, caption }, { rejectWithValue }) => {
    try {
      const formData = new FormData()
      formData.append('file', file)
      if (caption) formData.append('caption', caption)
      return await apiUpload(`/chat/${matchId}/file`, formData)
    } catch (err) {
      return rejectWithValue(err.message)
    }
  }
)

const chatSlice = createSlice({
  name: 'chat',
  initialState: {
    messages: [],
    status: 'idle',
    error: null,
    typing: {},
    onlineUsers: [],
  },
  reducers: {
    addMessage: (state, action) => {
      console.log('addMessage reducer called with:', action.payload)
      if (action.payload && action.payload._id) {
        // Check if message already exists to prevent duplicates
        const exists = state.messages.find(m => m._id === action.payload._id)
        if (!exists) {
          state.messages.push(action.payload)
          console.log('Message added to state. Total messages:', state.messages.length)
        } else {
          console.log('Message already exists, skipping duplicate')
        }
      } else {
        console.warn('Invalid message payload:', action.payload)
      }
    },
    updateMessageReadStatus: (state, action) => {
      const { messageId, readBy } = action.payload
      const message = state.messages.find(m => m._id === messageId)
      if (message) {
        message.readBy = readBy
      }
    },
    setTyping: (state, action) => {
      const { userId, isTyping } = action.payload
      state.typing[userId] = isTyping
    },
    setUserOnline: (state, action) => {
      const userId = action.payload
      if (!state.onlineUsers.includes(userId)) {
        state.onlineUsers.push(userId)
      }
    },
    setUserOffline: (state, action) => {
      const userId = action.payload
      state.onlineUsers = state.onlineUsers.filter(id => id !== userId)
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchMessages.pending, (state) => {
        state.status = 'loading'
        state.error = null
      })
      .addCase(fetchMessages.fulfilled, (state, action) => {
        state.status = 'succeeded'
        state.messages = Array.isArray(action.payload?.data) 
          ? action.payload.data.reverse() 
          : []
        state.error = null
      })
      .addCase(fetchMessages.rejected, (state, action) => {
        state.status = 'failed'
        state.error = action.payload || 'Failed to fetch messages'
        state.messages = []
      })
      .addCase(uploadFile.fulfilled, (state, action) => {
        if (action.payload?.data?.message) {
          state.messages.push(action.payload.data.message)
        }
      })
      .addCase(uploadFile.rejected, (state, action) => {
        state.error = action.payload || 'Failed to upload file'
      })
  },
})

export const {
  addMessage,
  updateMessageReadStatus,
  setTyping,
  setUserOnline,
  setUserOffline,
} = chatSlice.actions

export default chatSlice.reducer
