import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import { apiFetch } from '../../services/api'

// Award XP to user
export const awardXp = createAsyncThunk(
  'gamification/awardXp',
  async ({ activity, metadata }, { rejectWithValue }) => {
    try {
      return await apiFetch('/gamification/xp', {
        method: 'POST',
        body: JSON.stringify({ activity, metadata }),
      })
    } catch (err) {
      return rejectWithValue(err.message)
    }
  }
)

// Find users with similar skills using AI
export const findSimilarSkills = createAsyncThunk(
  'gamification/findSimilarSkills',
  async ({ skill, limit = 10 }, { rejectWithValue }) => {
    try {
      return await apiFetch('/ai/similar-skills', {
        method: 'POST',
        body: JSON.stringify({ skill, limit }),
      })
    } catch (err) {
      return rejectWithValue(err.message)
    }
  }
)

const gamificationSlice = createSlice({
  name: 'gamification',
  initialState: {
    xpData: null,
    similarUsers: [],
    status: 'idle',
    error: null,
  },
  reducers: {
    clearSimilarUsers: (state) => {
      state.similarUsers = []
    },
  },
  extraReducers: (builder) => {
    builder
      // Award XP
      .addCase(awardXp.pending, (state) => {
        state.status = 'loading'
      })
      .addCase(awardXp.fulfilled, (state, action) => {
        state.status = 'succeeded'
        state.xpData = action.payload.data
      })
      .addCase(awardXp.rejected, (state, action) => {
        state.status = 'failed'
        state.error = action.payload
      })
      // Find similar skills
      .addCase(findSimilarSkills.pending, (state) => {
        state.status = 'loading'
      })
      .addCase(findSimilarSkills.fulfilled, (state, action) => {
        state.status = 'succeeded'
        state.similarUsers = action.payload.data
      })
      .addCase(findSimilarSkills.rejected, (state, action) => {
        state.status = 'failed'
        state.error = action.payload
      })
  },
})

export const { clearSimilarUsers } = gamificationSlice.actions
export default gamificationSlice.reducer
