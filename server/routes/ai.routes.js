const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const { protect } = require('../middleware/auth.middleware');
const { validate } = require('../middleware/validate.middleware');
const { findSimilarSkills } = require('../controllers/ai.controller');

// POST /api/ai/similar-skills
router.post(
  '/similar-skills',
  protect,
  body('skill').trim().notEmpty().withMessage('Skill required'),
  body('limit').optional().isInt({ min: 1, max: 50 }).withMessage('Limit must be 1-50'),
  validate,
  findSimilarSkills
);

module.exports = router;