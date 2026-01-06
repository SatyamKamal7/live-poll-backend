class TimerService {
  constructor() {
    this.timers = new Map(); // pollId -> { startTime, duration, interval }
  }

  // Start timer for a poll
  startTimer(pollId, duration, onComplete) {
    const startTime = Date.now();
    const endTime = startTime + (duration * 1000);

    this.timers.set(pollId, {
      startTime,
      duration,
      endTime
    });

    // Calculate remaining time
    const getRemainingTime = () => {
      const now = Date.now();
      const remaining = Math.max(0, endTime - now);
      return Math.floor(remaining / 1000);
    };

    // Broadcast remaining time every second
    const interval = setInterval(() => {
      const remaining = getRemainingTime();
      
      // Broadcast to all connected clients
      if (this.io) {
        this.io.emit('timer-update', {
          pollId,
          remainingTime: remaining
        });
      }

      if (remaining <= 0) {
        clearInterval(interval);
        this.timers.delete(pollId);
        if (onComplete) onComplete(pollId);
      }
    }, 1000);

    // Store interval for cleanup
    const timerData = this.timers.get(pollId);
    timerData.interval = interval;
    this.timers.set(pollId, timerData);

    return getRemainingTime();
  }

  // Get remaining time for a poll
  getRemainingTime(pollId) {
    const timer = this.timers.get(pollId);
    if (!timer) return 0;

    const now = Date.now();
    const remaining = Math.max(0, timer.endTime - now);
    return Math.floor(remaining / 1000);
  }

  // Stop timer
  stopTimer(pollId) {
    const timer = this.timers.get(pollId);
    if (timer && timer.interval) {
      clearInterval(timer.interval);
    }
    this.timers.delete(pollId);
  }

  // Set socket.io instance
  setIO(io) {
    this.io = io;
  }

  // Cleanup all timers
  cleanup() {
    for (const [pollId, timer] of this.timers) {
      if (timer.interval) {
        clearInterval(timer.interval);
      }
    }
    this.timers.clear();
  }
}

module.exports = new TimerService();