const asyncHandler = require('express-async-handler');
const Message = require('../models/Message.model');
const Match = require('../models/Match.model');

// GET /api/chat/:matchId/messages - Get message history for a match
exports.getMessages = asyncHandler(async (req, res) => {
  const { matchId } = req.params;
  const { limit = 50, before } = req.query;
  const userId = req.user.id;

  // Find the match
  const match = await Match.findById(matchId);

  if (!match) {
    res.status(404);
    throw new Error('Match not found');
  }

  // Check if user is part of the match
  const isRequester = match.requester.toString() === userId;
  const isReceiver = match.receiver.toString() === userId;

  if (!isRequester && !isReceiver) {
    res.status(403);
    throw new Error('User is not part of this match');
  }

  // Check if chat is enabled
  if (!match.chatEnabled) {
    res.status(400);
    throw new Error('Chat not enabled for this match');
  }

  // Build query
  const query = { match: matchId };

  // Pagination support
  if (before) {
    const beforeMessage = await Message.findById(before);
    if (beforeMessage) {
      query.createdAt = { $lt: beforeMessage.createdAt };
    }
  }

  // Fetch messages
  const messages = await Message.find(query)
    .populate('sender', 'name profilePicture')
    .sort({ createdAt: -1 })
    .limit(parseInt(limit));

  res.status(200).json({
    success: true,
    data: messages,
  });
});

// POST /api/chat/:matchId/file - Upload file to chat
exports.uploadFile = asyncHandler(async (req, res) => {
  const { matchId } = req.params;
  const { caption } = req.body;
  const userId = req.user.id;

  if (!req.file) {
    res.status(400);
    throw new Error('No file uploaded');
  }

  // Find the match
  const match = await Match.findById(matchId);

  if (!match) {
    res.status(404);
    throw new Error('Match not found');
  }

  // Check if user is part of the match
  const isRequester = match.requester.toString() === userId;
  const isReceiver = match.receiver.toString() === userId;

  if (!isRequester && !isReceiver) {
    res.status(403);
    throw new Error('User is not part of this match');
  }

  // Check if chat is enabled
  if (!match.chatEnabled) {
    res.status(400);
    throw new Error('Chat not enabled for this match');
  }

  // Determine file type (image or file)
  const imageExtensions = /\.(jpg|jpeg|png|gif|webp)$/i;
  const isImage = imageExtensions.test(req.file.filename);

  // Create message
  const message = await Message.create({
    match: matchId,
    sender: userId,
    content: caption || '',
    fileUrl: req.file.filename,
    fileType: isImage ? 'image' : 'file',
    type: 'file',
    readBy: [userId],
  });

  // Populate sender details
  await message.populate('sender', 'name profilePicture');

  // TODO: Emit Socket.io event to match room
  // io.to(`match:${matchId}`).emit('new_message', { message });

  res.status(200).json({
    success: true,
    data: {
      message,
    },
  });
});
