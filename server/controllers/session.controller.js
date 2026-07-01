const asyncHandler = require('express-async-handler');
const Session = require('../models/Session.model');
const Dispute = require('../models/Dispute.model');
const User = require('../models/User.model');
const Match = require('../models/Match.model');
const Transaction = require('../models/Transaction.model');
const agenda = require('../config/agenda');
const { extractSkillNames } = require('../utils/skills');

async function attachDisputesToSessions(sessions) {
  const sessionList = Array.isArray(sessions) ? sessions : [sessions];
  const sessionIds = sessionList.map(session => session._id);

  const disputes = await Dispute.find({ session: { $in: sessionIds } })
    .populate('raisedBy', 'name profilePicture')
    .sort({ createdAt: -1 });

  const disputeBySession = new Map();
  disputes.forEach(dispute => {
    const sessionId = dispute.session.toString();
    if (!disputeBySession.has(sessionId)) {
      disputeBySession.set(sessionId, dispute.toObject());
    }
  });

  const withDisputes = sessionList.map(session => {
    const sessionObject = typeof session.toObject === 'function' ? session.toObject() : session;
    const dispute = disputeBySession.get(sessionObject._id.toString());
    return dispute ? { ...sessionObject, dispute } : sessionObject;
  });

  return Array.isArray(sessions) ? withDisputes : withDisputes[0];
}

// @desc    Book a new session
// @route   POST /api/sessions
// @access  Private
exports.bookSession = asyncHandler(async (req, res) => {
  const { matchId, teacherId, skill, scheduledAt, durationMinutes, timezone, creditsCost } = req.body;

  // Get learnerId from validator (already validated that teacher != learner)
  const learnerId = req.learnerId;

  // Match validation already done in validator, but we'll fetch it for reference
  const match = await Match.findById(matchId);
  if (!match || match.status !== 'accepted') {
    res.status(400);
    throw new Error('Match not found or not accepted');
  }

  // Check if teacher exists
  const teacher = await User.findById(teacherId);
  if (!teacher) {
    res.status(404);
    throw new Error('Teacher not found');
  }

  const requestedSkill = skill.trim();
  const verifiedTeachingSkills = extractSkillNames(teacher.skillsOffered, { verifiedOnly: true });
  const verifiedSkillName = verifiedTeachingSkills.find(
    teachingSkill => teachingSkill.toLowerCase() === requestedSkill.toLowerCase()
  );

  if (!verifiedSkillName) {
    res.status(400);
    throw new Error('This skill is not verified for the selected teacher');
  }

  // Check if learner has sufficient credits
  const learner = await User.findById(learnerId);
  if (!learner) {
    res.status(404);
    throw new Error('Learner not found');
  }

  if (learner.credits < creditsCost) {
    res.status(400);
    throw new Error('Insufficient credits');
  }

  // Create session with 'pending' status
  const session = await Session.create({
    match: matchId,
    teacher: teacherId,
    learner: learnerId,
    skill: verifiedSkillName,
    scheduledAt,
    durationMinutes,
    timezone,
    status: 'pending',
    creditsCost,
  });

  // Populate teacher and learner
  await session.populate('teacher', 'name profilePicture');
  await session.populate('learner', 'name profilePicture');

  // Emit socket event to teacher for real-time notification
  const io = req.app.get('io');
  if (io) {
    io.emit('session_request', {
      session,
      teacherId: teacherId,
      learnerName: learner.name,
    });
  }

  res.status(201).json({ success: true, data: session });
});

// @desc    Get all sessions for current user
// @route   GET /api/sessions
// @access  Private
exports.getSessions = asyncHandler(async (req, res) => {
  const { status, role, limit = 50 } = req.query;

  let query = {
    $or: [
      { teacher: req.user.id },
      { learner: req.user.id },
    ],
  };

  if (status) {
    query.status = status;
  }

  if (role === 'teacher') {
    query = { teacher: req.user.id };
  } else if (role === 'learner') {
    query = { learner: req.user.id };
  }

  const sessions = await Session.find(query)
    .populate('teacher', 'name profilePicture')
    .populate('learner', 'name profilePicture')
    .sort({ scheduledAt: -1 })
    .limit(parseInt(limit));

  const sessionsWithDisputes = await attachDisputesToSessions(sessions);

  res.json({ success: true, data: sessionsWithDisputes });
});

