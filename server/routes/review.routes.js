const express = require('express');
const router = express.Router();
const { body, param } = require('express-validator');
const { protect } = require('../middleware/auth.middleware');
const { validate } = require('../middleware/validate.middleware');
const { submitReview, getUserReviews } = require('../controllers/review.controller');

// Submit a review
router.post(
  '/',
  protect,
  [
    body('sessionId').isMongoId().withMessage('Invalid session ID'),
    body('revieweeId').isMongoId().withMessage('Invalid reviewee ID'),
    body('revieweeId').custom((value, { req }) => {
      if (value === req.user.id) {
        throw new Error('Cannot review yourself');
      }
      return true;
    }),
    body('rating').isInt({ min: 1, max: 5 }).withMessage('Rating must be 1-5'),
    body('comment').optional().isLength({ max: 500 }).withMessage('Comment max 500 characters'),
    validate,
  ],
  submitReview
);

// Get reviews for a user
router.get(
  '/user/:id',
  protect,
  [
    param('id').isMongoId().withMessage('Invalid user ID'),
    validate,
  ],
  getUserReviews
);

module.exports = router;
