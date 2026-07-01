const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const { protect } = require('../middleware/auth.middleware');
const { validate } = require('../middleware/validate.middleware');
const { awardXp } = require('../controllers/gamification.controller');

// POST /api/gamification/xp - Award XP to user
router.post(
  '/xp',
  protect,
  body('activity')
    .isIn(['session_completed', 'review_given', 'first_match', 'profile_completed'])
    .withMessage('Invalid activity type'),
  body('metadata').optional().isObject(),
  validate,
  awardXp
);

module.exports = router;