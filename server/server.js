const path = require('node:path');

require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const { createApp } = require('./src/app');

const DEFAULT_PORT = 3001;
const PORT = process.env.PORT || DEFAULT_PORT;

let server;
let closeDB = async () => {};
let shuttingDown = false;

async function closeServer() {
  if (!server) {
    return;
  }

  await new Promise((resolve, reject) => {
    server.close(error => {
      if (error) {
        reject(error);
      } else {
        resolve();
      }
    });
  });
}

async function shutdown() {
  if (shuttingDown) {
    return;
  }

  shuttingDown = true;

  console.info('\nClosing server...');

  let shutdownFailed = false;

  try {
    await closeServer();
  } catch (error) {
    console.info('Error closing server:', error);
    shutdownFailed = true;
  }

  try {
    await closeDB();
  } catch (error) {
    console.info('Error closing storage:', error);
    shutdownFailed = true;
  }

  if (shutdownFailed) {
    process.exitCode = 1;
    return;
  }

  console.info('Server and storage closed successfully.');
  process.exitCode = 0;
}

async function startServer() {
  const type = process.env.STORAGE_TYPE || 'json';

  if (!['json', 'mongodb'].includes(type)) {
    throw new Error(`Not valid STORAGE_TYPE: ${type}`);
  }

  if (type === 'mongodb') {
    const database = require('./src/db');

    await database.connectDB();
    closeDB = database.closeDB;
  }

  const app = createApp();

  server = app.listen(PORT, () => {
    console.info(`Server running at http://localhost:${PORT} (${type})`);
  });

  process.once('SIGINT', shutdown);
  process.once('SIGTERM', shutdown);

  return server;
}

if (require.main === module) {
  startServer().catch(async error => {
    console.info('Error starting the server:', error);

    try {
      await closeDB();
    } catch (closeError) {
      console.info('Error closing MongoDB:', closeError);
    }

    process.exitCode = 1;
  });
}

module.exports = { startServer };
