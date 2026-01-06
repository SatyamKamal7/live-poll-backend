const express = require('express');
const router = express.Router();
const pollController = require('../controllers/pollController');

// Create a new poll
router.post('/', pollController.createPoll);

// Start a poll
router.post('/:pollId/start', pollController.startPoll);

// Get active poll
router.get('/active', pollController.getActivePoll);

// Get poll by ID (for state recovery)
router.get('/:pollId', pollController.getPollById);

// Get poll results
router.get('/:pollId/results', pollController.getPollResults);

// Get poll history
router.get('/', pollController.getPollHistory);

module.exports = router;