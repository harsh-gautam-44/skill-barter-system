const asyncHandler = require('express-async-handler');
const Match = require('../models/Match.model');
const User = require('../models/User.model');
const { computeMatchScore, findMatchesForUser } = require('../services/matching.service');

// GET /api/matches - Get all matches for current user
exports.getMatches = asyncHandler(async (req, res) => {
  const { status, limit = 50 } = req.query;
  const userId = req.user.id;

  // Build query - find matches where user is requester OR receiver
  const query = {
    $or: [
      { requester: userId },
      { receiver: userId },
    ],
  };

  if (status) {
    query.status = status;
  }

  const matches = await Match.find(query)
    .populate('requester', 'name profilePicture experienceLevel averageRating')
    .populate('receiver', 'name profilePicture experienceLevel averageRating')
    .sort({ matchScore: -1, createdAt: -1 })
    .limit(parseInt(limit));

  // Calculate hasUnread for each match
  const Message = require('../models/Message.model');
  
  const matchesWithUnread = await Promise.all(
    matches.map(async (match) => {
      const latestMessage = await Message.findOne({ match: match._id })
        .sort({ createdAt: -1 })
        .select('createdAt sender');
      
      const matchObj = match.toObject();
      
      if (latestMessage) {
        const isRequester = match.requester._id.toString() === userId;
        const lastRead = isRequester 
          ? match.lastReadByRequester 
          : match.lastReadByReceiver;
        
        // Check if latest message is newer than lastRead
        // AND the latest message was NOT sent by current user
        matchObj.hasUnread = latestMessage.createdAt > lastRead 
          && latestMessage.sender.toString() !== userId;
      } else {
        matchObj.hasUnread = false;
      }
      
      return matchObj;
    })
  );

  res.status(200).json({
    success: true,
    data: matchesWithUnread,
  });
});

// POST /api/matches/request - Send a barter request
exports.sendRequest = asyncHandler(async (req, res) => {
  const { receiverId, requesterOffers, receiverOffers } = req.body;
  const requesterId = req.user.id;

  // Check if trying to match with self
  if (receiverId === requesterId) {
    res.status(400);
    throw new Error('Cannot send match request to yourself');
  }

  // Check if receiver exists
  const receiver = await User.findById(receiverId);
  if (!receiver) {
    res.status(404);
    throw new Error('Receiver user not found');
  }

  // Check if match already exists
  const existingMatch = await Match.findOne({
    $or: [
      { requester: requesterId, receiver: receiverId },
      { requester: receiverId, receiver: requesterId },
    ],
  });

  if (existingMatch) {
    res.status(400);
    throw new Error('Match already exists between these users');
  }

  // Get requester details for match score calculation
  const requester = await User.findById(requesterId);

  // Calculate match score using matching service
  const matchScore = computeMatchScore(requester, receiver);

  // Create match
  const match = await Match.create({
    requester: requesterId,
    receiver: receiverId,
    requesterOffers,
    receiverOffers,
    matchScore,
    status: 'pending',
    chatEnabled: false,
  });

  res.status(201).json({
    success: true,
    data: match,
  });
});

// PUT /api/matches/:id/accept - Accept a match request
exports.acceptMatch = asyncHandler(async (req, res) => {
  const matchId = req.params.id;
  const userId = req.user.id;

  const match = await Match.findById(matchId);

  if (!match) {
    res.status(404);
    throw new Error('Match not found');
  }

  // Only receiver can accept
  if (match.receiver.toString() !== userId) {
    res.status(403);
    throw new Error('Only the receiver can accept this match');
  }

  // Check if match is pending
  if (match.status !== 'pending') {
    res.status(400);
    throw new Error('Match is not in pending status');
  }

  // Update match
  match.status = 'accepted';
  match.chatEnabled = true;
  await match.save();

  // Populate user data before returning (to match getMatches format)
  const populatedMatch = await Match.findById(match._id)
    .populate('requester', 'name profilePicture experienceLevel averageRating')
    .populate('receiver', 'name profilePicture experienceLevel averageRating');

  res.status(200).json({
    success: true,
    data: populatedMatch,
  });
});

// PUT /api/matches/:id/reject - Reject a match request
exports.rejectMatch = asyncHandler(async (req, res) => {
  const matchId = req.params.id;
  const userId = req.user.id;

  const match = await Match.findById(matchId);

  if (!match) {
    res.status(404);
    throw new Error('Match not found');
  }

  // Only receiver can reject
  if (match.receiver.toString() !== userId) {
    res.status(403);
    throw new Error('Only the receiver can reject this match');
  }

  // Check if match is pending
  if (match.status !== 'pending') {
    res.status(400);
    throw new Error('Match is not in pending status');
  }

  // Update match
  match.status = 'rejected';
  await match.save();

  // Populate user data before returning (to match getMatches format)
  const populatedMatch = await Match.findById(match._id)
    .populate('requester', 'name profilePicture experienceLevel averageRating')
    .populate('receiver', 'name profilePicture experienceLevel averageRating');

  res.status(200).json({
    success: true,
    data: populatedMatch,
  });
});

// GET /api/matches/potential - Get potential matches for current user
exports.getPotentialMatches = asyncHandler(async (req, res) => {
  const userId = req.user.id;
  const { limit = 20 } = req.query;

  // Get all existing matches for this user
  const existingMatches = await Match.find({
    $or: [
      { requester: userId },
      { receiver: userId },
    ],
  }).select('requester receiver');

  // Extract user IDs from existing matches
  const existingUserIds = new Set();
  existingMatches.forEach(match => {
    if (match.requester.toString() !== userId) {
      existingUserIds.add(match.requester.toString());
    }
    if (match.receiver.toString() !== userId) {
      existingUserIds.add(match.receiver.toString());
    }
  });

  // Find potential matches using matching service
  const potentialMatches = await findMatchesForUser(userId);

  // Filter out users who already have a match
  const filteredMatches = potentialMatches
    .filter(m => !existingUserIds.has(m.user._id.toString()))
    .slice(0, parseInt(limit));

  // Format response
  const formattedMatches = filteredMatches.map(m => ({
    user: {
      _id: m.user._id,
      name: m.user.name,
      profilePicture: m.user.profilePicture,
      skillsOffered: m.user.skillsOffered,
      skillsWanted: m.user.skillsWanted,
      experienceLevel: m.user.experienceLevel,
      averageRating: m.user.averageRating,
      bio: m.user.bio,
    },
    matchScore: m.score,
  }));

  res.status(200).json({
    success: true,
    data: formattedMatches,
  });
});
