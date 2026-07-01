const mongoose = require('mongoose');

const matchSchema = new mongoose.Schema({
  requester: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  receiver: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  status: {
    type: String,
    enum: ['pending', 'accepted', 'rejected', 'completed'],
    default: 'pending',
  },
  requesterOffers: {
    type: String,
  },
  receiverOffers: {
    type: String,
  },
  matchScore: {
    type: Number,
  },
  chatEnabled: {
    type: Boolean,
    default: false,
  },
  lastReadByRequester: {
    type: Date,
    default: Date.now,
  },
  lastReadByReceiver: {
    type: Date,
    default: Date.now,
  },
}, { timestamps: true });

module.exports = mongoose.model('Match', matchSchema);
