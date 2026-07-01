const express = require('express');
const { body } = require('express-validator');
const { getProfile, updateProfile, uploadAvatar, searchUsers } = require('../controllers/user.controller');
const { protect } = require('../middleware/auth.middleware');
const { validate } = require('../middleware/validate.middleware');
const upload = require('../middleware/upload.middleware');
const { getSkillName } = require('../utils/skills');

const router = express.Router();

const validateSkillEntry = (skill) => {
  return getSkillName(skill).length > 0;
};

// GET /api/users/search - Search users by name or skill
router.get('/search', protect, searchUsers);

// GET /api/users/:id - Get user profile (public)
router.get('/:id', getProfile);

// PUT /api/users/profile - Update current user's profile
router.put(
  '/profile',
  protect,
  [
    body('bio').optional().isLength({ max: 500 }).withMessage('Bio must be 500 characters or less'),
    body('skillsOffered').optional().isArray().withMessage('Skills offered must be an array'),
    body('skillsOffered.*').optional().custom(validateSkillEntry).withMessage('Skill cannot be empty'),
    body('skillsWanted').optional().isArray().withMessage('Skills wanted must be an array'),
    body('skillsWanted.*').optional().custom(validateSkillEntry).withMessage('Skill cannot be empty'),
    body('experienceLevel')
      .optional()
      .isIn(['beginner', 'intermediate', 'advanced'])
      .withMessage('Experience level must be beginner, intermediate, or advanced'),
    body('availability').optional().isArray().withMessage('Availability must be an array'),
    body('portfolioLinks').optional().isArray().withMessage('Portfolio links must be an array'),
    body('githubUsername').optional().trim(),
    body('leetcodeUsername').optional().trim(),
    validate,
  ],
  updateProfile
);

// POST /api/users/avatar - Upload profile picture
router.post(
  '/avatar',
  protect,
  (req, res, next) => {
    req.uploadFolder = 'avatars';
    next();
  },
  upload.single('avatar'),
  uploadAvatar
);

module.exports = router;
