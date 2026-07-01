const express = require('express');
const { param, body } = require('express-validator');
const { getMessages, uploadFile } = require('../controllers/chat.controller');
const { protect } = require('../middleware/auth.middleware');
const { validate } = require('../middleware/validate.middleware');
const upload = require('../middleware/upload.middleware');

const router = express.Router();

// GET /api/chat/:matchId/messages - Get message history
router.get(
  '/:matchId/messages',
  protect,
  [
    param('matchId').isMongoId().withMessage('Invalid match ID'),
    validate,
  ],
  getMessages
);

// POST /api/chat/:matchId/file - Upload file to chat
router.post(
  '/:matchId/file',
  protect,
  [
    param('matchId').isMongoId().withMessage('Invalid match ID'),
    body('caption').optional().trim(),
    validate,
  ],
  (req, res, next) => {
    req.uploadFolder = 'chat';
    next();
  },
  upload.single('file'),
  uploadFile
);

module.exports = router;
