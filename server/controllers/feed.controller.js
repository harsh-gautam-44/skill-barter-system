const asyncHandler = require('express-async-handler');
const Session = require('../models/Session.model');
const User = require('../models/User.model');
const { skillNameExpression } = require('../utils/skills');

function calculateUserFeedScore(user) {
  const verifiedSkills = (user.skillsOffered || []).filter(
    skill => skill && typeof skill === 'object' && skill.verified === true
  );

  const verifiedCount = verifiedSkills.length;
  const totalRepoCount = verifiedSkills.reduce(
    (sum, skill) => sum + (Number(skill.verificationData?.repoCount) || 0),
    0
  );
  const totalLeetcodeProblems = verifiedSkills.reduce(
    (sum, skill) => sum + (Number(skill.verificationData?.problemsSolved) || 0),
    0
  );

  return (
    verifiedCount * 20 +
    Math.min(totalRepoCount / 5, 20) +
    Math.min(totalLeetcodeProblems / 25, 20) +
    Math.min((user.xp || 0) / 50, 20) +
    (user.level || 1) * 5 +
    (user.averageRating || 0) * 5 +
    Math.min(user.totalReviews || 0, 10)
  );
}

// @desc    Get public skill feed
// @route   GET /api/feed
// @access  Private
exports.getFeed = asyncHandler(async (req, res) => {
  const { limit = 10 } = req.query;
  const limitNum = parseInt(limit);

  // Get recent completed exchanges
  const recentExchanges = await Session.find({ status: 'completed' })
    .populate('teacher', 'name profilePicture averageRating')
    .populate('learner', 'name profilePicture averageRating')
    .sort({ updatedAt: -1 })
    .limit(limitNum)
    .select('teacher learner skill updatedAt');

  // Rank recommended members by verification strength and activity.
  const users = await User.find()
    .select('name profilePicture skillsOffered skillsWanted experienceLevel averageRating totalReviews xp level createdAt')
    .lean();

  const newUsers = users
    .map(user => ({
      ...user,
      feedScore: calculateUserFeedScore(user),
    }))
    .sort((a, b) => {
      if (b.feedScore !== a.feedScore) return b.feedScore - a.feedScore;
      return new Date(b.createdAt) - new Date(a.createdAt);
    })
    .slice(0, limitNum);

  // Get trending skills
  const trendingSkills = await getTrendingSkillsHelper(limitNum);

  res.json({
    success: true,
    data: {
      recentExchanges: recentExchanges.map(session => ({
        _id: session._id,
        teacher: session.teacher,
        learner: session.learner,
        skill: session.skill,
        completedAt: session.updatedAt,
      })),
      newUsers,
      trendingSkills,
    },
  });
});

// @desc    Get trending skills
// @route   GET /api/feed/trending-skills
// @access  Private
exports.getTrendingSkills = asyncHandler(async (req, res) => {
  const { limit = 10 } = req.query;
  const limitNum = parseInt(limit);

  const trendingSkills = await getTrendingSkillsHelper(limitNum);

  res.json({ success: true, data: trendingSkills });
});

// Helper function for trending skills calculation
async function getTrendingSkillsHelper(limit) {
  const offeredSkills = await User.aggregate([
    { $unwind: '$skillsOffered' },
    {
      $project: {
        skillName: skillNameExpression('$skillsOffered'),
      }
    },
    { $match: { skillName: { $ne: '' } } },
    { $group: { _id: '$skillName', count: { $sum: 1 } } },
    { $project: { skill: '$_id', count: 1, _id: 0 } },
  ]);

  const wantedSkills = await User.aggregate([
    { $unwind: '$skillsWanted' },
    {
      $project: {
        skillName: skillNameExpression('$skillsWanted'),
      }
    },
    { $match: { skillName: { $ne: '' } } },
    { $group: { _id: '$skillName', count: { $sum: 1 } } },
    { $project: { skill: '$_id', count: 1, _id: 0 } },
  ]);

  // Combine and calculate totals
  const combined = {};
  
  offeredSkills.forEach(s => {
    combined[s.skill] = { 
      skill: s.skill, 
      offeredCount: s.count, 
      wantedCount: 0 
    };
  });

  wantedSkills.forEach(s => {
    if (combined[s.skill]) {
      combined[s.skill].wantedCount = s.count;
    } else {
      combined[s.skill] = { 
        skill: s.skill, 
        offeredCount: 0, 
        wantedCount: s.count 
      };
    }
  });

  // Calculate total and sort
  const trending = Object.values(combined)
    .map(s => ({ 
      skill: s.skill,
      count: s.offeredCount + s.wantedCount,
      offeredCount: s.offeredCount,
      wantedCount: s.wantedCount,
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, limit);

  return trending;
}
