const mongoose = require('mongoose');

const voteSchema = new mongoose.Schema({
  pollId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Poll',
    required: true
  },
  studentName: {
    type: String,
    required: true,
    trim: true
  },
  optionIndex: {
    type: Number,
    required: true,
    min: 0
  },
  timestamp: {
    type: Date,
    default: Date.now
  },
  sessionId: {
    type: String,
    required: true
  }
}, {
  timestamps: true
});

// Compound index to prevent duplicate votes per student per poll
voteSchema.index({ pollId: 1, studentName: 1 }, { unique: true });
voteSchema.index({ pollId: 1, sessionId: 1 }, { unique: true });

const Vote = mongoose.model('Vote', voteSchema);
module.exports = Vote;