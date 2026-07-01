const express = require('express');
const router = express.Router();
const { body, param } = require('express-validator');
const { protect } = require('../middleware/auth.middleware');
const { validate } = require('../middleware/validate.middleware');
const upload = require('../middleware/upload.middleware');
const {
  bookSession,
  getSessions,
  acceptSession,
  rejectSession,
  completeSession,
  cancelSession,
  addNotes,
  uploadNoteFiles,
  raiseDispute,
  updateMeetingLink,
} = require('../controllers/session.controller');

// Book a new session
router.post(
  '/',
  protect,
  [
    body('matchId').isMongoId().withMessage('Invalid match ID'),
    body('teacherId').isMongoId().withMessage('Invalid teacher ID'),
    body('teacherId').custom(async (value, { req }) => {
      // Fetch the match to validate teacher/learner relationship
      const Match = require('../models/Match.model');
      const match = await Match.findById(req.body.matchId);
      
      if (!match) {
        throw new Error('Match not found');
      }
      
      // Get the two participants in the match
      const requesterIdStr = match.requester.toString();
      const receiverIdStr = match.receiver.toString();
      const teacherIdStr = value.toString();
      const currentUserIdStr = req.user.id.toString();
      
      // The current user must be one of the match participants
      if (currentUserIdStr !== requesterIdStr && currentUserIdStr !== receiverIdStr) {
        throw new Error('You are not part of this match');
      }
      
      // The teacher must be one of the match participants
      if (teacherIdStr !== requesterIdStr && teacherIdStr !== receiverIdStr) {
        throw new Error('Teacher must be one of the match participants');
      }
      
      // Determine who the learner is (the other person in the match)
      const learnerId = teacherIdStr === requesterIdStr ? receiverIdStr : requesterIdStr;
      
      // The teacher and learner must be different people
      if (teacherIdStr === learnerId) {
        throw new Error('Teacher and learner must be different people');
      }
      
      // Store learnerId in req for later use in controller
      req.learnerId = learnerId;
      
      return true;
    }),
    body('skill').trim().notEmpty().withMessage('Skill required'),
    body('scheduledAt').isISO8601().withMessage('Invalid date'),
    body('scheduledAt').custom((value) => {
      if (new Date(value) <= new Date()) {
        throw new Error('Scheduled time must be in the future');
      }
      return true;
    }),
    body('durationMinutes').isInt({ min: 30, max: 240 }).withMessage('Duration must be 30-240 minutes'),
    body('timezone').trim().notEmpty().withMessage('Timezone required'),
    body('creditsCost').isInt({ min: 1 }).withMessage('Credits cost must be at least 1'),
  ],
  validate,
  bookSession
);

// Get all sessions
router.get('/', protect, getSessions);

// Accept a pending session
router.put(
  '/:id/accept',
  protect,
  [
    param('id').isMongoId().withMessage('Invalid session ID'),
    validate,
  ],
  acceptSession
);

// Reject a pending session
router.put(
  '/:id/reject',
  protect,
  [
    param('id').isMongoId().withMessage('Invalid session ID'),
    body('reason').optional().isLength({ max: 500 }).withMessage('Reason max 500 characters'),
    validate,
  ],
  rejectSession
);

// Complete a session
router.put(
  '/:id/complete',
  protect,
  [
    param('id').isMongoId().withMessage('Invalid session ID'),
    body('notesConsent').optional().isBoolean(),
    validate,
  ],
  completeSession
);

// Cancel a session
router.post(
  '/:id/cancel',
  protect,
  [
    param('id').isMongoId().withMessage('Invalid session ID'),
    body('reason').optional().isLength({ max: 500 }).withMessage('Reason max 500 characters'),
    validate,
  ],
  cancelSession
);

// Add post-session notes
router.post(
  '/:id/notes',
  protect,
  [
    param('id').isMongoId().withMessage('Invalid session ID'),
    body('content').trim().notEmpty().withMessage('Content required'),
    body('content').isLength({ max: 2000 }).withMessage('Content max 2000 characters'),
    body('resources').optional().isArray(),
    validate,
  ],
  addNotes
);

// Upload files for session notes
router.post(
  '/:id/notes/upload',
  protect,
  [
    param('id').isMongoId().withMessage('Invalid session ID'),
    validate,
  ],
  (req, res, next) => {
    req.uploadFolder = 'session-notes';
    next();
  },
  upload.array('files', 5),
  uploadNoteFiles
);

// Raise a dispute
router.post(
  '/:id/dispute',
  protect,
  [
    param('id').isMongoId().withMessage('Invalid session ID'),
    body('reason').trim().notEmpty().withMessage('Reason required'),
    body('reason').isLength({ max: 1000 }).withMessage('Reason max 1000 characters'),
    validate,
  ],
  raiseDispute
);

// Update meeting link
router.patch(
  '/:id/meeting-link',
  protect,
  [
    param('id').isMongoId().withMessage('Invalid session ID'),
    body('meetingLink').trim().notEmpty().withMessage('Meeting link required'),
    body('meetingLink').custom((value) => {
      if (!value.startsWith('http://') && !value.startsWith('https://')) {
        throw new Error('Meeting link must start with http:// or https://');
      }
      return true;
    }),
    validate,
  ],
  updateMeetingLink
);

module.exports = router;
