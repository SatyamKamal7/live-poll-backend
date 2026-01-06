const pollService = require('../services/PollService');

exports.createPoll = async (req, res, next) => {
  try {
    const { question, options, duration } = req.body;
    
    // Validation
    if (!question || !options || !duration) {
      return res.status(400).json({
        success: false,
        error: 'Question, options, and duration are required'
      });
    }

    if (!Array.isArray(options) || options.length < 2) {
      return res.status(400).json({
        success: false,
        error: 'At least 2 options are required'
      });
    }

    if (duration < 10 || duration > 600) {
      return res.status(400).json({
        success: false,
        error: 'Duration must be between 10 and 600 seconds'
      });
    }

    const result = await pollService.createPoll(question, options, duration);
    
    res.status(201).json(result);
  } catch (error) {
    next(error);
  }
};

exports.startPoll = async (req, res, next) => {
  try {
    const { pollId } = req.params;
    
    const result = await pollService.startPoll(pollId);
    
    if (!result.success) {
      return res.status(400).json(result);
    }

    res.json(result);
  } catch (error) {
    next(error);
  }
};

exports.getActivePoll = async (req, res, next) => {
  try {
    const poll = await pollService.getActivePoll();
    
    if (!poll) {
      return res.status(404).json({
        success: false,
        error: 'No active poll found'
      });
    }

    res.json({
      success: true,
      poll
    });
  } catch (error) {
    next(error);
  }
};

exports.getPollHistory = async (req, res, next) => {
  try {
    const polls = await pollService.getAllPolls();
    
    res.json({
      success: true,
      polls,
      count: polls.length
    });
  } catch (error) {
    next(error);
  }
};

exports.getPollById = async (req, res, next) => {
  try {
    const { pollId } = req.params;
    const { studentName } = req.query;
    
    const state = await pollService.getClientState(pollId, studentName);
    
    if (!state) {
      return res.status(404).json({
        success: false,
        error: 'Poll not found'
      });
    }

    res.json({
      success: true,
      ...state
    });
  } catch (error) {
    next(error);
  }
};

exports.getPollResults = async (req, res, next) => {
  try {
    const { pollId } = req.params;
    
    const result = await pollService.getPollResults(pollId);
    
    res.json(result);
  } catch (error) {
    next(error);
  }
};