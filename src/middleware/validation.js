const validatePollCreation = (req, res, next) => {
  const { question, options, duration } = req.body;
  
  const errors = [];
  
  if (!question || question.trim().length < 5) {
    errors.push('Question must be at least 5 characters long');
  }
  
  if (!Array.isArray(options) || options.length < 2) {
    errors.push('At least 2 options are required');
  } else {
    options.forEach((opt, index) => {
      if (!opt.trim()) {
        errors.push(`Option ${index + 1} cannot be empty`);
      }
    });
  }
  
  if (!duration || duration < 10 || duration > 600) {
    errors.push('Duration must be between 10 and 600 seconds');
  }
  
  if (errors.length > 0) {
    return res.status(400).json({
      success: false,
      errors
    });
  }
  
  next();
};

module.exports = {
  validatePollCreation
};