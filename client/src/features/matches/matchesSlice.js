import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import { apiFetch } from '../../services/api'

export const fetchMatches = createAsyncThunk(
  'matches/fetchAll',
  async (_, { rejectWithValue }) => {
    try {
      return await apiFetch('/matches')
    } catch (err) {
      return rejectWithValue(err.message)
    }
  }
)

export const fetchPotentialMatches = createAsyncThunk(
  'matches/fetchPotential',
  async (_, { rejectWithValue }) => {
    try {
      return await apiFetch('/matches/potential')
    } catch (err) {
      return rejectWithValue(err.message)
    }
  }
)

export const sendMatchRequest = createAsyncThunk(
  'matches/sendRequest',
  async ({ receiverId, requesterOffers, receiverOffers }, { rejectWithValue }) => {
    try {
      return await apiFetch('/matches/request', {
        method: 'POST',
        body: JSON.stringify({ receiverId, requesterOffers, receiverOffers }),
      })
    } catch (err) {
      return rejectWithValue(err.message)
    }
  }
)

export const acceptMatch = createAsyncThunk(
  'matches/accept',
  async (matchId, { rejectWithValue }) => {
    try {
      return await apiFetch(`/matches/${matchId}/accept`, {
        method: 'PUT',
      })
    } catch (err) {
      return rejectWithValue(err.message)
    }
  }
)

export const rejectMatch = createAsyncThunk(
  'matches/reject',
  async (matchId, { rejectWithValue }) => {
    try {
      return await apiFetch(`/matches/${matchId}/reject`, {
        method: 'PUT',
      })
    } catch (err) {
      return rejectWithValue(err.message)
    }
  }
)

const matchesSlice = createSlice({
  name: 'matches',
  initialState: { 
    items: [], 
    potentialMatches: [],
    status: 'idle', 
    potentialStatus: 'idle',
    error: null 
  },
  reducers: {
    setMatchUnread: (state, action) => {
      const matchId = action.payload
      const match = state.items.find(m => m._id === matchId)
      if (match) {
        match.hasUnread = true
      }
    },
    clearMatchUnread: (state, action) => {
      const matchId = action.payload
      const match = state.items.find(m => m._id === matchId)
      if (match) {
        match.hasUnread = false
      }
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchMatches.pending, (state) => {
        state.status = 'loading'
      })
      .addCase(fetchMatches.fulfilled, (state, action) => {
        state.status = 'succeeded'
        state.items = action.payload.data || []
      })
      .addCase(fetchMatches.rejected, (state, action) => {
        state.status = 'failed'
        state.error = action.payload
      })
      .addCase(fetchPotentialMatches.pending, (state) => {
        state.potentialStatus = 'loading'
      })
      .addCase(fetchPotentialMatches.fulfilled, (state, action) => {
        state.potentialStatus = 'succeeded'
        state.potentialMatches = action.payload.data || []
      })
      .addCase(fetchPotentialMatches.rejected, (state, action) => {
        state.potentialStatus = 'failed'
        state.error = action.payload
      })
      .addCase(sendMatchRequest.pending, (state) => {
        state.error = null
      })
      .addCase(sendMatchRequest.fulfilled, (state, action) => {
        state.items = [...(state.items || []), action.payload.data]
        // Remove from potential matches
        state.potentialMatches = (state.potentialMatches || []).filter(
          pm => pm?.user?._id !== action.payload.data.receiver
        )
        state.error = null
      })
      .addCase(sendMatchRequest.rejected, (state, action) => {
        state.error = action.payload || 'Failed to send match request'
      })
      .addCase(acceptMatch.fulfilled, (state, action) => {
        const index = (state.items || []).findIndex(m => m._id === action.payload.data._id)
        if (index !== -1) {
          state.items[index] = action.payload.data
        }
      })
      .addCase(rejectMatch.fulfilled, (state, action) => {
        const index = (state.items || []).findIndex(m => m._id === action.payload.data._id)
        if (index !== -1) {
          state.items[index] = action.payload.data
        }
      })
  },
})

export const { setMatchUnread, clearMatchUnread } = matchesSlice.actions

export default matchesSlice.reducer
