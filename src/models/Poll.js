const mongoose = require('mongoose');

const optionSchema = new mongoose.Schema({
  text: {
    type: String,
    required: true,
    trim: true
  },
  votes: {
    type: Number,
    default: 0
  }
});

const pollSchema = new mongoose.Schema({
  question: {
    type: String,
    required: true,
    trim: true
  },
  options: [optionSchema],
  duration: {
    type: Number, // in seconds
    required: true,
    min: 10,
    max: 600
  },
  status: {
    type: String,
    enum: ['draft', 'active', 'completed'],
    default: 'draft'
  },
  createdBy: {
    type: String,
    default: 'teacher'
  },
  startTime: {
    type: Date,
    default: null
  },
  endTime: {
    type: Date,
    default: null
  },
  totalVotes: {
    type: Number,
    default: 0
  },
  participants: [{
    type: String // student names
  }],
  resultsVisible: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true
});

// Indexes for faster queries
pollSchema.index({ status: 1 });
pollSchema.index({ createdAt: -1 });

// Method to check if poll is active
pollSchema.methods.isActive = function() {
  if (this.status !== 'active') return false;
  if (!this.startTime) return false;
  
  const now = new Date();
  const elapsedSeconds = (now - this.startTime) / 1000;
  return elapsedSeconds < this.duration;
};

// Method to get remaining time
pollSchema.methods.getRemainingTime = function() {
  if (!this.isActive()) return 0;
  
  const now = new Date();
  const elapsedSeconds = Math.floor((now - this.startTime) / 1000);
  return Math.max(0, this.duration - elapsedSeconds);
};

// Method to calculate percentages
pollSchema.methods.getResults = function() {
  return this.options.map(option => ({
    text: option.text,
    votes: option.votes,
    percentage: this.totalVotes > 0 
      ? Math.round((option.votes / this.totalVotes) * 100) 
      : 0
  }));
};

const Poll = mongoose.model('Poll', pollSchema);
module.exports = Poll;