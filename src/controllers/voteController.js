const pollService = require('../services/PollService');

exports.submitVote = async (req, res, next) => {
  try {
    const { pollId, studentName, optionIndex } = req.body;
    const sessionId = req.headers['x-session-id'] || req.ip;
    
    // Validation
    if (!pollId || !studentName || optionIndex === undefined) {
      return res.status(400).json({
        success: false,
        error: 'pollId, studentName, and optionIndex are required'
      });
    }

    const result = await pollService.submitVote(
      pollId, 
      studentName, 
      optionIndex, 
      sessionId
    );
    
    res.json(result);
  } catch (error) {
    next(error);
  }
};

exports.checkVoteStatus = async (req, res, next) => {
  try {
    const { pollId, studentName } = req.query;
    
    if (!pollId || !studentName) {
      return res.status(400).json({
        success: false,
        error: 'pollId and studentName are required'
      });
    }

    // This would check in Vote model
    const Vote = require('../models/Vote');
    const existingVote = await Vote.findOne({ pollId, studentName });
    
    res.json({
      success: true,
      hasVoted: !!existingVote,
      selectedOption: existingVote?.optionIndex
    });
  } catch (error) {
    next(error);
  }
};