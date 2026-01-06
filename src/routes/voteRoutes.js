const express = require('express');
const router = express.Router();
const voteController = require('../controllers/voteController');

// Submit a vote
router.post('/', voteController.submitVote);

// Check vote status
router.get('/status', voteController.checkVoteStatus);

module.exports = router;