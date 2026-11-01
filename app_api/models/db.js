require('dotenv').config({ quiet: true });
const mongoose = require('mongoose');
const readline = require('node:readline');

const host = process.env.DB_HOST || '127.0.0.1:27017';
const dbURI = process.env.MONGODB_URI || `mongodb://${host}/travlr_module7`;

// Keep diagnostic messages on stderr so retrieval scripts can output valid JSON.
mongoose.connection.on('connected', () => {
  console.error(`Mongoose connected to database ${mongoose.connection.name}`);
});
mongoose.connection.on('error', error => {
  console.error(`Mongoose connection error: ${error.message}`);
});
mongoose.connection.on('disconnected', () => {
  console.error('Mongoose disconnected');
});

require('./travlr');
require('./user');

// Expose a promise so startup, seeding, and queries wait for the connection.
mongoose.ready = mongoose.connect(dbURI, {
  serverSelectionTimeoutMS: 5000,
  connectTimeoutMS: 5000,
  socketTimeoutMS: 10000
});
// The error event reports the failure; callers still receive the rejected promise.
mongoose.ready.catch(() => {});

let windowsInput;
if (process.platform === 'win32') {
  windowsInput = readline.createInterface({ input: process.stdin, output: process.stdout });
  windowsInput.on('SIGINT', () => process.emit('SIGINT'));
}

const gracefulShutdown = async message => {
  await mongoose.disconnect();
  if (windowsInput) windowsInput.close();
  console.error(`Mongoose disconnected through ${message}`);
};

for (const [signal, message] of [
  ['SIGINT', 'app termination'],
  ['SIGTERM', 'app shutdown'],
  ['SIGUSR2', 'nodemon restart']
]) {
  process.once(signal, async () => {
    try {
      await gracefulShutdown(message);
      if (signal === 'SIGUSR2') process.kill(process.pid, signal);
      else process.exit(0);
    } catch (error) {
      console.error(`Database shutdown failed: ${error.message}`);
      process.exit(1);
    }
  });
}

module.exports = mongoose;
