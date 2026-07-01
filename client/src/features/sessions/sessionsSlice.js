import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import { apiFetch, apiUpload } from '../../services/api'

export const fetchSessions = createAsyncThunk(
  'sessions/fetchAll',
  async (_, { rejectWithValue }) => {
    try {
      return await apiFetch('/sessions')
    } catch (err) {
      return rejectWithValue(err.message)
    }
  }
)

export const bookSession = createAsyncThunk(
  'sessions/book',
  async (sessionData, { rejectWithValue }) => {
    try {
      return await apiFetch('/sessions', {
        method: 'POST',
        body: JSON.stringify(sessionData),
      })
    } catch (err) {
      return rejectWithValue(err.message)
    }
  }
)

export const acceptSession = createAsyncThunk(
  'sessions/accept',
  async (sessionId, { rejectWithValue }) => {
    try {
      return await apiFetch(`/sessions/${sessionId}/accept`, {
        method: 'PUT',
      })
    } catch (err) {
      return rejectWithValue(err.message)
    }
  }
)

export const rejectSession = createAsyncThunk(
  'sessions/reject',
  async ({ sessionId, reason }, { rejectWithValue }) => {
    try {
      return await apiFetch(`/sessions/${sessionId}/reject`, {
        method: 'PUT',
        body: JSON.stringify({ reason }),
      })
    } catch (err) {
      return rejectWithValue(err.message)
    }
  }
)

export const completeSession = createAsyncThunk(
  'sessions/complete',
  async ({ sessionId, notesConsent }, { rejectWithValue }) => {
    try {
      return await apiFetch(`/sessions/${sessionId}/complete`, {
        method: 'PUT',
        body: JSON.stringify({ notesConsent }),
      })
    } catch (err) {
      return rejectWithValue(err.message)
    }
  }
)

export const cancelSession = createAsyncThunk(
  'sessions/cancel',
  async ({ sessionId, reason }, { rejectWithValue }) => {
    try {
      return await apiFetch(`/sessions/${sessionId}/cancel`, {
        method: 'POST',
        body: JSON.stringify({ reason }),
      })
    } catch (err) {
      return rejectWithValue(err.message)
    }
  }
)

export const addNotes = createAsyncThunk(
  'sessions/addNotes',
  async ({ sessionId, content, resources }, { rejectWithValue }) => {
    try {
      return await apiFetch(`/sessions/${sessionId}/notes`, {
        method: 'POST',
        body: JSON.stringify({ content, resources }),
      })
    } catch (err) {
      return rejectWithValue(err.message)
    }
  }
)

export const uploadNoteFiles = createAsyncThunk(
  'sessions/uploadFiles',
  async ({ sessionId, files }, { rejectWithValue }) => {
    try {
      const formData = new FormData()
      files.forEach(file => formData.append('files', file))
      return await apiUpload(`/sessions/${sessionId}/notes/upload`, formData)
    } catch (err) {
      return rejectWithValue(err.message)
    }
  }
)

export const raiseDispute = createAsyncThunk(
  'sessions/dispute',
  async ({ sessionId, reason }, { rejectWithValue }) => {
    try {
      return await apiFetch(`/sessions/${sessionId}/dispute`, {
        method: 'POST',
        body: JSON.stringify({ reason }),
      })
    } catch (err) {
      return rejectWithValue(err.message)
    }
  }
)

export const updateMeetingLink = createAsyncThunk(
  'sessions/updateMeetingLink',
  async ({ sessionId, meetingLink }, { rejectWithValue }) => {
    try {
      return await apiFetch(`/sessions/${sessionId}/meeting-link`, {
        method: 'PATCH',
        body: JSON.stringify({ meetingLink }),
      })
    } catch (err) {
      return rejectWithValue(err.message)
    }
  }
)

const sessionsSlice = createSlice({
  name: 'sessions',
  initialState: { items: [], status: 'idle', error: null },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchSessions.pending, (state) => {
        state.status = 'loading'
      })
      .addCase(fetchSessions.fulfilled, (state, action) => {
        state.status = 'succeeded'
        state.items = action.payload.data
      })
      .addCase(fetchSessions.rejected, (state, action) => {
        state.status = 'failed'
        state.error = action.payload
      })
      .addCase(bookSession.fulfilled, (state, action) => {
        state.items.push(action.payload.data)
      })
      .addCase(acceptSession.fulfilled, (state, action) => {
        const index = state.items.findIndex(s => s._id === action.payload.data._id)
        if (index !== -1) {
          state.items[index] = { ...state.items[index], ...action.payload.data }
        }
      })
      .addCase(rejectSession.fulfilled, (state, action) => {
        const index = state.items.findIndex(s => s._id === action.payload.data._id)
        if (index !== -1) {
          state.items[index] = { ...state.items[index], ...action.payload.data }
        }
      })
      .addCase(completeSession.fulfilled, (state, action) => {
        const index = state.items.findIndex(s => s._id === action.payload.data._id)
        if (index !== -1) {
          state.items[index] = { ...state.items[index], ...action.payload.data }
        }
      })
      .addCase(cancelSession.fulfilled, (state, action) => {
        const index = state.items.findIndex(s => s._id === action.payload.data._id)
        if (index !== -1) {
          state.items[index] = { ...state.items[index], ...action.payload.data }
        }
      })
      .addCase(addNotes.fulfilled, (state, action) => {
        const index = state.items.findIndex(s => s._id === action.payload.data._id)
        if (index !== -1) {
          state.items[index] = action.payload.data
        }
      })
      .addCase(raiseDispute.fulfilled, (state, action) => {
        const updatedSession = action.payload.data
        const index = state.items.findIndex(s => s._id === updatedSession._id)
        if (index !== -1) {
          state.items[index] = { ...state.items[index], ...updatedSession }
        } else {
          state.items.push(updatedSession)
        }
      })
      .addCase(updateMeetingLink.fulfilled, (state, action) => {
        const index = state.items.findIndex(s => s._id === action.payload.data._id)
        if (index !== -1) {
          state.items[index] = { ...state.items[index], ...action.payload.data }
        }
      })
  },
})

export default sessionsSlice.reducer
