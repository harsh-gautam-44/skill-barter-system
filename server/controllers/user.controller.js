const asyncHandler = require('express-async-handler');
const User = require('../models/User.model');
const { getSkillName, toSkillObject } = require('../utils/skills');

function normalizeSkillsForUpdate(incomingSkills, existingSkills = []) {
  const existingByName = new Map();

  existingSkills.forEach(skill => {
    const name = getSkillName(skill);
    if (name) existingByName.set(name.toLowerCase(), skill);
  });

  return incomingSkills
    .map(skill => {
      const name = getSkillName(skill);
      if (!name) return null;

      const existingSkill = existingByName.get(name.toLowerCase());
      if (typeof skill === 'string' && existingSkill) {
        return existingSkill;
      }

      return toSkillObject(skill);
    })
    .filter(Boolean);
}

// GET /api/users/:id - Get user profile by ID
exports.getProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id).select('-passwordHash -refreshToken');
  
  if (!user) {
    res.status(404);
    throw new Error('User not found');
  }
  
  res.status(200).json({
    success: true,
    data: user,
  });
});

// PUT /api/users/profile - Update current user's profile
exports.updateProfile = asyncHandler(async (req, res) => {
  const {
    bio,
    skillsOffered,
    skillsWanted,
    experienceLevel,
    availability,
    portfolioLinks,
    githubUsername,
    leetcodeUsername,
  } = req.body;

  const user = await User.findById(req.user.id);

  if (!user) {
    res.status(404);
    throw new Error('User not found');
  }

  // Update only provided fields
  if (bio !== undefined) user.bio = bio;
  
  if (skillsOffered !== undefined) {
    user.skillsOffered = normalizeSkillsForUpdate(skillsOffered, user.skillsOffered);
  }
  
  if (skillsWanted !== undefined) {
    user.skillsWanted = normalizeSkillsForUpdate(skillsWanted, user.skillsWanted);
  }
  
  if (experienceLevel !== undefined) user.experienceLevel = experienceLevel;
  if (availability !== undefined) user.availability = availability;
  if (portfolioLinks !== undefined) user.portfolioLinks = portfolioLinks;
  if (githubUsername !== undefined) user.githubUsername = githubUsername;
  if (leetcodeUsername !== undefined) user.leetcodeUsername = leetcodeUsername;

  await user.save();

  const updatedUser = await User.findById(user._id).select('-passwordHash -refreshToken');

  res.status(200).json({
    success: true,
    data: updatedUser,
  });
});

// POST /api/users/avatar - Upload profile picture
exports.uploadAvatar = asyncHandler(async (req, res) => {
  if (!req.file) {
    res.status(400);
    throw new Error('No file uploaded');
  }

  const user = await User.findById(req.user.id);

  if (!user) {
    res.status(404);
    throw new Error('User not found');
  }

  // Update user's profile picture with filename only
  user.profilePicture = req.file.filename;
  await user.save();

  res.status(200).json({
    success: true,
    data: {
      profilePicture: req.file.filename,
      url: `/uploads/avatars/${req.file.filename}`,
    },
  });
});

// GET /api/users/search - Search users by name or skill
exports.searchUsers = asyncHandler(async (req, res) => {
  const { q } = req.query;

  if (!q || q.trim().length === 0) {
    res.status(400);
    throw new Error('Search query required');
  }

  const query = q.trim();
  const regex = new RegExp(query, 'i'); // Case-insensitive

  // Search by name or skills (both offered and wanted)
  // Using aggregation to ensure distinct users (no duplicates)
  const users = await User.aggregate([
    {
      $match: {
        $or: [
          { name: regex },
          { 'skillsOffered.name': regex },
          { 'skillsWanted.name': regex },
        ],
      },
    },
    {
      $project: {
        passwordHash: 0,
        refreshToken: 0,
      },
    },
    {
      $sort: { createdAt: -1 },
    },
    {
      $limit: 50,
    },
  ]);

  res.status(200).json({
    success: true,
    data: users,
  });
});
