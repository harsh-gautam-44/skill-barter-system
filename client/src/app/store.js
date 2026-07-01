import { configureStore } from '@reduxjs/toolkit'
import matchesReducer from '../features/matches/matchesSlice'
import chatReducer from '../features/chat/chatSlice'
import sessionsReducer from '../features/sessions/sessionsSlice'
import feedReducer from '../features/feed/feedSlice'
import reviewsReducer from '../features/reviews/reviewsSlice'
import gamificationReducer from '../features/gamification/gamificationSlice'

export const store = configureStore({
  reducer: {
    matches: matchesReducer,
    chat: chatReducer,
    sessions: sessionsReducer,
    feed: feedReducer,
    reviews: reviewsReducer,
    gamification: gamificationReducer,
  },
})
