import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import { apiFetch } from '../../services/api'

export const fetchFeed = createAsyncThunk(
  'feed/fetchAll',
  async (_, { rejectWithValue }) => {
    try {
      return await apiFetch('/feed')
    } catch (err) {
      return rejectWithValue(err.message)
    }
  }
)

export const fetchTrendingSkills = createAsyncThunk(
  'feed/fetchTrending',
  async (_, { rejectWithValue }) => {
    try {
      return await apiFetch('/feed/trending-skills')
    } catch (err) {
      return rejectWithValue(err.message)
    }
  }
)

const feedSlice = createSlice({
  name: 'feed',
  initialState: {
    recentExchanges: [],
    newUsers: [],
    trendingSkills: [],
    status: 'idle',
    error: null,
  },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchFeed.pending, (state) => {
        state.status = 'loading'
      })
      .addCase(fetchFeed.fulfilled, (state, action) => {
        state.status = 'succeeded'
        state.recentExchanges = action.payload.data.recentExchanges
        state.newUsers = action.payload.data.newUsers
        state.trendingSkills = action.payload.data.trendingSkills
      })
      .addCase(fetchFeed.rejected, (state, action) => {
        state.status = 'failed'
        state.error = action.payload
      })
      .addCase(fetchTrendingSkills.fulfilled, (state, action) => {
        state.trendingSkills = action.payload.data
      })
  },
})

export default feedSlice.reducer
