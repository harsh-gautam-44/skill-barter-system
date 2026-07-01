const express = require('express');
const { body } = require('express-validator');
const { getMatches, sendRequest, acceptMatch, rejectMatch, getPotentialMatches } = require('../controllers/match.controller');
const { protect } = require('../middleware/auth.middleware');
const { validate } = require('../middleware/validate.middleware');
const User = require('../models/User.model');
const { extractSkillNames } = require('../utils/skills');

const router = express.Router();

function isMongoId(value) {
  return typeof value === 'string' && /^[0-9a-fA-F]{24}$/.test(value);
}

async function findVerifiedSkillName(userId, requestedSkill) {
  const user = await User.findById(userId).select('skillsOffered');
  if (!user) return null;

  const verifiedSkills = extractSkillNames(user.skillsOffered, { verifiedOnly: true });
  return verifiedSkills.find(
    skillName => skillName.toLowerCase() === requestedSkill.toLowerCase()
  ) || null;
}

// GET /api/matches - Get all matches for current user
router.get('/', protect, getMatches);

// GET /api/matches/potential - Get potential matches for current user
router.get('/potential', protect, getPotentialMatches);

// POST /api/matches/request - Send a barter request
router.post(
  '/request',
  protect,
  [
    body('receiverId').isMongoId().withMessage('Invalid receiver ID').bail(),
    body('receiverId').custom((value, { req }) => {
      if (value === req.user.id) {
        throw new Error('Cannot send match request to yourself');
      }
      return true;
    }),
    body('requesterOffers')
      .trim()
      .notEmpty()
      .withMessage('Requester skill required')
      .bail()
      .custom(async (value, { req }) => {
        const verifiedSkillName = await findVerifiedSkillName(req.user.id, value);
        if (!verifiedSkillName) {
          throw new Error('Requester skill must be verified for the requester');
        }

        req.body.requesterOffers = verifiedSkillName;
        return true;
      }),
    body('receiverOffers')
      .trim()
      .notEmpty()
      .withMessage('Receiver skill required')
      .bail()
      .custom(async (value, { req }) => {
        if (!isMongoId(req.body.receiverId)) return true;

        const verifiedSkillName = await findVerifiedSkillName(req.body.receiverId, value);
        if (!verifiedSkillName) {
          throw new Error('Receiver skill must be verified for the receiver');
        }

        req.body.receiverOffers = verifiedSkillName;
        return true;
      }),
    validate,
  ],
  sendRequest
);

// PUT /api/matches/:id/accept - Accept a match request
router.put('/:id/accept', protect, acceptMatch);

// PUT /api/matches/:id/reject - Reject a match request
router.put('/:id/reject', protect, rejectMatch);

module.exports = router;
