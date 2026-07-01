const express = require('express');
const { body } = require('express-validator');
const { getBalance, earnCredits, spendCredits } = require('../controllers/credit.controller');
const { protect } = require('../middleware/auth.middleware');
const { validate } = require('../middleware/validate.middleware');

const router = express.Router();

// GET /api/credits/balance - Get current user's credit balance
router.get('/balance', protect, getBalance);

// POST /api/credits/earn - Earn credits after teaching session
router.post(
  '/earn',
  protect,
  [
    body('sessionId').isMongoId().withMessage('Invalid session ID'),
    body('hours').isFloat({ min: 0.5, max: 4 }).withMessage('Hours must be between 0.5 and 4'),
    validate,
  ],
  earnCredits
);

// POST /api/credits/spend - Spend credits for learning session
router.post(
  '/spend',
  protect,
  [
    body('sessionId').isMongoId().withMessage('Invalid session ID'),
    body('hours').isFloat({ min: 0.5, max: 4 }).withMessage('Hours must be between 0.5 and 4'),
    validate,
  ],
  spendCredits
);

module.exports = router;
