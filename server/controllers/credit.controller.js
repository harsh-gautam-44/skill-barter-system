const asyncHandler = require('express-async-handler');
const User = require('../models/User.model');
const Transaction = require('../models/Transaction.model');

// GET /api/credits/balance - Get current user's credit balance
exports.getBalance = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.id).select('credits');

  if (!user) {
    res.status(404);
    throw new Error('User not found');
  }

  res.status(200).json({
    success: true,
    data: {
      credits: user.credits,
      userId: user._id,
    },
  });
});

// POST /api/credits/earn - Earn credits after teaching session
exports.earnCredits = asyncHandler(async (req, res) => {
  const { sessionId, hours } = req.body;
  const userId = req.user.id;

  // Calculate credits earned (1 hour = 1 credit)
  const creditsEarned = Math.floor(hours);

  // Get user
  const user = await User.findById(userId);
  if (!user) {
    res.status(404);
    throw new Error('User not found');
  }

  // Update user credits
  user.credits += creditsEarned;
  await user.save();

  // Create transaction record
  const transaction = await Transaction.create({
    user: userId,
    type: 'earn',
    amount: creditsEarned,
    description: `Taught session`,
    session: sessionId,
    balanceAfter: user.credits,
  });

  res.status(200).json({
    success: true,
    data: {
      creditsEarned,
      newBalance: user.credits,
      transaction,
    },
  });
});

// POST /api/credits/spend - Spend credits for learning session
exports.spendCredits = asyncHandler(async (req, res) => {
  const { sessionId, hours } = req.body;
  const userId = req.user.id;

  // Calculate credits to spend (1 hour = 1 credit)
  const creditsToSpend = Math.floor(hours);

  // Get user
  const user = await User.findById(userId);
  if (!user) {
    res.status(404);
    throw new Error('User not found');
  }

  // Check if user has enough credits
  if (user.credits < creditsToSpend) {
    res.status(400);
    throw new Error('Insufficient credits');
  }

  // Update user credits
  user.credits -= creditsToSpend;
  await user.save();

  // Create transaction record
  const transaction = await Transaction.create({
    user: userId,
    type: 'spend',
    amount: -creditsToSpend,
    description: `Learned session`,
    session: sessionId,
    balanceAfter: user.credits,
  });

  res.status(200).json({
    success: true,
    data: {
      creditsSpent: creditsToSpend,
      newBalance: user.credits,
      transaction,
    },
  });
});
