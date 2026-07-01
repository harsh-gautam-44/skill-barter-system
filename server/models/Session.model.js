const mongoose = require('mongoose');

const sessionSchema = new mongoose.Schema({
  match: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Match',
    required: true,
  },
  teacher: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  learner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  skill: {
    type: String,
    required: true,
  },
  scheduledAt: {
    type: Date,
    required: true,
  },
  durationMinutes: {
    type: Number,
    default: 60,
  },
  timezone: {
    type: String,
    required: true,
  },
  status: {
    type: String,
    enum: ['pending', 'scheduled', 'completed', 'cancelled', 'disputed'],
    default: 'pending',
  },
  creditsCost: {
    type: Number,
    required: true,
  },
  notesConsent: {
    type: Boolean,
    default: false,
  },
  notes: [{
    content: String,
    resources: [{
      title: String,
      url: String,
      fileUrl: String,
    }],
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  }],
  reminderSent: {
    type: Boolean,
    default: false,
  },
  meetingLink: {
    type: String,
  },
}, { timestamps: true });

module.exports = mongoose.model('Session', sessionSchema);
