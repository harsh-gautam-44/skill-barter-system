const express = require('express');
const { body } = require('express-validator');
const { register, login, logout, refresh, getMe } = require('../controllers/auth.controller');
const { protect } = require('../middleware/auth.middleware');
const { validate } = require('../middleware/validate.middleware');

const router = express.Router();

// POST /api/auth/register - Register new user
router.post(
  '/register',
  [
    body('name').trim().isLength({ min: 2, max: 50 }).withMessage('Name must be 2-50 characters'),
    body('email').isEmail().normalizeEmail().withMessage('Valid email required'),
    body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
    validate,
  ],
  register
);

// POST /api/auth/login - Login user
router.post(
  '/login',
  [
    body('email').isEmail().normalizeEmail().withMessage('Valid email required'),
    body('password').notEmpty().withMessage('Password required'),
    validate,
  ],
  login
);

// POST /api/auth/logout - Logout user
router.post('/logout', protect, logout);

// POST /api/auth/refresh - Refresh access token
router.post('/refresh', refresh);

// GET /api/auth/me - Get current user
router.get('/me', protect, getMe);

module.exports = router;