// @desc    Accept a pending session
// @route   PUT /api/sessions/:id/accept
// @access  Private
exports.acceptSession = asyncHandler(async (req, res) => {
  const session = await Session.findById(req.params.id);

  if (!session) {
    res.status(404);
    throw new Error('Session not found');
  }

  // Only teacher can accept
  if (session.teacher.toString() !== req.user.id) {
    res.status(403);
    throw new Error('Only the teacher can accept this session');
  }

  // Must be in pending status
  if (session.status !== 'pending') {
    res.status(400);
    throw new Error('Session is not in pending status');
  }

  // Update session status to scheduled
  session.status = 'scheduled';
  await session.save();

  // Schedule reminder 1 hour before
  const reminderTime = new Date(session.scheduledAt);
  reminderTime.setHours(reminderTime.getHours() - 1);

  await agenda.schedule(reminderTime, 'send session reminder', {
    sessionId: session._id.toString(),
  });

  // Populate teacher and learner
  await session.populate('teacher', 'name profilePicture');
  await session.populate('learner', 'name profilePicture');

  // Emit socket event to learner
  const io = req.app.get('io');
  if (io) {
    io.emit('session_accepted', {
      session,
      learnerId: session.learner._id.toString(),
    });
  }

  res.json({ success: true, data: session });
});

// @desc    Reject a pending session
// @route   PUT /api/sessions/:id/reject
// @access  Private
exports.rejectSession = asyncHandler(async (req, res) => {
  const { reason } = req.body;

  const session = await Session.findById(req.params.id);

  if (!session) {
    res.status(404);
    throw new Error('Session not found');
  }

  // Only teacher can reject
  if (session.teacher.toString() !== req.user.id) {
    res.status(403);
    throw new Error('Only the teacher can reject this session');
  }

  // Must be in pending status
  if (session.status !== 'pending') {
    res.status(400);
    throw new Error('Session is not in pending status');
  }

  // Update session status to cancelled
  session.status = 'cancelled';
  await session.save();

  // Populate teacher and learner
  await session.populate('teacher', 'name profilePicture');
  await session.populate('learner', 'name profilePicture');

  // Emit socket event to learner
  const io = req.app.get('io');
  if (io) {
    io.emit('session_rejected', {
      session,
      learnerId: session.learner._id.toString(),
      reason: reason || 'No reason provided',
    });
  }

  res.json({ success: true, data: session });
});

// @desc    Complete a session
// @route   PUT /api/sessions/:id/complete
// @access  Private
exports.completeSession = asyncHandler(async (req, res) => {
  const { notesConsent } = req.body;

  const session = await Session.findById(req.params.id);

  if (!session) {
    res.status(404);
    throw new Error('Session not found');
  }

  // Only teacher or learner can complete
  if (session.teacher.toString() !== req.user.id && session.learner.toString() !== req.user.id) {
    res.status(403);
    throw new Error('Only teacher or learner can complete session');
  }

  // Must be in scheduled status
  if (session.status !== 'scheduled') {
    res.status(400);
    throw new Error('Session is not in scheduled status');
  }

  // Cannot complete before scheduled time
  if (new Date() < new Date(session.scheduledAt)) {
    res.status(400);
    throw new Error('Cannot complete session before scheduled time');
  }

  // Update session status
  session.status = 'completed';
  if (notesConsent !== undefined) {
    session.notesConsent = notesConsent;
  }
  await session.save();

  // Transfer credits from learner to teacher
  const teacher = await User.findById(session.teacher);
  const learner = await User.findById(session.learner);

  teacher.credits += session.creditsCost;
  learner.credits -= session.creditsCost;

  // Award XP to both participants
  const XP_PER_SESSION = 50; // Base XP for completing a session
  
  teacher.xp += XP_PER_SESSION;
  learner.xp += XP_PER_SESSION;

  // Calculate new levels (every 100 XP = 1 level)
  teacher.level = Math.floor(teacher.xp / 100) + 1;
  learner.level = Math.floor(learner.xp / 100) + 1;

  await teacher.save();
  await learner.save();

  // Create transaction records
  await Transaction.create({
    user: teacher._id,
    type: 'earn',
    amount: session.creditsCost,
    description: `Taught ${session.skill} session`,
    session: session._id,
    balanceAfter: teacher.credits,
  });

  await Transaction.create({
    user: learner._id,
    type: 'spend',
    amount: -session.creditsCost,
    description: `Learned ${session.skill} session`,
    session: session._id,
    balanceAfter: learner.credits,
  });

  // Populate teacher and learner before sending response
  await session.populate('teacher', 'name profilePicture');
  await session.populate('learner', 'name profilePicture');

  res.json({ success: true, data: session });
});

// @desc    Cancel a session
// @route   POST /api/sessions/:id/cancel
// @access  Private
exports.cancelSession = asyncHandler(async (req, res) => {
  const { reason } = req.body;

  const session = await Session.findById(req.params.id);

  if (!session) {
    res.status(404);
    throw new Error('Session not found');
  }

  // Only teacher or learner can cancel
  if (session.teacher.toString() !== req.user.id && session.learner.toString() !== req.user.id) {
    res.status(403);
    throw new Error('Only teacher or learner can cancel session');
  }

  // Must be in scheduled status
  if (session.status !== 'scheduled') {
    res.status(400);
    throw new Error('Session is not in scheduled status');
  }

  // Cannot cancel within 1 hour of scheduled time
  const oneHourBefore = new Date(session.scheduledAt);
  oneHourBefore.setHours(oneHourBefore.getHours() - 1);
  if (new Date() >= oneHourBefore) {
    res.status(400);
    throw new Error('Cannot cancel within 1 hour of scheduled time');
  }

  // Update session status
  session.status = 'cancelled';
  await session.save();

  // Return reserved credits to learner (refund)
  const learner = await User.findById(session.learner);
  // Note: Credits were reserved but not deducted, so no actual refund needed
  // If you implement credit reservation, add refund logic here

  // Create refund transaction
  await Transaction.create({
    user: learner._id,
    type: 'refund',
    amount: session.creditsCost,
    description: `Refund for cancelled ${session.skill} session`,
    session: session._id,
    balanceAfter: learner.credits,
  });

  // Populate teacher and learner before sending response
  await session.populate('teacher', 'name profilePicture');
  await session.populate('learner', 'name profilePicture');

  res.json({ success: true, data: session });
});

