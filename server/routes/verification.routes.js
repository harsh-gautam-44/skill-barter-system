const express = require('express');
const router = express.Router();
const { param } = require('express-validator');
const { protect } = require('../middleware/auth.middleware');
const { validate } = require('../middleware/validate.middleware');
const { verifyGithub, verifyLeetcode } = require('../controllers/verification.controller');

// GET /api/verify/github/:username
router.get(
  '/github/:username',
  protect,
  param('username').trim().notEmpty().withMessage('GitHub username required'),
  validate,
  verifyGithub
);

// GET /api/verify/leetcode/:username
router.get(
  '/leetcode/:username',
  protect,
  param('username').trim().notEmpty().withMessage('LeetCode username required'),
  validate,
  verifyLeetcode
);

module.exports = router;