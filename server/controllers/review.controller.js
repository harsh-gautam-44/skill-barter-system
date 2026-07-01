const asyncHandler = require('express-async-handler');
const Review = require('../models/Review.model');
const Session = require('../models/Session.model');
const User = require('../models/User.model');

// @desc    Submit a review
// @route   POST /api/reviews
// @access  Private
exports.submitReview = asyncHandler(async (req, res) => {
  const { sessionId, revieweeId, rating, comment } = req.body;

  // Cannot review yourself
  if (revieweeId === req.user.id) {
    res.status(400);
    throw new Error('Cannot review yourself');
  }

  // Check if reviewee exists
  const reviewee = await User.findById(revieweeId);
  if (!reviewee) {
    res.status(404);
    throw new Error('Reviewee not found');
  }

  // Check if session exists and is completed
  const session = await Session.findById(sessionId);
  if (!session || session.status !== 'completed') {
    res.status(400);
    throw new Error('Session not found or not completed');
  }

  // Check if user is part of the session
  if (session.teacher.toString() !== req.user.id && session.learner.toString() !== req.user.id) {
    res.status(400);
    throw new Error('You are not part of this session');
  }

  // Check if review already exists
  const existingReview = await Review.findOne({
    session: sessionId,
    reviewer: req.user.id,
  });

  if (existingReview) {
    res.status(400);
    throw new Error('Review already exists for this session');
  }

  // Create review
  const review = await Review.create({
    session: sessionId,
    reviewer: req.user.id,
    reviewee: revieweeId,
    rating,
    comment,
  });

  // Recalculate reviewee's average rating
  await recalculateUserRating(revieweeId);

  res.status(201).json({ success: true, data: review });
});

// @desc    Get reviews for a user
// @route   GET /api/reviews/user/:id
// @access  Private
exports.getUserReviews = asyncHandler(async (req, res) => {
  const { limit = 50, sort = 'recent' } = req.query;
  const limitNum = parseInt(limit);

  let sortOption = { createdAt: -1 }; // Default: most recent first
  if (sort === 'rating') {
    sortOption = { rating: -1, createdAt: -1 };
  }

  const reviews = await Review.find({ reviewee: req.params.id })
    .populate('reviewer', 'name profilePicture')
    .populate('session', 'skill')
    .sort(sortOption)
    .limit(limitNum);

  res.json({ success: true, data: reviews });
});

// Helper function to recalculate user rating
async function recalculateUserRating(userId) {
  const reviews = await Review.find({ reviewee: userId });

  if (reviews.length === 0) {
    await User.findByIdAndUpdate(userId, {
      averageRating: 0,
      totalReviews: 0,
    });
    return;
  }

  const totalRating = reviews.reduce((sum, r) => sum + r.rating, 0);
  const averageRating = totalRating / reviews.length;

  await User.findByIdAndUpdate(userId, {
    averageRating: Math.round(averageRating * 10) / 10, // Round to 1 decimal
    totalReviews: reviews.length,
  });
}
