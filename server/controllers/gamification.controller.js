const asyncHandler = require('express-async-handler');
const User = require('../models/User.model');

// XP awards per activity
const XP_AWARDS = {
  session_completed: 10,
  review_given: 5,
  first_match: 20,
  profile_completed: 15,
};

// Badge criteria
const BADGE_CRITERIA = {
  'First Match': (user) => user.badges && user.badges.length === 0,
  'First Session': (user) => user.xp >= 10,
  '5-Star Teacher': (user) => user.averageRating === 5 && user.totalReviews >= 5,
  'Week Streak': (user) => user.streak >= 7,
  'Helpful Reviewer': (user) => user.totalReviews >= 10,
  'Popular Teacher': (user) => user.xp >= 200, // 20 sessions * 10 XP
  'Eager Learner': (user) => user.xp >= 200,
};

// Award XP to user
exports.awardXp = asyncHandler(async (req, res) => {
  const { activity, metadata } = req.body;

  if (!XP_AWARDS[activity]) {
    res.status(400);
    throw new Error('Activity type not supported');
  }

  const user = await User.findById(req.user.id);
  if (!user) {
    res.status(404);
    throw new Error('User not found');
  }

  const xpAwarded = XP_AWARDS[activity];
  const previousLevel = user.level;
  const previousXp = user.xp;

  // Update XP
  user.xp += xpAwarded;

  // Calculate new level (every 100 XP = 1 level)
  user.level = Math.floor(user.xp / 100) + 1;
  const leveledUp = user.level > previousLevel;

  // Check for new badges
  const newBadges = [];
  for (const [badgeName, criteria] of Object.entries(BADGE_CRITERIA)) {
    if (!user.badges.includes(badgeName) && criteria(user)) {
      user.badges.push(badgeName);
      newBadges.push(badgeName);
    }
  }

  await user.save();

  res.status(200).json({
    success: true,
    data: {
      xpAwarded,
      totalXp: user.xp,
      previousLevel,
      currentLevel: user.level,
      leveledUp,
      newBadges,
      nextLevelXp: user.level * 100,
    },
  });
});
