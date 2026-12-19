const mongoose = require('mongoose');

let memoryServer;

// Connects to a throw-away database for tests.
// By default it starts an in-memory MongoDB (mongodb-memory-server), so tests
// never touch your real Atlas data. Set TEST_MONGO_URI to use another server.
async function connect() {
  let uri = process.env.TEST_MONGO_URI;
  if (!uri) {
    const { MongoMemoryServer } = require('mongodb-memory-server');
    memoryServer = await MongoMemoryServer.create();
    uri = memoryServer.getUri();
  }
  await mongoose.connect(uri, { dbName: `bdf_test_${process.pid}` });
}

async function clear() {
  const { collections } = mongoose.connection;
  for (const name of Object.keys(collections)) await collections[name].deleteMany({});
}

async function disconnect() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  }
  if (memoryServer) await memoryServer.stop();
}

module.exports = { connect, clear, disconnect };
