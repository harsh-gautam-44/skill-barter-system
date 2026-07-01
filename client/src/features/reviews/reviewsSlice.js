import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import { apiFetch } from '../../services/api'

export const submitReview = createAsyncThunk(
  'reviews/submit',
  async (reviewData, { rejectWithValue }) => {
    try {
      return await apiFetch('/reviews', {
        method: 'POST',
        body: JSON.stringify(reviewData),
      })
    } catch (err) {
      return rejectWithValue(err.message)
    }
  }
)

export const fetchUserReviews = createAsyncThunk(
  'reviews/fetchUser',
  async (userId, { rejectWithValue }) => {
    try {
      return await apiFetch(`/reviews/user/${userId}`)
    } catch (err) {
      return rejectWithValue(err.message)
    }
  }
)

const reviewsSlice = createSlice({
  name: 'reviews',
  initialState: { items: [], status: 'idle', error: null },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchUserReviews.pending, (state) => {
        state.status = 'loading'
      })
      .addCase(fetchUserReviews.fulfilled, (state, action) => {
        state.status = 'succeeded'
        state.items = action.payload.data
      })
      .addCase(fetchUserReviews.rejected, (state, action) => {
        state.status = 'failed'
        state.error = action.payload
      })
      .addCase(submitReview.fulfilled, (state, action) => {
        state.items.push(action.payload.data)
      })
  },
})

export default reviewsSlice.reducer
