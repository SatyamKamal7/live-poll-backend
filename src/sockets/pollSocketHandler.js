const pollService = require('../services/PollService');
const timerService = require('../services/TimerService');

class PollSocketHandler {
  constructor(io) {
    this.io = io;
    timerService.setIO(io);
  }

  initialize(socket) {
    console.log(`New socket connection: ${socket.id}`);

    // Student joins
    socket.on('student-join', async (data) => {
      try {
        const { studentName } = data;
        socket.studentName = studentName;
        
        // Get active poll state
        const activePoll = await pollService.getActivePoll();
        
        if (activePoll) {
          // Check if student already voted
          const Vote = require('../models/Vote');
          const existingVote = await Vote.findOne({
            pollId: activePoll._id,
            studentName
          });

          const state = {
            poll: activePoll,
            hasVoted: !!existingVote,
            remainingTime: activePoll.remainingTime
          };

          if (existingVote) {
            state.selectedOption = existingVote.optionIndex;
          }

          socket.emit('poll-state', state);
        } else {
          socket.emit('no-active-poll');
        }
      } catch (error) {
        console.error('student-join error:', error);
        socket.emit('error', { message: 'Failed to join poll' });
      }
    });

    // Teacher creates poll
    socket.on('create-poll', async (data) => {
      try {
        const { question, options, duration } = data;
        
        const result = await pollService.createPoll(question, options, duration);
        
        if (result.success) {
          socket.emit('poll-created', result.poll);
        } else {
          socket.emit('error', { message: result.error });
        }
      } catch (error) {
        console.error('create-poll error:', error);
        socket.emit('error', { message: 'Failed to create poll' });
      }
    });

    // Teacher starts poll
    socket.on('start-poll', async (data) => {
      try {
        const { pollId } = data;
        
        const result = await pollService.startPoll(pollId);
        
        if (result.success) {
          // Start timer
          const remaining = timerService.startTimer(
            pollId, 
            result.poll.duration,
            async (completedPollId) => {
              await pollService.completePoll(completedPollId);
              this.io.emit('poll-completed', { pollId: completedPollId });
            }
          );

          // Broadcast to all clients
          this.io.emit('poll-started', {
            ...result.poll,
            remainingTime: remaining
          });
        } else {
          socket.emit('error', { message: result.error });
        }
      } catch (error) {
        console.error('start-poll error:', error);
        socket.emit('error', { message: 'Failed to start poll' });
      }
    });

    // Student submits vote
    socket.on('submit-vote', async (data) => {
      try {
        const { pollId, studentName, optionIndex } = data;
        const sessionId = socket.id;
        
        const result = await pollService.submitVote(
          pollId, 
          studentName, 
          optionIndex, 
          sessionId
        );
        
        if (result.success) {
          // Update client
          socket.emit('vote-submitted', {
            success: true,
            selectedOption: optionIndex
          });

          // Broadcast updated results to all
          this.io.emit('vote-updated', {
            pollId,
            results: result.poll.getResults(),
            totalVotes: result.poll.totalVotes
          });
        } else {
          socket.emit('error', { message: 'Failed to submit vote' });
        }
      } catch (error) {
        console.error('submit-vote error:', error);
        socket.emit('error', { message: error.message || 'Failed to submit vote' });
      }
    });

    // Request poll results
    socket.on('get-results', async (data) => {
      try {
        const { pollId } = data;
        
        const result = await pollService.getPollResults(pollId);
        socket.emit('poll-results', result);
      } catch (error) {
        console.error('get-results error:', error);
        socket.emit('error', { message: 'Failed to get results' });
      }
    });

    // Request state recovery
    socket.on('recover-state', async (data) => {
      try {
        const { pollId, studentName } = data;
        
        const state = await pollService.getClientState(pollId, studentName);
        
        if (state) {
          socket.emit('state-recovered', state);
        } else {
          socket.emit('no-state-found');
        }
      } catch (error) {
        console.error('recover-state error:', error);
        socket.emit('error', { message: 'Failed to recover state' });
      }
    });

    // Get timer sync
    socket.on('sync-timer', (data) => {
      const { pollId } = data;
      const remaining = timerService.getRemainingTime(pollId);
      
      socket.emit('timer-synced', {
        pollId,
        remainingTime: remaining
      });
    });

    // Disconnect
    socket.on('disconnect', () => {
      console.log(`Socket disconnected: ${socket.id}`);
    });
  }
}

module.exports = PollSocketHandler;