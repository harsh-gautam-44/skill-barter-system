const User = require('../models/User.model');
const { extractSkillNames } = require('../utils/skills');

const WEIGHTS = {
  skillOverlap:    0.35,
  experienceMatch: 0.20,
  availability:    0.20,
  rating:          0.15,
  responseRate:    0.10,
};

// Main function — call this to get a score between 0 and 1
function computeMatchScore(userA, userB) {
  const skillScore    = calcSkillOverlap(userA, userB);
  const expScore      = calcExperienceMatch(userA.experienceLevel, userB.experienceLevel);
  const availScore    = calcAvailabilityOverlap(userA.availability, userB.availability);
  const ratingScore   = (userB.averageRating || 0) / 5;
  const responseScore = userB.responseRate || 0;

  return (
    WEIGHTS.skillOverlap    * skillScore    +
    WEIGHTS.experienceMatch * expScore      +
    WEIGHTS.availability    * availScore    +
    WEIGHTS.rating          * ratingScore   +
    WEIGHTS.responseRate    * responseScore
  );
}

// 1.0 = perfect barter (A offers what B wants AND B offers what A wants)
// 0.5 = one-sided match (only one direction works)
// 0.0 = no overlap at all
function calcSkillOverlap(a, b) {
  const aOffers = extractSkillNames(a.skillsOffered, { lowercase: true, verifiedOnly: true });
  const aWants  = extractSkillNames(a.skillsWanted, { lowercase: true });
  const bOffers = extractSkillNames(b.skillsOffered, { lowercase: true, verifiedOnly: true });
  const bWants  = extractSkillNames(b.skillsWanted, { lowercase: true });

  const aOffersMatchBWants = aOffers.some(s => bWants.includes(s));
  const bOffersMatchAWants = bOffers.some(s => aWants.includes(s));

  if (aOffersMatchBWants && bOffersMatchAWants) return 1.0;
  if (aOffersMatchBWants || bOffersMatchAWants) return 0.5;
  return 0;
}

// Beginner↔intermediate = 0.7, same level = 1.0, beginner↔advanced = 0.3
function calcExperienceMatch(levelA, levelB) {
  const levels = { beginner: 0, intermediate: 1, advanced: 2 };
  const a = levels[levelA] ?? 1;
  const b = levels[levelB] ?? 1;
  const diff = Math.abs(a - b);
  if (diff === 0) return 1.0;
  if (diff === 1) return 0.7;
  return 0.3;
}

// Count how many day+slot combinations overlap between two users
function calcAvailabilityOverlap(availA, availB) {
  if (!availA?.length || !availB?.length) return 0;

  let overlappingSlots = 0;
  let totalSlots = 0;

  for (const dayA of availA) {
    const dayB = availB.find(d => d.day === dayA.day);
    if (!dayB) continue;
    const shared = dayA.slots.filter(s => dayB.slots.includes(s));
    overlappingSlots += shared.length;
    totalSlots += dayA.slots.length;
  }

  if (totalSlots === 0) return 0;
  return Math.min(overlappingSlots / totalSlots, 1.0);
}

// Find all potential matches for a user, sorted by score descending
async function findMatchesForUser(userId) {
  const currentUser = await User.findById(userId);
  if (!currentUser) throw new Error('User not found');

  // Get all other users who have at least one skill offered or wanted
  const candidates = await User.find({
    _id: { $ne: userId },
    $or: [
      { skillsOffered: { $exists: true, $not: { $size: 0 } } },
      { skillsWanted:  { $exists: true, $not: { $size: 0 } } },
    ],
  }).select('-passwordHash -refreshToken');

  const scored = candidates
    .map(candidate => ({
      user:  candidate,
      score: computeMatchScore(currentUser, candidate),
    }))
    .filter(m => m.score > 0)          // drop zero-overlap candidates
    .sort((a, b) => b.score - a.score); // highest score first

  return scored;
}

module.exports = {
  computeMatchScore,
  calcSkillOverlap,
  calcExperienceMatch,
  calcAvailabilityOverlap,
  findMatchesForUser,
};