// @desc    Add post-session notes
// @route   POST /api/sessions/:id/notes
// @access  Private
exports.addNotes = asyncHandler(async (req, res) => {
  const { content, resources } = req.body;

  const session = await Session.findById(req.params.id);

  if (!session) {
    res.status(404);
    throw new Error('Session not found');
  }

  // Only teacher or learner can add notes
  if (session.teacher.toString() !== req.user.id && session.learner.toString() !== req.user.id) {
    res.status(403);
    throw new Error('Only teacher or learner can add notes');
  }

  // Session must be completed
  if (session.status !== 'completed') {
    res.status(400);
    throw new Error('Session must be completed to add notes');
  }

  // Notes consent required
  if (!session.notesConsent) {
    res.status(400);
    throw new Error('Notes consent required');
  }

  // Add note
  session.notes.push({
    content,
    resources: resources || [],
    createdBy: req.user.id,
  });

  await session.save();

  res.status(201).json({ success: true, data: session });
});

// @desc    Upload files for session notes
// @route   POST /api/sessions/:id/notes/upload
// @access  Private
exports.uploadNoteFiles = asyncHandler(async (req, res) => {
  const session = await Session.findById(req.params.id);

  if (!session) {
    res.status(404);
    throw new Error('Session not found');
  }

  // Only teacher or learner can upload files
  if (session.teacher.toString() !== req.user.id && session.learner.toString() !== req.user.id) {
    res.status(403);
    throw new Error('Only teacher or learner can upload files');
  }

  if (!req.files || req.files.length === 0) {
    res.status(400);
    throw new Error('No files uploaded');
  }

  const files = req.files.map(file => ({
    filename: file.filename,
    url: `/uploads/session-notes/${file.filename}`,
  }));

  res.json({ success: true, data: { files } });
});

// @desc    Raise a dispute
// @route   POST /api/sessions/:id/dispute
// @access  Private
exports.raiseDispute = asyncHandler(async (req, res) => {
  const { reason } = req.body;

  const session = await Session.findById(req.params.id);

  if (!session) {
    res.status(404);
    throw new Error('Session not found');
  }

  // Only teacher or learner can raise dispute
  if (session.teacher.toString() !== req.user.id && session.learner.toString() !== req.user.id) {
    res.status(403);
    throw new Error('Only teacher or learner can raise dispute');
  }

  // Session must be completed or scheduled
  if (session.status !== 'completed' && session.status !== 'scheduled') {
    res.status(400);
    throw new Error('Session must be completed or scheduled to dispute');
  }

  // Check if dispute already exists
  const existingDispute = await Dispute.findOne({ session: session._id });
  if (existingDispute) {
    res.status(400);
    throw new Error('Dispute already exists for this session');
  }

  // Create dispute
  const dispute = await Dispute.create({
    session: session._id,
    raisedBy: req.user.id,
    reason,
    status: 'open',
  });

  // Update session status
  session.status = 'disputed';
  await session.save();

  await dispute.populate('raisedBy', 'name profilePicture');
  await session.populate('teacher', 'name profilePicture');
  await session.populate('learner', 'name profilePicture');

  const sessionWithDispute = await attachDisputesToSessions(session);

  res.status(201).json({ success: true, data: sessionWithDispute });
});


// @desc    Update meeting link for session
// @route   PATCH /api/sessions/:id/meeting-link
// @access  Private
exports.updateMeetingLink = asyncHandler(async (req, res) => {
  const { meetingLink } = req.body;

  const session = await Session.findById(req.params.id);

  if (!session) {
    res.status(404);
    throw new Error('Session not found');
  }

  // Only teacher can update meeting link
  if (session.teacher.toString() !== req.user.id) {
    res.status(403);
    throw new Error('Only the teacher can update the meeting link');
  }

  // Session must be scheduled
  if (session.status !== 'scheduled') {
    res.status(400);
    throw new Error('Can only add meeting link to scheduled sessions');
  }

  // Update meeting link
  session.meetingLink = meetingLink;
  await session.save();

  // Populate teacher and learner before sending response
  await session.populate('teacher', 'name profilePicture');
  await session.populate('learner', 'name profilePicture');

  res.json({ success: true, data: session });
});
