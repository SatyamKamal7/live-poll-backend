const Poll = require('../models/Poll');
const Vote = require('../models/Vote');

class PollService {
  // Create new poll
  async createPoll(question, options, duration) {
    try {
      const pollOptions = options.map(text => ({ text, votes: 0 }));
      
      const poll = new Poll({
        question,
        options: pollOptions,
        duration,
        status: 'draft'
      });
      
      await poll.save();
      return {
        success: true,
        poll: poll.toObject()
      };
    } catch (error) {
      console.error('PollService.createPoll error:', error);
      throw error;
    }
  }

  // Start a poll
  async startPoll(pollId) {
    try {
      // Check if there's already an active poll
      const activePoll = await Poll.findOne({ status: 'active' });
      if (activePoll) {
        return {
          success: false,
          error: 'There is already an active poll'
        };
      }

      const poll = await Poll.findById(pollId);
      if (!poll) {
        return {
          success: false,
          error: 'Poll not found'
        };
      }

      if (poll.status !== 'draft') {
        return {
          success: false,
          error: 'Poll cannot be started'
        };
      }

      poll.status = 'active';
      poll.startTime = new Date();
      poll.endTime = new Date(Date.now() + poll.duration * 1000);
      
      await poll.save();
      
      // Schedule poll completion
      setTimeout(async () => {
        await this.completePoll(pollId);
      }, poll.duration * 1000);

      return {
        success: true,
        poll: poll.toObject()
      };
    } catch (error) {
      console.error('PollService.startPoll error:', error);
      throw error;
    }
  }

  // Complete a poll
  async completePoll(pollId) {
    try {
      const poll = await Poll.findById(pollId);
      if (!poll || poll.status !== 'active') return;

      poll.status = 'completed';
      poll.resultsVisible = true;
      await poll.save();

      return {
        success: true,
        poll: poll.toObject()
      };
    } catch (error) {
      console.error('PollService.completePoll error:', error);
      throw error;
    }
  }

  // Get active poll
  async getActivePoll() {
  const poll = await Poll.findOne({ status: 'active' });
  if (!poll) return null;

  if (poll.endTime && poll.endTime <= new Date()) {
    await this.completePoll(poll._id);
    return null;
  }

  const pollObj = poll.toObject();
  pollObj.remainingTime = poll.getRemainingTime();
  pollObj.results = poll.getResults();
  return pollObj;
}


  // Get poll by ID with remaining time
  async getPollById(pollId) {
    try {
      const poll = await Poll.findById(pollId);
      if (!poll) return null;

      const pollObj = poll.toObject();
      if (poll.status === 'active') {
        pollObj.remainingTime = poll.getRemainingTime();
      }
      pollObj.results = poll.getResults();
      
      return pollObj;
    } catch (error) {
      console.error('PollService.getPollById error:', error);
      throw error;
    }
  }

  // Get all polls (for history)
  async getAllPolls() {
    try {
      const polls = await Poll.find()
        .sort({ createdAt: -1 })
        .lean();
      
      return polls.map(poll => ({
        ...poll,
        results: poll.options.map(option => ({
          text: option.text,
          votes: option.votes,
          percentage: poll.totalVotes > 0 
            ? Math.round((option.votes / poll.totalVotes) * 100) 
            : 0
        }))
      }));
    } catch (error) {
      console.error('PollService.getAllPolls error:', error);
      throw error;
    }
  }

  // Submit a vote
  async submitVote(pollId, studentName, optionIndex, sessionId) {
  const poll = await Poll.findById(pollId);
  if (!poll || poll.status !== 'active') {
    throw new Error('Poll is not active');
  }

  const existingVote = await Vote.findOne({
    pollId,
    $or: [{ studentName }, { sessionId }]
  });

  if (existingVote) {
    throw new Error('You have already voted');
  }

  if (optionIndex < 0 || optionIndex >= poll.options.length) {
    throw new Error('Invalid option');
  }

  poll.options[optionIndex].votes += 1;
  poll.totalVotes += 1;

  await Vote.create({ pollId, studentName, optionIndex, sessionId });
  await poll.save();

  return { success: true };
}

  // Get poll results
  async getPollResults(pollId) {
    try {
      const poll = await Poll.findById(pollId);
      if (!poll) {
        throw new Error('Poll not found');
      }

      return {
        success: true,
        results: poll.getResults(),
        totalVotes: poll.totalVotes,
        participants: poll.participants.length
      };
    } catch (error) {
      console.error('PollService.getPollResults error:', error);
      throw error;
    }
  }

  // Get state for client recovery
  async getClientState(pollId, studentName = null) {
    try {
      const poll = await this.getPollById(pollId);
      if (!poll) return null;

      const state = {
        poll,
        hasVoted: false
      };

      if (studentName) {
        const vote = await Vote.findOne({ pollId, studentName });
        state.hasVoted = !!vote;
        if (vote) {
          state.selectedOption = vote.optionIndex;
        }
      }

      return state;
    } catch (error) {
      console.error('PollService.getClientState error:', error);
      throw error;
    }
  }
}

module.exports = new PollService();