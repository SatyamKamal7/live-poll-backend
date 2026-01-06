const PollSocketHandler = require('./pollSocketHandler');

let ioInstance = null;
let pollSocketHandler = null;

const initializeSocket = (io) => {
  ioInstance = io;
  pollSocketHandler = new PollSocketHandler(io);

  io.on('connection', (socket) => {
    pollSocketHandler.initialize(socket);
  });

  // Error handling
  io.engine.on('connection_error', (err) => {
    console.error('Socket connection error:', err);
  });
};

const getIO = () => ioInstance;

module.exports = {
  initializeSocket,
  getIO
};