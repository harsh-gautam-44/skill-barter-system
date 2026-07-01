const mongoose = require('mongoose');

const disputeSchema = new mongoose.Schema({
  session: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Session',
    required: true,
  },
  raisedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  reason: {
    type: String,
    required: true,
  },
  status: {
    type: String,
    enum: ['open', 'under_review', 'resolved', 'rejected'],
    default: 'open',
  },
  adminNote: {
    type: String,
  },
  resolution: {
    type: String,
    enum: ['refund_issued', 'no_action', 'partial_refund'],
  },
}, { timestamps: true });

module.exports = mongoose.model('Dispute', disputeSchema);
